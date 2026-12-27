// 호연지방 (오메가루비·알파사파이어): 다른 지방에 없는 규칙과 데이터
import { createPinia, setActivePinia } from 'pinia'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { gameIn, loadAllData, member } from './helpers'
import { contentsOf, questKey } from '../src/data/contents'
import { encountersAt } from '../src/data/encounters'
import { fieldGateOf, machineMovesOf, machinePlacesOf } from '../src/data/fieldGates'
import { badgeId, gymsOf } from '../src/data/gyms'
import { isPostgameStage, leagueOf } from '../src/data/league'
import { LEGACY_V7 } from '../src/data/legacyStages'
import { findStage, migrateLegacyStageId, REGIONS, stageTerrain, stageWeather } from '../src/data/stages'
import { townsOf } from '../src/data/towns'
import { tutorSource } from '../src/data/tutors'
import { useGameStore } from '../src/stores/game'

beforeAll(loadAllData)
beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
})

const KEY = 'hoenn-oras'
const oras = () => REGIONS.find((r) => r.key === KEY)!
type Game = ReturnType<typeof useGameStore>
/** 도전에 나오는 상대를 끝까지 이김 */
function beatAll(game: Game) {
  const out: { name: string; species: string; form?: string }[] = []
  while (game.league) {
    game.sendLeagueMon()
    const e = game.enemy!
    out.push({ name: e.trainer!.name, species: e.species, form: e.form })
    game.onEnemyFainted()
  }
  return out
}
const done = (game: Game, ...ids: string[]) => game.obtained.push(...ids.map((id) => questKey(KEY, id)))

describe('리그·체육관', () => {
  test('챔피언 성호의 메타그로스만 메가진화하고, 기술이 모두 채워져 있음', () => {
    const list = leagueOf(oras())!
    expect(list.map((t) => t.name)).toEqual(['혁진', '회연', '미혜', '권수', '성호'])
    for (const t of list) for (const m of t.variants[0]!) expect(m.moves, `${t.name} ${m.species}`).toHaveLength(4)
    const game = gameIn(KEY, { badges: true })
    expect(game.startLeague(KEY, false)).toBe(true)
    const foes = beatAll(game)
    expect(foes.filter((f) => f.form)).toEqual([{ name: '성호', species: 'metagross', form: 'metagross-mega' }])
    expect(game.leagueCleared).toContain(KEY)
  })

  test('체육관 8곳: 루비·사파이어와 같은 배지, 마을이 모두 있음', () => {
    const rs = REGIONS.find((r) => r.key === 'hoenn-rs')!
    expect(gymsOf(oras()).map((g) => g.badge)).toEqual(gymsOf(rs).map((g) => g.badge))
    const towns = townsOf(oras()).map((t) => t.name)
    for (const g of gymsOf(oras())) expect(towns).toContain(g.town)
  })

  test('루네 체육관을 이기면 비전머신 폭포오르기를 받음', () => {
    const game = gameIn(KEY)
    const gyms = gymsOf(oras())
    for (const g of gyms.slice(0, 7)) game.badges.push(badgeId(oras(), g))
    expect(game.startGym(KEY, 7)).toBe(true)
    beatAll(game)
    expect(game.badges).toContain(badgeId(oras(), gyms[7]!))
    expect(game.items['hm05']).toBe(1)
  })
})

describe('이벤트', () => {
  test('라이벌 봄이는 내 스타팅에게 유리한 쪽을 고름', () => {
    for (const [mine, may] of [['treecko', 'blaziken'], ['torchic', 'swampert'], ['mudkip', 'sceptile']] as const) {
      setActivePinia(createPinia())
      const game = gameIn(KEY, { badges: true, league: true })
      game.party[0] = member(mine, 100, ['flamethrower'])
      game.caught = [mine]
      game.obtained.push(`${KEY}:starters:${mine}`)
      expect(game.startStory(KEY, 'rival-6')).toBe(true)
      const last = beatAll(game).at(-1)!
      expect(last, mine).toEqual({ name: '봄이', species: may, form: `${may}-mega` })
    }
  })

  test('그란돈·가이오가 → 무한의피리 → 하늘의 전설, 에피소드 델타 → 레쿠쟈 → 피아나 → 테오키스', () => {
    const game = gameIn(KEY, { badges: true })
    const locked = (id: string) => !!game.contentLockReason(KEY, id)
    expect(locked('weather-duo')).toBe(true)
    done(game, 'hideout', 'seafloor-magma', 'seafloor-aqua')
    expect(locked('weather-duo')).toBe(false)
    expect(game.questLockReason(KEY, 'eon-flute')).toBeTruthy()
    expect(locked('lake-trio')).toBe(true)
    game.caught.push('groudon', 'kyogre')
    expect(game.questLockReason(KEY, 'eon-flute')).toBe('')
    done(game, 'eon-flute')
    expect(locked('lake-trio')).toBe(false)
    expect(locked('creation-duo')).toBe(true)
    game.caught.push('uxie', 'mesprit', 'azelf')
    expect(locked('creation-duo')).toBe(false)

    expect(game.questLockReason(KEY, 'delta-admins')).toBeTruthy()
    game.leagueCleared.push(KEY)
    for (const id of ['delta-admins', 'delta-cave', 'space-center', 'delta-wallace']) {
      expect(game.questLockReason(KEY, id), id).toBe('')
      expect(game.startStory(KEY, id), id).toBe(true)
      beatAll(game)
      expect(game.questDone(KEY, id), id).toBe(true)
    }
    expect(locked('rayquaza')).toBe(false)
    expect(game.questLockReason(KEY, 'delta-zinnia')).toBeTruthy()
    game.caught.push('rayquaza')
    expect(game.startStory(KEY, 'delta-zinnia')).toBe(true)
    expect(beatAll(game).at(-1)).toEqual({ name: '피아나', species: 'salamence', form: 'salamence-mega' })
    expect(locked('deoxys')).toBe(false)
  })

  test('메가스톤: 한 번씩만 받고, 같은 돌이 두 번 나오지 않음', () => {
    const stones = contentsOf(KEY).flatMap((ct) => (ct.quest?.reward ?? []).map(([id]) => id).filter((id) => /ite(-[xy])?$/.test(id) && id !== 'eviolite'))
    expect(new Set(stones).size).toBe(stones.length)
    expect(stones.length).toBeGreaterThan(35)
  })
})

describe('출현·스테이지', () => {
  test('버전이 달라도 출현 확률의 합은 100% 안팎이고, 특수 조건은 0.1%', () => {
    for (const s of oras().stages) {
      for (const phase of ['day', 'night'] as const) {
        const list = encountersAt(s.encounters!, phase)
        expect(list.filter((e) => e.special).every((e) => e.rate === 0.1), s.name).toBe(true)
        const sum = list.filter((e) => !e.special).reduce((n, e) => n + e.rate, 0)
        expect(Math.abs(sum - 100), `${s.name} ${sum}`).toBeLessThan(1.5)
      }
    }
  })

  test('하늘기둥·환상의 장소·배틀리조트는 엔딩 후, 배틀리조트가 맨 뒤', () => {
    const post = oras().stages.filter((s) => isPostgameStage(oras(), s))
    expect(new Set(post.map((s) => s.place))).toEqual(new Set(['유성의 폭포', '환상섬', '환상숲', '환상동굴', '환상산', '하늘기둥']))
    const resort = oras().stages.at(-1)!
    expect(resort.place).toBe('배틀리조트')
    expect(townsOf(oras()).at(-1)!.name).toBe('배틀리조트')
    // 물가뿐이라 엔딩 후 표시는 없지만, 바로 앞의 하늘기둥을 지나야 갈 수 있음
    const game = gameIn(KEY, { badges: true })
    game.clearedStages = oras().stages.filter((s) => !isPostgameStage(oras(), s) && s !== resort).map((s) => s.id)
    expect(game.stageUnlocked(resort.id)).toBe(false)
    game.leagueCleared.push(KEY)
    game.clearedStages.push(...post.map((s) => s.id))
    expect(game.stageUnlocked(resort.id)).toBe(true)
  })

  test('지형·날씨: 모래바람은 사막에서만', () => {
    const of = (name: string) => oras().stages.find((s) => s.name === name)!
    expect(stageWeather(of('111번도로 (사막)').id)).toBe('sand')
    expect(stageWeather(of('111번도로 (수상)').id)).toBeNull()
    expect(stageWeather(of('119번도로').id)).toBe('rain')
    expect(stageTerrain(of('뉴보라'))).toBe('building')
    expect(stageTerrain(of('가뭄의 암굴'))).toBe('cave')
    expect(stageTerrain(of('111번도로 (사막)'))).toBe('sand')
  })

  test('비전 기술: 해저 동굴은 다이빙, 가뭄의 암굴은 파도타기(필수 아님)', () => {
    expect(fieldGateOf(KEY, '해저 동굴')!.moves).toEqual(['dive'])
    expect(fieldGateOf(KEY, '가뭄의 암굴')).toMatchObject({ moves: ['surf'], side: true })
  })

  test('기술머신 100개 중 대부분의 자리를 앎, 기술가르침 비용은 배틀리조트의 BP', () => {
    expect(machineMovesOf(KEY)).toHaveLength(100)
    expect(Object.keys(machinePlacesOf(KEY)).length).toBeGreaterThan(85)
    expect(machinePlacesOf(KEY)['ice-beam']).toEqual(['씨보라'])
    expect(tutorSource(16, 'outrage')).toMatchObject({ place: '배틀리조트', cost: { bp: 16 } })
    expect(tutorSource(16, 'skill-swap')!.cost).toEqual({ bp: 8 })
    expect(tutorSource(16, 'draco-meteor')).toMatchObject({ place: '루네시티', cost: {} })
  })

  test('이전 저장 데이터(stageOrder 3~7, 장소 이름만 있던 때)의 스테이지는 이름이 같은 장소로', () => {
    const id = oras().id
    LEGACY_V7[KEY]!.forEach((name, i) => {
      for (const order of [3, 4, 5, 6, 7]) {
        const got = migrateLegacyStageId(`${id}-${i + 1}`, order).map((s) => findStage(s)?.stage)
        expect(new Set(got.map((s) => s?.place)), `${order} ${name}`).toEqual(new Set([name]))
      }
    })
    // 칼로스지방은 stageOrder 7 부터 지금 순서
    const xy = REGIONS.find((r) => r.key === 'kalos-xy')!.id
    expect(migrateLegacyStageId(`${xy}-40`, 7)).toEqual([`${xy}-40`])
    const game = useGameStore()
    game.$patch({ currentStageId: `${id}-45`, clearedStages: [`${xy}-40`, `${id}-5`], unlockedRegions: [1, xy, id] })
    game.validate(7)
    expect(findStage(game.currentStageId)?.stage.place).toBe('챔피언로드')
    expect(game.clearedStages).toContain(`${xy}-40`)
    expect(game.clearedStages.map((s) => findStage(s)!.stage.place)).toContain('등화숲')
  })
})
