# Bugs that really happened

Format: symptom, cause, fix, lesson.

## 1. Footer wordmark ran off the page (landing page, 2026-12-30)
- **Symptom:** the big "ClauseCheck" in the footer was wider than its column at 320, 375, 1366 and 1920px. The browser width test caught it.
- **Cause:** its size followed the screen width, but its column has margins and a maximum width.
- **Fix:** size it from the column's own width (`17cqw` in `SiteFooter.tsx`).
- **Lesson:** measure at several widths; the page can hide overflow, so it is easy to miss by eye.

## 2. Hero card rule cut off on phones (landing page, 2026-12-30)
- **Symptom:** on a 375px phone, the last line of the "Governing law" rule was cut off.
- **Cause:** full rule sentences were too long for small cards.
- **Fix:** a one-line `short` version of each rule in `src/data/playbook.ts`.
- **Lesson:** the first test also failed cards that were fine, because it measured a stretched box, not the text. Check the screenshot before trusting a failing or passing test.

## 3. Keyboard focus lost after "Accept" (review page, 2026-12-30)
- **Symptom:** after Accept, keyboard focus should move to "Undo", but it disappeared. The browser test caught it.
- **Cause:** React saw a button in the same position and reused the old "Edit" button as "Undo". Focus is only set on a new button, so nothing happened.
- **Fix:** gave each group of buttons its own `key` in `FindingCard.tsx`, so React creates new ones.
- **Lesson:** a mouse test would never show this. Test the keyboard flow too.

## 4. Review page wider than a phone screen (review page, 2026-12-30)
- **Symptom:** at 320 and 375px the page scrolled sideways.
- **Cause:** the page grid grew to fit its widest item, the row of tabs.
- **Fix:** limited the grid column to the screen width and let the tabs wrap.
- **Lesson:** a grid column does not shrink below its content unless told to.

## 5. First real AI call hung for minutes (AI connection, 2026-12-30)
- **Symptom:** all tests with a fake server passed, but the first real call to Gemini gave no answer for over 3 minutes.
- **How we found the cause:** one free "model info" request worked, so the key and network were fine. The same tiny prompt sent to three models showed only `gemini-3.8-flash` failing: "503, experiencing high demand", or silence.
- **Cause:** two things. The model picked from the docs was overloaded. And our code waited 90 s and retried 3 times, so a silent server meant over 6 minutes of waiting.
- **Fix:** switched to `gemini-3.5-flash-lite` by changing `AI_MODEL` only. Shortened the wait to 60 s and retry silence once. Added tests for a silent and an overloaded server.
- **Lesson:** documentation says what a model can do, not whether it answers today. Test with real calls early, and plan for silence, not only for error messages.

## 6. The AI asked the same question four times (AI connection, 2026-12-30)
- **Symptom:** one real test call used 7 requests instead of 2. The answer was right, so only the request count gave it away.
- **Cause:** Gemini 3.5 Flash-Lite sometimes calls the lookup tool again with the same question, although it already has the answer. Our loop allowed it.
- **Fix:** `src/lib/ai.ts` remembers the questions. After a round with nothing new, the model may not use tools and must answer.
- **Checked:** a fake-server test repeats the question on purpose. Three later real calls used 2 requests each, but the AI did not repeat itself in them.
- **Lesson:** log the number of requests, not only the answer. A correct answer can still be wasteful.

## 7. The Checker approved a fix that met only half the rule (engine, 2026-12-30)
- **Symptom:** first real run, clause 1 renewal. The rule asks for 30 days' notice AND cancelling without penalty. The new wording only changed 10 days to 30. The Checker said `ruleMet: true`: "The notice period is 30 days, which meets the 30-day minimum rule". Every test passed; reading the wording by eye showed it.
- **Cause:** we asked one yes/no question about a rule with two parts.
- **Fix:** the Checker lists each requirement and the exact words that meet it. Code adds them up (`passed` in `checker.ts`).
- **Proof:** later runs: "must be cancellable without penalty: not stated", refused. The Redliner's second try added it and passed.
- **Lesson:** make the AI show its evidence piece by piece, and let code do the adding up.

## 8. One breach reported twice, and a refused wording passed on a second ask (engine, 2026-12-30)
- **Symptom:** first real run, clause 4 had two red findings for one problem. Accepting both would have added Vendor's promise twice. Also, the Checker refused one wording ("making it one-sided"), then approved the very same wording on the retry.
- **How we found it:** the saved step-by-step record showed two identical Redliner answers with opposite verdicts.
- **Cause:** the two halves of the breach were fixed separately, and nothing stopped us from asking the same question again.
- **Fix:** code merges findings on the same rule in one clause. Wording that comes back unchanged counts as failed.
- **Proof:** one finding for clause 4 in every later run; unit tests for both.
- **Lesson:** asking an AI again until it says yes is not a check.

## 9. The AI noticed risks but did not report them (engine, 2026-12-30)
- **Symptom:** in clause 5, "Vendor may use such data to improve its products" was never reported, even after the ownership fix. The damages exclusion in clause 3 and the 2% interest came and went between runs.
- **How we found the cause:** more prompt text did not help. We made the AI list everything the vendor gains: the risks were on its list, but not in its findings. It also claimed that fixing ownership would remove the data use, which is false.
- **Fix:** code turns every harmful gain without its own finding into a yellow one. The Checker, which reads the new wording, also reports any risk still left in it.
- **Proof:** the data use was missed in all 9 earlier sample runs and found in all runs after the fix.
- **Lesson:** do not trust the AI to remember to report. Make it list, then let code compare.

## 10. Vague wording was marked red (engine, 2026-12-30)
- **Symptom:** the vague test contract gave red for "allocated in line with industry practice" and "where appropriate, as Vendor may reasonably determine". Expected yellow.
- **Cause:** only the Reviewer decided whether a breach was clear, and nobody questioned it.
- **Fix:** the Checker judges the original wording too. Red needs both to agree.
- **The first fix caused a new problem:** the Checker wrote "terminate upon 7 days' notice" and still answered `originalClearlyBreaks: false`, so clear breaches turned yellow in 2 of 3 sample runs. A true/false answer was easy to mix up. Named choices ("breaks-rule", "follows-rule", "too-vague-to-say") solved it.
- **Proof:** vague contract 7 of 7 yellow in two runs; the clear sample breaches are red again.
- **Lesson:** rerun everything after a fix. And give an AI named choices instead of true/false.

## 11. Suggestion used the company's name instead of "Customer" (engine, 2026-12-31)
- **Symptom:** in one of two real browser runs, the clause 5 suggestion said "shall be owned by Zycus". The contract calls that party "Customer". The other run was right.
- **Cause:** the rulebook names Zycus. The Redliner is told to use the contract's own names but did not, and the Checker is told that both names mean the same party, so it passed.
- **Fix:** code checks every suggestion for party names (`pipeline/partyNames.ts`). A real name that the clause does not use is refused before the Checker sees it. The Redliner gets one more try, then a person decides. Names come from the contract and the rulebook, none are hard-coded.
- **Proof:** the exact wrong name is refused in tests, and all good wordings of the saved sample still pass. Two real sample runs after the fix said "owned by Customer". The AI did not repeat the mistake in them, so the second try was only seen with the fake AI.
- **Lesson:** an instruction to the AI is not a guarantee. A simple check in code is.

## 12. The review kept loading, although two time limits should have stopped it (AI connection, 2026-12-31)
- **Symptom:** the page sometimes stayed at the Review step, then showed an error with "Try again". It came and went.
- **How we found the cause:** a fake Google server played each kind of trouble. "No answer" was still loading after 365 s, although the limits were 60 s and 240 s.
- **Cause 1, the hang:** Google's SDK copies our stop signal into a new request. When Node cleans up memory, that link can get lost, so the limits never fire. It depends on when Node cleans up, so it comes and goes. The old unit test was too short to notice.
- **Cause 2, the silence:** when Google was busy (503), the app waited 5, 15 and 35 s without telling the user. An error came after 76 s.
- **Fix:** our own timers end each request and the whole review. A free backup model takes over, waits are shorter, and the page says "Google is busy, trying again".
- **Proof:** a test forces the memory clean-up: the old code hangs, the new code stops on time. Main model busy: 32 s and a full result. Both busy: the reason after 44 s.
- **Not proven:** which of the two causes the user met on the live site, because its logs could not be read.
- **Lesson:** a time limit that is never tested against silence is only a hope.

## 13. Almost every failure said "The connection was lost" (review page, 2026-12-31)
- **Symptom:** a server time-out, an unreadable answer and a changed file all showed the same wrong reason.
- **Cause:** one `catch` in `liveReview.ts` for everything.
- **Fix:** each failure has its own message, with tests (`tests/live.test.mjs`).
- **Lesson:** a wrong reason sends the user to fix the wrong thing.
