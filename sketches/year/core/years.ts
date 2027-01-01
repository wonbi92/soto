import type { Foe, Gift, Night, Offer, Year } from './types';

const foe = (name: string, hp: number, far: number, more: Partial<Foe> = {}): Foe => ({ name, hp, far, ...more });
const from = (name: string, ...gifts: Gift[]): Offer => ({ from: name, gifts });
const night = (name: string, f: Foe, ...offers: Offer[]): Night => ({ name, foe: f, offers });

/** Every 액 and every gift of a year stands here, and all of it is on the calendar from the first night. */
export const YEARS: readonly Year[] = [
  {
    name: '첫째 해',
    ways: ['fire', 'wind'],
    nights: [
      night('설', foe('얼음 액', 27, 60, { icy: true }), from('새해 첫 불', 'arrow', 'fire')),
      night('대보름', foe('얼음 액', 70, 50, { icy: true }), from('연날리기', 'kite', 'wind'), from('소금 한 줌', 'salt', 'wind')),
      night('단오', foe('불 액', 90, 50, { burning: true }), from('단오 부채', 'fan', 'water'), from('창포물', 'water', 'water')),
      night('칠석', foe('안개 액', 110, 50, { fog: 2 }), from('곧은 화살', 'arrow', 'bell'), from('모깃불', 'fire', 'bell')),
      night('동지', foe('큰 얼음 액', 250, 40, { icy: true }), from('팥죽 쑨 불', 'fire2'), from('겨울바람', 'wind2', 'arrow')),
    ],
  },
  {
    name: '둘째 해',
    ways: ['fire', 'water', 'wind', 'bolt', 'time'],
    nights: [
      night('설', foe('얼음 액', 30, 60, { icy: true }), from('새해 첫 불', 'arrow', 'fire'), from('마른벼락', 'arrow', 'bolt')),
      night('대보름', foe('얼음 액', 60, 50, { icy: true }), from('연날리기', 'kite', 'wind', 'salt'), from('쥐불놀이', 'fire', 'fire', 'salt')),
      night('단오', foe('불 액', 90, 50, { burning: true }), from('단오 부채', 'fan', 'water'), from('창포물', 'water', 'water')),
      night('장마', foe('안개 액', 120, 50, { fog: 2 }), from('천둥', 'bolt', 'fan'), from('젖은 바람', 'wind', 'wind')),
      night('추석', foe('껍질 액', 260, 45, { shell: 2 }), from('달밤 벼락', 'bolt2', 'bell'), from('활쏘기', 'arrow', 'arrow', 'arrow')),
      night('동지', foe('껍질 쓴 얼음 액', 600, 40, { icy: true, shell: 2 }), from('팥죽 쑨 불', 'fire2', 'wind2'), from('겨울바람', 'wind2', 'bell2'), from('눈 속 천둥', 'bolt2', 'water2', 'bell')),
    ],
  },
  {
    name: '셋째 해',
    ways: ['fire', 'water', 'wind', 'bolt', 'time'],
    nights: [
      night('설', foe('얼음 액', 65, 60, { icy: true }), from('새해 첫 불', 'arrow', 'fire', 'wind'), from('마른벼락', 'arrow', 'bolt', 'water')),
      night('삼짇날', foe('안개 액', 75, 50, { fog: 2 }), from('새 부채', 'arrow', 'fan'), from('봄바람', 'salt', 'wind')),
      night('단오', foe('껍질 액', 130, 50, { shell: 2 }), from('단오 벼락', 'bolt2', 'kite'), from('단옷날 쑥불', 'fire2', 'arrow')),
      night('삼복', foe('불 액', 200, 45, { burning: true }), from('우물물', 'water2', 'bell'), from('더위 쫓는 바람', 'wind2', 'salt2')),
      night('추석', foe('안개 낀 껍질 액', 500, 40, { fog: 2, shell: 2 }), from('달밤 벼락', 'bolt2', 'bell2'), from('활쏘기', 'arrow2', 'arrow2', 'bell')),
      night('섣달그믐', foe('묵은해 액', 1500, 40, { fog: 2, shell: 3 }), from('밤새 켠 불', 'fire3', 'wind2', 'bell2'), from('마지막 천둥', 'bolt3', 'water2', 'bell2'), from('새벽바람', 'wind3', 'arrow3', 'bell2')),
    ],
  },
];
