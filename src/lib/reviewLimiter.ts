/**
 * Basic protection for the free quota. It lives in the memory of one server process, so it is weak on
 * a host such as Vercel: another process, or a restart, starts from zero. See README, "Limits".
 */
export type Permit = { ok: true; release: () => void } | { ok: false; title: string; message: string };

const settings = { perHour: 10, runningAtOnce: 2, longestRunMs: 300_000 };
const hour = 3_600_000;

export function createLimiter(overrides: Partial<typeof settings> = {}, now: () => number = Date.now) {
  const { perHour, runningAtOnce, longestRunMs } = { ...settings, ...overrides };
  const running = new Map<string, { until: number }>();
  const starts = new Map<string, number[]>();

  return function start(visitor: string): Permit {
    const time = now();
    // A run that never reported back is forgotten after the longest possible run.
    for (const [key, run] of running) if (run.until <= time) running.delete(key);
    for (const [key, times] of starts) if (times.at(-1)! <= time - hour) starts.delete(key);

    if (running.has(visitor)) {
      return {
        ok: false,
        title: "A review is already running",
        message: "Only one review per visitor can run at a time. Wait until it is done, or cancel it, then try again.",
      };
    }
    const recent = (starts.get(visitor) ?? []).filter((at) => at > time - hour);
    if (recent.length >= perHour) {
      const minutes = Math.ceil((recent[0] + hour - time) / 60_000);
      return {
        ok: false,
        title: "You have reached the hourly limit",
        message: `This free demo allows ${perHour} reviews per visitor per hour. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`,
      };
    }
    if (running.size >= runningAtOnce) {
      return { ok: false, title: "The demo is busy", message: "Other reviews are running right now. Try again in a minute or two." };
    }
    const run = { until: time + longestRunMs };
    running.set(visitor, run);
    starts.set(visitor, [...recent, time]);
    return {
      ok: true,
      release: () => {
        if (running.get(visitor) === run) running.delete(visitor);
      },
    };
  };
}
