// 체육관: 지방(작품)별 관장 (배지 순서). 데이터는 scripts/build-gyms.mjs 로 생성
// 알로라지방은 체육관 대신 섬 순례의 시련(주인 포켓몬)과 큰 시련(섬의 왕·여왕). 배지 자리에 Z크리스탈이 들어감
import GYMS_JSON from './gyms.json'
import { contentsOf, type Content } from './contents'
import type { LeagueTrainer } from './league'
import { leaguesOf } from './league'
import type { Region } from './stages'

export interface Gym extends LeagueTrainer {
  /** 체육관 건물이 있는 마을 (towns.ts 의 이름). 시련이면 마을 이름 또는 스테이지의 장소 */
  town: string
  /** 콘텐츠 목록의 장소 이름이 town 과 다를 때 */
  alias?: string
  badge: string
  /** 플레이어의 스타팅에 따라 바뀌는 관장의 이름 (엔트리 variants 와 같은 순서) */
  names?: string[]
  /** 다른 관장의 배지(같은 묶음: 리그 전 / 엔딩 후)를 모두 모아야 도전 가능 */
  others?: boolean
  /** 엔딩 후 체육관: 리그 도전 조건에 들어가지 않음 */
  postgame?: boolean
  /** 섬 순례 (알로라지방): trial = 시련 (주인 포켓몬과 승부), grand = 큰 시련 (섬의 왕·여왕과 승부) */
  trial?: 'trial' | 'grand'
  /** 시련을 이끄는 캡틴 */
  captain?: string
  /** 먼저 끝내야 하는 시련 (관장 id) */
  after?: string[]
}

const GYMS = GYMS_JSON as Record<string, Gym[]>

/** 체육관 목록 id: 버전별 리그가 있는 지방이면 그 리그 id (관장 엔트리도 버전마다 다름), 아니면 지방 key */
export const gymListId = (region: Pick<Region, 'key'>, leagueId?: string): string =>
  leagueId && GYMS[leagueId] ? leagueId : region.key

/** 지방의 체육관 (배지 순서). listId = 버전별 목록 (없으면 지방의 기본 목록) */
export const gymsOf = (region: Pick<Region, 'key'>, listId: string = region.key): Gym[] => GYMS[listId] ?? GYMS[region.key] ?? []

/** 배지 id (버전과 무관하게 지방 key + 관장 key. 성도 작품의 관동 체육관은 따로) */
export const badgeId = (region: Pick<Region, 'key'>, gym: Pick<Gym, 'id' | 'postgame'>): string =>
  `${region.key}:${gym.postgame ? 'kanto-' : ''}${gym.id}`

/** 리그에 도전하려면 모아야 하는 배지의 체육관 (엔딩 후 체육관 제외) */
export const requiredGyms = (region: Pick<Region, 'key'>): Gym[] => gymsOf(region).filter((g) => !g.postgame)

/** 관장 이름 (엔트리 번호에 따라 바뀌는 체육관이면 그 관장) */
export const leaderName = (g: Pick<Gym, 'name' | 'names'>, variant = 0): string => g.names?.[variant] ?? g.name

/** 체육관 표시 이름 (예: '회색 체육관') */
export const gymName = (g: Pick<Gym, 'town' | 'name' | 'trial' | 'captain'>): string =>
  g.trial === 'grand' ? `${g.name}의 큰 시련` : g.trial ? `${g.captain ?? g.town}의 시련` : `${g.town.replace(/(시티|도시|마을|타운)$/, '')} 체육관`

/** 상대 표시 (예: '회색 체육관 관장 웅', '일리마의 시련 · 주인 포켓몬 형사구스', '섬의 왕 할라') */
export const gymFoe = (g: Gym, variant = 0): string =>
  g.trial === 'grand' ? `${g.title} ${g.name}` : `${gymName(g)} ${g.trial ? `· ${g.title}` : '관장'} ${leaderName(g, variant)}`

/** 시련에서 상대하는 포켓몬의 직함 (주인 포켓몬이 부른 동료는 앞, 주인 포켓몬은 마지막) */
export const TOTEM = '주인 포켓몬'

/** 체육관 대신 시련이 있는 지방 (알로라) */
export const isTrialRegion = (region: Pick<Region, 'key'>): boolean => gymsOf(region).some((g) => !!g.trial)
/** 안내 글에 쓰는 말: 체육관 / 시련, 배지 / Z크리스탈 */
export const gymWord = (region: Pick<Region, 'key'>): string => (isTrialRegion(region) ? '시련' : '체육관')
export const badgeWord = (region: Pick<Region, 'key'>): string => (isTrialRegion(region) ? 'Z크리스탈' : '배지')

/** 콘텐츠 목록에서 이 체육관 항목 (도착 조건 gate 를 씀) */
export const gymContent = (region: Pick<Region, 'key'>, g: Pick<Gym, 'town' | 'alias'>): Content | undefined =>
  contentsOf(region.key).find((c) => c.kind === 'gym' && c.place === (g.alias ?? g.town))

/** 콘텐츠 목록 항목에 해당하는 체육관 번호 (없으면 -1) */
export const gymIndexOfContent = (region: Pick<Region, 'key'>, ct: Pick<Content, 'kind' | 'place'>): number =>
  ct.kind !== 'gym' ? -1 : gymsOf(region).findIndex((g) => (g.alias ?? g.town) === ct.place)

/** 마을에 있는 체육관 번호 (없으면 -1). 성도 작품의 관동 마을처럼 같은 마을에 두 체육관이 있으면 엔딩 후 것은 뒤 */
export const gymIndexAt = (region: Pick<Region, 'key'>, town: string): number => gymsOf(region).findIndex((g) => g.town === town)

/** 버전별 체육관 목록 선택지 (리그 버전과 같음) */
export const gymListOptions = (region: Pick<Region, 'key'>) => leaguesOf(region).filter((o) => GYMS[o.id])
