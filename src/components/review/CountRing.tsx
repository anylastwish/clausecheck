/** How many clauses have the label "No issue found". A count, not a score. */
export function CountRing({ count, total }: { count: number; total: number }) {
  const ticks = 72;
  const filled = total > 0 ? Math.round((count / total) * ticks) : 0;
  return (
    <div
      data-ring
      role="img"
      aria-label={`${count} of ${total} clauses: No issue found. This is a count, not a score.`}
      className="relative flex size-32 shrink-0 items-center justify-center text-center"
    >
      <svg viewBox="0 0 128 128" className="absolute inset-0" aria-hidden="true">
        {Array.from({ length: ticks }, (_, index) => (
          <path
            key={index}
            d="M64 2v9"
            transform={`rotate(${(index * 360) / ticks} 64 64)`}
            strokeWidth="2.4"
            className={index < filled ? "stroke-ink" : "stroke-[#c9c8cd]"}
          />
        ))}
      </svg>
      <span>
        <span className="block font-serif text-2xl leading-none">
          {count} of {total}
        </span>
        <span className="mt-1.5 block text-sm leading-tight text-muted">
          No issue
          <br />
          found
        </span>
      </span>
    </div>
  );
}
