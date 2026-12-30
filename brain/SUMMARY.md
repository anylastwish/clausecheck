# How the system works now

The landing page (`/`) is finished. `/review` only says "coming soon". No AI, upload or download yet.

- Shared colours and type: `src/app/globals.css`. Shared header, footer, buttons, sections and review labels: `src/components/ui/`.
- Plain-language rules: `src/data/playbook.ts` (display text only; the exact rule wording for the AI comes in Phase 2).

App name and tagline come from `src/lib/config.ts`.

## Planned pipeline (not built)
Split (code) -> Review (AI, must call `lookup_rules`) -> Redline (AI) -> Check (AI, independent) -> Decide label (code) -> Approve (human).
