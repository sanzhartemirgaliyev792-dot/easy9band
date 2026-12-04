/**
 * Случайный выбор варианта без повторов.
 * Сначала выдаются ещё не пройденные варианты. Когда пройдены все, круг начинается заново
 * (при этом тот, что был последним, повторно подряд не выпадает, если есть выбор).
 *
 * scope: название раздела, например 'mock-reading', 'mock-writing', 'training-reading'.
 */

const seenKey = (scope: string) => `variants_seen_${scope}`;
const lastKey = (scope: string) => `variants_last_${scope}`;

function readSeen(scope: string): string[] {
  try {
    const raw = localStorage.getItem(seenKey(scope));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

function writeSeen(scope: string, ids: string[]) {
  try {
    localStorage.setItem(seenKey(scope), JSON.stringify(ids));
  } catch {
    // ignore
  }
}

/** Отметить вариант как пройденный (вызывать, когда работа сдана) */
export function markVariantSeen(scope: string, id: string) {
  const seen = readSeen(scope);
  if (!seen.includes(id)) writeSeen(scope, [...seen, id]);
  try {
    localStorage.setItem(lastKey(scope), id);
  } catch {
    // ignore
  }
}

/** Выбрать случайный вариант из списка */
export function pickVariant<T extends { id: string }>(
  scope: string,
  variants: T[],
  excludeId?: string,
): T {
  if (variants.length === 1) return variants[0];

  let seen = readSeen(scope).filter((id) => variants.some((v) => v.id === id));
  let pool = variants.filter((v) => !seen.includes(v.id) && v.id !== excludeId);

  if (pool.length === 0) {
    // все пройдены (или остался только excludeId): начинаем новый круг
    let last: string | null = excludeId ?? null;
    if (!last) {
      try {
        last = localStorage.getItem(lastKey(scope));
      } catch {
        // ignore
      }
    }
    seen = [];
    writeSeen(scope, []);
    pool = variants.filter((v) => v.id !== last);
    if (pool.length === 0) pool = variants;
  }

  return pool[Math.floor(Math.random() * pool.length)];
}
