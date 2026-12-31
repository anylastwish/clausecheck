import { allItems, newWording, type Decisions } from "@/lib/decisions";
import type { ReviewResult } from "@/lib/reviewTypes";
import { AppButton } from "./AppButton";
import { Diff } from "./Diff";
import { Icon } from "./Icon";
import { RemainingRisk, WordingSource } from "./FindingCard";

export function ChangesTab({
  result,
  decisions,
  onUndo,
}: {
  result: ReviewResult;
  decisions: Decisions;
  onUndo: (findingId: string) => void;
}) {
  const changes = allItems(result).flatMap(({ clause, finding }) => {
    const wording = newWording(finding, decisions[finding.id]);
    return wording ? [{ clause, finding, wording }] : [];
  });

  if (changes.length === 0) {
    return (
      <section aria-label="Changes" className="card p-10 text-center">
        <h2 className="font-serif text-2xl font-semibold">No changes yet</h2>
        <p className="mt-1 text-muted">
          Open a clause and accept or edit its wording. The change will be listed here.
        </p>
      </section>
    );
  }

  return (
    <section aria-label="Changes" className="grid grid-cols-1 gap-4">
      {changes.map(({ clause, finding, wording }) => (
        <article key={finding.id} data-change={finding.id} className="card p-4 md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-muted">
                Clause {clause.number}, {clause.title}
              </p>
              <h2 className="font-serif text-xl font-semibold">{finding.title}</h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <WordingSource kind={decisions[finding.id].kind} />
              <AppButton onClick={() => onUndo(finding.id)} aria-label={`Undo: ${finding.title}`}>
                <Icon name="undo" className="size-4.5" /> Undo
              </AppButton>
            </div>
          </div>
          <Diff before={finding.quote} after={wording} beforeTitle="Old" afterTitle="New" />
          {finding.remainingRisk && decisions[finding.id].kind === "accepted" && <RemainingRisk text={finding.remainingRisk} />}
        </article>
      ))}
    </section>
  );
}
