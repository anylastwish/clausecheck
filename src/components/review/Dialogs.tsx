import { StatusLabel } from "@/components/ui/StatusLabel";
import { plural, type Item } from "@/lib/decisions";
import { AppButton } from "./AppButton";
import { Modal } from "./Modal";

export function DownloadDialog({
  undecided,
  forLegal,
  onOpenClause,
  onClose,
}: {
  undecided: Item[];
  forLegal: number;
  onOpenClause: (clauseId: string) => void;
  onClose: () => void;
}) {
  return (
    <Modal labelledBy="download-title" onClose={onClose}>
      <div className="p-5 md:p-6">
        <h2 id="download-title" className="text-xl font-semibold">
          {undecided.length > 0 ? `${plural(undecided.length, "item")} still to decide` : "Every item is decided"}
        </h2>
        {undecided.length > 0 && (
          <ul className="mt-3 border-y border-app-line">
            {undecided.map(({ clause, finding }) => (
              <li key={finding.id} className="border-b border-app-line last:border-0">
                <button
                  type="button"
                  onClick={() => onOpenClause(clause.id)}
                  className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-lg px-1 py-3 text-left hover:bg-app-blue-soft"
                >
                  <span className="min-w-0 flex-1 basis-48">
                    <span className="block text-sm text-app-muted">
                      Clause {clause.number}, {clause.title}
                    </span>
                    <span className="block font-medium">{finding.title}</span>
                  </span>
                  <StatusLabel status={finding.label} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {forLegal > 0 && (
          <p className="mt-3">
            {plural(forLegal, "item is", "items are")} marked for legal. Get their answer before you sign.
          </p>
        )}
        <p className="mt-4 rounded-lg bg-app-blue-soft p-3">
          <strong>The Word download is not available yet.</strong> It comes in a later step, so no file
          was created. You can download the change summary from the menu.
        </p>
        <div className="mt-5 flex justify-end">
          <AppButton onClick={onClose}>Close</AppButton>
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
        <h2 id="clear-title" className="text-xl font-semibold">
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
