# Food Hunt: Pixel Puzzle (FUNFINITY) — deconstruction (as of 2026-12-30)

**READ FIRST: how reliable these notes are.** Direct page access was blocked by the session's network settings (every page attempted failed; reddit.com also refuses the search tool). Everything below comes from search-engine extracts and summaries of the linked pages, NOT from reading the full pages. Text in "quotes" is what the search tool returned as page wording; it was not checked against the page. Labels: **[Fact]** store listing / multiple agreeing sources; **[Est]** third-party estimate; **[Guide]** unofficial fan or guide site; **[Review]** an individual player; **[Opinion]** analyst view. Inferences are mine.

**Name collisions.** Not the same game: "Food Hunt: Ant Puzzle" (AppSphere), "Ant Hunt: Food Pixel Puzzle", "Pixel Hunt – Ants Food Puzzle", "Pixel Hunt: Ant Puzzle". Correct IDs: iOS 6769314786, Android com.vigafun.funfinity.foodhunt. Softonic ("hidden object"), Funaitools ("timed icon matching") and Kotoo ("shooter") describe the game wrongly; ignore them.

## 1. How a move works; what is visible and hidden; what causes a loss

### Takeaway
The player taps the front coloured, numbered jar/box of a queue; it occupies one of about five slots; its ants automatically eat reachable pixels of that colour; the slot frees only when the count reaches zero. You lose by jamming the slots with colours whose pixels are still buried. The mid-game hides jar colours and counts ("?" jars), which is where the "guessing" complaints begin.

### Cited Findings
**Core loop**
- [Guide] Tap a box at the front of the queue to move it to a working slot; ants of that colour eat matching pixels they can reach; the box's counter drops; completing the box frees the slot — [Food Hunt Wiki](https://food-hunt-wiki.com/)
- [Guide] The level clears when every coloured pixel is gone and the frame is empty — [Food Hunt Wiki](https://food-hunt-wiki.com/)
- [Guide] Five slot positions; on some boards a chain disables one at the start (e.g. 361: four open, fifth chained; 761: fifth unlocks partway) — [Wiki levels](https://food-hunt-wiki.com/levels/), [L361](https://food-hunt-wiki.com/levels/level-361/), [L761](https://food-hunt-wiki.com/levels/level-761/)
- [Opinion] An iteration of Pixel Flow: shooting pigs become coloured ants, and the looping conveyor is replaced by the ants' natural movement — [Friendly GameDev](https://friendlygamedev.com/game-reviews/food-hunt/). The ant variant was first explored by Estoty's Ants Flow (surfaced in a search over the Friendly GameDev pages; exact page unconfirmed) — [Friendly GameDev Q3](https://friendlygamedev.com/blog/lessons-from-q3-2026-top-hybrid-casual-puzzles/). Gamigion: ant theme of Idle Ant games + queue puzzle — [Gamigion 1–100](https://gamigion.substack.com/p/food-hunt-level-deconstruction-1)
- [Fact, store copy] No timer; 2x speed mode; "the puzzle board IS the art"; later levels bring "more colors, tighter slots, and bigger images" — [App Store](https://apps.apple.com/us/app/food-hunt-pixel-puzzle/id6769314786)

**Loss**
- [Guide] "Holding slots are limited. If they fill up and no ants can move, the level is over." — [TipsAndTricksFor](https://tipsandtricksfor.com/food-hunt-tips-and-tricks-guide/)
- [Guide] A box whose pixels are behind another layer waits in its slot instead of finishing — [Wiki](https://food-hunt-wiki.com/). "Tapping a deep colour too early" is the standard error in walkthroughs — [LevelSensei L305](https://levelsensei.com/food-hunt/level/305/)
- [Guide] A paused box often finishes by itself once neighbours are eaten; restarting too soon is a listed common mistake — [Wiki levels](https://food-hunt-wiki.com/levels/)

**Visible**
- [Guide] The image, the front jars with colour and count, the slots; outer colours reveal inner ones, so the taught strategy is outside-in and keep one slot spare — [TipsAndTricksFor](https://tipsandtricksfor.com/food-hunt-tips-and-tricks-guide/)

**Hidden**
- [Guide] Hidden pixels show their colour only after the path clears — [Wiki](https://food-hunt-wiki.com/)
- [Guide] Question-mark jars show colour and count only after the jar directly in front is tapped and removed — [LevelSensei L119](https://levelsensei.com/food-hunt/level/119/). Another guide says a "?" block reveals only once it lands, i.e. after committing. The two descriptions conflict (possibly variants) — [food-hunt.org levels](https://food-hunt.org/levels/861)
- [Guide] Wrapped blocks show no number until the paper is torn — [food-hunt.org levels](https://food-hunt.org/levels/685)
- [Opinion] Levels are deterministic, but ant swarming "adds unpredictability", an element of luck in an otherwise strategic loop — [Friendly GameDev](https://friendlygamedev.com/game-reviews/food-hunt/)
- [Review] A failed level keeps the same colour-block order, so one reviewer argues it is not pure guesswork — [App Store US reviews](https://apps.apple.com/us/app/food-hunt-pixel-puzzle/id6769314786?see-all=reviews&platform=iphone)

### Inferences
- There are two separate sources of uncertainty: (a) hidden information (? jars, wrapped counts, buried pixels) and (b) execution variance (which pixel the ants take first, plus tap timing). The second undermines even memorised solutions.
- With a fixed layout and hidden jars, attempt 1 buys information and attempt 2 uses it. That gives "I'd get it next time", but it also makes the first loss feel unearned and charges a life for scouting.

### Gaps
- Not confirmed: queue column count and visible depth; whether there is a separate waiting tray beyond the slots; exact ant targeting rule; whether the game declares a loss instantly or lets a jam sit; any undo.

## 2. First minute, first ten levels, level length, difficulty curve

### Takeaway
Early levels are easy and nearly ad-free, a HARD tag shows up around level 10, and interstitials start around 10–20. Obstacles pile up afterwards and players report spikes from about 70. A dependable second-by-second FTUE or full obstacle schedule was not obtainable.

### Cited Findings
- [Review/Guide] Early game is easy; the first "HARD" stage is reported at level 10 — [m-s-y.com, JP review, 3.0/5](https://m-s-y.com/app/review/food-hunt/)
- [Opinion] Difficulty labels set expectations; LiveOps and features are introduced gradually — [Friendly GameDev](https://friendlygamedev.com/game-reviews/food-hunt/)
- [Opinion] Food Hunt introduces 8 blockers in its first 100 levels versus 6 for Colony Flow, and lacks the latter's "Triple Connected Shooter" — [Gamigion, Colony Flow 1–100](https://gamigion.substack.com/p/colony-flow-level-deconstruction)
- [Guide] Mid-game additions: question-mark jars, numbered planks that need hammer jars, ice-wrapped jars, rope-tied pairs, padlocked jars needing key jars — [LevelSensei](https://levelsensei.com/food-hunt/)
- [Guide] Observed appearances (NOT first appearances): padlock needing three keys L74 ([link](https://levelsensei.com/food-hunt/level/74/)); HARD L63 ([link](https://levelsolve.com/food-hunt-pixel-puzzle/level/63/)); key/padlock, hard L97 ([link](https://levelsensei.com/food-hunt/level/97/)); mystery jars L119 ([link](https://levelsensei.com/food-hunt/level/119/)); planks + hammers + mystery, hard L176 ([link](https://levelsensei.com/food-hunt/level/176/)); hard L305 and L473 ([L305](https://levelsensei.com/food-hunt/level/305/), [L473](https://levelsensei.com/food-hunt/level/473/))
- [Guide] Wider obstacle roster: ice pixels/frozen boxes with Fire Ants, cookie/wood blocks, connect boxes, swap/switch, curse and auto boxes, pixel crates, beetle boxes/Super Caves, lakes, vines, pipes, apples, spiders — [Wiki levels](https://food-hunt-wiki.com/levels/)
- [Review] Near level 400, "every 3-4 levels are hard or extreme" — [Google Play](https://play.google.com/store/apps/details?id=com.vigafun.funfinity.foodhunt&hl=en-US)
- [Review] JP players like that easy and hard levels are interleaved, which makes it hard to stop — [App Store JP reviews](https://apps.apple.com/jp/app/food-hunt-pixel-puzzle/id6769314786?see-all=reviews&platform=iphone)
- [Guide] Sample late-level clears recorded by a walkthrough site: about 3:45 and 5:24. Not representative of early levels — [food-hunt.org](https://food-hunt.org/levels/1041)
- [Guide] Content: numbering above 1,800 — "1041–1080 of 1,844" on [foodhuntpuzzle.com](https://foodhuntpuzzle.com/levels/range/1041-1080); levels 1795–1814 all "Expert" tier — [food-hunt.org](https://food-hunt.org/blog/food-hunt-new-levels-1795-1814)
- [Review] Repeated pictures/patterns reported after about 150–200 — [App Store US](https://apps.apple.com/us/app/food-hunt-pixel-puzzle/id6769314786?see-all=reviews&platform=iphone), [JP](https://apps.apple.com/jp/app/food-hunt-pixel-puzzle/id6769314786?see-all=reviews&platform=iphone)

**Genre benchmark: Pixel Flow, NOT Food Hunt** (small hand-timed playtests by one analyst)
- Average time jumped from 26 s at level 18 to 165 s at level 19, with 1–4 failures per run at 19; 114 total attempts for the first 100 levels; average about 1:17 (derived by the search tool). The best "latecomer" kept the early rhythm but did not recover once difficulty rose; latecomers are anonymised, so it is unknown whether Food Hunt is among them — [Gamigion latecomers](https://www.gamigion.com/why-the-latecomers-could-not-replicate-pixel-flow/), [Gamigion search set](https://www.gamigion.com/a-brief-exploration-of-pixel-flow-level-intensity/)

### Inferences
- The likely curve is a sawtooth: runs of easy wins with a labelled spike. If the Pixel Flow benchmark carries over, even a hard 100-level opening costs only about 14 extra attempts, so early losses are rare and concentrated.

### Gaps
- No source found for the first-minute script, first ten levels individually, Food Hunt average level length, win rates, or first-appearance level of each obstacle. The Gamigion 1–100 article most likely has these; a person should open it.

## 3. What makes it compelling

### Takeaway
A one-tap decision sets off a long, visible, self-running payoff (a swarm eating a picture), and several payoffs overlap. Around that sit legible tension from limited slots, no timer, interleaved easy/hard levels and stackable goals. Most explicit design theory available is about Pixel Flow, the parent of the formula.

### Cited Findings
**About Food Hunt**
- [Review aggregate] 52% positive / 20% mixed / 28% negative; praise goes to the pixel-art concept and ant animation, "relaxing and addictive"; negatives go to ads and pressure to spend (method unknown) — [Game Trending](https://gametrending.com/games/food-hunt/)
- [Opinion] Ants carrying blocks are an intuitive reason for pieces to disappear; a blocked route or full tray reads at a glance, even to non-players. Food Hunt gets from tap to payoff sooner than Colony Flow and keeps several colours clearing at once; its appeal is the "speed and density of the clear" — [CreativeScope](https://www.creativescope.ai/blog/colony-flow-food-hunt-ant-puzzle-ads), [CreativeScope 2](https://www.creativescope.ai/blog/colony-flow-ad-creatives)
- [Marketing copy] The player erases a picture instead of unlocking one, and "that is exactly what makes it satisfying" (surfaced from store/listing copy; exact page unconfirmed) — [Google Play](https://play.google.com/store/apps/details?id=com.vigafun.funfinity.foodhunt&hl=en_AU)
- [Review] 100+ hours: "addicting, visually appealing" — [Google Play](https://play.google.com/store/apps/details?id=com.vigafun.funfinity.foodhunt&hl=en_US). Others: "cute", "calming", praise for not being timed — [App Store US](https://apps.apple.com/us/app/food-hunt-pixel-puzzle/id6769314786?see-all=reviews&platform=iphone)
- [Review] Danish player (17 Oct): super addictive, but once hooked there is a commercial after each level — [App Store DK](https://apps.apple.com/dk/app/food-hunt-pixel-puzzle/id6769314786?uo=2)
- [Opinion, counterpoint] It can feel slow versus other hybrid puzzles unless speed-up is active or all ants are deployed — [Friendly GameDev](https://friendlygamedev.com/game-reviews/food-hunt/)
- [Review, counterpoint] One player lost interest because "there really isn't a way to 'lose'" — [Game Solver](https://game-solver.com/food-hunt-pixel-puzzle/)

**About Pixel Flow / the flow genre (transferable, not Food Hunt evidence)**
- [Opinion] Its edge comes from higher decision density, stronger retention and more active time in the core loop; picture levels are instantly legible and memorable; the tray is part of active planning rather than a hidden penalty, so failure feels "less arbitrary" and success "more skillful" — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/pixel-flow-and-the-rise-of-sort-puzzles)
- [Opinion] The continue purchase feels natural because players think they messed up, not that the game cheated — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/2026/2/13/pixel-flow-the-publishers-dream)
- [Opinion] "the most monetizable failures in puzzle economies are the ones players blame on themselves" — [Gamigion](https://www.gamigion.com/hybridcasual-puzzles-turning-failure-into-revenue/) (surfaced across several Gamigion pages; exact page unconfirmed)
- [Opinion] Rhythm explains why Pixel Flow feels less boring, but not by itself its retention and revenue; competitive LiveOps layered on top was one of the first differences seen — [Gamigion](https://www.gamigion.com/why-the-latecomers-could-not-replicate-pixel-flow/)
- [Est] Pixel Flow D30 12.5%, D180 3.62% — [Sensor Tower via GameDev Reports](https://gamedevreports.substack.com/p/sensor-tower-the-gaming-market-in)

**Meta/events in Food Hunt**
- [Guide] Win streak ends on a loss — [Wiki](https://food-hunt-wiki.com/)
- [Guide] Food Rush: win six levels; a failed level ends the attempt; winners share 10,000 coins — [Wiki](https://food-hunt-wiki.com/). Added in v1.19, 31 July 2026 — [App Store](https://apps.apple.com/us/app/food-hunt-pixel-puzzle/id6769314786)
- [Guide] Food Pass: Apples earned from levels unlock a reward track, with a paid tier — [Wiki](https://food-hunt-wiki.com/)
- [Guide] Later additions: Gun Booster, Super Cave, Daily Reward, Card Collection, Halloween event — [TipsAndTricksFor](https://tipsandtricksfor.com/food-hunt-tips-and-tricks-guide/); Halloween card sets — [Google Play event](https://play.google.com/store/apps/eventdetails/4830079329658542140?hl=en_US)

### Inferences (design synthesis, ranked by my confidence)
1. **Input/output ratio:** one tap buys many seconds of autonomous, countable destruction. There is no tracing or dragging, so little motor fatigue. (Relevant: the user dropped a bead-linking puzzle for fatigue.)
2. **Overlapping payoffs:** the next tap comes while previous colours are still being eaten; there is no clean stopping point inside a level.
3. **Two progress bars in one picture:** the image shrinks (goal) while slots fill (danger). Purpose and threat are both readable without text.
4. **Self-propagating relief:** eating an outer layer un-sticks a waiting jar, turning near-loss into a chain clear. This is the strongest "burst" moment and comes from the player's order.
5. **Near-miss visibility:** on a jam, the player sees how little picture is left.
6. **Pull and irritation share a source:** hidden jars and limited slots create both the "one more try" and the resentment.
- The word "ASMR" and formal near-miss claims were not found in any Food Hunt source; do not attribute them to analysts.

### Gaps
- No Food Hunt-specific retention analysis, player study or designer LinkedIn post found. No Food Hunt D1/D7/D30.

## 4. What players call unfair or frustrating

### Takeaway
Five recurring complaints: ads after nearly every level, levels that seem to need boosters/coins, luck and hidden blocks, a worsening coin economy, and Food Rush behaving harsher than normal play. Dissent exists: some clear hundreds of levels without items.

### Cited Findings
**Seemingly unwinnable / pay-gated**
- [Review] After level 70 or so "impossible to complete without power ups or watching ads"; "Puzzle 147 is not possible without spending coins" — [Game Solver](https://game-solver.com/food-hunt-pixel-puzzle/). Level 147 independently named by a Danish reviewer — [App Store DK](https://apps.apple.com/dk/app/food-hunt-pixel-puzzle/id6769314786?uo=2)
- [Review] "fun somewhat addictive game but you absolutely cant pass levels without buying stuff" (surfaced by a search over review pages; exact page unconfirmed) — [freestuffcrazy](https://freestuffcrazy.com/apps/6769314786/food-hunt-pixel-puzzle)
- [Review] Some levels past 800 could not be done without a walkthrough — [Google Play](https://play.google.com/store/apps/details?id=com.vigafun.funfinity.foodhunt&hl=en-US)
- **Contradicted by** [Review] level 365 reached with no near-impossible puzzle — [App Store US](https://apps.apple.com/us/app/food-hunt-pixel-puzzle/id6769314786?see-all=reviews&platform=iphone); hundreds cleared without items — [App Store JP](https://apps.apple.com/jp/app/food-hunt-pixel-puzzle/id6769314786?see-all=reviews&platform=iphone)

**Luck / hidden information**
- [Review] "it's just a guessing game of which column to go for"; the game becomes a guessing game and "wants you to buy coins to progress/retry levels"; after mystery blocks appear, success depends on luck over strategy — [Google Play](https://play.google.com/store/apps/details?id=com.vigafun.funfinity.foodhunt&hl=en)
- [Review] Wants to win through prediction instead of RNG; higher levels rely entirely on luck and need items — [App Store US/JP](https://apps.apple.com/jp/app/food-hunt-pixel-puzzle/id6769314786?see-all=reviews&platform=iphone); JP players call it memorise-to-solve
- [Review] German: ants eat blocks in a different order from the solution, so the level cannot be finished; cites deleting the app — [App Store DE](https://apps.apple.com/de/app/food-hunt-pixel-puzzle/id6769314786?l=en-GB&see-all=reviews&platform=ipad)

**Food Rush**
- [Review] The same level plays differently inside the challenge (ants take different pieces); pausing fails the run and wipes progress — [App Store US](https://apps.apple.com/us/app/food-hunt-pixel-puzzle/id6769314786?see-all=reviews&platform=iphone). At 800+, Food Rushes become "nearly impossible" — [Google Play](https://play.google.com/store/apps/details?id=com.vigafun.funfinity.foodhunt&hl=en)

**Progress loss**
- [Guide] Switching apps can restart the level, so finish in one go — [TipsAndTricksFor](https://tipsandtricksfor.com/food-hunt-tips-and-tricks-guide/). This is the only support found for "no mid-level save"; no user review confirming it was found.

**Economy**
- [Review] 14 Nov: "increased the cost way too much of getting helps"; will delete if not lowered — [App Store US](https://apps.apple.com/us/app/food-hunt-pixel-puzzle/id6769314786?see-all=reviews&platform=iphone)
- [Review] Levels give only 40 coins regardless of difficulty while boost costs nearly doubled; buying a tool once burns 30 levels of savings — same page
- [Review] JP: rewarded-ad coins were cut and the cooldown lengthened after an update — [App Store JP](https://apps.apple.com/jp/app/food-hunt-pixel-puzzle/id6769314786?see-all=reviews&platform=iphone)

**Ads**
- [Review] Ads after every level, some with sound on; "initially one ad in several levels, now always"; ad-free buyers still watch ads for coins — [App Store US](https://apps.apple.com/us/app/food-hunt-pixel-puzzle/id6769314786?see-all=reviews&platform=iphone). Failing after more than about 10 moves also triggers an ad — [Google Play](https://play.google.com/store/apps/details?id=com.vigafun.funfinity.foodhunt&hl=en). Dissent: "minimal ads" — [Game Solver](https://game-solver.com/food-hunt-pixel-puzzle/)

**Other:** slow ants ([Game Solver](https://game-solver.com/food-hunt-pixel-puzzle/)); 3x timer bug after a failed attempt (App Store reviews).

### Inferences — fairness fixes that keep the pull
| Irritant | Keep | Change |
|---|---|---|
| ? jars revealed only at commitment | Curiosity, reveal | Reveal colour/count before commitment, or make the reveal always neutral or good |
| Ant order varies | Living swarm | Deterministic targeting, previewed on press |
| Jam found long after the wrong tap | Slot tension | Warn "nothing reachable"; free undo of last tap |
| Life + streak + event lost together | Stakes | Loss costs only the level; partial progress banked |
| 40 coins vs 900+ rescue | A currency goal | Reward scaled to difficulty; no pay-to-continue |
| App switch/pause resets | Short sessions | Autosave every tap |
| Solvability doubted | Hard levels | Publish a guarantee that every board is solvable without items, and show the solution after failure |
- Whether levels are truly unwinnable without boosters is NOT established. Mixed testimony plus fixed-order walkthroughs suggest many are solvable, but hidden information and ant variance make them feel otherwise.

### Gaps
- Reddit inaccessible; YouTube/Facebook comments not retrieved; no Korean reviews found. Most reviews lack a visible year; dates are given only where shown.

## 5. Fail/continue flow, boosters, monetization, ads

### Takeaway
Standard hybrid-casual stack: a loss costs a life and the streak; a coin revive costs about 900–1,200 (22–30 wins at the reported 40 coins each); interstitials begin around level 10–20; rewarded ads cover speed-up, multipliers, lives and coins.

### Cited Findings
- [Guide] Losing costs a life and ends the streak; out of lives, wait or pay — [Wiki](https://food-hunt-wiki.com/), [TipsAndTricksFor](https://tipsandtricksfor.com/food-hunt-tips-and-tricks-guide/)
- [Guide] Revive continues the attempt with three slots opened — [Wiki](https://food-hunt-wiki.com/). Price: 900 coins — [m-s-y.com](https://m-s-y.com/app/review/food-hunt/) (attribution from a search summary); about 900–1,200 — [TipsAndTricksFor](https://tipsandtricksfor.com/food-hunt-tips-and-tricks-guide/)
- [Guide] Add Slot booster about 1,500 coins, up from 900; confirmation prompt added in v1.29 to stop accidental use; best used on the last few taps — [TipsAndTricksFor](https://tipsandtricksfor.com/food-hunt-tips-and-tricks-guide/)
- [Guide] Boosters: Add Slot; Cherry Pick (take a box behind the front row); Gun Blaster (remove part of the picture); UFO (clear one colour); Speed Up; Revive — [Wiki](https://food-hunt-wiki.com/)
- [Opinion] Interstitials start at level 15; rewarded ads for timed speed-up, reward multiplier, life refill, free shop coins, each with cooldowns; IAP: limited-time deals, premium pass, ad removal, coin bundles — [Friendly GameDev](https://friendlygamedev.com/game-reviews/food-hunt/). Player reports of ad onset: about 10 (JP), 16 (JP), "first twenty or so" — [App Store JP](https://apps.apple.com/jp/app/food-hunt-pixel-puzzle/id6769314786?see-all=reviews&platform=iphone), [m-s-y.com](https://m-s-y.com/app/review/food-hunt/), [Game Solver](https://game-solver.com/food-hunt-pixel-puzzle/). May vary by version, region or A/B test.
- [Fact, US listing] CoinPack1 $1.99, CoinPack2 $7.99, CoinPack3 $14.99, CoinPack4 $19.99, MiniBundle $14.99, ValueBundle $29.99, Food Pass $9.99, Starter Pack $1.99 (seen as $0.99 on another copy), Special Offer $4.99, Premium Offer $9.99 — [App Store](https://apps.apple.com/us/app/food-hunt-pixel-puzzle/id6769314786). No Ads: reported as $7.99 (review), $9.99 ([freestuffcrazy](https://freestuffcrazy.com/apps/6769314786/food-hunt-pixel-puzzle) search set), 8.99 (DE review); unresolved
- [Opinion, Colony Flow NOT Food Hunt] Ants are "deliberately, painfully slow, and that friction is the entire engine"; speed-up sold by rewarded video; a free early speed-up makes the paid one feel necessary — [Gamigion](https://www.gamigion.com/ants-1-scopely-0/), [Friendly GameDev](https://friendlygamedev.com/game-reviews/colony-flow/)
- [Opinion, Pixel Flow] Fail offer $5.99 is about 33% of IAP revenue; the fail screen shows the 10x streak multiplier and ranking at stake as the offer appears; level 36 (Very Hard) is where it bites — [Gamigion Lv36](https://www.gamigion.com/pixel-flows-lv36-trap-streaks-fomo-monetization-collide/), [Gamigion](https://www.gamigion.com/hybridcasual-puzzles-turning-failure-into-revenue/). (Another passage gives $6.99.)

### Inferences
- 900 ÷ 40 = 22.5 wins and 1,500 ÷ 40 = 37.5 wins per item: consistent with the "30 levels of savings" review.

### Gaps
- Max lives, refill time, cash fail offer, and rewarded-ad revive in Food Hunt are unconfirmed.

## 6. Performance, publisher, comparison

### Takeaway
Launched 13 May 2026; by October about $5.1M monthly IAP [Est]. It is large but out-earned by both its parent (Pixel Flow) and its follower (Colony Flow), though its October downloads beat Colony Flow's.

### Cited Findings
| | Food Hunt | Colony Flow | Pixel Flow! |
|---|---|---|---|
| Publisher | FUNFINITY (Google Play brand EVERFUN; linked to VigaFun) | ABI Global/ABI Games | Loom Games (Scopely majority) |
| Launch | 13 May 2026 | 12 Jun 2026 | before 2026 research window; not checked |
| Q3 2026 IAP [Est] | $9M–9.3M | $13.7M | $31.3M (−26.6% QoQ) |
| Oct 2026 IAP [Est] | $5.08M (6th) | $9.29M (1st, +37% MoM) | below Colony Flow |
| Oct 2026 downloads [Est] | 5.52M (+34% MoM) | 3.67M | – |
- Sources: launch dates — [Gamigion](https://www.gamigion.com/copycat-war-chinese-funfinity-sued-vietnamese-abi-games/); Q3 — [Mobidictum](https://mobidictum.com/hybridcasual-puzzle-report-q3-2026-pixel-flow/), [Gamigion/AppMagic](https://www.gamigion.com/appmagics-q3-2026-report-reveals-the-rise-of-flow-puzzle-games/); October — [Gamigion](https://www.gamigion.com/sort-puzzle-october-winners/)
- [Est, undated] $9.7M lifetime revenue — [mobilegamer.biz](https://mobilegamer.biz/data-digest-monopoly-go-tops-ad-spend-chart-turkiye-market-stats-investments-and-more/); $4.9M IAP on 6.1M downloads at the time of [Gamigion 1–100](https://gamigion.substack.com/p/food-hunt-level-deconstruction-1); >$100K daily IAP — [Friendly GameDev](https://friendlygamedev.com/game-reviews/food-hunt/). All exclude ad revenue.
- [Fact, snapshots] US App Store 4.7 (about 68K ratings); JP 4.3 (24,118); DK 4.4 (597) — [US](https://apps.apple.com/us/app/food-hunt-pixel-puzzle/id6769314786), [JP](https://apps.apple.com/jp/app/food-hunt-pixel-puzzle/id6769314786), [DK](https://apps.apple.com/dk/app/food-hunt-pixel-puzzle/id6769314786?uo=2). Google Play about 4.5 (about 228K reviews) — [Google Play](https://play.google.com/store/apps/details?id=com.vigafun.funfinity.foodhunt&hl=en)
- Publisher nationality conflicts: Gamigion's headline says "Chinese Funfinity"; CreativeScope says "Two Vietnamese Publishers"; the package name contains "vigafun" — [Gamigion](https://www.gamigion.com/copycat-war-chinese-funfinity-sued-vietnamese-abi-games/), [CreativeScope](https://www.creativescope.ai/blog/colony-flow-food-hunt-ant-puzzle-ads)
- July 2026 (24 July per one outlet): Funfinity sued ABI Global and Top Software, alleging Colony Flow copied protected elements. No outcome found — [Gamigion](https://www.gamigion.com/copycat-wars-2-games-2-lawsuits/)
- Six of the ten top-grossing hybrid-casual puzzles in Q3 use flow/conveyor mechanics — [Mobidictum](https://mobidictum.com/hybridcasual-puzzle-report-q3-2026-pixel-flow/)

### Inferences
- October implies roughly $0.92 IAP per download for Food Hunt vs $2.53 for Colony Flow (same-month division, not cohort RPD): similar loop, weaker IAP monetisation.
- Funfinity litigates over this look. A successor should not reuse creatures eating a pixel picture from coloured, numbered jars; borrow structure (one tap → long autonomous payoff, order planning, limited slots), not presentation. Not legal advice.

### Gaps
- No November/December 2026 performance data, DAU, or Food Hunt retention found.
