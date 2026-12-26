// 지방별 마을·도시. 스테이지 목록 사이에 끼워 넣어 보여 주고, 마을에서 포켓몬센터·프렌들리숍을 이용함
// 한국어 지명 출처: WikiDex "Lista de localizaciones en todos los idiomas"
//   출처와 다르거나 출처에 없어 추정한 이름에는 `// 확인필요` 주석을 달아둠
// 위치: before = 이 마을 바로 다음에 오는 장소 (앞에서부터 처음 나오는 것). null = 맨 앞, [] = 맨 뒤
import { REGIONS, type Region } from './stages'

export interface Town {
  name: string
  /** 포켓몬센터가 있음 */
  center: boolean
  /** 프렌들리숍이 있음 */
  mart: boolean
  /** 주인공의 집이 있는 마을: 센터·상점 대신 집에서 회복 */
  home: boolean
  /** 스테이지 목록에서 이 마을이 들어갈 자리 (region.stages[at] 바로 앞) */
  at: number
}

type Def = [name: string, before: string[] | null, kind?: 'home' | 'nocenter']

const KANTO: Def[] = [
  ['태초마을', null, 'home'],
  ['상록시티', ['22번도로']],
  ['회색시티', ['3번도로']],
  ['블루시티', ['24번도로']],
  ['갈색시티', ['11번도로']],
  ['보라타운', ['8번도로']],
  ['무지개시티', ['포켓몬타워']],
  ['연분홍시티', ['사파리존']],
  ['노랑시티', ['19번도로']],
  ['홍련마을', ['포켓몬저택']],
  ['석영고원', ['블루시티동굴']],
]

// 파이어레드·리프그린: 관동 + 일곱섬 (1~3섬은 홍련마을 뒤 스토리, 4~7섬은 엔딩 후)
// 섬 이름은 나무위키 일곱섬 문서 표기. 장소(before) 이름은 SEVII_STORY·SEVII_POST와 같아야 함
const KANTO_FRLG: Def[] = [
  ...KANTO.slice(0, KANTO.findIndex(([n]) => n === '석영고원')),
  ['1섬', ['저녁 노을 길']],
  ['2섬', ['곶 언저리']],
  ['3섬', ['유대의 다리']],
  ['석영고원', ['블루시티동굴']],
  ['4섬', ['얼음폭포 동굴']],
  ['5섬', ['5섬 공터']],
  ['6섬', ['떨어진 섬']],
  ['7섬', ['계곡입구']],
]

// 금·은·크리스탈·HGSS: 성도 + 엔딩 후 관동
const JOHTO: Def[] = [
  ['연두마을', null, 'home'],
  ['무궁시티', ['30번도로']],
  ['도라지시티', ['모다피의 탑']],
  ['고동마을', ['야돈우물']],
  ['금빛시티', ['35번도로']],
  ['인주시티', ['불탄탑']],
  ['담청시티', ['소용돌이섬']],
  ['진청시티', ['42번도로']],
  ['황토마을', ['43번도로']],
  ['검은먹시티', ['45번도로']],
  ['석영고원', ['방울탑']],
  ['갈색시티', ['6번도로']],
  ['노랑시티', ['5번도로']],
  ['무지개시티', ['8번도로']],
  ['보라타운', ['9번도로']],
  ['블루시티', ['24번도로']],
  ['회색시티', ['2번도로']],
  ['상록시티', ['22번도로']],
  ['태초마을', ['1번도로'], 'home'],
  ['연분홍시티', ['16번도로']],
  ['홍련마을', ['21번도로']],
]

const HOENN: Def[] = [
  ['미로마을', null, 'home'],
  ['고도마을', ['103번도로']],
  ['등화도시', ['104번도로']],
  ['금탄도시', ['116번도로']],
  ['무로마을', ['바위 동굴']],
  ['잿빛도시', ['110번도로']],
  ['보라시티', ['117번도로']],
  ['잔디마을', ['111번도로']],
  ['단풍마을', ['114번도로']],
  ['용암마을', ['115번도로']],
  ['검방울시티', ['120번도로']],
  ['해안시티', ['송화산']],
  ['이끼시티', ['해저 동굴']], // 124번수로 너머. 해저 동굴에 필요한 다이빙을 여기서 받음
  ['루네시티', ['각성의 사당', '127번도로']],
  ['황금마을', ['132번도로']],
  ['그랜드시티', ['챔피언로드']],
]
// 장소 이름만 있는 지방은 수상 스테이지가 뒤로 밀리지 않아 125번수로를 기준으로
const HOENN_ORAS = HOENN.map((d): Def => (d[0] === '이끼시티' ? ['이끼시티', ['125번도로']] : d))

const SINNOH: Def[] = [
  ['떡잎마을', null, 'home'],
  ['잔모래마을', ['202번도로']],
  ['축복시티', ['203번도로']],
  ['무쇠시티', ['무쇠탄갱']],
  ['꽃향기마을', ['골짜기 발전소']],
  ['영원시티', ['211번도로']],
  ['연고시티', ['209번도로']],
  ['신수마을', ['신수유적']],
  ['장막시티', ['214번도로']],
  ['들판시티', ['212번도로']],
  ['봉신마을', ['218번도로']],
  ['운하시티', ['강철섬']],
  ['선단시티', ['선단신전', '219번도로']],
  ['물가시티', ['챔피언로드']], // 223번수로 앞. 챔피언로드에 필요한 폭포오르기를 여기서 받음
  ['파이트에리어', ['225번도로']],
]

const UNOVA_BW: Def[] = [
  ['마름꽃마을', null, 'home'],
  ['넝쿨마을', ['2번도로']],
  ['성신시티', ['꿈터']],
  ['칠보시티', ['바람개비숲']],
  ['구름시티', ['4번도로']],
  ['뇌문시티', ['16번도로']],
  ['물풍경시티', ['냉동컨테이너']],
  ['궐수시티', ['7번도로']],
  ['설화시티', ['설화시티']],
  ['쌍용시티', ['10번도로']],
  ['보배마을', ['13번도로']],
  ['물결마을', ['14번도로']],
  ['블랙시티', ['15번도로']], // 블랙 (화이트는 같은 자리에 화이트포레스트)
]
// 블랙2·화이트2: 부채시티에서 시작. 블랙·화이트의 앞쪽 마을은 엔딩 후에 감
const UNOVA_B2W2: Def[] = [
  ['부채시티', null, 'home'],
  ['산가지마을', ['20번도로']],
  ['모란만시티', ['모란만콤비나트']],
  ['구름시티', ['구름시티']],
  ['뇌문시티', ['16번도로']],
  ['물풍경시티', ['6번도로']],
  ['궐수시티', ['7번도로']],
  ['산로마을', ['리버스마운틴']],
  ['물결마을', ['14번도로']],
  ['보배마을', ['12번도로']],
  ['쌍용시티', ['9번도로']],
  ['기하시티', ['해변동혈']],
  ['블랙시티', ['15번도로']],
  ['칠보시티', ['3번도로']],
  ['성신시티', ['꿈터']],
  ['넝쿨마을', ['1번도로']],
  ['마름꽃마을', ['18번도로'], 'home'],
  ['설화시티', ['설화시티']],
]

const KALOS: Def[] = [
  ['조아마을', null, 'home'],
  ['수미마을', ['2번도로'], 'nocenter'],
  ['백단시티', ['22번도로']],
  ['미르시티', ['5번도로']],
  ['고목내마을', ['6번도로']],
  ['가라마을', ['8번도로']],
  ['삼채시티', ['10번도로']],
  ['옥유마을', ['11번도로']],
  ['사라시티', ['12번도로']],
  ['비익시티', ['13번도로']],
  ['후늬시티', ['15번도로']],
  ['버들비마을', ['16번도로']],
  ['향전시티', ['18번도로']],
  ['배롱마을', ['19번도로']],
  ['이설시티', ['20번도로']],
]

const ALOLA: Def[] = [
  ['릴리마을', null, 'nocenter'],
  ['하우올리시티', ['2번도로']],
  ['환대시티', ['4번도로']],
  ['오하나마을', ['5번도로']],
  ['코니코니시티', ['나시・아일랜드']],
  ['말리에시티', ['10번도로']],
  ['포마을', ['포니들판']],
]

const GALAR: Def[] = [
  ['펄롱마을', null, 'home'],
  ['브래시마을', ['2번도로']],
  ['엔진시티', ['3번도로']],
  ['터프마을', ['5번도로']],
  ['바우마을', ['엔진 리버사이드']],
  ['너클시티', ['6번도로']],
  ['래터럴마을', ['루미너스메이즈숲']],
  ['아라베스크마을', ['7번도로']],
  ['키르쿠스마을', ['9번도로']],
  ['스파이크마을', ['10번도로']],
  ['슛시티', []],
]

// 오픈월드라 위치는 근사치
const PALDEA: Def[] = [
  ['티스푼마을', null, 'home'],
  ['플라토마을', ['남부 에리어 2']],
  ['테이블시티', ['남부 에리어 2']],
  ['세르클마을', ['남부 에리어 4']],
  ['보울마을', ['남부 에리어 6']],
  ['누룩스시티', ['동부 에리어 3']],
  ['카라프시티', ['서부 에리어 2']],
  ['마리네이드마을', ['서부 에리어 3']],
  ['참푸르마을', ['누룽지 숲길']],
  ['피케마을', ['나페산']],
  ['프리지마을', ['푸르피케 산길']],
  ['베이크마을', ['북부 에리어 1']],
]

const DEFS: Record<string, Def[]> = {
  'kanto-rby': KANTO,
  'kanto-frlg': KANTO_FRLG,
  'kanto-lgpe': KANTO,
  'johto-gs': JOHTO,
  'johto-c': JOHTO,
  'johto-hgss': JOHTO,
  'hoenn-rs': HOENN,
  'hoenn-e': HOENN,
  'hoenn-oras': HOENN_ORAS,
  'sinnoh-dp': SINNOH,
  'sinnoh-pt': SINNOH,
  'sinnoh-bdsp': SINNOH,
  'unova-bw': UNOVA_BW,
  'unova-b2w2': UNOVA_B2W2,
  'kalos-xy': KALOS,
  'alola-sm': ALOLA,
  'alola-usum': ALOLA,
  'galar-swsh': GALAR,
  'paldea-sv': PALDEA,
}

/** 장소 이름 비교용: 띄어쓰기 무시, 수로 = 도로 (작품마다 표기가 다름) */
const norm = (s: string) => s.replace(/\s/g, '').replace(/번수로$/, '번도로')

/** 위치를 찾지 못해 빠진 마을 (데이터 검사용) */
export const MISSING_TOWNS: string[] = []

const cache = new Map<number, Town[]>()

/** 표기를 바로잡은 마을: 옛 이름 → 지금 이름 (마을에 있는 채로 저장한 데이터 변환용, 2026-12-25) */
export const TOWN_RENAMES: Record<string, string> = { 등화시티: '등화도시', 금탄시티: '금탄도시', 잿빛시티: '잿빛도시', 배틀에리어: '파이트에리어' }

/** 지방의 마을 목록 (스테이지 목록 순) */
export function townsOf(region: Region): Town[] {
  let list = cache.get(region.id)
  if (list) return list
  list = []
  const places = region.stages.map((s) => norm(s.place))
  // 수상 스테이지는 레벨에 맞춰 뒤로 옮겨져 있으므로 육지 스테이지를 먼저 찾음 (수상만 있는 바닷길은 그다음)
  const find = (place: string, from: number) => {
    const hasLand = region.stages.some((s, i) => s.kind === 'land' && places[i] === place)
    return region.stages.findIndex((s, i) => i >= from && (!hasLand || s.kind === 'land') && places[i] === place)
  }
  let from = 0
  for (const [name, before, kind] of DEFS[region.key] ?? []) {
    let at: number
    if (before === null) at = 0
    else if (!before.length) at = places.length
    else {
      at = -1
      for (const b of before) {
        at = find(norm(b), from)
        if (at >= 0) break
      }
      if (at < 0) {
        MISSING_TOWNS.push(`${region.key}:${name}`)
        continue
      }
    }
    // 수상 스테이지만 있는 곳(레벨 순으로 뒤로 밀려 있음)에 붙은 마을은 다음 마을의 검색 시작점을 옮기지 않음
    if (region.stages[at]?.kind !== 'water') from = at
    list.push({ name, at, home: kind === 'home', center: !kind, mart: !kind })
  }
  list.sort((a, b) => a.at - b.at)
  cache.set(region.id, list)
  return list
}

export function findTown(regionId: number, name: string): { region: Region; town: Town } | undefined {
  const region = REGIONS.find((r) => r.id === regionId)
  const town = region && townsOf(region).find((t) => t.name === name)
  return region && town ? { region, town } : undefined
}

/** 집에서 회복하는 마을 (주인공의 집이 있는 마을) */
export const HOME_TOWNS = new Set(Object.values(DEFS).flatMap((defs) => defs.filter((d) => d[2] === 'home').map((d) => d[0])))
