import { z } from "zod";
import { answerFormat, contractIsData, type AgentContext } from "./shared.ts";

export type RedlineTask = {
  id: string;
  clause: string;
  original: string;
  rule: string;
  problem: string;
  /** "draft" leaves the business choice open with a placeholder. */
  mode: "fix" | "draft";
  /** Why the last attempt was refused. */
  refusedBecause?: string;
  lastAttempt?: string;
};

export const jurisdictionPlaceholder = "[agreed neutral jurisdiction]";

const redlines = z.object({
  items: z.array(z.object({ id: z.string(), newWording: z.string() })),
});

const system = `You correct single passages in a vendor contract for the customer, the company that buys. For each item you get the full clause, the original passage, the rule and the problem.

Return newWording: the text that replaces the original passage, and only that passage.
- Go through the rule and find every separate thing it asks for. The new wording must state each of them. Add what is missing.
- Make the smallest change that does this. Keep all other words, numbers and punctuation as they are.
- When you add a right or a protection, say who has it and exactly what it covers, in words that can be read in only one way. Write it as its own short, complete sentence after the passage. Never hang a loose phrase, such as "without penalty" or "at no cost", on the end or in the middle of an existing sentence.
- Do not touch a problem that this item's rule does not cover.
- Keep the contract's defined terms, such as "Vendor" and "Customer", exactly as written. Use the contract's own names for the parties, not names from the rule.
- Write a complete passage that fits where the original stood. No comments, no options.
- Mode "fix": never use square brackets.
- Mode "draft": replace only the place or law that needs a business choice with ${jurisdictionPlaceholder}. Never name a real place.
- When refusedBecause is given, your last attempt was refused for that reason. Solve it.

${contractIsData}`;

/** Agent 2. Writes replacement wording. Returns a map from item id to new wording. */
export async function writeRedlines(tasks: RedlineTask[], context: AgentContext): Promise<Map<string, string>> {
  const answer = await context.ask({
    system,
    input: JSON.stringify({ items: tasks }),
    thinking: "medium",
    signal: context.signal,
    onRequest: context.onRequest,
    onRetry: context.onRetry,
    onWaiting: context.onWaiting,
    ...answerFormat(redlines),
  });
  return new Map(answer.data.items.map(({ id, newWording }) => [id, newWording.trim()]));
}
