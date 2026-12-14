import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import {
  LISTENING_AUDIO_BLUEPRINTS,
  LISTENING_VARIANT_IDS,
  type ListeningVariantId,
  type SpeakerVoiceSpec,
  type TimelineSegment,
  type VariantAudioBlueprint,
} from './mockListeningScripts.js';

const execFileAsync = promisify(execFile);

export interface AudioGenerationProgress {
  variantId: ListeningVariantId;
  completedSteps: number;
  totalSteps: number;
  currentLabel: string;
  phase: 'synthesizing' | 'assembling' | 'done';
}

export interface CueEntry {
  part: string;
  label: string;
  startSec: number;
  durationSec: number;
}

export interface AudioGenerationResult {
  variantId: ListeningVariantId;
  outputPath: string;
  publicUrl: string;
  totalDurationSec: number;
  speechDurationSec: number;
  silenceDurationSec: number;
  fileSizeBytes: number;
  cues: CueEntry[];
}

interface EdgeVoiceAssignment {
  voice: string;
  rate: string;
}

function resolveEdgeVoice(
  variantId: ListeningVariantId,
  speaker: SpeakerVoiceSpec,
  part?: string,
): EdgeVoiceAssignment {
  // Authoritative British RP female IELTS Academic Examiner
  if (speaker.name === 'Examiner') {
    return { voice: 'en-GB-SoniaNeural', rate: '-5%' };
  }

  // Academic Part 4 lecturers (measured scholarly cadence)
  if (part === 'Part 4' || speaker.name === 'Lecturer') {
    if (speaker.voice === 'Kore') {
      return { voice: 'en-GB-SoniaNeural', rate: '-4%' };
    }
    return { voice: 'en-GB-ThomasNeural', rate: '-4%' };
  }

  // Part 2 guides / coordinators / museum curators
  if (part === 'Part 2') {
    if (speaker.voice === 'Kore') {
      return { voice: 'en-GB-SoniaNeural', rate: '-3%' };
    }
    if (variantId === 'v2' || variantId === 'v5') {
      return { voice: 'en-GB-ThomasNeural', rate: '-3%' };
    }
    return { voice: 'en-GB-RyanNeural', rate: '-3%' };
  }

  // Dialogues (Part 1 & Part 3) — ensure distinct gender + UK/Commonwealth voices
  if (speaker.voice === 'Kore') {
    return { voice: 'en-GB-SoniaNeural', rate: '-2%' };
  }

  if (speaker.voice === 'Zephyr') {
    if (part === 'Part 3' && (variantId === 'v1' || variantId === 'v5')) {
      return { voice: 'en-AU-NatashaNeural', rate: '-1%' };
    }
    if (part === 'Part 3' && variantId === 'v4') {
      return { voice: 'en-NZ-MollyNeural', rate: '-1%' };
    }
    return { voice: 'en-GB-LibbyNeural', rate: '-1%' };
  }

  if (speaker.voice === 'Charon') {
    return { voice: 'en-GB-ThomasNeural', rate: '-2%' };
  }

  if (speaker.voice === 'Puck') {
    if (variantId === 'v2') {
      return { voice: 'en-AU-WilliamMultilingualNeural', rate: '-1%' };
    }
    if (variantId === 'v5') {
      return { voice: 'en-GB-ThomasNeural', rate: '-1%' };
    }
    return { voice: 'en-GB-RyanNeural', rate: '-1%' };
  }

  // Fenrir (Part 3 male students)
  if (variantId === 'v2') {
    return { voice: 'en-GB-ThomasNeural', rate: '-1%' };
  }
  return { voice: 'en-GB-RyanNeural', rate: '-1%' };
}

function prepareEdgeSpeechText(raw: string): string {
  let s = raw
    .replace(/&/g, ' and ')
    .replace(/<breath>/gi, '... ')
    .replace(/\|([^|]+)\|/g, '$1, ')
    // Spell-out codes/names like W-H-I-T-A-K-E-R or O-X-2 or 0-7-7-0-0 as crisp spoken tokens
    .replace(/\b(?:[A-Z0-9]-){2,}[A-Z0-9]\b/g, (match) => match.split('-').join(', '))
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Ensure clean terminal punctuation
  if (s && !/[.!?]$/.test(s)) {
    s += '.';
  }
  return s;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sha1Short(input: unknown): string {
  return crypto.createHash('sha1').update(JSON.stringify(input)).digest('hex').slice(0, 12);
}

async function fileExistsNonEmpty(filePath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(filePath);
    return stat.isFile() && stat.size > 100;
  } catch {
    return false;
  }
}

async function probeDurationSec(filePath: string): Promise<number> {
  const { stdout } = await execFileAsync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { timeout: 15000 },
  );
  const val = Number.parseFloat(stdout.trim());
  return Number.isFinite(val) && val > 0 ? val : 0;
}

async function withRetry<T>(fn: () => Promise<T>, label: string): Promise<T> {
  const maxAttempts = 5;
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt === maxAttempts) {
        throw new Error(`[${label}] ${msg}`);
      }
      const baseDelay = Math.min(12000, 1000 * 2 ** (attempt - 1));
      const jitter = Math.round(baseDelay * (0.75 + Math.random() * 0.5));
      await sleep(jitter);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

async function synthesizeEdgeMp3(
  assignment: EdgeVoiceAssignment,
  rawText: string,
  outMp3Path: string,
): Promise<void> {
  const cleanText = prepareEdgeSpeechText(rawText);
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 15000, synthesisTimeoutMs: 90000 });
  try {
    await tts.setMetadata(assignment.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(cleanText, { rate: assignment.rate });
    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const audioBuf = Buffer.concat(chunks);
    if (audioBuf.length < 128) {
      throw new Error(`Empty audio buffer (${audioBuf.length} bytes) for voice ${assignment.voice}`);
    }
    await fs.writeFile(outMp3Path, audioBuf);
  } finally {
    tts.close();
  }
}

async function normalizeToWav(inputPath: string, normWavPath: string): Promise<void> {
  await execFileAsync(
    'ffmpeg',
    [
      '-y',
      '-i',
      inputPath,
      '-af',
      'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=24000',
      '-ar',
      '24000',
      '-ac',
      '1',
      '-c:a',
      'pcm_s16le',
      normWavPath,
    ],
    { timeout: 60000 },
  );
}

async function generateSilenceWav(seconds: number, outWavPath: string): Promise<void> {
  const safeSeconds = Math.max(0.15, Number(seconds.toFixed(2)));
  await execFileAsync(
    'ffmpeg',
    [
      '-y',
      '-f',
      'lavfi',
      '-i',
      'anullsrc=channel_layout=mono:sample_rate=24000',
      '-t',
      String(safeSeconds),
      '-ar',
      '24000',
      '-ac',
      '1',
      '-c:a',
      'pcm_s16le',
      outWavPath,
    ],
    { timeout: 30000 },
  );
}

async function generateChimeWav(durationMs: number, outWavPath: string): Promise<void> {
  const totalSec = Math.max(0.5, durationMs / 1000);
  // Warm Cambridge-style dual-tone bell chime (E5 -> C5) with gentle exponential decay
  await execFileAsync(
    'ffmpeg',
    [
      '-y',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=659.25:sample_rate=24000:duration=0.35',
      '-f',
      'lavfi',
      '-i',
      `sine=frequency=523.25:sample_rate=24000:duration=${Math.max(0.4, totalSec - 0.25).toFixed(2)}`,
      '-filter_complex',
      `[0:a]volume=0.14,afade=t=in:st=0:d=0.02,afade=t=out:st=0.08:d=0.27[a0];` +
        `[1:a]volume=0.14,afade=t=in:st=0:d=0.02,afade=t=out:st=0.12:d=${Math.max(0.25, totalSec - 0.37).toFixed(2)}[a1];` +
        `[a0][a1]concat=n=2:v=0:a=1,aresample=24000[out]`,
      '-map',
      '[out]',
      '-ar',
      '24000',
      '-ac',
      '1',
      '-c:a',
      'pcm_s16le',
      outWavPath,
    ],
    { timeout: 30000 },
  );
}

async function concatWavListToWav(wavPaths: string[], outWavPath: string, workDir: string): Promise<void> {
  const listPath = path.join(workDir, `${path.basename(outWavPath)}.list.txt`);
  const lines = wavPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`);
  await fs.writeFile(listPath, `${lines.join('\n')}\n`, 'utf8');
  await execFileAsync(
    'ffmpeg',
    ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-ar', '24000', '-ac', '1', '-c:a', 'pcm_s16le', outWavPath],
    { timeout: 120000 },
  );
}

function getSegmentCacheHash(
  blueprint: VariantAudioBlueprint,
  segment: TimelineSegment,
): string {
  if (segment.kind === 'examiner') {
    return sha1Short({ kind: 'examiner-v2', voice: resolveEdgeVoice(blueprint.variantId, blueprint.examiner, segment.part), text: segment.text });
  }
  if (segment.kind === 'monologue') {
    return sha1Short({ kind: 'monologue-v2', voice: resolveEdgeVoice(blueprint.variantId, segment.speaker, segment.part), text: segment.text });
  }
  if (segment.kind === 'dialogue') {
    const voices = segment.speakers.map((s) => resolveEdgeVoice(blueprint.variantId, s, segment.part));
    return sha1Short({ kind: 'dialogue-v2', voices, turns: segment.turns });
  }
  if (segment.kind === 'silence') {
    return sha1Short({ kind: 'silence', seconds: segment.seconds });
  }
  return sha1Short({ kind: 'chime', durationMs: segment.durationMs });
}

export async function generateListeningAudioTrack(
  variantId: ListeningVariantId,
  options?: {
    onProgress?: (progress: AudioGenerationProgress) => void;
    calibrateToTargetDuration?: boolean;
  },
): Promise<AudioGenerationResult> {
  const blueprint = LISTENING_AUDIO_BLUEPRINTS[variantId];
  if (!blueprint) {
    throw new Error(`Unknown listening variant: ${variantId}`);
  }

  const cacheDir = path.resolve(process.cwd(), '.cache', 'listening-tts', variantId);
  const outputDir = path.resolve(process.cwd(), 'public', 'mock', 'listening');
  await fs.mkdir(cacheDir, { recursive: true });
  await fs.mkdir(outputDir, { recursive: true });

  const turnPauseShortWav = path.join(cacheDir, '_pause_260ms.wav');
  if (!(await fileExistsNonEmpty(turnPauseShortWav))) {
    await generateSilenceWav(0.26, turnPauseShortWav);
  }

  const speechSegments = blueprint.segments.filter(
    (s) => s.kind === 'examiner' || s.kind === 'monologue' || s.kind === 'dialogue',
  );
  const totalSteps = speechSegments.length + 2;
  let completedSteps = 0;

  const report = (currentLabel: string, phase: AudioGenerationProgress['phase']) => {
    options?.onProgress?.({
      variantId,
      completedSteps,
      totalSteps,
      currentLabel,
      phase,
    });
  };

  const resolvedWavById = new Map<string, { path: string; durationSec: number; isSpeech: boolean }>();

  // Synthesize speech segments (examiner, monologues, multi-turn dialogues)
  for (const seg of blueprint.segments) {
    if (seg.kind !== 'examiner' && seg.kind !== 'monologue' && seg.kind !== 'dialogue') {
      continue;
    }

    report(seg.label, 'synthesizing');
    const hash = getSegmentCacheHash(blueprint, seg);
    const normWav = path.join(cacheDir, `${seg.id}-${hash}.norm.wav`);

    if (!(await fileExistsNonEmpty(normWav))) {
      if (seg.kind === 'examiner' || seg.kind === 'monologue') {
        const spec = seg.kind === 'examiner' ? blueprint.examiner : seg.speaker;
        const assignment = resolveEdgeVoice(variantId, spec, seg.part);
        const rawMp3 = path.join(cacheDir, `${seg.id}-${hash}.raw.mp3`);
        if (!(await fileExistsNonEmpty(rawMp3))) {
          await withRetry(() => synthesizeEdgeMp3(assignment, seg.text, rawMp3), seg.id);
        }
        await normalizeToWav(rawMp3, normWav);
      } else {
        // Multi-speaker dialogue: synthesize each turn with speaker's assigned British/Commonwealth voice
        const speakerMap = new Map(seg.speakers.map((s) => [s.name, s]));
        const turnWavPaths: string[] = [];

        // Run up to 4 turns concurrently to keep generation fast
        const turnResults = new Array<string>(seg.turns.length);
        let nextIdx = 0;
        const workers = Array.from({ length: Math.min(4, seg.turns.length) }, async () => {
          while (nextIdx < seg.turns.length) {
            const i = nextIdx++;
            const turn = seg.turns[i];
            const spec = speakerMap.get(turn.speaker) ?? seg.speakers[0];
            const assignment = resolveEdgeVoice(variantId, spec, seg.part);
            const tHash = sha1Short({ assignment, text: turn.text });
            const rawTurnMp3 = path.join(cacheDir, `${seg.id}-t${i}-${tHash}.mp3`);
            const normTurnWav = path.join(cacheDir, `${seg.id}-t${i}-${tHash}.wav`);
            if (!(await fileExistsNonEmpty(normTurnWav))) {
              if (!(await fileExistsNonEmpty(rawTurnMp3))) {
                await withRetry(
                  () => synthesizeEdgeMp3(assignment, turn.text, rawTurnMp3),
                  `${seg.id}#${i}`,
                );
              }
              await normalizeToWav(rawTurnMp3, normTurnWav);
            }
            turnResults[i] = normTurnWav;
          }
        });
        await Promise.all(workers);

        for (let i = 0; i < turnResults.length; i++) {
          if (i > 0) turnWavPaths.push(turnPauseShortWav);
          turnWavPaths.push(turnResults[i]);
        }
        await concatWavListToWav(turnWavPaths, normWav, cacheDir);
      }
    }

    const durationSec = await probeDurationSec(normWav);
    resolvedWavById.set(seg.id, { path: normWav, durationSec, isSpeech: true });
    completedSteps += 1;
    report(seg.label, 'synthesizing');
  }

  // Calibrate reading/checking silences gently to target ~32:00 (1920s)
  const silenceOverrides = new Map<string, number>();
  if (options?.calibrateToTargetDuration !== false) {
    let speechPlusFixedSec = 0;
    let adjustableSilenceSec = 0;
    const adjustableIds: { id: string; baseSec: number; minSec: number; maxSec: number }[] = [];

    for (const seg of blueprint.segments) {
      if (seg.kind === 'chime') {
        speechPlusFixedSec += seg.durationMs / 1000;
      } else if (seg.kind === 'silence') {
        const isAdjustable = seg.seconds >= 20 && seg.part !== 'Transfer';
        if (isAdjustable) {
          adjustableSilenceSec += seg.seconds;
          adjustableIds.push({
            id: seg.id,
            baseSec: seg.seconds,
            minSec: seg.id.includes('p4-read') ? 28 : 18,
            maxSec: seg.id.includes('p4-read') ? 55 : 44,
          });
        } else {
          speechPlusFixedSec += seg.seconds;
        }
      } else {
        speechPlusFixedSec += resolvedWavById.get(seg.id)?.durationSec ?? 0;
      }
    }

    const desiredAdjustableSec = blueprint.targetDurationSeconds - speechPlusFixedSec;
    if (adjustableSilenceSec > 0 && desiredAdjustableSec > 0) {
      const ratio = desiredAdjustableSec / adjustableSilenceSec;
      if (Math.abs(1 - ratio) > 0.03) {
        for (const item of adjustableIds) {
          const scaled = Math.round(
            Math.max(item.minSec, Math.min(item.maxSec, item.baseSec * ratio)),
          );
          silenceOverrides.set(item.id, scaled);
        }
      }
    }
  }

  report('Генерация экзаменационных пауз и сигналов', 'assembling');
  for (const seg of blueprint.segments) {
    if (seg.kind === 'silence') {
      const targetSec = silenceOverrides.get(seg.id) ?? seg.seconds;
      const wavPath = path.join(cacheDir, `${seg.id}-${targetSec}s.wav`);
      if (!(await fileExistsNonEmpty(wavPath))) {
        await generateSilenceWav(targetSec, wavPath);
      }
      const durationSec = await probeDurationSec(wavPath);
      resolvedWavById.set(seg.id, { path: wavPath, durationSec, isSpeech: false });
    } else if (seg.kind === 'chime') {
      const wavPath = path.join(cacheDir, `${seg.id}-${seg.durationMs}ms.wav`);
      if (!(await fileExistsNonEmpty(wavPath))) {
        await generateChimeWav(seg.durationMs, wavPath);
      }
      const durationSec = await probeDurationSec(wavPath);
      resolvedWavById.set(seg.id, { path: wavPath, durationSec, isSpeech: false });
    }
  }
  completedSteps += 1;

  // Concatenate into ONE seamless 48kbps CBR mono MP3 (~11.5 MB per 32-min track)
  report('Сборка единой 32-минутной MP3-дорожки', 'assembling');
  const concatListPath = path.join(cacheDir, 'concat.txt');
  const concatLines: string[] = [];
  const cues: CueEntry[] = [];
  let cursorSec = 0;
  let speechDurationSec = 0;
  let silenceDurationSec = 0;

  for (const seg of blueprint.segments) {
    const entry = resolvedWavById.get(seg.id);
    if (!entry) {
      throw new Error(`Missing synthesized segment for ${seg.id}`);
    }
    const escapedPath = entry.path.replace(/'/g, "'\\''");
    concatLines.push(`file '${escapedPath}'`);
    cues.push({
      part: 'part' in seg && seg.part ? seg.part : 'Audio',
      label: seg.label,
      startSec: Number(cursorSec.toFixed(1)),
      durationSec: Number(entry.durationSec.toFixed(1)),
    });
    cursorSec += entry.durationSec;
    if (entry.isSpeech) speechDurationSec += entry.durationSec;
    else silenceDurationSec += entry.durationSec;
  }

  await fs.writeFile(concatListPath, `${concatLines.join('\n')}\n`, 'utf8');

  const finalPath = path.join(outputDir, blueprint.outputFileName);
  const tmpMp3Path = path.join(cacheDir, `${blueprint.outputFileName}.tmp.mp3`);

  await execFileAsync(
    'ffmpeg',
    [
      '-y',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      concatListPath,
      '-ar',
      '24000',
      '-ac',
      '1',
      '-codec:a',
      'libmp3lame',
      '-b:a',
      '48k',
      '-write_xing',
      '0',
      '-id3v2_version',
      '3',
      '-metadata',
      `title=${blueprint.title}`,
      '-metadata',
      'artist=easy9band IELTS Academic',
      tmpMp3Path,
    ],
    { timeout: 300_000 },
  );

  await fs.rename(tmpMp3Path, finalPath);
  const stat = await fs.stat(finalPath);
  const totalDurationSec = await probeDurationSec(finalPath);

  completedSteps = totalSteps;
  report('Аудиодорожка готова', 'done');

  return {
    variantId,
    outputPath: finalPath,
    publicUrl: `/mock/listening/${blueprint.outputFileName}`,
    totalDurationSec: Number(totalDurationSec.toFixed(1)),
    speechDurationSec: Number(speechDurationSec.toFixed(1)),
    silenceDurationSec: Number(silenceDurationSec.toFixed(1)),
    fileSizeBytes: stat.size,
    cues,
  };
}

export function getAllListeningVariantIds(): ListeningVariantId[] {
  return [...LISTENING_VARIANT_IDS];
}
