const KEY_PREFIX = 'easy9band_seen_';

// Выбирает случайный id из poolIds, который ещё не показывали.
// Когда показаны все, круг начинается заново.
export function pickUnseen(poolIds: string[], bucket: string, avoidId?: string): string {
  let seen: string[] = [];
  try {
    const raw = localStorage.getItem(KEY_PREFIX + bucket);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        seen = parsed.filter((x): x is string => typeof x === 'string');
      }
    }
  } catch {
    // хранилище недоступно — не страшно
  }

  // выкидываем из «показанных» то, чего уже нет в списке
  seen = seen.filter((id) => poolIds.includes(id));
  let fresh = poolIds.filter((id) => !seen.includes(id) && id !== avoidId);

  // всё показано — начинаем новый круг
  if (fresh.length === 0) {
    seen = [];
    fresh = poolIds.filter((id) => id !== avoidId);
    if (fresh.length === 0) fresh = poolIds;
  }

  const chosen = fresh[Math.floor(Math.random() * fresh.length)];
  seen.push(chosen);

  try {
    localStorage.setItem(KEY_PREFIX + bucket, JSON.stringify(seen));
  } catch {
    // ignore
  }

  return chosen;
}
