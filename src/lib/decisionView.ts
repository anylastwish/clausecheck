import { findRule } from "../data/playbook.ts";
import { allItems, plural, type Decision, type Decisions } from "./decisions.ts";
import type { Finding, ReviewResult } from "./reviewTypes.ts";

/** How a decision is shown next to a label. "Waiting for legal" is never called approved. */
export const shortDecision: Record<Decision["kind"], string> = {
  accepted: "Accepted",
  edited: "Edited",
  rejected: "Original kept",
  kept: "Original kept",
  legal: "Waiting for legal",
};

export type LabelState = {
  label: "red" | "yellow";
  /** true while at least one finding with this label is undecided. */
  open: boolean;
  /** The decisions made so far, for example ["Accepted", "Original kept (2)"]. */
  decided: string[];
};

function decidedTexts(findings: Finding[], decisions: Decisions): string[] {
  const counts = new Map<string, number>();
  for (const { id } of findings) {
    const decision = decisions[id];
    if (decision) counts.set(shortDecision[decision.kind], (counts.get(shortDecision[decision.kind]) ?? 0) + 1);
  }
  return [...counts].map(([text, count]) => (count > 1 ? `${text} (${count})` : text));
}

/** The AI's labels of these findings, most serious first, with what the person decided. */
export function labelStates(findings: Finding[], decisions: Decisions): LabelState[] {
  return (["red", "yellow"] as const).flatMap((label) => {
    const same = findings.filter((finding) => finding.label === label);
    if (same.length === 0) return [];
    return [{ label, open: same.some(({ id }) => !decisions[id]), decided: decidedTexts(same, decisions) }];
  });
}

export type ReviewState = { text: string; ready: boolean };

/** Ready means: nothing undecided and nothing waiting for legal. */
export function reviewState(result: ReviewResult, decisions: Decisions): ReviewState {
  const kinds = allItems(result).map(({ finding }): Decision["kind"] | undefined => decisions[finding.id]?.kind);
  if (kinds.some((kind) => !kind)) return { text: "In review", ready: false };
  const legal = kinds.filter((kind) => kind === "legal").length;
  return legal > 0 ? { text: `${legal} waiting for legal`, ready: false } : { text: "Ready", ready: true };
}

/** What to show as governing law when the AI found no named place. */
export function governingLawText({ details, clauses }: ReviewResult): { text: string; found: boolean } {
  if (details.governingLaw) return { text: details.governingLaw, found: true };
  const signals = findRule("governing-law")!.signals;
  const clause =
    clauses.find(({ findings }) => findings.some(({ ruleId }) => ruleId === "governing-law")) ??
    clauses.find(({ title }) => signals.test(title)) ??
    clauses.find(({ text }) => /\bgoverned by\b|\bgoverning law\b/i.test(text));
  if (!clause) return { text: "Not found", found: false };
  // An unchecked clause may well name a place, so we must not say that it does not.
  const unchecked = clause.findings.some(({ couldNotCheck }) => couldNotCheck);
  return { text: `${unchecked ? "Not checked" : "No place named"}, see clause ${clause.number}`, found: false };
}

/** "all decided" or "2 still open", for a group of findings. */
export function openText(findings: Finding[], decisions: Decisions): string {
  const open = findings.filter(({ id }) => !decisions[id]).length;
  return open === 0 ? "all decided" : `${plural(open, "finding")} still open`;
}

export const allDecided = (findings: Finding[], decisions: Decisions): boolean => findings.every(({ id }) => decisions[id]);

/** The title to show for a group of findings, most serious first, and how many more there are. */
export function leadingTitle(findings: Finding[]): { title: string; more: number } | null {
  const first = findings.find(({ label }) => label === "red") ?? findings[0];
  return first ? { title: first.title, more: findings.length - 1 } : null;
}
