import type { Clause, Finding, ReviewResult } from "./reviewTypes";

export type Decision =
  | { kind: "accepted" }
  | { kind: "edited"; text: string }
  | { kind: "rejected" }
  | { kind: "legal" }
  | { kind: "kept" };

/** Decisions by finding id. A finding with no entry is undecided. */
export type Decisions = Record<string, Decision>;

export type Item = { clause: Clause; finding: Finding };

export type LabelFilter = "all" | "red" | "yellow" | "green" | "escalate";

export const decisionText: Record<Decision["kind"], string> = {
  accepted: "Suggestion accepted",
  edited: "Edited by you",
  rejected: "Suggestion rejected",
  legal: "Marked for legal",
  kept: "Original kept",
};

export function allItems(result: ReviewResult): Item[] {
  return result.clauses.flatMap((clause) => clause.findings.map((finding) => ({ clause, finding })));
}

export function undecidedItems(result: ReviewResult, decisions: Decisions): Item[] {
  return allItems(result).filter(({ finding }) => !decisions[finding.id]);
}

/** The wording that replaces the quote, or null when the original stays. */
export function newWording(finding: Finding, decision: Decision | undefined): string | null {
  if (decision?.kind === "accepted") return finding.suggestion;
  if (decision?.kind === "edited") return decision.text;
  return null;
}

/** Clauses the AI could not finish, and that the user has not started to decide on. */
export function retryableClauses(result: ReviewResult, touched: (findingId: string) => boolean): Clause[] {
  return result.clauses.filter(
    ({ findings }) => findings.some(({ couldNotCheck }) => couldNotCheck) && !findings.some(({ id }) => touched(id)),
  );
}

export const uncheckedCount = (result: ReviewResult): number =>
  result.clauses.filter(({ findings }) => findings.some(({ couldNotCheck }) => couldNotCheck)).length;

/** Puts retried clauses in place. A clause the user decided on in the meantime stays as it is. */
export function mergeRetry(now: ReviewResult, retry: ReviewResult, touched: (findingId: string) => boolean): ReviewResult {
  const open = new Set(retryableClauses(now, touched).map(({ id }) => id));
  const details = { ...now.details };
  for (const key of Object.keys(details) as (keyof typeof details)[]) details[key] ??= retry.details[key];
  const clauses = now.clauses.map((clause) => (open.has(clause.id) && retry.clauses.find(({ id }) => id === clause.id)) || clause);
  return { ...now, details, clauses, problem: retry.problem };
}

/** The most serious label wins, so a risky clause never looks green. */
export function clauseLabel(clause: Clause): "red" | "yellow" | "green" {
  if (clause.findings.some((finding) => finding.label === "red")) return "red";
  return clause.findings.length > 0 ? "yellow" : "green";
}

export function matchesFilter(clause: Clause, filter: LabelFilter): boolean {
  switch (filter) {
    case "all":
      return true;
    case "green":
      return clause.findings.length === 0;
    case "escalate":
      return clause.findings.some((finding) => finding.escalateReason !== null);
    default:
      return clause.findings.some((finding) => finding.label === filter);
  }
}

export function matchesSearch(clause: Clause, query: string): boolean {
  const haystack = [clause.title, clause.text, ...clause.findings.map((finding) => finding.title)]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query.trim().toLowerCase());
}

/** Checks wording the user typed. Returns a message, or null when it can be saved. */
export function wordingProblem(finding: Finding, text: string): string | null {
  const value = text.trim();
  if (!value) return "Write the new wording first.";
  if (value === finding.quote) return "This is the same as the original wording.";
  if (/\[[^\]]*\]/.test(value)) return "Replace the text in [brackets] first.";
  return null;
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** Plain-text list of every finding and what was decided. Kept apart from the contract itself. */
export function changeSummary(result: ReviewResult, decisions: Decisions, isSaved: boolean): string {
  const lines = [`Change summary: ${result.contractName}`];
  if (isSaved) lines.push("SAVED EXAMPLE. These results are from an earlier run, not from a live review.");
  const items = allItems(result);
  const kindOf = ({ finding }: Item) => decisions[finding.id]?.kind;
  const groups: { title: string; items: Item[] }[] = [
    { title: "NOT DECIDED YET (the Word file keeps the original wording)", items: items.filter((item) => !kindOf(item)) },
    { title: "WAITING FOR LEGAL (the Word file keeps the original wording)", items: items.filter((item) => kindOf(item) === "legal") },
    { title: "CHANGED IN THE WORD FILE", items: items.filter((item) => ["accepted", "edited"].includes(kindOf(item) ?? "")) },
    { title: "ORIGINAL WORDING KEPT", items: items.filter((item) => ["rejected", "kept"].includes(kindOf(item) ?? "")) },
  ];
  for (const { title, items: group } of groups) {
    lines.push("", `${title}: ${group.length}`);
    for (const { clause, finding } of group) {
      const decision = decisions[finding.id];
      const wording = newWording(finding, decision);
      lines.push(
        "",
        `Clause ${clause.number}, ${clause.title}: ${finding.title}`,
        `Label: ${finding.label === "red" ? "Breaks a rule" : "Needs your decision"}${finding.escalateReason ? " (Escalate)" : ""}`,
        `Decision: ${decision ? decisionText[decision.kind] : "Not decided yet"}`,
        `Reason: ${finding.reason}`,
        `Original: ${finding.quote}`,
      );
      if (wording) lines.push(`New: ${wording}`);
      if (finding.remainingRisk && decision?.kind === "accepted") lines.push(`Still open after this change: ${finding.remainingRisk}`);
    }
  }
  for (const warning of result.warnings ?? []) lines.push("", `Note: ${warning}`);
  lines.push("", "Demo project. Not legal advice.");
  return lines.join("\r\n");
}
