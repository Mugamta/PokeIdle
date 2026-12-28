// 포켓몬 리그: 지방(작품)별 사천왕 4명 + 챔피언. 데이터는 scripts/build-league.mjs 로 생성
import { josa, type Stages } from '../core/battle'
import LEAGUE_JSON from './league.json'
import { REGIONS, roadOf, type Region, type Stage } from './stages'

export interface LeagueMon {
  species: string
  level: number
  /** 개체값 (전 능력치 같은 값) */
  iv: number
  moves?: string[]
  item?: string
  /** 특성 칸 (1·2). 없으면 무작위 */
  abilitySlot?: number
  /** 성격 (배틀타워). 없으면 무보정 */
  nature?: string
  /** 싸움을 시작할 때 오라로 오르는 능력 (알로라지방의 주인 포켓몬) */
  boost?: Stages
  /** 처음부터 이 모습으로 나옴 (forms.json 의 id. 네크로즈마) */
  form?: string
  /** 나오자마자 다이맥스함 ('gmax' = 거다이맥스) */
  dynamax?: true | 'gmax'
}

export interface LeagueTrainer {
  id: string
  /** 이름 (예: '칸나') */
  name: string
  /** 칭호 (예: '사천왕', '챔피언') */
  title: string
  champion: boolean
  /** 이 상대와 싸우기 전에 파티를 모두 회복시켜 줌 (하나지방 N의 성) */
  heal?: true
  /** 스타팅별 엔트리를 상성이 아니라 플레이어의 스타팅으로 고름 (울트라썬·울트라문의 하우: 플레이어에게 약한 스타팅을 가짐, 레츠고의 진우). 순서는 라이벌과 같음 (story.ts RIVAL_VARIANT, 엔트리가 둘이면 [내 파트너가 피카츄, 이브이]) */
  byStarter?: true
  /** 엔트리. 플레이어 스타팅에 따라 바뀌는 챔피언(라이벌)은 여러 개 */
  variants: LeagueMon[][]
}

const LEAGUES = LEAGUE_JSON as Record<string, LeagueTrainer[]>

/** 지방의 리그 중 하나 (한 지방에 묶인 버전마다 리그가 다르면 여러 개) */
export interface LeagueOption {
  /** 리그 id = league.json 의 key (기본 리그는 지방 key, 버전별 리그는 "지방 key:버전") */
  id: string
  /** 버전 표기 (리그가 하나뿐인 지방은 '') */
  label: string
  /** 이 리그의 PokeAPI 버전 (리그 장소 스테이지 고를 때) */
  versions?: string[]
}

/** 버전마다 리그가 다른 지방 */
const LEAGUE_VERSIONS: Record<string, LeagueOption[]> = {
  'kanto-rby': [
    { id: 'kanto-rby', label: '적·청', versions: ['red', 'blue'] },
    { id: 'kanto-rby:yellow', label: '피카츄', versions: ['yellow'] },
  ],
  // 여덟 번째 체육관 관장(사간·아이리스)과 N의 전설의 포켓몬이 다름
  'unova-bw': [
    { id: 'unova-bw', label: '블랙', versions: ['black'] },
    { id: 'unova-bw:white', label: '화이트', versions: ['white'] },
  ],
  // 첫 시련의 주인 포켓몬이 다름 (리그의 상대는 같음)
  'alola-sm': [
    { id: 'alola-sm', label: '썬', versions: ['sun'] },
    { id: 'alola-sm:moon', label: '문', versions: ['moon'] },
  ],
  'alola-usum': [
    { id: 'alola-usum', label: '울트라썬', versions: ['ultra-sun'] },
    { id: 'alola-usum:moon', label: '울트라문', versions: ['ultra-moon'] },
  ],
  // 래터럴마을·키르쿠스마을의 관장과 파이널 토너먼트 2회전의 상대가 다름
  'galar-swsh': [
    { id: 'galar-swsh', label: '소드', versions: ['sword'] },
    { id: 'galar-swsh:shield', label: '실드', versions: ['shield'] },
  ],
}

/** 지방의 리그 목록 (리그가 없는 지방은 빈 배열) */
export const leaguesOf = (region: Pick<Region, 'key'>): LeagueOption[] =>
  LEAGUE_VERSIONS[region.key] ?? (LEAGUES[region.key] ? [{ id: region.key, label: '' }] : [])

/**
 * 리그 (사천왕 → 챔피언 순서). id = 리그 id (지방 key 면 그 지방의 기본 리그). 데이터가 없으면 undefined
 */
export const leagueOf = (region: Pick<Region, 'key'>, id: string = region.key): LeagueTrainer[] | undefined => LEAGUES[id]

/** 출현 데이터가 있어 플레이할 수 있는 지방 */
export const regionPlayable = (region: Region): boolean => region.stages.some((s) => !!s.encounters)

/**
 * 이 지방에 들어가려면 제패해야 하는 리그의 지방: 앞쪽 지방 중 리그가 있는 가장 가까운 지방.
 * 첫 지방·히든 지방은 null
 */
export function requiredLeagueRegion(region: Region): Region | null {
  if (region.hidden) return null
  // id 로 찾음 (화면에서 넘어온 반응형 프록시는 REGIONS 의 원본과 다른 객체)
  const i = REGIONS.findIndex((r) => r.id === region.id)
  for (let j = i - 1; j >= 0; j--) if (!REGIONS[j]!.hidden && leagueOf(REGIONS[j]!)) return REGIONS[j]!
  return null
}

/**
 * 리그 도전 장소: 그 지방의 챔피언로드(roadOf. 없으면 마지막 육지 스테이지).
 * 버전별 리그면 그 버전의 챔피언로드 스테이지
 */
export function leagueStage(region: Region, id: string = region.key): Stage | undefined {
  const versions = leaguesOf(region).find((o) => o.id === id)?.versions
  const land = region.stages.filter((s) => s.kind === 'land' && !s.method)
  const ofVersion = versions ? land.filter((s) => s.encounters?.versions?.some((v) => versions.includes(v))) : []
  const pick = (list: Stage[]) => list.find((s) => s.place === roadOf(region.key)) ?? list[list.length - 1]
  return (ofVersion.length ? pick(ofVersion) : undefined) ?? pick(land) ?? region.stages[region.stages.length - 1]
}

interface LeagueSplit {
  /** 리그 도전 전에 지나야 하는 스테이지 id */
  required: Set<string>
  /** 엔딩 후(리그 제패 뒤에 갈 수 있는) 스테이지 id */
  postgame: Set<string>
}
const splitCache = new Map<number, LeagueSplit>()

/**
 * 원작 흐름대로 지방의 스테이지를 나눔. 경계 = 마지막 챔피언로드 육지 스테이지.
 * - 리그 전 필수: 경계까지의 스테이지 + 챔피언로드 스테이지 (경계 뒤의 다른 수상 스테이지는 필수 아님)
 * - 엔딩 후: 경계 뒤의 챔피언로드가 아닌 육지·박치기·바위깨기 스테이지 (수상 스테이지는 레벨 순으로 뒤에 몰려 있어 제외. 울트라스페이스의 바다만 포함)
 * 리그나 챔피언로드가 없는 지방은 전부 필수, 엔딩 후 없음
 */
function leagueSplit(region: Region): LeagueSplit {
  const hit = splitCache.get(region.id)
  if (hit) return hit
  const stages = region.stages
  const road = roadOf(region.key)
  let boundary = -1
  if (leagueOf(region)) for (let i = 0; i < stages.length; i++) if (stages[i]!.place === road && stages[i]!.kind !== 'water') boundary = i
  const required = new Set<string>()
  const postgame = new Set<string>()
  stages.forEach((s, i) => {
    if (boundary < 0 || i <= boundary || s.place === road) required.add(s.id)
    else if (s.kind !== 'water' || s.place.startsWith('울트라스페이스')) postgame.add(s.id)
  })
  const split = { required, postgame }
  splitCache.set(region.id, split)
  return split
}

/** 리그에 도전하려면 지나야 하는 스테이지 (원작: 챔피언로드를 지나야 리그) */
export const leagueRequiredStages = (region: Region): Stage[] => {
  const { required } = leagueSplit(region)
  return region.stages.filter((s) => required.has(s.id))
}

/** 엔딩 후 스테이지: 그 지방의 리그를 제패해야 갈 수 있음 (원작의 블루시티동굴·성도 뒤 관동·일곱섬 4~7섬 등) */
export const isPostgameStage = (region: Region, stage: Pick<Stage, 'id'>): boolean => leagueSplit(region).postgame.has(stage.id)

/** 사천왕이 없고 관장들과 겨루는 리그 (가라르지방의 챔피언컵) */
export const isCup = (trainers: Pick<LeagueTrainer, 'title'>[]): boolean => trainers.length > 0 && !trainers.some((t) => t.title === '사천왕')
/** 리그를 부르는 말: 포켓몬 리그 / 챔피언컵 */
export const leagueWord = (region: Pick<Region, 'key'>): string => (isCup(leagueOf(region) ?? []) ? '챔피언컵' : '포켓몬 리그')

/** 리그에서 상대할 사람 안내 (블랙·화이트는 사천왕 뒤에 챔피언이 된 N, 이어서 게치스. 소드·실드는 파이널 토너먼트) */
export function leagueLineup(trainers: Pick<LeagueTrainer, 'title' | 'name' | 'champion'>[]): string {
  if (isCup(trainers)) {
    const cup = trainers.filter((t) => t.title === '체육관 관장').map((t) => t.name)
    return `파이널 토너먼트에서 ${josa(cup.join('·'), '을', '를')} 이기면 로즈가 블랙나이트를 일으킨다. 무한다이노를 막아 내고 챔피언 단델과 승부한다. (승부마다 앞에서 포켓몬이 모두 회복된다)`
  }
  const rest = trainers.slice(4)
  if (rest.length === 1) return '사천왕 4명과 챔피언을 연달아 상대한다.'
  return `사천왕 4명을 이기면 N의 성에서 ${rest.map((t) => t.name).join('·')}까지 이어서 상대한다. (N의 성에 들어가면 포켓몬이 모두 회복된다)`
}

/** 트레이너 표시 이름 (예: '사천왕 칸나') */
export const trainerLabel = (t: Pick<LeagueTrainer, 'title' | 'name'>) => `${t.title} ${t.name}`
