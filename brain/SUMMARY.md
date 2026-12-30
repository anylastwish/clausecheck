# How the system works now

Only the app shell exists: Next.js with two placeholder pages (`/` and `/review`). No AI, upload or download yet.

App name and tagline come from `src/lib/config.ts`.

## Planned pipeline (not built)
Split (code) -> Review (AI, must call `lookup_rules`) -> Redline (AI) -> Check (AI, independent) -> Decide label (code) -> Approve (human).
