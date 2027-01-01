# 액땜 떼 (sketch)

`sketches/keeper/` with a crowd instead of one 액, a pouch instead of fixed gifts, three evolutions and critical hits. It answers one question: can luck and skill share a night, so that an impossible table is sometimes saved by a good idea and sometimes by the right thing turning up?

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
| 섣달그믐 | 바람 | 36×17, 우두머리 820 껍질 4 | 2 |

## The luck: two places only

**The pouch.** 24 pieces, the same every year: 화살 3, 소금 3, 부채 2, 방울 2, 방패연 3, 불 3, 물 2, 바람 3, 벼락 3. Each night three different kinds come out and one is taken; the others go back. What is left is always on screen, and the open pouch shows it piece by piece.
- 다시 뽑기: once a night, free, three others.
- 덤: after two lost fights in one night, one extra draw, once a night, free.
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
2. the first of these that is true: the dog at another moment would have won this very fight; the table wins at least half its fights and had bad luck; another table of the same things wins at least 8 of 10; a gift that was shown tonight would have given such a table; one that did not come would have, and so many are left. If nothing is found, nothing is claimed;
3. how often this table wins out of ten.

The search is limited, so "nothing found" is not proof.

## Left out, with reasons

- **찜** (keeping one gift for the next night): see the table below. It makes the year easier and does not make more lucky saves, for one more thing to understand.
- **A win chance before the fight**: it would turn laying the table into chasing a gauge. The chance is told after a loss.
- **Scenes that explain each tool**: the first nights show it.

## Measured

`scripts/sim.ts`. Three rules play, not people (`scripts/players.ts`), at most three fights a night, no 덤 unless said. Strong: a search lays the table and picks the gift. Middling: merges everything, a fixed favourite layout and five variations, the one with the highest header totals. Random: random gift and table. "Strength": how much healthier the crowd could be and still be beaten with average critical luck.

| | Aim | Found |
| --- | --- | --- |
| Strong finishes | about 90% or more | 99.0% of 400 years (98.5% without losing a fight) |
| Years nobody can finish | very few | 0 of 400 (the 4 the strong player failed were all finished by a wider search) |
| Middling finishes | 40 to 60% | 48.3% of 2000 |
| Random finishes | under 10% | 0.7% of 2000 |
| Lucky save, middling, 300 years | 15 to 30% | 28.0% (17.0% won a night that could not be won before the gift; 18.3% won with a table below even odds, 4.3% at the first fight) |
| Arrow beside a bell deals most, nights 2 to 6 | under 40% | 19.0%, **but 60.9% on the last night** |
| One tool deals most, nights 2 to 6 | at most about half | **missed: salt 59.3%** (arrow 17.2, 달집불 15.0, 액막이연 8.2) |
| Evolutions on the best tables, nights 2 to 6 | each now and then | 액막이연 38.3%, 달집불 20.1%, 회오리 6.1% (last night 37.4, 50.8, 22.0) |

Median strength of the best table, night by night (need is 1): 3.13, 4.48, 2.29, 2.00, 3.73, 2.14. Against the last night's crowd: 0, 0, 0, 0.82, 1.37, 2.14.

Critical hits: the best table of each night wins 98.7 to 100% of its fights. 4.7% of the middling player's nights are coin-flips (30 to 70%), 12.6% lie between 10 and 90%. Of the spread in "finished" for the middling player, 84.1% comes from the draw and 15.9% from critical hits (75 draws × 24 fight seeds). If the strong player lays the table for the middling player's gifts, 49.0% becomes 99.0%: placement weighs most.

Weighed (1000 middling years, so the baseline is 49.4%):

| Rule | Middling | Strong (50 years) | Middling years with a night won below even odds |
| --- | --- | --- | --- |
| as it is, without 덤 | 49.4% | 96.0% | 20.2% |
| no redraw | 46.0% | 96.0% | 19.3% |
| 찜 | 55.7% | 98.0% | 18.9% |
| six fights a night | 54.9% | 98.0% | 26.5% |
| six fights and the 덤 | 86.4% | 100.0% | 53.5% |

The game as it is played allows any number of fights and has the 덤, so the last row is nearest to what a patient player meets. Without critical hits the middling player finishes 17.7%; without lightning's bonus 42.8%.

Fights with the middling player's tables last (median, normal speed) 4.8, 9.6, 11.6, 13.2, 13.3 and 14.2 seconds.

## Run

```
npx vite sketches/swarm                                       # to play
npx vite build -c sketches/swarm/vite.config.ts               # one file: sketches/swarm/dist/index.html
npx tsc -p sketches/swarm --noEmit
npx vitest run --config sketches/swarm/vitest.config.ts
npx tsx sketches/swarm/scripts/smoke.ts                       # needs Playwright (NODE_PATH=$(npm root -g) if it is global) and a build; SMOKE_SHOTS=dir, SMOKE_LATE=1
npx tsx sketches/swarm/scripts/sim.ts [players|wide|saves|variety|growth|luck|options]   # SIM_SCALE=0.1 for a quick look
npx tsx sketches/swarm/scripts/quick.ts 20                    # a few years with example tables
```

`core/` is pure: state is plain JSON, seeds included. `app/` draws it. `window.__year` is there for the smoke test.
