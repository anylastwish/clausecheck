import { plural } from "@/lib/decisions";

const smallest = 1;
const largest = 60;

/** A line with a coral pill. The real control is a native slider on top of it. */
export function DaysSlider({ days, onDays, name }: { days: number; onDays: (days: number) => void; name: string }) {
  const percent = ((days - smallest) / (largest - smallest)) * 100;
  const step = (change: number) => onDays(Math.min(largest, Math.max(smallest, days + change)));
  const button =
    "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-control text-xl hover:bg-page aria-disabled:cursor-not-allowed aria-disabled:border-line aria-disabled:text-control";
  return (
    <div className="mt-6">
      <div className="flex items-center gap-4">
        <button type="button" aria-label={`${name}: one less`} aria-disabled={days === smallest} onClick={() => step(-1)} className={button}>
          −
        </button>
        <div className="relative h-11 flex-1">
          <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px bg-control" />
          <span aria-hidden="true" className="absolute top-1/2 left-0 h-px bg-ink" style={{ width: `${percent}%` }} />
          <input
            type="range"
            min={smallest}
            max={largest}
            value={days}
            aria-label={name}
            aria-valuetext={plural(days, "day")}
            onChange={(event) => onDays(Number(event.target.value))}
            className="peer absolute inset-0 w-full cursor-grab opacity-0 active:cursor-grabbing"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 w-24 -translate-y-1/2 rounded-full bg-coral py-1.5 text-center font-semibold text-ink outline-offset-3 peer-focus-visible:outline-2 peer-focus-visible:outline-(--focus)"
            style={{ left: `calc(${percent / 100} * (100% - 6rem))` }}
          >
            {plural(days, "day")}
          </span>
        </div>
        <button type="button" aria-label={`${name}: one more`} aria-disabled={days === largest} onClick={() => step(1)} className={button}>
          +
        </button>
      </div>
      <p className="mt-2 text-sm text-muted">This demo compares numbers. The real review uses AI.</p>
    </div>
  );
}
