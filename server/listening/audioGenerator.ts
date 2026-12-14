import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { GoogleGenAI } from '@google/genai';
import {
  LISTENING_AUDIO_BLUEPRINTS,
  LISTENING_VARIANT_IDS,
  type ListeningVariantId,
  type SpeakerVoiceSpec,
  type TimelineSegment,
  type VariantAudioBlueprint,
} from './mockListeningScripts.js';

const execFileAsync = promisify(execFile);

let cachedTtsClient: GoogleGenAI | null = null;
let cachedKey = '';

function getTtsClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Set GEMINI_API_KEY in Settings > Secrets or .env before generating IELTS Listening audio.',
    );
  }
  if (!cachedTtsClient || cachedKey !== apiKey) {
    // speechMetadata and speechConfig require v1beta in @google/genai >= 3.0.0
    cachedTtsClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedKey = apiKey;
  }
  return cachedTtsClient;
}

export interface AudioGenerationProgress {
  variantId: ListeningVariantId;
  completedSteps: number;
  totalSteps: number;
  currentLabel: string;
  phase: 'synthesizing' | 'assembling' | 'done';
  batchIndex?: number;
  batchTotal?: number;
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

export interface ExistingAudioFileInfo {
  exists: boolean;
  sizeBytes: number;
  durationSec: number | null;
}

export async function checkAudioTooling(): Promise<{
  hasGeminiKey: boolean;
  hasFfmpeg: boolean;
  hasFfprobe: boolean;
  existingFiles: Record<ListeningVariantId, ExistingAudioFileInfo>;
}> {
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY?.trim());
  let hasFfmpeg = false;
  let hasFfprobe = false;
  try {
    await execFileAsync('ffmpeg', ['-version'], { timeout: 5000 });
    hasFfmpeg = true;
  } catch {
    hasFfmpeg = false;
  }
  try {
    await execFileAsync('ffprobe', ['-version'], { timeout: 5000 });
    hasFfprobe = true;
  } catch {
    hasFfprobe = false;
  }

  const existingFiles = {} as Record<ListeningVariantId, ExistingAudioFileInfo>;
  for (const id of LISTENING_VARIANT_IDS) {
    existingFiles[id] = { exists: false, sizeBytes: 0, durationSec: null };
  }

  for (const variantId of LISTENING_VARIANT_IDS) {
    const bp = LISTENING_AUDIO_BLUEPRINTS[variantId];
    const targetPath = path.resolve(process.cwd(), 'public', 'mock', 'listening', bp.outputFileName);
    try {
      const stat = await fs.stat(targetPath);
      if (stat.isFile() && stat.size > 0) {
        let durationSec: number | null = null;
        if (hasFfprobe) {
          try {
            durationSec = await probeDurationSec(targetPath);
          } catch {
            durationSec = null;
          }
        }
        existingFiles[variantId] = { exists: true, sizeBytes: stat.size, durationSec };
      }
    } catch {
      // missing file
    }
  }

  return { hasGeminiKey, hasFfmpeg, hasFfprobe, existingFiles };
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
      const isAuthOrInvalid =
        msg.includes('400') ||
        msg.includes('401') ||
        msg.includes('403') ||
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('not configured');
      if (isAuthOrInvalid || attempt === maxAttempts) {
        throw new Error(`[${label}] ${msg}`);
      }
      const baseDelay = Math.min(20000, 1800 * 2 ** (attempt - 1));
      const jitter = Math.round(baseDelay * (0.75 + Math.random() * 0.5));
      await sleep(jitter);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

function extractAudioBase64(response: {
  candidates?: Array<{
    finishReason?: unknown;
    content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> };
  }>;
}): string {
  const candidate = response.candidates?.[0];
  const parts = candidate?.content?.parts ?? [];
  const audioPart = parts.find(
    (p) => p.inlineData?.data && (!p.inlineData.mimeType || p.inlineData.mimeType.startsWith('audio/')),
  );
  const data = audioPart?.inlineData?.data;
  if (!data) {
    throw new Error(
      `Gemini TTS returned an empty audio payload (finishReason=${String(candidate?.finishReason ?? 'unknown')}).`,
    );
  }
  return data;
}

async function synthesizeSingleSpeakerWav(
  speaker: SpeakerVoiceSpec,
  text: string,
  outRawWavPath: string,
): Promise<void> {
  const ttsAi = getTtsClient();
  const response = await ttsAi.models.generateContent({
    model: 'gemini-3.8-flash-lite-tts',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text,
            speechMetadata: {
              style: speaker.style,
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: speaker.voice },
        },
      },
    },
  });

  const base64Audio = extractAudioBase64(response);
  await fs.writeFile(outRawWavPath, Buffer.from(base64Audio, 'base64'));
}

async function synthesizeMultiSpeakerWav(
  speakers: [SpeakerVoiceSpec, SpeakerVoiceSpec],
  turns: { speaker: string; text: string }[],
  outRawWavPath: string,
): Promise<void> {
  const ttsAi = getTtsClient();
  const speakerMap = new Map(speakers.map((s) => [s.name, s]));
  const parts = turns.map((turn) => {
    const spec = speakerMap.get(turn.speaker) ?? speakers[0];
    return {
      text: `${turn.speaker}: ${turn.text}`,
      speechMetadata: {
        speaker: spec.name,
        style: spec.style,
      },
    };
  });

  const response = await ttsAi.models.generateContent({
    model: 'gemini-3.8-flash-tts',
    contents: [{ role: 'user', parts }],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        multiSpeakerVoiceConfig: {
          speakerVoiceConfigs: [
            {
              speaker: speakers[0].name,
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: speakers[0].voice },
              },
            },
            {
              speaker: speakers[1].name,
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: speakers[1].voice },
              },
            },
          ],
        },
      },
    },
  });

  const base64Audio = extractAudioBase64(response);
  if (!base64Audio) {
    throw new Error('Gemini Multi-Speaker TTS returned an empty audio payload.');
  }
  await fs.writeFile(outRawWavPath, Buffer.from(base64Audio, 'base64'));
}

async function normalizeSpeechWav(rawWavPath: string, normWavPath: string): Promise<void> {
  await execFileAsync(
    'ffmpeg',
    [
      '-y',
      '-i',
      rawWavPath,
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
  const safeSeconds = Math.max(0.2, Number(seconds.toFixed(2)));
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
      `sine=frequency=659.25:sample_rate=24000:duration=0.35`,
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

function getSegmentCacheHash(blueprint: VariantAudioBlueprint, segment: TimelineSegment): string {
  if (segment.kind === 'examiner') {
    return sha1Short({ kind: 'examiner', voice: blueprint.examiner, text: segment.text });
  }
  if (segment.kind === 'monologue') {
    return sha1Short({ kind: 'monologue', speaker: segment.speaker, text: segment.text });
  }
  if (segment.kind === 'dialogue') {
    return sha1Short({ kind: 'dialogue', speakers: segment.speakers, turns: segment.turns });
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

  const tooling = await checkAudioTooling();
  if (!tooling.hasFfmpeg || !tooling.hasFfprobe) {
    throw new Error('FFmpeg / FFprobe binaries are required on PATH to assemble the MP3 track.');
  }
  if (!tooling.hasGeminiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add GEMINI_API_KEY in Settings > Secrets or .env before generating audio.',
    );
  }

  const cacheDir = path.resolve(process.cwd(), '.cache', 'listening-tts', variantId);
  const outputDir = path.resolve(process.cwd(), 'public', 'mock', 'listening');
  await fs.mkdir(cacheDir, { recursive: true });
  await fs.mkdir(outputDir, { recursive: true });

  const speechSegments = blueprint.segments.filter(
    (s) => s.kind === 'examiner' || s.kind === 'monologue' || s.kind === 'dialogue',
  );
  const totalSteps = speechSegments.length + 2; // +silence/chime prep + final MP3 encode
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

  // 1. Synthesize & normalize all speech segments (using content-hashed cache)
  for (const seg of blueprint.segments) {
    if (seg.kind !== 'examiner' && seg.kind !== 'monologue' && seg.kind !== 'dialogue') {
      continue;
    }

    report(seg.label, 'synthesizing');
    const hash = getSegmentCacheHash(blueprint, seg);
    const rawWav = path.join(cacheDir, `${seg.id}-${hash}.raw.wav`);
    const normWav = path.join(cacheDir, `${seg.id}-${hash}.norm.wav`);

    if (!(await fileExistsNonEmpty(normWav))) {
      if (!(await fileExistsNonEmpty(rawWav))) {
        await withRetry(async () => {
          if (seg.kind === 'examiner') {
            await synthesizeSingleSpeakerWav(blueprint.examiner, seg.text, rawWav);
          } else if (seg.kind === 'monologue') {
            await synthesizeSingleSpeakerWav(seg.speaker, seg.text, rawWav);
          } else {
            await synthesizeMultiSpeakerWav(seg.speakers, seg.turns, rawWav);
          }
        }, seg.id);
      }
      await normalizeSpeechWav(rawWav, normWav);
    }

    const durationSec = await probeDurationSec(normWav);
    resolvedWavById.set(seg.id, { path: normWav, durationSec, isSpeech: true });
    completedSteps += 1;
    report(seg.label, 'synthesizing');
  }

  // 2. Calibrate reading/check silences gently if enabled so total runtime hits ~32:00 (30m + 2m transfer)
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
            minSec: seg.id.includes('p4-read') ? 30 : 18,
            maxSec: seg.id.includes('p4-read') ? 55 : 42,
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

  // 3. Generate silence and chime WAVs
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

  // 4. Concatenate into ONE single continuous 96kbps CBR mono MP3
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
      '96k',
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
