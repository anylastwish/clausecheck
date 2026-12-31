import { DecisionTag } from "@/components/ui/DecisionTag";
import { EscalateTag } from "@/components/ui/EscalateTag";
import { StatusLabel } from "@/components/ui/StatusLabel";
import type { Decisions } from "@/lib/decisions";
import { allDecided, labelStates } from "@/lib/decisionView";
import type { Clause, Finding } from "@/lib/reviewTypes";

/** The AI's labels, most serious first, each with the decision beside it. */
export function LabelsWithDecisions({ findings, decisions }: { findings: Finding[]; decisions: Decisions }) {
  return labelStates(findings, decisions).map(({ label, open, decided }) => (
    <span key={label} data-label={label} data-open={open} className="inline-flex flex-wrap items-center gap-1.5">
      {decided.map((text) => (
        <DecisionTag key={text} text={text} />
      ))}
      <StatusLabel status={label} quiet={!open} />
    </span>
  ));
}

export function ClauseLabels({ clause, decisions }: { clause: Clause; decisions: Decisions }) {
  return (
    <>
      <LabelsWithDecisions findings={clause.findings} decisions={decisions} />
      {clause.findings.length === 0 && <StatusLabel status="green" />}
      {clause.findings.some((finding) => finding.escalateReason) && <EscalateTag quiet={allDecided(clause.findings, decisions)} />}
    </>
  );
}

export function ClauseRow({
  clause,
  decisions,
  onOpen,
}: {
  clause: Clause;
  decisions: Decisions;
  onOpen: (clauseId: string) => void;
}) {
  const total = clause.findings.length;
  const decided = clause.findings.filter((finding) => decisions[finding.id]).length;
  return (
    <li className="border-b border-line last:border-0">
      <button
        type="button"
        data-clause={clause.id}
        onClick={() => onOpen(clause.id)}
        className="-mx-2 flex w-[calc(100%+1rem)] cursor-pointer flex-col gap-x-4 gap-y-2.5 rounded px-2 py-3.5 text-left hover:bg-page lg:flex-row lg:items-center"
      >
        <span className="flex min-w-0 flex-1 items-center gap-3">
          <span className="w-7 shrink-0 text-center font-serif text-xl text-muted">
            {clause.number}
          </span>
          <span className="min-w-0">
            <span className="block font-semibold">{clause.title}</span>
            {total > 0 && (
              <span className="block text-sm text-muted">
                {clause.findings.map((finding) => finding.title).join("; ")}
              </span>
            )}
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-2 pl-10 lg:justify-end lg:pl-0">
          {decided < total && (
            <span className="text-sm text-muted lg:mr-1">
              {decided} of {total} decided
            </span>
          )}
          <ClauseLabels clause={clause} decisions={decisions} />
        </span>
      </button>
    </li>
  );
}
