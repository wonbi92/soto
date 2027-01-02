# 열두 해 (sketch, phases 1 and 2: rules, and screens for three years)

`sketches/ahead/` in a frame of years. It answers: if every year changes one rule and brings another chief, does last year's table stop working, without anything growing for good? Three years so far, all playable on the page, and 매운 바퀴 after them. Not tried yet: real phones, Safari, the sound by ear, and whether it is fun.

## The years

The animal is the emblem of the year and nothing else. Every year has the same six nights with the same gifts of the day.

| | Rule on screen | What it is | Crowds, 설 to 추석 (number × health) | Chief |
| --- | --- | --- | --- | --- |
| 쥐의 해 | 떼가 많아요 | many small ones, almost nothing thick | 18×3; 30×5 얼음; 28×6, 2×32 불; 34×7 안개 1, 2×55 안개 2; 28×8 껍질 1, 2×70 껍질 2 | 우글이 |
| 소의 해 | 느리고 단단해요 | few and slow. Whatever is not small is hard: only a critical hit hurts in full, everything else half, fire too | 2×20; 3×40 얼음; 5×53 불; 6×9 and a chief of 360; 6×98 껍질 2 | 꿈쩍이 |
| 호랑이의 해 | 바람이 세요 | everybody comes faster and in gusts; wind beside fire or water counts one size more | gusts of 7 to 9, two or three of them, with 2 or 3 thick ones from 단오 on | 쌩쌩이 |

On each night up to three pieces of the chief can be called over. New: **pieces come out in the course of the year**, so there is something to call until 추석. Each takes health and its trait off the chief.

| Chief | Pieces (the night from which each can be called) |
| --- | --- |
| 우글이 | 바람, 얼음 (설), 떼, 불 (대보름), 안개 (단오), 꼬리: a second swarm later in the fight (칠석), 껍질 (추석). Each has a few small ones with it |
| 꿈쩍이 | 얼음, 바위 (설), 껍질, 불 (대보름), 덩치: two thick ones (단오), 혹: 250 health more (칠석), 안개 (추석) |
| 쌩쌩이 | 바람, 불 (설), 떼, 안개 (대보름), 돌풍: the small ones are quicker (단오), 껍질 (칠석), 먹구름: fog on the small ones (추석) |

The pieces of every year are hard (see 소의 해), which keeps calls from being a matter of course. The chief's health rises faster and faster with the pieces left (`heavy` in `core/year.ts`): one or two do not matter much, five do.

Lost call, going back and giving up in the middle: as in `ahead`.

**Opening.** A later year is open when the one before is finished; finished years can be played again with everything that is open. 쥐의 해 opens 체, 소의 해 opens 팥, 호랑이의 해 opens 매운 바퀴: the same three years with health ×1.12 (crowds), ×1.3 (pieces, chief). Nothing else is kept but the 도감.

**What comes along.** Before a year begins the player says for each opened tool whether it comes along (at first all do). `beginYear(profile, year, seed, bring)` checks it against the opened tools; the year keeps its own list, and only these tools change the pouch. Left at home, the pouch is the one from before the tool was opened. So opening a tool never takes anything away.

## The screens

- **Home** (`app/pages.ts`): the three years with emblem, rule and chief; the next one stands out, locked ones say what opens them. A year under way goes on from here, and starting another asks first. After 호랑이의 해 a switch leads to 매운 바퀴. Then, if tools are open, the sheet with what comes along.
- **The year**: the rule stands over the calendar and for a moment over each fight. Hits that land half say 절반, gusts say 돌풍!, and a lost night says what the rule did to it, counted from that fight (`ruled` in `core/why.ts`).
- **End of a year**: what was finished, what it opened, the next year's rule, how much was new and how much is still blank.
- **도감**: ways of winning first. What is found shows its drawing and what it does, the rest a hint with a part left out. What is new is marked until it has been seen.

## The two tools

| | Does (size 1/2/3) | Fire / water / lightning / wind | Evolution | In the pouch (always 24) |
| --- | --- | --- | --- | --- |
| 체 | every 2.4 s the healthiest one anywhere stops to count the holes, 1.4/2.4/3.8 s (a chief half as long), and takes 20/35/50 points more critical hits meanwhile | burns it / slows it / strikes it / more often, and clears a layer of fog | 고운체: big, with water or wind, 방패연 beside it: holds three | 체 2, for one 방울 and one 부채 |
| 팥 | every 1.4 s on the foremost six, 2/4/9 each; every bean takes a layer of shell and of fog with it | the same as in other tools, small | 팥죽: big, with fire, 소금 beside it: takes all layers at once and slows | 팥 2, for one 방패연 and one 물 |

Changed for everybody: critical hits hurt three times as much (was two), 달집불 leaps to two (was one), big salt 7 and 16 a grain (was 8 and 18), it gets light at 10 s (was 11).

## 덤

After two lost fights against the night's own crowd one thing more is **lent for this night**. In the morning it goes back into the pouch, whatever it was merged into. No call on such a night. Losing costs nothing else.

## 도감

`core/found.ts`: 54 entries (7 tools, 4 elements, 4 reactions, 5 evolutions, 21 pieces, 3 years, 10 ways of winning), each with a hint that leaves a part out, and `discover(known, event)`. What lies on the table is found by any fight; pieces and ways want a win.

## State

`core/profile.ts` (kept: opened tools, entries, finished years, 매운 바퀴) and `core/trip.ts` (this year: year, lap, tools, seed, nights, pieces). Plain JSON, saved together as `aekmagi-cycle-1` (`app/store.ts`). What cannot be read, or comes from phase 1, becomes a new profile; if only the year cannot be read, the profile stays.

## Measured

Rules play, not people (`scripts/players.ts`). At most three fights a night, one more for a call, no 덤. Each year is played with the tools a player has who comes to it for the first time. **Strong**: a search lays the table. **Careful**: 60 changes of its favourite table tried out, and weighs calls like the strong one. **Middling**: a fixed layout and five variations, calls by the total over the table. Its preferences were fitted to each year by a small random search, so it stands for somebody who has understood the year. **Habit**: the same with the preferences of the year before. Random: everything random.

Samples unless said: strong 100 years, careful 400, the others 2000. Strong figures are the small-sample ones: a share near one half can be off by some points.

| | Aim | 쥐의 해 | 소의 해 | 호랑이의 해 | |
| --- | --- | --- | --- | --- | --- |
| Middling finishes | 60–75 / 40–60 / 25–45% | 62.8 | 45.9 | 31.1 | met |
| Careful | ≥85 / 70–90 / 55–80% | 97.5 | 83.8 | 65.5 | met |
| Strong | ≥95 / ≥95 / ≥90% | 100 | 99 | 100 | met |
| Random | <10 / <5 / <5% | 1.1 | 0.1 | 0.0 | met |
| A piece left to call, nights 3–5, careful and strong | ≥70% | 100 | 100 | 100 | met (because pieces come out late) |
| Nights 2–5 on which some number of pieces wins 30–80%, careful (about 1,550 nights a year) | ≥40% | 40.0 | 43.1 | **32.1** | **missed in 호랑이의 해**. Counting every set that was weighed, not only the best of its size: 41.9, 57.8, 42.5 |
| Careful, one every night, against to fit | ≥10 points fewer in 소, 호랑이 | 93.0 | 62.3 (−21.5) | 51.0 (−14.5) | met |
| Careful, the most every night | the same | 93.5 | 72.8 (−11.0) | 50.0 (−15.5) | met |
| Strong, one / the most every night | the same | 100 / 100 (of 100) | 98 / 99 (of 99) | 99 / 92 (of 100) | **missed** |
| Strong, never a call | <15% | 5 | 1 | 3 | met |
| Strong, every piece gone: single fights won on the last night | 80–97% | 99.8 (66 nights) | 99.9 (91 nights) | 100 (69) | **missed** |
| The same, careful | (none) | 98.7 (120) | 97.0 (193) | 96.1 (118) | |
| Tool on top most often, strong, 500 tables | differs, none above half | 소금 **54.0**, 달집불 21.8, 액막이연 17.2 | 화살 45.6, 소금 41.8, 액막이연 6.8 | 소금 48.8, 달집불 25.4, 액막이연 18.6 | differs; **쥐의 해 slightly above half** |
| Habit player | at most ⅔ of middling | | 7.0 of 45.9 | 0.8 of 31.1 | met |
| Both tools opened against none, strong | ±5 points | 100 / 100 | 100 / 100 | 100 / 100 | met, but it is at the ceiling |
| The same, middling | ±5 points | 62.8 → 61.8 | 49.6 → 43.4 (**−6.2**) | 36.0 → 31.1 (−4.9) | just missed in 소의 해 |
| The same, careful (400) | (none) | 97.5 → 96.3 | 82.5 → 82.5 | 75.0 → **65.5** | |
| 체 on the best tables (strong) | ≥15% in one year | 12.6 | 22.8 | 11.2 | met |
| 팥 on the best tables | ≥15% in one year | 34.2 | 5.8 | 30.2 | met |
| Losing on purpose on the first two nights, careful (five fights a night for everybody) | at most 3 points better than honest | 94.5 against 99.8 | 70.5 against 91.3 | 54.8 against 82.8 | met |
| The same, middling | | 51.5 against 80.5 | 14.9 against 61.6 | 12.4 against 46.5 | met; on every night: 0 to 1% |
| Lucky save, middling, 400 years | 15–30% | 15.5 | 25.0 | 29.5 | met |
| Fight length, median by night, strong | 8–12 s | **7.2, 7.2**, 9.9, 11.0, **12.5**, 9.6 | **7.2**, 8.4, 9.6, **12.7**, 11.7, 9.2 | **4.8, 7.6**, 8.4, 9.6, 12.0, 8.5 | 설 is short, one night a little long |
| The same, careful | | 8.4, 9.2, 9.6, 10.3, 10.9, 12.0 | 8.0, 9.6, 11.2, 11.2, 11.7, 11.7 | **4.8**, 8.4, 8.5, 9.6, 10.7, 10.4 | |
| The same, middling | | 8.0, 8.4, 9.6, 10.3, 10.8, **12.9** | 8.0, 8.4, 11.3, 10.4, 11.7, **13.0** | **4.8**, 8.4, 9.0, 9.6, 10.5, 11.7 | |
| With three pieces, careful, 단오 / 칠석 / 추석 (3 to 22 fights each) | ≤13 s | 9.9, **15.2, 15.6** | 11.2, **15.5**, 13.0 | 9.9, 11.2, **13.8** | **missed**, rare |
| 매운 바퀴, both tools: strong (60) / careful (400) / middling (400) | (none) | 100 / 79.3 / 26.3 | 95.0 / 54.0 / 10.5 | 91.7 / 41.3 / 4.3 | |

Commonest tables of the strong player from 칠석 on (no shape is above 10%):
- 쥐의 해: fire 액막이연 with salt behind it; 달집불 beside a bell, then salt; the same, then an arrow. All with 방패연 and 부채.
- 소의 해: lightning arrow beside a bell, then salt; the same, then a second arrow; lightning arrow without the bell.
- 호랑이의 해: fire 액막이연 with salt behind it; 달집불 beside a bell, then an arrow; the same, then salt.

### What comes along: four choices

`sim.ts loadout`: the same seeds with each choice. In brackets the difference to bringing nothing, in points, ± its standard error. Middling 1000 years a cell, careful 400. Nothing was tuned after it. The first time through there is less to choose: nothing in 쥐의 해, only 체 in 소의 해.

| | nothing | 체 | 팥 | both |
| --- | --- | --- | --- | --- |
| 쥐의 해, middling | 62.1 | 55.7 (−6.4 ± 1.7) | **65.8** (+3.7 ± 1.4) | 61.9 (−0.2 ± 1.8) |
| 쥐의 해, careful | **97.5** | 95.3 (−2.3 ± 1.3) | 96.0 (−1.5 ± 0.9) | 96.3 (−1.3 ± 1.2) |
| 소의 해, middling | **49.8** | 46.3 (−3.5 ± 1.5) | 49.4 (−0.4 ± 1.2) | 44.6 (−5.2 ± 1.7) |
| 소의 해, careful | 82.5 | **83.8** (+1.3 ± 1.6) | 82.8 (+0.3 ± 1.6) | 82.5 (0.0 ± 1.9) |
| 호랑이의 해, middling | **35.6** | 29.7 (−5.9 ± 1.4) | 34.1 (−1.5 ± 1.3) | 31.3 (−4.3 ± 1.5) |
| 호랑이의 해, careful | **75.0** | 67.8 (−7.3 ± 2.8) | 73.0 (−2.0 ± 2.2) | 65.5 (−9.5 ± 2.9) |

In every year some choice with a new tool is about as good as none: 팥 alone is never more than 2 points worse. 체 costs the middling player 3 to 6 points everywhere and the careful one 7 in 호랑이의 해; only for the careful player in 소의 해 is it level. The default, both, is the worst or nearly the worst choice in 소의 해 (middling) and 호랑이의 해. These players do not know how to build around a new tool, which is part of it.

### What conflicts

- **Strong 80 to 97% on a bare last night, against the middling player finishing.** With the same things the strong table is 2 to 2.5 times the middling one. A bare chief that the strong player sometimes loses to is one the middling player never beats. Chosen: the middling player's year. The careful and the middling player win 91 to 99% of single fights on a bare night.
- **A close call every night, against wind.** In 호랑이의 해 the best tables live on fire and the flight of the kite, which have no critical hits, so a fight is mostly clearly won or clearly lost. More luck there would push the arrow and salt back up. Chosen: the other tables.
- The strong player hardly loses by calling too few or too many: it is at the ceiling whatever it does. The gap is real for the careful player.

### Doubts

- The habit player falls much further than was asked. Part of it is the year, part that its rule cannot learn: a person changes the table after the first lost night.
- 쥐의 해 and 호랑이의 해 have the same tool on top (소금, then 달집불 and 액막이연). In 소의 해 arrow and salt are closer to each other than the sample can tell apart. 대보름 belongs to salt in every year.
- With both tools opened the careful player finishes 호랑이의 해 less often (see the table): two more kinds in the pouch make its favourite layout rarer.

## Run

```
npx vite sketches/cycle                                       # to play
npx vite build -c sketches/cycle/vite.config.ts               # one file: sketches/cycle/dist/index.html
npx tsc -p sketches/cycle --noEmit
npx vitest run --config sketches/cycle/vitest.config.ts
NODE_PATH=$(npm root -g) npx tsx sketches/cycle/scripts/smoke.ts     # needs Playwright and a build
SIM_YEAR=rat|ox|tiger npx tsx sketches/cycle/scripts/sim.ts [players|calls|last|build|open|relief|saves|length|heavy|loadout]
    # without a part all of them, 35 to 80 minutes a year on four cores; SIM_SCALE=0.1 for a quick look; SIM_TOOLS=sieve,bean (or empty) for other opened tools
npx tsx sketches/cycle/scripts/quick.ts ox+sieve middling:400 careful-one:100     # a few years of some players; "!" after the year for 매운 바퀴
```

The numbers to turn are in `core/year.ts` and `core/specs.ts`.
