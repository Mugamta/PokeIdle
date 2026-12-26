// 체육관: 지방(작품)별 관장 (배지 순서). 데이터는 scripts/build-gyms.mjs 로 생성
import GYMS_JSON from './gyms.json'
import { contentsOf, type Content } from './contents'
import type { LeagueTrainer } from './league'
import { leaguesOf } from './league'
import type { Region } from './stages'

export interface Gym extends LeagueTrainer {
  /** 체육관 건물이 있는 마을 (towns.ts 의 이름) */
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
export const gymName = (g: Pick<Gym, 'town'>): string => `${g.town.replace(/(시티|도시|마을|타운)$/, '')} 체육관`

/** 콘텐츠 목록에서 이 체육관 항목 (도착 조건 gate 를 씀) */
export const gymContent = (region: Pick<Region, 'key'>, g: Pick<Gym, 'town' | 'alias'>): Content | undefined =>
  contentsOf(region.key).find((c) => c.kind === 'gym' && (c.place === g.town || (!!g.alias && c.place === g.alias)))

/** 콘텐츠 목록 항목에 해당하는 체육관 번호 (없으면 -1) */
export const gymIndexOfContent = (region: Pick<Region, 'key'>, ct: Pick<Content, 'kind' | 'place'>): number =>
  ct.kind !== 'gym' ? -1 : gymsOf(region).findIndex((g) => g.town === ct.place || g.alias === ct.place)

/** 마을에 있는 체육관 번호 (없으면 -1). 성도 작품의 관동 마을처럼 같은 마을에 두 체육관이 있으면 엔딩 후 것은 뒤 */
export const gymIndexAt = (region: Pick<Region, 'key'>, town: string): number => gymsOf(region).findIndex((g) => g.town === town)

/** 버전별 체육관 목록 선택지 (리그 버전과 같음) */
export const gymListOptions = (region: Pick<Region, 'key'>) => leaguesOf(region).filter((o) => GYMS[o.id])
