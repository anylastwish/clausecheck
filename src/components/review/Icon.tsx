const paths = {
  search: "M9 3a6 6 0 1 1 0 12A6 6 0 0 1 9 3zM13.5 13.5 17.5 17.5",
  chevron: "M8 5l5 5-5 5",
  check: "M4.5 10.5l3.5 3.5 7.5-8",
  close: "M5 5l10 10M15 5 5 15",
  info: "M10 2.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15zM10 9v5m0-8v.1",
  upload: "M10 13.5v-10M5.5 8 10 3.5 14.5 8M3.5 13v3.5h13V13",
  overview: "M3.5 3.5h5.5v5.5H3.5zM11.5 3.5h5v5.5h-5zM3.5 11.5h5.5v5H3.5zM11.5 11.5h5v5h-5z",
  clauses: "M5 2.5h7l3.5 3.5v11.5H5zM8 9h5M8 12.5h5",
  changes: "M12.8 3.8l3.4 3.4L7.4 16H4v-3.4zM11 5.6 14.4 9",
  rulebook: "M10 5.2C8.2 3.8 5.8 3.4 3 3.6v11.6c2.8-.2 5.2.2 7 1.6 1.8-1.4 4.2-1.8 7-1.6V3.6c-2.8-.2-5.2.2-7 1.6zM10 5.2v11.6",
  home: "M3.5 9 10 3.5 16.5 9v7.5h-4.5v-4.5H8v4.5H3.5z",
  plus: "M10 4v12M4 10h12",
  undo: "M7 4 3.5 7.5 7 11M3.5 7.5H12a4.5 4.5 0 0 1 0 9H7",
  more: "M10 4.5v.1M10 10v.1M10 15.5v.1",
} as const;

export function Icon({ name, className = "size-5" }: { name: keyof typeof paths; className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "more" ? 2.6 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
