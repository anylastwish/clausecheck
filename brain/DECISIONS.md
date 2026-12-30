# Decisions

| Decision | Why |
|---|---|
| Code checks that the Reviewer called `lookup_rules`; retry once, then yellow | Claude Sonnet 5.6 rejects forced tool calls |
| Revised Word file is a clean new document | Keeping original fonts, logos and tables does not fit the 3-hour scope |
| Only clauses that exist are checked; missing clauses are not flagged, and the page will say so | Narrow and reliable scope |
| Rule 1 (3-month cap) goes yellow | Written rule is a maximum, assignment notes read 12 months as a minimum |
| Rule 7 goes yellow with draft wording marked as an assumption | Choosing a jurisdiction is a business decision |
| `context/brief/` is git-ignored | It holds Zycus's material and the answer key; the GitHub repo may be public |
| Removed the starter's `cacheComponents` and `partialPrefetching` settings | Extra caching behaviour we do not need |
| System fonts, no web font download | Fast, and no outside dependency |
| Files in `context/design/` and `context/images/` are git-ignored | They may be other people's work |
| Design reference is `context/images/landingPage.png`: take the cream background, large centred headline, black buttons, small section labels, pastel accents, black footer | User's reference wins; do not copy its photos, client logos, testimonials or name |
