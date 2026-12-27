// 관동지방 (레츠고! 피카츄·레츠고! 이브이): 파트너, 비술, 라이벌 진우, 코치·마스터 트레이너, 몇 번이든 하는 교환, 관동의 하늘, 멜탄
import { createPinia, setActivePinia } from 'pinia'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { gameIn, loadAllData, member } from './helpers'
import { contentsOf, questKey } from '../src/data/contents'
import { loadLearnMethods, speciesEntry } from '../src/data/dex'
import { encountersAt } from '../src/data/encounters'
import { evolutionsOf } from '../src/data/evolutions'
import { machineMovesOf, machinePlacesOf } from '../src/data/fieldGates'
import { badgeId, gymsOf } from '../src/data/gyms'
import { keyItemGiftsOf } from '../src/data/keyItemGifts'
import { isPostgameStage, leagueOf } from '../src/data/league'
import { LEGACY_V10 } from '../src/data/legacyStages'
import { isRide } from '../src/data/rides'
import { moveEffectText } from '../src/data/moveText'
import { findStage, migrateLegacyStageId, REGIONS, stageTerrain } from '../src/data/stages'
import { storyTrainers } from '../src/data/story'
import { tutorOptions, useGameStore } from '../src/stores/game'

beforeAll(() => Promise.all([loadAllData(), loadLearnMethods()]))
beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
})

const KEY = 'kanto-lgpe'
const lgpe = () => REGIONS.find((r) => r.key === KEY)!
type Game = ReturnType<typeof useGameStore>
/** 도전에 나오는 상대를 끝까지 이김 */
function beatAll(game: Game) {
  const out: { name: string; species: string; level: number }[] = []
  while (game.league) {
    game.sendLeagueMon()
    const e = game.enemy!
    out.push({ name: e.trainer!.name, species: e.species, level: e.level })
    game.onEnemyFainted()
  }
  return out
}
const done = (game: Game, ...ids: string[]) => game.obtained.push(...ids.map((id) => questKey(KEY, id)))

describe('파트너', () => {
  test('파트너는 개체값이 모두 31이고, 진화하지 않고, 세 도시에서 전용 기술을 배움', () => {
    const game = gameIn(KEY)
    expect(game.receiveMon(KEY, 'starters', 'eevee-starter')).toBe(true)
    const partner = game.party.at(-1)!
    expect(partner).toMatchObject({ species: 'eevee-starter', level: 5, ivs: [31, 31, 31, 31, 31, 31] })
    expect(evolutionsOf('eevee-starter')).toEqual([])
    expect(speciesEntry('eevee-starter')).toMatchObject({ num: 133, ko: '파트너 이브이' })
    const places = (sp: string) => Object.fromEntries(tutorOptions(sp).map((o) => [o.move, o.sources[0]!.place.slice(0, 2)]))
    expect(places('pikachu-starter')).toEqual({ 'zippy-zap': '블루', 'floaty-fall': '무지', 'splishy-splash': '연분' })
    expect(places('eevee-starter')).toMatchObject({ 'bouncy-bubble': '블루', 'sizzly-slide': '블루', 'glitzy-glow': '무지', 'sappy-seed': '연분', 'sparkly-swirl': '연분' })
    expect(moveEffectText('zippy-zap', 729)).toContain('반드시 급소에 맞는다')
    // 다른 하나는 리그를 제패한 뒤에
    expect(game.receiveMon(KEY, 'starters', 'pikachu-starter')).toBe(false)
    game.leagueCleared.push(KEY)
    expect(game.receiveMon(KEY, 'starters', 'pikachu-starter')).toBe(true)
  })

  test('진우는 내 파트너와 다른 쪽을 데리고 다님 (이벤트·챔피언 모두)', () => {
    for (const [mine, foe, late] of [['pikachu-starter', 'eevee', 'jolteon'], ['eevee-starter', 'pikachu', 'raichu']] as const) {
      setActivePinia(createPinia())
      const game = gameIn(KEY, { badges: true })
      expect(game.receiveMon(KEY, 'starters', mine)).toBe(true)
      done(game, 'parcel')
      expect(game.startStory(KEY, 'rival-1')).toBe(true)
      expect(beatAll(game).map((f) => f.species), mine).toEqual([foe])
      expect(game.startLeague(KEY, false), mine).toBe(true)
      const champion = beatAll(game).filter((f) => f.name === '진우').map((f) => f.species)
      expect(champion, mine).toContain(late)
      expect(champion).toHaveLength(6)
      expect(game.leagueCleared).toContain(KEY)
    }
  })
})

describe('비술', () => {
  test('네 비술을 받으면 비전 기술을 아는 포켓몬이 없어도 모두 지나감', () => {
    const game = gameIn(KEY)
    game.party[0]!.moves = ['flamethrower']
    const cave = lgpe().stages.find((s) => s.place === '챔피언로드')!
    expect(game.fieldMissing(cave.id)).toEqual(['surf', 'strength'])
    expect(game.monLockReason(KEY, 'old-amber', 'aerodactyl')).toContain('비술 사선베기')
    const gifts = keyItemGiftsOf(KEY)
    expect(gifts.map((g) => g.item).sort()).toEqual(['secret-cut', 'secret-fly', 'secret-strength', 'secret-surf'])
    game.rides = gifts.flatMap((g) => (isRide(g.item) ? [g.item] : []))
    for (const s of lgpe().stages) expect(game.fieldMissing(s.id), s.name).toEqual([])
    expect(game.monLockReason(KEY, 'old-amber', 'aerodactyl')).toBe('')
    expect(game.questLockReason(KEY, 'victory-road')).toBe('')
  })
})

describe('이벤트', () => {
  test('실프주식회사: 차 → 경비원 → 그린 → 로켓단 순서로 열리고, 배지 7개를 모으면 메가스톤', () => {
    const game = gameIn(KEY)
    expect(game.questLockReason(KEY, 'silph')).toBeTruthy()
    done(game, 'rocket-hideout', 'marowak-ghost', 'pokemon-tower')
    expect(game.questLockReason(KEY, 'blue-1')).toBeTruthy()
    expect(game.doQuest(KEY, 'tea')).toBe(true)
    expect(game.doQuest(KEY, 'saffron-guard')).toBe(true)
    expect(game.startStory(KEY, 'blue-1')).toBe(true)
    expect(beatAll(game).map((f) => f.species)).toEqual(['exeggutor', 'charizard'])
    expect(game.startStory(KEY, 'silph')).toBe(true)
    expect(new Set(beatAll(game).map((f) => f.name))).toEqual(new Set(['조무래기', '아폴로', '로사', '로이', '비주기']))
    expect(game.items['master-ball']).toBe(1)
    for (const g of gymsOf(lgpe()).slice(0, 6)) game.badges.push(badgeId(lgpe(), g))
    expect(game.doQuest(KEY, 'mega-stones')).toBe(false)
    game.badges.push(badgeId(lgpe(), gymsOf(lgpe())[6]!))
    expect(game.doQuest(KEY, 'mega-stones')).toBe(true)
    for (const id of ['venusaurite', 'charizardite-x', 'charizardite-y', 'blastoisinite']) expect(game.items[id], id).toBe(1)
  })

  test('마스터 트레이너 145명: 포켓몬마다 한 명, 엔딩 후 · 무지개시티의 11명을 이기면 레드', () => {
    const masters = contentsOf(KEY).filter((ct) => ct.quest?.id.startsWith('master-'))
    const foes = masters.flatMap((ct) => storyTrainers(KEY, ct.quest!.id)!)
    expect(foes).toHaveLength(145)
    expect(new Set(foes.map((t) => t.variants[0]![0]!.species)).size).toBe(145)
    for (const ct of masters) {
      expect(ct.quest!.cond?.league, ct.name).toBe(true)
      expect(ct.desc, ct.name).toContain(`${storyTrainers(KEY, ct.quest!.id)!.length}명`)
    }
    const game = gameIn(KEY, { badges: true, league: true })
    expect(game.startStory(KEY, 'red')).toBe(false)
    expect(game.startStory(KEY, 'master-celadon')).toBe(true)
    expect(beatAll(game)).toHaveLength(11)
    expect(game.startStory(KEY, 'red')).toBe(true)
    const red = beatAll(game)
    expect(red.map((f) => f.species)).toEqual(['pikachu', 'machamp', 'arcanine', 'lapras', 'snorlax', 'venusaur'])
    expect(red.every((f) => f.level === 85)).toBe(true)
  })

  test('승부 이벤트마다 상대가 있고, 상대가 있는 이벤트는 모두 목록에 있음', async () => {
    const duels = contentsOf(KEY).flatMap((c) => (c.quest?.battle ? [c.quest.id] : []))
    for (const id of duels) expect(storyTrainers(KEY, id), id).toBeTruthy()
    const { default: story } = await import('../src/data/story.json')
    expect([...duels].sort()).toEqual(Object.keys(story[KEY]).sort())
  })
})

describe('포켓몬 얻기', () => {
  test('알로라의 모습 교환은 몇 번이든', () => {
    const game = gameIn(KEY)
    for (let i = 0; i < 2; i++) {
      game.party.push(member('rattata', 12, ['tackle']))
      expect(game.tradeMon(KEY, 'trade-cerulean', 'rattata-alola'), `${i + 1}번째`).toBe(true)
      expect(game.party.at(-1)).toMatchObject({ species: 'rattata-alola', level: 12 })
    }
    expect(game.obtained).toEqual([])
    // 다른 지방의 교환은 한 번
    expect(contentsOf('kanto-rby').find((ct) => ct.get?.how === 'trade')!.get!.repeat).toBeUndefined()
  })

  test('전설의 포켓몬은 모든 능력이 올라 있고, 하늘의 새는 세 마리를 잡은 뒤 몇 번이든', () => {
    const game = gameIn(KEY, { badges: true, league: true })
    expect(game.contentLockReason(KEY, 'sky-birds')).toBeTruthy()
    expect(game.startSpecial(KEY, 'mewtwo', 'mewtwo')).toBe(true)
    expect(game.enemy).toMatchObject({ species: 'mewtwo', level: 70, stages: { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 } })
    setActivePinia(createPinia())
    const next = gameIn(KEY, { badges: true, league: true })
    next.caught.push('articuno', 'zapdos', 'moltres')
    expect(next.contentLockReason(KEY, 'sky-birds')).toBe('')
    expect(next.startSpecial(KEY, 'sky-birds', 'zapdos')).toBe(true)
    expect(findStage(next.currentStageId)!.stage.place).toBe('관동의 하늘')
  })

  test('멜탄은 멜탄의사탕으로만 멜메탈이 됨', () => {
    const game = gameIn(KEY)
    game.party[0] = member('meltan', 100, ['tackle'])
    expect(evolutionsOf('meltan').map((e) => e.to)).toEqual(['melmetal'])
    expect(game.tryLevelEvolution(game.party[0]!)).toBe(false)
    game.items['meltan-candy'] = 1
    expect(game.useEvolutionItem(0, evolutionsOf('meltan')[0]!)).toBe(true)
    expect(game.party[0]!.species).toBe('melmetal')
  })
})

describe('출현·스테이지', () => {
  test('출현 확률의 합은 100% 안팎', () => {
    for (const s of lgpe().stages) {
      const list = encountersAt(s.encounters!, 'day').filter((e) => !e.special)
      const sum = list.reduce((n, e) => n + e.rate, 0)
      expect(Math.abs(sum - 100), `${s.name} ${sum}`).toBeLessThan(1.5)
    }
  })

  test('블루시티동굴과 관동의 하늘은 엔딩 후', () => {
    const post = new Set(lgpe().stages.filter((s) => isPostgameStage(lgpe(), s)).map((s) => s.place))
    expect([...post]).toEqual(['블루시티동굴', '관동의 하늘'])
    expect(stageTerrain(lgpe().stages.find((s) => s.place === '관동의 하늘')!)).toBe('sky')
  })

  test('체육관 8곳과 리그: 관장 비주기는 배지 7개 뒤, 사천왕은 칸나·시바·국화·목호', () => {
    expect(gymsOf(lgpe()).map((g) => g.name)).toEqual(['웅', '이슬', '마티스', '민화', '독수', '초련', '강연', '비주기'])
    expect(leagueOf(lgpe())!.map((t) => t.name)).toEqual(['칸나', '시바', '국화', '목호', '진우'])
    const game = gameIn(KEY)
    expect(game.gymLockReason(KEY, 7)).toBeTruthy()
    for (const g of gymsOf(lgpe()).slice(0, 7)) game.badges.push(badgeId(lgpe(), g))
    expect(game.gymLockReason(KEY, 7)).toBe('')
  })

  test('기술머신 60개 가운데 관장·엔딩 후 코치 트레이너에게 받는 9개 말고는 자리를 앎', () => {
    const moves = machineMovesOf(KEY)
    const places = machinePlacesOf(KEY)
    expect(moves).toHaveLength(60)
    expect(moves.filter((m) => !places[m]).sort()).toEqual(['calm-mind', 'earthquake', 'fire-blast', 'headbutt', 'mega-drain', 'megahorn', 'scald', 'thunderbolt', 'toxic'])
  })

  test('이전 저장 데이터(stageOrder 10 까지)의 스테이지는 이름이 같은 장소로', () => {
    const id = lgpe().id
    LEGACY_V10[KEY]!.forEach((name, i) => {
      for (const order of [3, 7, 10]) {
        const got = migrateLegacyStageId(`${id}-${i + 1}`, order).map((s) => findStage(s)?.stage)
        expect(got.length, `${order} ${name}`).toBeGreaterThan(0)
        expect(got.every((s) => s!.place === name), `${order} ${name}`).toBe(true)
      }
    })
    const usum = REGIONS.find((r) => r.key === 'alola-usum')!.id
    expect(migrateLegacyStageId(`${usum}-40`, 10)).toEqual([`${usum}-40`])
  })
})
