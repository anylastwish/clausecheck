/** Separate from the three labels: this item needs senior or legal sign-off.
    `quiet`: everything in the clause is decided, so it no longer asks for attention. */
export function EscalateTag({ quiet = false }: { quiet?: boolean }) {
  return (
    <span
      data-escalate={quiet ? "quiet" : "open"}
      className={`inline-flex items-center py-1 text-sm whitespace-nowrap ${quiet ? "gap-1 text-muted" : "gap-1.5 rounded bg-charcoal px-2.5 font-semibold text-white"}`}
    >
      <svg
        viewBox="0 0 20 20"
        className={`shrink-0 ${quiet ? "size-4" : "size-4.5"}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M10 16.5v-12M5 9l5-5 5 5" />
      </svg>
      {quiet && "AI: "}Escalate
    </span>
  );
}
