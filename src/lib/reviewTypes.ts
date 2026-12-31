import type { RuleId } from "@/data/playbook";
import type { RetryReason } from "./ai";

/** One check behind a label. `passed` is null when the check did not apply. */
export type LabelCheck = { name: string; passed: boolean | null; note: string };

/** What the review engine returns. */
export type Finding = {
  id: string;
  title: string;
  /** null when no playbook rule covers this wording. */
  ruleId: RuleId | null;
  label: "red" | "yellow";
  /** Why this needs senior or legal sign-off. null when it does not. */
  escalateReason: string | null;
  /** Exact text copied from the clause. */
  quote: string;
  /** Replacement for the quote. Always present for red, optional draft for yellow. */
  suggestion: string | null;
  /** Shown next to the suggestion, for example when a draft rests on an assumption. */
  suggestionNote: string | null;
  /** A risk that stays in the contract even after the suggestion is accepted. */
  remainingRisk?: string | null;
  reason: string;
  whyLabel: string;
  /** The checks behind the label. */
  checks?: LabelCheck[];
  /** true when the AI failed before this was fully checked. The clause can be retried. */
  couldNotCheck?: boolean;
};

export type Clause = {
  id: string;
  number: number;
  title: string;
  text: string;
  /** Empty means green: no issue found. */
  findings: Finding[];
  /** Why the clause is green. null when it has findings. */
  greenReason: string | null;
};

/** null means the detail was not found in the contract. */
export type ContractDetails = {
  vendor: string | null;
  customer: string | null;
  term: string | null;
  renewal: string | null;
  payment: string | null;
  liabilityCap: string | null;
  governingLaw: string | null;
};

export type ReviewResult = {
  contractName: string;
  preamble: string;
  details: ContractDetails;
  clauses: Clause[];
  /** Parts of a Word file that were not checked. */
  warnings?: string[];
  /** Why some clauses could not be checked. null when all were. */
  problem?: ReviewError | null;
};

export type ReviewStepId = "split" | "review" | "redline" | "check" | "label";
export type ReviewStepStatus = "waiting" | "running" | "done" | "failed";
export type ReviewProgress = Record<ReviewStepId, ReviewStepStatus>;

export type ReviewInput = { kind: "file"; file: File } | { kind: "text"; text: string };

export type ReviewError = { title: string; message: string; canRetry: boolean };

export type ReviewOutcome =
  | { ok: true; result: ReviewResult }
  | { ok: false; error: ReviewError };

/** One line of the server's answer. */
export type ReviewEvent =
  | { type: "progress"; progress: ReviewProgress; waiting: RetryReason | null }
  | { type: "done"; outcome: ReviewOutcome };
