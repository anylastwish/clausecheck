# ClauseCheck

ClauseCheck is an AI contract redlining assistant with human review. It compares a vendor contract with a 7-rule procurement playbook, suggests new wording for clear breaches, and sends unclear points to a person.

**The problem:** checking every vendor contract against company rules by hand is slow, and a risky sentence is easy to miss. ClauseCheck is meant to do the first pass, show its evidence, and leave each final decision to a person.

> This is a demo project. It is not legal advice and not an official Zycus product.

**Live demo:** https://clausecheck-drab.vercel.app

## Status

| Part | State |
|---|---|
| Landing page | Works. Tells the story with the sample contract, with a playbook you can try |
| Review page (`/review`) | Works with live AI for the sample contract, a `.docx` file or pasted text. Findings can be read as a list or beside the contract text. Designed for laptop and desktop |
| Decisions | Accept, edit, reject, keep, mark for legal, undo |
| Word download | Works. Accepted and edited wording goes in, everything else keeps the original wording |
| When the AI is busy | Unchecked clauses turn yellow and can be retried. The sample contract also has a saved result, labelled "Saved example, not a live result" |

## How it is designed

| Step | Done by |
|---|---|
| 1. Split the contract into clauses | Code |
| 2. **Reviewer** looks up the rules and reports problems | AI |
| 3. Check that every quote is really in the contract | Code |
| 4. **Redliner** writes the smallest change that meets the rule | AI |
| 5. Refuse new wording with a party name the clause does not use | Code |
| 6. **Checker** tests the new wording in a separate call | AI |
| 7. Decide the label | Code, never the AI |
| 8. Accept, edit or reject | A person |
| 9. Make the Word file, then read it back and compare | Code, in the browser |

Labels:
- **Breaks a rule** (red): the rule is clear, the quote is real, and the new wording passed the check.
- **Needs your decision** (yellow): anything unclear, not covered by a rule, or not fully checked.
- **No issue found** (green): the clause was fully checked and nothing was found.

## Limits
- The free AI service is sometimes overloaded. The app then says "Google is busy, trying again" and switches to a second free model. Clauses it could not check are marked yellow, never green.
- The AI can suggest clumsy wording, so a person must read every suggestion.
- Missing clauses are not flagged. Text boxes, footnotes and endnotes in a Word file are not checked, and the page says so.
- One `.docx` up to 4 MB, or 50,000 characters. Clauses need numbers or clear headings.
- One running review and 10 reviews per hour for each visitor, 2 reviews at once in total. This count lives in one server's memory, so on a host with several servers it is only basic protection.
- Decisions are kept in the open page only. Closing it loses them.

## Tech stack
Next.js (App Router), React, TypeScript, Tailwind CSS, Zod, fflate and xmldom (Word files), and the Google Gemini API.

## Run it on your computer
1. Install [Node.js](https://nodejs.org) 26.
2. Run `npm ci`.
3. Copy `.env.example` to `.env.local` and fill in the values. Without a key the pages open, but a live review gives a clear error.
4. Run `npm run dev` and open http://localhost:3000.

| Environment variable | Used for |
|---|---|
| `GEMINI_API_KEY` | Access to Gemini. Free from [Google AI Studio](https://aistudio.google.com/apikey). Never commit it |
| `AI_MODEL` | Which Gemini model to use |
| `AI_BACKUP_MODEL` | Optional. The free model that takes over when the first one is busy. Default: `gemini-3.1-flash-lite` |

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
- `src/data/`: the 7 rules and the saved sample result
- `src/app/api/review/`: the one server route. It streams real progress
- `src/lib/`: the AI connection, Word files and shared logic
- `public/sample/`: the sample contract
- `scripts/`, `tests/`: commands and tests
- `brain/`: project notes, decisions and bugs (development only)
- `context/`: private reference files, kept off GitHub

## Privacy
The app does not store or log contracts. The Word file is made in your browser. The engine uses the free tier of the Google Gemini API. Google may use free-tier content to improve its products, and people may read it, so **do not use confidential contracts**. Google's terms do not allow free-tier apps for users in the EEA, Switzerland or the UK.
