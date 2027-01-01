# 한 해 액땜 (sketch)

The table of `sketches/giun/` with a year around it. It answers one question: does choosing your own gifts, committing to a direction and watching it snowball make people want to go on? Nothing is random and nothing is hidden.

## The year

- **A year is a row of nights** (five, then six), each with an 액 and two or three gifts held out. The calendar shows all of them from the first night: nature, health, gifts.
- **One gift a night.** What is not taken does not come this year. A tap on a gift plays its scene; 받을래요 takes it. The table as it stands is drawn above the gifts.
- **Going back is free.** A tap on an earlier night returns to just before its gift, with the table as it was then. Taking the same gift again gives back the table as it was arranged. The night the player came from stays on the calendar (되돌아오기) until the new way has come as far. Losing costs nothing: the table stays.
- **No dead ends.** Every combination of gifts can win every night. `scripts/sim.ts` finds a winning table for each, `tests/year.test.ts` repeats it. So there is no message about a wrong choice.
- **Seals.** A finished year gets the seal of the element whose tools did the most harm on the last night (불로, 물로, 바람으로, 벼락으로), and 버텨서 as well if the 액 was held off for at least as long as it needs to come down.
- **Between years**: the village (a house is lit when its year is finished; a year opens the next), lightning, which first comes in year 2, and the book of 5 tools × 4 elements, four of them with a name of their own. Nothing else is kept.

## The table

As in `sketches/giun/README.md`: 도구 × 기운, 활활 찌릿 꽁꽁 피식, natures, the strip, the scenes, the explanation of a loss. New here:

- **Three sizes.** Two of the same size make the next: 왕화살, 대왕화살; 큰불, 거센불. The third is worth about three of the second.
- **Neighbours count by size**: one of size 1, 2, 3 adds 2, 4, 6 times the element's own number. Several add up. This is where the big numbers come from.
- The 액 is drawn by the logarithm of its health. 묵은해 액 has 55 times the health of the first.
- Water that feeds lightning is no longer blamed as useless against ice.

## The three years

Health, seconds to the house, then the gifts. 2 and 3 are sizes.

| 첫째 해 | 액 | A | B |
| --- | --- | --- | --- |
| 설 | 얼음 27, 6초 | 화살 불 | |
| 대보름 | 얼음 70, 5초 | 연날리기: 방패연 바람 | 소금 한 줌: 소금 바람 |
| 단오 | 불 90, 5초 | 단오 부채: 부채 물 | 창포물: 물 물 |
| 칠석 | 안개 2겹 110, 5초 | 곧은 화살: 화살 방울 | 모깃불: 불 방울 |
| 동지 | 얼음 250, 4초 | 팥죽 쑨 불: 불2 | 겨울바람: 바람2 화살 |

| 둘째 해 | 액 | A | B | C |
| --- | --- | --- | --- | --- |
| 설 | 얼음 30, 6초 | 화살 불 | 마른벼락: 화살 벼락 | |
| 대보름 | 얼음 60, 5초 | 연날리기: 방패연 바람 소금 | 쥐불놀이: 불 불 소금 | |
| 단오 | 불 90, 5초 | 단오 부채: 부채 물 | 창포물: 물 물 | |
| 장마 | 안개 2겹 120, 5초 | 천둥: 벼락 부채 | 젖은 바람: 바람 바람 | |
| 추석 | 껍질 2겹 260, 4.5초 | 달밤 벼락: 벼락2 방울 | 활쏘기: 화살 화살 화살 | |
| 동지 | 얼음, 껍질 2겹 600, 4초 | 팥죽 쑨 불: 불2 바람2 | 겨울바람: 바람2 방울2 | 눈 속 천둥: 벼락2 물2 방울 |

| 셋째 해 | 액 | A | B | C |
| --- | --- | --- | --- | --- |
| 설 | 얼음 65, 6초 | 화살 불 바람 | 마른벼락: 화살 벼락 물 | |
| 삼짇날 | 안개 2겹 75, 5초 | 새 부채: 화살 부채 | 봄바람: 소금 바람 | |
| 단오 | 껍질 2겹 130, 5초 | 단오 벼락: 벼락2 방패연 | 단옷날 쑥불: 불2 화살 | |
| 삼복 | 불 200, 4.5초 | 우물물: 물2 방울 | 더위 쫓는 바람: 바람2 소금2 | |
| 추석 | 안개 2겹, 껍질 2겹 500, 4초 | 달밤 벼락: 벼락2 방울2 | 활쏘기: 화살2 화살2 방울 | |
| 섣달그믐 | 묵은해, 안개 2겹, 껍질 3겹 1500, 4초 | 밤새 켠 불: 불3 바람2 방울2 | 마지막 천둥: 벼락3 물2 방울2 | 새벽바람: 바람3 화살3 방울2 |

Customs used: kites and field fires at 대보름, fans and sweet-flag water at 단오, smudge fires on summer nights, red bean porridge at 동지, lights kept burning all night at 섣달그믐. The rest (lightning, wind, salt, arrows) are plain images of the season, not customs.

## Where things are

`core/years.ts` the years; `core/trip.ts` choosing, going on, going back; `core/record.ts` seals, unlocking, the book; `core/specs.ts` the numbers of the table. `app/views.ts` village, calendar, book; `app/main.ts` the table and the fight. `core` is pure.

## Commands (from the repository root)

```sh
npx tsc -p sketches/year --noEmit
npx vitest run --config sketches/year/vitest.config.ts
npx tsx sketches/year/scripts/sim.ts               # the measurements (a few minutes); [year] [boards] [quick]: "sim.ts 2 1 quick" only checks for dead ends
npx tsx sketches/year/scripts/tune.ts 3 4 6        # how much harm each choice can do, to set a health: year, restarts, nights
npx vite build -c sketches/year/vite.config.ts     # sketches/year/dist/index.html
npx tsx sketches/year/scripts/smoke.ts             # after a build; SMOKE_SHOTS=folder, SMOKE_LATE=1 for the third year only
npx vite -c sketches/year/vite.config.ts           # while working on it
```
