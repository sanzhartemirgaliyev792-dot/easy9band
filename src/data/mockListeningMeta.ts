export interface MockListeningVariantMeta {
  id: string;
  title: string;
  subtitle: string;
  /**
   * Точная длительность MP3-дорожки варианта в секундах (округлено вверх).
   * Используется для экзаменационного таймера: аудио + 2 минуты на перенос ответов,
   * чтобы запись никогда не обрывалась раньше времени.
   */
  audioDurationSec: number;
}

/** Время на проверку/перенос ответов после окончания записи (computer-delivered IELTS) */
export const LISTENING_TRANSFER_SEC = 120;

/** Запас времени до нажатия «Начать аудио» в экзаменационном режиме */
export const LISTENING_START_GRACE_SEC = 180;

/** Длительность по умолчанию, если вариант не найден (30 мин аудио + паузы) */
export const DEFAULT_LISTENING_AUDIO_SEC = 1920;

export const MOCK_LISTENING_VARIANTS_META: MockListeningVariantMeta[] = [
  {
    id: 'v1',
    title: 'Вариант 1',
    subtitle: 'Greenway Cycle · Rosewood Sanctuary · Aquaponics · Roman Concrete',
    audioDurationSec: 1872, // 31:11.23
  },
  {
    id: 'v2',
    title: 'Вариант 2',
    subtitle: 'Bayside Marina · Ashridge Museum · Microplastics · Sleep Neuroscience',
    audioDurationSec: 1912, // 31:51.62
  },
  {
    id: 'v3',
    title: 'Вариант 3',
    subtitle: 'Oakridge Leisure · Riverside Campus · Urban Microclimates · Deep-Sea Mining',
    audioDurationSec: 1916, // 31:55.40
  },
  {
    id: 'v4',
    title: 'Вариант 4',
    subtitle: 'Meadowbrook Farm · Kewfield Gardens · Bilingualism · Geothermal Energy',
    audioDurationSec: 1818, // 30:17.52
  },
  {
    id: 'v5',
    title: 'Вариант 5',
    subtitle: 'Harbourside Hotel · Maritime Festival · Seaweed Packaging · Urban Rewilding',
    audioDurationSec: 1897, // 31:36.07
  },
  {
    id: 'v6',
    title: 'Вариант 6',
    subtitle: "St Jude's Gallery · Cotswold Eco-Village · Arctic Permafrost · Concert Acoustics",
    audioDurationSec: 1797, // 29:56.99
  },
];

export function getListeningAudioDurationSec(variantId: string | null | undefined): number {
  const meta = MOCK_LISTENING_VARIANTS_META.find((v) => v.id === variantId);
  return meta?.audioDurationSec ?? DEFAULT_LISTENING_AUDIO_SEC;
}

/** Окно секции Listening после старта записи: длина аудио + 2 минуты на перенос */
export function getListeningWindowMs(variantId: string | null | undefined): number {
  return (getListeningAudioDurationSec(variantId) + LISTENING_TRANSFER_SEC) * 1000;
}
