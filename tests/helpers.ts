import { loadBattle } from '../src/data/battle'
import { loadDex, loadLearnsets } from '../src/data/dex'
import { loadEvolutions } from '../src/data/evolutions'
import { loadFrontier } from '../src/data/frontier'
import type { Battler } from '../src/core/battle'
import { badgeId, gymsOf } from '../src/data/gyms'
import { REGIONS } from '../src/data/stages'
import { useGameStore, type PartyMember } from '../src/stores/game'

/** 게임 실행 시 App.vue 가 불러오는 데이터 전체 */
export const loadAllData = () => Promise.all([loadDex(), loadLearnsets(), loadBattle(), loadEvolutions(), loadFrontier()])

/** 테스트용 전투 포켓몬 (개체값 31, 노력치 0, 무보정 성격) */
export function battler(species: string, level: number, moves: string[], extra: Partial<Battler> = {}): Battler {
  const b: Battler = {
    name: species,
    species,
    level,
    nature: 'hardy',
    ivs: [31, 31, 31, 31, 31, 31],
    evs: [0, 0, 0, 0, 0, 0],
    hp: 0,
    moves,
    stages: {},
    ...extra,
  }
  return b
}

/** 테스트용 파티 포켓몬 (개체값 31, 노력치 0, 무보정 성격) */
export const member = (species = 'charizard', level = 100, moves = ['flamethrower', 'slash']): PartyMember => ({
  species,
  level,
  nature: 'hardy',
  ivs: [31, 31, 31, 31, 31, 31],
  evs: [0, 0, 0, 0, 0, 0],
  moves,
})

/** 지방의 모든 스테이지에 가 본 상태의 게임 */
export function gameIn(key: string, opts: { league?: boolean; badges?: boolean } = {}) {
  const game = useGameStore()
  game.validate()
  game.chooseStarter(member())
  const i = REGIONS.findIndex((r) => r.key === key)
  for (const r of REGIONS.slice(0, i + 1)) {
    if (!game.unlockedRegions.includes(r.id)) game.unlockedRegions.push(r.id)
    if (r.key !== key || opts.league) game.leagueCleared.push(r.key)
    if (opts.badges && r.key === key) for (const g of gymsOf(r)) game.badges.push(badgeId(r, g))
    for (const s of r.stages) game.clearedStages.push(s.id)
  }
  game.currentStageId = REGIONS[i]!.stages[0]!.id
  // 비전 기술이 있어야 지나가는 곳까지 갈 수 있게
  game.party[0]!.moves = ['flamethrower', 'cut', 'surf', 'strength', 'rock-smash', 'waterfall', 'whirlpool', 'dive']
  return game
}
