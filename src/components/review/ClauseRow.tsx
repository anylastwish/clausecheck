import { EscalateTag } from "@/components/ui/EscalateTag";
import { StatusLabel } from "@/components/ui/StatusLabel";
import type { Decisions } from "@/lib/decisions";
import type { Clause } from "@/lib/reviewTypes";

/** Every label found in the clause, most serious first. */
export function ClauseLabels({ clause }: { clause: Clause }) {
  const has = (label: "red" | "yellow") => clause.findings.some((finding) => finding.label === label);
  return (
    <>
      {has("red") && <StatusLabel status="red" />}
      {has("yellow") && <StatusLabel status="yellow" />}
      {clause.findings.length === 0 && <StatusLabel status="green" />}
      {clause.findings.some((finding) => finding.escalateReason) && <EscalateTag />}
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
    <li className="border-b border-app-line last:border-0">
      <button
        type="button"
        data-clause={clause.id}
        onClick={() => onOpen(clause.id)}
        className="-mx-2 flex w-[calc(100%+1rem)] cursor-pointer flex-col gap-x-4 gap-y-2.5 rounded-lg px-2 py-3.5 text-left hover:bg-app-blue-soft lg:flex-row lg:items-center"
      >
        <span className="flex min-w-0 flex-1 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-app text-sm font-semibold">
            {clause.number}
          </span>
          <span className="min-w-0">
            <span className="block font-semibold">{clause.title}</span>
            {total > 0 && (
              <span className="block text-sm text-app-muted">
                {clause.findings.map((finding) => finding.title).join("; ")}
              </span>
            )}
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-2 pl-12 lg:justify-end lg:pl-0">
          {total > 0 && (
            <span className="text-sm text-app-muted lg:mr-1">
              {decided} of {total} decided
            </span>
          )}
          <ClauseLabels clause={clause} />
        </span>
      </button>
    </li>
  );
}
