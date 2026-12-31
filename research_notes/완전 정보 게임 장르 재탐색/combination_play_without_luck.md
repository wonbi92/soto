# Combination play without luck: genres where "it looks impossible, then I find the combination"

**Evidence status (read first).** Research date 2026-12-31. No page could be opened: two of the three planned fetches went to gamedeveloper.com and one to hearthstone.blizzard.com, both hosts are outside this session's network allowlist, and no further sites were tried. **Every cited finding below therefore rests on search-result summaries and snippets, not on full reading of the page.** Quotes are as shown in search results. "[Background]" marks statements from the researcher's general knowledge with no source retrieved; verify before relying on them. Download/revenue numbers from AppBrain, Udonis, Steamdata, Gamalytic, AppGoblin etc. are third-party estimates.

**Fit test used:** (a) no randomness in the outcome, (b) nothing hidden, (c) the win comes from combining pieces, not only from the order of taps.

| Structure | Best example | Outcome luck? | Hidden info? | Combination or order? | Mobile proof |
|---|---|---|---|---|---|
| One-turn card "lethal" | Hearthstone Puzzle Lab; Lethal (McWave) | None advertised in Lethal; Puzzle Lab is fixed puzzles | None by design in one-turn form | Both, order-heavy | Only inside a big card game; no standalone mobile hit found |
| Build, then run | Bad Piggies, Bridge Constructor, Opus Magnum | None intended (physics may vary slightly [Background]) | None | Combination and placement | Strongest downloads (100M; 27M) |
| Telegraphed tactics | Into the Breach, Hoplite, Tactical Breach Wizards | Turn is deterministic; missions/upgrades partly random | Future spawns/offers | Combination, position, order | Good reviews, no download data found |
| Fixed level + choose loadout | Arknights, Plants vs. Zombies, TABS campaign | Near-match, see below | Mostly visible | Combination first | Strongest revenue/downloads |
| Recipe / A+B=C | Little Alchemy 2 | None | **Recipes hidden** | Discovery, not solving | 10M+ installs |
| Auto-battler / bag | Backpack Battles; IF Enemy: SMACK! | Mostly random; SMACK! is not | Opponent/shops hidden in most | Combination first | Random version proven; fixed version unproven |

## Q1. "Find the lethal" and combo card puzzles: how built, how long, how popular, any mobile success?

### Takeaway
This is the purest form of the wished-for feeling, and Hearthstone's team deliberately cut it to one turn with an instant reset. But it is order-heavy, players call it one-time content, and no successful standalone mobile version was found.

### Cited Findings
- Hearthstone's Puzzle Lab (August 2018) has 120 puzzles, each completed in a single turn — [Icy Veins](https://www.icy-veins.com/hearthstone/the-puzzle-lab-guide). PC Gamer says "more than 100" — [PC Gamer](https://www.pcgamer.com/hearthstone-boomsday-puzzle-labs-release-date/).
- Four goals: Lethal, Mirror, Board Clear, Survival — [Hypertext](https://htxt.co.za/2018/08/dr-booms-puzzle-lab-will-flummox-hearthstone-players/).
- **Why one turn:** the original concept was a three-turn puzzle; the team moved to one turn "so you didn't spend too long looking ahead" and so restarts felt fast and clear — [Hearthside Chat subtitles, Scarpati & Ma](https://www.subtitlecat.com/subs/24/Hearthside%20Chat_%20The%20Puzzle%20Labs%20with%20Giovanni%20Scarpati%20&%20Max%20Ma%20(English).html).
- **Failure handling:** the End Turn button becomes a reset button so retrying is not a bore — [Hypertext](https://htxt.co.za/2018/08/dr-booms-puzzle-lab-will-flummox-hearthstone-players/).
- Most puzzles have multiple solutions, according to the developers as reported by [Metabomb](https://www.metabomb.net/hearthstone/gameplay-guides/hearthstone-puzzle-lab-guide-answers-solutions-walkthrough-3).
- Structure: groups of roughly 8–9 puzzles per character ([Hearthstone Top Decks](https://www.hearthstonetopdecks.com/guides/puzzle-lab-guide-release-date-experiments-card-back/)); each lab starts simple and ramps up ([Blizzard](https://hearthstone.blizzard.com/en-us/blog/22013468)).
- **Time:** the lead mission designer was himself stuck on one puzzle for about an hour — [Mein-MMO](https://mein-mmo.de/en/the-new-solo-mode-of-hearthstone-comes-with-100-puzzles,260938/). A player also reported over an hour on one puzzle and wanted adjustable difficulty — [HearthPwn](https://www.hearthpwn.com/forums/hearthstone-general/general-discussion/222822-anyone-else-fall-asleep-playing-puzzle-lab).
- Difficulty "quickly escalates" because it makes you consider the **sequences and positions** in which you play cards — [Kotaku](https://kotaku.com/hearthstone-s-new-single-player-mode-is-a-surprisingly-1828589347).
- Player likes: a sudoku-like workout, challenge as its own reward — [HearthPwn 1](https://www.hearthpwn.com/forums/hearthstone-general/general-discussion/222865-puzzle-labs-not-as-good-as-dungeon-run), [HearthPwn 2](https://www.hearthpwn.com/forums/hearthstone-general/general-discussion/223021-a-love-letter-to-puzzle-labs). Player dislike: almost no replay value, weak rewards — [GameFAQs](https://gamefaqs.gamespot.com/boards/710060-hearthstone-heroes-of-warcraft/76939011?page=1). (A few forum threads, not a survey.)
- Generalised Puzzle Lab puzzles are proven NP-hard — [arXiv 2010.08862](https://arxiv.org/abs/2010.08862).
- Magic: Possibility Storm publishes weekly puzzles with prizes, a leaderboard and a Patreon; its 2017 review lists US$2,155 of prizes — [MTGGoldfish](https://www.mtggoldfish.com/articles/possibility-storm-2017-a-year-of-puzzling-in-review), [StarCityGames](https://articles.starcitygames.com/articles/are-you-a-mythic-master/).
- **Closest standalone game: Lethal (McWave Games).** Free browser puzzle: kill the enemy in one turn, each puzzle with its own card set, a new one every other day — [playlethal.fun](https://playlethal.fun/), [itch.io](https://itch.io/t/4848088/lethal-a-weekly-card-puzzle-game). Thinky Games lists it as having no elements of chance — [Thinky Games](https://thinkygames.com/games/lethal/). Its own description says cards must be played **in the correct order**.
- The paid version, Lethal: Last Turn (story mode, daily mode, puzzle editor), appears as unreleased with no date — [Steam](https://store.steampowered.com/app/4281710/Lethal_Last_Turn/), [developer newsletter](https://playlethal.beehiiv.com/p/lethal-has-a-steam-page). Conflict: Thinky Games shows a Steam release of 23 April 2025; the Steam page is treated as more reliable.
- Near-match: One Turn Kill (Steam) has the same premise but uses **random card draws** — [Steam](https://store.steampowered.com/app/3151270/).

### Inferences
- Puzzle Lab's one-turn/instant-reset cut is the best available evidence for how short a unit should be: one screen, one turn, free retry.
- For this team the format carries a specific danger: the owner already rejected "just try another order". Lethal puzzles are largely about order. They would need order-insensitive combinations (choosing WHICH cards, where to place them) to avoid the same complaint.
- NP-hardness is about generalised puzzles, not the shipped ones, but it fits the observation that a few cards are enough to be very hard.
- Existing versions borrow knowledge from a card game players already know. A standalone game has to teach every card first.

### Gaps
- No usage or completion data for Puzzle Lab. No download data for Lethal.
- Legends of Runeterra: nothing retrieved on its puzzle/challenge content. Its "Lab of Legends" was a single-player run mode, not a lethal puzzle set.
- No Slay the Spire fixed-turn puzzle mode found (results were daily *guessing* games such as Spiredle).
- Yu-Gi-Oh duel quizzes: no useful source found in English or Korean.

## Q2. Design-then-run puzzles: building, running, showing why it failed, and mobile results

### Takeaway
This family has the best mobile reach among the strict matches when the parts are toys (pigs, bridges), and it separates "my design" from "the run", which makes the result feel authored. Abstract/programming versions lose almost everyone.

### Cited Findings
- **Bad Piggies (Rovio, 2012):** assemble a vehicle from parts, then run it. 33 objects at launch — [PR Newswire](https://www.prnewswire.com/news-releases/rovio-entertainments-bad-piggies-breaks-records-172439611.html). No. 1 on the US App Store about three hours after launch (company claim, repeated by press) — [Yahoo](https://www.yahoo.com/news/rovio-bad-piggies-reached-no-1-u-itunes-195502591.html). 100M downloads by February 2015, after going free-to-play in June 2014; Metacritic 83 — [Wikipedia](https://en.wikipedia.org/wiki/Bad_Piggies). Google Play shows 4.2 stars and 100M+ — [Google Play](https://play.google.com/store/apps/details?id=com.rovio.BadPiggies&hl=en_US). It launched off the Angry Birds brand.
- Stuck players tap a light bulb that shows a contraption to build — [iDownloadBlog](https://www.idownloadblog.com/2012/09/27/bad-piggies-hits-ios-android-mac/). Pocket Gamer's reviewer strongly preferred the open sandbox levels — [Wikipedia](https://en.wikipedia.org/wiki/Bad_Piggies).
- **Bridge Constructor series:** over 27 million free and paid downloads by March 2014, with "a good seven-digit figure" of paid sales per Headup — [Wikipedia](https://en.wikipedia.org/wiki/Bridge_Constructor).
- **Poly Bridge 2** 1M+ Android downloads — [Google Play](https://play.google.com/store/apps/details?id=com.drycactus.polybridge2&hl=en_US). Poly Bridge 3 is far smaller: about 110K on AppBrain, 750K+ on another tracker — [AppBrain](https://www.appbrain.com/app/poly-bridge-3/com.drycactus.polybridge3).
- **SpaceChem:** only about 2% of players reached the end of its 40+ hour curve. The team's verdict: "we made it TOO HARD AND TOO LONG AND TOO SCIENCY!" The same postmortem names open-ended puzzles as the biggest success — [Game Developer](https://www.gamedeveloper.com/design/postmortem-zachtronics-industries-i-spacechem-i-).
- **Opus Magnum:** any working machine passes; efficiency is optional, which is credited with widening its appeal — [PC Gamer](https://www.pcgamer.com/uk/perfectly-solving-opus-magnums-puzzles-is-impossible-but-thats-ok/). Shareable GIFs of solutions were its marketing — [PCGamesInsider](https://www.pcgamesinsider.biz/success-story/66636/our-marketing-was-making-the-game-shit-out-gifs-that-everyone-would-put-on-twitter-zach-barth-takes-us-behind-the-scenes-on-opus-magnum/).
- **7 Billion Humans (programming, mobile):** Google Play Best Indies award 2021, yet only about 53K Android downloads at US$3.49–4.99 — [AppBrain](https://www.appbrain.com/app/7-billion-humans/com.tomorrowcorporation.sevenbillionhumans).

### Inferences
- Failure explains itself when it is a visible physical event at a place (a wheel falls off, a beam snaps), and the player's design is still on screen to edit. This directly answers the owner's "I don't know why I failed".
- "Any solution that works passes" plus optional stars gives both an authored solution and a second reason to replay.
- Theme gap is large: about 53K for a prize-winning programming game versus 100M for pig vehicles. Price, brand and era also differ, so theme is not proven to be the cause.
- Weak point: the building step costs many touches and small-part placement on a phone.

### Gaps
- Whether bridge games colour beams by stress was not confirmed by a source ([Background]: they do).
- No recent (2024–2026) mobile hit in this genre was found; the big numbers are from 2012–2015. No data found for Railbound, Mekorama, Human Resource Machine, Crazy Machines or The Incredible Machine.

## Q3. Deterministic tactics with telegraphed intent

### Takeaway
Best-in-class at "I solved an impossible turn": show exactly what will go wrong, give a few tools that move or redirect things, allow undo. Critically loved; no evidence found of casual-scale mobile success.

### Cited Findings
- **Into the Breach:** all enemy attacks are telegraphed and attacks have no random chance, so it "starts to feel like a puzzle"; the developers wanted losses to feel like the player's fault — [Game Developer, Road to the IGF](https://www.gamedeveloper.com/game-platforms/road-to-the-igf-subset-games-i-into-the-breach-i-).
- The team cut weapons and patterns that playtesters found hard to read: "sacrifice cool ideas for the sake of clarity every time" — [Game Developer](https://www.gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-). The GDC 2019 slides list "massive cuts to weapon design", "UI guided design" and randomness inserted into a "deterministic" design — [GDC slides](https://media.gdcvault.com/gdc2019/presentations/Into%20the%20Breach%20Postmortem%20Final.pdf).
- Combat is on an 8x8 grid and is about position control and sacrifice more than overpowering — [Wikipedia](https://en.wikipedia.org/wiki/Into_the_Breach).
- Unit of play: four or five turns per battle, easy to drop into. The mobile UI had to be reworked for touch and small screens — [PocketGamer.biz interview](https://www.pocketgamer.biz/interview/79115/subset-games-matthew-davis-into-the-breach-netflix/). Mobile (2022) is Netflix members only — [App Store](https://apps.apple.com/us/app/into-the-breach/id1616542180). Reviews strong — [TouchArcade](https://toucharcade.com/2022/07/22/toucharcade-game-of-the-week-into-the-breach/).
- Player split: "for some people, the puzzle aspect is where the fun is. For others, it's a recipe for frustration"; another notes there is no single set solution — [Hacker News](https://news.ycombinator.com/item?id=33490349).
- **Tactical Breach Wizards (PC, Aug 2024):** any action in a turn can be rewound until the turn is ended, and a foresee tool shows what enemies will do — [Wikipedia](https://en.wikipedia.org/wiki/Tactical_Breach_Wizards), [PCGamesN](https://www.pcgamesn.com/tactical-breach-wizards/xcom). Over 100,000 sold within weeks — [GameDiscoverCo](https://newsletter.gamediscover.co/p/tactical-breach-wizards-how-this). Twice the revenue of the studio's earlier games — [PC Gamer](https://www.pcgamer.com/games/strategy/tactical-breach-wizards-sold-twice-as-well-as-suspicious-developments-previous-games-but-more-importantly-it-failed-catastrophically-to-lose-an-igf-award-all-we-can-say-is-were-sorry-and-well-try-to-do-worse/). About 10k reviews, 98% positive (self-reported) — [Tom Francis](https://www.pentadact.com/).
- **Hoplite (mobile):** whole level on one screen, enemies follow predictable patterns, run under about 20 minutes — [Pocket Gamer](https://www.pocketgamer.com/hoplite/review/), [BoardGameGeek blog](https://boardgamegeek.com/blog/2414/blogpost/27021/review-the-thematic-solitairist-plays-hoplite-iosa).
- **Magic Tower / Tower of the Sorcerer (魔塔):** item and enemy positions are fixed and every fight's outcome is fully deterministic; big in China with a large fan-made level scene — [Thinky Games](https://thinkygames.com/games/tower-of-the-sorcerer/). One mobile version has a TapTap score of 6.7 from 291 reviews; a variant adding skills and gear scores 9.1 — [TapTap](https://www.taptap.cn/app/236936).
- Near-match: Shogun Showdown (mobile via Crunchyroll subscription) is about building combos of attack tiles; it is a roguelike. App Store rating 2.9 from 50 ratings, mostly over the subscription; 10,000+ Android downloads — [App Store](https://apps.apple.com/us/app/crunchyroll-shogun-showdown/id6741780132), [Google Play](https://play.google.com/store/apps/details?id=com.crunchyroll.gv.shogunshowdown.game).

### Inferences
- What is random or hidden in the near-matches [Background]: Into the Breach randomises maps, future spawns, rewards, and has a small chance for a building to resist damage; Hoplite generates levels; Shogun Showdown randomises offers and enemy waves. Only the current turn is fully open. A strict match needs hand-made or pre-generated fixed scenarios.
- Magic Tower meets the premise completely but its core is route order and resource arithmetic, so it risks "forced order" again.
- The most transferable parts are "show the coming disaster" (it creates "못 깰 것 같은데") and "undo until you commit" (it stops failure feeling arbitrary).

### Gaps
- No mobile download figures for Into the Breach or Hoplite. Netflix availability at end-2026 not confirmed.
- No confirmed casual-scale hit of this type found on mobile.

## Q4. Loadout or team-selection puzzles with fixed, visible levels

### Takeaway
Commercially the strongest neighbour of the owner's wish. The mass-market successes ask "which tools do I bring for this known problem?", but all of them mix in real-time play, collection/power growth or small random elements.

### Cited Findings
- **Arknights:** all levels can be beaten with the right combination of **low-rarity** operators; the game sells variety more than power. A failed battle refunds its entry cost (100% on the first try, 95% after) — [Naavik](https://naavik.co/deep-dives/arknights-tower-defense-redefined/).
- Players run "low-rarity" and "fewest operators" challenges as a culture of their own — [Arknights Wiki](https://arknights.fandom.com/wiki/Community_rulesets).
- Korean evaluation: stages largely clear by placing an optimal combination along the path and using map gimmicks — [나무위키](https://namu.wiki/w/%EB%AA%85%EC%9D%BC%EB%B0%A9%EC%A3%BC/%ED%8F%89%EA%B0%80). A Korean essay says it sometimes demands puzzle-like logic — [Postype](https://www.postype.com/en/@rhodosseminar/post/16708180).
- Scale: over $678M from about 17M downloads at the time of an earlier analysis (data.ai figures) — [Naavik](https://naavik.co/deep-dives/arknights-tower-defense-redefined/). Korea was second by downloads but fourth by revenue, attributed to casual triers who churned heavily — [Vortex Gaming](https://vortexgaming.io/en/postdetail/774385). Other sources rank Korea third at about 10% of revenue — [PocketGamer.biz](https://www.pocketgamer.biz/arknights-endfield-approaches-100m-on-mobile-in-three-months/).
- **Plants vs. Zombies:** George Fan replaced a conveyor belt of **random** plants with chosen seed packets, inspired by customising Magic decks. The choice is made before the level and cannot be changed without restarting — [Wikipedia](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game)), [PvZ Wiki](https://plantsvszombies.fandom.com/wiki/Plants_vs._Zombies).
- Fan credits the unobtrusive tutorial for its breadth: players do one action, see the result, and understand — [Game Developer](https://www.gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan).
- PvZ 2: about 25M downloads within weeks of its 2013 launch — [Engadget](https://www.engadget.com/2013-08-31-plants-vs-zombies-2-lines-up-25-million-downloads.html). Third-party estimate of 421.9M lifetime downloads and $186.6M in-app revenue — [Udonis](https://www.blog.udonis.co/statistics/plants-vs-zombies).
- **Totally Accurate Battle Simulator:** campaign battles give a budget and a goal; you buy and place units, then watch — [Wikipedia](https://en.wikipedia.org/wiki/Totally_Accurate_Battle_Simulator). About 4.5M Steam copies, 98% positive (estimate) — [Steamdata](https://steamdata.ai/game/508440/totally-accurate-battle-simulator). A paid mobile edition followed in 2025 — [Steam news](https://store.steampowered.com/news/app/508440/view/524224255263508617).

### Inferences
- What disqualifies these as strict matches [Background]: PvZ varies zombie lanes and some drops; Arknights has some chance-based skills/dodge plus gacha acquisition and levelling, and demands timed play; TABS uses physics that may not repeat exactly. None is a pure information puzzle.
- A strict version — level fully shown, a fixed box of tools everyone has, choose 3–4, then a deterministic result — was not found as a proven mobile hit. That is either an opening or a warning.
- Choosing a *set* is naturally less order-dependent than playing cards, so it fits the owner's complaint best. Failure is also nameable ("nothing in my set stops the flying one").
- Main risk: with few tools, the choice can be brute-forced. Placement or adjacency must matter too.

### Gaps
- Arknights' exact determinism and enemy preview were not confirmed by a retrieved source. Lifetime revenue figures conflict (about $1B vs a claimed $1.7B).

## Q5. Recipe / chemistry combination games (A + B = C)

### Takeaway
They are deterministic and reach big casual audiences, but popular ones run on *hidden* recipes: the pleasure is discovery, not solving. They fail the "all information shown" premise.

### Cited Findings
- **Little Alchemy 2:** start from four elements; 720+ items; some recipes obvious, others not, and often several routes to an item — [CrazyGames](https://www.crazygames.com/game/little-alchemy-2). 10M+ Android downloads, 4.5 stars — [Google Play](https://play.google.com/store/apps/details?id=com.recloak.littlealchemy2&hl=en). About 17M by [AppBrain](https://www.appbrain.com/app/little-alchemy-2/com.recloak.littlealchemy2).
- **Infinite Craft:** results come from a language model (Llama 2 at launch in 2024) with no theoretical limit on combinations; it spread virally and the creator had to request more hosting capacity — [PC Gamer](https://www.pcgamer.com/this-browser-based-endless-crafting-game-starts-you-off-with-fire-and-water-but-it-quickly-escalates-to-god-the-big-bang-and-yin-yoda/), [Wikipedia](https://en.wikipedia.org/wiki/Infinite_Craft).
- **Baba Is You** (rule-word combinations, fully visible and deterministic): mobile since June 2021 — [Wikipedia](https://en.wikipedia.org/wiki/Baba_Is_You). Teikari warned that a lone designer easily becomes blind to difficulty, and players found interactions that surprised even him — [MCV/Develop](https://mcvuk.com/development-news/when-we-made-baba-is-you/).

### Inferences
- What is hidden: Little Alchemy hides the recipe table; Infinite Craft hides it and generates it. Once recipes are printed on screen, discovery disappears and something else (scarcity, space, a target to beat) must supply the tension.
- What transfers: results that match common sense ("water + fire = steam") let players predict without reading rules. That cuts teaching cost, which is the main barrier in Q1.

### Gaps
- No developer or retention data on why people keep playing. No visible-recipe mobile hit found. Merge games were not researched in depth.

## Q6. Deterministic or puzzle-mode auto-battlers and bag builders

### Takeaway
The combination fantasy sells very well with random shops. No puzzle or fixed-shop mode was found in the major games; the one clear deterministic example is small and has no sales record.

### Cited Findings
- **Backpack Battles:** 640K copies in its first month — [Game World Observer](https://gameworldobserver.com/2024/04/25/backpack-battles-sales-640k-copies-china-top-country). Over 1 million before the full release in June 2025 — [Shochiku](https://game.shochiku.co.jp/news/over-1-million-copies-sold-worldwide-a-pvp-inventory-management-auto-battler-backpack-battles-is-finally-releasing-full-1-0-version/). Now on iOS and Android — [Pocket Gamer](https://www.pocketgamer.com/backpack-battles/official-launch-android-ios). Listed modes are ranked and unranked, no time limit — [App Store](https://apps.apple.com/app/id6572290447).
- Super Auto Pets: untimed asynchronous battles against pooled teams; no puzzle mode seen in sources — [Wikipedia](https://en.wikipedia.org/wiki/Super_Auto_Pets).
- **IF Enemy: SMACK! (strict match):** program a party's skill rotation with if-then conditions, then watch. Store copy: "fully deterministic puzzle", "no RNG here, no variance"; if you fall, "analyze the enemy, reconfigure your setup, and try again" — [Steam](https://store.steampowered.com/app/4800980/). Same settings always give the same result, per a demo player — [note.com](https://note.com/makobooo/n/n3f255eed7b1a?hl=en). Demo out, release date not given — [Steam demo](https://store.steampowered.com/app/5045150).
- Grim Gambit advertises a puzzle mode of 150 fixed card layouts beside its random runs, planned for Q1 2027 (seen in Steam search results; exact page URL not isolated) — [Steam search result set](https://store.steampowered.com/app/3509430).
- Backpack Hero: random levels and items each run — [Nintendo](https://www.nintendo.com/au/games/nintendo-switch/backpack-hero/).

### Inferences
- What is random/hidden in the hits: shop offers, and opponents not shown before you build. The *fight itself* also contains chance in Backpack Battles [Background: accuracy and crits].
- "Fixed enemy, fixed items, arrange the bag, press go" is a clear unfilled form. Adjacency rules show synergy spatially, and order of placing does not matter. This is an inference with no market proof.
- Danger: watching an automatic fight can recreate the earlier complaint of "just watching chains". The fight must be short, and the losing cause must be stated.

### Gaps
- Absence of puzzle modes rests on store pages and general search only, not patch notes. No mobile revenue found for Backpack Battles or Backpack Brawl.

## Q7. Smallest form that still gives the feeling, and what goes wrong when simplified

### Takeaway
Evidence points to one screen, one turn or one run, a handful of pieces, free instant retry and several valid answers. Simplifying fails in two directions: too few interactions (guess or brute force) or too many rules at once (almost nobody finishes).

### Cited Findings
- One turn beat three turns for Puzzle Lab, for shorter look-ahead and clearer restarts — [Hearthside Chat subtitles](https://www.subtitlecat.com/subs/24/Hearthside%20Chat_%20The%20Puzzle%20Labs%20with%20Giovanni%20Scarpati%20&%20Max%20Ma%20(English).html).
- Battles of four or five turns suit phone sessions — [PocketGamer.biz](https://www.pocketgamer.biz/interview/79115/subset-games-matthew-davis-into-the-breach-netflix/).
- Cut anything players cannot read — [Game Developer](https://www.gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-).
- Too hard and too long loses people: about 2% finished SpaceChem — [Game Developer](https://www.gamedeveloper.com/design/postmortem-zachtronics-industries-i-spacechem-i-).
- Building from parts naturally allows several solutions: fix the goal, leave the method open — [Machineers](https://machineers.com/puzzle-game-solution-design-and-multiple-solutions/). Counterpoint: each extra solution needs its own clues or players get confused — [Ask a Game Dev](https://askagamedev.tumblr.com/post/140219810258/when-it-comes-to-puzzles-different-people-may).
- Casual puzzle practice: ease the level after repeated failures, and alternate hard and easy — [Deconstructor of Fun, Feb 2025](https://www.deconstructoroffun.com/blog/2025/2/3/hybridcasual-puzzles-expanding-the-puzzle-market).

### Inferences
- **Smallest workable form (hypothesis to prototype, not a sourced number):** one visible threat with 2–3 stated properties, 5–6 tools on offer, 3 slots, one deterministic run of under about 10 seconds, whole attempt under a minute, unlimited instant retry with the last setup kept.
- Rough arithmetic: choosing 3 of 6 gives 20 sets, few enough to brute-force. Giving the 3 slots distinct positions gives 120 arrangements, which rewards reasoning over guessing.
- What goes wrong when simplified: (1) one tool per obstacle becomes a matching key, no synergy; (2) one valid answer becomes "guess the designer's mind"; (3) only order matters, which is the complaint already heard; (4) a long automatic run becomes spectating; (5) numbers replace visible effects, so failure cannot be explained.
- Synergy needs tools whose *effects change each other* (wet + electricity), not tools that simply add up.
- **Ranking for this brief:** 1) fixed level + choose and place a small loadout, then a short run (blends Q4, Q2, Q6): best fit to the wish, least order-bound, nearest to proven mobile audiences, but the pure form is unproven. 2) toy-like build-then-run: best strict-match mobile record, though dated 2012–2015. 3) telegraphed single-turn tactics with undo: strongest "impossible turn" feeling, more enthusiast. 4) one-turn card lethal: purest but order-heavy and one-time. 5) recipe games: broad, but rely on hidden information.
- Shared commercial problem: hand-made deterministic puzzles are consumed once. Observed answers are daily puzzles and editors (Lethal), open solutions with optional optimisation (Opus Magnum), fan-made levels (Magic Tower) and self-imposed challenges (Arknights).

### Gaps
- No controlled evidence found on the ideal number of pieces or level length for casual players; the numbers above need playtests.
- No source measured how failure explanation affects retention in this kind of game.
- Full reading of the Into the Breach GDC slides, the SpaceChem postmortem, the Puzzle Lab chat and Naavik's Arknights analysis would add most, if those hosts are allowed.
