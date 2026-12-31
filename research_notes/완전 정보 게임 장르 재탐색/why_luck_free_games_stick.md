# Why luck-free, all-information games stick (or tire), and what makes a loss explainable

**How to read the evidence.** Collected 31 Dec 2026. Direct page fetching failed: four hosts (roomescapeartist.com, softwareengineeringdaily.com, gamedeveloper.com, ora.ox.ac.uk) were unreachable from this environment, and I stopped trying more. **Every finding below therefore rests on search-result extracts and summaries, not full-text reading.** Quotation marks are used only where the extract showed the words. Check any quote or number against the original before publishing it. Labels:
- **[STUDY]** formal research
- **[DESIGNER]** statement by someone who made the game
- **[INDUSTRY]** trade press, podcast, vendor
- **[OPINION]** critic, blog, forum, game's own marketing page
- **[EARLIER NOTES]** already collected in `../액막이 퍼즐 구조 재설계 리서치/stickiness_and_fairness.md`; repeated only where needed

## Q1. With no randomness, where do surprise, tension and the wish to replay come from?

### Takeaway
Three sources have formal support: seeing a solution suddenly (insight), feeling yourself improve, and having explored and then solved. The strongest single warning is a Sokoban study: enjoyment was *not* strongly predicted by level layout or solution length, but by how the player's own attempt went. Score-chasing, self-set goals and completion satisfaction are well attested by designers but not measured.

### Cited Findings

**Insight ("aha")**
- [STUDY, 2017] The aha experience has several parts, with pleasure, suddenness and certainty central. It can also accompany *wrong* solutions ("false insights"). — [Danek & Wiley, Frontiers in Psychology](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2016.02077/pdf)
- [STUDY, 2020] Pleasure ratings predicted how well insight solutions were remembered better than problem restructuring did. — [Danek & Wiley, Cognition](https://www.sciencedirect.com/science/article/abs/pii/S0010027720302304)
- These are lab problems, not commercial games.

**The attempt matters more than the level**
- [STUDY, CogSci proceedings; year not shown in extract] In Sokoban, average enjoyment was not strongly predicted by visual features (area, openness) or solution complexity (solution length, search steps). Exploration during the attempt explained significant variation, and enjoyment reflected an interaction between steps taken and whether the player solved it. Other players' ratings predicted enjoyment much better than level features. — ["What makes people think a puzzle is fun to solve?"](https://escholarship.org/uc/item/9dm448rv)
- [STUDY, preprint, 2026] Sokoban levels were rated significantly less fun than Mario levels; levels *believed* to be human-made were rated more fun. — [Playing the Imitation Game](https://arxiv.org/html/2602.14254)

**Learning progress and matched difficulty**
- [STUDY, Scientific Reports 2025] Analysis of Robozzle (a programming puzzle), Trackmania and Super Mario Maker data. In Trackmania, liking peaked at intermediate difficulty. The authors favour a learning-progress explanation, and cite earlier work in which automatic difficulty adjustment *suppressed* learning progress. — [Leveling up fun](https://pmc.ncbi.nlm.nih.gov/articles/PMC12488971/)
- [STUDY] The Oxford record of what appears to be the same work reports about 7,994 puzzle levels, and that players preferred levels matching their prior expectation of difficulty and were motivated by success. — [Oxford repository](https://ora.ox.ac.uk/objects/uuid:4fba96cf-aa02-4acb-8dde-fa5a6a85b741)
- User ratings of existing levels, so correlational.

**Failure as an ingredient**
- [STUDY, 2009, small, statistically weak: p<0.06] In Juul's prototype test, finishing without failing at all went with a *lower* rating. He concludes that failing, and feeling responsible for it, made players enjoy the game more. — [Fear of Failing?](https://jesperjuul.net/text/fearoffailing/)
- [EARLIER NOTES, STUDY] In Candy Crush (which has luck), near-misses were the most frustrating outcome *and* gave the strongest urge to continue. — [Larche et al. 2016](https://link.springer.com/article/10.1007/s10899-016-9633-7). I found no equivalent test in a deterministic game.

**Optimisation and self-set goals**
- [DESIGNER] Zachtronics games accept any working machine, then show efficiency figures so players can return and improve. — [Wikipedia: Zachtronics](https://en.wikipedia.org/wiki/Zachtronics)
- [DESIGNER] Barth on histograms: "a way to do global leaderboards that didn't suck and were less prone to cheating". — [podcast, episode 35](https://zencastr.com/z/rcNLr0J7) (attribution to this page is probable, not confirmed)
- [OPINION] Players also build for beauty, a third goal the histograms cannot measure. — [ResetEra, quoting PC Gamer](https://www.resetera.com/threads/zachlike-community-ot-zachtronics-and-friends.6737/)
- [OPINION, counter-evidence] One forum player found any solution "trivial" and optimising "really boring". — [Quarter to Three](https://forum.quartertothree.com/t/opus-magnum-from-zachtronics-of-spacechem-infinifactory-fame/132014?page=2)
- [INDUSTRY, 2015] Hitman GO gave three objectives per level, in levels of roughly 5–10 minutes. — [Engadget interview](https://www.engadget.com/2015-12-18-square-enix-montreal-gets-what-makes-mobile-games-great.html)

### Inferences
- Without luck, surprise can only come from *consequences the player had not foreseen in rules they already knew*. That needs a small rule set whose pieces interact with one another.
- A long automatic chain gives spectacle without insight. It would feel earned if the player predicted it before triggering it. This fits the owner's report and the insight findings, but no source tested it.
- The desired feeling ("it looks unbeatable, I made it beatable") is close to insight plus personal responsibility. Both have some support separately; the combination is untested.
- Optimisation is best as an optional second layer, not the hook for a casual audience.

### Gaps
- No study found on replay desire specifically in deterministic mobile games.
- No measured share of Zachtronics players who return to optimise.

## Q2. Expressing a plan versus hunting for the intended solution

### Takeaway
Designers who achieve "my own solution" set a goal and a toolset, not a solution path, and do not need to know the best answer themselves. But openness has a cost: puzzles become easy or shapeless. No study was found that measures solution-space width against enjoyment, so the threshold must be found by testing.

### Cited Findings

**For width**
- [DESIGNER] Barth's team does not design around a known optimal strategy; with an expressive toolset and an open problem, players find optimisations the designers "hadn't really dreamed of". — [Software Engineering Daily, Dec 2025](https://softwareengineeringdaily.com/2025/12/18/building-games-at-zachtronics-with-zach-barth/)
- [DESIGNER] SpaceChem's aim was to avoid funnelling players in one direction. — [Wikipedia: SpaceChem](https://en.wikipedia.org/wiki/SpaceChem). Infinifactory puzzles are described as very open ended and "not about 'tricks,' necessarily". — [Game Developer](https://gamedeveloper.com/design/road-to-the-igf-zachtronics-i-infinifactory-i-)
- [INDUSTRY] Tears of the Kingdom: a previewer enjoyed finding "my own complicated" way. — [GameSpot](https://www.gamespot.com/articles/zelda-tears-of-the-kingdom-feels-even-more-open-ended-than-you-think/1100-6513526/); GameAnalytics credits breaking the one-solution assumption. — [GameAnalytics](https://www.gameanalytics.com/blog/zelda-tears-of-the-kingdom-review)

**Against too much width**
- [OPINION] The same openness is said to undermine truly challenging puzzles. — [Alex Korzh](https://blog.longwintershadows.com/posts/view/totk-design-broken/); some players feel they missed the elegant answer. — [GameFAQs](https://gamefaqs.gamespot.com/boards/266202-the-legend-of-zelda-tears-of-the-kingdom/80444541)
- [DESIGNER] A small developer reports both complaints: too open and people found it too easy; "generally only one solution" and people "complained it was restrictive". — search extract; the source page was one of several hits, most likely [this Game Developer or itch.io cluster](https://gamedeveloper.com/design/game-design-theory-applied-the-puzzle-of-designing-a-puzzle-game). **Attribution unconfirmed; a second search did not find it again.**
- [DESIGNER] Once a player finds a puzzle's one optimal solution, it "ceases to be fun". — [Game Developer, New Sokoban](https://www.gamedeveloper.com/design/game-design-theory-applied-the-puzzle-of-designing-a-puzzle-game)

**Single-solution games can still work**
- [DESIGNER, 2026] Thomas Snyder (LinkedIn Games) stresses hand-made puzzles and the solve path: "The connection between the solver and the setter is really important." — [Room Escape Artist](https://roomescapeartist.com/2026/06/16/thomas-snyder-principal-puzzlemaster-at-linkedin-games-repod-s11e11/)
- [DESIGNER, 2025] NYT's Pips designer: "We design Pips puzzles to give people anchors when solving." — [Creative Boom](https://www.creativeboom.com/news/the-new-york-times-launches-its-first-original-logic-puzzle-pips/)

**Undo, room for error, accidental solves**
- [DESIGNER] Wilderplace limited undo to make players restart rather than muddle on. Its designer later said it mostly made the game more stressful and did not achieve its goal; with no room for error, players may miss the satisfaction of a creative solution. — reported in the extract alongside [Electron Dance, "Puzzle Muddle"](https://www.electrondance.com/puzzle-muddle/) (exact page unconfirmed)
- [DESIGNER, 2010] Hopido kept unlimited undo despite the "mindless trial and error" criticism, judging limits needlessly frustrating. — [Hopido post mortem](https://gamesandinnovation.com/2010/02/10/hopido-design-post-mortem/)
- [DESIGNER, opposite view] Unlimited undo removes consequences; a small fixed number is better. — [Instant Games dev post](https://dev.to/instant_games/undo-rotate-and-falling-blocks-giving-players-control-in-a-puzzle-game-8eo)
- [OPINION] A puzzle solved by accident teaches nothing, and the player moves on without reflection. — [Electron Dance](https://www.electrondance.com/puzzle-muddle/)

### Inferences
- "Forced order" is what remains when the pieces and their effects are fixed and only the sequence varies. Changing the *kind* of decision (which pieces, where they go, what to combine) is likelier to help than widening the number of valid orders.
- Sudoku-type games have one answer but **many routes**, and each step can be justified on its own. That is the difference from an order puzzle, where a step's correctness only shows at the end. So "one solution" is not itself the problem; "no local reason for each step" is.
- Practical tests for a prototype: (1) do ten players who win show visibly different solutions? (2) can they say beforehand what their plan is? (3) does a slightly worse plan still win, or miss by a visible amount?
- Undo should be free unless testing shows random tapping; the better cure for random tapping is a legible reason for failure.

### Gaps
- No controlled evidence on number of valid solutions versus enjoyment or retention.
- Named sources sought but not found: Blow, Teikari, Hazelden, Traynor on solution uniqueness.

## Q3. How do luck-free games make a loss legible?

### Takeaway
The clearest model found is Into the Breach: show the coming threat and its exact effect before the player commits, and let failure be partial. The general rule is that the cause must be visible *before* the loss, not explained afterwards. Evidence is design testimony, not measurement.

### Cited Findings

**Good examples**
- [DESIGNER] Subset Games wanted losses to feel self-inflicted, and this led to telegraphing every enemy attack. — [Game Developer / "The making of Into the Breach"](https://gamedeveloper.com/game-platforms/road-to-the-igf-subset-games-i-into-the-breach-i-) (the search extract did not separate which article held this)
- [DESIGNER] One of its developers says of the interface: "sacrifice cool ideas for the sake of clarity every time" (article title). — [Game Developer](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-)
- [INDUSTRY] Loss is graded: damage takes points from a shared Power Grid, and the run ends only at zero. — [Reimagining failure](https://www.gamedeveloper.com/design/reimagining-failure-in-strategy-game-design-in-i-into-the-breach-i-)
- [INDUSTRY, 2018] Kotaku: the game tells you how good or bad you are, with no one to blame but yourself. — [Kotaku](https://kotaku.com/into-the-breach-the-kotaku-review-1823365331)
- **Caveat:** it is not fully luck-free. The developers kept a small random "grid defense" to avoid hopeless checkmate turns. — [Indie Game Analysis summary of the GDC talk](https://iga.outright.io/games/intothebreach/); slides: [GDC 2019 PDF](https://media.gdcvault.com/gdc2019/presentations/Into%20the%20Breach%20Postmortem%20Final.pdf) (not opened)

**Dead states (already lost, but not told)**
- [OPINION] A player of Uncrossy describes a setting meant to turn the undo button red once the board is unwinnable. — [Hacker News](https://news.ycombinator.com/item?id=46582762)
- [OPINION] itch.io feedback: too easy to reach an unwinnable state and lose a lot of work. — [itch.io](https://itch.io/post/3697335)
- [OPINION] A water-sort board can be solvable now while one particular next move makes it unsolvable. — [Minigameport, 2026](https://www.minigameport.com/blog/water-sort-strategy-guide-2026)

**Bad examples**
- [EARLIER NOTES, PLAYER] Magic Sort: hidden colours called "pure trial and error"; reshuffling on retry leaves "no way of learning from your mistakes". — [JustUseApp](https://justuseapp.com/en/app/6499209744/magic-sort/reviews)

**General principle**
- [Student thesis] Argues players should be able to tell why a run ended, linking this to clear hazard signals and bounded randomness. About action roguelites. — [Minenko, Theseus](https://www.theseus.fi/bitstream/handle/10024/900621/Thesis_Minenko_Egor.pdf)

### Inferences
- The owner's case (one "재물운" tile left, no talisman for it, no idea why) is a **dead state discovered late**. The mistake happened many moves before the loss and nothing marked it.
- Showing all information is not the same as showing all *consequences*. The board was visible; the effect of a choice on future supply was not.
- Ways to fix it, in order of strength: (1) make dead states impossible; (2) preview the result before commitment; (3) flag the moment a goal becomes unreachable; (4) after a loss, jump back to that moment; (5) show a graded shortfall ("needed 12, reached 9"). A deterministic game can do 3 and 4 exactly with a solver, which luck-based games cannot.
- A loss should suggest a different *build*, not only a different order. If the only variable is order, even a perfect explanation says "try another order".

### Gaps
- No A/B result found for dead-state warnings, rewind-to-mistake or graded loss.
- Into the Breach's undo/turn-reset rationale could not be sourced.

## Q4. Cognitive load, fatigue and level length

### Takeaway
People naturally plan shallowly and cut branches to save effort, including in tasks only three steps deep. A design that needs a long exact look-ahead on every move works against this. No public statement by Dream Games, Peak or Zynga on "hard-thinking" levels was found; King publicly favours relaxed play and alternating hard and light levels.

### Cited Findings

**Planning depth**
- [STUDY, 2025] Young and older adults did not plan through all three available steps; they pruned unlikely branches *and* cut depth. — [Scientific Reports](https://www.nature.com/articles/s41598-025-00905-7)
- [STUDY] People trade planning effort against decision quality. — [Callaway et al., Rational use of cognitive resources](https://cocosci.princeton.edu/papers/callawayrationaluse.pdf)
- [STUDY, Nature 2023] Planning depth grows with expertise, in the lab and in large-scale mobile data, in a four-in-a-row variant. — [van Opheusden et al.](https://link.springer.com/article/10.1038/s41586-023-06124-2)

**Difficulty and retention**
- [STUDY, working paper, 2023] Field experiment, 300,000+ players, 12 weeks: easier puzzles for players at risk of leaving raised same-day engagement, later retention and long-run monetisation. — [Ascarza, Netzer & Runge](https://business.columbia.edu/sites/default/files-efs/citation_file_upload/ascarza_netzer_runge_2023-12-04.pdf). Gains were concentrated in players far from progression gates. — [Columbia brief](https://business.columbia.edu/research-brief/digital-future/easier-games-more-revenue)
- [STUDY, 2020] Per-level difficulty was related to churn across 168 levels and about 95,000 players (Rovio/Aalto). — [arXiv 2008.12937](https://arxiv.org/pdf/2008.12937)

**What companies say**
- [DESIGNER] King says Candy Crush has moved toward more relaxed, approachable challenges. — [PocketGamer.biz](https://www.pocketgamer.biz/competitive-or-casual-designing-candy-crush-with-a-spectrum-of-flavours/)
- [DESIGNER] King describes a rhythm: a hard level followed by a lighter one, not a steady ramp. — [PocketGamer.biz](https://www.pocketgamer.biz/crafting-candy-crushs-difficulty-blockers-level-design-ai-and-the-complexity-staircase/)
- [EARLIER NOTES, INDUSTRY] King: a much-too-hard level earned the most and also caused the most churn. — [mobilegamer.biz](https://mobilegamer.biz/how-king-defines-a-good-candy-crush-saga-level-and-why-it-constantly-prunes-the-bad-ones/)
- [INDUSTRY commentary] Royal Match is said to have "obsessed over simplicity" while rivals added complexity. Not Dream Games' own words. — [Ludocious / Naavik](https://ludocious.com/index.php?p=blog&u=naav-royalmatch)
- [DESIGNER, 2015] Square Enix Montreal saw an early difficulty spike in Hitman GO through retry data and made Lara Croft GO gentler. Lara's mechanics interact with each other, allowing simpler, more elegant puzzles. — [Engadget](https://www.engadget.com/2015-12-18-square-enix-montreal-gets-what-makes-mobile-games-great.html)
- [INDUSTRY] Chess.com lowered its default puzzle difficulty, citing research that a higher success rate is best for learning. — [Chess.com](https://www.chess.com/news/view/announcing-new-puzzles-rating-system)

**Length**
- [OPINION, unofficial guides, conflicting] LinkedIn Queens: 1–3, 2–8 or 3–6 minutes depending on the guide; Zip about 1–4; Tango 1–5. — [Icebreakly](https://www.icebreakly.com/linkedin-zip), [ConnectSafely](https://connectsafely.ai/articles/linkedin-games), [Cripsywire](https://cripsywire.com/linkedin-games-2026/) (which guide gave which number not confirmed)

### Inferences
- Working rule to test, not a finding: a casual player should need to hold about two or three steps or relations at once, with the rest carried by the board.
- Heavy thinking on *every* move is the problem, not thinking as such. Mix one or two real decisions with easy, satisfying moves that follow from them. Sudoku and FreeCell do this naturally: a hard deduction releases a run of easy ones.
- Expertise deepens planning, so players can grow into depth if early levels are winnable shallowly.
- A first target of 1–4 minutes per level fits the daily logic games, on weak evidence.

### Gaps
- No public figure found for ideal level length or items planned at once in casual deterministic games.
- No King source links churn to *too much thinking* as opposed to difficulty. King's games also contain luck, so transfer is uncertain.

## Q5. Why are FreeCell, sudoku, sort puzzles, daily logic games and chess puzzles habit-forming?

### Takeaway
Common threads are one small rule set, visible steady progress, a clear finish, and wins that grow with skill. Daily games add scarcity and a shared puzzle. LinkedIn's reported next-day return is very high, but its social and professional setting is hard to copy.

### Cited Findings

**FreeCell**
- [DESIGNER] Jim Horne: it seems to have some "built-in psychology"; games are tricky at first, but you win more consistently as you improve. — [FreeSolitaire](https://www.freesolitaire.com/posts/posts-blogs/the-minds-behind-freecell)
- 31,999 of the original 32,000 Microsoft deals are solvable; #11982 is the exception. The numbered set became a shared benchmark. — [Wikipedia: FreeCell](https://en.wikipedia.org/wiki/FreeCell)

**Daily logic games**
- [INDUSTRY] LinkedIn's games reported about 80% day-1 retention, and are framed as conversation starters. — [Naavik podcast](https://naavik.co/podcast/linkedins-gaming-strategy-using-games-to-foster-connection-and-conversation/) (company-side figure, definition not visible)
- [DESIGNER] Snyder: Mondays are easy to bring in new players, weekends are harder and longer; each game tests a different skill. — [Beebom](https://beebom.com/puzzle/linkedin-games-thomas-snyder-interview/)
- Streaks are kept per game and reset on a missed day (unofficial guide). — [Cripsywire](https://cripsywire.com/linkedin-games-2026/)
- [OPINION] The one-per-day limit is the core mechanic. — [Pinkcrow](https://pinkcrow.net/puzzle-game/new-york-times-games/)
- [DESIGNER] NYT added Pips to complement its word games with a visual logic puzzle, at three difficulties a day. — [Creative Boom](https://www.creativeboom.com/news/the-new-york-times-launches-its-first-original-logic-puzzle-pips/)

**Sudoku**
- [OPINION only] Puzzle sites credit small wins at each placement, closure, and the pull of an unfinished grid. — [SudokuHint](https://sudokuhint.com/blog/playing-sudoku-is-fun-why), [247sudoku](https://www.247sudoku.com/news/why-is-sudoku-so-addictive-the-psychology-behind-the-puzzle/). Their dopamine claims are unsupported there.
- [EARLIER NOTES, STUDY 2025] The pull to *resume* unfinished tasks is supported; the better-known *memory* effect is not. — [Ghibellini & Meier](https://ideas.repec.org/a/pal/palcom/v12y2025i1d10.1057_s41599-025-05000-w.html)

**Sort puzzles**
- [OPINION, a game's own page] The board is always readable, since every top layer and free space is visible, so progress feels fair. — [Playstickfight](https://playstickfight.com/games/water-sort)

**Chess puzzles**
- [INDUSTRY, 2018] Puzzle Rush: five minutes, rising difficulty, three mistakes end the run. — [Chess.com](https://www.chess.com/news/view/puzzle-rush-chess-coms-new-addictive-feature). The Spectator (2020) reported many found it "ludicrously addictive". — [Spectator](https://www.spectator.com.au/2020/03/the-slow-puzzle-movement/)

### Inferences
- In sudoku, sort and FreeCell the player always has *something* useful to do, and partial progress is visible. In the owner's order puzzles, progress looked fine until it suddenly was not.
- Puzzle Rush shows that tension can come from time and a mistake budget rather than chance. The puzzles arrive in a sequence the player does not see, so it is a contrast case for "all information shown".
- Daily scarcity is a wrapper. It can be added to a good core but will not rescue a weak one.

### Gaps
- No Will Shortz or Maki Kaji statement, and no NYT solve rates or retention, were found.
- No peer-reviewed study of why sort puzzles or FreeCell form habits.

## Q6. Do players value "no luck / always solvable", and does fairness affect retention or spending?

### Takeaway
Players say they want wins to come from skill, and they complain loudly when they suspect rigging. But no evidence was found that "no luck" as a claim raises installs, retention or spending. Treat it as a trust-builder, not a selling point.

### Cited Findings
- [STUDY, CHI 2022, 14 interviews] Many players want to feel they won by skill; most preferred deterministic rewards; perceived fairness was largely swayed by transparency. A few said randomness brings a wider range of emotions. It concerns *rewards*, not puzzle outcomes. — [The Reward for Luck](https://robertxiao.ca/pubs/2022_CHI_RewardForLuck.pdf)
- [STUDY] In a card-swap game, losers attributed results largely to luck, while winners saw talent and luck as equally important. — [It's not just how the game is played](https://www.researchgate.net/publication/334525945_It's_not_just_how_the_game_is_played_it's_whether_you_win_or_lose)
- [STUDY] Discounts earned by skill were judged fairer for oneself than luck-based ones; there was no significant difference when judging outcome alone. — [Gamified incentives experiment](https://www.researchgate.net/publication/392771152_An_Experiment_on_Consumers'_Perceived_Fairness_of_Gamified_Incentives_Toward_Oneself_and_Others)
- [PLAYER] Microsoft Solitaire users accuse the app of serving unsolvable or rigged deals. — [Microsoft Q&A](https://learn.microsoft.com/en-us/answers/questions/5519026/microsoft-solitaire-game-is-rigged-why)
- [INDUSTRY] Some solitaire apps switch on "Winnable deals only" by default and check deals with a solver. — search extract, among [CardHearth](https://cardhearth.com/guides/are-solitaire-games-winnable/) and similar guides (exact app unconfirmed)
- [OPINION] Water-sort sites advertise that every level is built backward from a solved board or solver-checked. — [playpuzzles.games](https://playpuzzles.games/watersort/)

### Inferences
- Luck gives losers a face-saving excuse. A luck-free game removes it, so it must replace the excuse with something useful: a visible cause and an obvious next idea. Otherwise the loss reads as "I am stupid" or "this is arbitrary".
- Fairness is noticed mostly when it breaks. "Always solvable" is worth guaranteeing and showing, but not leading with.

### Gaps
- No experiment comparing the same game with and without luck on replay, retention or spending.
- Search coverage was English-heavy; no Korean player evidence was collected on this question.

## Cross-cutting inferences for the genre decision

### Takeaway
All points here are my synthesis, not cited findings. The evidence argues against another pure order puzzle and for a game where the player *assembles* something, sees its result before committing, and loses by a visible amount.

### Cited Findings
- None beyond those listed above.

### Inferences
A genre candidate looks stronger the more of these it meets:

1. **The decision is what to combine or where to place it**, not only in what order.
2. **Several different builds win**, and they look different.
3. **Pieces affect one another**, so a small rule set still surprises.
4. **The outcome can be predicted before commitment** (preview or simple arithmetic), so a chain is planned, not watched.
5. **No silent dead states**; failure points to a moment and a shortfall.
6. **Shallow planning is enough to pass**; depth pays off in optional goals.
7. **Hard decisions are few**, separated by easy and satisfying execution.
8. **Retry is instant and identical**, so learning carries over.

Tension to manage: an exact preview (4) removes surprise and can turn play into trying every option. Into the Breach handles this by showing the *threat* exactly and leaving the *answer* to the player. That is the balance to prototype first.

### Gaps
- No source validates this list as a whole. Cheapest check: after a loss, ask testers "why did you lose, and what will you change?" If the answer is "a different order", the design has failed regardless of win rate.
