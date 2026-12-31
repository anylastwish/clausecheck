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
  newFirst = false,
}: {
  before: string;
  after: string;
  beforeTitle?: string;
  afterTitle: string;
  /** Beside the contract the original is already in view, so the new wording comes first. */
  newFirst?: boolean;
}) {
  const parts = diffWords(before, after);
  const old = (
    <Wording title={beforeTitle}>
      <Parts parts={parts.before} as="del" className="bg-page text-muted line-through decoration-1" />
    </Wording>
  );
  return (
    <div className="grid grid-cols-1 gap-3">
      {!newFirst && old}
      <Wording title={afterTitle}>
        <Parts parts={parts.after} as="ins" className="bg-coral-soft decoration-coral-text decoration-1 underline-offset-3" />
      </Wording>
      {newFirst && old}
    </div>
  );
}

export function Wording({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="text-sm font-medium text-muted">{title}</h4>
      <p className="mt-1 rounded border border-line p-3 leading-relaxed wrap-anywhere">{children}</p>
    </div>
  );
}
