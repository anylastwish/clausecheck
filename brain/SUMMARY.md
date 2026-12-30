# How the system works now

The landing page (`/`) is finished. The review page (`/review`) works for the sample contract with **hand-written example data**. No AI yet. Uploads and pasted text stop at "Live review is not connected yet"; no Word download yet.

- `/review?sample=1` opens the sample. `src/data/exampleReview.ts` holds the example, and only the sample may show it.
- `src/lib/reviewTypes.ts`: the shape the engine must return. `src/lib/liveReview.ts`: the one place to connect it, including step-by-step progress.
- `src/lib/decisions.ts`: decisions, counts, filters, change summary. Decisions live in memory only.
- `src/components/review/`: the screens. In development, `/review?preview=working` and `?preview=error` show screens the engine will reach later.
- `npm test`: checks the example data and the logic.

- Shared colours and type: `src/app/globals.css`. Shared header, footer, buttons, sections and review labels: `src/components/ui/`.
- Plain-language rules: `src/data/playbook.ts` (display text only; the exact rule wording for the AI comes in Phase 2).

App name and tagline come from `src/lib/config.ts`.

## Planned pipeline (not built)
Split (code) -> Review (AI, must call `lookup_rules`) -> Redline (AI) -> Check (AI, independent) -> Decide label (code) -> Approve (human).
