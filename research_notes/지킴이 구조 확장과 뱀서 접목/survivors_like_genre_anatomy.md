# Survivors-like (뱀서류) genre anatomy

**Source status, applies to every line below.** No page was opened. Direct fetches of Wikipedia and Naavik failed (network block), so I stopped fetching. Every cited fact comes from search-engine summaries of the linked page, gathered 2027-01-01. Quotes are as relayed by those summaries. Treat exact numbers as "reported", and check them in the source before publishing. Reliability tags: [wiki] = community wiki, [press], [dev] = developer statement relayed by press or a store page, [weak] = blog, guide site or aggregator.

## 1. What are the defining mechanics, in numbers?

### Takeaway
The player only moves, weapons fire themselves, and every level-up is a pick-one-of-3-or-4. Slots are capped at 6 weapons + 6 passives. The mid-run goal is a known recipe: max weapon + matching passive + chest = evolved weapon. A run has a fixed end at about 15–30 minutes.

### Cited Findings
**Input and growth**
- The genre is a roguelite sub-genre in which the player beats hordes by movement alone. Attacks and targeting are automatic, a trait attributed to Magic Survival being built for mobile touch. [wiki] — [나무위키 뱀서라이크](https://namu.wiki/w/%EB%B1%80%EC%84%9C%EB%9D%BC%EC%9D%B4%ED%81%AC)
- Each level-up offers 3–4 options (weapon, accessory or stat). Runs are generally within 30 minutes, and currency buys permanent growth between runs. [wiki] — [나무위키 뱀서라이크](https://namu.wiki/w/%EB%B1%80%EC%84%9C%EB%9D%BC%EC%9D%B4%ED%81%AC)

**Vampire Survivors (VS), the reference numbers**
- Slots: no new items are offered once you hold 6 different items of that type. Maxed items also leave the pool. [wiki] — [Level up](https://vampire-survivors.fandom.com/wiki/Level_up)
- Fourth option: chance = 1 − 1/total Luck. Clover passive gives +10% Luck per level, max +50%. [wiki] — [Luck](https://vampire.survivors.wiki/w/Luck)
- Evolution: the weapon must be at max level, you must own its matching passive, and you must open an eligible chest. — [evolutions guide, weak](https://gameslikevampiresurvivors.com/evolutions)
- Evolution timing: on most stages only chests from bosses arriving at or after 10:00 can evolve a weapon. Several stages are exceptions. — [evolutions guide, weak](https://www.switchbladegaming.com/indie-games/vampire-survivors-evolutions/); [Treasure Chest, wiki](https://vampire.survivors.wiki/w/Treasure_Chest)
- Chests usually hold one item, with a small chance of 3 and a slimmer chance of 5, and proportionally higher gold. — [Critical Play essay](https://mechanicsofmagic.com/2024/05/22/critical-play-vampire-survivors/)
- End of run: the Reaper appears at 30:00 on most stages, normally invincible. One more is added each minute. [wiki] — [The Reaper](https://vampire.survivors.wiki/w/The_Reaper)
- Enemy count: on-screen total capped at 500. [wiki] — [Curse](https://vampire.survivors.wiki/w/Curse)
- Enemy ramp: one stage table lists wave minimums of 40–50 at various times, another lists 300 at 25:00. — [stage reference, weak](https://teemo.dev/game-design/vampire-survivors/systems/stages-and-enemies-reference/)

**Mobile: Survivor.io (탕탕특공대)**
- Chapter 1 is 15 minutes with a boss every 5 minutes. — [Gfinity](https://www.gfinityesports.com/article/survivor-io-tier-list)
- The chapter 3 trial variant is 8 minutes, with a boss every 2 minutes. — [WriterParty](https://writerparty.com/party/survivor-io-guide-part-4-advanced-tips-cheats-tricks-and-strategies/)
- A weapon is raised to 5 stars, then a matching support item unlocks its final evolution ("돌파 조합"). Examples: Guardian + exo-armor = Defender; force field + energy drink = gravity field. [wiki, old revision r213] — [나무위키 탕탕특공대](https://namu.wiki/w/%ED%83%95%ED%83%95%ED%8A%B9%EA%B3%B5%EB%8C%80?uuid=2922bc7a-a41a-46dd-9fd3-64fbdc2db6b8); [스킬](https://namu.wiki/w/%ED%83%95%ED%83%95%ED%8A%B9%EA%B3%B5%EB%8C%80/%EC%8A%A4%ED%82%AC)
- The store page advertises facing 1,000+ monsters at once. [dev marketing] — [App Store KR](https://apps.apple.com/kr/app/%ED%83%95%ED%83%95%ED%8A%B9%EA%B3%B5%EB%8C%80/id1528941310)

### Inferences
- VS Luck of +30% (130% total) gives about a 23% chance of a fourth option; +50% gives about 33%.
- The evolution recipe matters because it turns a random draft into a goal the player already knows. The draft asks "am I closer to my recipe?" as well as "which is bigger?"
- Boss cadence on mobile (every 5 minutes, or every 2 in trials) works as punctuation inside a continuous fight.

### Gaps
- No source found for level-ups per run, seconds between level-ups, or Survivor.io's in-run slot count. (6+6 is widely assumed but was not confirmed here.)
- No measured damage or kill curve from weak to screen-clearing.

## 2. Which ingredients are essential, and which incidental?

### Takeaway
The best evidence is the creator's own list, and it does not mention movement, real-time action or bullets: accessibility, immediacy, affordability, replayability, lightheartedness and "sparkly stuff". He then tested it by making a turn-based card game on the same pillars, which most critics said kept the appeal.

### Cited Findings
**Galante (poncle) on design**
- He wanted to take the "accidental core pillars" of VS (accessibility, immediacy, affordability, replayability, lightheartedness, "sparkly stuff") and apply them to new genres. [dev] — surfaced in a search over [Xbox Wire](https://news.xbox.com/en-us/2025/11/20/vampire-crawlers-xbox-partner-preview/), [DualShockers](https://www.dualshockers.com/vampire-survivors-creator-explains-road-vampire-crawlers/) and [GameSpot](https://www.gamespot.com/articles/vampire-crawlers-emerged-out-of-multiple-different-prototypes-that-were-totally-different/1100-6536393/). The summary did not say which page holds the quote.
- VS works because it is easy to play, makes you feel good, and tries to avoid frustration. [dev] — [GameSpot](https://www.gamespot.com/articles/im-making-this-for-me-not-to-make-everyone-happy-vampire-survivors-creator-on-his-next-game/1100-6536362/)
- Roguelike-style design lets players enjoy the mechanics from the first minute, where RPGs often feel like a long tutorial (2025). [dev] — [theGeek.games](https://thegeek.games/2025/09/15/a-30-hour-tutorial-vampire-survivors-creator-blasts-modern-rpgs-video/)

**The slot-machine background: smaller than usually claimed**
- He says his gambling-app programming background did not really influence the whole design, just the treasure chest openings. His first inspiration was LEME's Magic Survival. [dev] — [Game Developer](https://www.gamedeveloper.com/design/vampire-survivors-development-sounds-like-an-open-source-fueled-fever-dream)
- His gambling job was pipeline automation, tools and modular UI code, mostly not game design. He recalls one slot game with a really good jingle when a chest opened. [dev; the summary did not name the page] — search set including [Yahoo Tech](https://www.yahoo.com/tech/vampire-survivors-saved-creator-working-222334715.html) and [Android Police](https://www.androidpolice.com/vampire-survivors-developer-interview/)
- The slot industry pays huge attention to sounds, animations and sequences because there are so few elements to work with (to The Verge, as relayed). [dev] — same search set as above
- Contrasting press framing: "developers used gambling psychology". This is an outside reading, not his account. — [TechXplore, Apr 2023](https://techxplore.com/news/2023-04-vampire-survivors-gambling-psychology-bafta-winning.html)

**Analysts and reviewers**
- Real build expression despite near-zero input complexity is described as the genre's most-argued design claim; movement is the main skill. [weak] — [kellymears.me](https://kellymears.me/knowledge/play/bullet-heaven)
- "Just one more go", gambling-like sounds, crates and randomised abilities are named as hooks. [weak] — [Bullet Heaven fest report](https://medium.com/@anton.emelianov/bullet-heaven-fest-report-f337b7f1cfbd)
- The chest screen gives near-miss effects and makes players take irrational risks to reach a chest. [essay] — [Critical Play](https://mechanicsofmagic.com/2024/05/22/critical-play-vampire-survivors/)
- One review in the same search likened defeating enemies to "digital bubble wrap"; another said interest wanes once the mechanics are mastered, before the unlock list is done. — search set including [Destructoid](https://www.destructoid.com/reviews/review-vampire-survivors-switch-pc-indie-xbox/) and [playcritically](https://playcritically.com/2023/01/18/vampire-survivors-review/)

**Test case: Vampire Crawlers (21 Apr 2026), the creator's own non-action version**
- A deck-driven, grid-movement dungeon crawler by poncle and Nosebleed Interactive. Launch price reported as $9.99. — [Wikipedia](https://en.wikipedia.org/wiki/Vampire_Crawlers); [GameBrief, weak](https://www.gamebrief.net/blog/vampire-crawlers-review)
- Galante: still about mowing down hordes, but with cards. [dev] — [Xbox Wire](https://news.xbox.com/en-us/2025/11/20/vampire-crawlers-xbox-partner-preview/)
- Cards reward play in ascending mana-cost order. — [TheGamer](https://www.thegamer.com/vampire-crawlers-review-one-more-card-please/)
- Weapon evolutions are kept (Whip becomes Bloody Tear), and relics change play. — [Pocket Gamer](https://www.pocketgamer.com/vampire-crawlers/review/)
- It was deliberately sped up so players do not wait for battle animations. [dev] — [DualShockers / GameSpot search set](https://www.dualshockers.com/vampire-survivors-creator-explains-road-vampire-crawlers/)
- It was chosen from five prototypes made with several indie teams. [dev] — [GameSpot](https://www.gamespot.com/articles/vampire-crawlers-emerged-out-of-multiple-different-prototypes-that-were-totally-different/1100-6536393/)
- Reception: Metascore 82 (28 critics) and OpenCritic 93% recommended. — [Metacritic](https://www.metacritic.com/game/vampire-crawlers-the-turbo-wildcard-from-vampire/); [Wikipedia](https://en.wikipedia.org/wiki/Vampire_Crawlers)
- Dissent: PC Gamer said the dopamine hit came across intact but found it repetitive and grindy. The 50/100 score is second-hand. — [PC Gamer](https://www.pcgamer.com/games/roguelike/vampire-crawlers-review/); score via [iTechGuides](https://www.itechguides.com/vampire-crawlers-review-this-dungeon-crawler-has-teeth-even-if-it-can-be-awkward/)

### Inferences
- **Likely essential and portable:** instant start with little to learn; automatic or chained attacks; mass kills per single player action; frequent pick-one growth; known evolution recipes; celebratory feedback for rewards; low frustration; a clear weak-to-absurd arc within one sitting.
- **Likely incidental to the feel:** real-time dodging, the 30-minute length, pixel gothic art, XP gems as physical objects. Crawlers drops dodging; Brotato drops the long continuous run.
- **What breaks in a turn-based version:** waiting. Poncle's fix was speed, so skippable or overlapping animations matter more than adding depth.
- The ranking above is my synthesis. No designer was found stating an explicit essential/incidental list beyond Galante's pillars.

### Gaps
- No GDC talk or formal post-mortem found, and no peer-reviewed study.
- No Vampire Crawlers sales figure or run length found.

## 3. The main games and how they differ

### Takeaway
Variation is mostly in run structure and where building happens. Brotato is the cleanest short-wave model with a build phase. Ball x Pit and Vampire Crawlers show the growth loop surviving a swap of the core action.

### Cited Findings
| Game | Distinguishing facts | Source |
|---|---|---|
| Magic Survival (LEME, Korea, Android, 31 Oct 2019) | Move-only; collect mana from kills and field orbs; pick a spell or decline and recover mana (25% in one revision); survive as long as possible; points and school mastery on death | [나무위키](https://namu.wiki/w/%EB%A7%A4%EC%A7%81%EC%84%9C%EB%B0%94%EC%9D%B4%EB%B2%8C) |
| Vampire Survivors (2022) | Popularised rather than invented the template; 30-minute run | [kellymears.me](https://kellymears.me/knowledge/play/bullet-heaven); [Wikipedia](https://en.wikipedia.org/wiki/Vampire_Survivors) |
| Survivor.io / 탕탕특공대 (Aug 2022) | 15-minute chapters, energy, gear merging (section 4) | [Gfinity](https://www.gfinityesports.com/article/survivor-io-tier-list) |
| Brotato (1.0 June 2023) | 20 short waves, shop between waves, 6 weapons | [Waves wiki](https://brotato.wiki.spellsandguns.com/Waves) |
| 20 Minutes Till Dawn | Fixed 20 minutes; manual aim and fire; 80+ upgrades | [Wikipedia](https://en.wikipedia.org/wiki/20_Minutes_Till_Dawn); [App Store](https://apps.apple.com/app/id1630887189) |
| Halls of Torment (1.0 on 24 Sep 2024) | ~30 minutes then a boss; 4 options per level; 11 characters with gear; few abilities found in-run | [GameSpew](https://www.gamespew.com/2025/10/halls-of-torment-review/); [Wikipedia](https://en.wikipedia.org/wiki/Halls_of_Torment) |
| Deep Rock Galactic: Survivor (early access Feb 2024) | Overclock choice at weapon levels 6, 12, 18 (fixed milestones); extra weapon slots at 5/15/25 (single weak source); 1M copies in about a month | [official wiki](https://deeprockgalactic.wiki.gg/wiki/Survivor:Overclocks); [Gemelog](https://gemelog.jp/en/games/drg-survivor/); [Game Developer](https://www.gamedeveloper.com/business/deep-rock-galactic-survivor-grows-to-sell-1-million-early-access-copies) |
| Death Must Die | Hades-style god blessings plus gear; cap of 3 gods plus fates per run (forum) | [Steam forum](https://steamcommunity.com/app/2334730/discussions/0/4411920485713857568) |
| HoloCure | Free fan game around VTubers | [RogueRanker](https://rogueranker.com/best-bullet-heaven-games/) |
| Soulstone Survivors | Dodge-heavy (forum) | [Steam forum](https://steamcommunity.com/app/2334730/discussions/0/4036976402232323846/) |
| Megabonk (Sep 2025) | 3D; 1M copies in two weeks; 4M self-reported later | [Game Developer](https://www.gamedeveloper.com/business/indie-hit-megabonk-moves-over-a-million-copies-in-two-weeks); [techhelp.ca](https://techhelp.ca/megabonk-dani-reveal/) |
| Ball x Pit (Oct 2025) | Brick-breaker + VS growth + ball fusion + base building; 1M+ copies by Dec 2025; 91% on OpenCritic | [Wikipedia](https://en.wikipedia.org/wiki/Ball_x_Pit) |
| Vampire Crawlers (Apr 2026) | Turn-based cards (section 2) | [Wikipedia](https://en.wikipedia.org/wiki/Vampire_Crawlers) |

**Brotato in detail (the wave + build-phase model)**
- Wave 1 is 20 s, +5 s per wave to 55 s at wave 8, 60 s for waves 9–19, 90 s for wave 20, which has one or two bosses. An endless mode follows. [wiki] — [Waves](https://brotato.wiki.spellsandguns.com/Waves)
- The shop shows four offers. Rerolls get dearer within a shop and by wave: at wave 20 the first costs 23, then about +8 each. — [teemo.dev, weak](https://teemo.dev/game-design/brotato/design/overview-notes/); [mneurix, weak](https://www.mneurix.quest/news/brotato-character-unlocks-run-economy-guide/)
- Locking an offer is free, and it survives rerolls and carries to the next wave. One guide says it also keeps its price. — [maingamers, weak](https://www.maingamers.com/games/brotato/posts/brotato-beginner-waves-shop)
- Developer intent: blend survivors-likes with autochess for a very specific niche. [dev] — [Brotato 1.0 coverage](https://godisageek.com/2023/06/brotato-hits-1-0-today-and-gets-a-launch-discount/) (attribution within the search set is approximate)
- Sales conflict: over 2M on Steam (2023) versus "more than 10 million" copies or players in later pages. — search set including [dev.to](https://dev.to/wlz/why-brotato-bet-on-godot-and-gdscript-the-free-2d-engine-behind-a-1-million-copy-potato-4ip7) and [Worthplaying](https://worthplaying.com/article/2025/9/29/news/147770-brotato-development-taken-over-by-rogue-prince-of-persia-dev-evil-empire-new-content-coming-in-october/)

### Inferences
- Brotato's fighting time sums to 1,050 s, or 17.5 minutes, split by 19 shop visits. That is roughly one build decision session per 55 seconds of action.
- Brotato separates "watch the build work" from "think about the build". This is the version closest to a planning game.
- Ball x Pit and Crawlers together suggest the growth loop sells with a different core verb. Two hits do not show that most such hybrids succeed.

### Gaps
- Not found: run lengths for HoloCure, Soulstone, Death Must Die, Megabonk and Ball x Pit; DRG: Survivor stage count; VS lifetime sales.
- The 2025–2026 list is not exhaustive. Searches for "new in 2026" returned mostly unrelated survival games.

## 4. Mobile monetisation, retention and complaints

### Takeaway
Survivor.io sells permanent power outside the run (gear gacha + merging), gated by chapters and energy. It is the genre's largest mobile earner found, at about $0.5B lifetime. Complaints target grind and paywalls far more than the core loop.

### Cited Findings
**Scale (estimates; windows differ)**
- About $75M from 37M downloads two months after the Aug 2022 launch (AppMagic). — [mobilegamer.biz](https://mobilegamer.biz/two-months-in-survivor-io-passes-75m-from-37m-downloads/)
- 62M downloads and $276M net in-app revenue (date unclear). Revenue split 65% purchases / 35% ads, unusual for hybrid-casual. — [Naavik](https://naavik.co/deep-dives/evolution-of-hybridcasual-deepdive/)
- Lifetime in-app revenue "exceeded half a billion" (2024). — [WN Hub](https://wnhub.io/news/finance/item-43301). Conflicts with $476M in a later report citing mobilegamer.biz. — [Iron Core blog, weak](https://ironcoregame.com/blog/roguelike-genre-2025-2026-market-analysis-iron-core-position). Gross/net and date differences may explain it.
- Still about $5M a month three years after launch. — [Global Games Forum](https://www.gf.symphonyonline.co.uk/news/how-survivor.io-continues-to-pull-in-5-million-a-month-three-years-later)
- Habby's other titles, lifetime: Archero $265M, Archero 2 $156M, Capybara Go $139M. — [Iron Core blog citing mobilegamer.biz, weak](https://ironcoregame.com/blog/roguelike-genre-2025-2026-market-analysis-iron-core-position)
- Growth was TikTok-driven; one account says up to 80% of daily revenue went back into user acquisition. — [CreatorDB](https://creatordb.app/blog/lessons-from-survivor-io-tiktok-marketing/); [mobilegamer.biz](https://mobilegamer.biz/tiktok-drives-habbys-survivor-io-past-15m-iap-revenue-12m-downloads/)

**Systems** [나무위키, revisions differ]
- Energy: cap 30 without the monthly pass, +1 per 20 minutes, main chapter costs 5, daily challenge 10. Ads or gems refill it. — [탕탕특공대](https://namu.wiki/w/%ED%83%95%ED%83%95%ED%8A%B9%EA%B3%B5%EB%8C%80)
- Gear gacha: an elite item guaranteed every 10 pulls, S-grade pity at 40 or 50 depending on revision, S-grade rate about 1 in 50. — [탕탕특공대](https://namu.wiki/w/%ED%83%95%ED%83%95%ED%8A%B9%EA%B3%B5%EB%8C%80)
- Merging needs copies of the same item, so players are warned not to burn S-grade items as material. — [장비](https://namu.wiki/w/%ED%83%95%ED%83%95%ED%8A%B9%EA%B3%B5%EB%8C%80/%EC%9E%A5%EB%B9%84)
- Trials (harder replays of cleared chapters, three versions each) unlock after chapter 2. — [WriterParty](https://writerparty.com/party/survivor-io-guide-part-4-advanced-tips-cheats-tricks-and-strategies/)
- Special Ops unlocks at chapter 8 (2023). — [mturbogamer](https://mturbogamer.com/2023/04/survivor-io-special-ops-guide-coins-grade/)

**Complaints**
- Pay-to-win, slow progress, bad luck mechanics, events needing hours a day, progress blocked without paying. — [negative-review aggregator](https://appsupports.co/1528941310/survivor-io/negative-reviews)
- Counter-view: some reviewers say it is fair for free players, though purchases are expensive and the grind heavy. — [Google Play](https://play.google.com/store/apps/details?id=com.dxx.firenow&hl=en_US)

### Inferences
- Energy maths: 30 energy is 6 chapter runs, or about 90 minutes at 15 minutes each. A full refill takes 10 hours.
- PC hits sell the same in-run loop for a small one-off price, so heavy monetisation belongs to the mobile business model, not to the genre's appeal.

### Gaps
- No retention, session-length or ARPU figures found. No current (late 2026) monthly revenue confirmed.

## 5. How much randomness, what for, and who reduces it?

### Takeaway
Randomness decides which options appear, and the player decides among them. Its stated job is to push players off their comfort build. Most games add control tools to soften it. I found partial reductions, but no verified survivors-like with fully deterministic or previewed level-up offers.

### Cited Findings
- VS control tools: each rank gives 2 rerolls, 2 skips or 2 banishes, with a cap of 10 each. — [Reroll](https://vampire.survivors.wiki/w/Reroll); [PowerUps](https://vampire.survivors.wiki/w/PowerUps); [Gamepur](https://www.gamepur.com/guides/the-best-powerups-to-get-at-powerup-selection-in-vampire-survivors)
- Skip gives 20% of the XP to the next level; a banished item stops being offered. — [Skip](https://vampire-survivors.fandom.com/wiki/Skip); [Banish](https://vampire.survivors.wiki/w/Banish)
- Purpose, per one small developer: being forced out of your comfort build and adapting is a big draw. [dev, itch.io] — search set including [itch.io post](https://itch.io/post/9150210)
- Fun of luck: getting a strong weapon by luck and sweeping the field is listed as part of the appeal. [wiki] — [나무위키 뱀서라이크](https://namu.wiki/w/%EB%B1%80%EC%84%9C%EB%9D%BC%EC%9D%B4%ED%81%AC)
- Complaints: boredom with "pick 1 of X" and rerolls that feel like added RNG. — [Inkbound forum](https://steamcommunity.com/app/1062810/discussions/0/3833171785698438502/) (Inkbound is not a survivors-like). Another review says level-ups become pure RNG once gear is capped. — [Royal Revolt Survivors review](https://thebigbois.com/action/royal-revolt-survivors-review-high-octane-mayhem-marred-by-a-progression-ceiling/)

**Partial reductions found**
- Brotato: free locking carries a seen offer into the next shop, so players can plan around it. — [maingamers, weak](https://www.maingamers.com/games/brotato/posts/brotato-beginner-waves-shop)
- DRG: Survivor: overclock choices arrive at known weapon levels (6/12/18). Whether the options offered are random was not confirmed. — [official wiki](https://deeprockgalactic.wiki.gg/wiki/Survivor:Overclocks)
- A small indie game drops XP level-ups for one upgrade per chest at fixed locations; a commenter praised it. — search set including [itch.io post](https://itch.io/post/9125482)
- VS itself: evolution recipes and the 30:00 end are fixed and known. — [evolutions guide](https://gameslikevampiresurvivors.com/evolutions)

### Inferences
- Randomness does three separable jobs: variety between runs, pressure to adapt, and the thrill of a lucky hit. A luck-free game can cover the first two with authored or seeded offers shown in advance. It loses the third and must replace it, for example with a big self-made combination.
- Showing upcoming offers would be a genuine departure, as no example surfaced. Absence from search results is not proof that none exists.

### Gaps
- Whether any survivors-like previews future level-up offers remains unanswered.

## 6. Themes, fantasies, and Korean / East Asian folk examples

### Takeaway
The fantasy sold is one against the horde, growing from weak to absurd. Korean-folklore survivors-likes do exist, all small, and several arrived in late 2026, so "Korean exorcist survivors-like" is no longer an empty space. No hit was found among them.

### Cited Findings
- Reviewers name the rush of wiping out a few hundred enemies at once as the payoff. — [Entropy Survivors review](https://www.qualbert.com/reviews/entropy-survivors-review-pc/) (attribution within the search set is approximate)
- **Dokaebi Gate** (NonSugar; Steam early access 5 Oct 2026): a 1999 Korean village, spirits and dokkaebi, 20 rounds each with its own boss, four heroes, dice wagers, talismans, an equipment roulette dealing up to four cards per level-up, 59 weapons. About $3.99. One tracker showed no reviews. — [Steam](https://store.steampowered.com/app/4982890/Dokaebi_Gate/); [GaugeDB](https://gaugedb.com/app/4982890/dokaebi-gate)
- **Akgwi Slash** (Steam early access): cursed Joseon, 3 exorcist heroes, 8 folklore bosses, 18 regions, a gamble named "Dokkaebi's Bet". — [Steam](https://store.steampowered.com/app/4733300/Akgwi_Slash/)
- **IMYEON: Yokai Survivor** (AN TAEUK; listed for 4 Nov 2026): old Korean weapons and shaman tools, 6 stages, 20 heroes, 12 fusion weapons, 30-minute endless mode. — [Steam](https://store.steampowered.com/app/5428620)
- **설화 (魂録) / Tailbound** (iOS): survival action from Korean folklore and shamanism, with talismans and dokkaebi. — [App Store](https://apps.apple.com/us/app/%EC%84%A4%ED%99%94-%E9%AD%82%E5%BD%95/id6754251416)
- **서유기 서바이벌** (2P Games): Journey to the West pixel survivors-like with Korean support on Steam. — [인벤](https://m.inven.co.kr/webzine/wznews.php?iskin=bm&hashtag=%EB%B3%B4%EB%8F%84%EC%9E%90%EB%A3%8C&p=14&idx=294317)

### Inferences
- All four Korean-folklore titles are action survivors-likes. None was described as a puzzle or planning game, so the theme is contested but the combination with a non-action core appears open in what I found.
- Two of them attach dokkaebi to gambling (dice, bets). That is a ready folk motif for luck, and also an easy way to look similar.

### Gaps
- No sales or review counts for the Korean titles beyond "no reviews" for one. Feature claims come from store text and are unverified.
