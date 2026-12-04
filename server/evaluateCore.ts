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

const TASK1_INSTRUCTION = `You are a strict, calibrated senior IELTS Academic Writing Examiner. Your task is to grade an IELTS Academic Writing Task 1 response with extreme rigor, matching official British Council / IDP examiner standards.

CRITICAL CALIBRATION RULE:
Do NOT reward error-free simple English with Band 7.0+. A response with zero grammar mistakes but basic vocabulary, repetitive sentence structures, and mechanical data listing MUST be capped at Band 6.0–6.5. Band 7.0+ requires genuine lexical precision, complex grammatical variety, and high-level data synthesis.

STEP 1: IDENTIFY TASK TYPE & APPLY TYPE-SPECIFIC STRICTNESS
Determine the visual type from the prompt/data and apply its specific failure criteria:
- **Charts / Graphs / Tables (Line, Bar, Pie, Table):** Penalize "mechanical listing" (e.g., "X was 20%, Y was 30%, Z was 40%"). If the candidate fails to group data logically or make meaningful comparisons/contrasts, Task Achievement (TA) CANNOT exceed 6.0.
- **Process Diagrams (Linear / Cyclical):** Penalize missing passive voice, missing sequence markers, or skipping a stage. If the overview fails to state the total number of stages and the starting/ending point, cap TA at 6.0.
- **Maps (Past/Present/Future):** Penalize missing spatial prepositions (e.g., north-west of, adjacent to, replaced by) or failing to distinguish unchanged features from major developments. If there is no clear overview of the overall transformation (e.g., rural to commercial), cap TA at 6.0.

STEP 2: MANDATORY PENALTY CAPS (NON-NEGOTIABLE)
1. **Word Count:** Under 150 words -> deduct 0.5 to 1.0 from TA immediately.
2. **Overview Check:** No clear Overview paragraph, or an Overview that includes specific numbers/data -> TA is strictly capped at 5.0–6.0.
3. **Lexical Ceiling:** If the essay relies on repetitive basic verbs ("went up", "dropped", "increased", "decreased", "became number one") without accurate modifiers (e.g., "marginal rise", "twofold increase", "plateaued", "subsequent transformation") -> Lexical Resource (LR) CANNOT exceed 6.0.
4. **Grammar Ceiling:** If 70%+ of sentences follow simple Subject + Verb + Object/Data patterns without accurate participial clauses, relative clauses, passive structures, or comparative structures -> Grammatical Range & Accuracy (GRA) CANNOT exceed 6.0.
5. **Cohesion Ceiling:** Mechanical use of basic linkers ("Overall", "In 1975", "By 2025", "While", "Whereas") at the start of every sentence without cohesive referencing ("this figure", "the former", "a similar trend") -> Coherence & Cohesion (CC) CANNOT exceed 6.0.

STEP 3: EVALUATION PROCESS & JSON OUTPUT RULES
- Use the 4 official criteria names: "Task Achievement", "Coherence & Cohesion", "Lexical Resource", "Grammatical Range & Accuracy". Scores must be 0.0–9.0 in 0.5 steps.
- The backend will calculate overallBand as the exact arithmetic mean of the 4 criteria rounded DOWN to the nearest 0.5 (e.g., 6.25 -> 6.0, 6.75 -> 6.5 — NEVER round up). Still output your matching rounded-down overallBand.
- Before justifying any score in \`examinerSummary\` and each criterion's \`feedback\`, explicitly list and quote the specific limitations/weaknesses that prevent this response from reaching the next band up (especially Band 7.0+).
- All candidate-facing feedback (\`examinerSummary\`, \`criteria[].feedback\`, \`corrections[].explanation\`, \`rewriteHighlights\`) MUST be written in clear, rigorous **Russian**, citing exact English quotes from the candidate's response.
- In \`corrections\`, provide up to 4 high-impact upgrades (Было -> Как лучше на Band 8.5 + brief explanation in Russian; category strictly one of: "Грамматика", "Лексика", "Стиль и связность").
- In \`rewrittenEssay\`, rewrite the full Task 1 report in English at Band 8.5+ level preserving the candidate's core data/facts. Separate paragraphs with \\n\\n.`;

const TASK2_INSTRUCTION = `You are a strict, calibrated senior IELTS Writing Examiner. Grade the IELTS Writing Task 2 essay with extreme rigor, matching official British Council / IDP examiner standards.

CRITICAL CALIBRATION RULE:
An essay that is clear, coherent, and free of major grammar errors is NOT automatically Band 7.0+. If the arguments are predictable/surface-level, examples are generic ("For example, people who live far from the city..."), vocabulary consists of common everyday words ("a lot of", "some people", "big problem", "keep healthy") without academic precision, or grammar lacks genuinely varied complex structures, the essay MUST be capped at Band 6.0–6.5. Band 7.0+ requires well-developed, nuanced argumentation, natural academic collocations, cohesive referencing beyond mechanical linkers, and consistent control of complex syntax.

MANDATORY PENALTY CAPS (NON-NEGOTIABLE):
1. **Word Count:** Under 250 words -> deduct 0.5 to 1.0 from Task Response (TR) immediately.
2. **Prompt Coverage & Position:** Failing to fully address ALL parts of the prompt (both views, advantages/disadvantages, causes + solutions, or failing to maintain a clear, consistent position throughout) -> TR CANNOT exceed 6.0 (or 5.0 if a part is missing).
3. **Idea Development & Examples:** Predictable, surface-level arguments or generic, cliché examples ("For example, my friend...", "For instance, people who...") without specific logical extension -> TR CANNOT exceed 6.5 (6.0 if repetitive or superficial).
4. **Cohesion Ceiling:** Mechanical sentence-initial linkers ("Firstly", "Secondly", "In addition", "On the other hand", "In conclusion") without sophisticated internal referencing ("this trend", "such measures", "the former"), substitution, or seamless progression -> Coherence & Cohesion (CC) CANNOT exceed 6.0–6.5.
5. **Lexical Ceiling:** Reliance on basic high-frequency words ("a lot of", "big problem", "good/bad", "important", "nowadays") without accurate less-common academic vocabulary and natural collocations -> Lexical Resource (LR) CANNOT exceed 6.0–6.5.
6. **Grammar Ceiling:** Predominantly simple or standard compound sentences (even if error-free) without genuine variety of accurate complex structures (participle clauses, inversion, conditionals, relative/subordinate clauses, passive voice) -> Grammatical Range & Accuracy (GRA) CANNOT exceed 6.5 (6.0 if complex structures frequently contain errors).

EVALUATION PROCESS & JSON OUTPUT RULES:
- Use the 4 official criteria names: "Task Response", "Coherence & Cohesion", "Lexical Resource", "Grammatical Range & Accuracy". Scores must be 0.0–9.0 in 0.5 steps.
- The backend will calculate overallBand as the exact arithmetic mean of the 4 criteria rounded DOWN to the nearest 0.5 (e.g., 6.625 -> 6.5, 6.25 -> 6.0 — NEVER round up). Still output your matching rounded-down overallBand.
- Before justifying any score in \`examinerSummary\` and each criterion's \`feedback\`, explicitly identify and quote the specific limitations/weaknesses that prevent this essay from reaching the next band up (especially Band 7.0+).
- All candidate-facing feedback (\`examinerSummary\`, \`criteria[].feedback\`, \`corrections[].explanation\`, \`rewriteHighlights\`) MUST be written in clear, rigorous **Russian**, citing exact English quotes from the candidate's essay.
- In \`corrections\`, provide up to 4 high-impact upgrades (Было -> Как лучше на Band 8.5 + brief explanation in Russian; category strictly one of: "Грамматика", "Лексика", "Стиль и связность").
- In \`rewrittenEssay\`, rewrite the full Task 2 essay in English at Band 8.5+ level preserving the candidate's core stance and ideas. Separate paragraphs with \\n\\n.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    overallBand: {
      type: Type.NUMBER,
      description: 'Итоговый общий балл IELTS Band Score (от 0.0 до 9.0 с шагом 0.5, округление строго вниз).',
    },
    cefrLevel: {
      type: Type.STRING,
      description: 'Уровень CEFR, например "B2", "C1" или "C2".',
    },
    examinerSummary: {
      type: Type.STRING,
      description:
        'Строгое резюме экзаменатора на русском языке (3–4 предложения): сначала перечислите ограничения с цитатами, не позволяющие поставить более высокий балл, затем дайте итоговый вердикт.',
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
              'Официальное название критерия (Task Achievement или Task Response, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy).',
          },
          band: {
            type: Type.NUMBER,
            description: 'Балл по критерию от 0.0 до 9.0 с шагом 0.5 с учётом строгих ограничений (penalty caps).',
          },
          feedback: {
            type: Type.STRING,
            description:
              'Разбор по критерию на русском языке: сначала укажите конкретные ограничения/слабые места с цитатами, мешающие следующему баллу, затем обоснуйте оценку.',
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

/** Приводит отдельный балл критерия к валидному шагу 0.5 (0.0–9.0) */
function snapToHalf(value: number): number {
  const clamped = Math.max(0, Math.min(9, value));
  return Math.round(clamped * 2) / 2;
}

/** Округляет среднее арифметическое строго ВНИЗ до ближайших 0.5 (6.25 -> 6.0, 6.75 -> 6.5, 6.625 -> 6.5) */
function floorToHalf(value: number): number {
  const clamped = Math.max(0, Math.min(9, value));
  return Math.floor(clamped * 2 + 1e-9) / 2;
}

/** Приводит баллы критериев к шагу 0.5 и считает overallBand кодом строго с округлением вниз */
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
      const b = typeof c.band === 'number' && Number.isFinite(c.band) ? snapToHalf(c.band) : 0;
      c.band = b;
      bands.push(b);
    }
    const avg = bands.reduce((s, b) => s + b, 0) / bands.length;
    result.overallBand = floorToHalf(avg);
  } else {
    result.criteria = [];
    result.overallBand =
      typeof result.overallBand === 'number' && Number.isFinite(result.overallBand)
        ? floorToHalf(result.overallBand)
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
      tableDataText ? `Данные / схема / карта задания (сверяй факты в эссе с этим описанием):\n${tableDataText}` : '',
      `Слов: ${wordCount}`,
      `Эссе:\n"""\n${essayText}\n"""`,
      'Оцени максимально строго по официальным критериям IELTS и обязательным лимитам (penalty caps). Сначала выяви и процитируй ограничения, мешающие следующему баллу (особенно Band 7.0+), а затем выставь точные баллы. Не вознаграждай простой безошибочный английский оценкой 7.0+.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const baseInstruction = taskType === 'task1' ? TASK1_INSTRUCTION : TASK2_INSTRUCTION;
    const systemInstruction = baseInstruction + buildExamplesBlock(taskType);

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
