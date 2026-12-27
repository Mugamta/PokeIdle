// 알로라지방 (썬·문): 다른 지방에 없는 규칙과 데이터 (시련, 포켓라이드, 시간대별 날씨, 울트라비스트, 알로라의 모습)
import { createPinia, setActivePinia } from 'pinia'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { gameIn, loadAllData, member } from './helpers'
import { questKey } from '../src/data/contents'
import { regionForms, speciesEntry } from '../src/data/dex'
import { encountersAt } from '../src/data/encounters'
import { evolutionHere, evolutionsOf } from '../src/data/evolutions'
import { fieldGateOf, machineMovesOf, machinePlacesOf } from '../src/data/fieldGates'
import { badgeId, gymsOf } from '../src/data/gyms'
import { isPostgameStage, leagueOf } from '../src/data/league'
import { LEGACY_V8 } from '../src/data/legacyStages'
import { RIDES } from '../src/data/rides'
import { findStage, migrateLegacyStageId, REGIONS, stageTerrain, stageWeather, stageWeathers } from '../src/data/stages'
import { townsOf } from '../src/data/towns'
import { isTotem, useGameStore } from '../src/stores/game'

beforeAll(loadAllData)
beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
})

const KEY = 'alola-sm'
const alola = () => REGIONS.find((r) => r.key === KEY)!
const stageOf = (name: string) => alola().stages.find((s) => s.name === name)!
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

describe('시련·큰 시련', () => {
  test('섬마다 시련을 모두 끝내야 큰 시련, 앞 섬의 큰 시련을 끝내야 다음 섬', () => {
    const game = gameIn(KEY)
    const gyms = gymsOf(alola())
    const locked = (id: string) => !!game.gymLockReason(KEY, gyms.findIndex((g) => g.id === id))
    const pass = (id: string) => game.badges.push(badgeId(alola(), gyms.find((g) => g.id === id)!))
    expect(locked('hala')).toBe(true)
    pass('ilima')
    expect(locked('hala')).toBe(false)
    pass('hala')
    for (const id of ['lana', 'kiawe']) pass(id)
    expect(locked('olivia')).toBe(true)
    pass('mallow')
    expect(locked('olivia')).toBe(false)
    pass('olivia')
    expect(locked('nanu')).toBe(true)
    pass('sophocles')
    pass('acerola')
    expect(locked('nanu')).toBe(false)
  })

  test('시련: 부른 동료 뒤에 주인 포켓몬이 오라를 두르고 나오고, 이기면 Z크리스탈', () => {
    const game = gameIn(KEY)
    const i = gymsOf(alola()).findIndex((g) => g.id === 'ilima')
    expect(game.startGym(KEY, i)).toBe(true)
    game.sendLeagueMon()
    expect(game.enemy).toMatchObject({ species: 'yungoos' })
    expect(isTotem(game.enemy!)).toBe(false)
    expect(game.enemyBattler()!.name).toBe('동료 영구스')
    game.onEnemyFainted()
    game.sendLeagueMon()
    expect(game.enemy).toMatchObject({ species: 'gumshoos', stages: { def: 1 } })
    expect(isTotem(game.enemy!)).toBe(true)
    expect(game.enemyBattler()!.name).toBe('주인 포켓몬 형사구스')
    game.onEnemyFainted()
    expect(game.league).toBeNull()
    expect(game.badges).toContain(badgeId(alola(), gymsOf(alola())[i]!))
    expect(game.items['normalium-z--held']).toBe(1)
  })

  test('리그: 사천왕 뒤에 쿠쿠이박사', () => {
    const list = leagueOf(alola())!
    expect(list.map((t) => t.name)).toEqual(['할라', '라이치', '아세로라', '카일리', '쿠쿠이박사'])
    const game = gameIn(KEY, { badges: true })
    expect(game.startLeague(KEY, false)).toBe(true)
    beatAll(game)
    expect(game.leagueCleared).toContain(KEY)
  })
})

describe('이벤트', () => {
  test('하우는 내 스타팅에게 불리한 쪽을 고름', () => {
    for (const [mine, hau] of [['rowlet', 'primarina'], ['litten', 'decidueye'], ['popplio', 'incineroar']] as const) {
      setActivePinia(createPinia())
      const game = gameIn(KEY, { badges: true })
      game.party[0] = member(mine, 100, ['flamethrower'])
      game.caught = [mine]
      game.obtained.push(`${KEY}:starters:${mine}`)
      expect(game.startStory(KEY, 'hau-7'), mine).toBe(true)
      expect(beatAll(game).map((f) => f.species), mine).toContain(hau)
    }
  })

  test('에테르파라다이스 → 제단 → 울트라스페이스 → 솔가레오·루나아라', () => {
    const game = gameIn(KEY, { badges: true })
    expect(game.questLockReason(KEY, 'guzma-3')).toBeTruthy()
    expect(game.contentLockReason(KEY, 'cover')).toBeTruthy()
    done(game, 'skull-route15', 'plumeria-2', 'po-town', 'guzma-2', 'gladion-2')
    for (const id of ['aether-invasion', 'guzma-3', 'lusamine-1']) {
      expect(game.startStory(KEY, id), id).toBe(true)
      beatAll(game)
      expect(game.questDone(KEY, id), id).toBe(true)
    }
    expect(game.questLockReason(KEY, 'altar')).toBeTruthy()
    done(game, 'exeggutor-island')
    expect(game.questLockReason(KEY, 'altar')).toBe('')
    done(game, 'altar')
    expect(game.startStory(KEY, 'lusamine-2')).toBe(true)
    // 울트라스페이스의 포켓몬은 오라를 두르고 나옴
    game.sendLeagueMon()
    expect(game.enemy).toMatchObject({ species: 'clefable', stages: { spd: 1 } })
    beatAll(game)
    expect(game.contentLockReason(KEY, 'cover')).toBe('')
  })

  test('울트라비스트: 엔딩 뒤 차례로 나타나고, 능력이 오른 채로 나옴', () => {
    const game = gameIn(KEY, { badges: true, league: true })
    const locked = (id: string) => !!game.contentLockReason(KEY, id)
    expect(locked('nihilego')).toBe(true)
    done(game, 'ultra-beasts')
    expect(locked('nihilego')).toBe(false)
    expect(locked('buzzwole')).toBe(true)
    expect(game.startSpecial(KEY, 'nihilego', 'nihilego')).toBe(true)
    expect(game.enemy).toMatchObject({ species: 'nihilego', level: 55, stages: { spd: 2 } })
    game.enemy = null
    game.caught.push('nihilego')
    expect(locked('buzzwole')).toBe(false)
    expect(locked('necrozma')).toBe(true)
    game.caught.push('buzzwole', 'pheromosa', 'xurkitree', 'kartana', 'celesteela')
    expect(locked('guzzlord')).toBe(true)
    done(game, 'nanu-2')
    expect(locked('guzzlord')).toBe(false)
    game.caught.push('guzzlord')
    expect(locked('necrozma')).toBe(false)
  })
})

describe('포켓라이드', () => {
  test('비전 기술을 아는 포켓몬이 없어도 포켓라이드로 지나감 (알로라지방에서만)', () => {
    const game = gameIn(KEY)
    game.party[0]!.moves = ['flamethrower']
    expect(game.canUseMove(KEY, 'surf')).toBe(false)
    game.rides = ['ride-lapras']
    expect(game.canUseMove(KEY, 'surf')).toBe(true)
    expect(game.canUseMove(KEY, 'strength')).toBe(false)
    expect(game.canUseMove('hoenn-oras', 'surf')).toBe(false)
    expect(game.canFly).toBe(false)
    game.rides.push('ride-charizard')
    expect(game.canFly).toBe(true)
  })

  test('길목마다 필요한 기술은 포켓라이드가 있는 것뿐', () => {
    const rides = new Set<string>(Object.values(RIDES).map((r) => r.move))
    for (const s of alola().stages) for (const mv of fieldGateOf(KEY, s.place)?.moves ?? []) expect(rides.has(mv), `${s.name} ${mv}`).toBe(true)
  })
})

describe('알로라의 모습', () => {
  test('지방도감에는 알로라의 모습이 기본 모습 대신 들어가고, 다른 지방은 그대로', () => {
    expect(regionForms(KEY).get(19)!.id).toBe('rattata-alola')
    expect(regionForms('hoenn-oras').get(19)!.id).toBe('rattata')
    expect(speciesEntry('rattata-alola')).toMatchObject({ num: 19, base: 'rattata', types: ['dark', 'normal'] })
  })

  test('피카츄는 알로라지방에서만 알로라 라이츄로 진화', () => {
    const at = (key: string) => evolutionsOf('pikachu').filter((e) => evolutionHere('pikachu', e, key)).map((e) => e.to)
    expect(at(KEY)).toEqual(['raichu-alola'])
    expect(at('kanto-rby')).toEqual(['raichu'])
  })

  test('야생 꼬렛·식스테일·모래두지는 모두 알로라의 모습', () => {
    const wild = new Set(alola().stages.flatMap((s) => (['day', 'night'] as const).flatMap((p) => encountersAt(s.encounters!, p).map((e) => e.p))))
    for (const id of ['rattata', 'vulpix', 'sandshrew', 'meowth', 'grimer', 'diglett', 'geodude']) {
      expect(wild.has(id), id).toBe(false)
      expect(wild.has(`${id}-alola`), id).toBe(true)
    }
  })
})

describe('출현·스테이지', () => {
  test('낮과 밤의 출현 확률의 합은 100% 안팎', () => {
    for (const s of alola().stages)
      for (const phase of ['day', 'night'] as const) {
        const list = encountersAt(s.encounters!, phase).filter((e) => !e.special)
        const sum = list.reduce((n, e) => n + e.rate, 0)
        expect(Math.abs(sum - 100), `${s.name} ${phase} ${sum}`).toBeLessThan(1.5)
      }
  })

  test('시간대별 날씨: 하이나사막은 낮에 햇살, 밤에 모래바람', () => {
    const desert = stageOf('하이나사막').id
    expect(stageWeather(desert, 'day')).toBe('sun')
    expect(stageWeather(desert, 'night')).toBe('sand')
    expect(new Set(stageWeathers(desert))).toEqual(new Set(['sun', 'sand']))
    const peak = alola().stages.find((s) => s.place === '라나키라마운틴')!.id
    expect(stageWeather(peak, 'day')).toBeNull()
    expect(stageWeather(peak, 'night')).toBe('hail')
    expect(stageWeather(stageOf('17번도로').id, 'night')).toBe('rain')
    expect(stageWeather(stageOf('1번도로').id)).toBeNull()
  })

  test('지형', () => {
    expect(stageTerrain(stageOf('벨라화산공원'))).toBe('volcano')
    expect(stageTerrain(stageOf('하이나사막'))).toBe('sand')
    expect(stageTerrain(stageOf('슈퍼·메가싸네 철거지'))).toBe('building')
    expect(stageTerrain(stageOf('5번도로 (셰이드정글 쪽)'))).toBe('grass')
    expect(stageTerrain(stageOf('포니수림'))).toBe('forest')
  })

  test('엔딩 후: 포니 섬 북쪽', () => {
    const post = new Set(alola().stages.filter((s) => isPostgameStage(alola(), s)).map((s) => s.place))
    for (const p of ['포니광야', '포니해안', '포니험로', '엔드케이브']) expect(post.has(p), p).toBe(true)
    expect(post.has('라나키라마운틴')).toBe(false)
  })

  test('시련·큰 시련의 마을이 있고, 기술머신 100개의 자리를 모두 앎', () => {
    const towns = townsOf(alola()).map((t) => t.name)
    for (const t of ['릴리마을', '하우올리시티', '코니코니시티', '말리에시티', '바다민족의 마을']) expect(towns).toContain(t)
    expect(machineMovesOf(KEY)).toHaveLength(100)
    expect(Object.keys(machinePlacesOf(KEY))).toHaveLength(100)
  })

  test('이전 저장 데이터(stageOrder 3~8, 장소 이름만 있던 때)의 스테이지는 이름이 같은 장소로', () => {
    const id = alola().id
    LEGACY_V8[KEY]!.forEach((name, i) => {
      for (const order of [3, 5, 7, 8]) {
        const got = migrateLegacyStageId(`${id}-${i + 1}`, order).map((s) => findStage(s)?.stage)
        expect(got.length, `${order} ${name}`).toBeGreaterThan(0)
        expect(new Set(got.map((s) => s?.place)), `${order} ${name}`).toEqual(new Set([name]))
      }
    })
    // 호연지방(오메가루비·알파사파이어)은 stageOrder 8 부터 지금 순서
    const oras = REGIONS.find((r) => r.key === 'hoenn-oras')!.id
    expect(migrateLegacyStageId(`${oras}-40`, 8)).toEqual([`${oras}-40`])
    const game = useGameStore()
    game.$patch({ currentStageId: `${id}-32`, clearedStages: [`${oras}-40`, `${id}-3`], unlockedRegions: [1, oras, id] })
    game.validate(8)
    expect(findStage(game.currentStageId)?.stage.place).toBe('라나키라마운틴')
    expect(game.clearedStages).toContain(`${oras}-40`)
    expect(game.clearedStages.map((s) => findStage(s)!.stage.place)).toContain('우거진 동굴')
  })
})
