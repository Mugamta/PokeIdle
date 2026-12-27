// 칼로스지방 (X·Y): 다른 지방에 없는 규칙 (상대의 메가진화 등)
import { createPinia, setActivePinia } from 'pinia'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { gameIn, loadAllData, member } from './helpers'
import { formOf } from '../src/core/gimmicks'
import { questKey } from '../src/data/contents'
import { gymsOf } from '../src/data/gyms'
import { isPostgameStage, leagueOf } from '../src/data/league'
import { LEGACY_V6 } from '../src/data/legacyStages'
import { findStage, migrateLegacyStageId, REGIONS, stageTerrain, stageWeather } from '../src/data/stages'
import { townsOf } from '../src/data/towns'
import { useGameStore } from '../src/stores/game'

beforeAll(loadAllData)
beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
})

const xy = () => REGIONS.find((r) => r.key === 'kalos-xy')!
type Game = ReturnType<typeof useGameStore>
/** 도전에 나오는 상대를 끝까지 이김. [이름, 포켓몬, 폼, 특성] */
function beatAll(game: Game) {
  const out: { name: string; species: string; form?: string; ability: string | null }[] = []
  while (game.league) {
    game.sendLeagueMon()
    const e = game.enemy!
    out.push({ name: e.trainer!.name, species: e.species, form: e.form, ability: game.enemyBattler()!.ability ?? null })
    game.onEnemyFainted()
  }
  return out
}

describe('상대의 메가진화', () => {
  test('챔피언 카르네의 가디안만 메가진화하고, 이기면 제패함 (6세대는 호연지방까지 제패해야 끝남)', () => {
    const game = gameIn('kalos-xy', { badges: true })
    expect(leagueOf(xy())!.map((t) => t.name)).toEqual(['파키라', '즈미', '간피', '드라세나', '카르네'])
    expect(game.startLeague('kalos-xy', false)).toBe(true)
    const foes = beatAll(game)
    expect(foes.filter((f) => f.form)).toEqual([{ name: '카르네', species: 'gardevoir', form: 'gardevoir-mega', ability: 'pixilate' }])
    expect(foes.at(-1)!.species).toBe('gardevoir')
    expect(game.leagueCleared).toContain('kalos-xy')
    expect(game.eraGen).toBe(6)
    // 메가스톤은 떨어뜨리지 않음
    expect(game.items['gardevoirite'] ?? 0).toBe(0)
  })

  test('메가진화한 상대는 그 모습의 타입·종족값으로 싸움', () => {
    const game = gameIn('kalos-xy', { badges: true })
    for (const id of ['flare-cafe', 'lysandre-labs', 'flare-hq']) game.obtained.push(questKey('kalos-xy', id))
    expect(game.startStory('kalos-xy', 'lysandre')).toBe(true)
    let last = game.enemyBattler()
    while (game.league) {
      game.sendLeagueMon()
      last = game.enemyBattler()
      game.onEnemyFainted()
    }
    expect(last!.species).toBe('gyarados-mega')
    expect(formOf('gyarados-mega')!.types).toEqual(['water', 'dark'])
    expect(game.questDone('kalos-xy', 'lysandre')).toBe(true)
  })
})

describe('칼로스지방 이벤트', () => {
  test('라이벌 세레나는 내 스타팅에게 유리한 쪽, 사나는 약한 쪽을 고름', () => {
    for (const [mine, serena, shauna] of [['chespin', 'delphox', 'froakie'], ['fennekin', 'greninja', 'chespin'], ['froakie', 'chesnaught', 'fennekin']] as const) {
      setActivePinia(createPinia())
      const game = gameIn('kalos-xy', { badges: true })
      game.party[0] = { ...member(mine, 100, ['flamethrower', 'surf', 'strength']) }
      game.caught = [mine]
      game.obtained.push(`kalos-xy:starters:${mine}`)
      expect(game.startStory('kalos-xy', 'rival-5')).toBe(true)
      expect(beatAll(game).at(-1)!.species, mine).toBe(serena)
      expect(game.startStory('kalos-xy', 'shauna-1')).toBe(true)
      expect(beatAll(game).map((f) => f.species), mine).toEqual([shauna])
    }
  })

  test('마스터타워: 사라 체육관을 이겨야 메가링, 루카리오나이트는 한 번만', () => {
    const game = gameIn('kalos-xy')
    expect(game.startStory('kalos-xy', 'rival-1')).toBe(true)
    beatAll(game)
    expect(game.questLockReason('kalos-xy', 'mega-ring')).toBeTruthy()
    for (const g of gymsOf(xy()).slice(0, 3)) game.badges.push(`kalos-xy:${g.id}`)
    for (let i = 0; i < 2; i++) {
      expect(game.startStory('kalos-xy', 'mega-ring')).toBe(true)
      beatAll(game)
    }
    expect(game.items['lucarionite']).toBe(1)
  })
})

describe('칼로스지방 스테이지', () => {
  test('프렌드사파리만 엔딩 후 스테이지이고 기남시티가 바로 앞에 있음', () => {
    const post = xy().stages.filter((s) => isPostgameStage(xy(), s))
    expect(post).toHaveLength(18)
    expect(new Set(post.map((s) => s.place))).toEqual(new Set(['프렌드사파리']))
    const kiloude = townsOf(xy()).find((t) => t.name === '기남시티')!
    expect(xy().stages[kiloude.at]!.id).toBe(post[0]!.id)
  })

  test('지형·날씨', () => {
    const of = (name: string) => xy().stages.find((s) => s.place === name && s.kind === 'land')!
    expect(stageTerrain(of('프로스트케이브'))).toBe('ice')
    expect(stageTerrain(of('황폐해진 호텔'))).toBe('building')
    expect(stageTerrain(of('비춤의 동굴'))).toBe('cave')
    expect(stageWeather(of('17번도로').id)).toBe('hail')
  })

  test('이전 저장 데이터(stageOrder 3~6, 장소 이름만 있던 때)의 스테이지는 이름이 같은 장소로', () => {
    const id = xy().id
    LEGACY_V6['kalos-xy']!.forEach((name, i) => {
      for (const order of [3, 4, 5, 6]) {
        const got = migrateLegacyStageId(`${id}-${i + 1}`, order).map((s) => findStage(s)?.stage.base)
        expect(new Set(got), `${order} ${name}`).toEqual(new Set([name]))
      }
    })
    // 하나지방은 stageOrder 6 부터 지금 순서
    const bw = REGIONS.find((r) => r.key === 'unova-bw')!.id
    expect(migrateLegacyStageId(`${bw}-100`, 6)).toEqual([`${bw}-100`])
    const game = useGameStore()
    game.$patch({ currentStageId: `${id}-29`, clearedStages: [`${bw}-5`, `${id}-2`], unlockedRegions: [1, bw, id] })
    game.validate(6)
    expect(findStage(game.currentStageId)?.stage.place).toBe('챔피언로드')
    expect(game.clearedStages).toContain(`${bw}-5`)
    expect(game.clearedStages.map((s) => findStage(s)!.stage.base)).toContain('백단숲')
  })
})
