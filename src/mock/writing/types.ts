export interface WritingTask {
  /** Текст задания, который видит студент */
  prompt: string;
  /** Картинка к заданию (лежит в public/), только для Task 1 */
  imageSrc?: string;
  imageAlt?: string;
  /** Данные графика текстом: уходят проверяющему ИИ, студент их не видит */
  dataText?: string;
}

export interface WritingVariant {
  id: string;
  title: string;
  durationMinutes: number;
  task1: WritingTask;
  task2: WritingTask;
}
