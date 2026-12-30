# How the system works now

The landing page (`/`) is finished. The review page (`/review`) works for the sample contract with **hand-written example data**. The AI engine works from the command line but is not connected to the page. Uploads and pasted text stop at "Live review is not connected yet"; no Word download yet.

- `/review?sample=1` opens the sample. `src/data/exampleReview.ts` holds the example, and only the sample may show it.
- `src/lib/reviewTypes.ts`: the shape the engine must return. `src/lib/liveReview.ts`: the one place to connect it, including step-by-step progress.
- `src/lib/decisions.ts`: decisions, counts, filters, change summary. Decisions live in memory only.
- `src/components/review/`: the screens. In development, `/review?preview=working` and `?preview=error` show screens the engine will reach later.
- `src/lib/ai.ts`: the only file that talks to Google Gemini. Agents call `askAi` with instructions, an answer schema and tools. It spaces requests, retries, and turns errors into clear messages. Only the engine calls it.
- `npm test`: checks the example data, the logic, and `ai.ts` against a fake Google server. `npm run ai:check`: one small real call.

- Shared colours and type: `src/app/globals.css`. Shared header, footer, buttons, sections and review labels: `src/components/ui/`.
- Rules: `src/data/playbook.ts`, one source for the pages and the engine.

App name and tagline come from `src/lib/config.ts`.

## The review engine (final architecture, built in Phase 2)
`runReview(text)` in `src/pipeline/run.ts`: contract text in, labelled review out, in the types of `reviewTypes.ts`.

| Step | Who | File | What it does |
|---|---|---|---|
| 1. Split | Code | `pipeline/splitter.ts` | Finds the clauses. Proves no text was lost, or stops with a clear error |
| 2. Review | AI agent 1 | `agents/reviewer.ts` | Groups of up to 4 clauses. Must call `lookup_rules` first. Returns findings, rule topics touched, and what the vendor gains |
| 3. Quote check | Code | `pipeline/verifyQuote.ts` | The quote must be in the clause. Findings on the same rule and clause are merged |
| 4. Redline | AI agent 2 | `agents/redliner.ts` | Fixes clear breaches only. Governing law gets a draft with a placeholder |
| 5. Check | AI agent 3 | `agents/checker.ts` | Sees only original, new wording and rule. Judges if the breach is really clear, and tests each requirement of the rule. One retry |
| 6. Decide | Code | `pipeline/decision.ts` | Red, yellow or green, with the checks behind it |
| 7. Approve | Human | review page | Not connected yet |

- **Red needs all of:** a clear rule that was looked up, "broken" according to two separate AI agents, a real quote that appears once, and new wording that passed the Checker.
- **Green needs all of:** an answer for the clause, no finding, every topic looked up, no rule word in the text that the AI ignored, and no harmful vendor gain left without a finding. Liability is never green.
- **Everything else is yellow**, including errors, skipped clauses and the time limit (240 s; Vercel's free limit is 300 s).
- Commands: `npm run review -- file.txt` prints every step; `npm run test:ai -- sample clean vague hidden checker` runs the real AI tests; results go to `.runs/` (git-ignored).
