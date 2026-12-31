# Decisions

| Decision | Why |
|---|---|
| Code checks that the Reviewer called `lookup_rules`; retry once, then yellow | Gemini can be forced to call a tool, but a code check is still the proof. Forcing it is built into `askAi` (`mustUseTool`) |
| An uploaded Word file is edited in place, so its look stays. Pasted text becomes a clean new Word file | Only the changed words are touched. Replaces the earlier plan of always making a new document |
| Only clauses that exist are checked; missing clauses are not flagged, and the page will say so | Narrow and reliable scope |
| Rule 1 (3-month cap) goes yellow | Written rule is a maximum, assignment notes read 12 months as a minimum |
| Rule 7 goes yellow with draft wording marked as an assumption | Choosing a jurisdiction is a business decision |
| `context/brief/` is git-ignored | It holds Zycus's material and the answer key; the GitHub repo is public |
| Removed the starter's `cacheComponents` and `partialPrefetching` settings | Extra caching behaviour we do not need |
| System fonts, no web font download | Fast, and no outside dependency |
| Files in `context/design/` and `context/images/` are git-ignored | They may be other people's work |
| Design reference is `context/images/landingPage.png`: take the cream background, large centred headline, black buttons, small section labels, pastel accents, black footer | User's reference wins; do not copy its photos, client logos, testimonials or name |
| Landing page built before the engine | User's request; it needs no API key |
| Landing page says missing clauses are not flagged, and green "is not a legal approval" | Avoid claiming more than the product does |
| Landing page promises to keep in Phases 2-3: exact quote, reason for every flag, suggested wording for red, accept or reject each suggestion | The page must stay true |
| Example highlights use peach and aqua | Red, yellow and green are only for review labels |
| Review page follows `context/images/reviewPage.png`: grey page, white cards, blue pill buttons, stepper | User's reference |
| Stepper uses blue, not the reference's green and amber | Green and amber already mean "No issue found" and "Needs your decision" |
| Labels belong to findings; a clause takes its most serious one | A clause can hold several findings, and a risky one must never look green |
| "Mark for legal" counts as decided, but the stepper and download window keep reminding | The user has acted, but the item is still open |
| Rejecting a red item says the original "still breaks the rule" | Rejecting a suggestion does not remove the risk |
| Own wording cannot be saved while it has [brackets] | Stops an unfinished draft clause getting into a contract |
| "Start over" clears this review; "New review" and other links out ask first | Decisions are not stored, so leaving loses them |
| Change summary is a separate .txt file | Open points and notes must never end up inside the contract |
| Limits: one .docx up to 4 MB, or 50,000 characters | Likely host limit is about 4.5 MB; confirm in Phases 2 and 6 |
| **AI provider changed from Anthropic to Google Gemini, free tier** (2026-12-30) | User's decision: no cost. Price: daily limits, and Google may use the text, so no confidential contracts |
| Model `gemini-3.5-flash-lite` (first choice was `gemini-3.8-flash`) | All three are stable, free, and support tools and structured output (Google docs, 2026-12-30). In real calls that day: 3.8 Flash was overloaded (503 or silence), 3.6 Flash took 84 s with one retry, 3.5 Flash-Lite took 10 s. A live demo needs the reliable one. It is a lighter model, so judge its accuracy in the Phase 2 tests; `AI_MODEL` switches it |
| Google's Interactions API, with `store: false` | Google recommends it for new projects. By default it keeps conversations for 1 day on the free tier |
| Requests at least 6 seconds apart per model; up to 4 retries (1, 3, 8, 15 s), the two models take turns; 35 s for one answer; silence is tried twice | Google does not publish free limits per model. The slowest of 16 real answers took 9.4 s. See the real limits at aistudio.google.com/rate-limit |
| Backup model `gemini-3.1-flash-lite`, written in the code (`AI_BACKUP_MODEL` can change it) | Free, stable, supports tools and structured output (Google docs, 2026-12-31). No new Vercel setting needed. Tested with one full real review |
| The backup starts its own conversation and must look the rules up itself | The first model's signatures are not valid for it, and only its own lookup counts as proof |
| Our own timers end a request, not only the SDK's stop signal | Bug 12: Node can lose that signal |
| The SDK's own 4 hidden retries are switched off | They would ignore our spacing and use up the free quota |
| Free tier is not for users in the EEA, Switzerland or the UK | Google's API terms. Matters for the public link in Phase 6 |
| Answer schemas use Zod (one new library) | One definition tells the AI the format and checks the answer |
| Clauses are reviewed in groups of 4 | Fewer calls than one per clause; each group still looks up its own rules |
| Code double-checks "nothing found": rule words the AI ignored, rules not looked up, and harmful vendor gains without a finding all give yellow | The worst failure is a risky clause shown as green |
| Red needs the Checker to agree that the original clearly breaks the rule | The Reviewer alone called vague wording a clear breach (bug 10) |
| Two findings on one rule in one clause are merged | Accepting both fixes would add the same wording twice (bug 8) |
| Liability is always yellow, also at 12 months | The rule is ambiguous: it sets only a maximum and does not say whose liability |
| A clause that could not be checked is yellow, and the user can press "Retry unchecked clauses" | Saves quota: only those clauses run again. Clauses the user already decided on are left alone |
| Time limit 240 s per review | Vercel's free plan stops at 300 s (docs checked 2026-12-30) |
| The Word file is made in the browser and compared with the expected text before download | The contract is not sent again, and a wrong file is never given out |
| Two changes to the same words are refused, not guessed | The user must choose |
| The download window also lists rejected and kept items | The user asked for all items that keep the original wording to be listed separately |
| Limits: 1 running review and 10 per hour per visitor, 2 at once in total, kept in memory | Basic protection of the free quota without a database |
| The GitHub repo stays public | User's decision, 2026-12-31 |
| New wording may use the contract's own defined terms, but no other party name that the clause does not use | A strict ban would refuse the right fix: clause 5 never says "Customer", yet the fix must |
| Wrong name: the Redliner is asked once more, within the same 2 attempts as other refusals; then yellow without a fix. Governing law drafts too | User's rule. Keeps the number of free requests the same |
| `connect-engine` was merged into `main` by moving `main` forward, without a merge commit | `main` had no work of its own, so history stays simple and nothing is rewritten |
| **Redesign: the Meridian images in `context/images/meridian/` replace the older HireLaw and Direx references** (2026-12-31) | User's decision. Style only: no name, logo, text, people or numbers from them |
| All colours and shapes live in `globals.css`. Coral is for main buttons, progress and small highlights, never for a review label | User's rule. Labels must stay clear |
| Contract view: a quote is highlighted only when it is found exactly once in its clause. Otherwise it is listed at the top of the clause | Never highlight a guess. Logic in `lib/contractView.ts`, with tests |
| Findings on overlapping words share one highlight, in the colour of the most serious label; each keeps its own label button | Clause 5 has two findings on the same sentence |
| Contract and findings side by side from 1200 px; below that the full-height panel | Both columns stay readable |
| Overview cards 03 and 04 use the full width, unlike the reference | Clause rows with up to three labels do not fit in half a screen |
| "Could not be checked" is its own row in Risk by topic | Calling it "No rule covers this" would be wrong |
| A search started outside the list clears the label filter | An old filter could hide every result |
| The message after a decision is in the finding's card, not in a floating box | It is where the user just clicked, and it cannot cover anything |
| Laptop and desktop only: 1366x768 and 1920x1080 | User's decision, 2026-12-31. The phone code stays as it is, but is no longer tested |
| After a decision the AI's label stays, in grey, as "AI: Breaks a rule" | The user must see that the AI's view did not change, and that the point is no longer open. It never turns green |
| "Ready" needs nothing undecided and nothing waiting for legal | User's rule. Download always works |
| One orange button at a time: the next decision first, the download once everything is decided | It shows what to do next |
| Governing law shows "Not checked, see clause N" when that clause could not be checked | "No place named" would claim something nobody checked |
| The landing preview is made of the real parts, but switched off (`inert`) | It never goes out of date, and it is a picture, not controls |
| Slider at 30 days or more shows no suggested wording | Nothing is wrong, so there is nothing to fix |
| Hero: only the large name (the h1) and the desktop picture in front of it. The two buttons are in the nav bar | User's decision. At least two thirds of the letters stay visible |
| Contract view on a wide screen fills the window; contract and fix panel scroll on their own | Both stay in view at 1366x768, with the decision buttons always visible |
| Beside the contract the suggested wording comes before the original | The original is already highlighted on the left |
| Labels stand under the clause heading, not in the sentences. The highlight itself is the button | User's rule. After decisions in clause 2 or 5 the row can need two lines at 1366 px |
| "AI: Escalate" in grey once the whole clause is decided | User's rule |
| Shared colours: Obsidian #101010, Graphite #2C2C2C, Mist #F1F1F3, Paper #FFFFFF, Coral #FB9773; darker coral #B4431C for text on light | User's decision. All checked for WCAG AA in the browser |
| The landing picture no longer says "Saved example"; it says "Every clause checked" (true for that saved run). The review page keeps its "Saved example, not a live result" notice | User's decision, only for the picture |
| Folder tabs are always at the right. Between two dark sections the tab is drawn as a thin line | Same shape everywhere; without a line it would be invisible |
| Landing headings use Inter, also inside the cards. Serif stays for the large name, the logo, numbers and the review page | User's rule. Helvetica Neue needs a paid licence |
