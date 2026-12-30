# ClauseCheck

Compares a vendor contract with a 7-rule procurement playbook, suggests replacement wording for clear breaches, and sends unclear points to a person.

**Status:** landing page and review screens done, with example data for one sample contract. The AI review and Word download are not connected yet. Demo only, not legal advice.

## Run it on your computer
1. Install [Node.js LTS](https://nodejs.org).
2. In this folder, run `npm install`.
3. Copy `.env.example` to `.env.local` and fill in `GEMINI_API_KEY` (free, from [Google AI Studio](https://aistudio.google.com/apikey)). `AI_MODEL` is already filled in.
4. Run `npm run dev` and open http://localhost:3000.

## AI and privacy
The app uses the free tier of the Google Gemini API. Google may use free-tier content to improve its products, and people may read it, so **do not upload confidential contracts**. Google's terms do not allow free-tier apps for users in the EEA, Switzerland or the UK.

All AI calls go through `src/lib/ai.ts`. Change `AI_MODEL` to switch model, for example if Google reports high demand. See your free limits at [AI Studio](https://aistudio.google.com/rate-limit).

## Checks
- `npm run lint` and `npm run typecheck`: code checks
- `npm test`: unit tests (no key or internet needed)
- `npm run review -- path/to/contract.txt`: a full real AI review, printed step by step (default: the sample; about 10 free requests)
- `npm run test:ai -- sample clean vague hidden checker`: real AI tests, one or more
- `npm run ai:check`: one small real call to Gemini (uses 2 free requests)
- `npm run build`: production build

## Folders
- `src/`: the app
- `tests/`: unit tests and AI evaluation cases
- `context/`: the owner's reference files (development only)
- `brain/`: project memory (development only)
