/** The slider on the landing page. It only compares numbers; the real review uses AI. */
export const minimumDays = 30;

/** Puts another number of days into a sentence such as "upon 7 days' written notice". */
export function withDays(sentence: string, days: number): string {
  return sentence.replace(/\b\d+ days\b('?)/, (_, mark: string) => (days === 1 ? `1 day${mark && "'s"}` : `${days} days${mark}`));
}

export function daysIn(sentence: string): number {
  return Number(/\b(\d+) days\b/.exec(sentence)?.[1]);
}

export const demoLabel = (days: number): "red" | "green" => (days < minimumDays ? "red" : "green");
