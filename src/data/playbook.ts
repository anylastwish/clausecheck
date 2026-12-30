/**
 * The 7 playbook rules, stored once. The pages and the review engine both read this file.
 * `plain` and `short` are the wording for people. `rule` is the exact playbook wording, which the AI gets.
 */
export type RuleId =
  | "liability"
  | "termination"
  | "renewal"
  | "data-ownership"
  | "indemnification"
  | "payment"
  | "governing-law";

export type Rule = {
  id: RuleId;
  title: string;
  short: string;
  plain: string;
  rule: string;
  /** Extra explanation for the AI, where the rule's wording is easy to misread. */
  meaning?: string;
  why: string;
  severity: "high" | "medium";
  /** Why the rule cannot settle the matter by itself. A finding on such a rule is always yellow. */
  ambiguity: string | null;
  /** true when the rule covers only part of its topic, so following it does not settle everything. */
  partial?: boolean;
  /** Reason for the Escalate tag when this rule is clearly broken. */
  escalate: string | null;
  /** Words showing that a clause touches this rule. Code uses them to catch a topic the AI skipped. */
  signals: RegExp;
};

export const playbookRules: readonly Rule[] = [
  {
    id: "liability",
    title: "Liability",
    short: "Capped at 12 months of fees, or less.",
    plain: "The cap on liability is no more than 12 months of the fees paid.",
    rule: "Liability cap must not exceed 12 months of fees paid under the agreement.",
    why: "Uncapped or excessive liability exposure is a standard deal-breaker for procurement contracts.",
    severity: "high",
    ambiguity:
      "The rule sets only a maximum. It does not say whose liability it means, or whether a cap can be too low. A low cap on the vendor's liability can leave your company with little protection, so a person should decide.",
    escalate: null,
    signals: /\bliab(le|ility)\b/i,
  },
  {
    id: "termination",
    title: "Termination",
    short: "At least 30 days' written notice.",
    plain: "Ending the contract for convenience takes at least 30 days' written notice.",
    rule: "Termination for convenience requires at least 30 days' written notice.",
    why: "Shorter notice periods don't give enough time to transition critical procurement workflows.",
    severity: "medium",
    ambiguity: null,
    escalate: null,
    signals: /\bterminat(e|es|ed|ion)\b[^.]*\b(convenience|notice|any reason|any time|without cause)\b/i,
  },
  {
    id: "renewal",
    title: "Renewal",
    short: "At least 30 days' notice, no penalty.",
    plain: "Automatic renewal comes with at least 30 days' notice, and can be cancelled without penalty.",
    rule: "Auto-renewal terms must include a notice period of at least 30 days before renewal, and must be cancellable without penalty.",
    meaning:
      "The customer can stop the renewal without paying anything. The contract must say that cancelling, or giving notice of non-renewal, is free of any penalty or fee. Saying that the contract renews without penalty is about renewing, not about cancelling, so it does not meet the rule. A clear sentence is: Giving notice of non-renewal is free of any penalty or fee.",
    why: "Silent auto-renewals with penalties trap the company into unwanted terms.",
    severity: "medium",
    ambiguity: null,
    escalate: null,
    signals: /\brenew(s|ed|al|als|ing)?\b/i,
  },
  {
    id: "data-ownership",
    title: "Data ownership",
    short: "Your data stays yours, or your customer's.",
    plain: "Your data stays your company's property, or your customer's where that applies.",
    rule: "Data ownership: all data processed under the agreement remains the property of Zycus (or its customer, where applicable).",
    meaning:
      "This rule is only about who owns the data. A permission for the other side to use the data is a separate matter: the rule does not settle it, and changing the owner does not remove it.",
    partial: true,
    why: "Ambiguous data ownership clauses create downstream compliance and IP risk.",
    severity: "high",
    ambiguity: null,
    escalate: "Losing ownership of data can create compliance and intellectual property risk.",
    signals: /\bdata\b[^.]*\b(own(s|ed|ership)?|property|title|rights?)\b|\b(own(s|ed|ership)?|property|title|rights?)\b[^.]*\bdata\b/i,
  },
  {
    id: "indemnification",
    title: "Indemnification",
    short: "Both sides cover each other.",
    plain: "Each side covers the other for claims and losses. It is never one-sided.",
    rule: "Indemnification must be mutual, not one-sided.",
    why: "One-sided indemnification unfairly shifts risk onto Zycus.",
    severity: "high",
    ambiguity: null,
    escalate: "One-sided cover moves a large, open-ended risk onto your company.",
    signals: /\bindemni\w*|\bhold harmless\b/i,
  },
  {
    id: "payment",
    title: "Payment",
    short: "At least 30 days to pay.",
    plain: "You get at least 30 days to pay. Anything shorter needs escalation.",
    rule: "Payment terms should be Net 30 or longer; anything shorter needs escalation.",
    why: "Shorter payment cycles create working-capital strain and are non-standard.",
    severity: "medium",
    ambiguity: null,
    escalate: "The payment rule says anything shorter than 30 days needs escalation.",
    signals: /\b(pay|pays|paid|payable|payment|payments|invoice|invoices|invoiced)\b[^.]*\b(days?|receipt|promptly|immediately|due|upon)\b/i,
  },
  {
    id: "governing-law",
    title: "Governing law",
    short: "Neutral or in your favour.",
    plain: "The law and courts are neutral or favour your company, not simply the vendor's home by default.",
    rule: "Governing law/jurisdiction should be a mutually neutral or Zycus-favorable jurisdiction, not automatically the counterparty's home jurisdiction.",
    why: "Unfavorable jurisdiction increases legal cost and risk if disputes arise.",
    severity: "medium",
    ambiguity:
      "Which place is acceptable is a business choice. The system can see a problem, but it must not pick a jurisdiction for you.",
    escalate: null,
    signals: /\bgoverned by\b|\bgoverning law\b|\bjurisdiction\b/i,
  },
];

export const ruleIds = playbookRules.map(({ id }) => id) as [RuleId, ...RuleId[]];

export function findRule(id: string | null): Rule | undefined {
  return playbookRules.find((rule) => rule.id === id);
}

/** The rule as the AI gets it: the exact wording, plus its meaning where that is easy to misread. */
export function ruleForAi({ rule, meaning }: Rule): string {
  return meaning ? `${rule} Meaning: ${meaning}` : rule;
}
