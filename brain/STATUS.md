# Status

**Now:** Phase 3 finished on branch `connect-engine` (pushed). Live review, retry, saved sample and Word download work on this computer. Waiting for the user's "go" before `main` is touched, because `main` is the live site.

| Phase | State |
|---|---|
| 1. Setup | Done |
| 2. Engine | Done |
| 3. Review page | Done, connected to the real AI, with Word download |
| 4. Landing page | Done |
| 5. Test and fix | Browser tests with real AI done on 2026-12-31. Phones and live host not retested |
| 6. Deploy | `main` is live at clausecheck-drab.vercel.app and still the old version. Next: test the Vercel preview of `connect-engine`, then merge after "go" |

**Before going live:** set `GEMINI_API_KEY` and `AI_MODEL` in Vercel, and check cancel, the 240 s limit and visitor limits there. The GitHub repo is public (seen 2026-12-31).

**Also required by the brief, not in the phases:** a slide deck (5-6 slides max) with architecture, working screenshots, one real bug, and one uncertainty decision.

**Known limits**
- Google is often busy. On 2026-12-31 one of two sample runs left clauses 1 to 4 yellow "Could not be checked"; the second was complete. A sample run took 113 to 145 s.
- The AI can write "Zycus" where the contract says "Customer" (bug 11, open). A person must read every suggestion.
- Findings made by code have a general title ("Possible risk to your company").
- Visitor limits live in one server's memory, so they are weak on Vercel.
- This computer has Node 24; the project asks for 26. Everything passed on 24.
