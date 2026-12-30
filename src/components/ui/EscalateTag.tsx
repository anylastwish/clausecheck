/** Separate from the three labels: this item needs senior or legal sign-off. */
export function EscalateTag() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded bg-escalate-bg px-2.5 py-1 text-sm font-semibold text-escalate">
      <svg
        viewBox="0 0 20 20"
        className="size-4.5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M10 16.5v-12M5 9l5-5 5 5" />
      </svg>
      Escalate
    </span>
  );
}
