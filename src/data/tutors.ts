// 기술가르침 (작품별 장소·조건·비용)
// 원본 데이터(PokeAPI)에는 "어느 작품에서 가르침으로 배우는지"만 있고 장소·비용은 없어 직접 작성함.
// - region: 그 작품의 지방 key (stages.ts)
// - gate:   "그 도시에 도착했다"고 볼 스테이지 이름 (그 도시를 지나야만 갈 수 있는 스테이지)
// - cost:   free / money(원) / bp / coin / shards {색: 개수}
// 정확하지 않은 장소·비용에는 `// 확인필요` 를 달아 둠. BP·코인·조각은 아직 얻는 곳이 없음 (나중에 채움)
import { REGIONS } from './stages'

export type ShardColor = 'red' | 'blue' | 'yellow' | 'green'
export interface TutorCost {
  money?: number
  bp?: number
  coin?: number
  shards?: Partial<Record<ShardColor, number>>
}
export interface TutorSource {
  region: string
  place: string
  gate: string
  cost: TutorCost
}

export const SHARD_ITEM: Record<ShardColor, string> = {
  red: 'red-shard',
  blue: 'blue-shard',
  yellow: 'yellow-shard',
  green: 'green-shard',
}
export const SHARD_KO: Record<ShardColor, string> = { red: '빨강조각', blue: '파랑조각', yellow: '노랑조각', green: '초록조각' }

const FREE: TutorCost = {}
const ULTIMATE = ['frenzy-plant', 'blast-burn', 'hydro-cannon']
const PLEDGE = ['grass-pledge', 'fire-pledge', 'water-pledge']

/** 버전 그룹(PokeAPI id) → 기술별 가르침 정보. 기술 목록에 없으면 default */
interface VgTutors {
  default: TutorSource
  moves?: Record<string, TutorSource>
}
const each = (ids: string[], src: TutorSource) => Object.fromEntries(ids.map((id) => [id, src]))

// 에메랄드 배틀프런티어 BP // 확인필요 (비용)
const EM_FRONTIER: Record<string, number> = {
  'soft-boiled': 16, 'seismic-toss': 24, 'dream-eater': 24, 'mega-punch': 24, 'mega-kick': 48, 'body-slam': 48,
  'rock-slide': 48, counter: 48, 'thunder-wave': 48, 'swords-dance': 48, 'defense-curl': 16, snore: 24,
  'mud-slap': 24, swift: 24, 'icy-wind': 24, endure: 48, 'psych-up': 48, 'ice-punch': 48, 'thunder-punch': 48, 'fire-punch': 48,
}

// 블랙2·화이트2 조각 가르침: 마을마다 받는 조각이 다름. 출처: serebii.net (B2W2 Move Tutors)
const B2W2_RED: Record<string, number> = {
  covet: 2, 'bug-bite': 2, 'drill-run': 4, bounce: 4, 'signal-beam': 4, 'iron-head': 4, 'super-fang': 6, uproar: 6, 'seed-bomb': 6,
  'dual-chop': 6, 'low-kick': 8, 'gunk-shot': 8, 'thunder-punch': 10, 'fire-punch': 10, 'ice-punch': 10,
}
const B2W2_BLUE: Record<string, number> = {
  'last-resort': 2, 'iron-defense': 2, 'magnet-rise': 4, 'magic-coat': 4, block: 6, 'hyper-voice': 6, electroweb: 6, 'icy-wind': 6, 'iron-tail': 6,
  'aqua-tail': 8, 'earth-power': 8, 'zen-headbutt': 8, 'foul-play': 8, superpower: 10, gravity: 10, 'dragon-pulse': 10, 'dark-pulse': 10,
}
const B2W2_YELLOW: Record<string, number> = {
  bind: 2, snore: 2, 'heal-bell': 4, 'knock-off': 4, synthesis: 6, roost: 6, 'sky-attack': 8, 'role-play': 8, 'heat-wave': 10,
  'giga-drain': 10, 'drain-punch': 10, 'pain-split': 10, tailwind: 10,
}
const B2W2_GREEN: Record<string, number> = {
  'worry-seed': 6, 'gastro-acid': 6, 'helping-hand': 8, 'after-you': 8, 'magic-room': 8, 'wonder-room': 8, spite: 8, recycle: 10, trick: 10,
  'stealth-rock': 10, outrage: 10, endeavor: 10, 'sleep-talk': 10, 'skill-swap': 10, snatch: 10,
}
// 오메가루비·알파사파이어 배틀리조트의 BP 가르침. 출처: serebii.net (ORAS Move Tutors). 목록에 없으면 8 BP
const ORAS_BP: Record<number, string[]> = {
  4: ['bind', 'snore', 'water-pulse', 'shock-wave', 'bug-bite', 'covet'],
  12: ['knock-off', 'super-fang', 'dual-chop', 'aqua-tail', 'dragon-pulse', 'seed-bomb', 'heat-wave', 'last-resort', 'hyper-voice', 'foul-play', 'earth-power', 'icy-wind'],
  16: ['endeavor', 'outrage', 'superpower', 'gunk-shot', 'sky-attack', 'focus-punch'],
}
// 울트라썬·울트라문 해변의 만타인서핑 접수처와 배틀트리의 BP 가르침. 출처: serebii.net (USUM Move Tutors). 비용이 목록에 없으면 8 BP
const USUM_BP: Record<number, string[]> = {
  4: ['snore', 'bind', 'shock-wave', 'covet', 'bug-bite', 'water-pulse'],
  12: ['last-resort', 'aqua-tail', 'icy-wind', 'seed-bomb', 'laser-focus', 'foul-play', 'super-fang', 'stomping-tantrum', 'earth-power', 'dual-chop', 'heat-wave', 'hyper-voice', 'knock-off', 'dragon-pulse'],
  16: ['endeavor', 'focus-punch', 'liquidation', 'outrage', 'sky-attack', 'throat-chop', 'gunk-shot', 'superpower'],
}
const USUM_TUTORS: { place: string; gate: string; moves: string[] }[] = [
  { place: '빅웨이브비치', gate: '2번도로', moves: ['snore', 'heal-bell', 'electroweb', 'defog', 'low-kick', 'uproar', 'bind', 'helping-hand', 'shock-wave', 'block', 'last-resort', 'worry-seed', 'covet', 'bug-bite', 'snatch', 'recycle'] },
  { place: '환대비치', gate: '4번도로', moves: ['iron-tail', 'spite', 'after-you', 'giga-drain', 'synthesis', 'ally-switch', 'signal-beam', 'gravity', 'stealth-rock', 'iron-defense', 'telekinesis', 'magnet-rise', 'bounce', 'role-play', 'fire-punch', 'water-pulse'] },
  { place: '울라울라비치', gate: '12번도로', moves: ['iron-head', 'aqua-tail', 'pain-split', 'tailwind', 'thunder-punch', 'endeavor', 'focus-punch', 'icy-wind', 'zen-headbutt', 'seed-bomb', 'laser-focus', 'trick', 'drill-run', 'magic-coat', 'ice-punch', 'wonder-room', 'magic-room'] },
  { place: '배틀트리', gate: '포니험로', moves: ['liquidation', 'gastro-acid', 'foul-play', 'super-fang', 'outrage', 'sky-attack', 'throat-chop', 'stomping-tantrum', 'skill-swap', 'earth-power', 'gunk-shot', 'dual-chop', 'drain-punch', 'heat-wave', 'hyper-voice', 'superpower', 'knock-off', 'dragon-pulse'] },
]
const usumBp = (id: string): number => Number(Object.keys(USUM_BP).find((bp) => USUM_BP[+bp]!.includes(id)) ?? 8)
const shardTutor = (region: string, place: string, gate: string, color: ShardColor, list: Record<string, number>) =>
  Object.fromEntries(Object.entries(list).map(([id, n]) => [id, { region, place, gate, cost: { shards: { [color]: n } } }]))

const VG: Record<number, VgTutors> = {
  // 크리스탈: 금빛시티 게임코너 (불꽃·번개·냉동 기술)
  4: { default: { region: 'johto-c', place: '금빛시티 게임코너', gate: '35번도로', cost: { coin: 4000 } } },
  // 에메랄드: 배틀프런티어(BP) + 각지의 1회용 가르침
  6: {
    default: { region: 'hoenn-e', place: '호연 각지의 기술 가르침', gate: '117번도로', cost: FREE }, // 확인필요 (도시별 장소)
    moves: Object.fromEntries(
      Object.entries(EM_FRONTIER).map(([id, bp]) => [id, { region: 'hoenn-e', place: '배틀프런티어', gate: '챔피언로드', cost: { bp } }]),
    ),
  },
  // 파이어레드·리프그린: 각지의 무료 가르침, 궁극 기술은 2섬 땅끝곶
  7: {
    default: { region: 'kanto-frlg', place: '관동 각지의 기술 가르침', gate: '돌산터널', cost: FREE }, // 확인필요 (도시별 장소)
    moves: {
      ...each(ULTIMATE, { region: 'kanto-frlg', place: '2섬 곶 언저리', gate: '곶 언저리', cost: FREE }),
      'mega-punch': { region: 'kanto-frlg', place: '4번도로', gate: '4번도로', cost: FREE },
      'mega-kick': { region: 'kanto-frlg', place: '4번도로', gate: '4번도로', cost: FREE },
      'rock-slide': { region: 'kanto-frlg', place: '돌산터널', gate: '돌산터널', cost: FREE },
      'double-edge': { region: 'kanto-frlg', place: '챔피언로드', gate: '챔피언로드', cost: FREE },
    },
  },
  // 디아루가·펄기아: 궁극 기술 228번도로, 용성군 210번도로
  8: {
    default: { region: 'sinnoh-dp', place: '228번도로', gate: '228번도로', cost: FREE },
    moves: { 'draco-meteor': { region: 'sinnoh-dp', place: '210번도로', gate: '210번도로', cost: FREE } },
  },
  // 플라티나: 212번도로 등 조각 가르침
  9: {
    default: { region: 'sinnoh-pt', place: '212번도로 기술 가르침', gate: '212번도로', cost: { shards: { red: 2, blue: 2, yellow: 2, green: 2 } } }, // 확인필요 (장소별·비용)
    moves: {
      ...each(ULTIMATE, { region: 'sinnoh-pt', place: '228번도로', gate: '228번도로', cost: FREE }),
      'draco-meteor': { region: 'sinnoh-pt', place: '210번도로', gate: '210번도로', cost: FREE },
    },
  },
  // 하트골드·소울실버: 배틀프런티어 BP, 궁극 기술·용성군은 검은먹시티
  10: {
    default: { region: 'johto-hgss', place: '배틀프런티어', gate: '40번도로', cost: { bp: 40 } }, // 확인필요 (비용)
    moves: each([...ULTIMATE, 'draco-meteor'], { region: 'johto-hgss', place: '검은먹시티', gate: '45번도로', cost: FREE }),
  },
  // 블랙·화이트: 맹세 기술·궁극 기술·용성군 무료
  11: {
    default: { region: 'unova-bw', place: '물풍경시티', gate: '6번도로', cost: FREE },
    moves: {
      ...each(ULTIMATE, { region: 'unova-bw', place: '13번도로', gate: '13번도로', cost: FREE }),
      'draco-meteor': { region: 'unova-bw', place: '쌍용시티', gate: '10번도로', cost: FREE },
      'secret-sword': { region: 'unova-bw', place: '설화의 습지초원', gate: '설화의 습지초원', cost: FREE },
      'relic-song': { region: 'unova-bw', place: '구름시티 카페', gate: '4번도로', cost: FREE },
    },
  },
  // 블랙2·화이트2: 조각 가르침 (물풍경시티 빨강, 산로마을 파랑, 기하시티 노랑, 칠보시티 초록), 맹세·궁극 기술은 PWT
  14: {
    default: { region: 'unova-b2w2', place: '물풍경시티', gate: '6번도로', cost: { shards: { red: 4 } } },
    moves: {
      ...shardTutor('unova-b2w2', '물풍경시티', '6번도로', 'red', B2W2_RED),
      ...shardTutor('unova-b2w2', '산로마을', '리버스마운틴', 'blue', B2W2_BLUE),
      ...shardTutor('unova-b2w2', '기하시티', '해변동혈', 'yellow', B2W2_YELLOW),
      ...shardTutor('unova-b2w2', '칠보시티', '3번도로', 'green', B2W2_GREEN),
      ...each([...ULTIMATE, ...PLEDGE], { region: 'unova-b2w2', place: '포켓몬 월드 토너먼트', gate: '6번도로', cost: FREE }),
      'draco-meteor': { region: 'unova-b2w2', place: '쌍용시티', gate: '9번도로', cost: FREE },
      'secret-sword': { region: 'unova-b2w2', place: '설화의 습지초원', gate: '설화의 습지초원', cost: FREE },
      'relic-song': { region: 'unova-b2w2', place: '구름시티 카페', gate: '4번도로', cost: FREE },
    },
  },
  // X·Y: 맹세 기술·궁극 기술·용성군 무료. 출처: serebii.net (X·Y Move Tutors)
  15: {
    default: { region: 'kalos-xy', place: '후늬시티', gate: '14번도로', cost: FREE },
    moves: {
      ...each([...ULTIMATE, 'secret-sword', 'relic-song'], { region: 'kalos-xy', place: '이설시티', gate: '19번도로', cost: FREE }),
      'draco-meteor': { region: 'kalos-xy', place: '21번도로', gate: '21번도로', cost: FREE },
    },
  },
  // 오메가루비·알파사파이어: 보라시티·루네시티 무료 가르침, 배틀리조트 BP 가르침. 출처: serebii.net (ORAS Move Tutors)
  16: {
    default: { region: 'hoenn-oras', place: '배틀리조트', gate: '배틀리조트', cost: { bp: 8 } },
    moves: {
      ...Object.fromEntries(
        Object.entries(ORAS_BP).flatMap(([bp, ids]) => ids.map((id): [string, TutorSource] => [id, { region: 'hoenn-oras', place: '배틀리조트', gate: '배틀리조트', cost: { bp: +bp } }])),
      ),
      ...each([...ULTIMATE, ...PLEDGE], { region: 'hoenn-oras', place: '보라시티', gate: '110번도로', cost: FREE }),
      ...each(['secret-sword', 'relic-song'], { region: 'hoenn-oras', place: '보라시티 카페', gate: '110번도로', cost: FREE }),
      'draco-meteor': { region: 'hoenn-oras', place: '루네시티', gate: '각성의 사당', cost: FREE },
      'dragon-ascent': { region: 'hoenn-oras', place: '유성의 폭포', gate: '하늘기둥', cost: FREE }, // 에피소드 델타 뒤 전승자 할머니
    },
  },
  // 썬·문: 모두 무료. 출처: serebii.net (Sun·Moon Move Tutors)
  17: {
    default: { region: 'alola-sm', place: '하우올리시티 쇼핑몰', gate: '하우올리시티', cost: FREE },
    moves: {
      ...each([...ULTIMATE, ...PLEDGE], { region: 'alola-sm', place: '하우올리시티 쇼핑몰', gate: '하우올리시티', cost: FREE }),
      'volt-tackle': { region: 'alola-sm', place: '코니코니시티', gate: '아칼라외곽', cost: FREE },
      ...each(['secret-sword', 'relic-song'], { region: 'alola-sm', place: '하노하노리조트', gate: '하노하노비치', cost: FREE }),
      ...each(['draco-meteor', 'dragon-ascent'], { region: 'alola-sm', place: '바다민족의 마을 포켓몬센터', gate: '바다민족의 마을', cost: FREE }),
    },
  },
  // 울트라썬·울트라문: 해변 세 곳과 배틀트리의 BP 가르침, 나머지는 무료. 출처: serebii.net (USUM Move Tutors)
  18: {
    default: { region: 'alola-usum', place: '배틀트리', gate: '포니험로', cost: { bp: 8 } },
    moves: {
      ...Object.fromEntries(USUM_TUTORS.flatMap(({ place, gate, moves }) => moves.map((id): [string, TutorSource] => [id, { region: 'alola-usum', place, gate, cost: { bp: usumBp(id) } }]))),
      ...each([...ULTIMATE, ...PLEDGE], { region: 'alola-usum', place: '하우올리시티 쇼핑몰', gate: '하우올리시티', cost: FREE }),
      ...each(['volt-tackle', 'secret-sword', 'relic-song'], { region: 'alola-usum', place: '하노하노리조트', gate: '하노하노비치', cost: FREE }),
      ...each(['draco-meteor', 'dragon-ascent'], { region: 'alola-usum', place: '바다민족의 마을 포켓몬센터', gate: '바다민족의 마을', cost: FREE }),
    },
  },
  // 레츠고: 파트너만 배우는 기술을 세 도시의 포켓몬센터에서 무료로 가르쳐 줌. 출처: serebii.net (Let's Go Move Tutors)
  19: {
    default: { region: 'kanto-lgpe', place: '블루시티 포켓몬센터', gate: '4번도로', cost: FREE },
    moves: {
      ...each(['floaty-fall', 'baddy-bad', 'glitzy-glow'], { region: 'kanto-lgpe', place: '무지개시티 포켓몬센터', gate: '7번도로', cost: FREE }),
      ...each(['splishy-splash', 'freezy-frost', 'sappy-seed', 'sparkly-swirl'], { region: 'kanto-lgpe', place: '연분홍시티 포켓몬센터', gate: '15번도로', cost: FREE }),
    },
  },
  // 소드·실드: 본편은 무료, 갑옷의 외딴섬은 마스터 도장에서 원작의 갑옷광석 5개 대신 5 BP. 출처: serebii.net (Sword·Shield Move Tutors)
  20: {
    default: { region: 'galar-swsh', place: '마스터 도장', gate: '청량한 습지초원', cost: { bp: 5 } },
    moves: {
      ...each(PLEDGE, { region: 'galar-swsh', place: '너클시티', gate: '스톤즈들판', cost: FREE }),
      ...each(ULTIMATE, { region: 'galar-swsh', place: '슛시티', gate: '10번도로', cost: FREE }),
      'draco-meteor': { region: 'galar-swsh', place: '키르쿠스마을 영웅의 탕', gate: '8번도로', cost: FREE },
      'steel-beam': { region: 'galar-swsh', place: '엔진시티', gate: '엔진시티', cost: FREE },
    },
  },
  // 브릴리언트 다이아몬드·샤이닝 펄
  23: {
    default: { region: 'sinnoh-bdsp', place: '228번도로', gate: '228번도로', cost: FREE },
    moves: { 'draco-meteor': { region: 'sinnoh-bdsp', place: '210번도로', gate: '210번도로', cost: FREE } },
  },
  // 레전드 아르세우스: 은두마을 기술 가르침 // 확인필요 (장소 이름·공적 포인트 비용)
  24: { default: { region: 'hisui', place: '히스이지방 기술 가르침', gate: '흑요 들판', cost: FREE } },
  // 스칼렛·바이올렛
  25: { default: { region: 'paldea-sv', place: '팔데아지방 기술 가르침', gate: '티스푼 오솔길', cost: FREE } }, // 확인필요
}

/** 이 작품에서 이 기술을 가르쳐 주는 곳 (데이터가 없는 작품이면 undefined) */
export function tutorSource(vg: number, moveId: string): TutorSource | undefined {
  const t = VG[vg]
  return t ? (t.moves?.[moveId] ?? t.default) : undefined
}

/** 그 지방의 기술 가르침 장소들 (장소마다 도착 조건·비용 종류) */
export function tutorPlacesOf(regionKey: string): { place: string; gate: string; costs: TutorCost[] }[] {
  const out = new Map<string, { place: string; gate: string; costs: TutorCost[] }>()
  for (const t of Object.values(VG))
    for (const src of [t.default, ...Object.values(t.moves ?? {})]) {
      if (src.region !== regionKey) continue
      const cur = out.get(src.place) ?? { place: src.place, gate: src.gate, costs: [] }
      if (!cur.costs.some((c) => JSON.stringify(c) === JSON.stringify(src.cost))) cur.costs.push(src.cost)
      out.set(src.place, cur)
    }
  return [...out.values()]
}

/** 표에 쓰인 지방·스테이지 이름이 실제로 있는지 (테스트용) */
export function tutorTableProblems(): string[] {
  const out: string[] = []
  for (const [vg, t] of Object.entries(VG)) {
    for (const src of [t.default, ...Object.values(t.moves ?? {})]) {
      const region = REGIONS.find((r) => r.key === src.region)
      if (!region) out.push(`${vg}: 지방 ${src.region} 없음`)
      else if (!region.stages.some((s) => s.name === src.gate || s.base === src.gate)) out.push(`${vg}: ${src.region} 에 스테이지 ${src.gate} 없음`)
    }
  }
  return [...new Set(out)]
}

/** 작품 이름 (지방 이름 포함) */
export function tutorRegionTitle(src: TutorSource): string {
  return REGIONS.find((r) => r.key === src.region)?.title ?? src.region
}

/** 비용 표시 */
export function tutorCostText(c: TutorCost): string {
  const parts: string[] = []
  if (c.money) parts.push(`${c.money.toLocaleString()}원`)
  if (c.bp) parts.push(`${c.bp} BP`)
  if (c.coin) parts.push(`코인 ${c.coin.toLocaleString()}개`)
  for (const [k, n] of Object.entries(c.shards ?? {})) if (n) parts.push(`${SHARD_KO[k as ShardColor]} ${n}개`)
  return parts.length ? parts.join(' · ') : '무료'
}
