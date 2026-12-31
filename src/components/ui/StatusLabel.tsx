/** The three review labels. Always colour + icon + text, never colour alone. */
export const statusLabels = {
  red: { text: "Breaks a rule", className: "bg-label-red-bg text-label-red" },
  yellow: { text: "Needs your decision", className: "bg-label-yellow-bg text-label-yellow" },
  green: { text: "No issue found", className: "bg-label-green-bg text-label-green" },
} as const;

export type Status = keyof typeof statusLabels;

const icons: Record<Status, string> = {
  red: "M7 2.5h6L17.5 7v6L13 17.5H7L2.5 13V7zM7.5 7.5l5 5m0-5-5 5",
  yellow: "M10 2.8 18 17H2zM10 8v4m0 2.4v.1",
  green: "M10 2.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15zM6.8 10.2l2.2 2.2 4.3-4.6",
};

export function StatusIcon({ status, className = "size-4.5" }: { status: Status; className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[status]} />
    </svg>
  );
}

/** `quiet`: a person has decided, so the AI's label steps back and no longer asks for attention. */
export function StatusLabel({ status, quiet = false }: { status: Status; quiet?: boolean }) {
  const { text, className } = statusLabels[status];
  if (quiet)
    return (
      <span className="inline-flex items-center gap-1 py-1 text-sm whitespace-nowrap text-muted">
        <StatusIcon status={status} className="size-4" />
        AI: {text}
      </span>
    );
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-sm font-semibold whitespace-nowrap ${className}`}
    >
      <StatusIcon status={status} />
      {text}
    </span>
  );
}
