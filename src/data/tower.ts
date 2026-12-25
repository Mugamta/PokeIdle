// 배틀타워: 트레이너 7명과 연달아 싸우는 한 세트마다 BP를 받음. 연승할수록 강한 포켓몬이 나옴
// 상대는 배틀시설 엔트리(frontier.ts)에서 그때그때 뽑음 (전설·환상 제외, 그 지방 세대까지)
import { moveData, wildMoveset } from '../core/battle'
import { BATTLE_HELD } from '../core/items'
import { dexData } from './dex'
import { frontierSets } from './frontier'
import type { LeagueMon, LeagueTrainer } from './league'
import { isLegendNum } from './special'

/** 한 세트의 트레이너 수 / 트레이너마다 내보내는 포켓몬 수 */
export const TOWER_TRAINERS = 7
export const TOWER_MONS = 3
/** 상대 레벨의 하한 (내 파티에서 가장 높은 레벨에 맞춤) */
export const TOWER_MIN_LEVEL = 50

/** 세트 번호(1부터)를 이겼을 때 받는 BP */
export const towerBp = (set: number): number => Math.min(10, 2 + set)

/** 세트 번호별 종족값 합계 범위 (뒤로 갈수록 강함) */
const BST: [number, number][] = [
  [280, 430],
  [330, 470],
  [380, 500],
  [420, 520],
  [450, 600],
]
/** 세트 번호별 개체값 (원작 3세대 배틀타워와 같은 단계) */
const IVS = [3, 6, 9, 12, 15, 18, 21, 31]

const TITLES = ['엘리트트레이너', '베테랑트레이너', '짧은치마', '반바지꼬마', '캠프보이', '피크닉걸', '등산가', '낚시꾼', '포켓몬브리더', '포켓몬레인저']
const NAMES = ['가람', '나래', '다온', '라온', '마루', '바다', '새봄', '아라', '이든', '하늘', '한별', '보람', '슬기', '초롱', '미르', '누리']

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!

/** 배틀타워에 나올 수 있는 포켓몬 (gen 세대까지, 전설 제외) */
export function towerSpecies(set: number, gen: number): string[] {
  const [lo, hi] = BST[Math.min(set, BST.length) - 1]!
  const sets = frontierSets.value ?? {}
  return (dexData.value?.index ?? [])
    .filter((p) => {
      const bst = p.stats.reduce((a, b) => a + b, 0)
      return p.gen <= gen && !isLegendNum(p.num) && bst >= lo && bst <= hi && !!sets[p.id]?.length
    })
    .map((p) => p.id)
}

function towerMon(species: string, set: number, level: number, gen: number, vg?: string): LeagueMon {
  const iv = IVS[Math.min(set, IVS.length) - 1]!
  const [moves, item, nature] = pick(frontierSets.value![species]!)
  // 3세대 전 작품은 엔트리(3·4세대) 기술 대신 그 작품의 레벨업 기술
  const known = gen >= 3 ? moves.filter((id) => !!moveData(id)) : wildMoveset(species, level, vg)
  return { species, level, iv, moves: known, nature, ...(set >= 3 && item && BATTLE_HELD.has(item) ? { item } : {}) }
}

/** 배틀타워 한 세트의 트레이너 */
export function buildTowerSet(set: number, level: number, gen: number, vg?: string): LeagueTrainer[] {
  const pool = towerSpecies(set, gen)
  return Array.from({ length: TOWER_TRAINERS }, (_, i) => {
    const team = new Set<string>()
    while (team.size < Math.min(TOWER_MONS, pool.length)) team.add(pick(pool))
    return {
      id: `tower-${set}-${i}`,
      name: pick(NAMES),
      title: pick(TITLES),
      champion: false,
      variants: [[...team].map((sp) => towerMon(sp, set, level, gen, vg))],
    }
  })
}
