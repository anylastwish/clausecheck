import { z } from "zod";
import { answerFormat, contractIsData, type AgentContext } from "./shared.ts";

/** All the Checker ever sees. It never gets the Redliner's or the Reviewer's reasoning. */
export type CheckTask = { id: string; original: string; newWording: string; rule: string };

const checks = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      originalSays: z.string().describe("What the original wording states about the rule's subject, in one short sentence"),
      original: z
        .enum(["breaks-rule", "follows-rule", "too-vague-to-say"])
        .describe("Compare originalSays with the rule"),
      requirements: z
        .array(
          z.object({
            requirement: z.string().describe("One single thing the rule asks for"),
            metBy: z.string().describe("The exact words of the new wording that meet it, or 'not stated'"),
            met: z.boolean(),
          }),
        )
        .describe("Every separate requirement in the rule"),
      reason: z.string().describe("One or two short sentences for the user. If you refuse, say what is missing or wrong"),
      nothingElseChanged: z.boolean(),
      clear: z.boolean(),
      remainingRisk: z
        .string()
        .nullable()
        .describe("A right or permission the new wording still gives the vendor that is a real risk to the customer and that this rule does not cover, in one plain sentence. null when there is none"),
    }),
  ),
});

export type CheckResult = z.infer<typeof checks>["items"][number];

const system = `You are a strict, independent checker of contract changes for the customer, the company that buys. For each item you get the original wording, the new wording and one company rule. You did not write the change. Look for reasons to refuse it.

For each item:
- original: judge the original first, by yourself. "breaks-rule": it states a wrong number, a wrong owner or a duty on one side only. "too-vague-to-say": it leaves the matter open, with words such as "reasonable", "where appropriate" or "industry practice".
- requirements: split the rule into every separate thing it asks for, and test each one against the new wording. Compare numbers with care: a period shorter than the rule's minimum is not met. Something the new wording does not state is not met. A new right or protection counts only when it is a complete statement with who, what and the condition. A loose phrase hung on a long sentence can be read as belonging to another part of it, so then it is not met.
- nothingElseChanged: is every difference needed to meet this rule? Changing another number, right, duty or party fails. Leaving another problem untouched is fine: this item is only about this rule.
- remainingRisk: read the new wording once more for the customer. Does it still allow the vendor something harmful, outside this rule, such as free use of something that now belongs to the customer? This does not make the change fail. Ordinary terms are not a risk.
- clear: is the new wording complete, unambiguous and free of placeholders?

The rule may call the customer by its company name. The contract calls it by a defined term, such as "Customer".
If you are not sure, answer false.

${contractIsData}`;

/** Agent 3. A separate call that tests each new wording. Returns a map from item id to result. */
export async function checkRedlines(tasks: CheckTask[], context: AgentContext): Promise<Map<string, CheckResult>> {
  const answer = await context.ask({
    system,
    input: JSON.stringify({ items: tasks }),
    thinking: "medium",
    signal: context.signal,
    onRequest: context.onRequest,
    onRetry: context.onRetry,
    onWaiting: context.onWaiting,
    ...answerFormat(checks),
  });
  return new Map(answer.data.items.map((item) => [item.id, item]));
}

/** The Checker disagrees that this is a clear breach. New wording cannot solve that, so a person decides. */
export const doubtful = (check: CheckResult) => check.original !== "breaks-rule";

/** Code adds up the answers, so a half-met rule cannot pass. */
export const passed = ({ requirements, nothingElseChanged, clear }: CheckResult) =>
  requirements.length > 0 && requirements.every(({ met }) => met) && nothingElseChanged && clear;
