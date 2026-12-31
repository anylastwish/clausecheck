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

## 2026-12-31: engine connected, new computer
- Project moved to a new computer from a zip. The uncommitted work (engine connected to the page, Word download) was checked for secrets, committed on `connect-engine` and pushed. `main` was not touched.
- Compared the code with the user's list. Two small gaps fixed: rejected items were missing from the download window, and a word was missing in the confidentiality notice.
- 69 unit tests, lint, types and build passed. Browser tests with real AI: sample to Word file, pasted text, own Word file, accept, edit, reject, undo, cancel, retry. Bad files and the daily limit were tested with a fake Google server. The Word files were opened in Microsoft Word.
- First sample run was incomplete (Google busy, clauses 1 to 4 yellow); the second was complete. Found bug 11, still open.

## 2026-12-31 (session 2)
- Fixed bug 11 with a party name check in code. 4 new unit tests; 73 tests, lint, types and build passed. Two real sample runs were complete and passed all checks (65 s and 80 s).
- Corrections to earlier entries: the GitHub repo is public, not private, and stays so. The slide deck is already made, outside this folder.

## 2026-12-31 (session 3): live
- With the user's "go": checked secrets, ran 73 tests, lint, types and build, moved `main` forward to `connect-engine` and pushed. Vercel was ready in about 20 seconds.
- Live site in headless Chrome with real AI: the sample review took 44 s, all clauses checked. Accept, reject and the Word download were right, and the file opened in Microsoft Word. Both pages fit at 375 and 320 px. A bad file got a clear error; `brain/`, `context/` and `.env` paths return 404.
- Searched pages and code for old wording about the live review: none left.

## 2026-12-31 (session 4): review that kept loading
- Reproduced the user's problem with a fake Google server, found and fixed bugs 12 and 13 on branch `fix-busy-google`. Added the backup model and the "trying again" notice.
- 86 unit tests, lint, types and build passed. Browser tests with the fake server: sample, pasted text, own Word file, bad files, cancel, Try again, retry, saved example, Word download, 34 links on laptop and phone size. Real AI: one full review with the backup model only (50 s), one with the normal setup (44 s).
- Merged into `main` and live. On the live site with real AI: sample review 33 s, cancel, and an invented Word file 20 s; both downloads were right. Google was not busy, so the notice and the backup model were not seen live.

## 2026-12-31 (session 5): redesign, Stage 1
- Moved the reference images to `context/images/meridian/` as the user asked (copies compared first, then the old folder and zip removed).
- New branch `redesign`: shared style, sidebar, count ring, four Overview cards, Contract view, "Next undecided", finish summary, new start, progress, error and dialog screens. Agents, pipeline, API and Word export were not touched.
- 90 unit tests, lint, types and build passed. Browser tests with the fake Google server passed, and nothing scrolls sideways from 320 to 1920 px. No real AI call was made.

## 2026-12-31 (session 5, continued): review fixes and redesign, Stage 2
- Five review page fixes, committed separately (`4ec581b`): decisions beside quieter labels, an honest "Ready", clear next step, compact progress line, governing law with the clause number.
- New landing page: hero with a preview, the problem, the seven rules with a day slider, how it works, footer. The old landing parts and colours are removed.
- 98 unit tests, lint, types and build passed. Browser tests with the fake Google server passed at 1366x768 and 1920x1080. No real AI call was made.

## 2026-12-31 (session 5, continued): last changes and Stage 3
- User's last changes: simpler hero, one-line header in Clauses, contract and fix panel both in view, labels under the headings, finding titles in Risk by topic, quiet "AI: Escalate", smaller gaps.
- 100 unit tests, lint, types and build passed. All browser tests with the fake Google server passed at 1366x768 and 1920x1080.
- Pushed `redesign` only. The Vercel preview was built, but it asks for a Vercel login, so it was not opened. The real sample review ran on this computer instead: 54 s, all clauses checked; accept, edit, reject, legal and the Word download were right, and the file opened in Microsoft Word. 1 real review used.

## 2026-12-31 (session 5, continued): hero, nav bar and colours
- New shared colours, one-line nav bar with the two buttons, hero with only the large name and the picture, new section "What is ClauseCheck?", folder tabs always at the right.
- Found and fixed before release: the invisible text box of the large name covered the lower half of the nav links.
- 100 unit tests, lint, types and build passed. Browser tests with the fake Google server passed at 1366x768 and 1920x1080, with a new contrast check. No real AI call was made. Pushed `redesign` only.

## 2026-12-31 (session 5, continued): redesign live
- With the user's "go": secrets checked, `main` moved forward from `86bae16` to `aaf12a0` and pushed. The code had not changed since the last full test run, so that was not repeated.
- Live site at 1366x768: all 16 links and the landing page checks passed. One real sample review took 35 s, all clauses checked; accept, edit, reject, legal and the Word file were right, and the file opened in Microsoft Word. An earlier try was started but its end was not recorded, because of the checkpoint below.
- The automated tests made many quick visits, and Vercel then showed its Security Checkpoint for the home page to this computer's test browser. `/review` kept working.
