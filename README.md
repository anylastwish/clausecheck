# ClauseCheck

Compares a vendor contract with a 7-rule procurement playbook, suggests replacement wording for clear breaches, and sends unclear points to a person.

**Status:** setup and landing page done. The review features are not built yet. Demo only, not legal advice.

## Run it on your computer
1. Install [Node.js LTS](https://nodejs.org).
2. In this folder, run `npm install`.
3. Copy `.env.example` to `.env.local` and fill in your Anthropic API key (needed from Phase 2).
4. Run `npm run dev` and open http://localhost:3000.

## Checks
- `npm run lint` and `npm run typecheck`: code checks
- `npm run build`: production build

## Folders
- `src/`: the app
- `tests/`: unit tests and AI evaluation cases
- `context/`: the owner's reference files (development only)
- `brain/`: project memory (development only)
