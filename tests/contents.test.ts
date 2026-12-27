// 콘텐츠의 포켓몬(전설·선물·화석·교환·경품)·배틀타워·지하통로: 데이터 검사 + 스토어 동작
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { battler, gameIn, loadAllData, member } from './helpers'
import { maxHpOf } from '../src/core/battle'
import { PHASE_MS } from '../src/core/dayNight'
import { CONTENT_REGIONS, contentGet, contentsOf, obtainKey, questKey, type ContentCond } from '../src/data/contents'
import { dexData } from '../src/data/dex'
import { ENCOUNTERS } from '../src/data/encounters'
import { evolutions } from '../src/data/evolutions'
import { gymRewardItem, gymRewardMove } from '../src/data/gymRewards'
import { gymListOptions, gymsOf } from '../src/data/gyms'
import { regionPlayable } from '../src/data/league'
import { regionalDexOf } from '../src/data/regionalDex'
import { priceOf } from '../src/data/shop'
import { COIN_PACKS, DIG_COUNT, DIG_TABLE, DIG_WAIT_MS, HONEY_WAIT_MS, MYTHICALS, ROAM_RATE, SPECIAL_WAIT_MS } from '../src/data/special'
import { findStage, REGIONS } from '../src/data/stages'
import { buildTowerSet, TOWER_MONS, TOWER_TRAINERS, towerBp, towerSpecies } from '../src/data/tower'
import { PARTY_MAX, useGameStore } from '../src/stores/game'

beforeAll(loadAllData)

let now = Date.UTC(2026, 0, 1, 3) // 한국 시각 낮
beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(now)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const playable = REGIONS.filter((r) => regionPlayable(r))
const gets = () => playable.flatMap((r) => contentsOf(r.key).flatMap((ct) => (ct.get ? [{ region: r, ct, g: ct.get }] : [])))
const speciesIds = () => new Set(dexData.value!.index.map((p) => p.id))

function run(game: ReturnType<typeof useGameStore>, ms: number, step = 100, stop?: () => boolean) {
  for (let t = 0; t < ms; t += step) {
    now += step
    vi.setSystemTime(now)
    game.tick(step)
    if (stop?.()) return
  }
}

/** 상대의 HP를 1로 만들고 마스터볼을 던짐 */
function catchNow(game: ReturnType<typeof useGameStore>) {
  game.items['master-ball'] = 1
  expect(game.throwBall('master-ball')).toBe(true)
}

describe('콘텐츠의 포켓몬 데이터', () => {
  test('id 가 지방 안에서 겹치지 않고, 포켓몬·화석·조건 포켓몬이 실제로 있음', () => {
    const ids = speciesIds()
    const problems: string[] = []
    for (const key of CONTENT_REGIONS) {
      const seen = new Set<string>()
      for (const { get: g, name } of contentsOf(key)) {
        if (!g) continue
        if (seen.has(g.id)) problems.push(`${key} ${g.id} 겹침`)
        seen.add(g.id)
        if (!g.mons.length) problems.push(`${key} ${name}: 포켓몬 없음`)
        for (const m of g.mons) {
          for (const p of [m.p, ...(m.give ? [m.give] : [])]) if (!ids.has(p)) problems.push(`${key} ${g.id}: ${p} 없음`)
          if (g.how === 'trade' ? !m.give : !(m.lv >= 1 && m.lv <= (m.lvMax ?? 100) && (m.lvMax ?? 1) <= 100)) problems.push(`${key} ${g.id} ${m.p}: 레벨 ${m.lv}`)
          if ((g.how === 'fossil' || g.how === 'restore') && !dexData.value!.items[m.item ?? '']) problems.push(`${key} ${g.id}: ${m.item} 없음`)
          if (g.how === 'prize' && !m.coin) problems.push(`${key} ${g.id} ${m.p}: 코인 없음`)
        }
        for (const p of g.cond?.caught ?? []) if (!ids.has(p)) problems.push(`${key} ${g.id}: ${p} 없음`)
        if (g.how === 'honey' && Math.abs(g.mons.reduce((a, m) => a + (m.rate ?? 0), 0) - 100) > 0.01) problems.push(`${key} ${g.id}: 확률 합이 100이 아님`)
      }
    }
    expect(problems).toEqual([])
  })

  test('출현 데이터가 없는 지방의 포켓몬·이벤트 콘텐츠는 아직 이용할 수 없음', () => {
    for (const key of CONTENT_REGIONS) {
      const region = REGIONS.find((r) => r.key === key)!
      for (const ct of contentsOf(key)) if (ct.get || ct.quest || ct.from || ct.wild || ct.tower || ct.dig) expect(!!ct.ready, `${key} ${ct.name}`).toBe(regionPlayable(region))
    }
  })

  test('배지 조건은 그 지방에서 모을 수 있는 배지 수 이하', () => {
    for (const { region, g } of gets()) if (g.cond?.badges) expect(g.cond.badges, `${region.key} ${g.id}`).toBeLessThanOrEqual(gymsOf(region).length)
  })

  test('1~7세대 포켓몬은 모두 얻을 방법이 있고, 조건(잡아야 하는 포켓몬·먼저 할 이벤트·지방도감)이 서로 막히지 않음', () => {
    const got = new Set<string>()
    for (const r of playable)
      for (const s of Object.values(ENCOUNTERS[r.key]!.stages)) {
        const sets = [s, ...Object.values(s.methods ?? {})] as object[]
        for (const set of sets) for (const list of Object.values(set)) if (Array.isArray(list)) for (const e of list) if (e && typeof e === 'object' && 'p' in e) got.add(e.p as string)
      }
    // 지방도감은 어느 모습이든 잡으면 채워짐 (알로라 꼬렛 = 꼬렛)
    const byNum = new Map<number, string[]>()
    for (const p of dexData.value!.index) byNum.set(p.num, [...(byNum.get(p.num) ?? []), p.id])
    const dexLeft = (key: string) => regionalDexOf(key).flatMap((n) => { const l = byNum.get(n) ?? []; return !l.length || l.some((p) => MYTHICALS.has(p) || got.has(p)) ? [] : [l[0]!] })
    // 더 늘지 않을 때까지: 진화 + 조건을 만족한 콘텐츠·이벤트 (배지·리그·요일은 언젠가 만족한다고 봄)
    const done = new Set<string>()
    const quests = playable.flatMap((r) => contentsOf(r.key).flatMap((ct) => (ct.quest ? [{ region: r, q: ct.quest }] : [])))
    const met = (key: string, cond?: ContentCond) =>
      !cond?.caught?.some((p) => !got.has(p)) && !cond?.quest?.some((q) => !done.has(questKey(key, q))) && !(cond?.dex && dexLeft(key).length)
    for (let size = -1; size !== got.size + done.size; ) {
      size = got.size + done.size
      for (const { region, q } of quests) if (met(region.key, q.cond)) done.add(questKey(region.key, q.id))
      for (const p of [...got]) {
        for (const e of evolutions.value![p] ?? []) got.add(e.to)
        if (p === 'nincada') got.add('shedinja')
      }
      for (const { region, g } of gets()) {
        if (!met(region.key, g.cond)) continue
        for (const m of g.mons) if (!m.give || got.has(m.give)) got.add(m.p)
      }
    }
    // 울트라썬·울트라문·레츠고에서만 얻는 포켓몬은 그 지방을 넣을 때
    const LATER = ['poipole', 'naganadel', 'stakataka', 'blacephalon', 'zeraora', 'meltan', 'melmetal']
    const missing = dexData.value!.index.filter((p) => p.gen <= 7 && !got.has(p.id) && !LATER.includes(p.id)).map((p) => p.id)
    expect(dexLeft('alola-sm')).toEqual([])
    expect(missing).toEqual([])
    expect(quests.filter(({ region, q }) => !done.has(questKey(region.key, q.id))).map(({ region, q }) => `${region.key} ${q.id}`)).toEqual([])
    expect(gets().filter(({ region, g }) => !met(region.key, g.cond)).map(({ region, g }) => `${region.key} ${g.id}`)).toEqual([])
    for (const { region, g } of gets()) if (g.cond?.dex) expect(dexLeft(region.key), region.key).toEqual([])
  })

  test('관장 보상: 관장 id 가 맞고, 기술이 실제로 있음', () => {
    for (const r of playable)
      for (const list of [r.key, ...gymListOptions(r).map((o) => o.id)])
        for (const g of gymsOf(r, list)) {
          // 알로라의 시련은 기술머신 대신 Z크리스탈
          if (g.trial) {
            expect(gymRewardItem(r.key, g), `${r.key} ${g.id}`).toMatch(/-z--held$/)
            continue
          }
          const move = gymRewardMove(r.key, g)
          // 금·은의 관동 관장은 대부분 기술머신을 주지 않음
          if (!g.postgame) expect(move, `${r.key} ${g.id}`).toBeTruthy()
          if (move) expect(dexData.value!.movesById[move], move).toBeTruthy()
        }
    expect(gymRewardItem('kanto-rby', { id: 'lt-surge' })).toBeTruthy()
  })

  test('지하통로: 나오는 것이 모두 실제 아이템', () => {
    for (const [id, w] of DIG_TABLE) {
      expect(dexData.value!.items[id], id).toBeTruthy()
      expect(w).toBeGreaterThan(0)
    }
  })
})

describe('특별 포켓몬 도전', () => {
  test('썬더: 도착 전에는 잠기고, 잡으면 기록되고 원래 있던 곳으로 돌아옴', () => {
    const fresh = useGameStore()
    fresh.validate()
    fresh.chooseStarter(member())
    expect(fresh.monLockReason('kanto-rby', 'zapdos', 'zapdos')).toContain('무인발전소')
    expect(fresh.startSpecial('kanto-rby', 'zapdos', 'zapdos')).toBe(false)

    setActivePinia(createPinia())
    const game = gameIn('kanto-rby')
    const from = game.currentStageId
    const before = JSON.stringify(game.stageProgress)
    expect(game.monLockReason('kanto-rby', 'zapdos', 'zapdos')).toBe('')
    expect(game.startSpecial('kanto-rby', 'zapdos', 'zapdos')).toBe(true)
    expect(game.enemy).toMatchObject({ species: 'zapdos', level: 50, special: { from } })
    expect(game.enemy!.boss).toBeFalsy()
    expect(findStage(game.currentStageId)!.stage.place).toBe('무인발전소')
    catchNow(game)
    expect(game.currentStageId).toBe(from)
    expect(game.enemy).toBeNull()
    expect(game.caught).toContain('zapdos')
    expect(game.obtained).toEqual([obtainKey('kanto-rby', 'zapdos', 'zapdos')])
    expect(game.party.map((m) => m.species)).toContain('zapdos')
    // 원래 있던 스테이지의 진행도는 그대로
    expect(JSON.parse(JSON.stringify(game.stageProgress))[from]).toEqual(JSON.parse(before)[from])
    expect(game.startSpecial('kanto-rby', 'zapdos', 'zapdos')).toBe(false)
    expect(game.monLockReason('kanto-rby', 'zapdos', 'zapdos')).toBe('이미 잡았습니다')
  })

  test('쓰러뜨리면 잠시 뒤 다시 도전, 도망·패배하면 바로 다시 도전', () => {
    const game = gameIn('kanto-rby')
    const from = game.currentStageId
    const fight = () => game.startSpecial('kanto-rby', 'articuno', 'articuno')
    expect(fight()).toBe(true)
    game.onEnemyFainted()
    expect(game.currentStageId).toBe(from)
    expect(game.obtained).toEqual([])
    expect(fight()).toBe(false)
    now += SPECIAL_WAIT_MS + 1000
    vi.setSystemTime(now)
    expect(fight()).toBe(true)
    game.escapeBattle()
    expect(game.enemy).toBeNull()
    expect(game.currentStageId).toBe(from)
    expect(fight()).toBe(true)
    game.retreat()
    expect(game.faint).not.toBeNull()
    expect(findStage(game.faint!.returnTo)!.region.key).toBe('kanto-rby')
    run(game, 12_000, 100, () => !game.faint)
    expect(fight()).toBe(true)
  })

  test('싸우다 다른 곳으로 이동하면 원래 자리에서 출발한 것으로 침', () => {
    const game = gameIn('kanto-rby')
    const from = game.currentStageId
    game.startSpecial('kanto-rby', 'zapdos', 'zapdos')
    game.moveTo(from)
    expect(game.enemy).toBeNull()
    expect(game.currentStageId).toBe(from)
    game.startSpecial('kanto-rby', 'zapdos', 'zapdos')
    expect(game.goTown(1, '회색시티')).toBe(true)
    expect(game.townVisit!.returnTo).toBe(from)
  })

  test('비전 기술이 있어야 갈 수 있는 곳이면 필요한 기술을 알려 줌', () => {
    const game = gameIn('kanto-rby')
    game.party[0]!.moves = ['flamethrower']
    expect(game.monLockReason('kanto-rby', 'zapdos', 'zapdos')).toBe('파도타기를 아는 파티 포켓몬이 필요합니다')
    expect(game.startSpecial('kanto-rby', 'zapdos', 'zapdos')).toBe(false)
  })

  test('직접 싸우기: 그 전투 동안만 자동 전투가 꺼짐', () => {
    const game = gameIn('kanto-rby')
    game.autoUnlocked = true
    game.auto = true
    game.startSpecial('kanto-rby', 'zapdos', 'zapdos', true)
    expect(game.auto).toBe(false)
    run(game, 3000)
    expect(game.auto).toBe(false)
    expect(game.enemy?.special).toBeTruthy()
    catchNow(game)
    run(game, 200)
    expect(game.auto).toBe(true)
  })

  test('조건: 뮤츠는 리그 제패, 뮤는 지방도감 완성, 요일·밤 조건', () => {
    const game = gameIn('kanto-rby')
    expect(game.monLockReason('kanto-rby', 'mewtwo', 'mewtwo')).toContain('리그')
    game.leagueCleared.push('kanto-rby')
    expect(game.monLockReason('kanto-rby', 'mewtwo', 'mewtwo')).toBe('')
    expect(game.monLockReason('kanto-rby', 'mew', 'mew')).toContain('지방도감')
    game.caught = dexData.value!.index.filter((p) => p.gen === 1 && p.id !== 'mew').map((p) => p.id)
    expect(game.receiveMon('kanto-rby', 'mew', 'mew')).toBe(true)
    expect(game.completedGens).toContain(1)

    setActivePinia(createPinia())
    const j = gameIn('johto-gs')
    const lapras = () => j.monLockReason('johto-gs', 'lapras', 'lapras')
    vi.setSystemTime(new Date(2026, 0, 1, 12)) // 목요일
    expect(lapras()).toContain('금요일')
    vi.setSystemTime(new Date(2026, 0, 2, 12))
    expect(lapras()).toBe('')

    setActivePinia(createPinia())
    const s = gameIn('sinnoh-dp')
    const cycle = Math.floor(now / (2 * PHASE_MS)) * 2 * PHASE_MS
    vi.setSystemTime(cycle)
    expect(s.monLockReason('sinnoh-dp', 'rotom', 'rotom')).toContain('밤')
    vi.setSystemTime(cycle + PHASE_MS)
    expect(s.monLockReason('sinnoh-dp', 'rotom', 'rotom')).toBe('')
  })

  test('얻은 기록은 난이도마다 따로, 저장 데이터 보정', () => {
    const game = gameIn('kanto-rby')
    game.startSpecial('kanto-rby', 'zapdos', 'zapdos')
    catchNow(game)
    game.setDifficulty('normal')
    expect(game.obtained).toEqual([])
    // 새 난이도에서는 아직 그곳에 도착하지 않음
    expect(game.monLockReason('kanto-rby', 'zapdos', 'zapdos')).toContain('도착')
    game.setDifficulty('easy')
    expect(game.obtained).toHaveLength(1)

    const st = game.$state as unknown as Record<string, unknown>
    st.obtained = undefined
    st.specialWait = { a: now + 999 * SPECIAL_WAIT_MS, b: now + 1000 }
    st.towers = { x: null }
    st.digAt = 'x'
    game.validate()
    expect(game.obtained).toEqual([])
    expect(Object.keys(game.specialWait)).toEqual(['b'])
    expect(game.towers).toEqual({})
    expect(game.digAt).toBe(0)
  })
})

describe('빈티나 낚시·꿀나무', () => {
  test('빈티나: 낚싯대가 있으면 그곳의 물가에서 싸우고, 10분마다 다시 나타남', () => {
    for (const [key, name, lv, max] of [['hoenn-rs', '119번도로', 20, 25], ['hoenn-e', '119번도로', 20, 25], ['sinnoh-dp', 'B1F', 10, 20], ['sinnoh-pt', 'B1F', 10, 20]] as const) {
      setActivePinia(createPinia())
      const game = gameIn(key)
      const from = game.currentStageId
      game.rods = []
      expect(game.monLockReason(key, 'feebas', 'feebas'), key).toBe('낚싯대가 필요합니다')
      game.rods = ['old-rod']
      expect(game.startSpecial(key, 'feebas', 'feebas'), key).toBe(true)
      const { stage } = findStage(game.currentStageId)!
      expect(stage.kind).toBe('water')
      expect(stage.name).toContain(name)
      expect(game.enemy!.species).toBe('feebas')
      expect(game.enemy!.level).toBeGreaterThanOrEqual(lv)
      expect(game.enemy!.level).toBeLessThanOrEqual(max)
      catchNow(game)
      expect(game.currentStageId).toBe(from)
      expect(game.monObtained(key, 'feebas', 'feebas')).toBe(false)
      expect(game.monLockReason(key, 'feebas', 'feebas')).toContain('분 뒤에 다시')
    }
  })

  test('꿀나무: 꿀을 바르고 기다리면 한 마리가 모이고, 싸우고 나면 꿀이 없어짐', () => {
    const game = gameIn('sinnoh-dp')
    const from = game.currentStageId
    const mons = contentGet('sinnoh-dp', 'honey-tree')!.get!.mons.map((m) => m.p)
    expect(mons).toContain('munchlax')
    game.money = 99
    expect(game.spreadHoney('sinnoh-dp')).toBe(false)
    game.money = 250
    expect(game.checkHoney('sinnoh-dp')).toBe(false)
    expect(game.spreadHoney('sinnoh-dp')).toBe(true)
    expect(game.money).toBe(150)
    expect(game.spreadHoney('sinnoh-dp')).toBe(false)
    expect(game.checkHoney('sinnoh-dp')).toBe(false)
    now += HONEY_WAIT_MS
    vi.setSystemTime(now)
    expect(game.honeyLeft('sinnoh-dp')).toBe(0)
    game.validate()
    expect(game.checkHoney('sinnoh-dp')).toBe(true)
    expect(mons).toContain(game.enemy!.species)
    expect(game.enemy!.level).toBeGreaterThanOrEqual(5)
    expect(game.enemy!.level).toBeLessThanOrEqual(15)
    expect(game.honeyLeft('sinnoh-dp')).toBeNull()
    game.enemy!.hp = 0
    game.onEnemyFainted()
    expect(game.currentStageId).toBe(from)
    // 기다리는 시간 없이 바로 다시 바를 수 있음
    expect(game.specialWait).toEqual({})
    expect(game.spreadHoney('sinnoh-dp')).toBe(true)
    now += HONEY_WAIT_MS
    vi.setSystemTime(now)
    vi.spyOn(Math, 'random').mockReturnValue(0.999)
    expect(game.checkHoney('sinnoh-dp')).toBe(true)
    vi.restoreAllMocks()
    catchNow(game)
    expect(game.obtained).toEqual([])
    expect(game.specialWait).toEqual({})
  })

  test('꿀나무: 신오지방에만 있고, 저장 데이터를 보정함', () => {
    const game = gameIn('sinnoh-pt')
    expect(game.spreadHoney('kanto-rby')).toBe(false)
    const st = game.$state as unknown as Record<string, unknown>
    st.honeyAt = { 'sinnoh-pt': now + 99 * HONEY_WAIT_MS, 'sinnoh-dp': now - 1000, 'kanto-rby': now, x: null }
    game.validate()
    expect(game.honeyAt).toEqual({ 'sinnoh-pt': now + HONEY_WAIT_MS, 'sinnoh-dp': now - 1000 })
    st.honeyAt = undefined
    game.validate()
    expect(game.honeyAt).toEqual({})
  })
})

describe('떠돌이 포켓몬', () => {
  test('불탄탑 사건 뒤 성도 야생에서 낮은 확률로 나타나고, 잡으면 다시 나타나지 않음', () => {
    const game = gameIn('johto-gs')
    expect(game.roamers('johto-gs')).toEqual([])
    expect(game.monLockReason('johto-gs', 'beasts', 'raikou')).toContain('불탄탑')
    game.obtained.push(questKey('johto-gs', 'burned-tower'))
    expect(game.roamers('johto-gs').map((r) => r.mon.p).sort()).toEqual(['entei', 'raikou', 'suicune'])
    vi.spyOn(Math, 'random').mockReturnValue(ROAM_RATE / 2)
    const here = game.currentStageId
    game.spawn()
    const first = game.enemy!
    expect(first.special).toMatchObject({ roam: true })
    catchNow(game)
    vi.restoreAllMocks()
    expect(game.currentStageId).toBe(here)
    expect(game.roamers('johto-gs')).toHaveLength(2)
    expect(game.roamers('johto-gs').map((r) => r.mon.p)).not.toContain(first.species)
    vi.spyOn(Math, 'random').mockReturnValue(ROAM_RATE)
    game.spawn()
    expect(game.enemy!.special).toBeUndefined()
  })
})

describe('선물·화석·경품·교환', () => {
  test('스타팅은 하나만, 리그를 제패하면 나머지도', () => {
    const game = gameIn('johto-gs')
    expect(game.receiveMon('johto-gs', 'starters', 'cyndaquil')).toBe(true)
    expect(game.party.at(-1)).toMatchObject({ species: 'cyndaquil', level: 5 })
    expect(game.party.at(-1)!.moves.length).toBeGreaterThan(0)
    expect(game.caught).toContain('cyndaquil')
    expect(game.receiveMon('johto-gs', 'starters', 'cyndaquil')).toBe(false)
    expect(game.receiveMon('johto-gs', 'starters', 'chikorita')).toBe(false)
    game.leagueCleared.push('johto-gs')
    expect(game.receiveMon('johto-gs', 'starters', 'chikorita')).toBe(true)
  })

  test('파티가 가득 차면 도감에 기록', () => {
    const game = gameIn('kanto-rby')
    while (game.party.length < PARTY_MAX) game.party.push(member('pidgey', 5, ['tackle']))
    expect(game.receiveMon('kanto-rby', 'eevee', 'eevee')).toBe(true)
    expect(game.party).toHaveLength(PARTY_MAX)
    expect(game.dexRecords.eevee).toMatchObject({ levelMin: 25, levelMax: 25 })
  })

  test('화석: 하나를 골라 받고 (팔 수 없음), 복원하면 포켓몬이 됨', () => {
    const game = gameIn('kanto-rby')
    game.perks.push('remoteShop:buy')
    expect(game.receiveMon('kanto-rby', 'restore', 'omanyte')).toBe(false)
    expect(game.receiveMon('kanto-rby', 'moon-fossil', 'omanyte')).toBe(true)
    expect(game.items['helix-fossil']).toBe(1)
    expect(game.receiveMon('kanto-rby', 'moon-fossil', 'kabuto')).toBe(false)
    expect(game.sellItem('helix-fossil')).toBe(false)
    expect(game.receiveMon('kanto-rby', 'restore', 'omanyte')).toBe(true)
    expect(game.items['helix-fossil']).toBeUndefined()
    expect(game.caught).toContain('omanyte')
  })

  test('잉어킹 500원, 게임코너 코인·경품', () => {
    const game = gameIn('kanto-rby')
    game.money = 499
    expect(game.receiveMon('kanto-rby', 'magikarp', 'magikarp')).toBe(false)
    game.money = 20_500
    expect(game.receiveMon('kanto-rby', 'magikarp', 'magikarp')).toBe(true)
    expect(game.money).toBe(20_000)
    expect(game.receiveMon('kanto-rby', 'game-corner', 'clefairy')).toBe(false)
    expect(game.buyCoins('kanto-rby', 'game-corner', 1)).toBe(true)
    expect(game.coins).toBe(COIN_PACKS[1]![0])
    expect(game.money).toBe(20_000 - COIN_PACKS[1]![1])
    expect(game.receiveMon('kanto-rby', 'game-corner', 'clefairy')).toBe(true)
    expect(game.coins).toBe(0)
    // 경품은 코인이 있으면 몇 번이든
    game.coins = 500
    expect(game.receiveMon('kanto-rby', 'game-corner', 'clefairy')).toBe(true)
  })

  test('이상한 알: 한 번만, 아직 안 잡은 포켓몬이 태어남', () => {
    const game = gameIn('johto-c')
    const mons = contentGet('johto-c', 'odd-egg')!.get!.mons.map((m) => m.p)
    game.caught.push(...mons.filter((p) => p !== 'magby'))
    expect(game.receiveMon('johto-c', 'odd-egg', mons[0]!)).toBe(true)
    expect(game.party.at(-1)!.species).toBe('magby')
    expect(game.receiveMon('johto-c', 'odd-egg', mons[1]!)).toBe(false)
    expect(game.contentDone('johto-c', contentGet('johto-c', 'odd-egg')!)).toBe(true)
  })

  test('게임 내 교환: 같은 레벨로 바뀌고, 건네준 포켓몬은 도감에 남음', () => {
    const game = gameIn('kanto-rby')
    expect(game.monLockReason('kanto-rby', 'trades', 'mr-mime')).toContain('캐이시')
    game.party.push(member('abra', 12, ['teleport']))
    expect(game.tradeMon('kanto-rby', 'trades', 'mr-mime')).toBe(true)
    expect(game.party.map((m) => m.species)).toEqual(['charizard', 'mr-mime'])
    expect(game.party[1]!.level).toBe(12)
    expect(game.dexRecords.abra).toBeDefined()
    expect(game.dexRecords['mr-mime']).toBeDefined()
    expect(game.caught).toContain('mr-mime')
    expect(game.tradeMon('kanto-rby', 'trades', 'mr-mime')).toBe(false)
  })

  test('토중몬이 아이스크로 진화하면 껍질몬도 얻음', () => {
    const game = gameIn('hoenn-rs')
    game.party.push(member('nincada', 20, ['scratch']))
    game.evolve(game.party[1]!, 'ninjask')
    expect(game.party.map((m) => m.species)).toEqual(['charizard', 'ninjask', 'shedinja'])
    expect(game.memberMaxHp(game.party[2]!)).toBe(1)
    expect(game.caught).toContain('shedinja')
  })
})

describe('배틀타워', () => {
  test('엔트리: 세대·전설 제외, 트레이너 7명 × 3마리, 기술이 있음', () => {
    const num = new Map(dexData.value!.index.map((p) => [p.id, p]))
    for (const set of [1, 3, 9])
      for (const [gen, vg] of [[2, 'crystal'], [3, 'emerald'], [4, 'platinum']] as const) {
        expect(towerSpecies(set, gen).length, `${set} ${gen}`).toBeGreaterThan(20)
        const trainers = buildTowerSet(set, 60, gen, vg)
        expect(trainers).toHaveLength(TOWER_TRAINERS)
        for (const t of trainers) {
          const team = t.variants[0]!
          expect(new Set(team.map((m) => m.species)).size).toBe(TOWER_MONS)
          for (const m of team) {
            expect(num.get(m.species)!.gen).toBeLessThanOrEqual(gen)
            expect(['mewtwo', 'mew', 'lugia', 'celebi', 'rayquaza', 'arceus']).not.toContain(m.species)
            expect(m.moves!.length, m.species).toBeGreaterThan(0)
          }
        }
      }
  })

  test('7연승하면 BP를 받고 원래 자리로, 지면 연승 기록이 끊김', () => {
    const game = gameIn('hoenn-e', { league: true })
    const from = game.currentStageId
    expect(game.startTower('hoenn-e')).toBe(true)
    expect(game.league!.tower!.trainers).toHaveLength(TOWER_TRAINERS)
    for (let i = 0; i < TOWER_TRAINERS; i++) {
      game.party[0]!.hp = 1
      for (let j = 0; j < TOWER_MONS; j++) {
        game.sendLeagueMon()
        expect(game.enemy!.trainer).toMatchObject({ index: j, count: TOWER_MONS })
        game.onEnemyFainted()
      }
      expect(game.towerRecord('hoenn-e').streak).toBe(i + 1)
      expect(game.party[0]!.hp).toBeNull()
    }
    expect(game.league).toBeNull()
    expect(game.bp).toBe(towerBp(1))
    expect(game.currentStageId).toBe(from)
    // 다음 세트 도전 중 포기 = 연승 끊김, 최고 기록은 남음
    expect(game.startTower('hoenn-e', undefined, true)).toBe(true)
    game.retreat()
    expect(game.towerRecord('hoenn-e')).toEqual({ streak: 0, best: TOWER_TRAINERS })
  })

  test('이어서 도전: 세트를 이기면 바로 다음 세트', () => {
    const game = gameIn('hoenn-e', { league: true })
    game.startTower('hoenn-e', undefined, true)
    for (let i = 0; i < TOWER_TRAINERS * TOWER_MONS; i++) {
      game.sendLeagueMon()
      game.onEnemyFainted()
    }
    expect(game.bp).toBe(towerBp(1))
    expect(game.league).toMatchObject({ trainer: 0, mon: 0 })
    // 도전 중 저장·불러오기 보정 뒤에도 이어짐
    game.validate()
    expect(game.league?.tower?.trainers).toHaveLength(TOWER_TRAINERS)
  })

  test('자동 전투로 실제 진행됨', () => {
    const game = gameIn('hoenn-e', { league: true })
    game.autoUnlocked = true
    game.party = ['mewtwo', 'dragonite', 'tyranitar', 'snorlax', 'gyarados', 'charizard'].map((p) => ({ ...member(p, 100, ['ice-beam', 'earthquake', 'thunderbolt', 'body-slam']), evs: [85, 85, 85, 85, 85, 85] }))
    expect(game.startTower('hoenn-e', true)).toBe(true)
    run(game, 240_000, 100, () => game.towerRecord('hoenn-e').best > 0)
    expect(game.towerRecord('hoenn-e').best).toBeGreaterThan(0)
  })
})

describe('지하통로·관장 보상', () => {
  test('광석 캐기: 몇 개를 얻고 잠시 뒤 다시 캘 수 있음', () => {
    const game = gameIn('sinnoh-dp')
    expect(game.digLockReason('kanto-rby')).not.toBe('')
    const got = game.dig('sinnoh-dp')
    expect(got.reduce((a, [, n]) => a + n, 0)).toBe(DIG_COUNT)
    for (const [id, n] of got) expect(game.items[id]).toBe(n)
    expect(game.dig('sinnoh-dp')).toEqual([])
    now += DIG_WAIT_MS + 1
    vi.setSystemTime(now)
    expect(game.digLockReason('sinnoh-dp')).toBe('')
  })

  test('관장을 처음 이기면 기술머신을 받음 (다시 이기면 받지 않음)', () => {
    const game = gameIn('kanto-rby')
    const idx = gymsOf({ key: 'kanto-rby' }).findIndex((g) => g.id === 'lt-surge')
    const tm = gymRewardItem('kanto-rby', { id: 'lt-surge' })!
    const win = () => {
      expect(game.startGym('kanto-rby', idx)).toBe(true)
      while (game.league) {
        game.sendLeagueMon()
        game.onEnemyFainted()
      }
    }
    win()
    expect(game.items[tm]).toBe(1)
    win()
    expect(game.items[tm]).toBe(1)
  })

  test('특별 포켓몬의 HP가 정상 (레벨 1 레지기가스 포함)', () => {
    for (const { g } of gets()) for (const m of g.mons) if (m.lv) expect(maxHpOf(battler(m.p, m.lv, ['tackle'])), m.p).toBeGreaterThan(0)
    expect(priceOf('helix-fossil')).toBeUndefined()
  })
})
