# Casual-puzzle stickiness mechanisms and fair alternatives

**How to read the evidence.** Direct page fetching was blocked by this session's network settings (Columbia, PMC/NCBI, MoFo and The Star all failed), so every finding below comes from search-result extracts, not full-text reading. Titles, main findings and numbers were visible in the extracts; methods sections, full tables and legal texts were not checked. Labels:
- **[STUDY]** peer-reviewed or formal research
- **[INDUSTRY]** designer talk, analyst or vendor claim; often plausible, rarely controlled
- **[PLAYER]** reviews and forum posts; shows perception, not what the code does
- **[ALLEGATION]** claim about a company's conduct, unproven
- **[POLICY]** law, regulator or commentary on it

## Q1. Which mechanisms drive compulsion in casual puzzles, and how strong is the evidence?

### Takeaway
The best-supported levers are near-misses, skill-matched challenge, the urge to resume unfinished tasks, progress toward a near goal, and feedback tied to real success. Streaks, paid continues and "ASMR" are widely used, but the evidence found for them is mostly commentary. Two popular beliefs are weaker than folklore says: the Zeigarnik *memory* effect, and "more juice is always better".

### Cited Findings

**Near-miss ("so close")**
- [STUDY, 2016] 60 avid Candy Crush players played 30 minutes with heart rate, skin conductance and self-report recorded. Near-misses were more arousing than ordinary losses, were rated the *most frustrating* outcome, and produced the *strongest urge to continue* of any outcome. — [Larche, Musielak & Dixon, J. Gambling Studies](https://link.springer.com/article/10.1007/s10899-016-9633-7); [PMC copy](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5445157/)
- The same study's authors suggest near-misses may contribute to playing longer than intended. It measures urge, not long-term retention. — [same](https://link.springer.com/article/10.1007/s10899-016-9633-7)
- [INDUSTRY] A LiveOps newsletter credits Royal Match's "almost wins" for return play. — [This Week in LiveOps](https://thisweekinliveops.substack.com/p/how-royal-match-uses-almost-wins)
- [INDUSTRY, vendor estimate] Playliner claims Royal Match has 2x more "near loss moments" than Candy Crush Saga. — [Playliner](https://www.linkedin.com/pulse/difficulty-affects-engagement-revenue-match-3-games-playliner)

**Flow / matched difficulty**
- [STUDY, c. 2020] 60 Candy Crush players played at their own level, too easy, and too hard. Easy games gave the least flow; matched and hard games gave comparable flow, although hard games were far more frustrating. Flow and arousal together increased the urge to continue. — [Larche & Dixon](https://pmc.ncbi.nlm.nih.gov/articles/PMC8943660)
- [STUDY, 2021 press summary] Related Waterloo work: balanced, challenging play gave more flow, more arousal, less boredom and a stronger urge to continue; it also warns that play to escape boredom can become harmful for some. — [ScienceDaily](https://www.sciencedaily.com/releases/2021/07/210721102333.htm)
- [STUDY, 2017] "Is Difficulty Overrated?" (CHI): letting players choose difficulty did not raise motivation at moderate difficulty as expected; moderate novelty maximised engagement; novelty and suspense matter alongside difficulty. Educational games, not commercial puzzles. — [CMU HCII](https://hcii.cmu.edu/news/chi-preview-researchers-hcii-believe-difficulty-can-be-overrated-games); [paper record](https://researchr.org/publication/LomasKPSPF17)

**Difficulty curve / sawtooth**
- [STUDY, 2020] Angry Birds Dream Blast, 95,266 players: per-level churn (gone 7+ days after trying a level) correlated with level difficulty (reported Spearman r = -0.586). — [Predicting Game Difficulty and Churn Without Players](https://arxiv.org/pdf/2008.12937)
- [STUDY, preprint, Nov 2026, not verified] A match-3 model with per-attempt churn finds over-challenge raises churn faster than under-challenge, with lowest churn at mid difficulty. — [arXiv 2611.31431](https://arxiv.org/html/2611.31431)
- [INDUSTRY] King: a much-too-hard level became its highest-converting and highest-earning level *and* the one causing the most churn. "If you make the level harder, the probability that more people churn goes up." — [mobilegamer.biz](https://mobilegamer.biz/how-king-defines-a-good-candy-crush-saga-level-and-why-it-constantly-prunes-the-bad-ones/)
- [INDUSTRY] King also found that very hard levels should be very short, and that harder, more "puzzly" skill-based levels were the type players found *least* engaging. — [mobilegamer.biz](https://mobilegamer.biz/how-king-defines-a-good-candy-crush-saga-level-and-why-it-constantly-prunes-the-bad-ones/)
- [INDUSTRY, anonymous, unverified] A 2026 report says the timing of the first difficulty peak matters more than average difficulty, with the top 3 games by revenue per download peaking at levels 29–40. — [Casual Puzzle Intelligence Report](https://casual-report.tiiny.site/)

**Unfinished tasks (Zeigarnik / Ovsiankina)**
- [STUDY, 2025 meta-analysis] No general *memory* advantage for unfinished tasks (Zeigarnik), but a general tendency to *resume* them (Ovsiankina). — [Ghibellini & Meier, Humanities & Social Sciences Communications](https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html)
- A secondary summary gives d = 0.15 for the memory effect and about a 67% resumption rate; check against the paper. — [Wikipedia: Zeigarnik effect](https://www.wikiwand.com/en/articles/Zeigarnik_effect), [Ovsiankina effect](https://en.wikipedia.org/wiki/Ovsiankina_effect) (search extract did not say which page held which figure)

**Goal gradient / endowed progress**
- [STUDY, 2006] People given a head start toward a goal persist more: 34% vs 19% completion for car-wash loyalty cards. — [Nunes & Drèze](https://msbfile03.usc.edu/digitalmeasures/jnunes/intellcont/Endowed%20Progress%20Effect-1.pdf); figures via [Wikipedia: Goal pursuit](https://en.wikipedia.org/wiki/Goal_pursuit)
- [STUDY, 2006] Effort accelerates near a reward (café cards, music-rating site), even with illusory progress. — [Kivetz, Urminsky & Zheng](https://business.columbia.edu/faculty/research/goal-gradient-hypothesis-resurrected-purchase-acceleration-illusionary-goal)
- [STUDY] Effort drops right after a goal is reached (contribution platforms). — [Paderborn](https://digital.ub.uni-paderborn.de/hs/download/pdf/2513309)

**Juice / feedback**
- [STUDY, CHI 2024, pre-registered, N = 1,699] The abstract supports competence theory, names uncertain success as an underrated moment-to-moment driver, and treats legible action–outcome links and graded success as preconditions of good low-level feel. — [Kao, Ballou, Gerling, Breitsohl & Deterding](https://spiral.imperial.ac.uk/entities/publication/253c32f5-d124-4a23-88b5-9aaaf114608d)
- A secondary summary of that paper says feedback tied to in-game success raised enjoyment, while excessive amplification *lowered* felt competence. It also says curiosity did not mediate the effect, which conflicts with the abstract. — [University XP](https://www.universityxp.com/research/2026/7/19/how-does-juicy-game-feedback-motivate-testing-curiosity-competence-and-effectance)
- [STUDY, 2016] A tile-matching game (46 participants) showed no significant juicy vs non-juicy difference. — cited in [this paper](https://publikationen.bibliothek.kit.edu/1000171104/152952099) (the exact citing document among several search hits was not confirmed)

**Cleaning / tidying satisfaction**
- [STUDY] PowerWash Simulator, 8,500+ players: 72% reported a mood uplift, mostly within 15 minutes. The authors stress there was no control condition and warn against generalising. The developer collaborated. — [New Atlas](https://newatlas.com/mental-health/power-wash-video-game-improved-moods); [GIGAZINE](https://gigazine.net/gsc_news/en/20240930-powerwash-simulator-positive-changes)
- [INDUSTRY commentary] The appeal is attributed to crystal-clear targets and immediate feedback. — [Digitec](https://www.digitec.ch/en/page/powerwash-simulator-and-many-more-why-we-like-boring-busywork-in-our-games-40050)

**Streaks, loss aversion, sunk cost**
- [INDUSTRY] Naavik: Royal Match took streak-based loss aversion from Lily's Garden and added Butler's Gift; KPI impact cannot be isolated because it shipped at launch. — [Naavik](https://naavik.co/deep-dives/royal-match/)
- [OPINION] Players pay to protect the streak and earned bonuses, not the level itself. — [Medium](https://medium.com/cognitive-neuroeconomics/how-royal-match-monetize-through-loss-aversion-ad0d7a646ea7)
- [STUDY] Recent experiments support a sunk-cost effect of moderate size, while calling it empirically "elusive". — [Warwick](https://wrap.warwick.ac.uk/id/eprint/195437/1/1-s2.0-S016726812500469X-main.pdf)

**Core loop / session depth**
- [INDUSTRY] Pixel Flow: one analysis reports close to an hour a day over about ten sessions. — [Gamota](https://gamota.com/en_GB/gamota-lab/pixel-flow-and-the-180-million-run-rate-why-a-simple-game-makes-500k-a-day/) (attribution among the search hits is probable, not confirmed)
- [PLAYER, aggregated] 58% of Pixel Flow's positive reviews call it addictive; "satisfying" recurs; it makes you think "without being punishing". — [Glotier](https://glotier.com/games/pixel-flow)

### Inferences
Evidence strength, my judgement:

| Mechanism | Evidence found | Honest version |
|---|---|---|
| Near-miss | Strong for urge, small lab samples | Closeness caused by the player's own choices |
| Matched challenge | Good | Short, visible peaks followed by relief |
| Resume unfinished task | Good (meta-analysis) | Half-restored picture that waits for the player |
| Goal gradient | Good outside games | True progress bar; next goal visible at once |
| Success-tied feedback | Good; excess can backfire | Effect size scales with what the player achieved |
| Cleaning satisfaction | Moderate, uncontrolled | Dirty-to-clean change in every move |
| Streaks / continues | Mostly commentary | Streak adds bonus, never confiscates |
| Variable reward | Not verified here | Vary spectacle, not fairness |

- Near-miss is double-edged: the outcome that most increases the urge to continue is also the most frustrating. If the player can name their mistake, that frustration should become "I can fix this"; if they cannot, it becomes "rigged".
- For the exorcism (액막이) theme, "cleanse/reveal" naturally combines three of the better-supported levers: visible progress, an unfinished picture, and success-tied effects.
- King's "puzzly levels are least engaging" is a direct warning: fairness should not be bought with heavy deliberation. Keep full information, but few and quick decisions.

### Gaps
- No controlled in-game data on streaks, paid continues or conversion for "+5 moves" offers.
- No study found on ASMR-style mobile puzzles, or on goal-gradient effects inside a mobile puzzle.
- Variable-ratio reward evidence and Schüll-style analysis were not searched specifically.
- The Larche & Dixon flow work appears under two journal names across sources; check the DOI before citing.

## Q2. What makes a puzzle intuitive in the first seconds?

### Takeaway
Industry sources converge on one visible rule, a goal readable from a still image, and a clear before/after state. This is practitioner consensus: no controlled study or cost-per-install data linking comprehension to performance was found.

### Cited Findings
- [INDUSTRY] Hybrid-casual target: mechanic learned within 10 seconds, and core gameplay that reads in a 6-second video. The ad creative and the first session act as one hook. — [GameGrowthAdvisor, Apr 2026](https://gamegrowthadvisor.com/blog/2026-04-16-hybrid-casual-game-design-strategy-2026/); [NetMarvel](https://www.netmarvel.com/en/news/1657.html)
- [INDUSTRY] Puzzles about dismantling an image create an "immediately readable before/after state", which works well in playable and video ads. — [Gamedesign Gazette, 2026](https://gamedesign-gazette.com/last-week-in-games/rewind-week-41-26/)
- [INDUSTRY] Jigsaw-type ads open on a blank board with faint outlines so the mechanic is instantly understandable; tile-match ads aim to show anyone can start within seconds and stress relaxation over tension. — [GameAnalytics](https://www.gameanalytics.com/blog/ad-creative-ideas-to-take-your-puzzle-game-campaigns-to-the-next-level)
- Arrows – Puzzle Escape is a one-rule design: an arrow leaves only if its path is clear, and each removal opens new lines. — [Card and Puzzle guide](https://cardandpuzzle.com/arrows/guide/)
- [INDUSTRY] Its spread is attributed to minimalist 2D art, a single logic, lower strategic demands and lower mistake cost than car-jam puzzles. — [Baidu Baike](https://baike.baidu.com/en/item/Arrows%20%E2%80%93%20Puzzle%20Escape/3398948)
- Scale: 122.3m downloads 1 Jan–23 Dec 2026, seventh most-downloaded game of the year. — [Masters in Gaming](http://mastersingaming.com/2026/12/24/the-most-downloaded-mobile-games-of-2026/)
- Pixel Flow: launch a pig, it shoots cubes of its own colour, conveyor capacity is limited. — [App Store](https://apps.apple.com/app/6751056652)
- [INDUSTRY] Its surface is easy to read and copy; the balance of tension, speed, readability and satisfaction is not. — [Deconstructor of Fun, Feb 2026](https://www.deconstructoroffun.com/blog/2026/2/13/pixel-flow-the-publishers-dream)

### Inferences
- Practical test: show a still for 3 seconds; a stranger should be able to say what is wrong, what to tap, and what winning looks like.
- Colour matching, clearing a path and wiping dirt need no explanation. Abstract talisman multipliers do. Any talisman effect should be visible on the board (e.g. a line of fire cleaning a row) rather than a number.
- One verb (tap) with a handful of candidate moves is the common shape of these hits.

### Gaps
- No interviews found from Rollic, Voodoo or Supersonic; no CPI-by-readability numbers; no measured "choices per move" for hits.

## Q3. How do top games engineer near-wins and difficulty, and what do players resent?

### Takeaway
Data-driven tuning per level is openly acknowledged. Covert per-player manipulation is mostly alleged; the strongest allegation (Block Blast, Oct 2026) rests on one developer's code reading. In the reviews found, what players resent is losing without a cause they could see or learn from.

### Cited Findings

**Acknowledged practice**
- King measures levels by combining "time to abandon" and "time to pass", and prunes bad ones. — [mobilegamer.biz](https://mobilegamer.biz/how-king-defines-a-good-candy-crush-saga-level-and-why-it-constantly-prunes-the-bad-ones/)
- King reported over 60,000 level tweaks, using interviews and focus groups as well as data. — [GamesBeat](https://gamesbeat.com/why-king-is-leaning-into-qualitative-data-to-inform-candy-crushs-live-service-evolution/)
- Is Candy Crush individually rigged? King's Tommy Palm denied it, saying difficulty is random and equal for all. — [GamesBrief, 2014](https://www.gamesbrief.com/2014/02/if-king-fixes-candy-crush-saga-to-make-you-pay-more-based-on-your-behaviour-they-are-going-to-prison). King is also reported to break players into skill profiles and weight level difficulty with that data; the extract does not show whether that is live per-player adjustment. (Source among the King articles above; exact page not confirmed.)
- Hungry Studio (Block Blast) says it ran over 10,000 A/B tests in a year, 300+ in parallel daily, at 70M daily users. — [BusinessWire, Jan 2026](https://www.businesswire.com/news/home/20260108572322/en/Block-Blast-Scales-to-70M-DAU-as-Hungry-Studio-Runs-Over-10000-Experiments-in-a-Single-Year)
- [INDUSTRY advice] Wins with many moves left "shouldn't happen often" on difficult levels. — [Gamigion](https://www.gamigion.com/match-3-level-design-principles/)

**Block Blast [ALLEGATION]**
- Developer Ayomide Omolewa ("Ayoships") decompiled the game and says a rule he describes as "Reward High Value Ad Harvest Trait" can trigger a "death algorithm" that deals pieces that cannot fit, then offers a revive ad. Reported conditions: the player finishes rewarded ads, a high-value ad is loaded, and the player has passed their high score. Players below their high score reportedly get easier pieces. — [Inc.](https://www.inc.com/jelinda-montes/is-block-blast-rigged-a-developer-decompiled-the-viral-game-to-find-out/91419957); [The Star, 28 Oct 2026](https://www.thestar.com.my/tech/tech-news/2026/10/28/is-block-blast-rigged-a-developer-decompiled-the-viral-game-to-find-out)
- Reported tests include how many minutes in to deal a lethal combination to prompt a revive-ad click. — [The Star](https://www.thestar.com.my/tech/tech-news/2026/10/28/is-block-blast-rigged-a-developer-decompiled-the-viral-game-to-find-out)
- He also says players are scored on phone model, location and past ad behaviour. — [TechRadar, Oct 2026](https://www.techradar.com/pro/the-dark-side-of-free-mobile-games-how-developers-reverse-engineer-your-patience-to-milk-ad-revenue)
- Limits: how often it fires and for whom is not established. — [Mezha](https://mezha.net/eng/news/mezha-d2153a8745538b800d77853d_how_block_blast/). One blog judged the code "very likely genuine". — [Acid Alchamy](https://acidalchamy.com/blog/block-blast-ad-harvest-fact-check). Hungry Studio did not reply to a request for comment. — [The Star](https://www.thestar.com.my/tech/tech-news/2026/10/28/is-block-blast-rigged-a-developer-decompiled-the-viral-game-to-find-out)

**What players detect and resent [PLAYER]**
- *Hidden information:* Magic Sort reviewers call mystery colours "100% luck" and "pure trial and error". — [JustUseApp](https://justuseapp.com/en/app/6499209744/magic-sort/reviews)
- *Reshuffle on retry:* because colours re-randomise each attempt, "you have no way of learning from your mistakes". — [JustUseApp](https://justuseapp.com/en/app/6499209744/magic-sort/reviews)
- *Impossible deals:* Pocket Sort, "9 out of 10 dealings … absolutely impossible" past about level 119. — [Google Play](https://play.google.com/store/apps/details?id=com.pocket.sort.coin.puzzle.game&hl=en_US). Nut Sort Blast, a level 3 a solver called unsolvable. — [Google Play](https://play.google.com/store/apps/details?id=com.tatemgames.nutsort&amp%3Bhl=pt_BR)
- *Harder after paying [ALLEGATION]:* claimed for Royal Match by individual writers. — [Medium](https://lasuzanne.medium.com/the-con-game-that-is-royal-match-8549929fa771). A complaint page quotes a support reply saying levels use preset logic, not real-time rigging. — [Sikayetvar](https://www.sikayetvar.com/en/royal-match-us/royal-match-suddenly-got-much-harder-overnight-is-this-normal-or-tied-to-player-behavior-q-33662)
- *Ads:* the main complaint for Pixel Flow, even from fans. — [Glotier](https://glotier.com/games/pixel-flow). Arrows reviewers report ads after nearly every level past about level 75, and that paid removal leaves some ads. — [GameBrain](https://gamebrain.co/game/arrows-puzzle-escape)
- *Input errors that cost lives:* accidental taps in Arrows. — [GameBrain](https://gamebrain.co/game/arrows-puzzle-escape)

### Inferences
- The unfairness triggers reduce to four: I could not see it; I could not have avoided it; I cannot learn from it; you profited from it. The last turns suspicion into anger, as the revive-ad story shows.
- Even fair randomness is likely to be read as rigged when a loss is followed by an ad or purchase offer. Separating the loss moment from selling is a design choice, not only an ethical one.

### Gaps
- No reliable explanation from Dream Games of how "hard/super hard" labels are assigned, nor data on their effect.
- Reddit threads were not reachable through search. No Pixel Flow evidence of hidden manipulation was found.

## Q4. Which fair alternatives preserve tension, and do they retain players?

### Takeaway
The strongest evidence is that easing difficulty for struggling players raises retention *and* long-run revenue. Full determinism has a major commercial example in Pixel Flow. For undo, hints, error budgets and visible labels, there is practice and opinion but no public retention test found.

### Cited Findings
- [STUDY, 2025, randomised field experiment] About 300,000 players over 12 weeks, targeting players at risk of leaving. Lowering difficulty raised engagement and retention. It reduced immediate purchases but increased long-run spending. Effects were stronger for players inclined to make progress. — [Ascarza, Netzer & Runge, IJRM 42(4)](https://ideas.repec.org/a/eee/ijrema/v42y2025i4p975-995.html); [Columbia PDF](https://business.columbia.edu/sites/default/files-efs/citation_file_upload/Personalized_games.pdf); [brief](https://business.columbia.edu/research-brief/digital-future/easier-games-more-revenue)
- [INDUSTRY] Pixel Flow is described as "fully deterministic": boards do not change, and failure means the sequence or timing was wrong. The author credits higher decision density and more active loop time, while noting early retention "isn't spectacular" and deterministic games do not always scale as wide as random ones. — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/2026/2/13/pixel-flow-the-publishers-dream); [Inside Pixel Flow's Success](https://www.deconstructoroffun.com/blog/pixel-flow-and-the-rise-of-sort-puzzles)
- Commercial proof and its limit: about $5M/week in in-app purchases when Scopely's deal closed in Feb 2026, but Naavik later says it is already declining. — [Naavik](https://naavik.co/digest/dissecting-scopelys-mobile-empire/); [Naavik playbook](https://naavik.substack.com/p/turkeys-mobile-puzzle-portfolio-playbook)
- The limited waiting tray is called the "real product innovation" behind its tension. — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/pixel-flow-and-the-rise-of-sort-puzzles)
- *Error budget:* Arrows guide: three hearts, lost only on blocked taps; removing an arrow "only ever opens the board up", so correct play does not create a dead end. — [Card and Puzzle](https://cardandpuzzle.com/arrows/guide/). The listing advertises no timer. — [App Store](https://apps.apple.com/us/app/-/id6748397500)
- Arrows' weak spot: critics cite little late-stage variation and repetition. — [Baidu Baike](https://baike.baidu.com/en/item/Arrows%20%E2%80%93%20Puzzle%20Escape/3398948)
- *Undo:* a developer who limited undo later said it mostly made the game more stressful. — [Electron Dance](https://www.electrondance.com/?p=16930)
- *Repeatable levels:* some Loop Sort players report winning without boosters by repeating until they find the right order. — [City Park Games](https://www.cityparkgames.com/games/loop-sort)
- *Skip button:* King says players do not want level skip, even when stuck. — [mobilegamer.biz](https://mobilegamer.biz/how-king-defines-a-good-candy-crush-saga-level-and-why-it-constantly-prunes-the-bad-ones/) (probable page among King coverage)
- *Streak shield:* a one-use shield is proposed because a loss at 6 of 7 is a common rage-quit moment (proposal, no outcome data). — [GitHub design note](https://github.com/Sabin78910/prism-pop-game/issues/25)
- *Seeds:* Balatro's randomness is pseudo-random and reproducible from a seed. — [code analysis](https://rennsax.github.io/posts/balatro-pseudorandom). Players still *feel* unlucky, and the developer publicly vouched for the odds. — [GamesRadar](https://gamesradar.com/games/roguelike/balatro-maker-promises-that-the-dodgiest-odds-in-the-hit-roguelike-arent-deceiving-you)

### Inferences
Swap table for the redesign (my synthesis):

| Unfair lever | Fair replacement that keeps the tension |
|---|---|
| Hidden colours / contents | Everything visible; difficulty from order and limited slots |
| Reshuffle on retry | Same board every retry, so each attempt teaches |
| Rigged or lethal deals | Every level solver-verified before release |
| Engineered near-miss | Tight slots; on a loss, show "2 left" and the move that caused it |
| Paid revive after a loss | Free rewind of a few moves, limited per level |
| Secret difficulty changes | Announced help after repeated fails ("a spirit lends a hand") |
| Streak wiped out | Streak drops one step, or has a shield |
| Surprise spike | Label the hard level; keep it short; follow with an easy one |

- The Columbia result covers *easing*, not hardening. Announced, one-directional help keeps the benefit without the manipulation charge. That disclosure does not weaken the effect is my assumption, not a finding.
- Best-fit template: Pixel Flow's limited tray plus Arrows' "moves only open the board" and small error budget. This gives rising pressure, an instantly readable rule, and losses the player can explain.
- Both templates share a repetition problem. A modifier layer the player chooses (talismans) could supply novelty, provided each effect is visible on the board.

### Gaps
- Exact effect sizes in the Columbia paper were not visible, and its game genre was not confirmed as a puzzle. A write-up of a "+3 percentage point D30" DDA test appeared in search, but its link to a named source could not be confirmed.
- No public retention data for undo, hints, visible labels, error budgets or solver-verified claims. No D1/D7/D30 data for Arrows.

## Q5. What are the regulatory limits and backlash risks?

### Takeaway
Law has so far targeted purchases, odds and interfaces, not puzzle difficulty. That may shift: the EU's November 2026 Digital Fairness Act proposal reaches engagement features such as streaks and, according to one law firm, near-miss effects. It is a proposal, not law.

### Cited Findings

**EU [POLICY]**
- The Commission adopted the Digital Fairness Act (DFA) proposal on 11 Nov 2026. — [Lewis Silkin](https://www.lewissilkin.com/insights/2026/11/12/come-on-now-play-fair-what-the-digital-fairness-act-means-for-video-games-102o9e6); [MoFo, Dec 2026](https://www.mofo.com/resources/insights/261217-game-changer-eu-digital-fairness-act)
- All players, adults included, would be able to switch off compulsive-use features: daily streaks, rewards that penalise not playing, FOMO events, autoplay, engagement notifications. — [HCR Law](https://www.hcrlaw.com/news-and-insights/what-the-proposed-eu-digital-fairness-act-means-for-game-development/); [Harbottle & Lewis](https://www.harbottle.com/the-eus-next-big-shake-up-for-video-games-inside-the-digital-fairness-act/)
- *Near-miss is unsettled:* Taylor Wessing lists near-miss effects among mechanics "banned or restricted, especially for minors". — [Taylor Wessing, Oct 2026](https://www.taylorwessing.com/en/insights-and-events/insights/2026/10/eu-digital-fairness-act-dark-patterns-and-addictive-designs) (dated before adoption, so possibly based on a draft). Other summaries do not name it. — [Lexology](https://www.lexology.com/library/detail.aspx?g=93a63212-5b2a-4607-8441-237af9b3d9e0)
- Paid loot boxes barred for under-18s; dark patterns covered by a blacklist of 10 practices. — [Harbottle & Lewis](https://www.harbottle.com/the-eus-next-big-shake-up-for-video-games-inside-the-digital-fairness-act/); [Massively OP](https://massivelyop.com/2026/11/11/eu-digital-fairness-act-proposes-major-regulation-on-gaming-lockboxes-subscriptions-and-dark-patterns/)
- Purchases needed to progress are also targeted. — [mobilegamer.biz](https://mobilegamer.biz/eus-draft-digital-fairness-act-takes-aim-at-loot-boxes-virtual-currencies-and-pay-to-win/)
- Trade bodies call it unworkable. — [shattered.io](https://shattered.io/digital-fairness-act-trade-bodies-unworkable-6-percent-fines-2026/)

**Korea [POLICY]**
- Dark-pattern rules in the E-Commerce Act took effect 14 Feb 2025, covering six types: hidden renewal, drip pricing, preselected options, false hierarchy, obstructing cancellation, and repeated nagging. — [Newsis](https://www.newsis.com/view/NISX20250213_0003063585)
- Penalties run from 3 to 12 months' suspension and fines of KRW 1–5 million. The KFTC issued a consolidated, non-binding guideline on 6 Oct 2026 (4 categories, 13 types). — [korea.kr](https://www.korea.kr/news/policyNewsView.do?newsId=148939436); [Shin & Kim](https://www.shinkim.com/kor/media/newsletter/3545?page=8) (which page carried which detail was not confirmed)
- Game Industry Act amendment, in force 1 Aug 2025: up to triple damages for intentional breaches of loot-box odds disclosure. — [Kim & Chang](https://www.kimchang.com/ko/insights/detail.kc?sch_section=4&idx=31242); [ZDNet Korea](https://zdnet.co.kr/view/?no=20250801144527)
- KFTC fined Nexon KRW 11.6bn (Jan 2024) for undisclosed odds cuts in MapleStory and changes in Bubble Fighter. Nexon contested it. — [Asia Economy](https://www.asiae.co.kr/en/article/2024010311500851221); [KED Global](https://www.kedglobal.com/newsView/ked202401030012)

**US and UK [POLICY]**
- FTC v. Epic: $245M order finalised March 2023 for dark-pattern charges. — [GameSpot](https://www.gamespot.com/amp-articles/epic-games-agrees-to-pay-500-million-in-fortnite-ftc-case/1100-6510151/)
- FTC v. Cognosphere (Genshin Impact), Jan 2025: $20M, and no loot-box sales to under-16s without parental consent. — [FTC](https://ftc.gov/business-guidance/blog/2025/01/level-tips-businesses-ftcs-settlement-genshin-impact-developer-hoyoverse)
- UK: the DMCC Act regime names harmful online choice architecture as an early enforcement focus. — [Linklaters](https://techinsights.linklaters.com/post/102meg4/games-and-interactive-entertainment-legal-outlook-2026)
- UK ad regulator banned two Playrix ads in 2020 for showing puzzles few players reach (about 0.03% of Homescapes users). — [gamedeveloper.com](https://www.gamedeveloper.com/business/uk-regulator-bans-misleading-i-homescapes-i-i-gardenscapes-i-pin-puzzle-ads); [Techraptor](https://Techraptor.net/gaming/news/uk-asa-upholds-misleading-pin-pulling-puzzle-ad-claims-against-playrix)

**Research on dark patterns**
- Only a small share of mobile games in a large-scale study had no reported dark patterns. — [Level Up or Game Over](https://arxiv.org/pdf/2412.05039)
- Interviews and workshops (CHI EA 2022, 16 interviews): some participants say dark patterns persist because they work. — [Aagaard et al.](https://dl.acm.org/doi/fullHtml/10.1145/3491101.3519837)

### Inferences
- Near-term legal risk for a small, fair puzzle without paid random items looks low. The features to treat carefully are punitive streaks, nagging notifications and any odds-based sale.
- "No rigging: same board for everyone, every level solvable" is a usable selling point after the Block Blast story, but only if literally true and checkable. Ads must show real gameplay.

### Gaps
- The DFA text was not read; articles, scope and timeline need checking against the Commission document.
- No rule found in any jurisdiction specifically on covert difficulty or piece-order manipulation. Absence from these searches is not proof that none exists.
- The allegations in a reported 2024 US class action over [Royal Match](https://en.wikipedia.org/wiki/Royal_Match) could not be established. Apple/Google platform policy was not researched.
