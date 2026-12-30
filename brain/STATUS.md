# Status

**Now:** Phases 1 and 4 finished, and the Phase 3 screens work with example data. Waiting for the user's "go" for Phase 2.

| Phase | State |
|---|---|
| 1. Setup | Done |
| 2. Engine | Next. AI connection (`src/lib/ai.ts`) is written and tested against a fake server. **Not yet tried with real Gemini:** needs `GEMINI_API_KEY` in `.env.local`, then `npm run ai:check` |
| 3. Review page | Screens done with example data. Left: connect the engine (`src/lib/liveReview.ts`), Word download |
| 4. Landing page | Done |
| 5. Test and fix | Not started |
| 6. Deploy | Not started |

**Also required by the brief, not in the phases:** a slide deck (5-6 slides max) with architecture, working screenshots, one real bug, and one uncertainty decision.
