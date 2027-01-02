# 미리 액땜 (sketch)

`sketches/swarm/` with one thing more: the old year's chief, who comes on the last night, can be taken on early, piece by piece. It answers one question: does a table that is stronger than tonight needs become worth something, and is how much to take on a decision that depends on the table?

## Two kinds of year

Chosen when a year begins (순한 해 is chosen already), kept in the year's state, and not to be changed before the next one. Everything is the same in both but the weight of the old chief and its pieces. Neither brings anything the other does not.

| | 순한 해 | 매운 해 |
| --- | --- | --- |
| A piece, by night (times 0.7 to 1.2 by piece) | 25, 50, 90, 150, 220 | 170, 220, 340, 520, 650 |
| The chief with no piece left + for each piece | 400 + 400 | 700 + 650 |
| The chief whole | 3200 | 5250 |
| Middling player finishes | 53.0% of 200 years | 0.0% of 2000 |
| Careful | 77.5% of 40 | 28.3% of 400 |
| Strong | 100% of 40 | 99.0% of 400 |
| Random | 0.0% of 200 | 0.0% of 2000 |
| Pieces left on the last night, of years that came so far: middling, careful, strong | 0.65, 0.00, 0.00 | 5.68, 2.23, 0.17 |
| Strong, one every night / as many as allowed / never any | 100 / 100 / 5% of 20 each (14% of 100 in an earlier run) | 84.5 / 87.5 / 0% of 200 each |
| Six fights a night and the 덤: careful, middling | 100% of 40, 83.0% of 200 | 46.8% of 400, 0.1% of 2000 |

**On 순한 해 a strong player can call anything and still win.** Only never calling loses. The pieces are so light early in the year that the strong and careful players take three on the first night, three or two on the second, and have nothing left to call after 단오: the decision is over by the third night. On 매운 해 the decision is real for a player who lays good tables, and the middling player never finishes. No numbers were found that do both (see "Why the middling player fails").

A save from before there were two kinds goes on as 매운 해, whose numbers it had.

## 미리 액땜

묵은해 우두머리 stands at the end of the calendar from the first night, made of seven pieces. Whole, it has 3200 or 5250 health, ice, fire, three layers of fog, four of shell, cannot be fanned back, is quick and brings 12 small ones more. On 매운 해 no player of the simulation has ever beaten it whole; on 순한 해 the strong one sometimes does.

On each of the first five nights up to three pieces can be called into the fight, on top of the night's crowd. Each piece is a tough 액 with one trait, and takes 400 or 650 health and that trait with it when it goes:

| Piece | Tonight | Without it the chief |
| --- | --- | --- |
| 얼음 | fire hurts twice, water nothing | has no ice |
| 불 | water hurts too, fire nothing | does not burn |
| 안개 | 1 to 3 layers of fog, little health | has no fog (3 layers) |
| 껍질 | 2 to 4 layers of shell | has no shell (4 layers) |
| 바위 | the fan does not move it, most health | can be fanned back |
| 바람 | quick | is slow |
| 떼 | brings 3 to 9 small ones, least health | brings 24 small ones instead of 36 |

A piece grows with the year (see the table above).

- **Won:** the pieces are off for good.
- **Lost:** they go back, nothing more can be called that night, and the night's own crowd is still to be beaten, as often as it takes. A lost call does not count towards the 덤. Nothing else is lost.
- **Going back.** A night on which a call was lost stays so for the whole year, whichever way one comes to it again: back, forward, or by opening the page anew. A fight with pieces that is left in the middle is a lost one. Going back to a night puts the pieces won on that night or later on the chief again, to be beaten anew; "되돌아오기" gives the later state back. If pieces were won on a night and the player goes back and then loses a call there, the earlier win of that night is gone as well: so one cannot take the safe ones first and then try for more at no risk.
- **No call on a night with a 덤.** This rule was not asked for. Without it, losing twice on purpose every night and calling afterwards finishes every year for both players that were tried, strong and careful. What remains of the trick is in the last table.

The sheet says what each piece has tonight and what the chief loses with it. There is no chance of winning to be seen before a fight, only the three totals over the table; the chance is told after a loss.

## The night

- The roster of every night is on the calendar from the first night: 조무래기 (small, many), 덩치 (thick), 우두머리 (the chief: comes last, slowly, and pushes move it only half as far).
- One that reaches the house is the loss. The kite holds everybody at the door while it lasts.
- From the 11th second it is getting light: whoever is left pours down twice as fast, and pushes, wet and ice no longer work. So no fight goes on for ever.
- The tools sort themselves by what they are good at: the arrow hits the foremost one hard and what is too much is wasted; the four grains of salt fall on four different ones; the fan pushes everybody and its element touches the front three; the bell hurries the tools beside it; the kite's element touches four of those it holds.
- Natures: 얼음 (fire twice, water nothing), 불 (fire nothing, water also hurts), 안개 (every blow halved until wind or the fan has cleared each layer), 껍질 (each layer swallows one hit; lightning takes them all at once).
- The one tap in the fight is the shaggy dog: everybody goes back half the way they have come. 까치 and 호랑이 are not selectable here. Their effects would need the rosters tuned twice more.


| Night | Day's own gifts | Crowd (number × health) | Size of a gift |
| --- | --- | --- | --- |
| 설 | 화살 소금 | 14×3 | 1 |
| 대보름 | 불 방패연 | 24×6 얼음 | 1 |
| 단오 | 부채 | 16×8, 5×60 불 | 1 |
| 칠석 | 물 | 20×8, 우두머리 430 안개 3 | 2 |
| 추석 | 방울 | 22×13, 9×86 껍질 2 | 2 |
| 섣달그믐 | 바람 | 24×17, 묵은해 우두머리 400 + 400 or 700 + 650 for each piece left | 2 |

The first five nights are those of `swarm`, unchanged.

## The luck: two places only

**The pouch.** 24 pieces, the same every year: 화살 3, 소금 3, 부채 2, 방울 2, 방패연 3, 불 3, 물 2, 바람 3, 벼락 3. Each night three different kinds come out and one is taken; the others go back. What is left is always on screen, and the open pouch shows it piece by piece.
- 다시 뽑기: once a night, free, three others.
- 덤: after two lost fights against a night's own crowd, one extra draw, once a night, free. Nothing can be called over on such a night (see above).
- Every night has its own order of the 24 pieces, settled by the year's seed. Going back to a night finds the same draw, shaken if it had been shaken. Another choice earlier hardly moves what comes later. So going back cannot be used to fish for a better draw. A new year has a new seed.

**Critical hits.** Every blow (arrow, grain of salt, lightning; not fire, water, or the flight of the kite) has a 15% chance to hurt twice. Lightning in the tool adds 10, 20 or 30 by its size. The chance stands on each dish. Each fight has its own seed and the next one has another, so a night can be tried again. Nothing else is random: no targets, no misses, no behaviour.

## Evolutions

| | Needs | Does | Good against |
| --- | --- | --- | --- |
| 달집불 | big arrow with fire, wind beside it | when one that burns dies, the whole fire leaps to the nearest of the front six that has none | dense small crowds |
| 회오리 부채 | big fan with wind, bell beside it | draws everybody but the chief together; the next blow of an arrow or of salt reaches six more | spread and thick crowds |
| 액막이연 | big kite with fire or wind, fan beside it | at the end of its hold it flies off and hurts everyone at the door by 150 (size 2) or 420 (size 3); three seconds later it can hold again | groups that arrive together |

"Big" counts as it stands: two equal tools side by side are each one size bigger. The recipes are in the book from the start. A gift that completes one says so, and the table says what is missing and how many of it the pouch still has.

## After a lost night

Everything said has been played out by the program (`core/why.ts`), not guessed:
1. which one more tool would have changed most (or that it lay unused on the shelf);
2. the first of these that is true: the dog at another moment would have won this very fight; the table wins at least half its fights and had bad luck; **the same table wins at least half its fights without the pieces that were called** (and, if so, how many of them it would have carried); another table of the same things wins at least 8 of 10; **on the last night: the table of an earlier night would have carried one more of the pieces still on the chief, at least 8 times out of 10**; a gift that was shown tonight would have given a winning table; one that did not come would have, and so many are left. If nothing is found, nothing is claimed;
3. how often this table wins out of ten, after a lost call without the pieces;
4. after a lost call, that the pieces went back; on the last night, how many had been taken off.

The search is limited, so "nothing found" is not proof.

## Left out, with reasons

- **A win chance before the fight**: it would turn calling into chasing a gauge. Only the totals are shown.
- **A prize for calling**: the piece that is off is the prize.
- **찜** and **scenes that explain each tool**: as in `swarm`.

## Measured on 매운 해

Everything in this part is the heavy year, at full samples. For 순한 해 only the quick runs in the table at the top were made.

`scripts/sim.ts`. Rules play, not people (`scripts/players.ts`), at most three fights a night (and one for a call), no 덤 unless said. Strong: a search lays the table, and calls the set for which pieces × chance of winning is highest. Middling: as in `swarm`, a fixed favourite layout and five variations; calls by the total 한 놈에게: one piece always, more while three seconds of it cover them (five on 순한 해; with three there, an earlier run of 400 years had it finish 36%). Random: random gift, table and call. **Careful** is new and stands between: gifts like the middling player, then 60 changes of its favourite table tried out in the head, and calls like the strong one.

| | Aim | Found |
| --- | --- | --- |
| Strong finishes | about 90% or more | 99.0% of 400 years |
| Middling finishes | 40 to 60% | **missed: 0.0% of 2000** |
| Careful finishes | (none was set) | 28.3% of 400 |
| Random finishes | under 10% | 0.0% of 2000 |
| Strong, never a call | under 10% | 0.0% of 200 |
| Strong, as many as allowed every night | at least 15 points below its own 99.0% | **just missed: 87.5% of 200, 11.5 below** (careful: 7.0% against 28.3%) |
| Strong, one every night | clearly worse | 84.5% of 200, 14.5 below (careful: 2.3%) |
| How many the strong player calls | no number on more than about 60% of nights | 0: 19.5%, 1: 28.9%, 2: 34.8%, 3: 16.8% of 2000 nights. One night is above: two on 64.3% of 설 |
| Nights 2 to 5 on which some number of pieces wins 30 to 80% for strong | most | **missed: 39.0, 12.0, 14.0, 3.0%**. Counting any set that was looked at, not only the best of its size: 71.3, 48.8, 32.3, 9.0% |
| Strength of the best table with what was called, over need | 1.2 to 1.8 | **below on nights 1 to 4**: 0.63, 0.78, 1.10, 1.03, 1.60 (about 110 years; without the dog, who wins many of these). Last night **2.87, above** |
| Lucky save, middling, 400 years | 15 to 30% | **33.0%, slightly above** (`swarm`: 28.0%) |
| Fight length, median, strong, by night | 8 to 12 s | 9.6, 9.6, 11.9, **14.0, 13.0**, 9.0. With three pieces: 대보름 10.8, **단오 14.1, 칠석 15.0, 추석 15.4** |
| One tool deals most, nights 2 to 6 | at most about half | salt 48.6% (`swarm`: 59.3%), 액막이연 19.9, arrow 15.6, 달집불 15.6 |

How the year ends by pieces left on the last night (finished of years that came so far):

| Left | 0 | 1 | 2 | 3 | 4 or more |
| --- | --- | --- | --- | --- | --- |
| Strong | 358 of 358 | 26 of 26 | 11 of 11 | 1 of 2 | 0 of 3 |
| Careful | 98.4% of 64 | 66.2% of 68 | 5.8% of 69 | 1.9% of 53 | 0 of 83 |

**Why the middling player fails.** With the same things its table is about 2.3 times weaker than the best one (40 tables, eight kinds of crowd: 2.2 to 3.8). A piece that costs the strong player a thought is beyond the middling one, and it reaches the last night with five or six left. On 순한 해 it finishes half its years, but there how much to call no longer matters to a good player. More fights help the careful player but not the middling one: with six fights a night and the 덤, which is nearer to what a patient person does, careful finishes 46.8% of 400 years and middling 0.1% of 2000.

Rules that were weighed (200 years each, so a few points mean nothing):

| Rule | Strong | Careful |
| --- | --- | --- |
| as it is | 98.5% | 30.0% |
| no redraw | 98.5% | 27.0% |
| calls allowed after a 덤, two fights lost on purpose every night | 100.0% | 100.0% |
| as it is, two fights lost on purpose on the first two nights only, calls on the others | 100.0% | **75.0%** |

The last row is a hole that is still open: losing on purpose early pays well.

## Run

```
npx vite sketches/ahead                                       # to play
npx vite build -c sketches/ahead/vite.config.ts               # one file: sketches/ahead/dist/index.html
npx tsc -p sketches/ahead --noEmit
npx vitest run --config sketches/ahead/vitest.config.ts
npx tsx sketches/ahead/scripts/smoke.ts                       # needs Playwright (NODE_PATH=$(npm root -g) if it is global) and a build; SMOKE_SHOTS=dir, SMOKE_LATE=1, SMOKE_SEED=n
npx tsx sketches/ahead/scripts/sim.ts [players|calls|saves|variety|growth|luck|options]   # SIM_YEAR=mild for 순한 해, SIM_SCALE=0.1 for a quick look; all of it takes well over an hour
npx tsx sketches/ahead/scripts/quick.ts 20 '{"grown":[170,220,340,520,650],"boss":[700,650]}' strong strong-one   # a few years with other numbers
```

The numbers to turn are `WEIGHTS` and `PIECES` in `core/year.ts`. `core/` is pure: state is plain JSON, seeds included. `app/` draws it. `window.__year` is there for the smoke test.
