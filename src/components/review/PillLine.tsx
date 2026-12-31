/** A thin line with a coral pill that shows how far something is. */
export function PillLine({ value, max, text }: { value: number; max: number; text: string }) {
  const percent = max > 0 ? (value / max) * 100 : 100;
  return (
    <div className="relative flex h-9 items-center">
      <span aria-hidden="true" className="absolute inset-x-0 h-px bg-control/50" />
      <span
        aria-hidden="true"
        className="absolute left-0 h-px bg-current transition-[width] duration-250"
        style={{ width: `${percent}%` }}
      />
      <span aria-hidden="true" className="absolute left-0 size-1.5 rounded-full bg-current" />
      <span aria-hidden="true" className="absolute right-0 size-1.5 rounded-full bg-control" />
      <span
        className="relative rounded-full bg-coral px-4 py-1 font-medium whitespace-nowrap text-ink transition-[left,translate] duration-250"
        style={{ left: `${percent}%`, translate: `-${percent}%` }}
      >
        {text}
      </span>
    </div>
  );
}
