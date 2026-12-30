import { findRule, ruleForAi, ruleIds, type RuleId } from "../data/playbook.ts";
import type { AiTool } from "../lib/ai.ts";

export type RuleLookup = { topics: RuleId[]; at: string };

/** The tool the Reviewer calls to read the rulebook. Every call goes to `onLookup`, so it can be shown. */
export function lookupRulesTool(onLookup: (lookup: RuleLookup) => void): AiTool {
  return {
    name: "lookup_rules",
    description:
      "Returns the company's exact rules for the given topics. Ask for every topic you need in one call.",
    parameters: {
      type: "object",
      properties: {
        topics: { type: "array", minItems: 1, items: { type: "string", enum: ruleIds } },
      },
      required: ["topics"],
    },
    run: ({ topics }) => {
      const rules = (Array.isArray(topics) ? topics : []).map((topic) => findRule(String(topic)));
      if (rules.length === 0 || rules.includes(undefined)) throw new Error("Unknown topic");
      const known = [...new Set(rules)].filter((rule) => rule !== undefined);
      onLookup({ topics: known.map(({ id }) => id), at: new Date().toISOString() });
      return known.map((rule) => ({
        id: rule.id,
        rule: ruleForAi(rule),
        why: rule.why,
        severity: rule.severity,
        ambiguity: rule.ambiguity,
      }));
    },
  };
}
