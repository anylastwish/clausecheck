# How the system works now

The landing page (`/`) and the review page (`/review`) are finished. The review page runs the real AI engine for a `.docx`, pasted text or the sample (`/review?sample=1`).

- `src/app/api/review/route.ts`: the only server route. Checks the input (`lib/readInput.ts`), the visitor limits (`lib/reviewLimiter.ts`), runs the engine and streams real progress, one JSON object per line. Cancel stops the engine.
- `src/lib/liveReview.ts`: the browser side of that route. `only` retries single clauses. Each failure has its own message; 35 s without a sign of life counts as a lost connection. The server also sends why it is waiting ("Google is busy, trying again").
- `src/lib/decisions.ts`: decisions, counts, retry merge, change summary. Decisions live in memory only.
- `src/lib/docx.ts`: reads and edits Word files. `lib/textEdits.ts`: word-by-word changes, so two fixes in one clause fit together; changes to the same words are refused. `lib/exportContract.ts`: makes the Word file in the browser, reads it back and compares before giving it out.
- `src/data/savedSample.json`: one real earlier run, offered only for the sample. Made with `scripts/save-sample.mjs`.
- `src/lib/ai.ts`: the only file that talks to Google Gemini. Spaces requests, retries, switches to the backup model, and turns errors into clear messages.
- `npm test`: 100 tests, no key needed. `npm run ai:check`: one small real call.
- `src/lib/contractView.ts`: cuts a clause into plain text and highlighted quotes, with the new wording in place.
- `src/lib/decisionView.ts`: words for a decision next to its label, the state badge ("In review", "2 waiting for legal", "Ready") and the governing law line.
- Landing page: `src/app/page.tsx` with the hero, "What is ClauseCheck?" and three story sections in `src/components/landing/`. The hero preview is made of the real review page parts with the saved example. `src/lib/noticeDemo.ts` is the day slider: it only compares numbers.
- Review page: `ReviewWorkspace.tsx` holds the state; `Sidebar.tsx` has the four sections (a top bar below 1024 px); `Screen.tsx` is the frame of the start, progress and error screens.
- Colours and type: `src/app/globals.css` (Source Serif 4 and Inter through `next/font`). Shared parts: `src/components/ui/`. Review screens: `src/components/review/`. Rules: `src/data/playbook.ts`, one source for pages and engine.

App name and tagline come from `src/lib/config.ts`.

## The review engine (final architecture, built in Phase 2)
`runReview(text)` in `src/pipeline/run.ts`: contract text in, labelled review out, in the types of `reviewTypes.ts`.

| Step | Who | File | What it does |
|---|---|---|---|
| 1. Split | Code | `pipeline/splitter.ts` | Finds the clauses. Proves no text was lost, or stops with a clear error |
| 2. Review | AI agent 1 | `agents/reviewer.ts` | Groups of up to 4 clauses. Must call `lookup_rules` first. Returns findings, rule topics touched, and what the vendor gains |
| 3. Quote check | Code | `pipeline/verifyQuote.ts` | The quote must be in the clause. Findings on the same rule and clause are merged |
| 4. Redline | AI agent 2 | `agents/redliner.ts` | Fixes clear breaches only. Governing law gets a draft with a placeholder |
| 4b. Name check | Code | `pipeline/partyNames.ts` | Refuses a party name that the clause does not use. The contract's defined terms are fine |
| 5. Check | AI agent 3 | `agents/checker.ts` | Sees only original, new wording and rule. Judges if the breach is really clear, and tests each requirement of the rule. One retry |
| 6. Decide | Code | `pipeline/decision.ts` | Red, yellow or green, with the checks behind it |
| 7. Approve | Human | review page | Accept, edit, reject, keep or mark for legal, then download |

- **Red needs all of:** a clear rule that was looked up, "broken" according to two separate AI agents, a real quote that appears once, and new wording that passed the Checker.
- **Green needs all of:** an answer for the clause, no finding, every topic looked up, no rule word in the text that the AI ignored, and no harmful vendor gain left without a finding. Liability is never green.
- **Everything else is yellow**, including errors, skipped clauses and the time limit (240 s; Vercel's free limit is 300 s).
- Commands: `npm run review -- file.txt` prints every step; `npm run test:ai -- sample clean vague hidden checker` runs the real AI tests; results go to `.runs/` (git-ignored).
