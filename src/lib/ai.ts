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
  /** Called for every request sent, retries included, with the model that gets it. */
  onRequest?: (model: string) => void;
  /** Called before a request is repeated, with the HTTP status if there was one. */
  onRetry?: (status?: number) => void;
  /** Called when a request has to be repeated, and with null when the waiting is over. */
  onWaiting?: (reason: RetryReason | null) => void;
};

/** Why a request is being repeated. */
export type RetryReason = "busy" | "rate-limit" | "daily-limit" | "no-answer" | "failed";

export type AiAnswer<T> = {
  data: T;
  toolCalls: { name: string; args: Record<string, unknown> }[];
  requests: number;
  tokens: number;
  /** The model that gave this answer. */
  model: string;
};

export type AiErrorCode =
  | "not-configured"
  | "daily-limit"
  | "busy"
  | "rate-limit"
  | "no-answer"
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
    title: "Google is busy",
    message: "The free Google Gemini service is overloaded right now. We tried several times. Wait a minute, then try again.",
    canRetry: true,
  },
  "rate-limit": {
    title: "Too many requests in a short time",
    message: "The free tier of Google Gemini allows only a few requests per minute. Wait a minute, then try again.",
    canRetry: true,
  },
  "no-answer": {
    title: "Google did not answer in time",
    message: "Google Gemini received the request but sent nothing back. We tried more than once. Try again in a minute.",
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
    title: "The request to Google failed",
    message: "The connection to Google Gemini broke, or Google reported an error. Try again in a moment.",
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

/** The free model that takes over when the main one is busy, silent or out of free requests. */
const defaultBackupModel = "gemini-3.1-flash-lite";

const defaults = {
  /** Google does not publish free limits per model. 6 seconds means at most 10 requests a minute per model. */
  minGapMs: 6_000,
  /** One wait per retry. The models take turns, so the first retry can be quick. */
  retryWaitsMs: [1_000, 3_000, 8_000, 15_000],
  /** If Google asks for a longer wait than this, do not wait for that model. */
  maxWaitMs: 20_000,
  /** How long to wait for one answer. */
  timeoutMs: 35_000,
  /** Silence is tried twice only: each try costs a full timeout, and the user is waiting. */
  silentTries: 2,
  maxToolRounds: 4,
};

type Settings = typeof defaults & { apiKey?: string; model?: string; backupModel?: string; baseUrl?: string };

/** What we know about one model. `avoidUntil` is a preference, `nextStart` is a real wait. */
type Model = { name: string; nextStart: number; queue: Promise<void>; avoidUntil: number };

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

class NoAnswer extends Error {}

/**
 * Ends at the latest after `ms`, or when `signal` fires, even if `work` never ends.
 * Google's SDK copies our signal into a new Request. Node can lose that copy when it cleans up memory,
 * and then a silent server is waited for without end. So this does not depend on the SDK stopping.
 */
function withDeadline<T>(work: (signal: AbortSignal) => Promise<T>, ms: number, signal?: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const stop = new AbortController();
    const end = (finish: () => void) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
      finish();
    };
    const giveUp = (error: Error) =>
      end(() => {
        stop.abort();
        reject(error);
      });
    const cancel = () => giveUp(new Error("cancelled"));
    const timer = setTimeout(() => giveUp(new NoAnswer()), ms);
    signal?.addEventListener("abort", cancel);
    if (signal?.aborted) return cancel();
    work(stop.signal).then(
      (value) => end(() => resolve(value)),
      (error) => end(() => reject(error)),
    );
  });
}

type Problem = {
  code: AiErrorCode & (RetryReason | "bad-key");
  status?: number;
  /** false: the same request would fail again. */
  retry: boolean;
  /** Do not use this model again for this request. */
  drop?: boolean;
  /** How long other requests should prefer the other model. */
  avoidMs: number;
  /** How long Google asked us to wait. */
  waitMs?: number;
};

/** Decides what a provider error means and whether trying again can help. */
function readError(error: unknown): Problem {
  if (error instanceof NoAnswer) return { code: "no-answer", retry: true, avoidMs: 60_000 };
  const { status, headers, error: body } = (error ?? {}) as { status?: number; headers?: Headers; error?: unknown };
  // No status means the connection to Google broke.
  if (status === undefined) return { code: "failed", retry: true, avoidMs: 5_000 };
  if (status === 429) {
    const text = JSON.stringify(body ?? "");
    if (/quota_exceeded|per ?day|daily/i.test(text)) return { code: "daily-limit", retry: true, drop: true, status, avoidMs: 600_000 };
    const waitMs = Math.max(0, Number(headers?.get("retry-after")) || 0) * 1000;
    return { code: "rate-limit", retry: true, status, avoidMs: Math.max(20_000, waitMs), waitMs };
  }
  if (status === 401 || status === 403) return { code: "bad-key", retry: false, status, avoidMs: 0 };
  // The model is gone or not available to this project.
  if (status === 404) return { code: "failed", retry: true, drop: true, status, avoidMs: 600_000 };
  if (status === 503) return { code: "busy", retry: true, status, avoidMs: 20_000 };
  return { code: "failed", retry: status === 408 || status >= 500, status, avoidMs: 20_000 };
}

export function createAi(overrides: Partial<Settings> = {}) {
  const settings: Settings = { ...defaults, ...overrides };
  let client: GoogleGenAI | undefined;
  const models: Model[] = [...new Set([settings.model, settings.model && settings.backupModel])]
    .filter((name) => name !== undefined && name !== "")
    .map((name) => ({ name: name!, nextStart: 0, queue: Promise.resolve(), avoidUntil: 0 }));

  /** Every request, retries included, waits for its own slot. Limits are per model. Works per server process. */
  function waitForSlot(model: Model, signal?: AbortSignal) {
    // A cancelled request leaves the queue without using its slot, so it does not delay the next review.
    model.queue = model.queue.then(async () => {
      if (signal?.aborted) return;
      await sleep(model.nextStart - Date.now(), signal);
      if (!signal?.aborted) model.nextStart = Date.now() + settings.minGapMs;
    });
    return model.queue;
  }

  /** The model without recent trouble. When both had some, the one whose trouble is longest ago. */
  function pick(usable: Model[]): Model {
    const now = Date.now();
    const trouble = ({ avoidUntil }: Model) => (avoidUntil > now ? avoidUntil : 0);
    return usable.reduce((best, model) => (trouble(model) < trouble(best) ? model : best));
  }

  /** One conversation with one model. A retry goes on where it stopped. The other model starts its own. */
  type Conversation = {
    history: Interactions.Step[];
    toolCalls: AiAnswer<unknown>["toolCalls"];
    asked: Set<string>;
    mustAnswer: boolean;
    round: number;
  };

  async function converse<T>(
    model: Model,
    talk: Conversation,
    request: AiRequest<T>,
    totals: { requests: number; tokens: number },
  ): Promise<AiAnswer<T>> {
    const tools = request.tools ?? [];
    const { history, toolCalls, asked } = talk;
    for (; talk.round <= settings.maxToolRounds; talk.round++) {
      const forceTool = Boolean(request.mustUseTool) && toolCalls.length === 0;
      if (talk.round === settings.maxToolRounds) talk.mustAnswer = true;
      await waitForSlot(model, request.signal);
      if (request.signal?.aborted) throw new AiError("out-of-time");
      totals.requests++;
      request.onRequest?.(model.name);
      const reply = await withDeadline(
        (signal) =>
          client!.interactions.create(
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
                  tool_choice: forceTool ? "any" : talk.mustAnswer ? "none" : "auto",
                }),
                ...(request.thinking && { thinking_level: request.thinking }),
              },
              // A forced tool call and a fixed answer format contradict each other.
              ...(!forceTool && {
                response_format: { type: "text", mime_type: "application/json", schema: request.schema },
              }),
              // store: false, or Google keeps the conversation for a day. No hidden follow-up requests.
              model: model.name,
              stream: false,
              store: false,
              automatic_continuation: false,
            },
            // The SDK retries 4 times by default, without our spacing. We do it ourselves.
            { signal, retries: { strategy: "none" } },
          ),
        settings.timeoutMs,
        request.signal,
      );
      totals.tokens += reply.usage?.total_tokens ?? 0;

      const steps = reply.steps ?? [];
      const calls = steps.filter((step) => step.type === "function_call");
      if (calls.length === 0) {
        if (reply.status !== "completed" || forceTool) throw new AiError("bad-answer");
        try {
          const data = request.parse(JSON.parse(reply.output_text ?? ""));
          return { data, toolCalls, ...totals, model: model.name };
        } catch {
          throw new AiError("bad-answer");
        }
      }

      if (talk.mustAnswer) throw new AiError("bad-answer");

      // The model sometimes repeats a question it already has the answer to. That wastes free
      // requests, so after a round with nothing new it must answer.
      const isNew = calls.map((call) => {
        const key = JSON.stringify([call.name, call.arguments]);
        return !asked.has(key) && Boolean(asked.add(key));
      });
      talk.mustAnswer = !isNew.includes(true);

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
  }

  return async function askAi<T>(request: AiRequest<T>): Promise<AiAnswer<T>> {
    if (typeof window !== "undefined") throw new Error("askAi runs on the server only.");
    const { signal } = request;
    if (!settings.apiKey || models.length === 0) throw new AiError("not-configured");
    client ??= new GoogleGenAI({
      apiKey: settings.apiKey,
      ...(settings.baseUrl && { httpOptions: { baseUrl: settings.baseUrl } }),
    });
    const totals = { requests: 0, tokens: 0 };
    const talks = new Map<Model, Conversation>();
    let usable = models;
    let silent = 0;
    let waiting = false;
    let reason: Problem | undefined;

    try {
      for (let attempt = 0; ; attempt++) {
        const model = pick(usable);
        const talk = talks.get(model) ?? {
          history: [{ type: "user_input" as const, content: [{ type: "text" as const, text: request.input }] }],
          toolCalls: [],
          asked: new Set<string>(),
          mustAnswer: false,
          round: 0,
        };
        talks.set(model, talk);
        try {
          return await converse(model, talk, request, totals);
        } catch (error) {
          if (signal?.aborted) throw new AiError("out-of-time");
          if (error instanceof AiError) throw error;
          const problem = readError(error);
          const isBackup = model !== models[0];
          // A backup that this project cannot use must not hide what is wrong with the main model.
          const unfit = isBackup && (!problem.retry || problem.status === 404);
          if (!unfit || !reason) reason = problem;
          if (!problem.retry && !isBackup) throw new AiError(problem.code, problem.status);

          model.avoidUntil = Date.now() + (unfit ? 600_000 : problem.avoidMs);
          model.nextStart = Math.max(model.nextStart, Date.now() + (problem.waitMs ?? 0));
          if (problem.code === "no-answer") silent++;
          const drop = problem.drop || unfit || (problem.waitMs ?? 0) > settings.maxWaitMs;
          if (drop) usable = usable.filter((other) => other !== model);
          if (usable.length === 0 || attempt >= settings.retryWaitsMs.length || silent >= settings.silentTries) {
            throw new AiError(reason.code, reason.status);
          }
          request.onRetry?.(problem.status);
          waiting = true;
          request.onWaiting?.(problem.code as RetryReason);
          // A dropped model needs no pause: the other one starts at once.
          if (!drop) await sleep(settings.retryWaitsMs[attempt] * (1 + Math.random() * 0.2), signal);
        }
      }
    } finally {
      if (waiting) request.onWaiting?.(null);
    }
  };
}

/** The app's shared AI function. One instance, so all agents share the same request spacing. */
export const askAi = createAi({
  apiKey: process.env.GEMINI_API_KEY,
  model: process.env.AI_MODEL,
  backupModel: process.env.AI_BACKUP_MODEL ?? defaultBackupModel,
});
