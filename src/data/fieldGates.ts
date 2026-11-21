// 진행 조건: 비전 기술이 있어야 지나갈 수 있는 곳 · 기술머신을 얻을 수 있는 때
// (원작의 퀘스트는 아직 구현하지 않음. 비전머신은 "받는 곳에 도착함", 기술머신은 "그 작품의 지방을 클리어함"으로 대신)
//
// - FIELD_GATES: 파티 포켓몬 중 하나가 그 기술을 알아야 이동할 수 있는 장소 (장소 이름 = 스테이지의 place, 모든 조우 방법·층 포함)
//     side = 진행에 필수가 아닌 곳 (수상 스테이지처럼 다음 스테이지 해금을 막지 않음)
//   원작에서 그 기술 없이 못 지나가는 곳만 넣음 (플래시처럼 없어도 지나갈 수 있는 것은 뺌)
// - HM_GATES: 그 지방에서 비전머신(필드 기술 머신)을 상점에서 살 수 있게 되는 때 = 원작에서 받는 곳(스토리 순서)에 도착
// - REGION_VGS: 지방 → 작품(PokeAPI 버전 그룹). 클리어한 지방의 작품에서 쓰는 기술머신을 상점에서 팖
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
const KANTO_HM: Partial<Record<FieldMove, string>> = { cut: '6번도로', surf: '사파리존', strength: '사파리존' }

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
const JOHTO_HM: Partial<Record<FieldMove, string>> = {
  cut: '너도밤나무숲',
  surf: '불탄탑', // 인주시티 (유빈을 이긴 뒤 가무연장)
  strength: '39번도로', // 담청시티 식당
  whirlpool: '분노의호수', // 로켓단 아지트
  waterfall: '얼음샛길',
}

// ---------- 호연 (루비·사파이어·에메랄드) ----------
const HOENN: FieldGate[] = [
  { place: '뉴보라', moves: ['surf'], side: true }, // 110번도로 물길
  { place: '119번도로', moves: ['surf'] }, // 118번도로 물 건너기
  { place: '해저동굴', moves: ['dive'] },
  { place: '챔피언로드', moves: ['waterfall'] }, // 루네시티 → 128번수로 → 무지개시티
]
const HOENN_HM: Partial<Record<FieldMove, string>> = {
  cut: '116번도로', // 금탄시티
  'rock-smash': '110번도로', // 보라시티
  strength: '117번도로', // 금잔터널 (보라시티 다음)
  surf: '울퉁불퉁 산길', // 등화시티 (용암마을 다음 아버지를 이긴 뒤)
  dive: '124번수로', // 이끼시티
  waterfall: '해저동굴', // 루네시티
}

// ---------- 신오 (디아루가·펄기아·플라티나) ----------
const SINNOH: FieldGate[] = [
  { place: '험한 샛길', moves: ['rock-smash'] },
  { place: '221번도로', moves: ['surf'], side: true }, // 219·220번수로 너머
  { place: '챔피언로드', moves: ['surf', 'waterfall'] }, // 223번수로 폭포
]
const SINNOH_HM: Partial<Record<FieldMove, string>> = {
  'rock-smash': '무쇠게이트',
  cut: '영원의숲', // 영원시티
  surf: '210번도로', // 신수마을
  strength: '로스트타워', // 확인필요 (작품마다 다름)
  waterfall: '222번도로', // 물가시티
}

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
}

export const HM_GATES: Record<string, Partial<Record<FieldMove, string>>> = {
  'kanto-rby': KANTO_HM,
  'kanto-frlg': KANTO_HM,
  'johto-gs': JOHTO_HM,
  'johto-c': JOHTO_HM,
  'johto-hgss': JOHTO_HM,
  'hoenn-rs': HOENN_HM,
  'hoenn-e': HOENN_HM,
  'sinnoh-dp': SINNOH_HM,
  'sinnoh-pt': SINNOH_HM,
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
/** 그 지방의 작품에서 기술머신·비전머신·기술레코드로 가르치는 기술 */
export const machineMovesOf = (regionKey: string): string[] => (REGION_VGS[regionKey] ?? []).flatMap((vg) => machines[vg] ?? [])

/** 장소의 비전 기술 조건 (없으면 undefined) */
export const fieldGateOf = (regionKey: string, place: string): FieldGate | undefined =>
  FIELD_GATES[regionKey]?.find((g) => g.place === place)
