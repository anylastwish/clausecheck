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
