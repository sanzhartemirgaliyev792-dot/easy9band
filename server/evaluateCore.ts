import { GoogleGenAI, Type } from '@google/genai';

const MODEL_CANDIDATES = ['gemini-3.1-flash-lite'] as const;

/* ------------------------------------------------------------------ *
 *  ЭТАЛОННЫЕ ПРИМЕРЫ ДЛЯ КАЛИБРОВКИ
 *  Сюда вставляйте эссе с ОФИЦИАЛЬНЫМ баллом и комментарием экзаменатора
 *  (из PDF «Academic Writing sample materials and examiner comments»).
 *  Если массив пустой, проверка просто работает без примеров.
 *  Шаблон одного примера:
 *
 *  {
 *    taskType: 'task2',
 *    band: 7,
 *    essay: `...текст эссе...`,
 *    examinerComment: `...комментарий экзаменатора...`,
 *  },
 * ------------------------------------------------------------------ */
interface CalibrationExample {
  taskType: 'task1' | 'task2';
  band: number;
  essay: string;
  examinerComment: string;
}

const CALIBRATION_EXAMPLES: CalibrationExample[] = [
  // вставьте примеры сюда
];

function buildExamplesBlock(taskType: 'task1' | 'task2'): string {
  const items = CALIBRATION_EXAMPLES.filter((e) => e.taskType === taskType);
  if (items.length === 0) return '';
  const body = items
    .map(
      (e, i) =>
        `--- REFERENCE ${i + 1}: official Band ${e.band.toFixed(1)} ---\nESSAY:\n"""\n${e.essay}\n"""\nEXAMINER COMMENT:\n${e.examinerComment}`,
    )
    .join('\n\n');
  return `\n\nOFFICIAL REFERENCE SCRIPTS (use them to calibrate how strict to be; do not copy their wording):\n\n${body}`;
}

const BASE_INSTRUCTION = `You are a strict, conservative British IELTS Examiner evaluating IELTS Writing Task 1 and Task 2 under official IELTS band descriptors.
Оценивай строго и объективно по 4 критериям IELTS Writing (на русском языке, кратко и по делу):
1. Task Achievement (Task 1) / Task Response (Task 2)
2. Coherence & Cohesion
3. Lexical Resource
4. Grammatical Range & Accuracy

ПРАВИЛА КАЛИБРОВКИ (очень важно, модели склонны завышать):
- Исходная точка для аккуратной работы с ясной структурой — Band 6.0. Выше поднимай только при конкретных доказательствах в тексте.
- Балл по критерию можно ставить, только если ты можешь процитировать из эссе пример, подтверждающий этот уровень. Нет сильного примера — не ставь этот балл.
- Если работа без явных ошибок, но простая и шаблонная, это 6.0–6.5, а не 7.5–8.0. Отсутствие ошибок само по себе не даёт высокий балл.
- Шаблонные связки (Firstly, Overall, In contrast, Meanwhile, In conclusion) и общие фразы сами по себе не дают 7+ ни по Coherence, ни по Lexical Resource.
- Опорные уровни:
  * Band 6: аккуратная структура, но связки механические или повторяются; лексика достаточная, но без точности и редких слов; простые и сложные предложения смешаны, сложные заметно менее точны; ошибки редко мешают пониманию.
  * Band 7: гибкое и логичное построение; заметны менее частотные слова и понимание коллокаций, мелкие неточности; разнообразные сложные конструкции, много предложений без ошибок.
  * Band 8: свободное, точное и естественное использование лексики и грамматики, ошибки редки и случайны, идеи глубоко развиты. 8.0+ требует практически безупречного, естественного английского.
- Task 1: сверяй цифры в эссе с данными из задания. Неверные цифры, интерпретации вместо описания и отсутствие чёткого общего обзора (overview) серьёзно снижают Task Achievement. Нет ясного overview — Task Achievement не выше 5.0.
- Task 2: оценивай, полностью ли рассмотрены ВСЕ части вопроса и развиты ли аргументы примерами. Общие рассуждения без развития ограничивают Task Response уровнем 6.0.
- При сомнении между двумя значениями на 0.5 выбирай меньшее.
- Учитывай объём слов (<150 для Task 1, <250 для Task 2 снижает Task Achievement / Task Response).
- Баллы критериев: 0.0–9.0 с шагом 0.5. Итоговый overallBand будет пересчитан программно, ты просто указывай честные баллы критериев.
- В feedback и examinerSummary приводи конкретные цитаты из текста кандидата и объясняй, почему балл не выше.
- В corrections дай до 4 ключевых правок (Было -> Как лучше на Band 8.5 + краткое пояснение).
- В rewrittenEssay перепиши эссе на уровень Band 8.5+, сохранив смысл и идеи автора. Раздели абзацы через \\n\\n.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    overallBand: {
      type: Type.NUMBER,
      description: 'Итоговый общий балл IELTS Band Score (от 0.0 до 9.0 с шагом 0.5).',
    },
    cefrLevel: {
      type: Type.STRING,
      description: 'Уровень CEFR, например "B2", "C1" или "C2".',
    },
    examinerSummary: {
      type: Type.STRING,
      description: 'Краткое строгое резюме экзаменатора на русском языке (2–3 предложения).',
    },
    criteria: {
      type: Type.ARRAY,
      description: 'Оценка строго по 4 официальным критериям IELTS.',
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description:
              'Официальное название критерия (Task Response / Task Achievement, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy).',
          },
          band: {
            type: Type.NUMBER,
            description: 'Балл по критерию от 0.0 до 9.0 с шагом 0.5.',
          },
          feedback: {
            type: Type.STRING,
            description: 'Краткий разбор по критерию на русском языке с примерами из текста.',
          },
        },
        required: ['name', 'band', 'feedback'],
      },
    },
    corrections: {
      type: Type.ARRAY,
      description: 'Список ключевых правок в формате Было -> Как лучше на Band 8.5.',
      items: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            description: 'Категория: "Грамматика", "Лексика" или "Стиль и связность".',
          },
          original: {
            type: Type.STRING,
            description: 'Фрагмент из текста пользователя (Было).',
          },
          improved: {
            type: Type.STRING,
            description: 'Улучшенный вариант на Band 8.5 (Как лучше на Band 8.5).',
          },
          explanation: {
            type: Type.STRING,
            description: 'Краткое пояснение на русском языке.',
          },
        },
        required: ['category', 'original', 'improved', 'explanation'],
      },
    },
    rewrittenEssay: {
      type: Type.STRING,
      description: 'Переписанное на уровень Band 8.5 эссе на английском языке с сохранением идей автора.',
    },
    rewriteHighlights: {
      type: Type.ARRAY,
      description: '2–3 ключевых приёма улучшения до Band 8.5 (на русском).',
      items: {
        type: Type.STRING,
      },
    },
  },
  required: [
    'overallBand',
    'cefrLevel',
    'examinerSummary',
    'criteria',
    'corrections',
    'rewrittenEssay',
    'rewriteHighlights',
  ],
};

interface EvaluateBody {
  taskType?: 'task1' | 'task2';
  topicPrompt?: string;
  tableDataText?: string;
  essayText?: string;
  wordCount?: number;
}

export interface EvaluateResult {
  status: number;
  body: unknown;
}

const MAX_ESSAY_CHARS = 20_000;
const MAX_PROMPT_CHARS = 6_000;

/** Округление до 0.5 по правилам IELTS: .25 -> .5, .75 -> следующая целая */
function roundToHalf(value: number): number {
  const clamped = Math.max(0, Math.min(9, value));
  return Math.round(clamped * 2) / 2;
}

/** Приводит баллы критериев к шагу 0.5 и считает overallBand кодом, а не моделью */
function normalizeScores(parsed: unknown): unknown {
  if (typeof parsed !== 'object' || parsed === null) return parsed;
  const result = parsed as {
    criteria?: { name?: unknown; band?: unknown; feedback?: unknown }[];
    corrections?: unknown[];
    rewriteHighlights?: unknown[];
    rewrittenEssay?: unknown;
    examinerSummary?: unknown;
    cefrLevel?: unknown;
    overallBand?: unknown;
  };

  if (Array.isArray(result.criteria) && result.criteria.length > 0) {
    const bands: number[] = [];
    for (const c of result.criteria) {
      const b = typeof c.band === 'number' && Number.isFinite(c.band) ? roundToHalf(c.band) : 0;
      c.band = b;
      bands.push(b);
    }
    const avg = bands.reduce((s, b) => s + b, 0) / bands.length;
    result.overallBand = roundToHalf(avg);
  } else {
    result.criteria = [];
    result.overallBand =
      typeof result.overallBand === 'number' && Number.isFinite(result.overallBand)
        ? roundToHalf(result.overallBand)
        : 0;
  }

  if (!Array.isArray(result.corrections)) result.corrections = [];
  if (!Array.isArray(result.rewriteHighlights)) result.rewriteHighlights = [];
  if (typeof result.rewrittenEssay !== 'string') result.rewrittenEssay = '';
  if (typeof result.examinerSummary !== 'string') result.examinerSummary = '';
  if (typeof result.cefrLevel !== 'string') result.cefrLevel = 'B2';

  return result;
}

function parseModelJson(rawText: string): unknown {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

function getStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null) {
    const anyErr = err as { status?: unknown; code?: unknown; error?: { code?: unknown } };
    if (typeof anyErr.status === 'number') return anyErr.status;
    if (typeof anyErr.code === 'number') return anyErr.code;
    if (typeof anyErr.error?.code === 'number') return anyErr.error.code;
  }
  return 0;
}

export async function evaluateEssay(rawBody: unknown): Promise<EvaluateResult> {
  try {
    const body = (rawBody ?? {}) as EvaluateBody;
    const taskType = body.taskType === 'task1' ? 'task1' : 'task2';
    const topicPrompt = typeof body.topicPrompt === 'string' ? body.topicPrompt.trim() : '';
    const tableDataText = typeof body.tableDataText === 'string' ? body.tableDataText.trim() : '';
    const essayText = typeof body.essayText === 'string' ? body.essayText.trim() : '';
    const wordCount = typeof body.wordCount === 'number' ? body.wordCount : 0;

    if (!topicPrompt) {
      return { status: 400, body: { error: 'Укажите тему или задание эссе перед проверкой.' } };
    }
    if (!essayText || essayText.length < 20) {
      return { status: 400, body: { error: 'Текст эссе слишком короткий для объективной оценки.' } };
    }
    if (essayText.length > MAX_ESSAY_CHARS || topicPrompt.length > MAX_PROMPT_CHARS || tableDataText.length > MAX_PROMPT_CHARS) {
      return { status: 400, body: { error: 'Текст слишком длинный для проверки. Сократите его и попробуйте снова.' } };
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      console.error('GEMINI_API_KEY is not set on the server.');
      return {
        status: 500,
        body: {
          error: 'API-ключ Gemini (GEMINI_API_KEY) не настроен на сервере. Добавьте его в Settings → Secrets.',
        },
      };
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const taskLabel =
      taskType === 'task1' ? 'IELTS Writing Task 1 (Academic Report, min 150 words)' : 'IELTS Writing Task 2 (Essay, min 250 words)';
    const userPrompt = [
      `Тип задания: ${taskLabel}`,
      `Тема:\n${topicPrompt}`,
      tableDataText ? `Данные таблицы/графика (сверяй с ними цифры в эссе):\n${tableDataText}` : '',
      `Слов: ${wordCount}`,
      `Эссе:\n"""\n${essayText}\n"""`,
      'Перед выставлением баллов найди слабые места работы и подтверди каждый балл цитатой. Не завышай.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const systemInstruction = BASE_INSTRUCTION + buildExamplesBlock(taskType);

    let response;
    let lastError: unknown;
    const maxAttemptsPerModel = 2;

    for (const modelName of MODEL_CANDIDATES) {
      let shouldTryNextModel = false;

      for (let attempt = 1; attempt <= maxAttemptsPerModel; attempt++) {
        try {
          response = await ai.models.generateContent({
            model: modelName,
            contents: userPrompt,
            config: {
              systemInstruction,
              temperature: 0.1,
              maxOutputTokens: 8192,
              responseMimeType: 'application/json',
              responseSchema: RESPONSE_SCHEMA,
            },
          });
          lastError = undefined;
          break;
        } catch (attemptErr: unknown) {
          lastError = attemptErr;
          const msg = attemptErr instanceof Error ? attemptErr.message : String(attemptErr);
          const errStatus = getStatus(attemptErr);

          if (errStatus === 404 || msg.includes('404') || msg.includes('NOT_FOUND')) {
            shouldTryNextModel = true;
            break;
          }

          if (errStatus === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
            shouldTryNextModel = true;
            break;
          }

          const isTransient503 =
            errStatus === 503 || msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('overloaded');

          if (isTransient503) {
            if (attempt < maxAttemptsPerModel) {
              await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
              continue;
            }
            shouldTryNextModel = true;
            break;
          }

          throw attemptErr;
        }
      }

      if (response) break;
      if (!shouldTryNextModel) break;
    }

    if (!response && lastError) {
      throw lastError;
    }

    const rawText = response?.text?.trim();
    if (!rawText) {
      return { status: 502, body: { error: 'Модель вернула пустой ответ. Попробуйте повторить проверку.' } };
    }

    let parsed: unknown;
    try {
      parsed = parseModelJson(rawText);
    } catch (parseErr) {
      console.error('Failed to parse Gemini JSON:', parseErr, rawText.slice(0, 300));
      return {
        status: 502,
        body: { error: 'Модель вернула некорректный формат ответа. Попробуйте повторить проверку.' },
      };
    }

    return { status: 200, body: normalizeScores(parsed) };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    const status = getStatus(err);

    console.error('Evaluation failed:', message);

    if (status === 401 || status === 403 || message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
      return {
        status: status || 401,
        body: { error: 'API-ключ Gemini недействителен или не имеет доступа к модели. Проверьте Settings → Secrets.' },
      };
    }
    if (status === 429 || message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      return { status: 429, body: { error: 'Сервис сейчас перегружен запросами. Подождите немного и попробуйте снова.' } };
    }
    if (status === 503 || message.includes('503') || message.includes('UNAVAILABLE')) {
      return { status: 503, body: { error: 'Сервис временно перегружен. Пожалуйста, повторите проверку через несколько секунд.' } };
    }
    return { status: 500, body: { error: 'Не удалось выполнить проверку. Пожалуйста, попробуйте ещё раз чуть позже.' } };
  }
}
