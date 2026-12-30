# ClauseCheck

ClauseCheck is an AI contract redlining assistant with human review. It compares a vendor contract with a 7-rule procurement playbook, suggests new wording for clear breaches, and sends unclear points to a person.

**The problem:** checking every vendor contract against company rules by hand is slow, and a risky sentence is easy to miss. ClauseCheck is meant to do the first pass, show its evidence, and leave each final decision to a person.

> This is a demo project. It is not legal advice and not an official Zycus product.

## Status

| Part | State |
|---|---|
| Landing page | Works |
| Review page (`/review`) | Works for one sample contract, with **hand-written example data**. It does not show live AI results |
| AI review engine | Finished. Works from the command line, but is **not connected to the review page yet** |
| Reviewing your own contract on the website | Being built. Uploads and pasted text say "Live review is not connected yet" |
| Word download | Not built yet |

## How it is designed

| Step | Done by | Built? |
|---|---|---|
| 1. Split the contract into clauses | Code | Yes, command line |
| 2. **Reviewer** looks up the rules and reports problems | AI | Yes, command line |
| 3. Check that every quote is really in the contract | Code | Yes, command line |
| 4. **Redliner** writes the smallest change that meets the rule | AI | Yes, command line |
| 5. **Checker** tests the new wording in a separate call | AI | Yes, command line |
| 6. Decide the label | Code, never the AI | Yes, command line |
| 7. Accept, edit or reject | A person | Screens built with example data; connection to the engine is planned |

Labels:
- **Breaks a rule** (red): the rule is clear, the quote is real, and the new wording passed the check.
- **Needs your decision** (yellow): anything unclear, not covered by a rule, or not fully checked.
- **No issue found** (green): the clause was fully checked and nothing was found.

Known limits: the AI service is sometimes overloaded, and clauses it could not check are then marked yellow. The AI can suggest clumsy wording, so a person must read every suggestion. Missing clauses are not flagged.

## Tech stack
Next.js (App Router), React, TypeScript, Tailwind CSS, Zod, and the Google Gemini API.

## Run it on your computer
1. Install [Node.js](https://nodejs.org) 26.
2. Run `npm ci`.
3. Run `npm run dev` and open http://localhost:3000.

The website needs no API key today. The command-line engine does: copy `.env.example` to `.env.local` and fill in the values.

| Environment variable | Used for |
|---|---|
| `GEMINI_API_KEY` | Access to Gemini. Free from [Google AI Studio](https://aistudio.google.com/apikey). Never commit it |
| `AI_MODEL` | Which Gemini model to use |

## Commands
- `npm test`: unit tests, no key or internet needed
- `npm run lint` and `npm run typecheck`: code checks
- `npm run build`: production build
- `npm run review -- path/to/contract.txt`: a full AI review, printed step by step. Without a path it uses the sample. About 10 free requests
- `npm run test:ai -- sample clean vague hidden checker`: tests with the real AI, one or more
- `npm run ai:check`: one small real AI call

## Folders
- `src/app/`, `src/components/`: pages and screens
- `src/agents/`: the three AI agents
- `src/pipeline/`: splitting, quote check, decision step, and the runner
- `src/tools/`: the rule lookup tool
- `src/data/`: the 7 rules and the example data
- `src/lib/`: the AI connection and shared logic
- `public/sample/`: the sample contract
- `scripts/`, `tests/`: commands and tests
- `brain/`: project notes, decisions and bugs (development only)
- `context/`: private reference files, kept off GitHub

## Privacy
The engine uses the free tier of the Google Gemini API. Google may use free-tier content to improve its products, and people may read it, so **do not use confidential contracts**. Google's terms do not allow free-tier apps for users in the EEA, Switzerland or the UK.
