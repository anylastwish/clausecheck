/** The 7 playbook rules in plain language, in playbook order. `short` is the one-line version for small cards. */
export const playbookRules = [
  {
    id: "liability",
    topic: "Liability",
    short: "Capped at 12 months of fees, or less.",
    plain: "The cap on liability is no more than 12 months of the fees paid.",
  },
  {
    id: "termination",
    topic: "Termination",
    short: "At least 30 days' written notice.",
    plain: "Ending the contract for convenience takes at least 30 days' written notice.",
  },
  {
    id: "renewal",
    topic: "Renewal",
    short: "At least 30 days' notice, no penalty.",
    plain: "Automatic renewal comes with at least 30 days' notice, and can be cancelled without penalty.",
  },
  {
    id: "data-ownership",
    topic: "Data ownership",
    short: "Your data stays yours, or your customer's.",
    plain: "Your data stays your company's property, or your customer's where that applies.",
  },
  {
    id: "indemnification",
    topic: "Indemnification",
    short: "Both sides cover each other.",
    plain: "Each side covers the other for claims and losses. It is never one-sided.",
  },
  {
    id: "payment",
    topic: "Payment",
    short: "At least 30 days to pay.",
    plain: "You get at least 30 days to pay. Anything shorter needs escalation.",
  },
  {
    id: "governing-law",
    topic: "Governing law",
    short: "Neutral or in your favour.",
    plain: "The law and courts are neutral or favour your company, not simply the vendor's home by default.",
  },
] as const;

export type RuleId = (typeof playbookRules)[number]["id"];
