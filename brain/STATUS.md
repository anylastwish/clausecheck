# Status

**Now:** Phase 3 finished and bug 11 fixed on branch `connect-engine` (pushed). Live review, retry, saved sample and Word download work on this computer. Waiting for the user's "go" before `main` is touched, because `main` is the live site.

| Phase | State |
|---|---|
| 1. Setup | Done |
| 2. Engine | Done |
| 3. Review page | Done, connected to the real AI, with Word download |
| 4. Landing page | Done |
| 5. Test and fix | Browser tests with real AI done on 2026-12-31. Phones and live host not retested |
| 6. Deploy | `main` is live at clausecheck-drab.vercel.app and still the old version. Next: test the Vercel preview of `connect-engine`, then merge after "go" |

**Before going live:** set `GEMINI_API_KEY` and `AI_MODEL` in Vercel, and check cancel, the 240 s limit and visitor limits there. The GitHub repo is public and stays public (user's decision, 2026-12-31), so everything in `brain/` can be read by anyone.

**Slide deck required by the brief:** already made by the user, outside this folder.

**Known limits**
- Google is often busy. On 2026-12-31 one of two sample runs left clauses 1 to 4 yellow "Could not be checked"; the second was complete. A sample run took 113 to 145 s.
- The AI can suggest clumsy wording. A person must read every suggestion.
- The party name check needs names it can find: next to a defined term, with a legal form such as "Ltd.", found by the Reviewer, or written in the rulebook. A nickname could slip through. A contract without defined terms more often goes to a person.
- Findings made by code have a general title ("Possible risk to your company").
- Visitor limits live in one server's memory, so they are weak on Vercel.
- This computer has Node 24; the project asks for 26. Everything passed on 24.
