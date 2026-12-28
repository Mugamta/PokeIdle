// 비전머신이 없는 작품에서 비전 기술의 일을 대신하는 것. 그 지방에서는 기술을 아는 파티 포켓몬이 없어도 됨. 받는 곳은 keyItemGifts.ts
// - 포켓라이드 (알로라지방): 라이드기어로 부르는 포켓몬. 이름은 포켓몬 위키(ko.fandom.com)의 "포켓라이드" 문서 표기
//   바랜드 서치·만마드 대시·샤크니아 제트는 이 게임에서 하는 일이 없어 콘텐츠 목록에만 있음 (contents.ts)
// - 비술 (레츠고! 피카츄·레츠고! 이브이): 파트너 포켓몬에게 가르치는 기술. 이름은 포켓몬 위키의 "비술" 문서 표기
//   반짝이기(플래시)는 이 게임에서 하는 일이 없어 콘텐츠 목록에만 있음
// - 로토무자전거의 아쿠아모드·공중날기택시 (소드·실드): 물 위를 달리는 자전거와 아머까오가 끄는 택시. 이름은 포켓몬 위키의 "로토무자전거"·"공중날기택시" 문서 표기
import { josa } from '../core/battle'
import { FIELD_MOVE_KO, type FieldMove } from './fieldGates'

export type RideId = 'ride-tauros' | 'ride-lapras' | 'ride-charizard' | 'ride-machamp' | 'secret-cut' | 'secret-fly' | 'secret-surf' | 'secret-strength' | 'rotom-aqua' | 'flying-taxi'
export type RideMove = FieldMove | 'fly'
/** 쓸 수 있는 지방 (지방 key 앞부분) → 종류 */
export const RIDE_KIND = { alola: '포켓라이드', 'kanto-lgpe': '비술', galar: '이동 수단' } as const
export type RideArea = keyof typeof RIDE_KIND
export interface Ride {
  ko: string
  area: RideArea
  /** 대신하는 비전 기술 */
  move: RideMove
  desc: string
  /** 종류 대신 이름 앞에 붙이는 말 ('' = 이름만) */
  prefix?: string
}
export const RIDES: Record<RideId, Ride> = {
  'ride-tauros': { ko: '켄타로스 러시', area: 'alola', move: 'rock-smash', desc: '큰 바위를 부수며 달림 (이동 시간이 자전거처럼 짧아짐)' },
  'ride-lapras': { ko: '라프라스 스윔', area: 'alola', move: 'surf', desc: '물 위를 건넘' },
  'ride-charizard': { ko: '리자몽 플라이트', area: 'alola', move: 'fly', desc: '하늘을 날아 바로 이동함' },
  'ride-machamp': { ko: '괴력몬 푸시', area: 'alola', move: 'strength', desc: '큰 바위를 밀어냄' },
  'secret-cut': { ko: '사선베기', area: 'kanto-lgpe', move: 'cut', desc: '길을 막은 나무를 벰' },
  'secret-fly': { ko: '하늘날기', area: 'kanto-lgpe', move: 'fly', desc: '풍선을 타고 바로 이동함' },
  'secret-surf': { ko: '물결타기', area: 'kanto-lgpe', move: 'surf', desc: '물 위를 건넘' },
  'secret-strength': { ko: '밀어내기', area: 'kanto-lgpe', move: 'strength', desc: '큰 바위를 밀어냄' },
  'rotom-aqua': { ko: '아쿠아모드', area: 'galar', move: 'surf', desc: '로토무자전거를 타고 물 위를 달림', prefix: '로토무자전거' },
  'flying-taxi': { ko: '공중날기택시', area: 'galar', move: 'fly', desc: '아머까오가 끄는 택시로 가 본 곳에 바로 이동함', prefix: '' },
}
export const isRide = (id: string): id is RideId => id in RIDES

/** 종류까지 붙인 이름 (예: "포켓라이드 라프라스 스윔", "비술 물결타기") */
export const rideName = (id: RideId): string => `${RIDES[id].prefix ?? RIDE_KIND[RIDES[id].area]} ${RIDES[id].ko}`.trim()

/** 그 지방에서 비전 기술 대신 쓰는 포켓라이드·비술 */
export const rideFor = (regionKey: string, move: RideMove): RideId | undefined =>
  (Object.keys(RIDES) as RideId[]).find((id) => regionKey.startsWith(RIDES[id].area) && RIDES[id].move === move)

/** 비전 기술이 필요하다는 안내 (예: "파도타기를 아는 파티 포켓몬이 필요합니다", "포켓라이드 라프라스 스윔이 필요합니다", "비술 사선베기가 필요합니다") */
export function needMoveText(regionKey: string, moves: FieldMove[]): string {
  const rides = moves.map((mv) => rideFor(regionKey, mv))
  if (rides.length && rides.every((r) => !!r)) return `${RIDES[rides[0]!].prefix ?? RIDE_KIND[RIDES[rides[0]!].area]} ${josa(rides.map((r) => RIDES[r!].ko).join('·'), '이', '가')} 필요합니다`
  return `${josa(moves.map((mv) => FIELD_MOVE_KO[mv]).join('·'), '을', '를')} 아는 파티 포켓몬이 필요합니다`
}
