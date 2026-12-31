import { StatusIcon, StatusLabel, statusLabels, type Status } from "@/components/ui/StatusLabel";
import { playbookRules } from "@/data/playbook";
import { allItems, clauseLabel, plural, type Decisions, type LabelFilter } from "@/lib/decisions";
import type { ContractDetails, Finding, ReviewResult } from "@/lib/reviewTypes";
import { AppButton } from "./AppButton";
import { Card } from "./Card";
import { ClauseRow } from "./ClauseRow";
import { PillLine } from "./PillLine";
import { StageBars } from "./StageBars";

const groups: { label: Status; title: string }[] = [
  { label: "red", title: "Breaks a rule" },
  { label: "yellow", title: "Needs your decision" },
  { label: "green", title: "No issue found" },
];

const labelColour: Record<Status, string> = { red: "text-label-red", yellow: "text-label-yellow", green: "text-label-green" };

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
  unchecked,
  isSaved,
  onOpen,
  onFilter,
  onNext,
}: {
  result: ReviewResult;
  decisions: Decisions;
  unchecked: number;
  isSaved: boolean;
  onOpen: (clauseId: string) => void;
  /** Opens the Clauses section with this filter. */
  onFilter: (filter: LabelFilter) => void;
  onNext: () => void;
}) {
  const findings = allItems(result).map(({ finding }) => finding);
  const decided = findings.filter(({ id }) => decisions[id]).length;
  const left = findings.length - decided;
  const forLegal = findings.filter(({ id }) => decisions[id]?.kind === "legal").length;

  const topics: { name: string; findings: Finding[] }[] = [
    ...playbookRules.map(({ id, title }) => ({ name: title, findings: findings.filter(({ ruleId }) => ruleId === id) })),
    { name: "No rule covers this", findings: findings.filter(({ ruleId, couldNotCheck }) => !ruleId && !couldNotCheck) },
  ];
  // An unchecked clause has no topic yet. Saying "no rule covers this" would be wrong.
  const notChecked = findings.filter(({ ruleId, couldNotCheck }) => !ruleId && couldNotCheck);
  if (notChecked.length > 0) topics.push({ name: "Could not be checked", findings: notChecked });

  const counts: { status: Status; count: number; unit: string; what: string }[] = [
    { status: "red", count: findings.filter(({ label }) => label === "red").length, unit: "finding", what: "that break a rule" },
    { status: "yellow", count: findings.filter(({ label }) => label === "yellow").length, unit: "finding", what: "that need your decision" },
    { status: "green", count: result.clauses.filter((clause) => clause.findings.length === 0).length, unit: "clause", what: "with no issue found" },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <Card
        id="decisions-title"
        number="01"
        title="Your decisions"
        text={
          findings.length === 0
            ? "The AI found nothing for you to decide. Still read the contract before you sign."
            : left === 0
              ? "You have decided on every finding. You can still change your mind."
              : `The AI found ${plural(findings.length, "point")} for you to decide. ${left === findings.length ? "None is decided yet." : `${left} ${left === 1 ? "is" : "are"} still open.`}`
        }
      >
        <div className="mt-5">
          <PillLine
            value={decided}
            max={findings.length}
            text={findings.length === 0 ? "Nothing to decide" : `${decided} of ${findings.length} decided`}
          />
        </div>
        <StageBars
          decided={decided}
          total={findings.length}
          forLegal={forLegal}
          unchecked={unchecked}
          isSaved={isSaved}
        />
        {left > 0 && (
          <AppButton className="mt-5 self-start" onClick={onNext}>
            {decided === 0 ? "Start with the first one" : "Next undecided"}
          </AppButton>
        )}
      </Card>

      <Card id="risk-title" number="02" title="Risk by topic" text="Striped blocks are undecided findings. Solid blocks are decided.">
        <ul className="mt-3">
          {topics.map((topic) => (
            <TopicRow key={topic.name} {...topic} decisions={decisions} />
          ))}
        </ul>
        <div className="mt-auto grid grid-cols-3 pt-5">
          {counts.map(({ status, count, unit, what }) => (
            <button
              key={status}
              type="button"
              data-count={status}
              onClick={() => onFilter(status)}
              className="flex cursor-pointer flex-col items-start gap-2 border-l border-line px-2 py-1 text-left first:border-0 hover:bg-page @md:px-4 @md:first:pl-2"
            >
              <span>
                <span className="font-serif text-4xl">{count}</span>{" "}
                <span className="text-sm text-muted">{plural(count, unit).replace(/^\d+ /, "")}</span>
                <span className="sr-only"> {what}. Show in Clauses.</span>
              </span>
              <span aria-hidden="true" className={`flex gap-1.5 text-sm leading-tight font-semibold ${labelColour[status]}`}>
                <StatusIcon status={status} />
                {statusLabels[status].text}
              </span>
            </button>
          ))}
        </div>
      </Card>

      <div className="xl:col-span-2">
        <Card id="clauses-title" number="03" title="Clauses" text={`${plural(result.clauses.length, "clause")}, the most serious first. Open one to read it and decide.`}>
          {groups.map((group) => {
            const clauses = result.clauses.filter((clause) => clauseLabel(clause) === group.label);
            if (clauses.length === 0) return null;
            return (
              <div key={group.label} className="mt-4 border-t border-line pt-4">
                <h3 className="text-sm font-medium text-muted">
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
        </Card>
      </div>

      <div className="xl:col-span-2">
        <Card id="details-title" number="04" title="Contract details" text="Copied from the contract by the AI. Check them before you rely on them.">
          <dl className="mt-3 grid gap-x-10 @2xl:grid-cols-2">
            {detailNames.map(({ key, name }) => (
              <div key={key} className="flex flex-col gap-x-6 border-b border-line py-3 @md:flex-row @md:justify-between">
                <dt className="shrink-0 text-muted">{name}</dt>
                <dd className={`min-w-0 wrap-anywhere @md:text-right ${result.details[key] ? "font-medium" : "text-muted italic"}`}>
                  {result.details[key] ?? "Not found"}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </div>
  );
}

function TopicRow({ name, findings, decisions }: { name: string; findings: Finding[]; decisions: Decisions }) {
  const decided = findings.filter(({ id }) => decisions[id]).length;
  return (
    <li
      data-topic={name}
      className="grid min-h-11 grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-b border-line py-1.5 @md:grid-cols-[10rem_1fr_auto]"
    >
      <span>{name}</span>
      <span aria-hidden="true" className="order-last col-span-2 flex flex-wrap gap-1 @md:order-none @md:col-span-1">
        {findings.map(({ id }) => (
          <span
            key={id}
            className={`h-3 w-7 rounded-xs border border-ink transition-colors duration-250 ${decisions[id] ? "bg-ink" : "stripes text-ink"}`}
          />
        ))}
      </span>
      {findings.length === 0 ? (
        <span className="text-sm text-muted">No finding</span>
      ) : (
        <span>
          <span className="sr-only">
            {plural(findings.length, "finding")}, {decided} decided, most serious label:{" "}
          </span>
          <StatusLabel status={findings.some(({ label }) => label === "red") ? "red" : "yellow"} />
        </span>
      )}
    </li>
  );
}
