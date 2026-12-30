import type { ReviewResult } from "@/lib/reviewTypes";

/**
 * EXAMPLE DATA for the sample contract, written by hand. No AI produced it.
 * Only the sample contract may show it, never a contract someone uploads or pastes.
 */
export const exampleReview: ReviewResult = {
  contractName: "Vendor Services Agreement",
  preamble:
    'This Vendor Services Agreement ("Agreement") is entered into between Northwind Vendor Solutions Pvt. Ltd. ("Vendor") and Zycus Inc. ("Customer").',
  details: {
    vendor: "Northwind Vendor Solutions Pvt. Ltd.",
    customer: "Zycus Inc.",
    term: "12 months",
    renewal: "Automatic, 12 months at a time",
    payment: "Within 15 days of receipt",
    liabilityCap: "Fees paid in the 3 months before the claim",
    governingLaw: "Where the vendor's headquarters is located",
  },
  clauses: [
    {
      id: "c1",
      number: 1,
      title: "Term and Termination",
      text: "This Agreement shall commence on the Effective Date and continue for an initial term of 12 months, automatically renewing for successive 12-month terms unless either party provides written notice of non-renewal at least 10 days prior to the end of the then-current term. Either party may terminate for convenience upon 7 days' written notice.",
      greenReason: null,
      findings: [
        {
          id: "c1-renewal",
          title: "10-day renewal notice",
          ruleId: "renewal",
          label: "red",
          escalateReason: null,
          quote:
            "unless either party provides written notice of non-renewal at least 10 days prior to the end of the then-current term.",
          suggestion:
            "unless either party provides written notice of non-renewal at least 30 days prior to the end of the then-current term. Non-renewal shall not incur any penalty.",
          suggestionNote: null,
          reason:
            "The contract renews by itself and asks for only 10 days' notice to stop it. The rule asks for at least 30 days. The clause also does not say that stopping is free of penalty.",
          whyLabel:
            "10 days and 30 days can be compared directly, and 10 is below the minimum. No interpretation is needed, so this is a clear breach.",
        },
        {
          id: "c1-termination",
          title: "7-day termination notice",
          ruleId: "termination",
          label: "red",
          escalateReason: null,
          quote: "Either party may terminate for convenience upon 7 days' written notice.",
          suggestion:
            "Either party may terminate for convenience upon at least 30 days' written notice.",
          suggestionNote: null,
          reason:
            "The vendor could end the contract with 7 days' notice. That leaves little time to move important work to another supplier.",
          whyLabel:
            "7 days and 30 days can be compared directly, and 7 is below the minimum. No interpretation is needed, so this is a clear breach.",
        },
      ],
    },
    {
      id: "c2",
      number: 2,
      title: "Fees and Payment",
      text: "Customer shall pay all invoiced amounts within 15 days of receipt. Late payments shall accrue interest at 2% per month.",
      greenReason: null,
      findings: [
        {
          id: "c2-payment",
          title: "Payment due in 15 days",
          ruleId: "payment",
          label: "red",
          escalateReason: "The payment rule says anything shorter than 30 days needs escalation.",
          quote: "Customer shall pay all invoiced amounts within 15 days of receipt.",
          suggestion: "Customer shall pay all invoiced amounts within 30 days of receipt.",
          suggestionNote: null,
          reason:
            "Your company would have 15 days to pay each invoice. The rule asks for 30 days or more, because shorter cycles put pressure on cash flow.",
          whyLabel:
            "15 days and 30 days can be compared directly, and 15 is below the minimum. No interpretation is needed, so this is a clear breach.",
        },
        {
          id: "c2-interest",
          title: "2% monthly interest on late payments",
          ruleId: null,
          label: "yellow",
          escalateReason: null,
          quote: "Late payments shall accrue interest at 2% per month.",
          suggestion: null,
          suggestionNote: null,
          reason:
            "2% a month adds up to about 24% a year. No rule says what interest is acceptable, so a person should decide.",
          whyLabel:
            "The rulebook has nothing on late payment interest. Without a rule there is no breach to report, but the cost is real, so it is not marked green.",
        },
      ],
    },
    {
      id: "c3",
      number: 3,
      title: "Limitation of Liability",
      text: "VENDOR'S TOTAL LIABILITY UNDER THIS AGREEMENT, WHETHER IN CONTRACT, TORT, OR OTHERWISE, SHALL NOT EXCEED THE FEES PAID BY CUSTOMER IN THE THREE (3) MONTHS PRECEDING THE CLAIM. IN NO EVENT SHALL VENDOR BE LIABLE FOR ANY INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES.",
      greenReason: null,
      findings: [
        {
          id: "c3-cap",
          title: "Liability capped at 3 months of fees",
          ruleId: "liability",
          label: "yellow",
          escalateReason: null,
          quote:
            "VENDOR'S TOTAL LIABILITY UNDER THIS AGREEMENT, WHETHER IN CONTRACT, TORT, OR OTHERWISE, SHALL NOT EXCEED THE FEES PAID BY CUSTOMER IN THE THREE (3) MONTHS PRECEDING THE CLAIM.",
          suggestion: null,
          suggestionNote: null,
          reason:
            "The cap is within the 12-month limit in the rule. But it limits what the vendor would owe your company, so a low cap could leave you with little protection.",
          whyLabel:
            "The rule sets a maximum and does not say whose liability it means, or whether a cap can be too low. The rule is unclear here, so a person should decide.",
        },
      ],
    },
    {
      id: "c4",
      number: 4,
      title: "Indemnification",
      text: "Customer shall indemnify, defend, and hold harmless Vendor from and against any and all claims, damages, liabilities, and expenses arising out of Customer's use of the services. Vendor shall have no indemnification obligations to Customer under this Agreement.",
      greenReason: null,
      findings: [
        {
          id: "c4-one-sided",
          title: "Only your company gives cover",
          ruleId: "indemnification",
          label: "red",
          escalateReason: "One-sided cover moves a large, open-ended risk onto your company.",
          quote:
            "Customer shall indemnify, defend, and hold harmless Vendor from and against any and all claims, damages, liabilities, and expenses arising out of Customer's use of the services. Vendor shall have no indemnification obligations to Customer under this Agreement.",
          suggestion:
            "Each party shall indemnify, defend, and hold harmless the other party from and against any and all third-party claims, damages, liabilities, and expenses arising out of its own breach of this Agreement, negligence, or willful misconduct.",
          suggestionNote: null,
          reason:
            "Your company would cover the vendor's claims and losses, while the vendor covers nothing in return. The rule asks for cover in both directions.",
          whyLabel:
            "The clause says outright that the vendor has no indemnification obligations. That cannot be read as mutual, so this is a clear breach.",
        },
      ],
    },
    {
      id: "c5",
      number: 5,
      title: "Data Ownership",
      text: "All data, insights, and derivative works generated through Vendor's platform in connection with the services shall be owned by Vendor, and Vendor may use such data to improve its products and services generally.",
      greenReason: null,
      findings: [
        {
          id: "c5-ownership",
          title: "Vendor owns the data",
          ruleId: "data-ownership",
          label: "red",
          escalateReason: "Losing ownership of data can create compliance and intellectual property risk.",
          quote:
            "All data, insights, and derivative works generated through Vendor's platform in connection with the services shall be owned by Vendor, and Vendor may use such data to improve its products and services generally.",
          suggestion:
            "All data processed under this Agreement, and all insights and derivative works generated from it in connection with the services, shall be owned by Customer or, where applicable, its customers, and Vendor may use such data only to provide the services.",
          suggestionNote: null,
          reason:
            "The vendor would own the data created through its platform and could use it for its own products. The rule says the data stays with your company or its customer.",
          whyLabel:
            "The clause names the vendor as owner. The rule names your company or its customer. The two cannot both be true, so this is a clear breach.",
        },
      ],
    },
    {
      id: "c6",
      number: 6,
      title: "Governing Law",
      text: "This Agreement shall be governed by and construed in accordance with the laws of the jurisdiction in which Vendor's headquarters is located, and the parties consent to exclusive jurisdiction of the courts located there.",
      greenReason: null,
      findings: [
        {
          id: "c6-jurisdiction",
          title: "Vendor's home courts apply",
          ruleId: "governing-law",
          label: "yellow",
          escalateReason: null,
          quote:
            "This Agreement shall be governed by and construed in accordance with the laws of the jurisdiction in which Vendor's headquarters is located, and the parties consent to exclusive jurisdiction of the courts located there.",
          suggestion:
            "This Agreement shall be governed by and construed in accordance with the laws of [agreed neutral jurisdiction], and the parties consent to exclusive jurisdiction of the courts located there.",
          suggestionNote:
            "Draft only. It assumes you want a neutral place. Choose the jurisdiction before you use it.",
          reason:
            "Any dispute would go to the vendor's home courts, which can cost more and favour the vendor. The rule asks for a neutral place or one that favours your company.",
          whyLabel:
            "The clause goes against the rule, but the fix depends on which jurisdiction your company wants. That is a business choice, so a person should make it.",
        },
      ],
    },
    {
      id: "c7",
      number: 7,
      title: "Confidentiality",
      text: "Each party agrees to maintain the confidentiality of the other party's confidential information using reasonable care.",
      greenReason:
        "The duty applies to both sides equally, and nothing in it conflicts with the 7 rules. The rulebook has no rule about confidentiality itself.",
      findings: [],
    },
    {
      id: "c8",
      number: 8,
      title: "General",
      text: "This Agreement constitutes the entire agreement between the parties and supersedes all prior negotiations, understandings, and agreements.",
      greenReason:
        "This is a standard closing clause, and nothing in it conflicts with the 7 rules. Check that no earlier promise you rely on is left out of the contract.",
      findings: [],
    },
  ],
};
