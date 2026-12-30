import { matchesFilter, matchesSearch, plural, type Decisions, type LabelFilter } from "@/lib/decisions";
import type { ReviewResult } from "@/lib/reviewTypes";
import { AppButton } from "./AppButton";
import { ClauseRow } from "./ClauseRow";

const filters: { id: LabelFilter; text: string }[] = [
  { id: "all", text: "All" },
  { id: "red", text: "Breaks a rule" },
  { id: "yellow", text: "Needs your decision" },
  { id: "green", text: "No issue found" },
  { id: "escalate", text: "Escalate" },
];

export function ClausesTab({
  result,
  decisions,
  filter,
  query,
  onFilter,
  onClear,
  onOpen,
}: {
  result: ReviewResult;
  decisions: Decisions;
  filter: LabelFilter;
  query: string;
  onFilter: (filter: LabelFilter) => void;
  onClear: () => void;
  onOpen: (clauseId: string) => void;
}) {
  const found = result.clauses.filter((clause) => matchesSearch(clause, query));
  const shown = found.filter((clause) => matchesFilter(clause, filter));
  const narrowed = filter !== "all" || query.trim() !== "";

  return (
    <section aria-label="Clauses" className="card p-4 md:p-5">
      <div role="group" aria-label="Filter by label" className="flex flex-wrap gap-2">
        {filters.map(({ id, text }) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => onFilter(id)}
            className={`min-h-11 cursor-pointer rounded-full border px-4 text-sm font-medium ${
              filter === id
                ? "border-app-blue bg-app-blue-soft text-app-blue"
                : "border-app-line hover:border-app-blue"
            }`}
          >
            {text} ({found.filter((clause) => matchesFilter(clause, id)).length})
          </button>
        ))}
      </div>
      <div className="mt-4 flex min-h-11 flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm text-app-muted">
          {plural(shown.length, "clause")} shown
          {query.trim() && <> for &ldquo;{query.trim()}&rdquo;</>}
        </p>
        {narrowed && <AppButton onClick={onClear}>Clear search and filter</AppButton>}
      </div>
      {shown.length > 0 ? (
        <ul className="card-inner mt-2 px-4 md:px-5">
          {shown.map((clause) => (
            <ClauseRow key={clause.id} clause={clause} decisions={decisions} onOpen={onOpen} />
          ))}
        </ul>
      ) : (
        <p className="card-inner mt-2 p-8 text-center">
          No clause matches. Try another word or filter.
        </p>
      )}
    </section>
  );
}
