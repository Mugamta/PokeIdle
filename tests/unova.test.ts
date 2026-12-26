// 하나지방 (블랙·화이트 / 블랙2·화이트2): 다른 지방에 없는 규칙
import { createPinia, setActivePinia } from 'pinia'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { gameIn, loadAllData } from './helpers'
import { josa } from '../src/core/battle'
import { badgeId, gymsOf } from '../src/data/gyms'
import { leagueOf } from '../src/data/league'
import { LEGACY_V5 } from '../src/data/legacyStages'
import { findStage, migrateLegacyStageId, REGIONS } from '../src/data/stages'
import { useGameStore } from '../src/stores/game'

beforeAll(loadAllData)
beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
})

const bw = () => REGIONS.find((r) => r.key === 'unova-bw')!
const b2w2 = () => REGIONS.find((r) => r.key === 'unova-b2w2')!
type Game = ReturnType<typeof useGameStore>
/** 지금 상대하는 트레이너의 포켓몬을 모두 이김. 나온 포켓몬을 돌려줌 */
function beatTrainer(game: Game): string[] {
  const at = game.league!.trainer
  const out: string[] = []
  while (game.league?.trainer === at) {
    game.sendLeagueMon()
    out.push(game.enemy!.species)
    game.onEnemyFainted()
  }
  return out
}

describe('하나지방 체육관', () => {
  test.each([
    ['snivy', '팟', 'pansear'],
    ['tepig', '콘', 'panpour'],
    ['oshawott', '덴트', 'pansage'],
  ])('성신 체육관: %s 를 고르면 관장은 %s', (starter, leader, ace) => {
    const game = gameIn('unova-bw')
    game.caught = [starter]
    expect(game.startGym('unova-bw', 0)).toBe(true)
    game.sendLeagueMon()
    expect(game.enemy?.trainer?.name).toBe(leader)
    game.onEnemyFainted()
    expect(beatTrainer(game)).toEqual([ace])
    expect(game.league).toBeNull()
    expect(game.badges).toContain(badgeId(bw(), gymsOf(bw())[0]!))
  })

  test('쌍용 체육관: 블랙은 사간, 화이트는 아이리스, 배지는 하나로 침', () => {
    for (const [list, leader] of [['unova-bw', '사간'], ['unova-bw:white', '아이리스']] as const) {
      setActivePinia(createPinia())
      const game = gameIn('unova-bw')
      const i = gymsOf(bw(), list).findIndex((g) => g.town === '쌍용시티')
      expect(game.startGym('unova-bw', i, list), list).toBe(true)
      game.sendLeagueMon()
      expect(game.enemy?.trainer?.name).toBe(leader)
      while (game.league) beatTrainer(game)
      expect(game.badges).toEqual(['unova-bw:opelucid'])
    }
  })
})

describe('하나지방 포켓몬 리그', () => {
  test.each([
    ['unova-bw', 'zekrom'],
    ['unova-bw:white', 'reshiram'],
  ])('%s: 사천왕 4명 → 회복 → N(%s) → 게치스', (id, dragon) => {
    const game = gameIn('unova-bw', { badges: true })
    expect(game.startLeague('unova-bw', false, id)).toBe(true)
    game.party[0]!.hp = 1
    for (let i = 0; i < 3; i++) beatTrainer(game)
    // (노력치로 HP가 조금 오를 수는 있음)
    expect(game.party[0]!.hp).toBeLessThan(50)
    beatTrainer(game)
    // N 앞에서만 회복
    expect(game.league).toMatchObject({ trainer: 4, mon: 0 })
    expect(game.party[0]!.hp ?? Infinity).toBeGreaterThan(250)
    game.party[0]!.hp = 1
    const n = beatTrainer(game)
    expect(n).toHaveLength(6)
    expect(n).toContain(dragon)
    expect(game.party[0]!.hp).toBeLessThan(50)
    expect(game.leagueTrainer?.name).toBe('게치스')
    expect(beatTrainer(game)).toContain('hydreigon')
    expect(game.league).toBeNull()
    expect(game.leagueCleared).toContain('unova-bw')
    expect(game.regionLocked(b2w2())).toBe(false)
  })

  test('블랙2·화이트2: 챔피언 아이리스를 이기면 제패, 다음 지방은 아직 준비 중', () => {
    const game = gameIn('unova-b2w2', { badges: true })
    expect(leagueOf(b2w2())!.map((t) => t.name)).toEqual(['망초', '블래리', '카틀레야', '연무', '아이리스'])
    expect(game.startLeague('unova-b2w2', false)).toBe(true)
    while (game.league) beatTrainer(game)
    expect(game.leagueCleared).toContain('unova-b2w2')
    expect(game.eraGen).toBe(6)
    // 갈 수 있는 다음 지방이 없으므로 하나지방에 머무름
    expect(findStage(game.currentStageId)?.region.key).toBe('unova-b2w2')
  })
})

describe('하나지방 이전 저장 데이터 (장소 이름만 있던 때)', () => {
  test('stageOrder 3~5 의 스테이지는 이름이 같은 장소로, 리그 뒤로 옮겨진 곳은 그대로 클리어', () => {
    const missing: string[] = []
    for (const [key, names] of Object.entries(LEGACY_V5)) {
      const region = REGIONS.find((r) => r.key === key)!
      names.forEach((name, i) => {
        for (const order of [3, 4, 5]) {
          const got = migrateLegacyStageId(`${region.id}-${i + 1}`, order).map((id) => findStage(id)?.stage)
          expect(got.length, `${key} ${name}`).toBeGreaterThan(0)
          expect(got.every(Boolean), `${key} ${name}`).toBe(true)
          if (order === 5 && !got.every((s) => s!.base === name)) missing.push(`${key} ${name}`)
        }
      })
    }
    // 블랙2·화이트2 에서 야생 포켓몬이 나오지 않는 곳만 첫 스테이지로
    expect(missing).toMatchInlineSnapshot(`
      [
        "unova-b2w2 10번도로",
      ]
    `)
  })

  test('저장 데이터를 불러오면 지금 순서로 바뀜', () => {
    const game = useGameStore()
    const id = bw().id
    game.$patch({ currentStageId: `${id}-3`, clearedStages: [`${id}-1`, `${id}-2`], unlockedRegions: [1, id] })
    game.validate(5)
    expect(game.clearedStages.map((s) => findStage(s)!.stage.base)).toEqual(expect.arrayContaining(['1번도로', '2번도로']))
    expect(findStage(game.currentStageId)?.region.key).toBe('unova-bw')
  })
})

test('조사: 알파벳 이름 N 은 받침이 있는 것으로', () => {
  expect(josa('N', '을', '를')).toBe('N을')
  expect(josa('N', '이', '가')).toBe('N이')
})
