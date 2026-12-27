// 알로라지방 (울트라썬·울트라문): 썬·문(alola.test.ts)과 다른 것 (말리화의 시련, 네크로즈마의 모습, 하우 챔피언, 울트라스페이스, 레인보우로켓단)
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { gameIn, loadAllData, member } from './helpers'
import { isDusk, phaseAt } from '../src/core/dayNight'
import { contentsOf, questKey } from '../src/data/contents'
import { speciesEntry } from '../src/data/dex'
import { encountersAt } from '../src/data/encounters'
import { evolutionsOf } from '../src/data/evolutions'
import { machineMovesOf, machinePlacesOf } from '../src/data/fieldGates'
import { badgeId, gymsOf } from '../src/data/gyms'
import { isPostgameStage, leagueOf } from '../src/data/league'
import { LEGACY_V9 } from '../src/data/legacyStages'
import { findStage, migrateLegacyStageId, REGIONS, stageTerrain, stageWeather } from '../src/data/stages'
import { storyTrainers } from '../src/data/story'
import { tutorSource } from '../src/data/tutors'
import { useGameStore } from '../src/stores/game'

beforeAll(loadAllData)
beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
})
afterEach(() => vi.useRealTimers())

const KEY = 'alola-usum'
const usum = () => REGIONS.find((r) => r.key === KEY)!
const stageAt = (place: string) => usum().stages.find((s) => s.place === place)!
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

describe('시련·리그', () => {
  test('나누 다음은 포니대협곡 → 말리화 → 하푸우, 말리화의 시련은 페어리Z', () => {
    const game = gameIn(KEY)
    const gyms = gymsOf(usum())
    const at = (id: string) => gyms.findIndex((g) => g.id === id)
    const locked = (id: string) => !!game.gymLockReason(KEY, at(id))
    for (const id of ['ilima', 'hala', 'lana', 'kiawe', 'mallow', 'olivia', 'sophocles', 'acerola']) game.badges.push(badgeId(usum(), gyms[at(id)]!))
    expect(locked('vast-poni')).toBe(true)
    for (const [id, next] of [['nanu', 'vast-poni'], ['vast-poni', 'mina'], ['mina', 'hapu']] as const) {
      expect(locked(next), next).toBe(true)
      game.badges.push(badgeId(usum(), gyms[at(id)]!))
      expect(locked(next), next).toBe(false)
    }
    game.badges = game.badges.filter((b) => b !== badgeId(usum(), gyms[at('mina')]!))
    expect(game.startGym(KEY, at('mina'))).toBe(true)
    expect(beatAll(game).at(-1)!.species).toBe('ribombee')
    expect(game.items['fairium-z--held']).toBe(1)
  })

  test('리그: 사천왕은 멀레인·라이치·아세로라·카일리, 챔피언 자리의 하우는 내 스타팅에게 약한 스타팅', () => {
    expect(leagueOf(usum())!.map((t) => t.name)).toEqual(['멀레인', '라이치', '아세로라', '카일리', '하우'])
    for (const [mine, hau] of [['rowlet', 'primarina'], ['litten', 'decidueye'], ['popplio', 'incineroar']] as const) {
      setActivePinia(createPinia())
      const game = gameIn(KEY, { badges: true })
      game.party[0] = member(mine, 100, ['flamethrower'])
      game.obtained.push(`${KEY}:starters:${mine}`)
      expect(game.startLeague(KEY, false), mine).toBe(true)
      const foes = beatAll(game)
      expect(foes.filter((f) => f.name === '하우').map((f) => f.species), mine).toContain(hau)
      expect(game.leagueCleared).toContain(KEY)
    }
  })
})

describe('이벤트', () => {
  test('제단의 네크로즈마 → 울트라네크로즈마: 모습이 바뀐 채로 나오고 울트라워프라이드가 열림', () => {
    const game = gameIn(KEY, { badges: true })
    expect(game.questLockReason(KEY, 'necrozma-1')).toBeTruthy()
    expect(game.contentLockReason(KEY, 'warp-green')).toBeTruthy()
    done(game, 'lusamine-1', 'exeggutor-island', 'recon-4')
    expect(game.startStory(KEY, 'necrozma-1')).toBe(true)
    game.sendLeagueMon()
    expect(game.enemy).toMatchObject({ species: 'necrozma', form: 'necrozma-dusk' })
    const dusk = game.enemyBattler()!
    expect(dusk).toMatchObject({ species: 'necrozma-dusk', name: '네크로즈마 (황혼의 갈기)' })
    expect(beatAll(game).map((f) => f.form)).toEqual(['necrozma-dusk', 'necrozma-dawn'])
    expect(game.startStory(KEY, 'ultra-necrozma')).toBe(true)
    game.sendLeagueMon()
    expect(game.enemy).toMatchObject({ species: 'necrozma', level: 60, form: 'necrozma-ultra' })
    expect(Object.values(game.enemy!.stages!)).toEqual(expect.arrayContaining([1]))
    expect(game.enemyBattler()!.name).toBe('울트라네크로즈마')
    beatAll(game)
    expect(game.contentLockReason(KEY, 'warp-green')).toBe('')
    expect(game.contentLockReason(KEY, 'poipole')).toBe('')
    expect(game.contentLockReason(KEY, 'warp-rayquaza')).toBeTruthy()
    game.caught.push('kyogre', 'groudon')
    expect(game.contentLockReason(KEY, 'warp-rayquaza')).toBe('')
    // 울트라워프라이드의 울트라비스트는 오라가 없음
    expect(game.startSpecial(KEY, 'nihilego', 'nihilego')).toBe(true)
    expect(game.enemy).toMatchObject({ species: 'nihilego', level: 60 })
    expect(Object.values(game.enemy!.stages ?? {}).some((n) => n)).toBe(false)
  })

  test('레인보우로켓단: 보스 여섯 사람이 전설의 포켓몬을 데리고 차례로', () => {
    const game = gameIn(KEY, { badges: true, league: true })
    expect(game.questLockReason(KEY, 'rainbow-gate')).toBeTruthy()
    game.caught.push('blacephalon', 'stakataka')
    expect(game.questLockReason(KEY, 'rainbow-galactic')).toBeTruthy()
    const legends: Record<string, string> = { aqua: 'kyogre', magma: 'groudon', galactic: 'dialga', flare: 'xerneas', plasma: 'zekrom', giovanni: 'mewtwo' }
    expect(game.startStory(KEY, 'rainbow-gate')).toBe(true)
    beatAll(game)
    for (const [id, legend] of Object.entries(legends)) {
      expect(game.startStory(KEY, `rainbow-${id}`), id).toBe(true)
      expect(beatAll(game).map((f) => f.species), id).toContain(legend)
    }
    expect(game.items['big-nugget']).toBe(55)
    expect(game.contentLockReason(KEY, 'porygon')).toBe('')
  })

  test('승부 이벤트마다 상대가 있고, 상대가 있는 이벤트는 모두 목록에 있음', () => {
    const duels = contentsOf(KEY).flatMap((c) => (c.quest?.battle ? [c.quest.id] : []))
    for (const id of duels) expect(storyTrainers(KEY, id), id).toBeTruthy()
    expect(new Set(duels).size).toBe(duels.length)
    expect(duels.length).toBe(66)
  })
})

describe('선물', () => {
  test('파도타기 피카츄는 파도타기를 배우고 있음', () => {
    const game = gameIn(KEY)
    expect(game.receiveMon(KEY, 'surf-pikachu', 'pikachu')).toBe(true)
    const pika = game.party.at(-1)!
    expect(pika).toMatchObject({ species: 'pikachu', level: 40 })
    expect(pika.moves).toContain('surf')
    expect(game.receiveMon(KEY, 'surf-pikachu', 'pikachu')).toBe(false)
  })
})

describe('진화', () => {
  /** 조건에 맞는 가장 가까운 시각 */
  const timeWhere = (ok: (t: number) => boolean) => {
    let t = Date.UTC(2026, 11, 27)
    while (!ok(t)) t += 5_000
    return t
  }

  test('암멍이: 저녁(낮의 마지막 1분)에는 황혼의 모습, 썬·문에서는 낮의 모습', () => {
    vi.useFakeTimers()
    const dusk = timeWhere((t) => isDusk(t))
    expect(phaseAt(dusk)).toBe('day')
    for (const [key, now, to] of [
      [KEY, dusk, 'lycanroc-dusk'],
      ['alola-sm', dusk, 'lycanroc-midday'],
      [KEY, timeWhere((t) => phaseAt(t) === 'day' && !isDusk(t)), 'lycanroc-midday'],
      [KEY, timeWhere((t) => phaseAt(t) === 'night'), 'lycanroc-midnight'],
    ] as const) {
      setActivePinia(createPinia())
      vi.setSystemTime(now)
      const game = gameIn(key)
      const dog = member('rockruff', 30, ['tackle'])
      game.party[0] = dog
      expect(game.tryLevelEvolution(game.party[0]!), `${key} ${to}`).toBe(true)
      expect(game.party[0]!.species, key).toBe(to)
    }
    expect(speciesEntry('lycanroc-dusk')).toMatchObject({ num: 745, ko: '루가루암 (황혼의 모습)' })
  })

  test('울트라스페이스에서는 피카츄가 기본 모습의 라이츄로 진화', () => {
    const game = gameIn(KEY)
    const ways = (id: string) => {
      game.currentStageId = id
      const pika = member('pikachu', 30, ['tackle'])
      return evolutionsOf('pikachu').filter((e) => game.evolutionReady(pika, e)).map((e) => e.to)
    }
    expect(ways(stageAt('하우올리시티').id)).toEqual(['raichu-alola'])
    expect(ways(stageAt('울트라스페이스제로 (동굴의 세계)').id)).toEqual(['raichu'])
  })
})

describe('출현·스테이지·마을', () => {
  test('낮과 밤의 출현 확률의 합은 100% 안팎', () => {
    for (const s of usum().stages)
      for (const phase of ['day', 'night'] as const) {
        const sum = encountersAt(s.encounters!, phase).filter((e) => !e.special).reduce((n, e) => n + e.rate, 0)
        expect(Math.abs(sum - 100), `${s.name} ${phase} ${sum}`).toBeLessThan(1.5)
      }
  })

  test('울트라스페이스제로의 네 세계와 포니 섬 북쪽은 엔딩 후', () => {
    const post = new Set(usum().stages.filter((s) => isPostgameStage(usum(), s)).map((s) => s.place))
    for (const p of ['포니광야', '포니수림', '엔드케이브', ...['절벽', '물', '평지', '동굴'].map((w) => `울트라스페이스제로 (${w}의 세계)`)]) expect(post.has(p), p).toBe(true)
    expect(post.has('라나키라마운틴')).toBe(false)
    expect(post.has('라나키라마운틴 (산기슭)')).toBe(false)
  })

  test('날씨와 지형', () => {
    expect(stageWeather(stageAt('하이나사막').id, 'night')).toBe('sand')
    expect(stageWeather(stageAt('17번도로').id, 'day')).toBe('rain')
    expect(stageTerrain(stageAt('울트라스페이스제로 (동굴의 세계)'))).toBe('cave')
    expect(stageTerrain(stageAt('해변 동굴'))).toBe('cave')
  })

  test('기술머신 100개의 자리를 모두 알고, 기술 가르침은 해변 세 곳과 배틀트리', () => {
    expect(machineMovesOf(KEY)).toHaveLength(100)
    expect(Object.keys(machinePlacesOf(KEY))).toHaveLength(100)
    expect(tutorSource(18, 'snore')).toMatchObject({ place: '빅웨이브비치', cost: { bp: 4 } })
    expect(tutorSource(18, 'giga-drain')).toMatchObject({ place: '환대비치', cost: { bp: 8 } })
    expect(tutorSource(18, 'endeavor')).toMatchObject({ place: '울라울라비치', cost: { bp: 16 } })
    expect(tutorSource(18, 'dragon-pulse')).toMatchObject({ place: '배틀트리', cost: { bp: 12 } })
    // 표에 없는 기술은 기본값(배틀트리)으로 넘어감
    expect(tutorSource(18, 'last-resort')).toMatchObject({ place: '빅웨이브비치', cost: { bp: 12 } })
  })

  test('이전 저장 데이터(stageOrder 3~9, 장소 이름만 있던 때)의 스테이지는 이름이 같은 장소로', () => {
    const id = usum().id
    LEGACY_V9[KEY]!.forEach((name, i) => {
      for (const order of [3, 6, 9]) {
        const got = migrateLegacyStageId(`${id}-${i + 1}`, order).map((s) => findStage(s)?.stage)
        expect(got.length, `${order} ${name}`).toBeGreaterThan(0)
        expect(got.every((s) => s!.place === name || s!.place.startsWith(`${name} (`)), `${order} ${name}`).toBe(true)
      }
    })
    // 썬·문은 stageOrder 9 부터 지금 순서
    const sm = REGIONS.find((r) => r.key === 'alola-sm')!.id
    expect(migrateLegacyStageId(`${sm}-40`, 9)).toEqual([`${sm}-40`])
    const game = useGameStore()
    game.$patch({ currentStageId: `${id}-3`, clearedStages: [`${sm}-40`, `${id}-3`], unlockedRegions: [1, sm, id] })
    game.validate(9)
    expect(findStage(game.currentStageId)?.region.key).toBe(KEY)
    expect(game.clearedStages).toContain(`${sm}-40`)
  })
})
