# Session log (append-only, newest last)

## 2026-12-30
- Read both brief files; no major change to the plan.
- Installed Node.js 26.15.1 LTS. Created the folders, documents and Next.js 16.5.3 app with two placeholder pages.
- Lint, type check and production build passed. Both pages returned 200; `context/` and `brain/` paths returned 404.

## 2026-12-30 (session 2)
- Added the TASK SUMMARY rule to CLAUDE.md. Built the landing page (Phase 4) and a "coming soon" `/review` page in the same style.
- Tested in headless Chrome on the production build: all links, hero cards (mouse, touch, keyboard), example switch, six widths, reduced motion. First run found two real layout bugs (see BUGS.md); final run all passed. Lint, type check and build passed.
- Built the review page screens (Phase 3 UI) with example data for the Track B sample. No AI connected.
- Tested in headless Chrome: full flow, keyboard, phone touch, start screen errors, six widths, preview screens. All groups passed in the end; bugs 3 and 4 were found and fixed on the way. 8 unit tests, lint, type check and build passed.
- Switched the planned AI from Anthropic to Google Gemini (free tier). Added `src/lib/ai.ts`, 12 tests with a fake server, `npm run ai:check`, and the "do not upload confidential contracts" notices. 20 unit tests, lint, types, build and browser tests run.
- The real test call was not possible: `GEMINI_API_KEY` is empty.
- Real Gemini calls made (key added by the user). `gemini-3.8-flash` was overloaded, so the model is now `gemini-3.5-flash-lite`; tool call and structured output confirmed. Fixed bugs 5 (long silent wait) and 6 (repeated tool questions). 23 unit tests, lint, types and build passed.

## 2026-12-30: Phase 2, review engine
- Built the splitter, lookup tool, three agents, quote check, decision step and runner. Command line only; the page is not connected.
- Real tests found four engine bugs that unit tests could not (BUGS 7 to 10). All fixed and rerun.
- Final version: sample 3 of 3 complete runs pass, vague all yellow, hidden instructions ignored, clean has no red, Checker 8 of 8. Two more runs were incomplete because Google was overloaded.
- Next: connect the engine to the page, then the Word download.

## 2026-12-30: preparing GitHub and Vercel
- Scanned all files and history: no key, Word file, reference image or copied answer-key text. New commits use the noreply address of `anylastwish`.
- Rewrote the README, pinned Node 26, ignored `context/notes/`. A clean clone built without `.env.local`; 50 unit tests passed there.
- Not pushed: the first 6 commits carry another name and email, and the user must decide first.
- With the user's yes: changed author and committer of the first 6 commits to `anylastwish` (files, dates and messages unchanged), created the private GitHub repo and pushed `main`. A backup branch stays on this computer only; never push it.
