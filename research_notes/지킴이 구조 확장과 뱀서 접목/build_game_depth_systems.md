# Systems that add depth, variety and replay to build-making games (state: 1 January 2027)

**How this was researched.** The network blocked every game wiki, press site, Steam page and Wikipedia page that was tried. Only ONE page was opened and read in full: a GitHub-hosted digest of the Slay the Spire GDC 2019 talk and related articles (marked **[opened, secondary]**). Everything else comes from search-result summaries of the linked page (unmarked lines = **search summary, page not opened**). Quotes are as the search tool returned them. Lines marked **[Background]** are general knowledge with no source retrieved; do not cite them as findings.

**Reader's target game:** tools x elements on a 3x3 grid, neighbours react, short automatic fight against one opponent with a visible weakness, six fights per run with a gift choice before each, three characters that change which cells are neighbours plus one active skill.

## 1. In-run systems: what bends the rules, rewards sets, or transforms items?

### Takeaway
Three patterns recur: (a) a passive that changes a rule and often takes something away, (b) a count threshold that rewards commitment to a tag, (c) a known recipe that turns two things the player already has into a named third thing. The best-documented design rule is that each half of a combination must be usable alone.

### Cited Findings

**Rule-bending passives with a price**
- **Slay the Spire, boss relics.** One more energy per turn in exchange for a permanent restriction. Coffee Dripper: can no longer rest at rest sites. Sozu: can no longer obtain potions. Runic Dome: enemy intents are hidden. Velvet Choker: at most 6 cards per turn — [Glyph Shuffle](https://glyphshuffle.com/blog/slay-the-spire-boss-relics-energy-downsides), [note.com list](https://note.com/politeson99/n/n9e8a2a61c8fb?hl=en). Tier lists disagree about which are good (Runic Dome runs from "never take" to "situationally fine"), i.e. value depends on the build — [dood](https://dood.gg/en/slay-the-spire/guides/relic-guide/).
- **Balatro, jokers.** 150 jokers — [Fextralife](https://balatro.wiki.fextralife.com/Jokers). Score is Chips x Mult, and that pair was already in the first prototype — [Insider Gaming on the LocalThunk timeline](https://insider-gaming.com/localthunk-the-balatro-timeline-solo-dev/).
- **Balatro, double-edged joker stickers (added by difficulty).** Eternal: cannot be sold or destroyed (about 30% of shop/pack jokers at that stake). Perishable: disabled after 5 rounds. Rental: $1 to buy, then $3 every round — [Balatro Wiki](https://balatrowiki.org/w/Stakes), [dood](https://dood.gg/en/balatro/guides/stakes-guide/). One source gives the rental cost as just $3/round.
- **Vampire Survivors, Arcanas.** Run-wide modifier cards: pick one at 00:00, then from bosses at 11:00 and 21:00, so three per normal run. 22 Arcanas plus 15 Darkanas in patch 1.17 — [megabonk.org](https://megabonk.org/vampire-survivors/arcanas/).

**Combining two sources: duo rewards**
- **Hades, Duo Boons.** Appear only if the player already holds one qualifying boon from EACH of two gods. Example, Curse of Longing: (Curse of Agony or Curse of Pain from Ares) + (one of four Aphrodite boons). So the requirement is "any one from list A + any one from list B", not one exact pair — [Hades Wiki](https://hades.fandom.com/wiki/Boons), [GameRant](https://gamerant.com/hades-best-duo-boons-guide/).
- The player can steer towards them: a god's keepsake guarantees the next boon comes from that god — [GameRant](https://gamerant.com/hades-best-duo-boons-guide/). Forum complaints exist that Hades II's duo/legendary requirements feel too restrictive — [Steam forum](https://steamcommunity.com/app/1145350/discussions/0/591770005685673147).

**Tags, traits and set bonuses**
- **Teamfight Tactics, traits.** A trait does nothing until N DIFFERENT champions carry it; higher thresholds are stronger; a unit between thresholds adds nothing (3 in a 2/4/6 trait = 2); duplicates do not count. Emblem items add a trait to a unit that lacks it — [senseos](https://senseos.gg/guides/tft/how-traits-work/), [TFT Ninja](https://tft.ninja/guides/game-mechanics/traits/breakpoints). Long "vertical" traits are the main build, low "splash" traits fill the gaps — [emblemcomp.gg](https://emblemcomp.gg/guides/understanding-trait-breakpoints).
- **Brotato, weapon classes.** Holding 2/3/4/5/6 Gun weapons gives +10/20/30/40/50 Range: a smooth ladder with no dead steps — [BrotatoDB](https://brotatodb.com/classes/gun). Some sets carry a cost: Blunt at six gives +3 Armor, +6 Max HP, -10% Speed — [Brotato Codex](https://brotatocodex.com/classes/blunt/).
- **The Bazaar, sizes.** 10 board slots; items take 1, 2 or 3 slots. A day has 6 hours; each hour the player picks one of a few encounters (merchant, event, monster), the last is a fight against another player's board; 10 wins ends the run, 20 Prestige are the lives — [Bazaar DB](https://bazaardb.gg/docs/mechanics).
- **He is Coming.** Item sets differ by region and an in-game guide shows them; over 350 items and 30+ bosses — [SUPEREALM guide](https://www.superealm.com/he-is-coming-guide-tips-to-get-started/), [Hooded Horse](https://www.hoodedhorse.com/games/he-is-coming).

**Recipes, evolutions, fusions**
- **Vampire Survivors, evolution.** Max-level weapon (usually 8) + owning its paired passive + a boss chest after about 10 minutes = evolved weapon; the evolution is the chest's first reward unless banished; the passive stays. Unions merge two weapons instead — [VS Wiki](https://vampire.survivors.wiki/w/Evolution), [Prima Games](https://primagames.com/gaming/vampire-survivors-weapon-evolution-guide), [Choost](https://choostgames.com/blog/vampire-survivors-evolution-chart/).
- **Backpack Battles, crafting.** Dagger + Flame x2 = Molten Dagger; class-locked example: Magic Staff + Acorn Collar = Critwood Staff — [Pro Game Guides](https://progameguides.com/backpack-battles/all-recipes-in-backpack-battles/). Patch 0.3.1 put a recipe sheet inside the shop screen — [itch devlog](https://playwithfurcifer.itch.io/backpack-battles/devlog/551677/patch-031). Star marks around an item show which cells it affects and fill in when satisfied; rotating the item moves them — [note.com guide](https://note.com/bpb_maniac/n/n8c72203de7db?hl=en), [GamerDiscovery](https://gamerdiscovery.com/the-ultimate-backpack-battles-beginner-guide/).
- **Loop Hero, terrain combinations (closest to a 3x3 neighbour grid).** A filled 3x3 block of Rock/Mountain becomes a Mountain Peak: big health bonus, but it spawns harpies; one per expedition. Vampire Mansion next to a Village makes a Ransacked Village, which first spawns ghouls and later turns into the beneficial Count's Land. Adjacency mostly means the four edge-sharing cells — [TheGamer](https://www.thegamer.com/loop-hero-tile-combo-synergies/), [PCGamesN](https://www.pcgamesn.com/loop-hero/combos-best-tiles), [Steam guide](https://steamcommunity.com/sharedfiles/filedetails/?id=2422538923) (2021 material).

**Levels and merging**
- **Super Auto Pets.** Levelling a pet makes a higher-tier pet appear in the shop: merging pays twice. A new tier joins the pool every 2 turns — [SAP Wiki](https://superautopets.wiki.gg/wiki/The_Basics), [GameRant](https://gamerant.com/super-auto-pets-how-to-level-up-quickly/).
- **템빨용사 (Krafton / 5minlab).** Shop shows 4 random items; some gear buffs a fixed direction; a chapter is 9 normal rounds + 3 boss rounds; merging identical items raises grade — [게임뷰](https://www.gamevu.co.kr/news/articleView.html?idxno=58443), [파이낸셜투데이](https://www.ftoday.co.kr/news/articleView.html?idxno=359713), [1코노미뉴스](https://www.1conomynews.co.kr/news/articleView.html?idxno=48920) (the search summary did not separate clearly which article states which detail). Three classes x 7 characters = 21, with different bag shapes and attack styles — [천지일보 and other reviews, via search summary](https://www.newscj.com/news/articleView.html?idxno=3450959). Complaints: needs more heroes, items and combat variables; enlarging the bag alone can make it too easy; App Store reviewers say chapters are slow without paying — [App Store reviews](https://apps.apple.com/kr/app/6755585789?see-all=reviews&platform=iphone), [시사포커스](https://www.sisafocus.co.kr/news/articleView.html?idxno=360570). No sword + lightning recipe was confirmed.

**Risk the player opts into**
- **Monster Train, Trials.** Before a fight the player may switch on a battle modifier for extra reward, usually gold; major bosses can force one — [BlueStacks](https://www.bluestacks.com/blog/game-guides/monster-train/mstn-beginners-guide-en.html), [Hardcore Gamer](https://hardcoregamer.com/reviews/review-monster-train/380787/).
- **Hades, Chaos gates.** Accept a temporary penalty for a later benefit; guides recommend it for better boon odds — [Screen Rant](https://screenrant.com/hades-duo-boons-guide/).
- **Slay the Spire, paths.** Health carries over between fights, so taking a hard elite for a relic is a choice of "damage now for strength later" — [Cloudfall Studios](https://www.cloudfallstudios.com/blog/2020/11/2/game-design-tips-reverse-engineering-slay-the-spires-decisions).

**What designers and analysts say**
- "At least one half of a synergy pair needs to work fine on its own"; solutions should be partial, and synergies optional. This is an outside analyst's reading (AC Atienza, Cloudfall), not Mega Crit's own — [GitHub digest](https://github.com/unicorn-plugins/arcana/blob/main/resources/references/external/balance-designer/slay_the_spire_balance_analysis.md) **[opened, secondary]**, [original article](https://www.cloudfallstudios.com/blog/2020/11/2/game-design-tips-reverse-engineering-slay-the-spires-decisions).
- McMillen: "I try to design around interesting archetypes that can cross pollinate similar to how magic does. It's less about 2-3 item combos and more about general synergies between specific types of effects" — [X, 2024](https://x.com/edmundmcmillen/status/1846779101488861391).
- McMillen called missing on-screen item descriptions Isaac's biggest flaw; making players experiment was intentional, but "700+ items later, this idea simply doesn't work at all" — [GamesRadar](https://www.gamesradar.com/the-creator-of-one-of-the-most-popular-roguelikes-of-all-time-is-using-his-new-project-to-right-11-year-old-wrongs/) (the search summary attributed it to a Steam post; the exact page is not certain).
- Mewgenics (2026) holds complicated abilities back until the player has played for a while — [GamesRadar](https://www.gamesradar.com/games/strategy/mewgenics-creator-says-his-hit-roguelikes-greatest-strength-was-also-its-toughest-sell/).

### Inferences
Ordered by fit with a 3x3 grid:
1. **Named fusions with a visible recipe** (Backpack Battles, Vampire Survivors). Two adjacent cells in the right state become one famous thing. It answers "I want sword + lightning = lightning sword" directly. Show the recipe sheet from the start; do not hide it.
2. **List-to-list requirements** (Hades duos). "Any fire tool + any wind tool" makes a small catalogue feel generous and avoids dead offers. Exact pairs suit large item pools only.
3. **Gifts that change a grid rule and cost something** (boss relics): e.g. "the centre cell fires twice but one corner is sealed". On nine cells, closing a cell is a strong and instantly visible price.
4. **Shape bonuses** (Loop Hero): a full row, a cross, or all nine cells as its own event. Cheap to build and easy to see.
5. **Tag thresholds** need care. Nine cells leave room for only about two sets at once. Ladders like 2/3/4 without dead steps (Brotato) fit better than 2/4/6.
6. **Consumables and economy** add screens and currency; lowest priority for a six-fight run.

### Gaps
- No page on Slay the Spire's non-boss relics, potions or events was retrieved. Brotato's "cursed items" DLC system did not surface. The Bazaar's item tags and enchantments were not confirmed.
- No telemetry showing which in-run system raises replay by itself.

## 2. Opponent side: how does each fight become a different problem?

### Takeaway
Good games make an enemy attack a *habit* (one tactic, one card type, slow starts), announce it beforehand, and offer a way round it. Mega Crit needed about ten versions of its intent display, Subset Games cut content that could not be shown clearly, and Mega Crit recently reduced random intents because players felt them as unfair.

### Cited Findings
- **Balatro, boss blinds.** 28 bosses (23 regular, 5 "showdown" that appear only at antes 8, 16, 24, 32). Each is one sentence that bans a habit: The Eye forbids repeating a hand type, The Mouth allows only one hand type, The Plant disables all face cards — [Fextralife](https://balatro.wiki.fextralife.com/Blinds), [gemelog](https://gemelog.jp/en/games/balatro/bosses/). Escape valves: vouchers (Director's Cut, Retcon) reroll the boss; Luchador and Chicot switch its effect off — [BalatroBuddy](https://www.balatrobuddy.com/boss-blinds).
- **Slay the Spire, bosses as checks.** Gremlin Nob forces early aggression; The Awakened One punishes leaning on Power cards; Time Eater punishes playing many cards — [GitHub digest](https://github.com/unicorn-plugins/arcana/blob/main/resources/references/external/balance-designer/slay_the_spire_balance_analysis.md) **[opened, secondary]**. When The Awakened One invalidated whole builds, the team cut its strength growth and raised its base damage, then watched win rates per archetype: hard for everyone, fatal to no build — same digest.
- **Slay the Spire, grace period.** Lagavulin sleeps about 3 turns so the player can set up — [gamerblurb/Steam threads](https://steamcommunity.com/app/646570/discussions/0/1745594817431674742/?ctp=3).
- **Slay the Spire, intents.** Giovannetti: "probably 10 different versions of our intent system before we got to what it's like" — [Podwise summary of the GDC talk](https://podwise.ai/episodes/1459444). Intents replaced an earlier "next move" display after playtesting — [Dailymotion, crediting Ars Technica](https://www.dailymotion.com/video/x777ts6) (second-hand).
- **New, December 2026:** Casey Yano says many people found that randomized intents added too much "chaos/unfairness during combats so we scaled back on them"; they appear on far fewer enemies in Slay the Spire 2 — [Mega Crit Neowsletter 29](https://www.megacrit.com/news/2026-12-22-neowsletter-issue-29/).
- **Into the Breach.** Showing every enemy's target and attack type limited which attacks could exist; the talk covers cuts made to unclear content — [gamedesign.gg talk listing](https://gamedesign.gg/watch/into-the-breach-postmortem/), [DEV write-up](https://dev.to/_9848c5582063b42abecb7/into-the-breach-show-the-threat-not-the-answer-3kdm).
- **Cobalt Core.** John Guerra: "if each enemy is kind of a question to the player, that led to a lot of design choices"; the further an enemy moved from the standard form, "the more I felt it paid off as a really unique encounter". Example: enemies that dodge the first attack each turn. Enemy ships have empty sections where shots miss, so enemy *shape* is the puzzle — [Game Developer](https://www.gamedeveloper.com/design/how-cobalt-core-makes-movement-as-exciting-as-fighting-in-its-roguelike-deckbuilder-combat).
- **He is Coming (auto-battler, nearest structure).** The boss is named from the start of a three-day cycle and its stats and ability are visible, e.g. a boss that never attacks but hurts you each time you hit it. Each boss kill adds 2 item slots — [Turn Based Lovers](https://turnbasedlovers.com/review/he-is-coming-review-impressions/), [Monstervine](https://monstervine.com/2025/07/he-is-coming-preview/), [SUPEREALM](https://www.superealm.com/he-is-coming-guide-tips-to-get-started/). Early Access July 2025; mobile planned for 2027 — [RPG Site](https://www.rpgsite.net/news/21639-he-is-coming-mobile-autobattler-rpg-roguelite-hooded-horse-2027).
- **Elites.** Brotato adds elites and hordes at Danger 2, more elites at 4, two bosses at once at 5 — [Brotato Wiki](https://brotato.wiki.spellsandguns.com/Danger_Levels).
- **Warning on thin rosters:** a review faults Slay the Spire because floors differ but the small enemy pool does not — [Goodreads review](https://www.goodreads.com/author_blog_posts/20119077-game-review-slay-the-spire-for-steam?tab=book). One person's view.

### Inferences
- "Visible weakness" only tells the player what to bring. A habit-breaking rule changes *how the grid is laid out*. Candidates: blocks the middle cell; takes one reaction type at half; reflects single big hits; wakes at second 5; immune to whatever hit it last.
- Every rule should have (1) one sentence, (2) a picture on the opponent, (3) at least two answers. The Awakened One patch is the cautionary case.
- Show all six opponents at run start. Then each gift choice has a future to plan for, which is the He is Coming and Balatro pattern.
- Rule + weakness + speed can be combined: 8 rules x 5 weaknesses = 40 opponents from 13 parts.

### Gaps
- No source on multi-phase bosses or multi-enemy formations was retrieved. FTL was not researched.

## 3. Between-run systems: what makes people start again?

### Takeaway
The common stack is: play-driven unlocks early, a difficulty ladder after the first win, then completion marks per character. A ladder is cheap because it reuses all content. Hard numbers show that only a small minority reaches the top, so the first rungs matter most.

### Cited Findings

**Unlocks through play**
- **Vampire Survivors.** 501 required achievements as of v1.17, labelled "Unlocks"; each gives an item, character, stage, feature or gold — [VS Wiki](https://vampire.survivors.wiki/w/Achievements). (The initial release had far fewer.) Example that teaches a build: one character needs Arcana I used with a named weapon.
- **Brotato.** Each character unlocks through a feat AND winning with it unlocks an item. Bull: win on Danger 1. Loud: kill 5,000 enemies. Pacifist: collect 10,000 materials. Jack: kill a boss or elite in under 15 seconds — [Brotato Wiki](https://brotato.wiki.spellsandguns.com/Characters), [lastwordongaming](https://lastwordongaming.com/2023/08/08/brotato-characters-guide/).
- **Into the Breach.** One achievement = one coin; coins buy squads (2 to 6 coins each, secret squad 25). Many achievements are tied to one squad and ask for a trick, e.g. kill an enemy by pulling it in; drop 10 enemies into pits on one island — [ITB Wiki](https://intothebreach.fandom.com/wiki/Achievements).
- **Balatro.** Checkered Deck (26 Spades, 26 Hearts) unlocks by winning with the Black Deck; Plasma Deck by winning on Blue Stake — [Balatro Wiki](https://balatrowiki.org/w/Decks), [BalatroHQ](https://balatrohq.com/guides/all-decks/).

**Difficulty ladders**
- **Slay the Spire, Ascension 1–20.** One added rule per level, all cumulative: more elites; harder hits (2–4); tougher enemies and moves; 10 adds a curse; 11 removes a potion slot; 17–19 stronger move sets; 20 a second final boss — [High Ground Gaming](https://www.highgroundgaming.com/slay-the-spire-ascension-guide/), [Deltia's](https://deltiasgaming.com/slay-the-spire-ascension-levels-guide/) (sources differ on level 15). Slay the Spire 2 uses only 10 levels — [metabot](https://metabot.gg/en/slay-the-spire-2/guides/ascension-levels-explained).
- **Balatro, 8 stakes.** Cumulative; most remove a comfort rather than add numbers: no money from the small blind, one fewer discard, awkward jokers — [dood](https://dood.gg/en/balatro/guides/stakes-guide/).
- **Hades, Pact of Punishment.** After the first win the player *assembles* the difficulty from 15 conditions worth 63 Heat; e.g. Hard Labor +20% enemy damage per rank; Extreme Measures gives bosses new techniques — [Hades Wiki](https://hades.fandom.com/wiki/Pact_of_Punishment), [Neoseeker](https://www.neoseeker.com/hades-2020/Pact_of_Punishment).
- **Monster Train.** 25 covenant ranks; 5 clans give 25 primary/secondary pairings — [PC Gamer](https://www.pcgamer.com/monster-train-is-a-deckbuilder-that-tries-to-do-it-all-and-actually-pulls-it-off/) (2020).

**Daily, seeded and fixed challenges**
- **Slay the Spire Daily Climb.** Same seed for all, random character, three modifiers (green helps, red hurts), 24 hours, score leaderboard, always Ascension 0 — [StS Wiki](https://slay-the-spire.fandom.com/wiki/Daily_Challenge). The sequel reportedly ranks by win, then badges, then speed, and no longer by score — [senseos](https://senseos.gg/guides/slay-the-spire-2/daily-climb-and-score/); another guide disagrees.
- **Balatro seeds.** A seed fixes shops, tags, packs and bosses; seeded runs give no unlocks or achievements — [Balatro Wiki](https://balatrowiki.org/w/Seed).
- **Balatro, 20 challenges.** Unlocked by winning with five different decks; each is a preset with bans. The Omelette: no blind money, no interest, start with 5 Eggs, money jokers banned — [Balatro Wiki](https://balatrowiki.org/w/Challenge_Decks), [BalatroHQ](https://balatrohq.com/guides/all-challenges/).
- **Monster Train 2, Dimensional Challenges.** 21 at launch; each fixes clans, Pyre Heart and three mutators. An update added 22 more and 54 mutators — [FullCleared](https://fullcleared.com/reviews/monster-train-2-review/), [Steam news](https://store.steampowered.com/news/app/2742830/view/579401595174780930). I.e. a studio extended the game largely by recombining existing parts.

**Completion marks and endless**
- **Binding of Isaac.** A sticky note per character with 13 marks (one per final boss or mode); each mark unlocks a secret, usually an item, specific to that character; hard mode also fills the normal mark — [playtested.guide](https://playtested.guide/binding-of-isaac/guides/completion-marks/); an older guide counts 6 marks x 2. At launch, beating the final boss opened a new chapter, and players who thought they had finished had not — [McMillen postmortem](https://www.gamedeveloper.com/business/postmortem-mcmillen-and-himsl-s-i-the-binding-of-isaac-i-).
- **Balatro.** Gold sticker on every joker is its own achievement — [Exophase](https://www.exophase.com/game/balatro-steam/achievements/).
- **Vampire Survivors, Limit Break.** When all items are maxed, level-ups become small permanent-for-the-run bonuses instead of filler — [gameranx](https://gameranx.com/features/id/329560/article/vampire-survivors-how-to-unlock-limit-break-8-00-update-guide/).

### Inferences
- Three characters x five ladder rungs x six opponents already gives a 15-box sheet with no new art. This answers "we must keep supplying levels".
- Make marks ask for a *way of winning* ("win with no fire", "win with one cell empty"), as Into the Breach and Brotato do. That teaches builds and varies play; "win again" does not.
- Remove comforts one at a time rather than raising health: fewer gifts to choose from, one sealed cell, weakness hidden until second 3.

### Gaps
- No data found on what share of players use daily modes.

## 4. Characters: how do they change play rather than numbers?

### Takeaway
Strong characters ban or break something everyone else relies on, so that items the player ignored become good. Big upside plus big downside, stated in one line, lets one item pool support dozens of characters.

### Cited Findings
- **Brotato** (roster counts differ by version: 64 or 74 listed — [gemelog](https://gemelog.jp/en/games/brotato/characters/), [brotator](https://brotator.com/characters)):
  - Bull: cannot equip weapons at all; +20 Max HP among its bonuses — [Brotato Wiki](https://brotato.wiki.spellsandguns.com/Characters). [Background: it damages by exploding when hit.]
  - Pacifist: earns materials and XP for each *living* enemy at wave end; -100% damage — [same](https://brotato.wiki.spellsandguns.com/Characters). Reverses the goal.
  - One Armed: one weapon only, +200% attack speed, damage modifiers +100%.
  - Multitasker: up to 12 weapons, but -5% damage for each.
  - Loud: +30% damage, +50% enemies, harvesting falls each wave.
  - Jack: 70% fewer enemies, +175% enemy health, +125% damage to bosses and elites (numbers vary by patch) — [Jack page](https://brotato.wiki.spellsandguns.com/Jack).
- **Slay the Spire.** Giovannetti (2018): the third character would play very differently from both others, and complexity rises character by character because players already have many hours. "Adding new characters makes more sense than adding new cards and diluting strategies" — [PC Gamer](https://www.pcgamer.com/slay-the-spire-designer-discusses-new-characters-and-card-game-inspirations/).
- For the sequel 100–200 cards were considered per character and cut to about 60: an "incredibly destructive process" — [PC Gamer via Yahoo](https://tech.yahoo.com/gaming/articles/kind-youre-butcher-hundreds-slay-205312027.html).
- **Hades.** Kasavin likes weapon aspects because they change playstyle and look distinct — [GameRant](https://gamerant.com/hades-interview-early-access-release-dlc-covid/). Amir Rao: weapons were not all meant to be equal; a resource bonus (Dark Thirst) nudges players to switch — [PC Gamer](https://www.pcgamer.com/a-journey-through-early-access-helped-make-hades-a-masterpiece/).
- **Backpack Battles.** Four classes at launch, five subclasses each, with class-only recipes — [PCGamesN](https://www.pcgamesn.com/backpack-battles/steam-early-access), [Pro Game Guides](https://progameguides.com/backpack-battles/all-recipes-in-backpack-battles/).
- **Balatro decks** change one starting rule: Plasma balances Chips and Mult but doubles the target — [BalatroHQ](https://balatrohq.com/guides/all-decks/).
- **Usage data:** Slay the Spire 2's characters are played in almost equal shares, slightly favouring the first two unlocked — [Neowsletter, May 2026](https://www.megacrit.com/news/2026-5-22-neowsletter-issue-22/).

### Inferences
- "Different neighbour shape" is already the right kind of difference (Plasma-like, one rule). What is missing is the painful half and a private toy: give each character one ban and two or three fusions nobody else can make (Backpack Battles).
- Cheap extra characters by rule only: one tool, double strength (One Armed); wins by lasting, not damage (Pacifist); all nine cells full but each weaker (Multitasker).
- A rotating "today this guardian earns more" bonus is a mild, proven-in-Hades way to spread use.

### Gaps
- No interview with Brotato's developer on character design was found. No statement on Backpack Battles class design.

## 5. Randomness and fairness: how is luck controlled, and what replaces it?

### Takeaway
Almost every hit in this family uses random offers, softened by choose-one, reroll, hold and steer tools. Well-regarded versions without random *offers* exist mostly as modes (fixed challenges, puzzle packs, seeds) or neighbours (deterministic puzzle games), not as a hit build game on its own. No fully open-information build auto-battler with proven success was found.

### Cited Findings

| Control | Example | Source |
|---|---|---|
| Reroll | Backpack Battles: 1 gold each | [Backpack Battles DB](https://backpackbattles.wiki/guides/shop-rarity-odds-by-round) |
| Hold | Super Auto Pets: freeze any number of shop items through rolls and rounds; Backpack Battles: reserve an item | [SAP Wiki](https://superautopets.wiki.gg/wiki/The_Basics), [BB fandom](https://backpack-battles.fandom.com/wiki/Game_Mechanics) |
| Guarantee | Backpack Battles round 1: two sale slots always | [Backpack Battles DB](https://backpackbattles.wiki/guides/shop-rarity-odds-by-round) |
| Published odds | Backpack Battles shows rarity chances by round | [BB Wiki](https://backpackbattles.wiki.gg/wiki/Rarity) |
| Steer the source | Hades keepsake: next boon from a chosen god | [GameRant](https://gamerant.com/hades-best-duo-boons-guide/) |
| Remove from pool | Vampire Survivors: banish | [VS Wiki](https://vampire.survivors.wiki/w/Evolution) |
| Known pool | Super Auto Pets static packs vs Weekly Pack mixed by a "synergy-minded randomizer" | [SAP Wiki](https://superautopets.wiki.gg/wiki/The_Basics) |
| Same luck for all | Daily climb and seeds | section 3 |

- **Complaints persist despite controls:** a Backpack Battles thread is titled "Shop RNG is horrible" — [Steam](https://steamcommunity.com/app/2427700/discussions/0/3882724699534218662/). Riot added extra rerolls to TFT's Hero Augments to reduce the punishment for bad luck — [win.gg](https://win.gg/news/huge-hero-augment-changes-address-player-concerns/).
- **Case for some variance:** one analyst argues augments are fun "precisely because they create variance" — [steffnstuff](https://steffnstuff.com/posts/shallow-dip-statistically-significant/) (opinion).
- **Versions without random offers:**
  - Monster Train 2 Dimensional Challenges and Balatro challenges fix the *setup* (section 3); offers inside may still vary.
  - Desktop Dungeons: single-screen, about 10-minute dungeons, fights with fixed values, unexplored tiles as the healing resource, 21 classes — [Thinky Games](https://thinkygames.com/games/desktop-dungeons/), [App Store](https://apps.apple.com/us/app/desktop-dungeons/id979917622). Dungeons are randomly generated; Thinky Games lists some chance.
  - Day of the Shell: called a tactical roguelike with complete determinism; Lonestar: mostly deterministic engine building with some dice — [Quarter to Three forum](https://forum.quartertothree.com/t/recommend-me-a-tactical-puzzle-roguelike-on-the-steam-deck/165100) (player posts).
- **Random vs hidden is a separate choice.** Balatro hides the score preview on purpose. LocalThunk argued that with a preview players would just click through options; the critic reads the effect as quicker play and suspense — [GMTK](https://gmtk.substack.com/p/balatros-cursed-design-problem).

### Inferences
- If offers must stay luck-free, variety can come from five places: opponent order and rules, character, ladder rung, a fixed themed gift set per chapter, and a hand-checked daily. The daily matters most because everyone's identical set turns "luck" into "today's puzzle".
- **Visible pool draft** is an untested but fitting hybrid: show e.g. 12 gifts at the start, take one before each of six fights, and whatever is taken is gone. All information open, still different each run if the 12 change by chapter or day. No successful game using exactly this was found.
- Balatro's lesson for an open-information game: keep the *odds* open but let the *total* unfold. Show which cells react; do not show the final damage number before the fight. This conflicts with the user's wish for a visible DPS figure only if shown beforehand; showing it live and afterwards satisfies both.

### Gaps
- No source on lock or reroll prices in Brotato. No commercial comparison of random vs fixed offers.

## 6. Feedback and "juice": how does a combination feel big?

### Takeaway
Count it step by step, raise the pitch with each step, speed up, and put one over-the-top moment on the rarest event. The only strong developer statement found is Galante's on the Vampire Survivors chest; Balatro's audio detail comes from reviewers.

### Cited Findings
- **Vampire Survivors.** Galante: "I put a lot of work into making a super rewarding and over-the-top treasure chest animation that matches a catchy little sound. That's how the Vampire Survivors treasure chest was born" — surfaced from developer interviews, most likely [80.lv](https://80.lv/articles/vampire-survivors-developer-on-its-design-sudden-success). His gambling-industry background influenced mainly the chest, not the overall design — [Game Developer](https://www.gamedeveloper.com/design/vampire-survivors-development-sounds-like-an-open-source-fueled-fever-dream).
- **Balatro, sound.** Every tally has a quick ding that gets "higher in pitch and faster the more you score" — [Load Last Save](https://loadlastsave.substack.com/p/balatro-review); praised as excellent with only a handful of sounds — review results incl. [Turn Based Lovers](https://turnbasedlovers.com/review/balatro-a-poker-roguelite-impressions/).
- **Balatro, stacking.** Flames build over the multiplier and sounds layer — [errorandexp](https://errorandexp.substack.com/p/unpacking-balatros-addicting-game). Cards overshoot and settle; animation, particles, sound and screen effects back each scoring event: "Strip Balatro's animations and sounds and you have a calculator" — [Blake Crosley](https://blakecrosley.com/guides/design/balatro).
- **Ballionaire.** Brian Long: "let's just make the numbers go up and see what happens"; he chose inflated base numbers because Luck Be a Landlord's small starting numbers are hard to design around — [Probably Designed](https://my.playful.work/probably-designed-luck-be-a-ballionaire/).
- **Speed option.** He is Coming lets the player skip the fight animation with one key — [gamerblurb](https://gamerblurb.com/articles/he-is-coming-game-guide-tips).

### Inferences
- Recipe for a grid: cells fire one at a time in reading order; each reaction adds to a large running number; pitch steps up per link in the chain; the last link gets a pause, a flash and the combination's NAME on screen. This also teaches: the player sees which cell contributed.
- Put the largest effect on first-time fusions, and give shields and slows their own counters ("blocked 40"), so non-damage tools read as useful.
- Start numbers in tens, not ones, so small bonuses are visible.

### Gaps
- No developer statement on Balatro's pitch. Nothing useful on Peglin's feedback.

## 7. Retention evidence: which of these systems actually drive replay?

### Takeaway
Evidence is mostly indirect: playtime, achievement rates and self-reports. No source isolates one system. The firm facts: large numbers keep playing games with these stacks, top difficulty is reached by roughly 5–20% depending on the sample, and losing three runs in four is normal in the genre's leader.

### Cited Findings
- **Slay the Spire 2 (official, May 2026).** About 240 million runs, 60.5 million wins: 25% overall. Ascension 0 win rate 16% (9% in the first game); at Ascension 10 about 17% (3% at A20 in the first game) — [Neowsletter 22](https://www.megacrit.com/news/2026-5-22-neowsletter-issue-22/), [Steam version](https://steamcommunity.com/games/2868840/announcements/detail/701016542742053856).
- **Slay the Spire 1.** Reached Ascension 20: 9.7% on [Steam Hunters](https://steamhunters.com/apps/646570/achievements) (tracker users, skewed to keen players); 6.7% on an [old Steam snapshot](https://steamcommunity.com/stats/646570/achievements).
- **Balatro.** Won at Gold Stake: from 6.9% ([Steam scrape](https://steamcommunity.com/stats/2379780/achievements)) to 21.5% ([Steam Hunters](https://steamhunters.com/apps/2379780/achievements)). Gold stake with every deck: about 0.8–4.7%. Samples and dates differ; treat as a range.
- **Guildrun demo (July 2026), a no-timer, no-PvP PvE auto-battler roguelite.** Over 275,000 players in about 10 days, median playtime 3 h 55 min, 25% above 10 hours — [GameDiscoverCo](https://newsletter.gamediscover.co/p/how-guildrun-genre-mashed-its-way). The demo already had 25 unlockable heroes, 300+ relics, eight difficulty levels and an endless mode; 91% positive of 1,179 reviews at that snapshot — [Steam](https://store.steampowered.com/app/4425970/Guildrun_Demo/?snr=1_4_4__tab-TrendingFree). Best current evidence that this genre mix has demand without PvP.
- **Backpack Battles (2024).** About 640–650 thousand sold in the first month; 48% China, 11% Japan; many buyers came from the demo — [WN Hub](https://wnhub.io/news/investment/item-43352), [GameDiscoverCo](https://newsletter.gamediscover.co/p/how-backpack-battles-sold-650k-copies).
- **Slay the Spire's method.** Two key numbers: how often an item is picked when offered, and how often it is in winning decks. "We had three graphs; now we have at least 90." And: "Numbers are really useful but they're not telling us how things feel" — [GitHub digest](https://github.com/unicorn-plugins/arcana/blob/main/resources/references/external/balance-designer/slay_the_spire_balance_analysis.md) **[opened, secondary]**; [GDC Vault listing](https://www.gdcvault.com/play/1025731/-Slay-the-Spire-Metrics).
- **Permanent power vs skill.** A small thesis (ten hours of play, comparative analysis) finds permanent power growth motivates sooner but hides the player's improvement; minimal growth gives a stronger sense of achievement — [Diva-portal](https://his.diva-portal.org/smash/get/diva2:2072480/FULLTEXT01.pdf).
- **LocalThunk's signal** that Balatro was special: a friend had quietly played 20–40 hours — [PC Gamer](https://www.pcgamer.com/games/roguelike/localthunk-had-made-hobby-games-in-the-past-but-realized-balatro-was-something-special-when-a-friend-revealed-he-had-played-it-for-20-30-or-40-hours/).

### Inferences
- **Recommended order of additions** (judgement, from fit and cost):
  1. Named fusions with an always-visible recipe book, plus chain counting with rising pitch. Fixes "not intuitive" and "what does this tool do".
  2. One-sentence opponent rules, all six shown at run start.
  3. Gifts that change a grid rule and cost something.
  4. Character bans and private fusions.
  5. Five-step ladder plus per-character marks that ask for a way of winning.
  6. A daily fixed run with a shared result.
  7. Opt-in harder fights for a better gift.
- Unlock *breadth* (new tools, characters, rules), not raw power, so wins still mean skill.
- From day one record pick rate and win-with rate per gift and per fusion; it needs no more than a log line.
- PC players tolerate losing 75% of runs. A casual phone audience may not; this figure should not be copied as a target.

### Gaps
- No source links daily runs, unlocks or ladders causally to retention. Two articles claiming exact effects looked unreliable and were left out, as was a "44.5 hours median roguelite playtime" figure with no method.
- Nearly all evidence is PC/Steam; mobile free-to-play retention for these systems was not found.
- To verify key quotes, open first: Neowsletter 22 and 29, the Cobalt Core article, the GMTK piece, the 80.lv interview, and the Guildrun analysis.
