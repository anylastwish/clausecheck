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
