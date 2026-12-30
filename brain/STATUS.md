# Status

**Now:** the full product is live at https://clausecheck-drab.vercel.app since 2026-12-31. All phases are finished.

| Phase | State |
|---|---|
| 1. Setup | Done |
| 2. Engine | Done |
| 3. Review page | Done, connected to the real AI, with Word download |
| 4. Landing page | Done |
| 5. Test and fix | Done. Browser tests with real AI on this computer and on the live site, phone widths 320 and 375 px |
| 6. Deploy | Done. `connect-engine` was merged into `main`; every push to `main` goes live by itself |

**To go back if the live site breaks:** in Vercel, open Deployments, pick the last good one and choose "Instant Rollback". No code changes. The version before the live review is commit `c4c3c18`.

**Not tested on the live site:** cancel, the 240 s limit, visitor limits, an uploaded Word file and pasted text (tested on this computer, the 240 s limit only in a unit test), and a real phone.

The GitHub repo is public and stays public (user's decision, 2026-12-31), so everything in `brain/` can be read by anyone.

**Slide deck required by the brief:** already made by the user, outside this folder.

**Known limits**
- Google is often busy. On 2026-12-31 one of two sample runs left clauses 1 to 4 yellow "Could not be checked"; the second was complete. A sample run took 113 to 145 s. The live sample review took 44 s, without unchecked clauses.
- The AI can suggest clumsy wording. A person must read every suggestion.
- The party name check needs names it can find: next to a defined term, with a legal form such as "Ltd.", found by the Reviewer, or written in the rulebook. A nickname could slip through. A contract without defined terms more often goes to a person.
- Findings made by code have a general title ("Possible risk to your company").
- Visitor limits live in one server's memory, so they are weak on Vercel.
- This computer has Node 24; the project asks for 26. Everything passed on 24.
