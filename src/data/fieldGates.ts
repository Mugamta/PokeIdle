// 진행 조건: 비전 기술이 있어야 지나갈 수 있는 곳 · 기술머신을 얻을 수 있는 때
// (비전머신은 원작 위치에서 받음: keyItemGifts.ts)
//
// - FIELD_GATES: 파티 포켓몬 중 하나가 그 기술을 알아야 이동할 수 있는 장소 (장소 이름 = 스테이지의 place, 모든 조우 방법·층 포함)
//     side = 진행에 필수가 아닌 곳 (수상 스테이지처럼 다음 스테이지 해금을 막지 않음)
//   원작에서 그 기술 없이 못 지나가는 곳만 넣음 (플래시처럼 없어도 지나갈 수 있는 것은 뺌)
// - REGION_VGS: 지방 → 작품(PokeAPI 버전 그룹). 리그를 제패한 지방의 작품에서 쓰는 기술머신(비전머신 제외)을 상점에서 모두 팖
// - TM_PLACES: 아직 제패하지 않은 지방의 기술머신은 원작에서 얻는 곳에 갈 수 있게 되면 팖 (scripts/build-tm-places.mjs)
import MACHINES from './machines.json'
import TM_PLACES from './tmPlaces.json'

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

// ---------- 관동 (적·녹·청·피카츄 / 파이어레드·리프그린 / 레츠고) ----------
// 레츠고는 비전 기술 대신 비술을 씀 (rides.ts)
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
/** 일곱섬: 섬 마을에서 바다를 건너야 하는 곳 */
const KANTO_FRLG: FieldGate[] = [
  ...KANTO,
  ...['저녁 노을 길', '보물만', '횃불산', '얼음폭포 동굴', '추억의 탑', '물의 미로', '럭셔리 리조트', '돌아올 수 없는 동굴', '떨어진 섬', '녹색 산책길', '옥포그리 유적'].map(
    (place): FieldGate => ({ place, moves: ['surf'], side: true }),
  ),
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
  ...(hgss
    ? ([
        { place: '쌍둥이섬', moves: ['surf'] },
        { place: '블루시티동굴', moves: ['surf'] },
        // 진청시티 너머 (진청시티는 바다로만 갈 수 있음)
        { place: '47번도로', moves: ['surf'], side: true },
        { place: '48번도로', moves: ['surf'], side: true },
        { place: '사파리존 (성도)', moves: ['surf'], side: true },
      ] satisfies FieldGate[])
    : []),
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

// ---------- 칼로스 (X·Y) ----------
const KALOS_XY: FieldGate[] = [
  { place: '12번도로', moves: ['surf'] }, // 사라시티 동쪽 물길
  { place: '아쥐르만', moves: ['surf'], side: true },
  { place: '챔피언로드', moves: ['surf', 'strength'] },
]

// ---------- 호연 (오메가루비·알파사파이어) ----------
const HOENN_ORAS: FieldGate[] = [
  ...HOENN,
  { place: '씨보라', moves: ['surf'], side: true }, // 108번수로 가운데
  { place: '가뭄의 암굴', moves: ['surf'], side: true }, // 120번도로 호수 가운데
]

// ---------- 알로라 (썬·문 / 울트라썬·울트라문 같음) ----------
// 비전 기술 대신 포켓라이드를 씀 (rides.ts: 바위깨기 = 켄타로스 러시, 파도타기 = 라프라스 스윔). 원작에서 길을 막는 것 중 곁길만 넣음
const ALOLA: FieldGate[] = [
  { place: '1번도로 (텐캐럿힐 쪽)', moves: ['rock-smash'], side: true }, // 길을 막은 큰 바위
  { place: '텐캐럿힐', moves: ['rock-smash'], side: true },
  { place: '칼라에만', moves: ['surf'], side: true }, // 멜레멜레해 너머
]

// ---------- 가라르 (소드·실드) ----------
// 비전 기술 대신 로토무자전거의 아쿠아모드로 물 위를 달림 (rides.ts). 받는 9번도로는 원작에서도 앞부분은 걸어서 감
const GALAR: FieldGate[] = [
  { place: '2번도로 (호수 건너편)', moves: ['surf'], side: true },
  { place: '터검니호의 눈동자', moves: ['surf'], side: true }, // 터검니호 가운데의 섬
  { place: '워크아웃 바다', moves: ['surf'], side: true },
  { place: '열도 바다', moves: ['surf'], side: true },
  { place: '외딴섬 해역', moves: ['surf'], side: true },
  { place: '허니컴 바다', moves: ['surf'], side: true },
  { place: '허니컴섬', moves: ['surf'], side: true },
  { place: '얼어붙은 바다', moves: ['surf'], side: true },
]

export const FIELD_GATES: Record<string, FieldGate[]> = {
  'kanto-rby': KANTO,
  'kanto-frlg': KANTO_FRLG,
  'johto-gs': JOHTO(false),
  'johto-c': JOHTO(false),
  'johto-hgss': JOHTO(true),
  'hoenn-rs': HOENN,
  'hoenn-e': HOENN,
  'sinnoh-dp': SINNOH,
  'sinnoh-pt': SINNOH,
  'unova-bw': UNOVA_BW,
  'unova-b2w2': UNOVA_B2W2,
  'kalos-xy': KALOS_XY,
  'hoenn-oras': HOENN_ORAS,
  'alola-sm': ALOLA,
  'alola-usum': ALOLA,
  'kanto-lgpe': KANTO,
  'galar-swsh': GALAR,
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

/** 그 지방의 작품에서 기술머신을 얻는 곳: 기술 → 장소들 (스테이지의 place 또는 마을 이름). 체육관·배틀시설에서만 얻는 것은 없음 */
export const machinePlacesOf = (regionKey: string): Record<string, string[]> => (TM_PLACES as Record<string, Record<string, string[]>>)[regionKey] ?? {}

/** 장소의 비전 기술 조건 (없으면 undefined) */
export const fieldGateOf = (regionKey: string, place: string): FieldGate | undefined =>
  FIELD_GATES[regionKey]?.find((g) => g.place === place)
