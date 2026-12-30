import { GoogleGenAI, type Interactions } from "@google/genai";

/**
 * The only file that talks to the AI provider (Google Gemini, free tier).
 * Agents call `askAi` and never import the provider's SDK, so the provider can change here alone.
 * Server only. Never log prompts, answers or contract text.
 */

export type AiTool = {
  name: string;
  description: string;
  /** JSON Schema for the arguments. */
  parameters: Record<string, unknown>;
  /** Runs in our own code. The arguments come from the AI, so check them. */
  run: (args: Record<string, unknown>) => unknown;
};

export type AiRequest<T> = {
  system: string;
  input: string;
  /** JSON Schema the answer must follow. */
  schema: Record<string, unknown>;
  /** Checks the answer and gives it a type. Throw when it is not acceptable. */
  parse: (data: unknown) => T;
  tools?: AiTool[];
  /** Forces at least one tool call before the answer. */
  mustUseTool?: boolean;
  /** How much the model thinks before it answers. */
  thinking?: "low" | "medium" | "high";
  /** Stops the work, for example when a whole review runs out of time. */
  signal?: AbortSignal;
  /** Called for every request sent, retries included. */
  onRequest?: () => void;
  /** Called before a request is repeated, with the HTTP status if there was one. */
  onRetry?: (status?: number) => void;
};

export type AiAnswer<T> = {
  data: T;
  toolCalls: { name: string; args: Record<string, unknown> }[];
  requests: number;
  tokens: number;
};

export type AiErrorCode =
  | "not-configured"
  | "daily-limit"
  | "busy"
  | "out-of-time"
  | "bad-key"
  | "bad-answer"
  | "failed";

/** Texts shown to the user. They fit the app's error screen. */
const errorTexts: Record<AiErrorCode, { title: string; message: string; canRetry: boolean }> = {
  "not-configured": {
    title: "The AI service is not set up",
    message: "GEMINI_API_KEY or AI_MODEL is missing on the server.",
    canRetry: false,
  },
  "daily-limit": {
    title: "Today's free limit is used up",
    message:
      "This demo uses the free tier of Google Gemini, which allows a limited number of requests per day. The limit resets at midnight Pacific time. For the sample contract, you can open a saved example.",
    canRetry: false,
  },
  busy: {
    title: "The AI service is busy",
    message: "Google Gemini is getting too many requests right now. Wait a minute, then try again.",
    canRetry: true,
  },
  "out-of-time": {
    title: "The review took too long",
    message: "The time limit was reached before the AI answered. Try again, or use a shorter contract.",
    canRetry: true,
  },
  "bad-key": {
    title: "The AI service refused the request",
    message: "Google did not accept the API key, or this project cannot use the free tier.",
    canRetry: false,
  },
  "bad-answer": {
    title: "The AI gave an answer we could not use",
    message: "The answer was incomplete or in the wrong format, so it was thrown away.",
    canRetry: true,
  },
  failed: {
    title: "The AI service did not respond",
    message: "The request to Google Gemini failed. Try again in a moment.",
    canRetry: true,
  },
};

/** Carries no prompt, contract text or key, so it is safe to log. */
export class AiError extends Error {
  readonly code: AiErrorCode;
  readonly title: string;
  readonly canRetry: boolean;
  readonly status: number | undefined;

  constructor(code: AiErrorCode, status?: number) {
    super(errorTexts[code].message);
    this.name = "AiError";
    this.code = code;
    this.title = errorTexts[code].title;
    this.canRetry = errorTexts[code].canRetry;
    this.status = status;
  }
}

const defaults = {
  /** Google does not publish free limits per model. 6 seconds means at most 10 requests a minute. */
  minGapMs: 6_000,
  /** One wait per retry, so 3 retries at most. */
  retryWaitsMs: [5_000, 15_000, 35_000],
  /** If Google asks for a longer wait than this, give up instead. */
  maxWaitMs: 60_000,
  /** How long to wait for one answer. */
  timeoutMs: 60_000,
  /** Silence is retried once only: each try costs a full timeout, and the user is waiting. */
  silentRetries: 1,
  maxToolRounds: 4,
};

type Settings = typeof defaults & { apiKey?: string; model?: string; baseUrl?: string };

/** Waits, but stops at once when the signal fires. */
function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve) => {
    if (signal?.aborted || ms <= 0) return resolve();
    const done = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal?.addEventListener("abort", done);
  });
}

/** Decides what a provider error means and whether trying again can help. */
function readError(error: unknown): {
  code: AiErrorCode;
  retry: boolean;
  silent?: boolean;
  status?: number;
  waitMs?: number;
} {
  const { status, headers, error: body } = (error ?? {}) as {
    status?: number;
    headers?: Headers;
    error?: unknown;
  };
  // No status means the request never got an answer: network problem or timeout.
  if (status === undefined) return { code: "failed", retry: true, silent: true };
  if (status === 429) {
    const text = JSON.stringify(body ?? "");
    if (/quota_exceeded|per ?day|daily/i.test(text)) return { code: "daily-limit", retry: false, status };
    const seconds = Number(headers?.get("retry-after"));
    return { code: "busy", retry: true, status, waitMs: seconds > 0 ? seconds * 1000 : undefined };
  }
  if (status === 401 || status === 403) return { code: "bad-key", retry: false, status };
  if (status === 503) return { code: "busy", retry: true, status };
  return { code: "failed", retry: status === 408 || status >= 500, status };
}

export function createAi(overrides: Partial<Settings> = {}) {
  const settings: Settings = { ...defaults, ...overrides };
  let client: GoogleGenAI | undefined;
  let nextStart = 0;
  let queue: Promise<void> = Promise.resolve();

  /** Every request, retries included, waits for its own slot. Works per server process. */
  function waitForSlot(signal?: AbortSignal) {
    // A cancelled request leaves the queue without using its slot, so it does not delay the next review.
    queue = queue.then(async () => {
      if (signal?.aborted) return;
      await sleep(nextStart - Date.now(), signal);
      if (!signal?.aborted) nextStart = Date.now() + settings.minGapMs;
    });
    return queue;
  }

  async function send(
    body: Omit<Interactions.CreateModelInteractionParamsNonStreaming, "model">,
    count: () => void,
    signal?: AbortSignal,
    onRetry?: (status?: number) => void,
  ) {
    const { apiKey, model } = settings;
    if (!apiKey || !model) throw new AiError("not-configured");
    client ??= new GoogleGenAI({
      apiKey,
      ...(settings.baseUrl && { httpOptions: { baseUrl: settings.baseUrl } }),
    });
    for (let attempt = 0; ; attempt++) {
      await waitForSlot(signal);
      if (signal?.aborted) throw new AiError("out-of-time");
      count();
      const timeout = AbortSignal.timeout(settings.timeoutMs);
      try {
        return await client.interactions.create(
          // store: false, or Google keeps the conversation for a day. No hidden follow-up requests.
          { ...body, model, stream: false, store: false, automatic_continuation: false },
          // The SDK retries 4 times by default, without our spacing. We do it ourselves.
          {
            signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
            retries: { strategy: "none" },
          },
        );
      } catch (error) {
        if (signal?.aborted) throw new AiError("out-of-time");
        const problem = readError(error);
        const wait = Math.max(settings.retryWaitsMs[attempt] ?? 0, problem.waitMs ?? 0);
        const maxRetries = problem.silent ? settings.silentRetries : settings.retryWaitsMs.length;
        if (!problem.retry || attempt >= maxRetries || wait > settings.maxWaitMs) {
          throw new AiError(problem.code, problem.status);
        }
        onRetry?.(problem.status);
        await sleep(wait * (1 + Math.random() * 0.2), signal);
      }
    }
  }

  return async function askAi<T>(request: AiRequest<T>): Promise<AiAnswer<T>> {
    if (typeof window !== "undefined") throw new Error("askAi runs on the server only.");
    const tools = request.tools ?? [];
    const toolCalls: AiAnswer<T>["toolCalls"] = [];
    const asked = new Set<string>();
    let mustAnswer = false;
    let requests = 0;
    let tokens = 0;
    const history: Interactions.Step[] = [
      { type: "user_input", content: [{ type: "text", text: request.input }] },
    ];

    for (let round = 0; round <= settings.maxToolRounds; round++) {
      const forceTool = Boolean(request.mustUseTool) && toolCalls.length === 0;
      if (round === settings.maxToolRounds) mustAnswer = true;
      const reply = await send(
        {
          system_instruction: request.system,
          input: history,
          ...(tools.length > 0 && {
            tools: tools.map(({ name, description, parameters }) => ({
              type: "function" as const,
              name,
              description,
              parameters,
            })),
          }),
          generation_config: {
            ...(tools.length > 0 && {
              tool_choice: forceTool ? "any" : mustAnswer ? "none" : "auto",
            }),
            ...(request.thinking && { thinking_level: request.thinking }),
          },
          // A forced tool call and a fixed answer format contradict each other.
          ...(!forceTool && {
            response_format: { type: "text", mime_type: "application/json", schema: request.schema },
          }),
        },
        () => {
          requests++;
          request.onRequest?.();
        },
        request.signal,
        request.onRetry,
      );
      tokens += reply.usage?.total_tokens ?? 0;

      const steps = reply.steps ?? [];
      const calls = steps.filter((step) => step.type === "function_call");
      if (calls.length === 0) {
        if (reply.status !== "completed" || forceTool) throw new AiError("bad-answer");
        try {
          const data = request.parse(JSON.parse(reply.output_text ?? ""));
          return { data, toolCalls, requests, tokens };
        } catch {
          throw new AiError("bad-answer");
        }
      }

      if (mustAnswer) throw new AiError("bad-answer");

      // The model sometimes repeats a question it already has the answer to. That wastes free
      // requests, so after a round with nothing new it must answer.
      const isNew = calls.map((call) => {
        const key = JSON.stringify([call.name, call.arguments]);
        return !asked.has(key) && Boolean(asked.add(key));
      });
      mustAnswer = !isNew.includes(true);

      // The model's own steps go back unchanged: they hold signatures Google checks.
      history.push(...steps);
      for (const [index, call] of calls.entries()) {
        const tool = tools.find(({ name }) => name === call.name);
        let result: unknown;
        let failed = !tool;
        try {
          result = tool ? await tool.run(call.arguments) : "Unknown tool";
        } catch {
          failed = true;
          result = "The tool could not use these arguments";
        }
        if (!failed && isNew[index]) toolCalls.push({ name: call.name, args: call.arguments });
        history.push({
          type: "function_result",
          name: call.name,
          call_id: call.id,
          is_error: failed,
          result: [{ type: "text", text: JSON.stringify(result ?? null) }],
        });
      }
    }
    throw new AiError("bad-answer");
  };
}

/** The app's shared AI function. One instance, so all agents share the same request spacing. */
export const askAi = createAi({
  apiKey: process.env.GEMINI_API_KEY,
  model: process.env.AI_MODEL,
});
