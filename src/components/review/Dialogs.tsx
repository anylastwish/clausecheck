import { StatusLabel } from "@/components/ui/StatusLabel";
import { plural, type Item } from "@/lib/decisions";
import type { Clause } from "@/lib/reviewTypes";
import { applyEdits, type ClauseEdits } from "@/lib/textEdits";
import { AppButton } from "./AppButton";
import { Modal } from "./Modal";

type OpenClause = (clauseId: string) => void;

function ItemList({
  title,
  items,
  quiet = false,
  onOpenClause,
}: {
  title: string;
  items: Item[];
  /** true when these items are decided. */
  quiet?: boolean;
  onOpenClause: OpenClause;
}) {
  if (items.length === 0) return null;
  return (
    <section className="mt-4">
      <h3 className="font-semibold">
        {title} ({items.length})
      </h3>
      <ul className="mt-1 border-y border-line">
        {items.map(({ clause, finding }) => (
          <li key={finding.id} className="border-b border-line last:border-0">
            <button
              type="button"
              onClick={() => onOpenClause(clause.id)}
              className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-lg px-1 py-3 text-left hover:bg-page"
            >
              <span className="min-w-0 flex-1 basis-48">
                <span className="block text-sm text-muted">
                  Clause {clause.number}, {clause.title}
                </span>
                <span className="block font-medium">{finding.title}</span>
              </span>
              <StatusLabel status={finding.label} quiet={quiet} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DownloadDialog({
  undecided,
  forLegal,
  rejected,
  changes,
  clauses,
  error,
  onOpenClause,
  onDownload,
  onSummary,
  onClose,
}: {
  undecided: Item[];
  forLegal: Item[];
  /** Rejected suggestions, and yellow items where the user kept the original. */
  rejected: Item[];
  changes: number;
  clauses: { clause: Clause; edits: ClauseEdits }[];
  error: string | null;
  onOpenClause: OpenClause;
  onDownload: () => void;
  onSummary: () => void;
  onClose: () => void;
}) {
  const conflicts = clauses.filter(({ edits }) => !edits.ok);
  return (
    <Modal labelledBy="download-title" onClose={onClose}>
      <div className="p-5 md:p-6">
        <h2 id="download-title" className="font-serif text-2xl font-semibold">
          Download the contract
        </h2>
        <p className="mt-2">
          The Word file has {changes > 0 ? plural(changes, "change") : "no changes"}. All other wording
          stays as it was.
        </p>

        {conflicts.map(({ clause, edits }) => (
          <div key={clause.id} data-conflict role="alert" className="mt-4 rounded-lg border-2 border-foreground p-3">
            <p>
              <strong>
                Clause {clause.number}, {clause.title}: two changes touch the same words.
              </strong>{" "}
              Undo or edit one of them first
              {!edits.ok && `: ${edits.findings.map(({ title }) => `"${title}"`).join(" and ")}`}.
            </p>
            <AppButton className="mt-2" onClick={() => onOpenClause(clause.id)}>
              Open clause {clause.number}
            </AppButton>
          </div>
        ))}
        {clauses.map(({ clause, edits }) =>
          edits.ok && edits.combined ? (
            <div key={clause.id} data-combined className="mt-4 rounded-lg border border-line p-3">
              <p>
                <strong>Clause {clause.number}: several changes were combined.</strong> Read the result:
              </p>
              <p className="mt-2 leading-relaxed whitespace-pre-line">{applyEdits(clause.text, edits.edits)}</p>
            </div>
          ) : null,
        )}

        <ItemList title="Not decided, original wording stays" items={undecided} onOpenClause={onOpenClause} />
        <ItemList quiet title="Waiting for legal, original wording stays" items={forLegal} onOpenClause={onOpenClause} />
        <ItemList quiet title="Rejected or kept by you, original wording stays" items={rejected} onOpenClause={onOpenClause} />
        {undecided.length + forLegal.length + rejected.length > 0 && (
          <p className="mt-3 text-sm text-muted">
            These points are not written in the Word file. You find them in the change summary.
          </p>
        )}

        <p role="alert" className="mt-3 font-medium text-label-red empty:hidden">
          {error}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <AppButton onClick={onClose}>Close</AppButton>
          <AppButton onClick={onSummary}>Download change summary</AppButton>
          {conflicts.length === 0 && (
            <AppButton variant="primary" onClick={onDownload}>
              Download Word file
            </AppButton>
          )}
        </div>
      </div>
    </Modal>
  );
}

export function ClearDialog({
  decided,
  unsaved,
  action,
  onConfirm,
  onClose,
}: {
  decided: number;
  unsaved: number;
  action: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const lost = [
    decided > 0 && plural(decided, "decision"),
    unsaved > 0 && plural(unsaved, "unsaved edit"),
  ].filter(Boolean);
  return (
    <Modal labelledBy="clear-title" onClose={onClose}>
      <div className="p-5 md:p-6">
        <h2 id="clear-title" className="font-serif text-2xl font-semibold">
          {action}?
        </h2>
        <p className="mt-2">This clears {lost.join(" and ")}. You cannot get them back.</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <AppButton onClick={onClose}>Keep my work</AppButton>
          <AppButton variant="primary" onClick={onConfirm}>
            {action}
          </AppButton>
        </div>
      </div>
    </Modal>
  );
}
