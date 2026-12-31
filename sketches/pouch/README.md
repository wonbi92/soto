# 복주머니 싸기 (sketch)

A small playable sketch of a bag-packing puzzle: pack folk objects into a small pouch, merge and fuse them, then watch them fight the 액 by themselves. It answers one question: does "it looks impossible, then I find the pouch" work here? Nothing is random and nothing is hidden.

## Rules as built

- **Pouch.** 4×4 cells, some closed at first (4 open in round 1, all 16 in round 10). Items do not rotate. Dropping an item on others pushes them to the shelf. Nothing is ever lost.
- **Merge.** An item on the same item of the same strength: one stronger item (★★, ★★★) with the same shape.
- **Fuse** (from round 5). 방울+팥 불꽃놀이, 엽전+팥 돈벼락, 붓+팥 장원급제, 쑥+팥 장수복, 방울+엽전 복덩이, 방울+소금 별꽃불. The result has the higher strength of the two. While an item is held, partners glow and show the result.
- **Undo.** Tap a merged or fused item, 나누기.
- **Fight.** At most ten seconds, shown by the moon. Every item acts on its own beat. The 액 at 0 is a win; the lantern (40) at 0, or the moon set, is a loss.
- **Helpers** (방울 faster, 엽전 stronger, 복덩이 both) help the items their arrows touch.
- **Traits.** Shell (hits under a number bounce), fast, immune to one luck, cap (one hit never takes more than a number), growing.
- **Loss.** Says how close it was and names what helped least, marks it, and shows each item's share. The pouch stays as it was.

`core` is pure; the numbers are in `core/specs.ts`; `app` is the page.

## Commands (from the repository root)

```sh
npx tsc -p sketches/pouch --noEmit
npx vitest run --config sketches/pouch/vitest.config.ts
npx tsx sketches/pouch/scripts/sim.ts 10000 40      # the measurements; a third argument picks rounds, e.g. 8,9,10
npx tsx sketches/pouch/scripts/tune.ts 10           # how much harm pouches can do, to choose a foe's health
npx vite build -c sketches/pouch/vite.config.ts     # sketches/pouch/dist/index.html
npx tsx sketches/pouch/scripts/smoke.ts             # after a build; SMOKE_SHOTS=folder
npx vite -c sketches/pouch/vite.config.ts           # while working on it
```
