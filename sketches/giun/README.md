# 기운 담기 (sketch)

Put an element into a tool, lay the tools on a low table, watch them drive the 액 off before it comes down on the house. It answers one question: is combining more inviting when the player can guess the result beforehand? Nothing is random and nothing is hidden.

## Rules as built

- **One grammar.** 도구 × 기운, named and drawn as "element + tool". The tool decides how, the element what extra.
  - 화살 one hard hit. 소금 four small ones. 부채 pushes the 액 back up. 방울 makes the tools beside it act more often. 방패연 leaves the table and holds the 액 in front of the house once.
  - 불 burns on after the hit. 물 slows. 바람 makes the tool act more often (a kite holds longer). 벼락 strikes at once and breaks shells.
- **Same on same** makes one big one: 왕화살, 큰불. Two sizes only.
- **Neighbours** (up, down, left, right; also from an element lying bare on the table). 바람+불 활활, 물+벼락 찌릿, 바람+물 꽁꽁 (ice, a full stop): the number triples, or five times beside a big one, and several neighbours add up. 물+불 피식: the fire is out. Shown while the finger is still down.
- **Undo.** Tap a thing: 기운 빼기, 둘로 나누기. An element that has to make room goes to the shelf.
- **The 액** has health and comes down in 5 seconds (6 in round 1). At 0 health it is gone; at the lantern the round is lost. Pushes, slowing, ice and the kite buy time, but the night lasts 9 seconds.
- **Natures**, each answered by one element. 얼음: fire counts twice, water nothing. 불: fire nothing, water hurts. 안개: everything misses until wind (바람 or any 부채) has cleared each layer. 껍질: anything under 20 bounces until lightning has broken each layer.
- **Rounds.** New things each round, all kept. 1 얼음 (화살, 불). 2 불 (소금, 물). 3 얼음 (바람). 4 안개 (부채, 화살). 5 껍질 (벼락, 방울). 6 큰 얼음 (불, 방패연). 7 짙은 안개 (바람, 소금). 8 두꺼운 껍질 (물, 벼락). 9 안개 낀 불 (화살, 물). 10 껍질 쓴 얼음 (바람, 불).
- **Loss.** How close it was, one cause, the things marked. The table stays as it was.

## How it explains itself

- **Three jobs**, each with one colour and one sign on the dish, the shelf, the gifts to come and the card: 피해 (red, 화살 and 소금), 시간 (violet, 부채 and 방패연), 옆 (cream, 방울). The plates beside a picture name the unit and give one action: 피해 9, 밀기 0.3초, 옆 30%. Fire or lightning in a fan adds a red plate to the violet one. An element that counts for nothing gets a grey plate with the reason (불엔 / 불 0). 팅 on a plate: too small for the shell that is still there.
- **The strip** over the table adds up the plates (`core/totals.ts`, no fight is played). *1초에 피해*: each thing's harm per action divided by how often it acts. *버는 시간*: what each thing buys while the 액 comes down once. Neighbours, bells and nature count; layers of fog and shell, the end of the night and overkill do not, and the label says 안개 걷힌 뒤 or 껍질 깬 뒤. A kite works once per descent, so its harm is spread over one. Tapping the strip shows each thing's part.
- **One track for time**: 5 seconds from sky to house, lengthened by the time bought, up to the morning at 9. In the fight a dot runs along it and the house moves away. A figure that would reach past the morning is not cut down, but the track is full.
- **After a fight** the strip and the dishes show what happened: harm and seconds per tool (`tally`), extra turns for a bell. The harm adds up to the health lost, the seconds to how late the 액 arrived.
- **Scenes** (`app/demo.ts`): the first time a tool or a nature arrives, two or three seconds of it at work. A tap goes on. The same scene loops small on the card of a tapped thing (or of the 액); tapping that plays it big again.
- **The fight**: a push throws the 액 up and its seconds fly into the countdown; a kite counts down what it still holds; layers are counted beside the 액; small hits bounce with 팅, misses go past.
- Reactions and a bell's help are marked on the edge between two dishes. Nothing may cover a picture or a plate; the smoke test measures it.

Known oddity: 물 in a 방패연 slows nothing, because the 액 has already arrived when the kite touches it (ice does stop it, and it hurts a 불 액). The plate says 집 앞 / 물 0.

`core` is pure; the numbers are in `core/specs.ts`; `app` is the page.

## Commands (from the repository root)

```sh
npx tsc -p sketches/giun --noEmit
npx vitest run --config sketches/giun/vitest.config.ts
npx tsx sketches/giun/scripts/sim.ts 10000 40      # the measurements; a third argument picks rounds, e.g. 8,9,10
npx tsx sketches/giun/scripts/tune.ts 10           # how much harm boards can do, to choose a health
npx vite build -c sketches/giun/vite.config.ts     # sketches/giun/dist/index.html
npx tsx sketches/giun/scripts/smoke.ts             # after a build; SMOKE_SHOTS=folder
npx vite -c sketches/giun/vite.config.ts           # while working on it
```
