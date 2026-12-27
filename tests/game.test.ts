// 게임 스토어: 실제 게임 루프(tick)를 가상 시간으로 돌려 전체 흐름 확인
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { loadAllData } from './helpers'
import { maxHpOf } from '../src/core/battle'
import { load, save } from '../src/core/save'
import { findStage } from '../src/data/stages'
import { EGG_MOVE_PRICE, eggMoveOptions, PARTY_MAX, stageSpecies, tutorOptions, useGameStore, type PartyMember } from '../src/stores/game'
import { dexData, loadLearnMethods } from '../src/data/dex'
import { pickAutoBall, rankAutoBalls } from '../src/data/shop'
import { useBattleLogStore } from '../src/stores/battleLog'
import { REGIONS } from '../src/data/stages'
import { findTown, MISSING_TOWNS, TOWN_RENAMES, townsOf } from '../src/data/towns'
import { isPostgameStage, leagueOf, leagueRequiredStages } from '../src/data/league'
import { badgeId, gymsOf, requiredGyms } from '../src/data/gyms'
import { KEY_ITEM_GIFTS } from '../src/data/keyItemGifts'
import { FIELD_GATES, REGION_VGS } from '../src/data/fieldGates'
import { rideFor } from '../src/data/rides'
import type { RodId } from '../src/data/encounters'

beforeAll(loadAllData)

let now = Date.UTC(2026, 0, 1)
beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
})
afterEach(() => vi.useRealTimers())

const starter = (species = 'charmander', moves = ['scratch']): PartyMember => ({
  species,
  level: 5,
  nature: 'hardy',
  ivs: [31, 31, 31, 31, 31, 31],
  evs: [0, 0, 0, 0, 0, 0],
  moves,
})

/** 관동(적·녹)의 낚싯대 받는 곳에 가서 받고 원래 자리로 돌아옴 */
function getRod(game: ReturnType<typeof useGameStore>, rod: RodId | 'bicycle' | 'hm01') {
  const region = REGIONS.find((r) => r.key === 'kanto-rby')!
  const g = KEY_ITEM_GIFTS['kanto-rby']!.find((x) => x.item === rod)!
  const prev = { stage: game.currentStageId, visit: game.townVisit }
  if (g.town)
    game.townVisit = { region: region.id, town: g.town, arriveAt: 0, total: 0, arrived: true, returnTo: game.currentStageId, fly: false, auto: false, room: 'out' }
  else {
    game.townVisit = null
    game.currentStageId = region.stages.find((s) => s.place === g.stage)!.id
  }
  // 선행 스테이지(gate)에 도착한 적이 있어야 함
  const gate = region.stages.find((st) => st.name === g.gate || st.base === g.gate)!
  if (!game.clearedStages.includes(gate.id)) game.clearedStages.push(gate.id)
  if (!game.unlockedRegions.includes(region.id)) game.unlockedRegions.push(region.id)
  const ok = game.receiveGift('kanto-rby', g)
  game.currentStageId = prev.stage
  game.townVisit = prev.visit
  return ok
}

/** 가상 시간을 ms 만큼 진행하며 100ms 마다 tick (App.vue 의 게임 루프와 같음) */
function run(game: ReturnType<typeof useGameStore>, ms: number, step = 100) {
  for (let t = 0; t < ms; t += step) {
    now += step
    vi.setSystemTime(now)
    game.tick(step)
  }
}

/** 상태 전체에서 NaN·Infinity 찾기 */
function badNumbers(v: unknown, path = 'state', out: string[] = []): string[] {
  if (typeof v === 'number' && !Number.isFinite(v) && v !== Infinity) out.push(`${path} = ${v}`)
  else if (typeof v === 'number' && Number.isNaN(v)) out.push(`${path} = NaN`)
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) badNumbers(x, `${path}.${k}`, out)
  return out
}

describe('스타팅', () => {
  test('스타팅 포켓몬 선택: 파티·포획·도감 기록', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    expect(game.party).toHaveLength(1)
    expect(game.caught).toContain('charmander')
    expect(game.dexRecords.charmander).toBeDefined()
    expect(game.party[0]!.learned).toContain('scratch')
  })

  test('파티가 있으면 다시 고를 수 없음', () => {
    const game = useGameStore()
    game.chooseStarter(starter())
    game.chooseStarter(starter('squirtle', ['tackle']))
    expect(game.party.map((m) => m.species)).toEqual(['charmander'])
  })
})

describe('게임 루프 시뮬레이션', () => {
  test('자동 전투 30분: 야생 포켓몬을 쓰러뜨리고 경험치·돈이 늘어남', () => {
    vi.spyOn(console, 'error')
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    game.autoUnlocked = true
    game.setAuto(true)

    run(game, 30 * 60_000)

    expect(console.error).not.toHaveBeenCalled()
    expect(game.totalDefeats).toBeGreaterThan(0)
    expect(game.party[0]!.level).toBeGreaterThan(5)
    expect(game.money).toBeGreaterThan(0)
    expect(game.seen.length).toBeGreaterThan(0)
    expect(game.playTimeMs).toBe(30 * 60_000)
    expect(findStage(game.currentStageId)).not.toBeNull()
    expect(badNumbers(game.$state)).toEqual([])
    for (const m of game.party) {
      expect(m.hp == null || (m.hp >= 0 && Number.isInteger(m.hp))).toBe(true)
      expect(m.moves.length).toBeGreaterThan(0)
      expect(m.moves.length).toBeLessThanOrEqual(game.slotsOf(m))
    }
    vi.restoreAllMocks()
  })

  test('데이터가 아직 없으면 전투가 진행되지 않음 (파티 없음)', () => {
    const game = useGameStore()
    game.validate()
    run(game, 60_000)
    expect(game.enemy).toBeNull()
    expect(game.totalDefeats).toBe(0)
  })
})

describe('저장 데이터', () => {
  test('저장 → 새 세션에서 불러오기 → 같은 상태', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    game.autoUnlocked = true
    game.setAuto(true)
    run(game, 5 * 60_000)
    // 불러올 때 적용되는 보정(빈 값 채우기 등)을 원본에도 적용해 비교
    game.validate()
    save(game.$state)
    const before = JSON.parse(JSON.stringify(game.$state))

    setActivePinia(createPinia())
    const loaded = useGameStore()
    const data = load<typeof loaded.$state>()!
    loaded.$patch(data.state)
    loaded.validate(data.state.stageOrder ?? 1)
    expect(loaded.party).toEqual(before.party)
    expect(loaded.money).toBe(before.money)
    expect(loaded.totalDefeats).toBe(before.totalDefeats)
    expect(loaded.currentStageId).toBe(before.currentStageId)
  })

  test('잘못된 값이 들어간 저장 데이터를 보정', () => {
    const game = useGameStore()
    game.$patch({
      currentStageId: '999-999',
      money: NaN,
      auto: true,
      autoUnlocked: false,
      evBreaks: -3,
      totalDefeats: -1,
      party: Array.from({ length: PARTY_MAX + 2 }, () => starter('pidgey', ['tackle'])),
    })
    game.validate()
    expect(findStage(game.currentStageId)).not.toBeNull()
    expect(game.money).toBe(0)
    expect(game.auto).toBe(false)
    expect(game.evBreaks).toBe(0)
    expect(game.totalDefeats).toBe(0)
    expect(game.party.length).toBeLessThanOrEqual(PARTY_MAX)
  })

  test('지방을 작품별로 나누기 전(stageOrder 1) 저장 데이터 변환', () => {
    const game = useGameStore()
    game.$patch({ currentStageId: '1-3', clearedStages: ['1-1', '1-2'], unlockedRegions: [1, 2] })
    game.validate(1)
    expect(findStage(game.currentStageId)).not.toBeNull()
    for (const id of game.clearedStages) expect(findStage(id)).not.toBeNull()
    expect(game.unlockedRegions).toContain(1)
  })

  test('버전별 스테이지 분리 전(stageOrder 3) 저장 데이터 변환: 클리어 기록은 나뉜 스테이지 전부로', () => {
    const game = useGameStore()
    // 이전 순서: 1-1 1번도로, 1-2 22번도로, 1-3 22번도로 (수상)
    game.$patch({ currentStageId: '1-2', clearedStages: ['1-1'], unlockedRegions: [1, 2] })
    game.validate(3)
    const kanto = REGIONS[0]!.stages
    const named = (name: string) => kanto.find((s) => s.name === name)!.id
    expect(game.clearedStages).toEqual([named('1번도로 (적·청)'), named('1번도로 (피카츄)')])
    expect(game.currentStageId).toBe(named('22번도로 (적)'))
    expect(game.unlockedRegions).toEqual([1, 2])
  })
})

describe('버전별 스테이지', () => {
  const kanto = () => REGIONS[0]!
  const named = (name: string) => kanto().stages.find((s) => s.name === name)!

  test('출현 포켓몬 구성이 같은 스테이지는 하나만 클리어하면 다음 장소가 열림', () => {
    const game = useGameStore()
    game.validate()
    game.clearedStages.push(named('1번도로 (적·청)').id)
    expect(game.stageDone(named('1번도로 (피카츄)'), kanto())).toBe(true)
    expect(game.stageUnlocked(named('22번도로 (적)').id)).toBe(true)
  })

  test('출현 포켓몬 구성이 다른 스테이지는 각각 클리어해야 함', () => {
    const game = useGameStore()
    game.validate()
    game.clearedStages.push(named('1번도로 (적·청)').id, named('22번도로 (적)').id)
    // 22번도로 (적)·(청) 은 구성이 같고, (피카츄) 는 다름
    expect(game.stageUnlocked(named('22번도로 (피카츄)').id)).toBe(true)
    expect(game.stageDone(named('22번도로 (피카츄)'), kanto())).toBe(false)
    expect(game.stageUnlocked(named('2번도로 (적)').id)).toBe(false)
  })

  test('피카츄판 스테이지는 피카츄판 기술 배치(vg)로, 적·청과 따로', () => {
    for (const s of kanto().stages) {
      const v = s.encounters!.versions!
      expect(v.includes('yellow') && v.length > 1, s.name).toBe(false)
      expect(s.encounters!.vg, s.name).toBe(v.includes('yellow') ? 'yellow' : 'red-blue')
    }
  })

  test('층·구역과 조우 방법(박치기·바위깨기)은 별도 스테이지', () => {
    expect(named('달맞이산 B1F (적·청)').place).toBe('달맞이산')
    const johto = REGIONS.find((r) => r.key === 'johto-gs')!
    const headbutt = johto.stages.find((s) => s.name === '29번도로 (박치기)')!
    const walk = johto.stages.find((s) => s.name === '29번도로')!
    expect(headbutt.base).toBe('29번도로')
    expect(headbutt.encounters).not.toEqual(walk.encounters)
  })

  test('stageOrder 4 저장 데이터 변환: 같은 장소에서 나뉜 스테이지들로', () => {
    const game = useGameStore()
    // stageOrder 4 순서: 1-1 1번도로 (적·청), 1-2 1번도로 (피카츄), 1-3 22번도로 (적)
    game.$patch({ currentStageId: '1-3', clearedStages: ['1-1'], unlockedRegions: [1] })
    game.validate(4)
    expect(game.clearedStages).toEqual([named('1번도로 (적·청)').id, named('1번도로 (피카츄)').id])
    expect(findStage(game.currentStageId)?.stage.base).toBe('22번도로')
  })
})

describe('상점', () => {
  test('돈이 있으면 구매, 없으면 실패', () => {
    const game = useGameStore()
    game.validate()
    game.perks.push('remoteShop:buy') // 원격 구매: 상점에 가지 않고 삼
    game.money = 250
    expect(game.buyItem('potion')).toBe(true)
    expect(game.items.potion).toBe(1)
    expect(game.money).toBe(50)
    expect(game.buyItem('potion')).toBe(false)
    expect(game.money).toBe(50)
  })

  test('원격 구매가 없으면 마을 상점에 도착해 있을 때만 사고팖', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    game.money = 10000
    game.items.nugget = 1
    expect(game.buyItem('potion')).toBe(false)
    expect(game.sellItem('nugget')).toBe(false)
    expect(game.goShop()).toBe(true)
    // 가는 중에는 아직 못 삼
    expect(game.buyItem('potion')).toBe(false)
    run(game, 6000)
    expect(game.townVisit?.arrived).toBe(true)
    expect(game.buyItem('potion')).toBe(true)
    expect(game.sellItem('nugget')).toBe(true)
    const back = game.townVisit!.returnTo
    game.leaveTown()
    expect(game.townVisit).toBeNull()
    expect(game.currentStageId).toBe(back)
    expect(game.buyItem('potion')).toBe(false)
  })

  test('이름이 바뀐 마을에 있는 채로 저장한 데이터는 지금 이름으로 이어짐', () => {
    const names = REGIONS.flatMap((r) => townsOf(r).map((t) => t.name))
    for (const [old, now] of Object.entries(TOWN_RENAMES)) {
      expect(names, old).not.toContain(old)
      expect(names, now).toContain(now)
    }
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    const region = REGIONS.find((r) => r.key === 'hoenn-rs')!
    game.townVisit = { region: region.id, town: '금탄시티', arriveAt: 0, total: 0, arrived: true, returnTo: region.stages[0]!.id, fly: false, auto: false, room: 'out' }
    game.validate()
    expect(game.townVisit?.town).toBe('금탄도시')
  })

  test('원격 구매는 프렌들리숍 안에서 사고, 사면 어디서나 삼', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    game.money = 20000
    expect(game.buyPerk('remoteShop:buy')).toBe(false)
    expect(game.goShop()).toBe(true)
    run(game, 6000)
    expect(game.buyPerk('remoteShop:buy')).toBe(true)
    game.leaveTown()
    expect(game.buyItem('potion')).toBe(true)
  })

  test('자동 사용: 원격 구매가 없으면 사지 않고, 자동 상점 방문이 켜져 있으면 상점에 가서 사 옴', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    game.party[0]!.status = 'psn'
    game.perks.push('autoUse:status')
    game.autoUse.status = true
    game.auto = true
    game.money = 10000
    // 자동 상점 방문 꺼짐: 아무것도 안 하고 돈도 그대로
    expect(game.autoUseItem()).toBe(false)
    expect(game.autoShopForNeeds()).toBe(false)
    expect(game.money).toBe(10000)
    // 켜짐: 떨어진 아이템을 적어 두고 상점에 감 → 도착하면 정해진 개수만큼 사고 돌아옴
    game.autoShop = true
    game.autoShopCount = 5
    expect(game.autoUseItem()).toBe(false)
    expect(game.shopNeeds).toEqual(['pecha-berry'])
    expect(game.autoShopForNeeds()).toBe(true)
    expect(game.townVisit?.auto).toBe(true)
    run(game, 6000)
    expect(game.townVisit).toBeNull()
    expect(game.money).toBe(10000 - 5 * 100)
    expect(game.shopNeeds).toEqual([])
    // 돌아온 뒤 게임 루프가 가진 것을 바로 씀 (상점 밖에서도)
    expect(game.items['pecha-berry']).toBe(4)
    expect(game.party[0]!.status).toBeFalsy()
  })
})

describe('마을', () => {
  test('중요한 도구 받는 곳(마을·장소)과 잠금 조건 스테이지가 모두 그 지방에 있음', () => {
    for (const [key, gifts] of Object.entries(KEY_ITEM_GIFTS)) {
      const region = REGIONS.find((r) => r.key === key)!
      expect(region, key).toBeTruthy()
      for (const g of gifts) {
        if (g.town) expect(townsOf(region).some((t) => t.name === g.town), `${key} ${g.town}`).toBe(true)
        else expect(region.stages.some((s) => s.place.replace(/번수로$/, '번도로') === g.stage), `${key} ${g.stage}`).toBe(true)
        expect(region.stages.some((s) => s.name === g.gate || s.base === g.gate), `${key} gate ${g.gate}`).toBe(true)
      }
    }
  })

  test('모든 마을이 스테이지 목록에 들어갈 자리를 찾음', () => {
    for (const r of REGIONS) townsOf(r)
    expect(MISSING_TOWNS).toEqual([])
    const kanto = REGIONS.find((r) => r.key === 'kanto-rby')!
    expect(townsOf(kanto)[0]).toMatchObject({ name: '태초마을', at: 0, home: true, center: false })
  })

  test('파이어레드·리프그린 일곱섬 마을은 1~3섬이 석영고원 앞, 4~7섬이 뒤', () => {
    const frlg = REGIONS.find((r) => r.key === 'kanto-frlg')!
    const names = townsOf(frlg).map((t) => t.name).filter((n) => /섬$|석영고원|홍련마을/.test(n))
    expect(names).toEqual(['홍련마을', '1섬', '2섬', '3섬', '석영고원', '4섬', '5섬', '6섬', '7섬'])
    const ats = townsOf(frlg).map((t) => t.at)
    expect([...ats].sort((a, b) => a - b)).toEqual(ats)
  })

  test('앞 스테이지를 지나야 마을에 갈 수 있음', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    const kanto = REGIONS[0]!
    const [pallet, viridian] = townsOf(kanto)
    expect(game.townOpen(kanto, pallet!)).toBe(true)
    expect(game.townOpen(kanto, viridian!)).toBe(false)
    expect(game.goTown(kanto.id, viridian!.name)).toBe(false)
    for (const s of kanto.stages.slice(0, viridian!.at)) game.clearedStages.push(s.id)
    expect(game.townOpen(kanto, viridian!)).toBe(true)
  })

  test('마을에 가서 센터에서 회복하고, 상점 안에서만 사고팔고, 나가면 원래 스테이지로', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    game.money = 20000
    const m = game.party[0]!
    m.hp = 1
    m.status = 'psn'
    const before = game.currentStageId
    expect(game.goTown(1, '태초마을')).toBe(true)
    expect(game.townVisit?.arrived).toBe(false)
    run(game, 6000)
    expect(game.townVisit?.arrived).toBe(true)
    // 태초마을: 상점 없음, 집에서 회복
    expect(game.enterRoom('mart')).toBe(false)
    expect(game.enterRoom('center')).toBe(true)
    expect(game.healAtCenter()).toBe(true)
    run(game, 3000)
    expect(m.hp).toBeNull()
    expect(m.status).toBeFalsy()
    game.enterRoom('out')
    game.leaveTown()
    expect(game.townVisit).toBeNull()
    expect(game.currentStageId).toBe(before)

    // 상점이 있는 마을: 바깥에서는 못 사고, 상점 안에서는 삼
    const kanto = REGIONS[0]!
    const viridian = townsOf(kanto)[1]!
    for (const s of kanto.stages.slice(0, viridian.at)) game.clearedStages.push(s.id)
    expect(game.goTown(1, viridian.name)).toBe(true)
    run(game, 6000)
    expect(game.buyItem('potion')).toBe(false)
    expect(game.enterRoom('mart')).toBe(true)
    expect(game.buyItem('potion')).toBe(true)
    // 원격 구매는 상점 안에서 삼
    expect(game.buyPerk('remoteShop:buy')).toBe(true)
    game.leaveTown()
    expect(game.buyItem('potion')).toBe(true)
  })
})

describe('비전 기술 잠금 · 기술머신 판매', () => {
  test('데이터: 잠금 장소가 그 지방에 있고, 잠금에 쓰는 비전 기술은 그 지방에서 받을 수 있음', () => {
    for (const [key, gates] of Object.entries(FIELD_GATES)) {
      const region = REGIONS.find((r) => r.key === key)!
      for (const g of gates) expect(region.stages.some((s) => s.place === g.place), `${key} ${g.place}`).toBe(true)
      for (const g of gates)
        for (const mv of g.moves) expect(KEY_ITEM_GIFTS[key]?.some((x) => x.move === mv || x.item === rideFor(key, mv)), `${key} ${g.place} ${mv}`).toBe(true)
    }
    // 비전머신 아이템이 실제로 그 기술을 가르침
    for (const gifts of Object.values(KEY_ITEM_GIFTS))
      for (const g of gifts) if (g.move) expect(dexData.value!.items[g.item]?.move, g.item).toBe(g.move)
    for (const r of REGIONS) expect(REGION_VGS[r.key], r.key).toBeDefined()
  })

  test('풀베기가 없으면 9번도로에 못 감 / 필수가 아닌 곳은 진행을 막지 않음', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    const kanto = REGIONS.find((r) => r.key === 'kanto-rby')!
    const i9 = kanto.stages.findIndex((s) => s.place === '9번도로')
    game.clearedStages.push(...kanto.stages.slice(0, i9).map((s) => s.id))
    const r9 = kanto.stages[i9]!
    expect(game.fieldMissing(r9.id)).toEqual(['cut'])
    expect(game.stageUnlocked(r9.id)).toBe(false)
    game.party[0]!.moves.push('cut')
    expect(game.fieldMissing(r9.id)).toEqual([])
    expect(game.stageUnlocked(r9.id)).toBe(true)

    // 성도 절구산(파도타기, 필수 아님): 잠겨 있어도 43번도로는 열림
    const johto = REGIONS.find((r) => r.key === 'johto-c')!
    const iMortar = johto.stages.findIndex((s) => s.place === '절구산')
    const i43 = johto.stages.findIndex((s) => s.place === '43번도로')
    game.unlockedRegions.push(johto.id)
    game.clearedStages.push(...johto.stages.slice(0, iMortar).map((s) => s.id))
    expect(game.stageUnlocked(johto.stages[iMortar]!.id)).toBe(false)
    expect(game.optionalLocked(johto.stages[iMortar]!.id)).toBe(true)
    expect(johto.stages.slice(iMortar, i43).every((s) => s.place === '절구산' || s.kind === 'water')).toBe(true)
    expect(game.stageUnlocked(johto.stages[i43]!.id)).toBe(true)
  })

  test('박치기·바위깨기 스테이지: 그 기술을 쓸 수 있는 포켓몬이 도감에 있어야 이동, 진행은 막지 않음', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    game.caught = ['magikarp']
    const johto = REGIONS.find((r) => r.key === 'johto-gs')!
    game.unlockedRegions.push(johto.id)
    const i = johto.stages.findIndex((s) => s.name === '29번도로 (박치기)')
    const tree = johto.stages[i]!
    expect(tree.method).toBe('headbutt')
    expect(johto.stages.filter((s) => s.method === 'headbutt').length).toBeGreaterThan(0)
    game.clearedStages.push(...johto.stages.slice(0, i).map((s) => s.id))
    expect(game.methodLocked(tree.id)).toBe(true)
    expect(game.stageUnlocked(tree.id)).toBe(false)
    expect(game.optionalLocked(tree.id)).toBe(true)
    // 박치기 스테이지를 건너뛰고 다음 일반 스테이지는 열림
    const next = johto.stages.slice(i + 1).find((s) => s.kind === 'land' && !s.method)!
    expect(johto.stages.slice(i, johto.stages.indexOf(next)).every((s) => s.kind === 'water' || !!s.method)).toBe(true)
    expect(game.stageUnlocked(next.id)).toBe(true)
    // 박치기를 배울 수 있는 꼬마돌을 잡으면 열림 (바위깨기 스테이지는 따로)
    game.caught.push('geodude')
    expect(game.stageUnlocked(tree.id)).toBe(true)
    expect(game.fieldEncounterMethods.has('rock-smash')).toBe(true)
    game.caught = ['magikarp', 'pidgey']
    expect(game.fieldEncounterMethods.has('rock-smash')).toBe(false)
    const hoenn = REGIONS.find((r) => r.key === 'hoenn-rs')!
    expect(hoenn.stages.find((s) => s.name === '111번도로 (바위깨기)')?.method).toBe('rock-smash')
  })

  test('기술머신: 얻는 곳에 가면 그것만, 리그를 제패하면 그 지방 것을 모두 상점에서 팔고, 비전머신은 팔지 않고 원작 위치에서 받음', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    game.money = 1_000_000
    game.perks.push('remoteShop:buy')
    expect(game.machineMovesAvailable.has('thunderbolt')).toBe(false)
    expect(game.buyItem('hm01')).toBe(false)

    // 달맞이산에 가면 메가톤펀치, 무지개시티에 가면 백화점·게임코너의 기술머신 (체육관 보상인 10만볼트는 아직)
    expect(game.machineMovesAvailable.size).toBe(0)
    const kanto = REGIONS[0]!
    const clearTo = (place: string) => {
      for (const s of kanto.stages.slice(0, kanto.stages.findIndex((x) => x.place === place))) if (!game.clearedStages.includes(s.id)) game.clearedStages.push(s.id)
    }
    clearTo('달맞이산')
    expect(game.machineMovesAvailable.has('mega-punch')).toBe(true)
    expect(game.machineMovesAvailable.has('rock-slide')).toBe(false)
    clearTo('포켓몬타워')
    expect(game.machineMovesAvailable.has('rock-slide')).toBe(true)
    expect(game.machineMovesAvailable.has('thunderbolt')).toBe(false)

    // 관동 리그 제패 → 적·녹·청·피카츄의 기술머신 전부 (비전머신 제외)
    game.leagueCleared.push('kanto-rby')
    expect(game.machineMovesAvailable.has('thunderbolt')).toBe(true)
    expect(game.machineMovesAvailable.has('cut')).toBe(false)
    expect(game.machineMovesAvailable.has('surf')).toBe(false)
    expect(game.machineMovesAvailable.has('shadow-ball')).toBe(false) // 3세대 기술머신
    expect(game.buyItem('hm01')).toBe(false)

    // 갈색시티의 S.S.안느호 선장에게 비전머신 풀베기를 받음
    expect(getRod(game, 'hm01')).toBe(true)
    expect(game.items.hm01).toBe(1)
    expect(game.hasKeyItem('hm01')).toBe(true)
    expect(getRod(game, 'hm01')).toBe(false)
  })
})

describe('낚싯대', () => {
  // 관동(적·녹·청·피카츄) 22번도로 (수상, 적·청): 파도타기 출현 없음, 낚싯대별 출현표만 있음
  const waterStage = () => REGIONS[0]!.stages.find((s) => s.name === '22번도로 (수상, 적·청)')!

  test('낚싯대마다 출현표가 다르고, 고른 낚싯대로만 낚임', () => {
    const game = useGameStore()
    game.validate()
    const stage = waterStage()
    expect(game.stageEncounters(stage)).toBeNull()
    expect(game.waterLocked(stage.id)).toBe(true)

    // 받는 곳(갈색시티)에 없으면 못 받음
    expect(game.receiveGift('kanto-rby', KEY_ITEM_GIFTS['kanto-rby']!.find((g) => g.item === 'old-rod')!)).toBe(false)
    expect(getRod(game, 'old-rod')).toBe(true)
    expect(game.rod).toBe('old-rod')
    expect(game.waterLocked(stage.id)).toBe(false)
    const old = game.stageEncounters(stage)!
    expect('all' in old && old.all.map((e) => e.p)).toEqual(['magikarp'])

    expect(getRod(game, 'super-rod')).toBe(true)
    expect(game.rod).toBe('super-rod') // 더 좋은 낚싯대를 받으면 바로 씀
    const sup = game.stageEncounters(stage)!
    expect('all' in sup && sup.all.map((e) => e.p)).not.toContain('magikarp')

    // 낮은 낚싯대를 나중에 받아도 지금 쓰는 낚싯대는 그대로, 직접 고를 수 있음
    expect(getRod(game, 'good-rod')).toBe(true)
    expect(game.rod).toBe('super-rod')
    game.selectRod('old-rod')
    expect(game.rod).toBe('old-rod')
    expect(getRod(game, 'old-rod')).toBe(false)
  })

  test('자전거: 받는 곳(블루시티)에서 받으면 스테이지 이동 시간이 10초 → 5초', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    const kanto = REGIONS.find((r) => r.key === 'kanto-rby')!
    const first = kanto.stages[0]!
    game.clearedStages.push(first.id)
    const second = kanto.stages.find((s) => s.id !== first.id && game.stageUnlocked(s.id))!
    game.currentStageId = first.id
    game.moveTo(second.id)
    expect(game.travel!.arriveAt - Date.now()).toBe(10_000)
    game.travel = null

    expect(game.receiveGift('kanto-rby', KEY_ITEM_GIFTS['kanto-rby']!.find((g) => g.item === 'bicycle')!)).toBe(false)
    expect(getRod(game, 'bicycle')).toBe(true)
    expect(game.bike).toBe(true)
    expect(getRod(game, 'bicycle')).toBe(false) // 이미 있음
    game.currentStageId = first.id
    game.moveTo(second.id)
    expect(game.travel!.arriveAt - Date.now()).toBe(5_000)
  })

  test('파도타기 + 낚싯대 = 두 출현표를 반반 섞음', () => {
    const game = useGameStore()
    game.validate()
    const stage = REGIONS[0]!.stages.find((s) => s.encounters?.methods?.surf && s.encounters.methods['old-rod'])!
    game.chooseStarter(starter('squirtle', ['surf']))
    const surf = game.stageEncounters(stage)!
    game.money = 1000
    getRod(game, 'old-rod')
    const both = game.stageEncounters(stage)!
    const sum = (set: typeof both) => ('all' in set ? set.all : set.day).reduce((a, e) => a + e.rate, 0)
    expect(sum(both)).toBeCloseTo(100, 0)
    const rateOf = (set: typeof both, p: string) => ('all' in set ? set.all : set.day).find((e) => e.p === p)?.rate ?? 0
    const top = ('all' in surf ? surf.all : surf.day)[0]!
    expect(rateOf(both, top.p)).toBeLessThan(top.rate)
    expect(rateOf(both, 'magikarp')).toBeGreaterThan(0)
  })

  test('낚싯대가 한 종류였던 저장 데이터 → 좋은낚싯대', () => {
    const game = useGameStore()
    game.$patch({ rodOwned: true } as never)
    game.validate()
    expect(game.rods).toEqual(['good-rod'])
    expect(game.rod).toBe('good-rod')
    expect((game.$state as unknown as Record<string, unknown>).rodOwned).toBeUndefined()
  })
})

describe('지닌 도구 여러 개', () => {
  test('종류·개수 한도 안에서만 지니고, 강화상점에서 한도를 늘림', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    game.items = { leftovers: 5, 'choice-band': 2 }
    expect(game.giveHeld(0, 'leftovers')).toBe(true)
    expect(game.giveHeld(0, 'leftovers')).toBe(false) // 같은 도구 1개까지
    expect(game.giveHeld(0, 'choice-band')).toBe(false) // 1종류까지
    game.money = 1_000_000
    expect(game.buyHeldKind(0)).toBe(true)
    expect(game.buyHeldStack(0)).toBe(true)
    expect(game.giveHeld(0, 'choice-band')).toBe(true)
    expect(game.giveHeld(0, 'leftovers')).toBe(true)
    expect(game.party[0]!.held).toEqual({ leftovers: 2, 'choice-band': 1 })
    expect(game.items.leftovers).toBe(3)
    game.takeHeld(0, 'leftovers', 1)
    expect(game.party[0]!.held!.leftovers).toBe(1)
    expect(game.items.leftovers).toBe(4)
    game.takeAllHeld(0)
    expect(game.party[0]!.held).toEqual({})
    expect(game.items).toEqual({ leftovers: 5, 'choice-band': 2 })
  })

  test('지닌 도구와 한도는 파티 슬롯에 묶임', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    for (const sp of ['squirtle', 'bulbasaur', 'pidgey', 'rattata', 'caterpie']) game.party.push({ ...starter(sp), held: {}, hp: null })
    game.money = 10_000_000
    expect(game.buyHeldKind(1)).toBe(true)
    expect(game.buyHeldKind(5)).toBe(true)
    expect(game.slotHeldKinds).toEqual([0, 1, 0, 0, 0, 1])
    game.items = { leftovers: 3, 'choice-band': 2 }
    expect(game.giveHeld(0, 'leftovers')).toBe(true)
    expect(game.giveHeld(1, 'choice-band')).toBe(true)
    expect(game.giveHeld(1, 'leftovers')).toBe(true) // 2번 슬롯은 2종류
    // 맨 앞 교체: 도구는 슬롯에 남음
    expect(game.setLead(1)).toBe(true)
    expect(game.party[0]!.species).toBe('squirtle')
    expect(game.party[0]!.held).toEqual({ leftovers: 1 })
    expect(game.party[1]!.held).toEqual({ 'choice-band': 1, leftovers: 1 })
    // 도감으로 보내면 뒤 포켓몬이 앞으로 당겨져 그 슬롯의 도구를 지니고, 빈 슬롯(6번)에 도구가 남음
    expect(game.giveHeld(5, 'leftovers')).toBe(true)
    game.party[2]!.held = { leftovers: 1 }
    game.items.leftovers = 0
    expect(game.sendToDex(2)).toBe(true)
    expect(game.party.map((m) => m.held)).toEqual([{ leftovers: 1 }, { 'choice-band': 1, leftovers: 1 }, { leftovers: 1 }, {}, {}])
    expect(game.slotHeldSpare[5]?.held).toEqual({ leftovers: 1 })
    expect(game.items.leftovers).toBe(0)
    // 새 포켓몬이 들어오면 빈 슬롯의 도구를 지님
    game.recordToDex({ ...starter('bulbasaur') })
    const r = game.dexRecords.bulbasaur!
    expect(
      game.summonFromDex('bulbasaur', {
        nature: r.natures[0]!,
        ability: r.abilities[0]!,
        level: 5,
        friendship: r.friendshipMin,
        ivs: r.ivMin,
        evs: r.evMin,
        moves: [],
      }),
    ).toBe(true)
    expect(game.party[5]!.held).toEqual({ leftovers: 1 })
    expect(game.slotHeldSpare[5]).toBeFalsy()
    // 한도는 들어온 포켓몬과 무관하게 6번 슬롯의 한도 (2종류)
    game.items = { 'choice-band': 2 }
    expect(game.giveHeld(5, 'choice-band')).toBe(true)
    expect(game.giveHeld(5, 'choice-band')).toBe(false)
  })

  test('이전 저장 데이터: 포켓몬별 한도 강화는 가장 높은 값부터 슬롯에, 파티 슬롯 도구는 환불', () => {
    const game = useGameStore()
    game.$patch({
      money: 0,
      party: [
        { ...starter(), heldKinds: 1, held: { leftovers: 2, 'choice-band': 1, 'life-orb': 1 } },
        { ...starter('squirtle'), heldKinds: 5, heldStack: 2, held: {} },
      ],
      dexRecords: { bulbasaur: { heldKinds: 3, heldStack: 1 } },
      perks: ['heldSlot:bind'] as never,
      slotHeldCap: '6x3',
      slotHeldSpare: [null, null, { held: { 'life-orb': 1 } }],
    } as never)
    game.validate()
    expect(game.slotHeldKinds).toEqual([5, 3, 1, 0, 0, 0])
    expect(game.slotHeldStack).toEqual([2, 1, 0, 0, 0, 0])
    expect(game.perks).not.toContain('heldSlot:bind')
    expect(game.money).toBe(1_000_000)
    expect(game.party[0]!.held).toEqual({ leftovers: 2, 'choice-band': 1, 'life-orb': 1 })
    expect('heldKinds' in game.party[1]!).toBe(false)
    expect(game.slotHeldSpare[2]?.held).toEqual({ 'life-orb': 1 })
  })

  test('슬롯 한도를 넘는 도구는 가방으로', () => {
    const game = useGameStore()
    game.$patch({ party: [{ ...starter(), held: { leftovers: 2, 'choice-band': 1 } }] })
    game.validate()
    expect(game.party[0]!.held).toEqual({ leftovers: 1 })
    expect(game.items).toEqual({ leftovers: 1, 'choice-band': 1 })
  })

  test('써서 사라진 도구는 가방에 있는 만큼 다시 지님', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    const m = game.party[0]!
    game.slotHeldStack[0] = 2
    m.held = { 'sitrus-berry': 3 }
    m.heldSpent = { 'sitrus-berry': 2 }
    game.items = { 'sitrus-berry': 1 }
    game.refillHeld()
    expect(m.held).toEqual({ 'sitrus-berry': 2 })
    expect(m.heldSpent).toBeUndefined()
    expect(game.items['sitrus-berry']).toBeUndefined()
  })

  test('이전 저장 데이터(지닌 도구 하나) 변환', () => {
    const game = useGameStore()
    game.$patch({ party: [{ ...starter(), heldItem: 'leftovers', heldSpent: true } as unknown as PartyMember] })
    game.validate()
    expect(game.party[0]!.held).toEqual({ leftovers: 1 })
    expect(game.party[0]!.heldSpent).toEqual({ leftovers: 1 })
    expect('heldItem' in game.party[0]!).toBe(false)
  })
})

describe('상대 PP', () => {
  const wild = (moves: string[]) => ({
    species: 'rattata',
    level: 50,
    nature: 'hardy',
    ivs: [31, 31, 31, 31, 31, 31],
    hp: null,
    moves,
  })

  test('PP 소모가 시작되면 상대도 기술을 쓸 때마다 PP가 줄어듦', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter({ ...starter('snorlax', ['splash']), level: 100 })
    game.clearedStages.push('1-1')
    game.startBattle(wild(['tackle']))
    game.resolveTurn('splash')
    expect(game.enemy?.pp?.tackle).toBe(34)
  })

  test('상대 기술 PP가 모두 0이면 발버둥', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter({ ...starter('snorlax', ['splash']), level: 100 })
    game.clearedStages.push('1-1')
    game.startBattle({ ...wild(['tackle']), pp: { tackle: 0 } })
    game.resolveTurn('splash')
    expect(game.enemy?.pp?.tackle).toBe(0)
    // 발버둥 반동 (최대 HP의 1/4)
    expect(game.enemy!.hp).toBeLessThan(maxHpOf(game.enemyBattler()!))
  })

  test('PP 소모 시작 전에는 상대 PP도 줄지 않음', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter({ ...starter('snorlax', ['splash']), level: 100 })
    game.startBattle(wild(['tackle']))
    game.resolveTurn('splash')
    expect(game.enemy?.pp?.tackle).toBeUndefined()
  })
})

describe('체력 자동 회복 (전투 중·전투 후)', () => {
  test('이전 저장 데이터: 하나였던 기능을 전투 중·후 둘 다로, 기준도 둘 다에', () => {
    const game = useGameStore()
    game.perks = ['autoUse:heal']
    game.autoUse = { heal: true }
    ;(game.$state as unknown as Record<string, unknown>).autoHealAt = 75
    game.validate()
    expect(game.perks).toContain('autoUse:healAfter')
    expect(game.autoUse.healAfter).toBe(true)
    expect(game.autoHeal).toEqual({ heal: { start: 75, target: 100 }, healAfter: { start: 75, target: 100 } })
    expect('autoHealAt' in game.$state).toBe(false)
  })

  test('목표는 시작 기준 아래로 내려가지 않음', () => {
    const game = useGameStore()
    game.setAutoHeal('heal', 'target', 30)
    expect(game.autoHeal.heal).toEqual({ start: 30, target: 30 })
    game.setAutoHeal('heal', 'start', 80)
    expect(game.autoHeal.heal).toEqual({ start: 80, target: 80 })
  })

  test('전투 후: 목표까지 돈이 가장 적게 드는 조합을 사서 한꺼번에 씀', () => {
    const game = useGameStore()
    game.validate()
    game.perks.push('remoteShop:buy') // 원격 구매: 상점에 가지 않고 삼
    game.chooseStarter(starter())
    const m = game.party[0]!
    const max = maxHpOf({ species: m.species, level: m.level, ivs: m.ivs!, evs: m.evs!, nature: m.nature })
    m.hp = 1
    game.perks.push('autoUse:healAfter')
    game.autoUse.healAfter = true
    game.money = 100000
    expect(game.autoUseItem()).toBe(true)
    expect(m.hp ?? max).toBe(max)
    expect(game.money).toBeLessThan(100000)
  })

  test('전투 후 기능만 있으면 전투 중에는 쓰지 않음 (기능이 꺼진 쪽은 무시)', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    game.party[0]!.hp = 1
    game.items.potion = 5
    game.perks.push('autoUse:heal')
    game.autoUse.heal = true
    // 전투 밖: 전투 후 기능이 없으므로 쓰지 않음
    expect(game.autoUseItem()).toBe(false)
    expect(game.items.potion).toBe(5)
  })
})

describe('자동 사용에 합쳐진 자동 구매', () => {
  test('이전 저장 데이터: 자동 구매 기능은 모두 없애고 산 값을 돌려줌', () => {
    const game = useGameStore()
    const st = game.$state as unknown as Record<string, unknown>
    game.perks.push('autoUse:ball')
    ;(game.perks as string[]).push('autoBuy:heal', 'autoBuy:pp', 'autoBuy:status', 'autoBuy:ball')
    st.autoBuy = { heal: true, status: true, ball: true }
    st.autoBuyItem = { ball: 'great-ball', status: 'full-heal' }
    game.money = 0
    game.validate()
    expect(game.perks).toEqual(['autoUse:ball'])
    expect(game.money).toBe(20000)
    expect(st.autoBuy).toBeUndefined()
    expect(st.autoBuyItem).toBeUndefined()
  })

  const ballOpt = (id: string, mult: number, chance: number, price: number, owned = 0) => ({
    id,
    mult,
    chance,
    price,
    owned,
    buyable: true,
  })
  test('몬스터볼 고르기: 보정 배율이 기준 이상인 볼 중 한 마리 잡는 데 드는 돈이 가장 적은 것', () => {
    const opts = [ballOpt('poke', 1, 0.3, 200), ballOpt('great', 1.5, 0.5, 600), ballOpt('ultra', 2, 0.8, 800)]
    expect(pickAutoBall(opts, 1)).toBe('poke') // 200/0.3 < 600/0.5 < 800/0.8
    expect(pickAutoBall(opts, 1.5)).toBe('ultra') // 800/0.8 = 1000 < 600/0.5 = 1200
    // 가진 볼은 공짜
    expect(pickAutoBall([...opts.slice(0, 2), ballOpt('ultra', 2, 0.8, 800, 1)], 1)).toBe('ultra')
    // 기준에 닿는 볼이 없으면 배율이 가장 높은 것
    expect(pickAutoBall(opts, 3)).toBe('ultra')
    // 포획률이 낮은 상대라도 배율 기준은 만족함
    expect(pickAutoBall([ballOpt('poke', 1, 0.01, 200), ballOpt('great', 1.5, 0.02, 600)], 1.5)).toBe('great')
    // 살 수도 없고 가진 것도 없으면 null
    expect(pickAutoBall([{ ...ballOpt('poke', 1, 0.3, 200), buyable: false }], 1)).toBeNull()
  })

  test('몬스터볼 후보 목록: 기준 이상인 볼만 가성비 순, 없으면 배율 순', () => {
    const opts = [ballOpt('poke', 1, 0.3, 200), ballOpt('great', 1.5, 0.5, 600), ballOpt('ultra', 2, 0.8, 800)]
    expect(rankAutoBalls(opts, 1.5).map((o) => o.id)).toEqual(['ultra', 'great'])
    expect(rankAutoBalls(opts, 3).map((o) => o.id)).toEqual(['ultra', 'great', 'poke'])
  })

  test('몬스터볼: 도감에 없는 야생 포켓몬에게 가진 볼을 먼저, 없으면 사서 던짐', () => {
    const game = useGameStore()
    game.validate()
    game.perks.push('remoteShop:buy') // 원격 구매: 상점에 가지 않고 삼
    game.chooseStarter({ ...starter('snorlax', ['splash']), level: 100 })
    game.perks.push('autoUse:ball')
    game.autoUse.ball = true
    game.setAutoBall(1)
    game.money = 10000
    const wild = { species: 'rattata', level: 50, nature: 'hardy', ivs: [31, 31, 31, 31, 31, 31], hp: null, moves: ['tackle'] }
    game.items['poke-ball'] = 1
    game.startBattle(wild)
    useBattleLogStore().readyAt = 0
    expect(game.autoUseItem()).toBe(true)
    expect(game.items['poke-ball'] ?? 0).toBe(0)
    expect(game.money).toBe(10000)
    // 가방에 볼이 없으면 가장 가성비 좋은 볼(몬스터볼·프레셔스볼 200원)을 사서 던짐
    // (첫 볼로 잡혔을 수도 있으므로 도감·전투 상태를 되돌림)
    useBattleLogStore().pending = null
    game.enemy = null
    game.caught = []
    game.startBattle(wild)
    useBattleLogStore().readyAt = 0
    expect(game.autoUseItem()).toBe(true)
    expect(game.money).toBe(10000 - 200)
  })

  test('상태이상: 가방에 없으면 고칠 수 있는 것 중 가장 싼 아이템을 사서 씀', () => {
    const game = useGameStore()
    game.validate()
    game.perks.push('remoteShop:buy') // 원격 구매: 상점에 가지 않고 삼
    game.chooseStarter(starter())
    game.clearedStages.push('1-1')
    const m = game.party[0]!
    m.status = 'psn'
    game.perks.push('autoUse:status')
    game.autoUse.status = true
    game.money = 10000
    expect(game.autoUseItem()).toBe(true)
    expect(m.status).toBeFalsy()
    expect(game.money).toBe(10000 - 100) // 복숭열매
  })

  test('상태이상: 가진 것이 있으면 사지 않고 씀', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    const m = game.party[0]!
    m.status = 'psn'
    game.items['full-heal'] = 1
    game.perks.push('autoUse:status')
    game.autoUse.status = true
    game.money = 10000
    expect(game.autoUseItem()).toBe(true)
    expect(m.status).toBeFalsy()
    expect(game.money).toBe(10000)
    expect(game.items['full-heal'] ?? 0).toBe(0)
  })

  test('PP: 가방에 없으면 가장 싼 아이템을 사서 씀', () => {
    const game = useGameStore()
    game.validate()
    game.perks.push('remoteShop:buy') // 원격 구매: 상점에 가지 않고 삼
    game.chooseStarter(starter())
    game.clearedStages.push('1-1')
    const m = game.party[0]!
    m.pp = { scratch: 0 }
    game.perks.push('autoUse:pp')
    game.autoUse.pp = true
    game.money = 10000
    expect(game.autoUseItem()).toBe(true)
    expect(game.money).toBe(10000 - 300) // 과사열매
    expect(m.pp.scratch).toBeGreaterThan(0)
  })
})

describe('기절 회복 자동 사용·구매 (전투 중·전투 후)', () => {
  const party3 = (game: ReturnType<typeof useGameStore>) => {
    game.validate()
    game.chooseStarter(starter())
    game.party.push(starter('bulbasaur'), starter('squirtle'))
  }

  test('이전 저장 데이터: 전투 후 기능도 주고, 고른 품목을 살 아이템으로, 자동 구매는 환불', () => {
    const game = useGameStore()
    ;(game.perks as string[]).push('autoUse:revive', 'autoBuy:revive')
    game.autoUse.revive = true
    ;(game.$state as unknown as Record<string, unknown>).autoBuyItem = { revive: 'max-revive' }
    game.money = 0
    game.validate()
    expect(game.perks).toEqual(['autoUse:revive', 'autoUse:reviveAfter'])
    expect(game.autoUse.reviveAfter).toBe(true)
    expect(game.autoRevive.revive.item).toBe('max-revive')
    expect(game.autoRevive.reviveAfter.item).toBe('max-revive')
    expect(game.money).toBe(5000)
  })

  test('새 저장 데이터: 전투 중 기능만 사면 전투 후 기능은 생기지 않음', () => {
    const game = useGameStore()
    game.validate()
    game.perks.push('autoUse:revive', 'autoUse:heal')
    game.validate()
    expect(game.perks).toEqual(['autoUse:revive', 'autoUse:heal'])
  })

  test('살 아이템으로 성스러운분은 고를 수 없음', () => {
    const game = useGameStore()
    game.setAutoRevive('revive', { item: 'sacred-ash' })
    expect(game.autoRevive.revive.item).toBe('revive')
    game.setAutoRevive('revive', { item: 'max-revive' })
    expect(game.autoRevive.revive.item).toBe('max-revive')
  })

  test('전투 후: 기절한 파티 포켓몬마다 가진 것 먼저, 없으면 고른 아이템을 사서', () => {
    const game = useGameStore()
    party3(game)
    game.perks.push('remoteShop:buy') // 원격 구매: 상점에 가지 않고 삼
    game.party[1]!.hp = 0
    game.party[2]!.hp = 0
    game.items['max-revive'] = 1
    game.perks.push('autoUse:reviveAfter')
    game.autoUse.reviveAfter = true
    game.money = 10000
    expect(game.autoUseItem()).toBe(true)
    expect(game.party[1]!.hp).not.toBe(0)
    expect(game.party[2]!.hp).not.toBe(0)
    expect(game.items['max-revive'] ?? 0).toBe(0)
    expect(game.money).toBe(10000 - 2000) // 기절 회복 1개 구매
  })

  test('전투 후: 기절한 수가 기준 이상이면 성스러운분을 사서 모두 살림', () => {
    const game = useGameStore()
    party3(game)
    game.perks.push('remoteShop:buy') // 원격 구매: 상점에 가지 않고 삼
    game.party[1]!.hp = 0
    game.party[2]!.hp = 0
    game.perks.push('autoUse:reviveAfter')
    game.autoUse.reviveAfter = true
    game.setAutoRevive('reviveAfter', { ashAt: 2 })
    game.money = 60000
    expect(game.autoUseItem()).toBe(true)
    expect(game.party.every((m) => m.hp !== 0)).toBe(true)
    expect(game.money).toBe(10000)
  })

  test('기준 미만이면 성스러운분을 쓰지 않음', () => {
    const game = useGameStore()
    party3(game)
    game.perks.push('remoteShop:buy') // 원격 구매: 상점에 가지 않고 삼
    game.party[1]!.hp = 0
    game.items['sacred-ash'] = 1
    game.perks.push('autoUse:reviveAfter')
    game.autoUse.reviveAfter = true
    game.setAutoRevive('reviveAfter', { ashAt: 2 })
    game.money = 10000
    expect(game.autoUseItem()).toBe(true)
    expect(game.items['sacred-ash']).toBe(1)
    expect(game.money).toBe(8000)
  })
})

describe('전투 후 파티 전체 회복·자동 센터 귀환', () => {
  const setup = () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    game.party.push(starter('bulbasaur'), starter('squirtle'))
    game.perks.push('autoUse:healAfter', 'autoUse:status', 'autoUse:pp')
    game.autoUse = { healAfter: true, status: true, pp: true }
    return game
  }

  test('파티 전체 기능은 기본 자동 사용을 산 뒤에만 살 수 있고, 사면 켜짐', () => {
    const game = useGameStore()
    game.validate()
    game.money = 100000
    expect(game.buyPerk('partyUse:status')).toBe(false)
    game.perks.push('autoUse:status')
    expect(game.buyPerk('partyUse:status')).toBe(true)
    expect(game.partyUse.status).toBe(true)
  })

  test('파티 전체 기능이 켜져 있으면 다른 파티 포켓몬의 상태이상도 고침 (기절한 포켓몬 제외)', () => {
    const game = setup()
    game.perks.push('remoteShop:buy') // 원격 구매: 상점에 가지 않고 삼
    game.party[1]!.status = 'psn'
    game.party[2]!.status = 'psn'
    game.party[2]!.hp = 0
    game.money = 10000
    // 파티 전체 기능 없음: 싸우는 포켓몬만
    expect(game.autoUseItem()).toBe(false)
    game.perks.push('partyUse:status')
    game.partyUse.status = true
    expect(game.autoUseItem()).toBe(true)
    expect(game.party[1]!.status).toBeFalsy()
    expect(game.party[2]!.status).toBe('psn')
    expect(game.autoUseItem()).toBe(false)
  })

  test('자동 센터 귀환은 파티 전체 기능 셋을 모두 산 뒤에만 살 수 있음', () => {
    const game = setup()
    game.money = 100000
    game.perks.push('partyUse:healAfter', 'partyUse:status')
    expect(game.buyPerk('autoCenter:cost')).toBe(false)
    game.perks.push('partyUse:pp')
    expect(game.buyPerk('autoCenter:cost')).toBe(true)
    expect(game.autoCenter).toBe(true)
  })

  test('회복 비용: 가진 아이템은 공짜, 파티 전체 기능이 켜진 쪽만 다른 포켓몬까지', () => {
    const game = setup()
    game.party[0]!.status = 'psn'
    game.party[1]!.status = 'psn'
    expect(game.recoverCost()).toBe(100) // 싸우는 포켓몬 복슝열매 1개
    game.items['pecha-berry'] = 1
    expect(game.recoverCost()).toBe(0)
    game.perks.push('partyUse:status')
    game.partyUse.status = true
    expect(game.recoverCost()).toBe(100) // 가진 1개는 싸우는 포켓몬, 1개는 사야 함
  })

  test('회복 비용이 기준 이상이거나 가진 돈보다 많으면 센터로, 아니면 아이템 사용', () => {
    const game = setup()
    game.perks.push('partyUse:healAfter', 'partyUse:status', 'partyUse:pp', 'autoCenter:cost')
    game.partyUse = { healAfter: true, status: true, pp: true }
    game.autoCenter = true
    game.auto = true
    for (const m of game.party) m.status = 'psn'
    game.money = 100000
    game.autoCenterCost = 1000
    expect(game.recoverCost()).toBe(300)
    expect(game.autoCenterForCost()).toBe(false)
    game.money = 200
    expect(game.autoCenterForCost()).toBe(true)
    expect(game.faint).not.toBeNull()
  })

  test('이전 저장 데이터: PP 자동 센터 귀환은 없애고 산 값을 돌려줌', () => {
    const game = useGameStore()
    ;(game.perks as string[]).push('autoCenter:pp')
    game.autoCenter = true
    ;(game.$state as unknown as Record<string, unknown>).autoCenterPriority = 'center'
    game.money = 0
    game.validate()
    expect(game.perks).toEqual([])
    expect(game.money).toBe(5000)
    expect(game.autoCenter).toBe(false)
    expect('autoCenterPriority' in game.$state).toBe(false)
  })
})

describe('도감 자동 보내기', () => {
  test('1번 칸을 뺀 최종 진화체 + 친밀도 최대 포켓몬만 전투 사이에 도감으로 보냄', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter({ ...starter('charizard'), friendship: 255 })
    game.party.push(
      { ...starter('blastoise'), friendship: 255 },
      { ...starter('venusaur'), friendship: 254 },
      { ...starter('charmeleon'), friendship: 255 },
      { ...starter('pikachu'), friendship: 255, held: { leftovers: 1 } },
    )
    game.money = 100000
    expect(game.buyPerk('autoDex:send')).toBe(true)
    expect(game.autoDex).toBe(true)
    // 피카츄는 라이츄로 진화할 수 있으므로 남음, 1번 칸 리자몽도 남음
    expect(game.party.map((m) => m.species)).toEqual(['charizard', 'venusaur', 'charmeleon', 'pikachu'])
    expect(game.dexRecords.blastoise?.friendshipMax).toBe(255)
    game.party[1]!.friendship = 255
    game.autoDex = false
    expect(game.autoSendToDex()).toBe(0)
    game.autoDex = true
    game.enemy = null
    run(game, 200)
    expect(game.party.map((m) => m.species)).toEqual(['charizard', 'charmeleon', 'pikachu'])
  })

  test('파티에서 자동 도감 체크를 푼 포켓몬은 보내지 않음', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter({ ...starter('charizard'), friendship: 255 })
    game.party.push({ ...starter('blastoise'), friendship: 255, keepFromAutoDex: true }, { ...starter('venusaur'), friendship: 255 })
    game.money = 100000
    expect(game.buyPerk('autoDex:send')).toBe(true)
    expect(game.party.map((m) => m.species)).toEqual(['charizard', 'blastoise'])
  })
})

describe('빈 기술칸 자동 채우기', () => {
  test('빈 칸은 지금 레벨까지 배우는 레벨업 기술 중 최근 것부터 채움', () => {
    const game = useGameStore()
    game.validate()
    game.totalDefeats = 15
    game.chooseStarter({ ...starter('charmander'), level: 20, moves: ['scratch'] })
    const m = game.party[0]!
    expect(game.slotsOf(m)).toBe(4)
    expect(m.moves.length).toBe(4)
    // 파이리 Lv.20 (1세대): 불꽃세례·째려보기·베어가르기가 빈 칸에 들어감
    expect(m.moves).toEqual(expect.arrayContaining(['ember', 'leer']))
    expect(m.moves[0]).toBe('scratch')
    expect(new Set(m.moves).size).toBe(m.moves.length)
  })
})

describe('도감 완성 후 전진', () => {
  test('몬스터볼 자동 사용을 산 뒤에만 살 수 있고, 꺼져 있으면 쓸 수 없음', () => {
    const game = useGameStore()
    game.validate()
    game.money = 100000
    expect(game.buyPerk('stageMode:dex')).toBe(false)
    game.perks.push('autoUse:ball')
    expect(game.buyPerk('stageMode:dex')).toBe(true)
    expect(game.dexModeReady).toBe(false)
    game.autoUse.ball = true
    expect(game.dexModeReady).toBe(true)
  })

  test('파도타기·낚싯대가 없어 못 만나는 포켓몬은 도감 모드 판정에서 뺌', () => {
    const game = useGameStore()
    game.validate()
    const stage = REGIONS[0]!.stages.find((s) => s.encounters?.methods?.surf && s.encounters.methods['old-rod'])!
    game.chooseStarter(starter('squirtle', ['surf']))
    const surfOnly = stageSpecies(game.stageEncounters(stage)!)
    game.caught = [...surfOnly]
    expect(game.stageDexDone(stage)).toBe(false)
    expect(game.stageDexReachableDone(stage)).toBe(true)
    game.money = 1000
    getRod(game, 'old-rod')
    expect(game.stageDexReachableDone(stage)).toBe(false)
  })

  test('도감 모드: 가진 낚싯대 전부로 판정하고, 고른 낚싯대로 더 잡을 게 없으면 다른 낚싯대로 바꿈', () => {
    const game = useGameStore()
    game.validate()
    const methodsOf = (s: (typeof REGIONS)[number]['stages'][number]) => s.encounters?.methods
    const only = (s: (typeof REGIONS)[number]['stages'][number]) => {
      const old = stageSpecies(methodsOf(s)!['old-rod'] as never)
      const sup = stageSpecies(methodsOf(s)!['super-rod'] as never)
      return old.filter((p) => !sup.includes(p))
    }
    const stage = REGIONS.flatMap((r) => r.stages).find((s) => methodsOf(s)?.['old-rod'] && methodsOf(s)?.['super-rod'] && only(s).length)!
    game.chooseStarter(starter())
    game.perks.push('autoUse:ball', 'stageMode:dex')
    game.autoUse.ball = true
    game.stageMode = 'dex'
    game.money = 100000
    getRod(game, 'old-rod')
    getRod(game, 'super-rod')
    expect(game.rod).toBe('super-rod')
    game.caught = stageSpecies(methodsOf(stage)!['super-rod'] as never)
    expect(game.stageDexReachableDone(stage)).toBe(false) // 낡은낚싯대로만 나오는 포켓몬이 남음
    game.dexPickRod(stage)
    expect(game.rod).toBe('old-rod')
    game.caught.push(...only(stage))
    expect(game.stageDexReachableDone(stage)).toBe(true)
  })

  test('도감 모드: 앞 스테이지에 지금 잡을 수 있는 포켓몬이 남았으면 돌아가고, 다 채우면 진행하던 곳으로', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    game.perks.push('autoUse:ball', 'stageMode:dex')
    game.autoUse.ball = true
    game.stageMode = 'dex'
    const land = REGIONS[0]!.stages.filter((s) => s.kind === 'land' && s.encounters)
    const all = (s: (typeof land)[number]) => game.uncaughtWith(s, ['surf', 'old-rod', 'good-rod', 'super-rod'])
    // 근처(앞 스테이지 ~ 3칸 뒤) 다른 스테이지에는 안 나오는 포켓몬이 있는 스테이지
    const stages = REGIONS[0]!.stages
    const onlyIn = (s: (typeof land)[number]) => {
      const j = stages.indexOf(s)
      const others = [...stages.slice(0, j), ...stages.slice(j + 1, j + 4)].flatMap(all)
      return all(s).find((p) => !others.includes(p))
    }
    const early = land.find((s) => onlyIn(s))!
    const i = stages.indexOf(early)
    const cur = stages[i + 2]!
    const frontier = stages[i + 3]!
    const missing = onlyIn(early)!
    game.caught = [...new Set(stages.slice(0, i + 3).flatMap(all))].filter((p) => p !== missing)
    game.clearedStages = stages.slice(0, i + 2).map((s) => s.id)
    game.currentStageId = cur.id
    game.onBossCleared(cur.id)
    expect(game.currentStageId).toBe(early.id)
    game.caught.push(missing)
    game.onBossCleared(early.id)
    expect(game.currentStageId).toBe(frontier.id)
  })
})

describe('알 기술·기술가르침', () => {
  beforeAll(loadLearnMethods)

  test('알 기술: 부모를 잡은 적 있어야 하고, 확률 = 암컷 비율 × 부모 수컷 비율', () => {
    const game = useGameStore()
    game.validate()
    game.party = [starter('cinderace', ['tackle'])]
    const hjk = () => eggMoveOptions('cinderace', (id) => game.ownsSpecies(id)).find((o) => o.move === 'high-jump-kick')!
    expect(hjk().parents.some((p) => p.species === 'hitmonlee')).toBe(true)
    expect(hjk().best).toBeNull()
    expect(game.tryEggMove(0, 'high-jump-kick')).toBeNull()
    game.caught.push('hitmonlee')
    // 에이스번 암컷 1/8 × 시라소몬 수컷 100%
    expect(hjk().chance).toBeCloseTo(1 / 8)
    game.money = EGG_MOVE_PRICE
    vi.spyOn(Math, 'random').mockReturnValue(0.05)
    expect(game.tryEggMove(0, 'high-jump-kick', 'tackle')).toBe('success')
    vi.restoreAllMocks()
    expect(game.money).toBe(0)
    expect(game.party[0]!.moves).toContain('high-jump-kick')
  })

  test('알 기술 실패해도 돈은 사라짐', () => {
    const game = useGameStore()
    game.validate()
    game.party = [starter('cinderace', ['tackle'])]
    game.caught.push('hitmonlee')
    game.money = EGG_MOVE_PRICE
    vi.spyOn(Math, 'random').mockReturnValue(0.9)
    expect(game.tryEggMove(0, 'high-jump-kick', 'tackle')).toBe('fail')
    vi.restoreAllMocks()
    expect(game.money).toBe(0)
    expect(game.party[0]!.moves).not.toContain('high-jump-kick')
  })

  test('기술가르침: 그 작품 지방의 도시 너머 스테이지에 도착해야 함, 비용 소모', () => {
    const game = useGameStore()
    game.validate()
    game.party = [starter('charizard', ['scratch'])]
    const opt = tutorOptions('charizard').find((o) => o.move === 'blast-burn')!
    const src = opt.sources.find((s) => s.region === 'sinnoh-dp')!
    expect(game.learnByTutor(0, 'blast-burn', src)).toBe(false)
    const region = REGIONS.find((r) => r.key === 'sinnoh-dp')!
    const gate = region.stages.find((s) => s.name === src.gate)!
    game.unlockedRegions.push(region.id)
    game.clearedStages.push(gate.id)
    expect(game.learnByTutor(0, 'blast-burn', src, 'scratch')).toBe(true)
    expect(game.party[0]!.moves).toContain('blast-burn')
  })

  test('기술가르침: BP 부족하면 배울 수 없음', () => {
    const game = useGameStore()
    game.validate()
    game.party = [starter('pikachu', ['thunder-shock'])]
    const src = tutorOptions('pikachu').flatMap((o) => o.sources.map((s) => ({ move: o.move, s }))).find((x) => x.s.cost.bp)!
    const region = REGIONS.find((r) => r.key === src.s.region)!
    game.unlockedRegions.push(region.id)
    game.clearedStages.push(region.stages.find((s) => s.base === src.s.gate)!.id)
    expect(game.learnByTutor(0, src.move, src.s)).toBe(false)
    game.bp = src.s.cost.bp!
    expect(game.learnByTutor(0, src.move, src.s, 'thunder-shock')).toBe(true)
    expect(game.bp).toBe(0)
  })
})

describe('포켓몬 리그', () => {
  const kanto = () => REGIONS[0]!
  const johto = () => REGIONS[1]!
  /** 리그 트레이너 포켓몬을 바로 쓰러뜨림 */
  function beatMon(game: ReturnType<typeof useGameStore>) {
    game.enemy!.hp = 0
    game.onEnemyFainted()
  }
  /** 지방의 리그 전 체육관 배지를 모두 줌 */
  function giveBadges(game: ReturnType<typeof useGameStore>, region: (typeof REGIONS)[number]) {
    game.badges.push(...requiredGyms(region).map((g) => badgeId(region, g)))
  }

  test('앞 지방 리그를 제패해야 다음 지방에 들어갈 수 있고, 이미 가 본 지방은 열려 있음', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    expect(game.regionLocked(kanto())).toBe(false)
    expect(game.regionLocked(johto())).toBe(true)
    game.moveTo(johto().stages[0]!.id)
    expect(game.travel).toBeNull()
    expect(game.currentStageId).toBe('1-1')
    game.leagueCleared.push(kanto().key)
    expect(game.regionLocked(johto())).toBe(false)
    // 리그 조건이 생기기 전에 가 본 지방
    game.leagueCleared = []
    game.unlockedRegions.push(REGIONS[2]!.id)
    expect(game.regionLocked(REGIONS[2]!)).toBe(false)
  })

  test('스테이지 클리어 + 배지 8개가 있어야 도전 가능, 사천왕 4명 + 챔피언 연전 후 제패하면 다음 지방으로 이동', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter('mewtwo', ['psychic']))
    game.party[0]!.level = 100
    expect(game.startLeague(kanto().key)).toBe(false)
    game.clearedStages = kanto().stages.map((s) => s.id)
    expect(game.leagueStagesReady(kanto())).toBe(true)
    expect(game.leagueReady(kanto())).toBe(false)
    expect(game.missingBadges(kanto()).length).toBe(8)
    expect(game.startLeague(kanto().key)).toBe(false)
    giveBadges(game, kanto())
    expect(game.leagueReady(kanto())).toBe(true)
    expect(game.startLeague(kanto().key, false)).toBe(true)
    expect(game.league).toMatchObject({ region: kanto().key, trainer: 0, mon: 0 })
    run(game, 5000)
    expect(game.enemy?.trainer?.name).toBe('칸나')
    expect(game.enemy?.boss).toBe(true)
    // 트레이너 포켓몬은 잡을 수 없음
    game.items['master-ball'] = 1
    expect(game.throwBall('master-ball')).toBe(false)
    let guard = 0
    while (game.league && guard++ < 40) {
      if (!game.enemy) game.sendLeagueMon()
      beatMon(game)
    }
    expect(game.league).toBeNull()
    expect(game.leagueCleared).toContain(kanto().key)
    expect(findStage(game.currentStageId)?.region.id).toBe(johto().id)
  })

  test('원작대로: 챔피언로드까지만 클리어하면 도전 가능, 엔딩 후 스테이지(블루시티동굴)는 제패 뒤에 열림', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter('mewtwo', ['psychic', 'surf']))
    game.party[0]!.level = 100
    const stages = kanto().stages
    const cave = stages.find((s) => s.place === '블루시티동굴' && s.kind !== 'water')!
    expect(isPostgameStage(kanto(), cave)).toBe(true)
    const required = leagueRequiredStages(kanto())
    expect(required.some((s) => s.place === '블루시티동굴')).toBe(false)
    expect(required.filter((s) => s.place === '챔피언로드').length).toBe(stages.filter((s) => s.place === '챔피언로드').length)
    game.clearedStages = required.map((s) => s.id)
    // 챔피언로드 바로 앞 스테이지 하나만 남으면 아직 도전 불가
    const roadIdx = stages.findIndex((s) => s.place === '챔피언로드')
    const before = stages.slice(0, roadIdx).reverse().find((s) => s.kind === 'land' && !s.method)!
    game.clearedStages = game.clearedStages.filter((id) => id !== before.id)
    expect(game.leagueReady(kanto())).toBe(false)
    game.clearedStages.push(before.id)
    giveBadges(game, kanto())
    expect(game.leagueReady(kanto())).toBe(true)
    expect(game.postgameLocked(cave.id)).toBe(true)
    expect(game.stageUnlocked(cave.id)).toBe(false)
    expect(game.startLeague(kanto().key, false)).toBe(true)
    let guard = 0
    while (game.league && guard++ < 40) {
      if (!game.enemy) game.sendLeagueMon()
      beatMon(game)
    }
    expect(game.leagueCleared).toContain(kanto().key)
    expect(game.postgameLocked(cave.id)).toBe(false)
    // 전진 모드: 다음 지방보다 엔딩 후 스테이지를 먼저
    const here = findStage(game.currentStageId)!
    expect(here.region.id).toBe(kanto().id)
    expect(isPostgameStage(kanto(), here.stage)).toBe(true)
  })

  test('버전별 리그: 피카츄판 리그는 피카츄판 챔피언로드에서 피카츄판 엔트리로', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter('mewtwo', ['psychic']))
    game.clearedStages = kanto().stages.map((s) => s.id)
    giveBadges(game, kanto())
    expect(game.startLeague(kanto().key, false, 'kanto-rby:yellow')).toBe(true)
    expect(game.league).toMatchObject({ region: kanto().key, id: 'kanto-rby:yellow' })
    const here = findStage(game.currentStageId)!.stage
    expect(here.place).toBe('챔피언로드')
    expect(here.encounters?.versions).toContain('yellow')
    expect(game.leagueTrainer).toEqual(leagueOf(kanto(), 'kanto-rby:yellow')![0])
    let guard = 0
    while (game.league && guard++ < 40) {
      if (!game.enemy) game.sendLeagueMon()
      beatMon(game)
    }
    expect(game.leagueCleared).toContain(kanto().key)
  })

  test('센터에 가면(패배·회복 버튼) 도전 기록이 초기화됨', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    game.clearedStages = kanto().stages.map((s) => s.id)
    giveBadges(game, kanto())
    game.startLeague(kanto().key)
    game.sendLeagueMon()
    beatMon(game)
    expect(game.league?.mon).toBe(1)
    game.retreat()
    expect(game.league).toBeNull()
    expect(game.leagueCleared).toEqual([])
  })

  test('마지막 스테이지를 클리어하면: 리그 제패 전엔 머물고, 제패 후엔 다음 지방으로 (도감 모드는 도감을 다 채운 뒤)', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    const stages = kanto().stages
    const last = stages[stages.length - 1]!
    game.clearedStages = stages.map((s) => s.id)
    game.currentStageId = last.id
    game.onBossCleared(last.id)
    expect(game.currentStageId).toBe(last.id)
    game.leagueCleared.push(kanto().key)
    game.onBossCleared(last.id)
    expect(findStage(game.currentStageId)?.region.id).toBe(johto().id)

    // 도감 모드: 못 잡은 포켓몬이 있으면 다음 지방으로 가지 않음
    game.perks.push('autoUse:ball', 'stageMode:dex')
    game.autoUse.ball = true
    game.stageMode = 'dex'
    game.currentStageId = last.id
    game.caught = stageSpecies(game.stageEncounters(last)!)
    game.onBossCleared(last.id)
    expect(findStage(game.currentStageId)?.region.id).toBe(kanto().id)
  })

  test('체육관: 마을에 갈 수 있고 도착 조건을 만족해야 도전, 이기면 배지를 받고 원래 자리로', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter('mewtwo', ['psychic']))
    game.party[0]!.level = 100
    // 웅(회색 체육관): 상록숲에 도착하기 전엔 도전 불가
    expect(gymsOf(kanto())[0]!.name).toBe('웅')
    expect(game.gymLockReason(kanto().key, 0)).not.toBe('')
    expect(game.startGym(kanto().key, 0)).toBe(false)
    const forest = kanto().stages.find((s) => s.place === '상록숲')!
    // 회색시티 바로 앞 스테이지까지 클리어
    const pewter = findTown(kanto().id, '회색시티')!.town
    game.clearedStages = kanto().stages.slice(0, pewter.at).map((s) => s.id)
    game.currentStageId = forest.id
    expect(game.gymLockReason(kanto().key, 0)).toBe('')
    expect(game.startGym(kanto().key, 0)).toBe(true)
    expect(game.league).toMatchObject({ region: kanto().key, gym: 0, trainer: 0, mon: 0 })
    let guard = 0
    while (game.league && guard++ < 20) {
      if (!game.enemy) game.sendLeagueMon()
      expect(game.enemy?.trainer?.name).toBe('웅')
      beatMon(game)
    }
    expect(game.league).toBeNull()
    expect(game.badges).toEqual([badgeId(kanto(), gymsOf(kanto())[0]!)])
    expect(game.currentStageId).toBe(forest.id)
  })

  test('상록 체육관은 다른 배지 7개가 있어야 도전, 관장전에서 지면 도전이 끝나고 배지는 없음', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    game.clearedStages = leagueRequiredStages(kanto()).map((s) => s.id)
    const gyms = gymsOf(kanto())
    const viridian = gyms.findIndex((g) => g.others)
    expect(gyms[viridian]!.name).toBe('비주기')
    expect(game.gymLockReason(kanto().key, viridian)).toContain('7개')
    game.badges = gyms.filter((g) => !g.others).map((g) => badgeId(kanto(), g))
    expect(game.gymLockReason(kanto().key, viridian)).toBe('')
    expect(game.startGym(kanto().key, viridian)).toBe(true)
    game.retreat()
    expect(game.league).toBeNull()
    expect(game.missingBadges(kanto()).length).toBe(1)
  })

  test('자동 전투 전진 모드: 챔피언로드를 지나면 아직 없는 배지의 체육관에 차례로 도전', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter('mewtwo', ['psychic']))
    game.party[0]!.level = 100
    game.autoUnlocked = true
    game.auto = true
    const required = leagueRequiredStages(kanto())
    const last = required[required.length - 1]!
    game.clearedStages = required.map((s) => s.id)
    game.currentStageId = last.id
    game.onBossCleared(last.id)
    expect(game.league?.gym).toBe(0)
    let guard = 0
    while (game.league && guard++ < 200) {
      if (!game.enemy) game.sendLeagueMon()
      beatMon(game)
    }
    expect(game.missingBadges(kanto())).toEqual([])
    expect(game.leagueReady(kanto())).toBe(true)
  })

  test('저장 데이터의 잘못된 리그 진행은 정리', () => {
    const game = useGameStore()
    game.league = { region: 'nowhere', trainer: 0, mon: 0, variant: 0 }
    game.validate()
    expect(game.league).toBeNull()
    expect(game.leagueCleared).toEqual([])
  })
})

describe('포켓몬 리그 (화면 값)', () => {
  test('반응형 프록시로 넘어온 지방도 제패해야 할 리그를 찾음', async () => {
    const { reactive } = await import('vue')
    const { requiredLeagueRegion } = await import('../src/data/league')
    expect(requiredLeagueRegion(reactive(REGIONS[1]!) as never)?.key).toBe(REGIONS[0]!.key)
  })
})

describe('난이도별 진행', () => {
  test('난이도마다 진행도가 따로이고, 다시 돌아오면 이어서 진행', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    expect(game.difficulty).toBe('easy')
    game.clearedStages.push('1-1', '1-2')
    game.currentStageId = '1-3'
    expect(game.setDifficulty('hard')).toBe(true)
    expect(game.currentStageId).toBe('1-1')
    expect(game.clearedStages).toEqual([])
    // PP 소모·특수 기능 등 계정 기능은 어느 난이도에서 열었든 공용
    expect(game.ppActive).toBe(true)
    // 파티·도감은 공용
    expect(game.party).toHaveLength(1)
    game.setDifficulty('easy')
    expect(game.currentStageId).toBe('1-3')
    expect(game.clearedStages).toEqual(['1-1', '1-2'])
    expect(Object.keys(game.diffProgress)).toEqual(['hard'])
  })

  test('난이도 분리 전 저장 데이터: 진행도는 쉬움으로', () => {
    const game = useGameStore()
    game.$patch({ difficulty: 'hard', clearedStages: ['1-1'], currentStageId: '1-2' } as never)
    game.validate()
    expect(game.difficulty).toBe('easy')
    expect(game.clearedStages).toEqual(['1-1'])
    expect(game.currentStageId).toBe('1-2')
    expect(game.diffSplit).toBe(true)
  })

  test('어려움: 레벨 +100, 노력치 504, 얻을 수 없는 도구 / 잡으면 레벨 100에 도구 없음', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter('mewtwo', ['psychic']))
    game.setDifficulty('hard')
    game.spawn()
    const e = game.enemy!
    expect(e.level).toBeGreaterThan(100)
    expect(e.evs).toEqual([504, 504, 504, 504, 504, 504])
    expect(e.item).toBeTruthy()
    expect(e.noDrop).toBe(true)
    game.onEnemyCaught('poke-ball')
    const caught = game.party[1]!
    expect(caught.level).toBe(100)
    expect(caught.held).toEqual({})
    expect(caught.evs).toEqual([0, 0, 0, 0, 0, 0])
  })

  test('보통: 레벨 +50, 노력치 252', () => {
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter())
    game.setDifficulty('normal')
    game.spawn()
    expect(game.enemy!.level).toBeGreaterThan(50)
    expect(game.enemy!.evs).toEqual([252, 252, 252, 252, 252, 252])
  })

  test('세대 도감을 모두 잡으면 실능치 +10%씩', async () => {
    const { dexData } = await import('../src/data/dex')
    const game = useGameStore()
    game.validate()
    game.chooseStarter(starter('bulbasaur'))
    const base = game.memberMaxHp(game.party[0]!)
    game.caught = dexData.value!.index.filter((p) => p.gen <= 2).map((p) => p.id)
    expect(game.completedGens).toEqual([1, 2])
    expect(game.dexBoost).toBe(0.2)
    expect(game.memberMaxHp(game.party[0]!)).toBe(Math.floor(base * 1.2))
    expect(game.playerBattler()!.boost).toBe(0.2)
  })
})
