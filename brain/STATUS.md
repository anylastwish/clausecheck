# Status

**The redesign is live since 2026-12-31** (commit `aaf12a0`, branch `redesign` merged into `main`). All redesign stages are done. Design and tests are for laptop and desktop only (1366x768 and 1920x1080); the old phone code stays, untested.

**Live site:** the full product is live at https://clausecheck-drab.vercel.app since 2026-12-31. All phases are finished.

| Phase | State |
|---|---|
| 1. Setup | Done |
| 2. Engine | Done |
| 3. Review page | Done, connected to the real AI, with Word download |
| 4. Landing page | Done |
| 5. Test and fix | Done. Browser tests with real AI on this computer and on the live site, phone widths 320 and 375 px |
| 6. Deploy | Done. `connect-engine` was merged into `main`; every push to `main` goes live by itself |

**To go back if the live site breaks:** in Vercel, open Deployments, pick the last good one and choose "Instant Rollback". No code changes. The version before the redesign is commit `86bae16`; the version before the live review is `c4c3c18`.

**Not tested on the live site:** a busy Google, the 240 s limit, visitor limits and pasted text (tested on this computer, the 240 s limit only in a unit test), and a real phone.

The GitHub repo is public and stays public (user's decision, 2026-12-31), so everything in `brain/` can be read by anyone.

**Slide deck required by the brief:** already made by the user, outside this folder.

**Known limits**
- Small known issue: at 1366x768, clauses 7 and 8 in the sidebar can be hidden after deciding, because the decided lines take more space. The list scrolls. Not fixed on purpose for now.
- Many quick visits from one address make Vercel show a "Security Checkpoint" (error 403) for the home page. It happened to our own automated tests on 2026-12-31. It is Vercel's protection, not our code, so a rollback does not help. Test the live site gently.
- If two findings cover the same sentence and the user rewrites the whole sentence for one, the other can still say "Original kept" although its words are gone (seen in clause 5 on 2026-12-31). The Word file has the user's wording.
- Google is often busy (503 in 28 of 33 recorded runs on 2026-12-30). The backup model takes over; if both are busy the user sees the reason after about 45 s. A normal sample review takes about 45 s.
- The Reviewer does not find every extra risk each time: the 2% late interest in clause 2 was missing in 2 of 3 real sample runs on 2026-12-31 (once with the backup model, once live, most likely with the main model). No rule covers interest, and clause 2 was red anyway.
- Google switches the backup model `gemini-3.1-flash-lite` off on 2027-05-07. Replace it before then (`defaultBackupModel` in `src/lib/ai.ts`).
- The Vercel logs were never read: no Vercel login on this computer, and the app logs nothing on purpose.
- The AI can suggest clumsy wording. A person must read every suggestion.
- The party name check needs names it can find: next to a defined term, with a legal form such as "Ltd.", found by the Reviewer, or written in the rulebook. A nickname could slip through. A contract without defined terms more often goes to a person.
- Findings made by code have a general title ("Possible risk to your company").
- Visitor limits live in one server's memory, so they are weak on Vercel.
- This computer has Node 24; the project asks for 26. Everything passed on 24.
