import { diffWords, type DiffPart } from "@/lib/diff";

function Parts({ parts, as: Mark, className }: { parts: DiffPart[]; as: "del" | "ins"; className: string }) {
  return parts.map((part, index) => (
    <span key={index}>
      {index > 0 && " "}
      {part.changed ? <Mark className={`rounded-sm px-0.5 ${className}`}>{part.text}</Mark> : part.text}
    </span>
  ));
}

/** Old and new wording, with only the changed words highlighted. */
export function Diff({
  before,
  after,
  beforeTitle = "Original",
  afterTitle,
}: {
  before: string;
  after: string;
  beforeTitle?: string;
  afterTitle: string;
}) {
  const parts = diffWords(before, after);
  return (
    <div className="grid grid-cols-1 gap-3">
      <Wording title={beforeTitle}>
        <Parts parts={parts.before} as="del" className="bg-peach decoration-1" />
      </Wording>
      <Wording title={afterTitle}>
        <Parts parts={parts.after} as="ins" className="bg-aqua decoration-1 underline-offset-3" />
      </Wording>
    </div>
  );
}

export function Wording({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="text-sm font-medium text-app-muted">{title}</h4>
      <p className="mt-1 rounded-lg border border-app-line p-3 leading-relaxed wrap-anywhere">{children}</p>
    </div>
  );
}
