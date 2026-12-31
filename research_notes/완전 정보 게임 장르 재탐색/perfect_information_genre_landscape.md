# Perfect-information, deterministic mobile genres: landscape as of late December 2026

**Evidence warning (applies to every section).** No page was read in full. Direct fetches failed (gamedevreports.substack.com, emhance.ai, www.pocketgamer.biz are outside this session's allowed network), so further fetches were not tried. Every citation rests on **search-result summaries**. Do not quote wording as verified. Revenue and download figures are third-party estimates (AppMagic, Sensor Tower, etc.); most IAP figures **exclude ad revenue**, which matters for ad-led logic and arrow games.

Labels: **[store]** listing or store review; **[fan]** unofficial guide; **[prior]** already sourced in `research_notes/액막이 퍼즐 구조 재설계 리서치/top_puzzle_structures_2026.md`; **[BG]** researcher's general knowledge, **uncited and unverified**: check by playing before relying on it.

"Full" = everything visible and nothing random. "Partial" = the base rule qualifies, but named titles add hidden or random elements.

## 1. Which sub-genres are perfect-information and deterministic, and what are the exceptions?

### Takeaway
Four families meet the premise in their mainstream mobile form: **logic-grid (Queens/sudoku/nonogram), arrow-escape, open solitaire (FreeCell), and chess/puzzle-box games**. Sort, jam, bus, screw and flow games start out qualifying, but their commercial versions commonly add hidden layers, hidden queue items or a timer.

### Cited Findings

**Master map** (rows without a link in the text below rest on [BG])

| Sub-genre | Fits premise? | Named exceptions | Core verb | Level length | How you lose | Loss traceable to one choice? |
|---|---|---|---|---|---|---|
| Queens / Star Battle (Meowdoku) | Full | Reviewers dispute whether every level has one answer; mistakes judged instantly against the stored answer | Tap a cell to place a cat/queen | about 2 min (one reviewer) | 3 wrong placements | Yes, immediately, but the game says *that* you are wrong, not *why* |
| Sudoku, nonogram | Full [BG]. The picture is unknown, but the clues determine it | Poorly generated boards may need a guess [BG] | Fill or cross a cell | 3–20 min [BG] | Mistake limit or none [BG] | Yes, same limit as above |
| LinkedIn / NYT daily logic (Queens, Tango, Zip, Pips) | Full | Clock is for comparison, not failure [BG]. Wordle, Connections and Strands do **not** qualify (hidden answer) [BG] | Place a symbol, draw a path, drag a domino | 1–5 min [BG] | Usually cannot lose [BG] | n/a |
| Arrow-escape (Arrows) | Full | Difficulty partly from visual density; ad-led | Tap an arrow so it flies out | about 82 s average in L1–300 [prior] | 3 hearts, no timer | Yes: the blocked arrow is visible |
| Block-slide to gate (Color Block Jam, Block Out!) | Partial | **Timer**; later block generators | Drag a block to its colour gate | limits 1.5–5 min [prior, fan] | Time runs out | Weakly: the loss is usually slowness |
| Classic unblock (Unblock Me) | Full | Challenge mode grades move count [BG] | Slide blocks to free one piece | 0.5–3 min [BG] | Cannot lose; move target [BG] | n/a |
| Gecko / snake path (Gecko Out) | Partial | Timer in the Rollic version; clones advertise no timer | Drag a snake along a path to its hole | n/f | Time runs out | Weakly |
| Bus / parking queue (Bus Traffic Fever!, Car Jam) | Partial | Passenger queue drives play; hidden "?" cars or tunnels are common [BG], not confirmed by search | Tap a vehicle to send it to a slot | n/f | Slots jam | Partly: the bad choice may be several taps back |
| Liquid / ball / nut sort (Magic Sort!, Water Sort) | Partial | **"?" hidden layers**, covered bottles | Tap source, tap target | 1–5 min [BG] | Stuck; undo or extra tube | Yes without "?" levels, no with them |
| Goods / shelf sort | Mostly no | Items hidden behind the front row; timer [BG] | Drag goods to make three | 2–4 min [BG] | Time or full shelf | Weakly |
| Hexa / stack sort | Mostly no | New stacks are dealt during play | Place a stack | n/f | Board full | Weakly |
| Screw / nut (Screwdom) | Mostly no | 3D object hides 80%+ of the level [prior] | Tap a screw | n/f | Holding holes full | Weakly |
| Tile-tray / tidy-room | Mostly no | Items lie under other items [prior] | Tap uncovered items | n/f | Tray full (no timer) | Weakly |
| Flow / conveyor (Pixel Flow!, Colony Flow!) | Partial | Hidden pigs, hidden upcoming boxes [prior] | Tap a shooter, watch | about 94 s early, 200 s later [prior] | 5 slots jam | Partly |
| Block placement (Block Blast!) | No | Next pieces unknown; allegedly tuned dealer [prior] | Drag a piece | Endless | No piece fits | Weakly |
| FreeCell | Full after the deal | Deal itself is random; a tiny share is unsolvable | Move a card | 5–15 min | No legal moves | Yes in principle, but often many moves back |
| Klondike, mahjong solitaire | No | Face-down or covered items [BG] | Move or match | 3–10 min [BG] | Stuck | Weakly |
| Sokoban / path (Baba Is You) | Full [BG] | None [BG] | Push or step | 2–20+ min [BG] | Stuck; undo | Yes with undo |
| "GO" adaptations (Hitman GO, Lara Croft GO, Deus Ex GO) | Full [BG] | None; enemies move by visible rules [BG] | Move one node per turn | 1–5 min [BG] | Caught by enemy | Yes, strongest cause and effect |
| Telegraphed tactics (Into the Breach) | Near-full | Small chance for buildings to resist damage; enemy spawns and map offers are random between turns [BG] | Move and shoot to redirect shown attacks | 5–10 min per mission [BG] | Grid power reaches 0 | Yes per turn |
| Design-then-run (Railbound, Automatoys-like) | Full for Railbound [BG] | Automatoys is physics and timing, so not strictly deterministic in feel [BG] | Lay track, press run | 1–10 min [BG] | Trains collide or miss; edit and rerun | Yes: the failure is played out on screen |
| Chess and chess puzzles | Full rules | Opponent choice is unknown in live play | Move a piece | Seconds (puzzle) to 10+ min | Checkmate or wrong move | Yes, engines show the exact move [BG] |
| Merge without spawns (Zero Random Merge, Coldfuse) | Full | None claimed | Slide or merge a fixed set | n/f | Cannot reach target | Yes |

**Logic-grid**
- Meowdoku's rules draw on Star Battle and the Queens problem — [search summary citing Grokipedia](https://grokipedia.com/page/Meowdoku) (weak source); Gamigion says it closely resembles LinkedIn's Queens — [Gamigion](https://www.gamigion.com/meowdoku-the-rise-of-logic-puzzle-genre-in-mobile-platform/)
- One reviewer reports about 2 minutes per game with 30+ second ads; another says a wrong cat costs a life and three end the game [store] — [Google Play](https://play.google.com/store/apps/details?id=com.oakever.meowdoku&hl=en_US)
- App Store reviewers say several placements can look valid while only one is accepted, turning it into guessing [store] — [App Store reviews](https://apps.apple.com/us/app/meowdoku/id6761760135?see-all=reviews&platform=iphone); contradicted by a fan site saying every board has exactly one solution and never needs a guess [fan] — [Meowdoku Playbook](https://github.com/Meowdoku-Playbook)
- LinkedIn had eight live games in a December 2026 guide, resetting daily — [HintSheet](https://hintsheet.com/linkedin-games)

**Arrow-escape**
- Only move in the pointed direction; no timer; three hearts [prior] — [Gridpaw](https://gridpaw.com/arrows-puzzle/), [App Store](https://apps.apple.com/us/app/arrows-puzzle-escape/id6748397500)
- Reviewers say "extremely difficult" levels mostly just have more arrows on screen [store] — [Google Play](https://play.google.com/store/apps/details?id=com.ecffri.arrows&hl=en_US)
- Some clones remove failure: a blocked arrow only shakes — [Aroline](https://aroline-puzzle.web.app/) (which clone said this was not clear in the summary)

**Sort**
- In some water-sort levels lower layers sit behind a grey "?" and reveal at the top — [Hootcade](https://hootcade.com/game/water-sort), [Karno Games](https://karnogames.com/game/water-sort-puzzle) (exact page unclear)
- Magic Sort! has "?" layers and covered bottles [prior] — [Tipsandtricksfor](https://tipsandtricksfor.com/magic-sort-tips-and-tricks-guide/)

**Jam / bus / path**
- Bus Traffic Fever!: send each bus to the slot matching the front passenger group; a wrong park can jam the level [fan] — [GamingPicked](https://www.gamingpicked.com/guides/bus-traffic-fever/), [LevelSolve](https://levelsolve.com/bus-traffic-fever/)
- Rollic's Gecko Out uses a timer — [BlueStacks](https://www.bluestacks.com/apps/puzzle/gecko-out-on-pc.html); a similarly named listing says "no timers" — [Google Play](https://play.google.com/store/apps/details?id=com.funlab.escape.maze.slither.puzzle&hl=en_CA)
- Color Block Jam's timer starts on the first move, so the board can be studied [prior] — [Google Play](https://play.google.com/store/apps/details?id=com.GybeGames.ColorBlockJam&hl=en_US)

**FreeCell**
- About 99.999% of deals are solvable: 1,282 unsolvable in 100 million random games — [Online-Solitaire](https://online-solitaire.com/blog/freecell-and-its-unsolvable-games-game-11982-and-the-99-999/) (attribution among results approximate); academic work on patience winnability — [arXiv 1906.12314](https://arxiv.org/html/1906.12314v5)
- Human win rate about 40–50%, 5–15 minutes a game (commercial site, no method shown) — [Solitaire.com](https://www.solitaire.com/freecell)

**Premium puzzle boxes, tactics, machines**
- Railbound: place, remove and reroute track so carriages reach the engine; 240+ puzzles — [MWM](https://mwm.ai/apps/railbound/1636439801)
- Into the Breach: described as deterministic combat with perfect information — [strategygame.org](https://strategygame.org/best-turn-based-mobile-strategy-games/) (page attribution approximate); mobile version since July 2022, Netflix subscribers only — [Wikipedia](https://en.wikipedia.org/wiki/Into_the_Breach). 2026 Netflix availability not confirmed.
- Baba Is You is listed for iPhone, iPad and Android — [Thinky Games](https://thinkygames.com/lists/latest-sokoban-games-for-iphone/)

**Merge without random spawns**
- Zero Random Merge: no random spawns, guaranteed solution [store] — [Google Play](https://play.google.com/store/apps/details?id=com.app.zerorandommerge)
- Coldfuse: fixed starting pieces, nothing new appears, 60 levels proven solvable by exhaustive search (developer claim) — [Coldfuse](https://coldfuse.top/)

### Inferences
- The premise is common at the *start* of commercial puzzle games. Hidden layers, dealt pieces and timers are the usual way they add difficulty and fail pressure later. "Never adds hidden pieces, even at level 500" would therefore be a real distinction, not a given.
- Visible information is not enough for "I know why I failed". Three separate properties matter: (a) everything visible, (b) no randomness, (c) **short distance between mistake and consequence**. FreeCell and tubes satisfy a and b but fail c. GO-style, telegraphed tactics and design-then-run games satisfy all three.
- Queens-type games satisfy a and b, but their feedback is "wrong", with no reason. Showing the violated rule or contradiction is an open design improvement.

### Gaps
- Most level lengths, and most rows for older or premium genres, are [BG]. Playing 20 levels per candidate would fix this.
- Whether Bus Traffic Fever! hides vehicles or passengers was searched and not confirmed.

## 2. Which titles are commercially successful or sticky in 2024–2026?

### Takeaway
The strongest true-premise hits are **Meowdoku** (about eight weeks at #1 free on the US App Store) and **Arrows** (roughly 122–130M downloads in 2026). Both are ad-funded with weak IAP. The big IAP money sits in the partial-information families (sort, flow, bus). Chess is the long-term engagement leader.

### Cited Findings

| Title (publisher) | Evidence |
|---|---|
| **Meowdoku!** (Oakever) | #1 free game on the US App Store every day 6 Sep–31 Oct 2026; US October estimate 3.5–11M downloads and $1–5.5M including ads — [GameQuant](https://gamequant.io/insights/meowdoku-downloads-revenue). Worldwide November: 5.8M downloads, about $2.5K revenue — [SocialPeta](https://socialpeta.com/en/app-store/6761760135). Google Play IAP $11.3–54.3K/month, ads excluded — [AppGazers](https://appgazers.com/reports/apps/android-com.oakever.meowdoku) |
| **Arrows – Puzzle Escape** (Lessmore/Miniclip) | 129.9M installs in 2026, +626.2% — [Singular](https://www.singular.net/blog/top-mobile-games/); 122.3M for 1 Jan–23 Dec — [Masters in Gaming](http://mastersingaming.com/2026/12/24/the-most-downloaded-mobile-games-of-2026/). About $250K/day ads at 4M+ DAU (Jan 2026) [prior] — [Gamigion](https://www.gamigion.com/arrows-puzzle-escape-by-lessmore-is-rocking/) |
| **Arrows GO!** (Oakever) | about 20.3M Google Play downloads in June 2026 — [SocialPeta](https://socialpeta.com/en/blog/june-2026-mobile-game-revenue-downloads) |
| **CubeAway – 3D Puzzle** (GOODROID) | 40% of the arrow category's $2.7M IAP in September 2026 — [Gamigion](https://www.gamigion.com/arrow-puzzle-from-peaking-downloads-to-peaking-revenue/). A 3D object normally hides some faces [BG] |
| **LinkedIn Games** | 84% next-day and 80% one-week return, stated by a LinkedIn product manager — [Net Influencer](https://www.netinfluencer.com/linkedin-bets-on-games-to-build-professional-connections-daily-habits/) (page attribution approximate). Wend, June 2026: 86% next-day, 82% after seven days — [HintSheet](https://hintsheet.com/linkedin-games). More than 3.5M daily players, May 2026, third-party claim — [ConnectSafely](https://connectsafely.ai/articles/linkedin-games) |
| **Chess.com** | 10.2M average DAU in Q3 2026 (+22.2%), 7.4M installs in the quarter — [Chess.com Q3 2026 report](https://www.chess.com/board-reports/2026-q3) (company source). 2026 revenue estimates conflict: about $150M — [Feedough](https://www.feedough.com/chess-com-business-model/) vs slightly above $200M — [BigGo Finance](https://finance.biggo.com/news/a5b2b741283b6b6e) |
| **Duolingo Chess** | 11M daily learners in 2026, company claim — [mlq.ai](https://mlq.ai/news/duolingo-says-its-chess-course-hit-11-million-daily-learners-in-2026/). One tester says 24% of 885 puzzles did not make sense — [Learn Through Stories](https://learnthroughstories.substack.com/p/i-tested-885-duolingo-chess-puzzles) |
| **Nonogram.com** (Easybrain) | 50M+ Google Play downloads, lifetime — [AppstoreSpy](https://appstorespy.com/android-google-play/com.easybrain.nonogram-trends-revenue-statistics-downloads-ratings) (page attribution approximate) |
| **Bus Traffic Fever!** (GOODROID) — partial | $24.8M IAP and 55.8M downloads since March 2026 launch; about $7M in October — [GameDev Reports](https://gamedevreports.substack.com/p/appmagic-busparking-puzzles-in-2026), [Mobidictum](https://mobidictum.com/parking-jam-bus-traffic-fever-7m-october/) |
| **Color Block Jam** (Rollic) — partial | $87M IAP and 54M downloads lifetime, article date unclear, likely 2025 — [PocketGamer.biz](https://www.pocketgamer.biz/how-rollic-scored-a-100m-hybridcasual-hit-by-ideating-1000-games-a-month/) (page attribution approximate) |
| **Block Out!**, **Magic Sort!** — partial | $20.7M and $20.4M IAP in Q3 2026 [prior] — [Gamigion](https://www.gamigion.com/appmagics-q3-2026-report-reveals-the-rise-of-flow-puzzle-games/), [Friendly GameDev](https://friendlygamedev.com/blog/lessons-from-q3-2026-top-hybrid-casual-puzzles/) |
| **Pixel Flow!** (reference) — partial | $31.3M IAP in Q3 2026, −26.57% QoQ [prior] — [Mobidictum](https://mobidictum.com/hybridcasual-puzzle-report-q3-2026-pixel-flow/) |
| **Clues by Sam** (solo developer, web) | 50,000+ daily players by early 2026 — [Wikipedia](https://en.wikipedia.org/wiki/Clues_By_Sam). No ads; sells puzzle packs, enough for the developer to decline some consulting — [Hacker News post](https://news.ycombinator.com/item?id=46309841) |
| **Railbound** (Afterburn) | about 50K+ downloads on one undated aggregator — [ActivePlayer](https://activeplayer.io/railbound-mobile/); £4.99 — [iPhoneGlance](https://www.iphoneglance.com/2026/12/23/railbound-iphone-game-review/) |
| **GO series** (Square Enix Montréal) | Studio stopped making them; its head cited a hard premium mobile market (2018) — [Variety](https://variety.com/2018/gaming/news/square-enix-montreal-go-games-1202828178/). Deus Ex GO returned under DECA in April 2024 — [Enduins](https://www.enduins.com/mobile-games/deus-ex-go-and-hitman-sniper-return-to-mobile-under-deca-games) |

**Meowdoku scale, unverified claim:** a podcast puts it near $200K/day and 2M DAU, 100% ads — [Spotify episode](https://open.spotify.com/episode/5nQHMhI0zN1qbWc0kShWg6).

**Korea**
- Similarweb, Google Play free puzzle, 29 Oct (assumed 2026): Block Blast! #1; Sudoku – Classic Sudoku Puzzle #4 — [Similarweb](https://www.similarweb.com/top-apps/google/korea-republic-of/games/puzzle/top-free/)
- Meowdoku, a sudoku app and Colordoku appear on AppBrain's Korean free puzzle chart — [AppBrain](https://www.appbrain.com/stats/google-play-rankings/top_free/puzzle/kr); Queenzle within the top 15 on Appfigures — [Appfigures](https://app.appfigures.com/top-apps/google-play/south-korea/games/puzzle). Snapshot dates differ and are partly unknown.
- Top-grossing puzzles there are led by merge-story games and the Anipang series — [Similarweb](https://www.similarweb.com/top-apps/google/korea-republic-of/games/puzzle/top-grossing/)

### Inferences
- The revenue split is structural. Pure logic and arrow games earn through ads on huge volume; games with hidden pieces, slots or timers sell rescue at the moment of failure. A small team without a user-acquisition budget cannot easily copy the ad-volume model.
- Clues by Sam is the closest precedent for a small team: perfect deduction, daily cadence, word of mouth, paid packs. Its scale is modest.
- Meowdoku's success came from a cat theme on an old public ruleset. A theme can carry a proven rule; this matters for a talisman/동양풍 theme.
- "Tap and watch" plus full information is rare among the hits. Arrows has a small payoff, logic grids almost none, and design-then-run has the most but lacks a mass-market hit. This gap is an opportunity or a warning; the evidence does not tell which.

### Gaps
- No reliable retention figures for Meowdoku or Arrows, and no 2026 NYT Games per-title plays (only 2024 figures appeared).
- No current sales figures for the GO series, Into the Breach mobile, Baba Is You mobile, or Unblock Me/Flow Free.
- FreeCell app downloads and revenue were not found.

## 3. Which grew or shrank in 2025–2026, and which are crowded with clones?

### Takeaway
Logic-grid was the newest riser (autumn 2026) and sort the largest one by revenue. Arrow downloads peaked in June and fell. Arrow, block, bus and room-sort are all visibly flooded with clones.

### Cited Findings
- **Whole genre:** puzzle revenue +15% and downloads +3% in Jan–Nov 2026, while total mobile game IAP fell 4.9%; match-3 lost 7% over the same period — [PocketGamer.biz](https://www.pocketgamer.biz/the-mobile-games-market-in-2026-why-puzzle-is-growing-while-the-market-declines/). (Emhance, citing Sensor Tower, instead says downloads −3%, revenue +14%, period unclear — [Emhance](https://emhance.ai/blog/arrow-puzzle-genre-breakdown).)
- **Sort — up:** IAP +229% and downloads +56% YoY in H1 2026; sort, screw and block together about $600M — [GameDev Reports](https://gamedevreports.substack.com/p/appmagic-mobile-casual-games-in-h1). Sort's share of puzzle revenue went from 6.5% to 12.6% in a year — [GameMakers](https://www.gamemakers.com/p/q3-2026-mobile-games-report)
- **Arrow — downloads down, IAP up:** 82M monthly downloads in June 2026 to 53M in September; IAP reached $2.7M in September — [Gamigion](https://www.gamigion.com/arrow-puzzle-from-peaking-downloads-to-peaking-revenue/), same direction in [mobilegamer.biz](https://mobilegamer.biz/data-digest-top-ad-spender-stats-arrow-game-analysis-homescapes-hits-774m-installs-more/). Appfigures described the summer arrow trend as mostly faded by August — [Appfigures](https://appfigures.com/resources/insights/most-downloaded-highest-earning-games-august-2026)
- **Arrow — crowded:** nearly 520 new "arrow" puzzle games in June and 170+ in October — [Gamigion](https://www.gamigion.com/arrow-puzzle-from-peaking-downloads-to-peaking-revenue/). Near-identical titles, with reviews complaining of forced ads and copy-pasted levels — [Emhance](https://www.emhance.ai/blog/arrow-puzzle-genre-breakdown-report)
- **Logic-grid — up:** Gamigion frames Meowdoku as the rise of the logic puzzle genre on mobile — [Gamigion](https://www.gamigion.com/meowdoku-the-rise-of-logic-puzzle-genre-in-mobile-platform/). Many Queens apps exist, but the independents found showed 10 to 100K+ downloads — [Queens: Logic Puzzles](https://play.google.com/store/apps/details?id=com.brennerd.grid_puzzle.queens&hl=en_US), [Queenz](https://play.google.com/store/apps/details?id=com.queens.puzzlegame&hl=en)
- **Bus/parking — up, crowded:** 84 new puzzles with "bus" in the name in 2026 — [GameDev Reports](https://gamedevreports.substack.com/p/appmagic-busparking-puzzles-in-2026)
- **Screw — revenue up, downloads down (2025 data):** over $206M, roughly doubled, while downloads fell about 12%; Screwdom about 45% of IAP — [Naavik](https://naavik.co/digest/how-niche-subgenres-are-reshaping-the-mobile-puzzle-market/). New-title momentum in sort and screw is reported cooling in H1 2026 — [AppMagic](https://appmagic.rocks/research/casual-report-H12026/?hl=en)
- **Block — crowded:** more than 2,000 block puzzles launched in H1 2026 — [Cinevva](https://app.cinevva.com/guides/casual-games-trends-2026) (secondary)
- **Room-sort — newest wave, crowded within weeks:** Tidy Room! reached #1 in 11 days, about 16M downloads and $3M lifetime IAP, and 200+ "room sort"/"tidy room" titles appeared in Nov–Dec 2026 — [Gamigion](https://www.gamigion.com/tidy-room-hits-1m-in-weekly-revenue-becoming-1-among-200-room-sort-puzzles-%F0%9F%92%AA/), [Gamigion trend piece](https://www.gamigion.com/is-room-sort-the-next-big-puzzle-trend/)
- **Chess — up:** Chess.com DAU +22.2% YoY — [Chess.com](https://www.chess.com/board-reports/2026-q3)
- **Merge (random spawns, outside the premise) — up:** $1.3B, +74% YoY in H1 2026 — [GameDev Reports](https://gamedevreports.substack.com/p/appmagic-mobile-casual-games-in-h1)
- Oakever, behind Meowdoku and Arrows GO!, faces copyright suits from Hungry Studio (summary says "Hungry Games") and Avia Games — [mobilegamer.biz](https://mobilegamer.biz/vita-mahjong-amaze-go-and-meowdoku-maker-oakever-games-fights-cloning-accusations/)

### Inferences
- Trend windows are short: arrow new releases went from about 520 to 170 a month in four months, and room-sort drew 200+ titles in about two. A small team that starts a clone at the peak will probably ship after it.
- A Queens clone would now compete with Oakever's ad spend. The rule is public, but the independents found are tiny next to Meowdoku, so the rule alone does not bring players.
- Least crowded among full-premise families: GO-style, telegraphed tactics in short levels, design-then-run, and fixed-set merge. They are also the least commercially proven on free-to-play mobile.

### Gaps
- No subgenre-level figures for sudoku/nonogram, FreeCell, sokoban, tactics or machine puzzles; "least crowded" is judged from absence in the results, not from a count.
- No Q4 2026 arrow data and no screw-only 2026 YoY figure.

## 4. Do recent hits sell "no luck", "always solvable" or "no hidden information", and how do players respond?

### Takeaway
"No timer", "every level solvable" and "no guessing" are common listing claims in arrow and logic games, and players repeat the first two as praise. I found **no major hit whose headline is "no luck" or "no hidden information"**. Explicit "no random" titles exist but are tiny or unproven.

### Cited Findings
- Arrows: the listing promises no timers, and a reviewer praises that every level is solvable with no "evil timer" [store] — [Google Play](https://play.google.com/store/apps/details?id=com.ecffri.arrows&hl=en_US), [App Store](https://apps.apple.com/us/app/arrows-puzzle-escape/id6748397500)
- Tidy Room! is marketed as "no timer, no rush" — [Gamigion](https://www.gamigion.com/turkiyes-circle-games-tidy-room-breaks-the-speed-limit/) (page attribution approximate)
- Queens: Logic Puzzles states one solution per puzzle, no guessing; 100K+ downloads [store] — [Google Play](https://play.google.com/store/apps/details?id=com.brennerd.grid_puzzle.queens&hl=en_US)
- Clues by Sam **enforces** the claim: guessing is not allowed, deductions must rest on the clues — [Wikipedia](https://en.wikipedia.org/wiki/Clues_By_Sam)
- Explicit no-random claims: Zero Random Merge — [Google Play](https://play.google.com/store/apps/details?id=com.app.zerorandommerge); Coldfuse, "a merge puzzle with no luck in it" — [Coldfuse](https://coldfuse.top/). No traction data found.
- Player anger at hidden layers: water-sort reviewers call "question mark" levels pointless "dumb luck" with no skill, and say hidden layers turn the game into luck (mostly 2021–2025 reviews) [store, aggregated] — [JustUseApp](https://justuseapp.com/en/app/1514542157/water-sort-puzzle/reviews), [AppSupports](https://appsupports.co/1514542157/water-sort-puzzle/negative-reviews). One reviewer accepted the mechanic but wanted more hints.
- Broken promise is punished: Meowdoku reviewers who believe several answers fit complain of forced guessing [store] — [App Store reviews](https://apps.apple.com/us/app/meowdoku/id6761760135?see-all=reviews&platform=iphone)
- A Block Puzzle reviewer found the game more entertaining once luck was removed [store] — [Google Play](https://play.google.com/store/apps/details?id=com.dxm.nopuzzle&hl=en_US)
- Counter-view from analysts: hybridcasual level design with little unpredictability can feel rigid, and controlled uncertainty helps replay — [Deconstructor of Fun, Feb 2025](https://www.deconstructoroffun.com/blog/2025/2/3/hybridcasual-puzzles-expanding-the-puzzle-market)
- In Meowdoku the dominant complaint is ads, not fairness — [AppiReview](https://www.appireview.com/com.oakever.meowdoku) (page attribution approximate)

### Inferences
- Fairness works as a **reason to stay and a review-score protector**, not as a proven download driver. Lead with theme or payoff; state fairness second.
- The claim must be provable in play: solver-checked levels, unlimited undo, and on failure a replay marking the move after which the level became unwinnable. No title found advertises that last feature. For a deterministic game a solver can compute it, and it answers the user's "I don't know why I failed" complaint directly.
- The reviewers' objection to "?" layers matches the user's objection to hidden boxes in the flow family.

### Gaps
- No evidence of store featuring or ranking effects from fairness claims.
- Forum evidence is thin; no Reddit threads surfaced.

## 5. What this suggests for choosing a genre (inference only)

### Takeaway
No sub-genre is at once fully perfect-information, clearly traceable, spectacular to watch and proven as a mass-market free game. The choice is which one of those to give up or invent.

### Cited Findings
- No new citations; this section scores the evidence above.

### Inferences

| Family | Full information | Loss traceable | Something to watch | Proven demand | Room for a small team |
|---|---|---|---|---|---|
| Logic-grid | High | Medium | Low | High (ads) | Medium: rule is public, distribution is hard |
| Arrow-escape | High | High | Medium | High but fading | Low: flooded |
| Sort without "?" | High | Medium | Low–medium | High with hidden layers; unproven without | Low–medium |
| Flow with a fully shown queue | High if built so | Medium | High | High for the partial-information version | Low–medium: crowded |
| Design-then-run | High | High | High | Low on mobile | High |
| GO-style / short telegraphed tactics | High | High | Medium | Low now, premium past | High |
| Fixed-set merge | High | Medium | Medium | Unproven | High |
| FreeCell-style | High | Low | Low | Steady, no figures found | Medium |

- Best candidates to prototype against each other: **(1) short design-then-run**, where the player sets everything, presses go and watches the result play out, with the first point of failure shown; **(2) short telegraphed tactics/GO-style**, with every enemy's next move drawn on the board; **(3) a logic-grid with a watchable payoff**, as the commercially safest base.
- Candidate 1 is closest to what the user likes in the flow family (act, then watch) while removing hidden boxes. Its known danger here: the previous chain prototype failed because players could not design the later chain. It needs few parts and a preview the player can read before pressing go.

### Gaps
- Scores are the researcher's judgement, not measured data.
