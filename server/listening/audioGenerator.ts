import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  LISTENING_AUDIO_BLUEPRINTS,
  LISTENING_VARIANT_IDS,
  type ListeningVariantId,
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

interface KokoroSummaryEntry {
  variantId: ListeningVariantId;
  outputPath: string;
  totalDurationSec: number;
  audioDurationSecCeil: number;
  speechDurationSec: number;
  silenceDurationSec: number;
  fileSizeBytes: number;
}

/**
 * Generates a single-track ~32-minute IELTS Academic Listening MP3 using
 * local Kokoro-82M neural voices (scripts/kokoro-listening-builder.py).
 *
 * Configure paths via environment variables if running outside default setup:
 *   KOKORO_PYTHON       — path to Python executable with kokoro-onnx installed
 *   KOKORO_ONNX_PATH    — path to kokoro-v1.0.onnx
 *   KOKORO_VOICES_PATH  — path to voices-v1.0.bin
 *   FFMPEG_PATH         — path to ffmpeg binary (defaults to "ffmpeg")
 */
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

  const projectRoot = process.cwd();
  const cacheDir = path.resolve(projectRoot, '.cache', 'listening-kokoro');
  const outputDir = path.resolve(projectRoot, 'public', 'mock', 'listening');
  await fs.mkdir(cacheDir, { recursive: true });
  await fs.mkdir(outputDir, { recursive: true });

  const blueprintsJsonPath = path.join(cacheDir, 'blueprints.json');
  const summaryJsonPath = path.join(cacheDir, `summary-${variantId}.json`);
  await fs.writeFile(blueprintsJsonPath, JSON.stringify(LISTENING_AUDIO_BLUEPRINTS), 'utf8');

  const pythonExe = process.env.KOKORO_PYTHON || 'python';
  const onnxPath =
    process.env.KOKORO_ONNX_PATH || path.resolve(projectRoot, 'models', 'kokoro-v1.0.onnx');
  const voicesPath =
    process.env.KOKORO_VOICES_PATH || path.resolve(projectRoot, 'models', 'voices-v1.0.bin');
  const ffmpegExe = process.env.FFMPEG_PATH || 'ffmpeg';
  const builderScript = path.resolve(projectRoot, 'scripts', 'kokoro-listening-builder.py');

  options?.onProgress?.({
    variantId,
    completedSteps: 0,
    totalSteps: 2,
    currentLabel: `Синтез живых голосов Kokoro-82M (${variantId})`,
    phase: 'synthesizing',
  });

  await execFileAsync(
    pythonExe,
    [
      builderScript,
      '--blueprints-json',
      blueprintsJsonPath,
      '--onnx',
      onnxPath,
      '--voices',
      voicesPath,
      '--ffmpeg',
      ffmpegExe,
      '--cache-dir',
      cacheDir,
      '--output-dir',
      outputDir,
      '--variants',
      variantId,
      '--summary-json',
      summaryJsonPath,
    ],
    { timeout: 600_000 },
  );

  options?.onProgress?.({
    variantId,
    completedSteps: 1,
    totalSteps: 2,
    currentLabel: 'Мастеринг и проверка дорожки',
    phase: 'assembling',
  });

  const rawSummary = await fs.readFile(summaryJsonPath, 'utf8');
  const parsed = JSON.parse(rawSummary) as KokoroSummaryEntry[];
  const entry = parsed.find((item) => item.variantId === variantId);
  if (!entry) {
    throw new Error(`Kokoro builder finished without summary for ${variantId}`);
  }

  options?.onProgress?.({
    variantId,
    completedSteps: 2,
    totalSteps: 2,
    currentLabel: 'Аудиодорожка готова',
    phase: 'done',
  });

  return {
    variantId,
    outputPath: entry.outputPath,
    publicUrl: `/mock/listening/${blueprint.outputFileName}`,
    totalDurationSec: entry.totalDurationSec,
    speechDurationSec: entry.speechDurationSec,
    silenceDurationSec: entry.silenceDurationSec,
    fileSizeBytes: entry.fileSizeBytes,
    cues: [],
  };
}

export function getAllListeningVariantIds(): ListeningVariantId[] {
  return [...LISTENING_VARIANT_IDS];
}
