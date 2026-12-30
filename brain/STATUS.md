# Status

**Now:** Phases 1, 2 and 4 finished. The engine works from the command line with real Gemini; the review page still shows example data. Waiting for the user's "go" to connect them (rest of Phase 3).

| Phase | State |
|---|---|
| 1. Setup | Done |
| 2. Engine | Done, command line only. 3 complete sample runs on the final version passed every check (8, 10, 12 calls; 59 to 74 s) |
| 3. Review page | Screens done with example data. Left: connect the engine (`src/lib/liveReview.ts`), Word download |
| 4. Landing page | Done |
| 5. Test and fix | Not started |
| 6. Deploy | Prepared, nothing pushed. README, Node 26 and a clean-clone build are ready. Waiting for the user to decide on the author of the first 6 commits, then: create private repo `anylastwish/clausecheck`, push `main`, clone and build again, import in Vercel |

**Also required by the brief, not in the phases:** a slide deck (5-6 slides max) with architecture, working screenshots, one real bug, and one uncertainty decision.

**Known limits of the engine**
- Google answered 503 (overloaded) often on 2026-12-30. In 2 of 8 final-version reviews, 4 clauses ended as yellow "Could not be checked" after all retries.
- The Checker can accept clumsy wording: once "automatically renewing without penalty", which does not clearly say that cancelling is free. A person must read every suggestion.
- Findings made by code quote the whole clause, not one sentence, and have a general title ("Possible risk to your company").
- The page does not show the structured `checks` yet; it shows `whyLabel`.
- Two accepted edits in one clause must be combined safely when the page is connected.
