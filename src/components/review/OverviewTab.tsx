import { StatusLabel, type Status } from "@/components/ui/StatusLabel";
import { allItems, clauseLabel, plural, type Decisions } from "@/lib/decisions";
import type { ContractDetails, ReviewResult } from "@/lib/reviewTypes";
import { ClauseRow } from "./ClauseRow";
import { Icon } from "./Icon";

const groups: { label: Status; title: string }[] = [
  { label: "red", title: "Breaks a rule" },
  { label: "yellow", title: "Needs your decision" },
  { label: "green", title: "No issue found" },
];

const detailNames: { key: keyof ContractDetails; name: string }[] = [
  { key: "vendor", name: "Vendor" },
  { key: "customer", name: "Customer" },
  { key: "term", name: "Term" },
  { key: "renewal", name: "Renewal" },
  { key: "payment", name: "Payment" },
  { key: "liabilityCap", name: "Liability cap" },
  { key: "governingLaw", name: "Governing law" },
];

export function OverviewTab({
  result,
  decisions,
  onOpen,
}: {
  result: ReviewResult;
  decisions: Decisions;
  onOpen: (clauseId: string) => void;
}) {
  const items = allItems(result);
  const greenCount = result.clauses.filter((clause) => clause.findings.length === 0).length;

  return (
    <>
      <section aria-label="Count per label" className="grid gap-3 md:grid-cols-3 md:gap-4">
        {(["red", "yellow"] as const).map((label) => {
          const found = items.filter(({ finding }) => finding.label === label);
          const left = found.filter(({ finding }) => !decisions[finding.id]).length;
          return (
            <Count
              key={label}
              status={label}
              count={found.length}
              unit={plural(found.length, "finding").replace(/^\d+ /, "")}
              note={left > 0 ? `${left} left to decide` : "All decided"}
            />
          );
        })}
        <Count
          status="green"
          count={greenCount}
          unit={plural(greenCount, "clause").replace(/^\d+ /, "")}
          note="Nothing to decide"
        />
      </section>

      <section aria-labelledby="clauses-title" className="card p-3 md:p-5">
        <div className="card-inner px-4 pt-4 md:px-5">
          <h2 id="clauses-title" className="flex items-center gap-2 border-b border-app-line pb-4 text-lg font-semibold">
            <Icon name="info" /> Clauses
          </h2>
          {groups.map((group) => {
            const clauses = result.clauses.filter((clause) => clauseLabel(clause) === group.label);
            if (clauses.length === 0) return null;
            return (
              <div key={group.label} className="border-b border-app-line pt-4 last:border-0">
                <h3 className="text-sm font-medium text-app-muted">
                  {group.title} ({clauses.length})
                </h3>
                <ul>
                  {clauses.map((clause) => (
                    <ClauseRow key={clause.id} clause={clause} decisions={decisions} onOpen={onOpen} />
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="details-title" className="card p-3 md:p-5">
        <div className="card-inner px-4 pt-4 pb-2 md:px-5">
          <h2 id="details-title" className="flex items-center gap-2 border-b border-app-line pb-4 text-lg font-semibold">
            <Icon name="info" /> Contract details
          </h2>
          <dl className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
            {detailNames.map(({ key, name }) => (
              <div key={key} className="py-3.5">
                <dt className="text-sm text-app-muted">{name}</dt>
                <dd className={`mt-0.5 ${result.details[key] ? "font-medium" : "text-app-muted italic"}`}>
                  {result.details[key] ?? "Not found"}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}

function Count({ status, count, unit, note }: { status: Status; count: number; unit: string; note: string }) {
  return (
    <div data-count={status} className="card flex items-center justify-between gap-4 p-5">
      <div>
        <p className="text-2xl font-semibold tracking-tight">
          {count} <span className="text-base font-medium">{unit}</span>
        </p>
        <p className="text-sm text-app-muted">{note}</p>
      </div>
      <StatusLabel status={status} />
    </div>
  );
}
