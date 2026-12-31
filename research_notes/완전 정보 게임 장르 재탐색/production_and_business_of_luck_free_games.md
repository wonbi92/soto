# Production and business of luck-free (perfect-information, deterministic) mobile games

**Evidence quality, read first (as of 2026-12-31).** Tags on each finding:
- **[P]** = page opened and read here through a fetch tool that extracts text: Apple's App Review Guidelines and four GitHub repositories only.
- **[S]** = search-result summary only; the page was not opened. Wording is paraphrase. This covers most of the file.
- **[N]** = carried over from the team's earlier notes (`액막이 퍼즐 구조 재설계 리서치/`), themselves mostly search summaries.
- **Hosts tried and blocked:** arxiv.org, appmagic.rocks, gamigion.com, chess.com, dockets.justia.com, apps.apple.com, support.google.com. **Google's policy page could not be read directly.**
- Revenue, download and DAU figures are third-party estimates unless stated.

## 1. How are thousands of deterministic levels produced and verified?

### Takeaway
The workable method for a small team is mixed: generate many candidates, prove each solvable with a solver, score them, and let a person choose and order them. For small boards this costs seconds, not staff. The big studios' generation pipelines for sort/jam hits are not published.

### Cited Findings
**Sort puzzles**
- Ball sort and water sort have the same solvability, and deciding it is NP-complete. Even for trivially solvable water-sort boards, the *shortest* solution is NP-complete to find. Enough empty tubes always makes a board solvable; how many are needed for a given tube height is open [S] — [Ito et al., 2022](https://arxiv.org/abs/2202.09495v1)
- A public sort-level toolkit shows the full pipeline [P, author's own figures] — [sort-puzzle-level-lab](https://github.com/beratinal/sort-puzzle-level-lab):
  - Seeded shuffle; reject boards that are unsolvable, too short (< 2 × colours) or partly pre-sorted.
  - BFS proves solvable/unsolvable and gives the optimal move count; A* is faster (8 colours, height 4, 3 empties: 256,642 states cut to 1,684; 3.2 s cut to 42 ms).
  - About 200 candidates generated in about 8 s; 30 chosen so scores rise evenly; steps over twice the average are flagged as spikes.
  - Exact analysis is practical up to about 8 colours × 4 with 3 empties; larger boards need sampling.
- A commercial template states every one of its 120 levels was solved and the solution replayed before saving; the solver's move count becomes the level's par [S] — [SphereX](https://rkspherex.itch.io/sort-puzzle-template-for-godot-4/devlog/1891839/no-unsolvable-levels-how-every-sort-puzzle-level-is-proven-before-it-ships)

**Jam / unblock puzzles**
- An open bus-jam game builds levels **backwards** from an empty lot, so they are solvable by construction, then replays each through the real engine. Offline, a solver that does not know the answer plays ten variants per level, and the one closest to the target difficulty is stored as one character. The same solver powers hints. Any generator change requires recalibration [P] — [ingorgo](https://github.com/SusannaKay/ingorgo)
- Rush Hour (6×6): the author found random search with simulated annealing unsatisfying and enumerated *all* "interesting" puzzles instead, in about 3 hours [S] — [Fogleman](https://michaelfogleman.com/rush). Database about 1.5 million puzzles, per one summary [S] — [FlowingData](https://flowingdata.com/2018/07/13/rush-hour-puzzle-solver-and-generator). Code is MIT-licensed [P] — [GitHub](https://github.com/fogleman/rush). The hardest start needs 93 unit steps, or 51 counted as whole moves [S] — [Wikipedia](https://www.wikipedia.org/wiki/Rush_Hour_(puzzle))

**Logic-grid / deduction puzzles**
- "One solution" and "solvable without guessing" are separate checks: a unique-solution board can still force guessing. Recommended: a second solver that uses only human-style rules in tiers, and grade by the tier needed [S, practitioner blog] — [Queens-style generator](https://dev.to/shp518/exactly-one-solution-generating-queens-style-logic-puzzles-in-the-browser-eho)
- Another generator starts from a valid solution, adds true clues, uses a constraint solver to test uniqueness, and rejects puzzles that step-by-step deduction cannot finish [S] — [Griductive](https://dev.to/_a80b26c075279295b18e9/what-is-griductive-and-how-the-puzzles-are-made-24f5)
- Academic work already showed a Sudoku-variant generator with unique, graded, inference-only puzzles [S] — [University College Cork](https://research.ucc.ie/en/publications/generating-and-solving-logic-puzzles-through-constraint-satisfact-3/)

**Sokoban-like**
- Early template-based generation relied on exponential-time solvability checks and did not scale past a few boxes; a later paper generated levels of varied difficulty and tested them with users [S] — [AIIDE paper](https://ojs.aaai.org/index.php/AIIDE/article/download/12859/12706/16375)

**Open solitaire (FreeCell)**
- Of 8.6 billion deals tested in 2018, 102,075 were unsolvable (about 1 in 84,000); overall about 99.999% are solvable. In Microsoft's original 32,000, only #11982 is not [S] — [Wikipedia](https://en.wikipedia.org/wiki/FreeCell). #11982 becomes solvable with one extra free cell [S] — [Leiden thesis](https://theses.liacs.nl/pdf/2021-2022-KlaverM.pdf)
- An open solver solves 99.6% on the first try in about 0.25 s, lists 8 unsolvable games in the first million, and averages 25.5 moves (using auto-play counting) [P] — [macroxue/freecell](https://github.com/macroxue/freecell)

**Large studios**
- King says practically every Candy Crush level is now made with AI help, and bots play levels before release while designers decide what is intended [S, company claim; Candy Crush is *not* luck-free] — [mobilegamer.biz](https://mobilegamer.biz/how-king-balances-human-and-ai-powered-design-in-candy-crush-saga/), [Digital Trends](https://digitaltrends.com/gaming/candy-crush-saga-ai-interview-gdc-2024)
- Arrows – Puzzle Escape's store text claims "thousands of handcrafted levels" [S, marketing claim; not independently confirmed] — [App Store Tracker](https://www.appstoretracker.com/app/arrows-puzzle-escape-6748397500)

### Inferences
- Determinism is a production advantage: one solver gives solvability proof, par, hints, "you are now stuck" detection and difficulty features. In luck-based games bots must run many times to get an average.
- Genre cost ranking for a small team (cheapest first): FreeCell-type (content nearly free; filter or label the rare bad deals) → small-grid unblock and sort → deduction grids (needs a human-style solver) → sokoban-like (expensive search, hand design matters most).
- Choose rules that keep the state space small enough to solve exactly. This is worth checking *before* fun-testing a genre, because it decides whether levels can be mass-produced.
- "Stuck" detection plus free undo would directly address the user's complaint that failure had no visible cause: the solver can name the last move from which the board was still winnable.

### Gaps
- No published pipeline from Loom Games, Rollic, Lessmore, ABI or Funfinity. No GDC talk on sort/jam generation was found.
- No sourced comparison of handmade versus generated puzzles (Nikoli, LinkedIn Queens, Tatham) was found.

## 2. How is difficulty measured, and how are curves shaped?

### Takeaway
No single solver number predicts human difficulty well. Solution length is weak; "counterintuitive moves", dead ends and bot win rate are better inputs, and live player data must correct them. Public evidence for the ten-level rise-and-release curve is analyst observation, not experiment.

### Cited Findings
**Solver-based measures**
- Sokoban: very similar-looking puzzles differed more than 10-fold in human solving time [S] — [Jarušek & Pelánek, 2010](https://www.fi.muni.cz/~xpelanek/publications/stairs2010-final.pdf)
- Correlation with human Sokoban solve time (Spearman): solution length 0.47; "counterintuitive moves" (conflicts form) 0.69 [S; reported second-hand by a later paper the search did not clearly name, so check before quoting] — probably [Procedural Generation of Initial States of Sokoban](https://arxiv.org/pdf/1907.02548)
- Sort toolkit score = 40% optimal moves + 40% random-bot loss rate + 20% dead-end ratio. Ordering the same levels by board size instead gave 11 spikes versus 0. The author says the score is **not** validated on real players [P] — [sort-puzzle-level-lab](https://github.com/beratinal/sort-puzzle-level-lab)
- In that sweep, empty lanes mainly drove dead ends (6–43% with one empty, under 7% with two, zero with three), while colours mainly drove solution length [P] — [same](https://github.com/beratinal/sort-puzzle-level-lab)
- Bus-jam example: difficulty = number of positions a blind solver explores before winning [P] — [ingorgo](https://github.com/SusannaKay/ingorgo)
- Sudoku: difficulty can be modelled by which human strategies are needed and how often [S] — [arXiv 2025](https://arxiv.org/html/2507.21137v1)

**Bots and player data** (these studies cover games *with* randomness)
- The best ~5% of an RL agent's runs was the strongest predictor of human completion rate [S] — [arXiv 2306.14626](https://arxiv.org/pdf/2306.14626), [arXiv 2107.03305](https://arxiv.org/pdf/2107.03305)
- Angry Birds Dream Blast: learning agents plus tree search improved pass-rate prediction; the hardest levels were still predicted poorly [S] — [Roohi et al., 2021](https://arxiv.org/pdf/2107.12061v1.pdf)
- A deployed tree-search system predicted pass rate with 8.6% mean absolute error on 130 released levels [S] — [WU-UCT](https://arxiv.org/pdf/1810.11755)
- King credits its bot with 95% fewer manual level adjustments and 50% faster tweaking [S, company claim] — [mobilegamer.biz](https://mobilegamer.biz/how-king-balances-human-and-ai-powered-design-in-candy-crush-saga/)
- Loom Games' level-role posting lists win rate, attempts per level and per-level churn as the metrics [S] — [Loom Games job post](https://apply.workable.com/loomgames/j/2443DE680F/)
- SayGames: 50% fail rate means about 2 attempts on average and 80% about 5, though some players need 10–20; it tests spikes made softer, harder or moved [N] — [SayGames](https://blog.say.games/posts/how-to-work-with-difficulty-in-hybrid-puzzles-so-players-dont-leave--but-stay-and-pay)

**Curve shape**
- Pixel Flow! reportedly follows rise-release-rise across 10-level segments; copycats swing more widely [N, analyst] — [Gamigion](https://www.gamigion.com/why-did-the-latecomers-built-on-essentially-the-same-core-play-fail-to-produce-the-same-result/)
- The bus-jam project uses the same shape: climb, breather, boss on the tenth [P] — [ingorgo](https://github.com/SusannaKay/ingorgo)
- Royal Match (not luck-free), one analyst: normal levels about 1.2 attempts, hard 1.6, super-hard up to 2.5 [S] — [Gamigion](https://www.gamigion.com/royal-match-level-design-insights/)
- Randomised field experiment, about 300,000 players over 12 weeks: easing difficulty for players at risk of leaving cut immediate purchases but raised retention and long-run spending [N] — [Ascarza, Netzer & Runge, 2025](https://ideas.repec.org/a/eee/ijrema/v42y2025i4p9)

### Inferences
- Suggested starter metric set: (1) solvable, (2) optimal moves, (3) share of moves that lead to a dead end, (4) random-bot win rate, (5) number of moves that look backwards (undoing progress), then replace weights with real attempts-per-level data after a soft launch.
- For "not order-forcing", which this user asked for, track **the number of distinct winning lines** and the dead-end ratio. A level with one winning line and many dead ends is what feels like a forced order. No study found tests this directly.
- Deterministic levels have a known side effect: retries give no luck relief, so a stuck player stays stuck. Hints, undo or adaptive help are therefore part of the core product.

### Gaps
- No public study found linking number of solutions to perceived fairness or fun.
- No public pass-rate curve from a fully deterministic hit.

## 3. How much content ships, how much is added, and how big are the teams?

### Takeaway
The clearest official cadence is Color Block Jam's: updates every two weeks, each possibly with 50 new levels (about 100 a month). Royal Match is put at about 200 a month by a fan guide. No level-team headcount was found for any luck-free hit.

### Cited Findings
- Color Block Jam: updates every two weeks on Mondays, each "may include" 50 new levels [S, official help centre] — [Rollic](https://rollic.helpshift.com/hc/en/24-color-block-jam/faq/1179-i-don-t-have-an-update-when-are-updates-released/). A fan guide's 20–25 levels every 4–6 weeks conflicts; prefer the official text — [guide](https://block-blasts-online.github.io/blog/color-block-jam-strategy-guide.html)
- Color Block Jam levels have been reworked since launch, and the same board can appear under several level numbers [S] — [Gaming Route](https://gamingroute.com/color-block-jam-hard-levels/)
- Royal Match: about 100 new levels every two weeks [S, fan guide; total counts conflict widely] — [MMODude](https://www.mmodude.com/leveling-guides/royal-match-leveling-guide/)
- Candy Crush: more than 18,700 levels (article date not checked) [S] — [NBC New York](https://www.nbcnewyork.com/news/national-international/candy-crush-ai-puzzles/6259551/)
- Lessmore (Arrows – Puzzle Escape) had a fully remote team of 33 when its sale to Miniclip was reported [S; whole studio, not level team] — [mobilegamer.biz](https://mobilegamer.biz/miniclip-has-acquired-lessmore-maker-of-eatventure-and-we-are-warriors/)
- Big Duck Games (Flow Free) was founded by two people in 2012 and claims over 300 million downloads for its flagship [S] — [Big Duck Games](https://www.bigduckgames.com/about)
- Loom Games describes itself as a small team while hiring [S] — [job post](https://apply.workable.com/loomgames/j/2443DE680F/)

### Inferences
- Plan for a few hundred verified levels at soft launch and about 100 a month after. With a generator plus solver this is mainly a curation job, plausibly one designer and one tools engineer. This is my estimate, not a sourced figure.
- Formats that avoid the treadmill: one daily puzzle for everyone; endless verified deals (FreeCell-type); player-made levels checked by the solver.

### Gaps
- Level counts and cadence for Pixel Flow!, Colony Flow!, Food Hunt and Arrows; level-team sizes anywhere.

## 4. How do luck-free games earn money without luck, lives or paid retries?

### Takeaway
Two models have evidence of large revenue without selling failure: **advertising at very large scale** (Arrows, Sudoku.com) and **subscriptions tied to a habit or skill** (Chess.com). Premium one-time purchase has worked for a few standout titles at millions to low tens of millions of dollars in total. No reliable public figures were found for hints, undo, skip-level or cosmetics as separate revenue lines.

### Cited Findings
**Ads plus ad-removal**
- Arrows – Puzzle Escape: reported about $250K a day in ad revenue with over 4 million daily users [S, unverified] — [Gamigion](https://www.gamigion.com/arrows-puzzle-escape-by-lessmore-is-rocking/)
  - Downloads conflict: 137M lifetime [Gamigion](https://www.gamigion.com/arrow-puzzle-from-peaking-downloads-to-peaking-revenue/) versus 18M as of March 2026 in another analysis. IAP trackers also conflict (under $5K a month versus $480K a month) — [Appfigures](https://app.appfigures.com/reports/app-profile/338284843024?dates=last-month), [App Store Tracker](https://www.appstoretracker.com/app/arrows-puzzle-escape-6748397500)
- Arrow-puzzle category: downloads peaked June 2026; IAP kept rising to $2.7M in September, though most of these games rely on ads [S] — [Gamigion](https://www.gamigion.com/arrow-puzzle-from-peaking-downloads-to-peaking-revenue/)
- Arrows ad removal: one-off $9.99 or 1/3/6-month terms; it removes interstitials while rewarded videos (hints, revive, skip) stay optional [S; may describe a different "Arrows" app] — [statistics page](https://arrowjamgo.com/blog/arrow-puzzle-game-statistics). The hint video is offered only after the player stalls [S] — [Emhance](https://emhance.ai/blog/arrow-puzzle-genre-breakdown)
- Easybrain (Sudoku.com and others): revenue above $300M in the year to March 2023, mainly from in-app ads, with ad spend under $150M, about 45% of revenue [S; the two spend figures are as reported] — [AppGrowing](https://appgrowing.net/blog/en/miniclip_easybrain). Remove-ads is sold at $7.99–9.99 [S] — [App Store](https://apps.apple.com/us/app/sudoku-com-number-games/id1193508329?xs=1)
- Flow Free: tracker estimate over $100K a month, split 29% IAP and 71% ads [S, rough] — [AppGoblin](https://appgoblin.info/apps/526641427)
- Block Blast (**not** luck-free; shown for scale): about $127M in ad revenue January–May 2026, near-zero IAP, and no lives system [S; another source gives a different period] — [Udonis](https://www.blog.udonis.co/statistics/block-blast)
- One developer blog projects remove-ads at 10–15% of revenue. This is a planning assumption, not data [S] — [Raijinn](https://raijinnstudio.com/blog/minimalist-arrow-puzzle-game-design-guide)

**Subscription**
- Chess.com: about 1.5 million paying subscribers at an earlier peak, with premium about 80% of revenue [S] — [Fast Company, 2025](https://www.fastcompany.com/91273276/chess-com-friends-family-diamond-subscription). The CEO is later cited at more than $200M a year [S, private company] — [StartupHub, 2026](https://www.startuphub.ai/ai-news/startup-news/2026/how-chess-com-bootstrapped-to-200m-revenue-and-250m-users). 267M+ registered members at 30 June 2026 [S] — [Chess.com Q2 2026](https://www.chess.com/board-reports/2026-q2)
- New York Times does not report Games revenue or subscribers separately [S] — [ts2.tech](https://ts2.tech/en/new-york-times-stock-nyt-games-buzz-tests-a-275000-subscriber-quarterly-hurdle/)
- Sydney Morning Herald: subscribers with a sudoku/crossword habit are 73–75% less likely to cancel [S, publisher's own figure; correlation] — [INMA](https://www.inma.org/blogs/value-content/post.cfm/nine-uses-puzzles-to-drive-premium-subscription-bundles)
- Small-scale contrast: Puzzmo's iOS app is estimated under $10K a month (one platform; its web business is not covered) [S, scraped] — [AppGoblin](https://appgoblin.info/apps/6714482734)

**Premium or free-with-one-unlock**
- Mobile lifetime estimates: Monument Valley $18.6M on 11.1M downloads; Slay the Spire $12.5M (another source $13.7M; *not* luck-free); Mini Metro $5M (*not* luck-free) [S] — [mobilegamer.biz](https://mobilegamer.biz/the-indie-games-quietly-making-millions-on-mobile/)
- Monument Valley 2 made about $10.4M in its first year [S] — [Android Headlines](https://www.androidheadlines.com/2018/06/monument-valley-2-makes-10-4-million-in-a-year.html)
- Good Sudoku: free with a one-time full unlock, $3.99 at launch in 2020, $4.99 in 2026 [S] — [9to5Mac](https://9to5mac.com/2020/07/23/good-sudoku-ios-app-launches-to-save-sudoku/), [comparison](https://sudoku-play.org/best-sudoku-apps/). No revenue figure found.

### Inferences
| Model | Fits "no luck, no lives, no paid retry"? | Evidence of real money | Small-team reality |
|---|---|---|---|
| Ads (sparse) + remove-ads | Yes, if ads are not after every level | Strong, at huge scale | Needs cheap installs and volume |
| Rewarded ad for hint / undo / skip | Yes; fixed, stated help | Common practice, no isolated numbers | Easy first step |
| Subscription | Yes | Strong for chess; weak or unknown for indies | Needs a daily habit or skill growth |
| One-time unlock / premium | Yes, the purest fit | Moderate, hit-driven | Low upkeep, little paid advertising possible |
| Level packs | Yes | Flow Free only, rough | Sensible add-on |
| Cosmetics / collection | Yes, if bought directly | None found | Do not make it the base plan |

- Scale check: $250K a day over 4M daily users is about **$0.06 per user per day**. On that basis 100,000 daily users would earn about $6K a day *before* advertising costs. Dropping "an ad after every level" lowers it further. The source figure is unverified, so treat this as order-of-magnitude.
- Extra slots and tools sold for money need care: if a level is realistically winnable only with them, that is a paid retry under another name. Rule: every level is solver-proven winnable **without** help, and the game says so.
- Recommended starting stack: free; sparse ads at natural breaks; a one-time ad removal; rewarded-ad or small-allowance hints explained by the solver; undo free; one-time or subscription access to an archive and extra modes once daily play is proven.

### Gaps
- Revenue share of hints, undo, skip, extra slot, cosmetics and level packs; free-to-paid conversion for any luck-free puzzle; solitaire-app subscription revenue; Knotwords and Cracking the Cryptic sales.

## 5. What share of puzzle revenue comes from failure, and what happened when games softened it?

### Takeaway
In two leading hybrid-casual puzzles a single fail offer brings in roughly 20–33% of in-app purchase revenue, before counting coins spent on continues. No documented case was found of a game removing lives or paid continues and publishing the result.

### Cited Findings
- **Pixel Flow!** (described as fully deterministic): the $5.99 fail offer is about 33% of IAP revenue and 34% of first purchases [S] — [AppMagic](https://appmagic.rocks/blog/fail-offers). Later figure: 25.7% of App Store IAP revenue in Q3 2026 [S; different period and scope] — [GameDev Reports](https://gameindustrylibrary.com/documents/gamedev-reports-top-10-hybrid-casual-puzzles-in-q3-2026). One Gamigion page gives the price as $6.99.
- **Color Block Jam**: the $4.99 fail offer is more than 20% of IAP revenue and its top-earning purchase, with about 27% of first purchases. The $1.99 coin pack takes about 40% of first purchases [S] — [AppMagic](https://appmagic.rocks/blog/fail-offers). Gamigion headlines $10M from it in one year [S] — [Gamigion](https://www.gamigion.com/fail-offer-in-color-block-jam-generated-10m-last-year-alone/)
  - Note: one search summary wrongly attached the 33% / $5.99 figure to Color Block Jam. A second, targeted search attributed it to Pixel Flow!.
- AppMagic says limited lives plus rising difficulty push players toward a fail offer [N] — [AppMagic](https://appmagic.rocks/blog/fail-offers)
- Deconstructor of Fun argues the continue sells because players believe *they* erred, not the game [N, opinion] — [Deconstructor of Fun, Feb 2026](https://www.deconstructoroffun.com/blog/2026/2/13/pixel-flow-the-publishers-dream)
- Nearest evidence on softening: the difficulty-easing experiment in section 2 (short-term purchases down, retention and long-run spending up) — [Ascarza et al.](https://ideas.repec.org/a/eee/ijrema/v42y2025i4p9)
- Removing a five-puzzle daily limit in one word app barely changed retention (D1 31.0→31.4%, D7 12.4→12.8%) [S; vendor "worked example", possibly illustrative rather than real] — [Meetkiko](https://meetkiko.com/case-studies/examples/word-puzzle-app-hybrid-payer-conversion/)

### Inferences
- The team's worry is right in size. A quarter to a third of IAP is a *floor* for failure-linked income, because coins and lives bought to continue are extra.
- It is an uncomfortable fact that determinism and paid continues work *well* together commercially: self-blame sells. Refusing this is a values choice with a cost, so the replacement has to be a different model (ads at scale, subscription, unlock), not a gentler shop.
- A middle option consistent with the constraints: free unlimited retry and undo, with an optional, cheap, clearly described extra tool that is never needed to win.

### Gaps
- Total failure-linked share including lives and coin sinks; any before/after data on removing lives or continues.

## 6. Has "fair, no luck, no hidden information" been used as positioning, and did it work?

### Takeaway
Yes, it is used, mostly in small logic games ("no guessing"). No data was found showing that it improved acquisition or retention, so treat it as a trust message and not a growth engine.

### Cited Findings
- Pawdoku: every puzzle has exactly one answer reachable by pure deduction [S] — [FoxData](https://foxdata.com/en/app-marketing-analytics/6782894084/as/US/pawdoku-logic-puzzle/)
- Mine Clearance: No Guess: every grid solvable by deduction alone [S] — [App Store](https://apps.apple.com/app/id6745795702)
- "Solver-verified" is also a selling point for sort-game templates [S] — [Sort Jam template](https://memo32milano-ops.itch.io/godot-4-mobile-sort-puzzle-template/devlog/1876843/sort-jam-solver-verified-sorting-levels-free-demo-commercial-license)
- Deconstructor of Fun credits Pixel Flow!'s determinism with denser decisions, but calls early retention not spectacular and says deterministic games do not always scale as wide as random ones [N, opinion] — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/2026/2/13/pixel-flow-the-publishers-dream)
- The opposite is a reputational risk: Block Blast drew press in 2026 over claims it tunes difficulty to ad value; frequency and reach are unproven [S] — [TechRadar](https://www.techradar.com/pro/the-dark-side-of-free-mobile-games-how-developers-reverse-engineer-your-patience-to-milk-ad-revenue)

### Inferences
- The claim is strongest when shown, not said: "this board can be won in 14 moves; here is where it became unwinnable".
- The biggest luck-free successes found (Pixel Flow!, Arrows) appear to be sold on look and feel. No evidence was found of them leading with fairness.

### Gaps
- No A/B test, ad-creative data or retention comparison for fairness messaging.

## 7. Platform and legal constraints for a Korea-based worldwide release

### Takeaway
Selling only known, fixed things keeps the game outside the odds-disclosure rules found for Apple, Google and Korea. "Deterministic levels" alone is not enough: a random reward chest reachable with purchasable currency would bring the rules back.

### Cited Findings
**Apple** — [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) [P, read 2026-12-31]
- 3.1.1: apps offering "loot boxes" or other "randomized virtual items for purchase must disclose the odds" before purchase.
- 3.1.1: levels, premium content and full-version unlocks must use in-app purchase; bought currency may not expire; restorable purchases need a restore mechanism.
- 3.1.2(a): subscriptions must give ongoing value, last at least seven days and work across the user's devices.
- 4.1(a): "Don't simply copy the latest popular app"; 4.1(c): no using another developer's icon, brand or product name.
- 4.3(b): no apps "indistinguishable from what's already widely available".

**Google Play** [S; official page blocked]
- Randomised virtual items must show odds before purchase, "in close and timely proximity" to it — [progamex](https://progamex.com/monetization-review-competitive-games/), [Game Developer, 2019](https://www.gamedeveloper.com/business/games-on-the-google-play-store-now-required-to-disclose-loot-box-odds)

**Korea** [S / N]
- Odds display for 확률형 아이템 has been mandatory since 22 March 2024 [N] — [아주경제](https://www.ajunews.com/view/20240102104711033)
- Only items obtained *entirely* free are outside the rule; items bought with currency that can be purchased directly or indirectly are covered [N] — [정책브리핑](https://www.korea.kr/news/policyNewsView.do?newsId=148926013)
- Current structure: corrective order first; criminal penalty (up to 2 years or KRW 20M) only for ignoring it [S] — [디지털데일리, Dec 2025](https://www.ddaily.co.kr/page/view/2025122316035269851)
- Up to 3× damages since 1 August 2025 [N] — [CEO스코어데일리](https://www.ceoscoredaily.com/page/view/2025080415181654698)
- A bill for immediate fines of up to 3% of sales or KRW 1 billion was proposed in December 2025; the ministry and industry body urged caution [S] — [인벤](https://m.inven.co.kr/webzine/wznews.php?site=1&p=19&l=161588&idx=313833). **Passage not confirmed.**
- A *further* amendment passed on 1 October 2026, effective six months after promulgation, adding user-protection and data-submission duties [N] — [법률신문](https://www.lawtimes.co.kr/news/articleView.html?idxno=227672). Whether it includes the 3% fine was not confirmed.

**Europe** [N]
- PEGI from June 2026: paid random items default to 16; time-limited offers 12; punishing absence 12; daily rewards 7 — [Game Developer](https://www.gamedeveloper.com/business/pegi-revises-its-age-ratings-system-with-considerations-for-loot-boxes-daily-quests)
- The EU Digital Fairness Act is a proposal (November 2026), not law — [Pinsent Masons](https://www.pinsentmasons.com/out-law/analysis/digital-fairness-act-proposal-puts-video-game-monetisation-models-in-focus)

### Inferences
- Avoided by selling no randomness: Apple/Google odds disclosure, Korean odds display and its penalties, PEGI's paid-random rating, Japanese complete-gacha concerns.
- **Not** avoided: ad rules, privacy and children's rules, subscription disclosure, refunds, age rating, Apple's copycat and spam rules, and general consumer law on false claims. "100% winnable" must be literally true.
- Practical rule: no random chest, wheel or mystery reward that money or purchasable currency can reach.

### Gaps
- Whether watching an ad counts as payment for Korean random-item rules: still unconfirmed. Moot if rewards are fixed.
- Current Google wording and Korean statute text were not read directly. Not legal advice.

## 8. Clone and similarity risk

### Takeaway
Three linked US federal copyright suits were filed in 2026 among flow-puzzle publishers. No ruling on the merits was found in any of them. Older US cases protect a game's *expression*, not its rules, so a newcomer may use a mechanic but should not reuse the look, level layouts, interface or theme.

### Cited Findings
| Case (N.D. California) | Filed | Claim | Latest status found |
|---|---|---|---|
| Loom Games v. Amobear and Funfinity Limited, No. 26-cv-01033 | 2 Feb 2026 | Color Blaze Shooter and Color Cube Breaker copied Pixel Flow!'s look, levels and UI | Service waived; Funfinity's answer was due 9 June 2026. Nothing later seen [S] — [Justia](https://dockets.justia.com/docket/california/candce/4:2026cv01033/463606), [PacerMonitor](https://www.pacermonitor.com/public/case/62909046/Loom_Games_Oyun_Yazilim_ve_Pazarlama_Anonim_Sirketi_v_Amobear_Pte_Ltd_et_al) |
| Funfinity PTE. LTD v. Top Software PTE. LTD and ABI Global, No. 3:26-cv-07542 | 21 July 2026 | Colony Flow copied protected elements of Food Hunt | Scheduling order 12 Aug; first case conference set for 27 Oct 2026. Its outcome was not found [S] — [IP Feed](https://ip-feed.com/case/28519), [Gamigion](https://www.gamigion.com/copycat-war-chinese-funfinity-sued-vietnamese-abi-games/) |
| Amobear v. Loom Games, No. 3:26-cv-15419 | 4 Dec 2026 | Denies infringement; adds a false-advertising claim citing a UK ruling on a Pixel Flow! ad | Newly filed [S] — [Justia](https://dockets.justia.com/docket/california/candce/3:2026cv15419/485852), [Gamigion](https://www.gamigion.com/copycat-wars-amobear-sues-loom-games-over-pixel-flow-ads/) |

- Colony Flow's Android version was taken down and later returned worldwide [S; return rests on one Gamigion summary, and a later search could not confirm it] — [Gamigion](https://www.gamigion.com/whats-up-colony-flow/), [YouTube headline](https://www.youtube.com/watch?v=2z0JpRTT18I)
- Both games are also said to resemble the earlier *Ants Flow* by Estoty [S] — [Gamigion](https://www.gamigion.com/copycat-wars-2-games-2-lawsuits/)
- The accused game still led: Colony Flow overtook Food Hunt in quarterly revenue despite launching a month later [S] — [Gamigion](https://www.gamigion.com/copycat-wars-2-games-2-lawsuits/)
- **Tetris v. Xio (D.N.J. 2012):** rules are not protected, but playing-field dimensions, piece design and movement were protected expression; judgment for Tetris [S] — [Loeb](https://www.loeb.com/en/insights/publications/2012/06/tetris-holding-llc-v-xio-interactive-inc)
- **Spry Fox v. Lolapps (Triple Town / Yeti Town):** changing the setting did not cure similarity in object hierarchy and overall expression [S; an early-stage ruling, so not a final finding of infringement] — [Wikipedia](https://en.wikipedia.org/wiki/Spry_Fox,_LLC_v._Lolapps,_Inc.)

### Inferences
- Funfinity was a defendant in February and a plaintiff in July. In this sub-genre copying is normal and suing is now a business tool.
- For a small team the store takedown is a more immediate danger than a verdict: it can stop revenue long before any judgment.
- Avoid: ants or creatures carrying off a pixel picture, numbered shooters on a conveyor, near-identical slot layout, copied levels. Old public puzzle families (sliding blocks, deduction grids, FreeCell-type solitaire) are safer on *rules*, but modern apps' presentation is still protected.
- Keep dated design files, level-generator logs and seeds as proof of independent creation. A solver pipeline produces this automatically.
- Korean copyright law was not researched here; take counsel before launch.

### Gaps
- Dockets were not opened. Outcome of the October conference, any answer or settlement, and the reason for the Android takedown are unknown.
- Funfinity's nationality is reported inconsistently (Chinese / Vietnamese); the plaintiff entity name suggests Singapore.
