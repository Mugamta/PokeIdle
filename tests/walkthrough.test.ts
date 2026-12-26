// 지방마다 처음부터 끝까지: 그 지방에서 얻는 것(비전머신·배지·이벤트)만으로 막히는 곳 없이 진행되는지
import { createPinia, setActivePinia } from 'pinia'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { loadAllData, member } from './helpers'
import { contentGet, contentQuest, contentsOf, questKey } from '../src/data/contents'
import { dexData } from '../src/data/dex'
import { badgeId, gymsOf } from '../src/data/gyms'
import { giftPlace, isHmGift, keyItemGiftsOf } from '../src/data/keyItemGifts'
import { leagueRequiredStages, regionPlayable } from '../src/data/league'
import { findStage, REGIONS, type Region } from '../src/data/stages'
import { findTown } from '../src/data/towns'
import { useGameStore } from '../src/stores/game'

beforeAll(loadAllData)
beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
})

/** 지금 상태에서 할 수 있는 것을 모두 하기를 더 할 것이 없을 때까지 되풀이. 배지·리그를 얻은 순서를 돌려줌 */
function walk(game: ReturnType<typeof useGameStore>, region: Region): string[] {
  const order: string[] = []
  const first = region.stages[0]!.id
  /** 요일·밤 조건은 기다리면 되므로 막힌 것으로 보지 않음 */
  const open = (reason: string) => !reason || /요일에만|밤에만/.test(reason)
  for (let changed = true; changed; ) {
    changed = false
    for (const s of region.stages)
      if (!game.clearedStages.includes(s.id) && game.stageUnlocked(s.id)) {
        game.clearedStages.push(s.id)
        changed = true
      }
    for (const g of keyItemGiftsOf(region.key)) {
      if (game.hasKeyItem(g.item)) continue
      if (g.town) {
        const found = findTown(region.id, g.town)!
        if (!game.townOpen(found.region, found.town)) continue
        game.townVisit = { region: region.id, town: g.town, arriveAt: 0, total: 0, arrived: true, returnTo: first, fly: false, auto: false, room: 'out' }
      } else {
        const at = region.stages.find((s) => s.place.replace(/번수로$/, '번도로') === g.stage && game.stageUnlocked(s.id))
        if (!at) continue
        game.currentStageId = at.id
      }
      if (game.receiveGift(region.key, g)) {
        if (isHmGift(g)) game.party[0]!.moves.push(g.move)
        changed = true
      }
      game.townVisit = null
      game.currentStageId = first
    }
    gymsOf(region).forEach((g, i) => {
      if (game.badges.includes(badgeId(region, g)) || game.gymLockReason(region.key, i)) return
      game.badges.push(badgeId(region, g))
      order.push(g.town)
      changed = true
    })
    for (const ct of contentsOf(region.key))
      if (ct.quest && !game.questDone(region.key, ct.quest.id) && open(game.questLockReason(region.key, ct.quest.id))) {
        game.obtained.push(questKey(region.key, ct.quest.id))
        changed = true
      }
    if (!game.leagueCleared.includes(region.key) && game.leagueReady(region)) {
      game.leagueCleared.push(region.key)
      order.push('리그')
      changed = true
    }
  }
  return order
}

describe('지방을 처음부터 끝까지', () => {
  test.each(REGIONS.filter((r) => regionPlayable(r)).map((r) => [r.key, r] as const))('%s: 막히는 곳이 없음', (key, region) => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(member('charizard', 100, ['flamethrower']))
    for (const r of REGIONS.slice(0, REGIONS.indexOf(region))) game.leagueCleared.push(r.key)
    if (!game.unlockedRegions.includes(region.id)) game.unlockedRegions.push(region.id)
    game.currentStageId = region.stages[0]!.id
    // 포켓몬은 모두 잡았다고 봄 (얻는 방법이 있는지는 contents.test.ts)
    game.caught = dexData.value!.index.map((p) => p.id)
    const order = walk(game, region)

    expect(region.stages.filter((s) => !game.clearedStages.includes(s.id)).map((s) => `${s.id} ${s.name}`)).toEqual([])
    expect(keyItemGiftsOf(key).filter((g) => !game.hasKeyItem(g.item)).map((g) => `${g.item} ${giftPlace(g)}`)).toEqual([])
    const last = order.indexOf('리그')
    expect(last, key).toBeGreaterThan(0)
    const need = gymsOf(region).filter((g) => !g.postgame).map((g) => g.town)
    // 리그 전 배지는 모두 리그보다 먼저, 나머지는 뒤에라도 모두
    expect(order.slice(0, last)).toEqual(expect.arrayContaining(need))
    expect(order.length).toBe(gymsOf(region).length + 1)
    const lock = (reason: string) => (/요일에만|밤에만/.test(reason) ? '' : reason)
    const problems = contentsOf(key).flatMap((ct) => {
      const why = [
        ct.quest && contentQuest(key, ct.quest.id) && !game.questDone(key, ct.quest.id) ? game.questLockReason(key, ct.quest.id) : '',
        ct.get && contentGet(key, ct.get.id) ? lock(game.contentLockReason(key, ct.get.id)) : '',
      ].filter(Boolean)
      return why.length ? [`${ct.name}: ${why.join(' / ')}`] : []
    })
    expect(problems).toEqual([])
  })
})

describe('리그 전 바닷길', () => {
  const gs = () => REGIONS.find((r) => r.key === 'johto-gs')!
  /** 챔피언로드까지 지나고 진청 배지만 없는 금·은 */
  function afterRoad() {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(member('mewtwo', 100, ['psychic', 'surf', 'cut', 'strength']))
    game.leagueCleared.push('kanto-rby')
    game.unlockedRegions.push(gs().id)
    game.caught = ['mewtwo']
    game.clearedStages = leagueRequiredStages(gs()).filter((s) => s.kind === 'land').map((s) => s.id)
    game.currentStageId = game.clearedStages[game.clearedStages.length - 1]!
    game.badges = gymsOf(gs()).filter((g) => !g.postgame && g.town !== '진청시티').map((g) => badgeId(gs(), g))
    return game
  }

  test('금·은: 41번도로는 엔딩 후 스테이지에 막히지 않고, 관동의 물가는 리그 제패 뒤', () => {
    const game = afterRoad()
    const sea = gs().stages.find((s) => s.place === '41번도로')!
    const kanto = gs().stages.find((s) => s.name === '10번도로 (수상)')!
    expect(sea.early).toBe(true)
    expect(kanto.early).toBeUndefined()
    expect(game.stageUnlocked(sea.id)).toBe(true)
    expect(game.stageUnlocked(kanto.id)).toBe(false)
  })

  test('자동 전투 전진 모드: 남은 배지의 도착 조건 장소로 가서, 지나면 바로 그 체육관에 도전', () => {
    const game = afterRoad()
    game.autoUnlocked = true
    game.auto = true
    game.onBossCleared(game.currentStageId)
    const sea = findStage(game.currentStageId)!.stage
    expect(sea.place).toBe('41번도로')
    expect(game.league).toBeNull()
    game.onBossCleared(sea.id)
    expect(gymsOf(gs())[game.league!.gym!]!.town).toBe('진청시티')
  })
})
