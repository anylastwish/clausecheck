// One small real call to Google Gemini: tool calling plus structured output.
// Run with: npm run ai:check. Uses 2 free requests and an invented clause. Never prints the key.
import { playbookRules } from "../src/data/playbook.ts";
import { AiError, askAi } from "../src/lib/ai.ts";

const clause = "The Supplier may change its prices at any time. Invoices are payable within 45 days.";
const labels = ["follows", "breaks", "unclear"];

try {
  const started = Date.now();
  const answer = await askAi({
    system: "You compare one contract clause with one company rule. Look the rule up with the tool. Never guess it.",
    input: `Does this clause follow the payment rule?\n\n${clause}`,
    mustUseTool: true,
    tools: [
      {
        name: "lookup_rule",
        description: "Returns the company rule for a topic.",
        parameters: {
          type: "object",
          properties: { topic: { type: "string", enum: playbookRules.map((rule) => rule.id) } },
          required: ["topic"],
        },
        run: ({ topic }) => {
          const rule = playbookRules.find((item) => item.id === topic);
          if (!rule) throw new Error("Unknown topic");
          return { rule: rule.plain };
        },
      },
    ],
    schema: {
      type: "object",
      properties: {
        result: { type: "string", enum: labels },
        quote: { type: "string", description: "Exact words from the clause" },
        reason: { type: "string", description: "One short sentence" },
      },
      required: ["result", "quote", "reason"],
      additionalProperties: false,
    },
    parse: (data) => {
      if (!labels.includes(data?.result) || !data.reason || !clause.includes(data.quote)) throw new Error("Unexpected answer");
      return data;
    },
  });
  console.log("Model:     ", process.env.AI_MODEL);
  console.log("Tool calls:", JSON.stringify(answer.toolCalls));
  console.log("Answer:    ", JSON.stringify(answer.data, null, 2));
  console.log(`Requests: ${answer.requests}, tokens: ${answer.tokens}, seconds: ${((Date.now() - started) / 1000).toFixed(1)}`);
} catch (error) {
  if (!(error instanceof AiError)) throw error;
  console.error(`FAILED (${error.code}${error.status ? `, HTTP ${error.status}` : ""}): ${error.title}. ${error.message}`);
  process.exitCode = 1;
}
