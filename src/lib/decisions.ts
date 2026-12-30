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

/** Plain-text list of every finding and what was decided. */
export function changeSummary(result: ReviewResult, decisions: Decisions, isExample: boolean): string {
  const lines = [`Change summary: ${result.contractName}`];
  if (isExample) lines.push("EXAMPLE DATA. These results were not produced by a live review.");
  const left = undecidedItems(result, decisions).length;
  lines.push(`${plural(left, "decision")} left`, "");
  for (const { clause, finding } of allItems(result)) {
    const decision = decisions[finding.id];
    const wording = newWording(finding, decision);
    lines.push(
      `Clause ${clause.number}, ${clause.title}: ${finding.title}`,
      `Label: ${finding.label === "red" ? "Breaks a rule" : "Needs your decision"}${finding.escalateReason ? " (Escalate)" : ""}`,
      `Decision: ${decision ? decisionText[decision.kind] : "Not decided yet"}`,
      `Original: ${finding.quote}`,
    );
    if (wording) lines.push(`New: ${wording}`);
    lines.push("");
  }
  lines.push("Demo project. Not legal advice.");
  return lines.join("\r\n");
}
