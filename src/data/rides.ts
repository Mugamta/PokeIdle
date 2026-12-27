// 포켓라이드 (알로라지방): 비전머신 대신 라이드기어로 부르는 포켓몬. 그 지방에서는 기술을 아는 파티 포켓몬이 없어도 비전 기술의 일을 대신함
// 받는 곳은 keyItemGifts.ts. 이름은 포켓몬 위키(ko.fandom.com)의 "포켓라이드" 문서 표기
// 바랜드 서치·만마드 대시·샤크니아 제트는 이 게임에서 하는 일이 없어 콘텐츠 목록에만 있음 (contents.ts)
import { josa } from '../core/battle'
import { FIELD_MOVE_KO, type FieldMove } from './fieldGates'

export type RideId = 'ride-tauros' | 'ride-lapras' | 'ride-charizard' | 'ride-machamp'
export type RideMove = FieldMove | 'fly'
export interface Ride {
  ko: string
  /** 대신하는 비전 기술 */
  move: RideMove
  desc: string
}
export const RIDES: Record<RideId, Ride> = {
  'ride-tauros': { ko: '켄타로스 러시', move: 'rock-smash', desc: '큰 바위를 부수며 달림 (이동 시간이 자전거처럼 짧아짐)' },
  'ride-lapras': { ko: '라프라스 스윔', move: 'surf', desc: '물 위를 건넘' },
  'ride-charizard': { ko: '리자몽 플라이트', move: 'fly', desc: '하늘을 날아 바로 이동함' },
  'ride-machamp': { ko: '괴력몬 푸시', move: 'strength', desc: '큰 바위를 밀어냄' },
}
export const isRide = (id: string): id is RideId => id in RIDES

/** 포켓라이드를 쓸 수 있는 지방 */
export const rideRegion = (regionKey: string): boolean => regionKey.startsWith('alola')
/** 그 지방에서 비전 기술 대신 쓰는 포켓라이드 */
export const rideFor = (regionKey: string, move: RideMove): RideId | undefined =>
  rideRegion(regionKey) ? (Object.keys(RIDES) as RideId[]).find((id) => RIDES[id].move === move) : undefined

/** 비전 기술이 필요하다는 안내 (예: "파도타기를 아는 파티 포켓몬이 필요합니다", "포켓라이드 라프라스 스윔이 필요합니다") */
export function needMoveText(regionKey: string, moves: FieldMove[]): string {
  const rides = moves.map((mv) => rideFor(regionKey, mv))
  if (rides.length && rides.every((r) => !!r)) return `포켓라이드 ${josa(rides.map((r) => RIDES[r!].ko).join('·'), '이', '가')} 필요합니다`
  return `${josa(moves.map((mv) => FIELD_MOVE_KO[mv]).join('·'), '을', '를')} 아는 파티 포켓몬이 필요합니다`
}
