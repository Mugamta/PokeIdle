// 진행 조건: 비전 기술이 있어야 지나갈 수 있는 곳 · 기술머신을 얻을 수 있는 때
// (원작의 퀘스트는 아직 구현하지 않음. 기술머신은 "그 작품의 지방을 클리어함"으로 대신. 비전머신은 원작 위치에서 받음: keyItemGifts.ts)
//
// - FIELD_GATES: 파티 포켓몬 중 하나가 그 기술을 알아야 이동할 수 있는 장소 (장소 이름 = 스테이지의 place, 모든 조우 방법·층 포함)
//     side = 진행에 필수가 아닌 곳 (수상 스테이지처럼 다음 스테이지 해금을 막지 않음)
//   원작에서 그 기술 없이 못 지나가는 곳만 넣음 (플래시처럼 없어도 지나갈 수 있는 것은 뺌)
// - REGION_VGS: 지방 → 작품(PokeAPI 버전 그룹). 클리어한 지방의 작품에서 쓰는 기술머신(비전머신 제외)을 상점에서 팖
import MACHINES from './machines.json'

export type FieldMove = 'cut' | 'surf' | 'strength' | 'rock-smash' | 'waterfall' | 'whirlpool' | 'dive'

export const FIELD_MOVE_KO: Record<FieldMove, string> = {
  cut: '풀베기',
  surf: '파도타기',
  strength: '괴력',
  'rock-smash': '바위깨기',
  waterfall: '폭포오르기',
  whirlpool: '소용돌이',
  dive: '다이빙',
}

export interface FieldGate {
  place: string
  moves: FieldMove[]
  side?: boolean
}

// ---------- 관동 (적·녹·청·피카츄 / 파이어레드·리프그린) ----------
const KANTO: FieldGate[] = [
  { place: '9번도로', moves: ['cut'] }, // 블루시티 동쪽 나무
  { place: '쌍둥이섬', moves: ['surf'] },
  { place: '포켓몬저택', moves: ['surf'] }, // 홍련섬
  { place: '21번도로', moves: ['surf'] },
  { place: '무인발전소', moves: ['surf'] }, // 10번도로 물길
  { place: '23번도로', moves: ['surf'] },
  { place: '챔피언로드', moves: ['surf', 'strength'] },
  { place: '블루시티동굴', moves: ['surf'] },
]

// ---------- 성도 (금·은·크리스탈 / 하트골드·소울실버) + 엔딩 후 관동 ----------
const JOHTO = (hgss: boolean): FieldGate[] => [
  { place: '34번도로', moves: ['cut'] }, // 너도밤나무숲 출구 나무
  { place: '소용돌이섬', moves: ['surf', 'whirlpool'], side: true },
  { place: '절구산', moves: ['surf'], side: true }, // 안쪽 동굴 (1F 통로만 걸어서 지나감)
  { place: '얼음샛길', moves: ['strength'] }, // 바위 밀기
  { place: '27번도로', moves: ['surf'] }, // 연두마을 동쪽 바다
  { place: '9번도로', moves: ['cut'] },
  { place: '21번도로', moves: ['surf'] },
  ...(hgss ? [{ place: '쌍둥이섬', moves: ['surf'] }, { place: '블루시티동굴', moves: ['surf'] }] satisfies FieldGate[] : []),
  { place: '은빛산', moves: ['surf', 'waterfall'] },
]

// ---------- 호연 (루비·사파이어·에메랄드) ----------
const HOENN: FieldGate[] = [
  { place: '뉴보라', moves: ['surf'], side: true }, // 110번도로 물길
  { place: '119번도로', moves: ['surf'] }, // 118번도로 물 건너기
  { place: '해저 동굴', moves: ['dive'] },
  { place: '챔피언로드', moves: ['waterfall'] }, // 루네시티 → 128번수로 → 무지개시티
]

// ---------- 신오 (디아루가·펄기아·플라티나) ----------
const SINNOH: FieldGate[] = [
  { place: '험한 샛길', moves: ['rock-smash'] },
  { place: '221번도로', moves: ['surf'], side: true }, // 219·220번수로 너머
  { place: '챔피언로드', moves: ['surf', 'waterfall'] }, // 223번수로 폭포
]

// ---------- 하나 (블랙·화이트 / 블랙2·화이트2) ----------
/** 17번수로 너머·6번도로 물길 너머 */
const UNOVA_SURF: FieldGate[] = ['궐수의 동굴', '길잡이의 공간', '18번도로', 'P2래버러토리'].map((place) => ({ place, moves: ['surf'], side: true }))
const UNOVA_BW: FieldGate[] = [
  { place: '꿈터', moves: ['cut'] }, // 입구 나무
  ...UNOVA_SURF,
  { place: '시련의 석굴', moves: ['strength'], side: true }, // 챔피언로드 안쪽 바위
]
const UNOVA_B2W2: FieldGate[] = [
  ...UNOVA_SURF,
  { place: '해변동혈', moves: ['surf'] }, // 21번수로
]

export const FIELD_GATES: Record<string, FieldGate[]> = {
  'kanto-rby': KANTO,
  'kanto-frlg': KANTO,
  'johto-gs': JOHTO(false),
  'johto-c': JOHTO(false),
  'johto-hgss': JOHTO(true),
  'hoenn-rs': HOENN,
  'hoenn-e': HOENN,
  'sinnoh-dp': SINNOH,
  'sinnoh-pt': SINNOH,
  'unova-bw': UNOVA_BW,
  'unova-b2w2': UNOVA_B2W2,
}

export const REGION_VGS: Record<string, string[]> = {
  'kanto-rby': ['red-blue', 'yellow'],
  'johto-gs': ['gold-silver'],
  'johto-c': ['crystal'],
  'hoenn-rs': ['ruby-sapphire'],
  'hoenn-e': ['emerald'],
  'kanto-frlg': ['firered-leafgreen'],
  'sinnoh-dp': ['diamond-pearl'],
  'sinnoh-pt': ['platinum'],
  'johto-hgss': ['heartgold-soulsilver'],
  'unova-bw': ['black-white'],
  'unova-b2w2': ['black-2-white-2'],
  'kalos-xy': ['x-y'],
  'hoenn-oras': ['omega-ruby-alpha-sapphire'],
  'alola-sm': ['sun-moon'],
  'alola-usum': ['ultra-sun-ultra-moon'],
  'kanto-lgpe': ['lets-go-pikachu-lets-go-eevee'],
  'galar-swsh': ['sword-shield'],
  'sinnoh-bdsp': ['brilliant-diamond-shining-pearl'],
  'paldea-sv': ['scarlet-violet', 'the-teal-mask', 'the-indigo-disk'],
  hisui: [],
}

const machines = MACHINES as Record<string, string[]>
/** 그 지방의 작품에서 기술머신·기술레코드로 가르치는 기술 (비전머신 제외) */
export const machineMovesOf = (regionKey: string): string[] => (REGION_VGS[regionKey] ?? []).flatMap((vg) => machines[vg] ?? [])

/** 장소의 비전 기술 조건 (없으면 undefined) */
export const fieldGateOf = (regionKey: string, place: string): FieldGate | undefined =>
  FIELD_GATES[regionKey]?.find((g) => g.place === place)
