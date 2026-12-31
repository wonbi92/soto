# 집 지키기 (sketch)

A small playable sketch: by day you stick one talisman on the house, by night the house defends itself. It answers one question: is this fun to decide and to watch?

## Rules as built

- The house has nine places: three lanes (left, middle, right) by eaves, windows and doors. 액 come down the lanes one row per beat, so each is over the house for three beats.
- **Day.** The coming night is shown over the lanes. Pick one of three talismans and stick it on an empty place. Until the night starts the pick can be changed and everything already up can be moved or swapped. One of the three always answers a colour that is coming.
- **Reach** (the dots on the card), besides its own place: 재물 its row, 공부 its column, 연애 diagonals, 건강 the four next to it, 액막이 everything that is not next to it.
- **Blows.** Every beat a talisman strikes one 액 in reach, its own colour first, then the nearest to the door. One blow stops a common 액 of its own colour (two a big one). Another colour takes five.
- **Pairs.** Two different lucks side by side or one above the other are a named pair. It goes off on the first own-colour blow of the night, then after every three, and sweeps every 액 of both colours over the reach of both talismans. A sweep charges the pairs next to it, which is where chains come from. A full pair waits until there is something to sweep.
- **Doubles.** Two of the same luck next to each other strike twice as hard.
- **Door.** Each lane's door holds two 액 a night. A third puts out one lantern. There are three lanterns and seven nights.
- **Loss.** Says where it came through, what guarded that side, what did the least, and one change that would have held that last night (found by replaying it).
- "같은 밤 다시" keeps the seed: same nights, same offers. "새 판" takes a new one.

`src/core` is pure and seeded; `src/app` is the page; the numbers to tune are `PLAN` in `src/core/seed.ts` and the constants in `src/core/rules.ts`.

## Commands (from the repository root)

```sh
npx tsc -p sketches/guard --noEmit
npx vitest run sketches/guard
npx tsx sketches/guard/scripts/sim.ts 1000
npx vite build -c sketches/guard/vite.config.ts && node sketches/guard/scripts/single-file.mjs   # sketches/guard/dist/index.html
npx tsx sketches/guard/scripts/smoke.ts                                                          # after a build; SMOKE_SHOTS=folder
npx vite -c sketches/guard/vite.config.ts                                                        # while working on it
```
