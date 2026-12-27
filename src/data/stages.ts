// 스테이지 데이터.
// 지방 = 스테이지 번호 (예: 1스테이지 = 관동지방 적·녹·청·피카츄). 같은 지방도 작품별로 나눔.
// 육로로 이어진 지방은 하나로 묶음 (금·은 등의 성도지방에 엔딩 후 관동 포함)
// 세부 스테이지 = 지방 내 야생 포켓몬 출현 장소를 스토리 진행 순으로 나열 (예: 1-1 = 1번도로)
// 한국어 지명 출처: WikiDex "Lista de localizaciones en todos los idiomas"
//   출처에 한국어 표기가 없어 추정한 지명에는 `// 확인필요` 주석을 달아둠
import type { Gimmick } from '../core/gimmicks'
import type { Weather } from '../core/battle'
import type { Phase } from '../core/dayNight'
import { ENCOUNTERS, type EncounterSet } from './encounters'
import { KANTO_JOHTO_MAP, KANTO_MAP } from './maps/kantoJohto'
import { LEGACY_REGIONS, LEGACY_RENAMES, LEGACY_V1, LEGACY_V2, LEGACY_V3, LEGACY_V4, LEGACY_V5, LEGACY_V6, LEGACY_V7, LEGACY_V8 } from './legacyStages'
import type { RegionMap } from './maps/types'

/** 이전 저장 데이터의 스테이지 이름 → 지금 이름 ("Kindle Road (수상)" → "저녁 노을 길 (수상)") */
export const renameLegacy = (name: string | undefined) =>
  name?.replace(/^(.+?)( \(.*\))?$/, (all, head: string, tail = '') => (LEGACY_RENAMES[head] ? LEGACY_RENAMES[head] + tail : all))

export interface Stage {
  /** "지방번호-순번" (예: "1-1") */
  id: string
  /** 표시 이름 (예: "4번도로 (수상)") */
  name: string
  /** 지도상의 장소 이름 */
  place: string
  /** 육지(풀숲·동굴) / 수상(파도타기·낚시) */
  kind: 'land' | 'water'
  /** 출현표. 데이터가 아직 없는 지방은 undefined */
  encounters?: EncounterSet
  /** 버전별로 나누기 전 이름 (나누지 않은 스테이지는 name 과 같음). 이전 저장 데이터 변환·기술가르침 조건용 */
  base: string
  /** 출현 포켓몬 구성이 같은 버전별 스테이지끼리 같은 값 → 그중 하나만 클리어하면 됨 */
  alt?: string
  /** 스토리 순서로는 챔피언로드까지에 있는 수상 스테이지 (목록에서는 레벨 때문에 뒤에 있어도 엔딩 후 스테이지에 막히지 않음) */
  early?: true
  /** 박치기 나무·바위깨기 바위 스테이지: 그 기술을 쓸 수 있는 포켓몬을 잡아야(도감) 이동 가능, 진행에 필수 아님 */
  method?: FieldEncounterMethod
}

export type FieldEncounterMethod = 'headbutt' | 'rock-smash'
export const FIELD_ENCOUNTER_KO: Record<FieldEncounterMethod, string> = { headbutt: '박치기', 'rock-smash': '바위깨기' }
/** 스테이지 이름의 괄호 속 조우 방법 표기 ("29번도로 (박치기, 금·은)") → 방법. build-encounters.mjs 의 LAND_METHODS 와 같은 표기 */
const methodOfName = (name: string): FieldEncounterMethod | undefined => {
  const tags = name.match(/\(([^()]*)\)\+*$/)?.[1]?.split(', ') ?? []
  return tags.includes('박치기') ? 'headbutt' : tags.includes('바위깨기') ? 'rock-smash' : undefined
}

export interface Region {
  id: number
  key: string
  /** 지방 이름 (예: '관동지방') */
  name: string
  /** 작품 이름 (예: '적·녹·청·피카츄') */
  version: string
  /** 표시용 전체 이름 (예: '관동지방 (적·녹·청·피카츄)') */
  title: string
  /** 이 지방이 무대인 세대 (지방 해금 시 해당 세대 한정 기술 습득 가능) */
  gens: number[]
  stages: Stage[]
  /** 타일맵. 아직 없는 지방은 undefined */
  map?: RegionMap
  /** 히든 지방: 지정한 포켓몬을 포획해야 이동 가능 */
  hidden?: { requiresCaught: string }
  /** 처음 들어가면 해금되는 특수 기능 (메가진화·Z기술·다이맥스·테라스탈) */
  unlocks?: Gimmick
}

const routes = (...nums: number[]) => nums.map((n) => `${n}번도로`)


// 출현 데이터가 없는 지방의 장소 목록 (데이터가 있는 지방은 encounters/<key>.json 의 order)
const KANTO = [
  ...routes(1, 22, 2),
  '상록숲',
  ...routes(3),
  '달맞이산',
  ...routes(4, 24, 25, 5, 6, 11),
  '디그다의 굴',
  ...routes(9, 10),
  '돌산터널',
  ...routes(8, 7),
  '포켓몬타워',
  ...routes(12, 13, 14, 15),
  '사파리존',
  ...routes(16, 17, 18, 19, 20),
  '쌍둥이섬',
  '포켓몬저택',
  ...routes(21),
  '무인발전소',
  ...routes(23),
  '챔피언로드',
  '블루시티동굴',
]
const SINNOH = [
  ...routes(201, 202, 203),
  '무쇠탄갱',
  ...routes(204, 205),
  '골짜기발전소',
  '영원의 숲',
  ...routes(211, 206),
  '험한 샛길',
  ...routes(207),
  '천관산',
  ...routes(208, 209),
  '신수유적',
  ...routes(210, 215, 214, 213, 212),
  '대습초원',
  ...routes(218),
  '강철섬',
  '입지호수',
  '진실호수',
  ...routes(216, 217),
  '예지호수',
  '창기둥',
  ...routes(219, 220, 221, 222, 223),
  '챔피언로드',
  ...routes(224, 225, 226, 227, 228, 229, 230),
  '귀혼동굴',
  '하드마운틴',
]
const ALOLA = [
  ...routes(1, 2),
  '우거진 동굴',
  ...routes(3),
  '멜레멜레 화원',
  '바다연결동굴',
  '텐캐럿힐',
  ...routes(4, 5),
  '잔잔한물가언덕',
  ...routes(6),
  '셰이드정글',
  ...routes(7),
  '벨라화산공원',
  ...routes(8),
  '나시・아일랜드',
  ...routes(10),
  '호쿠라니큰산',
  ...routes(11, 12, 13),
  '하이나사막',
  ...routes(14, 15, 16),
  '울라울라 화원',
  ...routes(17),
  '포니들판',
  '포니옛길',
  '포니수림',
  '포니대협곡',
  '라나키라마운틴',
  '포니광야',
  '포니험로',
  '엔드케이브',
]
const GALAR = [
  ...routes(1, 2),
  '화창한 초원',
  '터검니호 동쪽',
  '터검니호 서쪽',
  '감시탑 유적지',
  '햇살비추는숲',
  ...routes(3),
  '가라르광산',
  ...routes(4, 5),
  '엔진 리버사이드',
  '제2광산',
  '모래먼지구덩이',
  '너클 구릉',
  ...routes(6),
  '루미너스메이즈숲',
  ...routes(7, 8, 9),
  '루트나인터널',
  ...routes(10),
]
const PALDEA = [
  '티스푼 오솔길',
  '남부 에리어 1', // 확인필요 (에리어 표기 전체)
  '남부 에리어 2',
  '남부 에리어 4',
  '남부 에리어 3',
  '남부 에리어 5',
  '남부 에리어 6',
  '동부 에리어 1',
  '동부 에리어 2',
  '동부 에리어 3',
  '서부 에리어 1',
  '로스트 사막',
  '서부 에리어 2',
  '서부 에리어 3',
  '누룽지 숲길',
  '표식의 나무숲',
  '나페산',
  '푸르피케 산길',
  '북부 에리어 1',
  '북부 에리어 2',
  '북부 에리어 3',
  '오야 호수',
  '에리어 제로',
]

// 같은 지방도 작품(버전)별로 나눔. 스토리가 같은 버전 쌍(+피카츄판)은 하나로 묶고, 출현표가 다른 장소는 버전별 스테이지로 나눔
// 순서 = 발매 순 (히든 지방은 맨 뒤)
const RAW: {
  key: string
  gens: number[]
  name: string
  /** 작품 이름 */
  version: string
  /** 출현 데이터가 없는 지방의 장소 목록 */
  stages?: string[]
  map?: RegionMap
  hidden?: Region['hidden']
  unlocks?: Gimmick
}[] = [
  { key: 'kanto-rby', gens: [1], name: '관동지방', version: '적·녹·청·피카츄', map: KANTO_MAP },
  { key: 'johto-gs', gens: [2], name: '성도지방', version: '금·은', map: KANTO_JOHTO_MAP },
  { key: 'johto-c', gens: [2], name: '성도지방', version: '크리스탈', map: KANTO_JOHTO_MAP },
  { key: 'hoenn-rs', gens: [3], name: '호연지방', version: '루비·사파이어' },
  { key: 'hoenn-e', gens: [3], name: '호연지방', version: '에메랄드' },
  { key: 'kanto-frlg', gens: [3], name: '관동지방', version: '파이어레드·리프그린', map: KANTO_MAP },
  { key: 'sinnoh-dp', gens: [4], name: '신오지방', version: '디아루가·펄기아' },
  { key: 'sinnoh-pt', gens: [4], name: '신오지방', version: '플라티나' },
  { key: 'johto-hgss', gens: [4], name: '성도지방', version: '하트골드·소울실버', map: KANTO_JOHTO_MAP },
  { key: 'unova-bw', gens: [5], name: '하나지방', version: '블랙·화이트' },
  { key: 'unova-b2w2', gens: [5], name: '하나지방', version: '블랙2·화이트2' },
  { key: 'kalos-xy', gens: [6], name: '칼로스지방', version: 'X·Y', unlocks: 'mega' },
  { key: 'hoenn-oras', gens: [6], name: '호연지방', version: '오메가루비·알파사파이어', unlocks: 'mega' },
  { key: 'alola-sm', gens: [7], name: '알로라지방', version: '썬·문', unlocks: 'z' },
  { key: 'alola-usum', gens: [7], name: '알로라지방', version: '울트라썬·울트라문', unlocks: 'z', stages: ALOLA },
  { key: 'kanto-lgpe', gens: [7], name: '관동지방', version: '레츠고! 피카츄·레츠고! 이브이', unlocks: 'mega', stages: KANTO, map: KANTO_MAP },
  { key: 'galar-swsh', gens: [8], name: '가라르지방', version: '소드·실드', unlocks: 'dynamax', stages: GALAR },
  { key: 'sinnoh-bdsp', gens: [8], name: '신오지방', version: '브릴리언트 다이아몬드·샤이닝 펄', stages: SINNOH },
  // 팔데아는 번호 도로 대신 "에리어" 구역 체계. 오픈월드라 진행 순서는 권장 레벨 기준 근사치
  { key: 'paldea-sv', gens: [9], name: '팔데아지방', version: '스칼렛·바이올렛', unlocks: 'tera', stages: PALDEA },
  // 히든 지방: 아르세우스 포획 후 이동 가능. 레전드 아르세우스(8세대) 무대
  {
    key: 'hisui',
    gens: [8],
    name: '히스이지방',
    version: '레전드 아르세우스',
    hidden: { requiresCaught: 'arceus' },
    stages: ['흑요 들판', '홍련 습지', '군청 해안', '천관산 기슭', '순백 동토'],
  },
]

/** 포켓몬리그 직전의 장소: 여기까지 지나야 리그에 도전할 수 있음 (알로라지방은 챔피언로드가 없음) */
export const roadOf = (regionKey: string): string => (regionKey.startsWith('alola') ? '라나키라마운틴' : '챔피언로드')

// 출현 데이터가 있는 지방: 데이터의 순서대로 육지/수상 스테이지 (수상만 있는 바닷길 등은 장소 이름 그대로)
// 없는 지방: 장소 이름만 나열
function buildStages(regionId: number, regionKey: string, names: string[] = []): Stage[] {
  const data = ENCOUNTERS[regionKey]
  const road = data ? data.order.reduce((at, key, i) => (data.stages[key]!.place === roadOf(regionKey) ? i : at), -1) : -1
  const list: Omit<Stage, 'id'>[] = data
    ? data.order.map((key, i) => {
        const set = data.stages[key]!
        const method = set.kind === 'land' ? methodOfName(key) : undefined
        return { name: key, base: set.base ?? key, place: set.place, kind: set.kind, encounters: set, alt: set.alt, ...(method && { method }), ...(set.kind === 'water' && i <= road && { early: true as const }) }
      })
    : names.map((name) => ({ name, base: name, place: name, kind: 'land' as const }))
  return reorderWater(list).map((s, i) => ({ ...s, id: `${regionId}-${i + 1}` }))
}

/** 출현 레벨: max = 최고 레벨 (보스 레벨 기준), avg = 출현율 가중 평균 최고 레벨 */
function levels(set: EncounterSet | undefined): { max: number; avg: number } {
  if (!set) return { max: 0, avg: 0 }
  const lists = 'all' in set ? [set.all] : [set.day, set.night]
  const list = lists.flat().filter((e) => !e.special)
  const total = list.reduce((a, e) => a + e.rate, 0)
  return {
    max: Math.max(0, ...list.map((e) => e.max)),
    avg: total ? list.reduce((a, e) => a + e.rate * e.max, 0) / total : 0,
  }
}

/**
 * 수상 스테이지(낚싯대 출현 포함이라 레벨이 높음)를 뒤로 미룸:
 * 원래 위치 이후에서 최고 레벨·평균 레벨이 모두 수상 스테이지 이상인 첫 육지 스테이지 바로 뒤로 옮김
 * (평균도 보는 이유: 돌산터널처럼 드물게 고레벨이 나오는 곳에 붙지 않도록).
 * 그런 육지 스테이지가 없으면 원래 위치 그대로
 */
function reorderWater<T extends Omit<Stage, 'id'>>(list: T[]): T[] {
  const lv = list.map((s) => levels(s.encounters))
  const after = new Map<number, T[]>()
  const out: T[] = []
  list.forEach((s, i) => {
    if (s.kind === 'water') {
      const j = list.findIndex(
        (x, k) => k > i && x.kind === 'land' && lv[k]!.max >= lv[i]!.max && lv[k]!.avg >= lv[i]!.avg,
      )
      if (j >= 0) {
        if (!after.has(j)) after.set(j, [])
        after.get(j)!.push(s)
        return
      }
    }
    out.push(s, ...(after.get(i) ?? []))
  })
  return out
}

export const REGIONS: Region[] = RAW.map((r, i) => ({
  id: i + 1,
  key: r.key,
  name: r.name,
  version: r.version,
  title: `${r.name} (${r.version})`,
  gens: r.gens,
  map: r.map,
  hidden: r.hidden,
  unlocks: r.unlocks,
  stages: buildStages(i + 1, r.key, r.stages),
}))

const regionByKey = (key: string) => REGIONS.find((r) => r.key === key)

/** 버전별로 나누기 전 이름이 name 인 스테이지들 (나뉜 스테이지 전부) */
const stagesOfBase = (key: string, name: string | undefined) =>
  name == null ? [] : (regionByKey(key)?.stages.filter((s) => s.base === name).map((s) => s.id) ?? [])

/**
 * 이전 저장 데이터의 스테이지 id → 현재 id 들 (버전별로 나뉜 스테이지면 전부, [0] = 대표).
 * - stageOrder 1·2 (지방을 작품별로 나누기 전): 관동·성도는 이름이 같은 스테이지로
 *   (관동 → 적·녹·청·피카츄, 성도 → 금·은), 나머지 지방은 해당 지방의 첫 스테이지로
 * - stageOrder 3·4 (버전별 / 구역·조우 방법별 분리 전): 그 스테이지에서 나뉜 스테이지들로 (base 가 같음)
 * - stageOrder 3~5 의 하나지방·3~6 의 칼로스지방·3~7 의 호연지방(오메가루비·알파사파이어)·3~8 의 알로라지방(썬·문) (출현 데이터가 없어 장소 이름만 있던 때): 그 장소의 스테이지들로
 */
export function migrateLegacyStageId(oldId: string, stageOrder: number): string[] {
  const [r, n] = oldId.split('-').map(Number) as [number, number]
  if (stageOrder >= 3) {
    const key = REGIONS[r - 1]?.key
    const byOrder: Record<number, typeof LEGACY_V3> = { 3: LEGACY_V3, 4: LEGACY_V4 }
    const names = key ? (byOrder[stageOrder]?.[key] ?? (stageOrder <= 5 ? LEGACY_V5[key] : undefined) ?? (stageOrder <= 6 ? LEGACY_V6[key] : undefined) ?? (stageOrder <= 7 ? LEGACY_V7[key] : undefined) ?? LEGACY_V8[key]) : undefined
    if (!key || !names) return [oldId]
    const hit = stagesOfBase(key, renameLegacy(names[n - 1]))
    return hit.length ? hit : [REGIONS[r - 1]!.stages[0]?.id ?? oldId]
  }
  const keys = LEGACY_REGIONS[r - 1]
  if (!keys) return [oldId]
  const name = r === 1 ? (stageOrder === 1 ? LEGACY_V1 : LEGACY_V2)[n - 1] : undefined
  for (const key of keys) {
    const hit = stagesOfBase(key, name)
    if (hit.length) return hit
  }
  return [regionByKey(keys[0]!)?.stages[0]?.id ?? oldId]
}

/** 이전 저장 데이터의 해금 지방 번호 → 현재 번호 */
export function migrateLegacyRegionIds(ids: number[]): number[] {
  const keys = ids.flatMap((id) => LEGACY_REGIONS[id - 1] ?? [])
  return [...new Set(keys.map((k) => regionByKey(k)?.id).filter((id): id is number => id != null))]
}

export function findStage(id: string): { region: Region; stage: Stage } | null {
  for (const region of REGIONS) {
    const stage = region.stages.find((s) => s.id === id)
    if (stage) return { region, stage }
  }
  return null
}

/** 특수 기능을 해금하는 지방 */
export const regionOfGimmick = (g: Gimmick): Region | undefined => REGIONS.find((r) => r.unlocks === g)

/** 세대 → 그 세대가 무대인 지방들 (작품별) */
export function regionsOfGen(gen: number): Region[] {
  return REGIONS.filter((r) => r.gens.includes(gen))
}

/** 전투 배경 지형 (장소 이름으로 판단, 해당 없으면 풀밭) */
export type Terrain = 'grass' | 'forest' | 'cave' | 'ice' | 'volcano' | 'building' | 'sand' | 'water'

const TERRAIN_RULES: [Terrain, RegExp][] = [
  ['ice', /얼음|빙|동토|Icefall|쌍둥이섬|냉동컨테이너|프로스트|라나키라마운틴/],
  ['volcano', /불꽃샛길|하드마운틴|Mt\. Ember|리버스마운틴|벨라화산공원|화끈산/],
  ['building', /탑|타워|저택|발전소|제철소|게이트|양옥집|하늘기둥|신전|기둥|Pillar|버려진배|고대의 성|하우스|콤비나트|하수도|도개교|뉴보라|래버러토리|원더브리지|호텔|철거지/],
  [
    'cave',
    /동굴|터널|굴|지하도|탄갱|우물|(?<!풍요의 )사당|챔피언로드|태엽산|해변동혈|고대샛길|야콘로드|땅밑유적|의 방|길잡이의 공간|자이언트홀|달맞이산|은빛산|절구산|천관산(?! 기슭)|유성의 폭포|소용돌이섬|알프의 유적(?! \(바깥\))|Cave|미혹(?!의 숲)|귀혼|신수유적|강철섬|묘원|텐캐럿힐(?! 쪽)|엔드케이브/,
  ],
  ['sand', /사막|해안|비치|Beach|Canyon|대협곡|Valley|리조트데저트/],
  ['forest', /숲|Forest|Bush|풍요의 사당|자연보호구역|정글(?! 쪽)|포니수림/],
]

/** 스테이지의 전투 배경 지형 */
export function stageTerrain(stage: Pick<Stage, 'kind' | 'name' | 'place'>): Terrain {
  if (stage.kind === 'water') return 'water'
  return TERRAIN_RULES.find(([, re]) => re.test(stage.name) || re.test(stage.place))?.[0] ?? 'grass'
}

/** 원작에서 날씨가 있는 장소 (지방 key → 장소 이름 또는 스테이지 이름 → 날씨). 장소마다 고정, 같은 장소의 수상 스테이지도 같은 날씨. 낮·밤이 다른 곳은 { day, night } */
type PlaceWeather = Weather | { day?: Weather; night?: Weather }
const HOENN_WEATHER: Record<string, Weather> = { '111번도로': 'sand', '119번도로': 'rain', '120번도로': 'rain', 송화산: 'fog' }
const SINNOH_WEATHER: Record<string, Weather> = {
  '210번도로': 'fog',
  '212번도로': 'rain',
  '215번도로': 'rain',
  '216번도로': 'hail',
  '217번도로': 'hail',
  예지호수근처: 'hail',
  예지호수: 'hail',
  '228번도로': 'sand',
}
const FIELD_WEATHER: Record<string, Record<string, PlaceWeather>> = {
  'hoenn-rs': HOENN_WEATHER,
  'hoenn-e': HOENN_WEATHER,
  'sinnoh-dp': SINNOH_WEATHER,
  'sinnoh-pt': SINNOH_WEATHER,
  'unova-bw': { '4번도로': 'sand', 리조트데저트: 'sand' },
  'unova-b2w2': { 리조트데저트: 'sand' },
  'kalos-xy': { '17번도로': 'hail' }, // 늘 눈보라가 치는 길
  'hoenn-oras': { '111번도로 (사막)': 'sand', '119번도로': 'rain', '120번도로': 'rain' }, // 6세대에는 안개가 배틀 날씨로 나오지 않음
  // 하이나사막은 낮에 햇살이 강하고 저녁부터 모래바람, 라나키라마운틴은 저녁부터 싸라기눈, 17번도로는 늘 비, 나시·아일랜드는 낮에 비 (정해진 시간·날에만 가끔 비가 오는 곳은 뺌)
  'alola-sm': { 하이나사막: { day: 'sun', night: 'sand' }, 라나키라마운틴: { night: 'hail' }, '17번도로': 'rain', '나시·아일랜드': { day: 'rain' } },
}

/** 낮·밤의 날씨가 다른 스테이지면 그 둘 (스테이지 목록 표시용) */
export function stageWeathers(stageId: string): Weather[] {
  const both = (['day', 'night'] as const).map((p) => stageWeather(stageId, p)).filter((w) => w != null)
  return [...new Set(both)]
}

/** 스테이지의 필드 날씨 (없으면 null) */
export function stageWeather(stageId: string, phase: Phase = 'day'): Weather | null {
  const found = findStage(stageId)
  const table = found && FIELD_WEATHER[found.region.key]
  const w = (table && (table[found.stage.name] ?? table[found.stage.place])) ?? null
  return w && typeof w === 'object' ? (w[phase] ?? null) : w
}
