import { verifyAdminAuth } from '../schoolCore.js';
import {
  checkAudioTooling,
  generateListeningAudioTrack,
  type AudioGenerationProgress,
  type AudioGenerationResult,
} from './audioGenerator.js';
import {
  LISTENING_VARIANT_IDS,
  type ListeningVariantId,
} from './mockListeningScripts.js';

type CoreResult<T> = { status: number; body: T | { error: string } };

export interface AudioJobStatus {
  running: boolean;
  variantId: ListeningVariantId | null;
  batchMode: boolean;
  progress: AudioGenerationProgress | null;
  lastResult: AudioGenerationResult | null;
  error: string | null;
  startedAt: string | null;
  finishedAt: string | null;
}

const jobState: AudioJobStatus = {
  running: false,
  variantId: null,
  batchMode: false,
  progress: null,
  lastResult: null,
  error: null,
  startedAt: null,
  finishedAt: null,
};

function isListeningVariantId(value: unknown): value is ListeningVariantId {
  return typeof value === 'string' && (LISTENING_VARIANT_IDS as string[]).includes(value);
}

export async function handleListeningAudioGet(
  authHeader?: string | null,
): Promise<CoreResult<{ tooling: Awaited<ReturnType<typeof checkAudioTooling>>; job: AudioJobStatus }>> {
  if (!verifyAdminAuth(authHeader)) {
    return { status: 401, body: { error: 'Требуется вход по PIN-коду организатора.' } };
  }
  const tooling = await checkAudioTooling();
  return {
    status: 200,
    body: {
      tooling,
      job: { ...jobState },
    },
  };
}

export async function handleListeningAudioPost(
  rawBody: unknown,
  authHeader?: string | null,
): Promise<CoreResult<{ started: boolean; job: AudioJobStatus }>> {
  if (!verifyAdminAuth(authHeader)) {
    return { status: 401, body: { error: 'Требуется вход по PIN-коду организатора.' } };
  }

  if (process.env.VERCEL) {
    return {
      status: 400,
      body: {
        error:
          'Генерация 32-минутного MP3 превышает 60-секундный лимит Vercel Serverless. Запустите генерацию локально через npm run generate:listening (или в Node-сервере) и загрузите MP3 в public/mock/listening/.',
      },
    };
  }

  if (jobState.running) {
    return {
      status: 409,
      body: {
        error: `Генерация аудио для варианта ${jobState.variantId ?? ''} уже выполняется.`,
      },
    };
  }

  const variantRaw =
    typeof rawBody === 'object' && rawBody !== null && 'variantId' in rawBody
      ? (rawBody as { variantId?: unknown }).variantId
      : null;

  const tooling = await checkAudioTooling();
  if (!tooling.hasGeminiKey) {
    return {
      status: 503,
      body: { error: 'Сервис синтеза речи не активен в текущем окружении.' },
    };
  }
  if (!tooling.hasFfmpeg || !tooling.hasFfprobe) {
    return {
      status: 400,
      body: { error: 'На сервере не найден FFmpeg/FFprobe для сборки единой MP3-дорожки.' },
    };
  }

  let queue: ListeningVariantId[];
  let batchMode = false;

  if (variantRaw === 'missing' || variantRaw === 'all') {
    queue = LISTENING_VARIANT_IDS.filter((id) => !tooling.existingFiles[id]?.exists);
    if (queue.length === 0) {
      return {
        status: 400,
        body: { error: 'Все 6 аудиодорожек (v1–v6) уже собраны.' },
      };
    }
    batchMode = true;
  } else if (isListeningVariantId(variantRaw)) {
    queue = [variantRaw];
  } else {
    queue = ['v2'];
  }

  jobState.running = true;
  jobState.batchMode = batchMode;
  jobState.variantId = queue[0];
  jobState.progress = {
    variantId: queue[0],
    completedSteps: 0,
    totalSteps: 1,
    currentLabel: 'Запуск синтеза речи…',
    phase: 'synthesizing',
    ...(batchMode ? { batchIndex: 1, batchTotal: queue.length } : {}),
  };
  jobState.lastResult = null;
  jobState.error = null;
  jobState.startedAt = new Date().toISOString();
  jobState.finishedAt = null;

  void (async () => {
    try {
      let lastRes: AudioGenerationResult | null = null;
      for (let idx = 0; idx < queue.length; idx++) {
        const vid = queue[idx];
        jobState.variantId = vid;
        lastRes = await generateListeningAudioTrack(vid, {
          onProgress: (p) => {
            jobState.progress = batchMode
              ? { ...p, batchIndex: idx + 1, batchTotal: queue.length }
              : p;
          },
        });
        jobState.lastResult = lastRes;
      }
      jobState.running = false;
      jobState.finishedAt = new Date().toISOString();
    } catch (err) {
      jobState.running = false;
      jobState.error = err instanceof Error ? err.message : 'Ошибка генерации аудио.';
      jobState.finishedAt = new Date().toISOString();
    }
  })();

  return {
    status: 202,
    body: {
      started: true,
      job: { ...jobState },
    },
  };
}
