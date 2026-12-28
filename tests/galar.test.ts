// 가라르지방 (소드·실드): 다이맥스·거다이맥스, 다이수프, 검왕·방패왕, 두 화석 복원, 맥스 레이드배틀, 챔피언컵, 확장팩, 로토무자전거
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { gameIn, loadAllData, member } from './helpers'
import { maxHpOf, moveData } from '../src/core/battle'
import { battleForm, formMove, gmaxFormFor, MAX_SOUP_COST, MAX_SOUP_ITEM, maxMove, NO_DYNAMAX } from '../src/core/gimmicks'
import { contentGet, contentsOf, obtainKey, questKey } from '../src/data/contents'
import { loadLearnMethods } from '../src/data/dex'
import { evolutionsOf } from '../src/data/evolutions'
import { fieldGateOf, machineMovesOf, machinePlacesOf } from '../src/data/fieldGates'
import { badgeId, gymsOf } from '../src/data/gyms'
import { gymRewardItem } from '../src/data/gymRewards'
import { keyItemGiftsOf } from '../src/data/keyItemGifts'
import { isPostgameStage, leagueOf, leagueWord } from '../src/data/league'
import { LEGACY_V11 } from '../src/data/legacyStages'
import { isRide } from '../src/data/rides'
import { findStage, migrateLegacyStageId, REGIONS } from '../src/data/stages'
import { storyTrainers } from '../src/data/story'
import { townsOf } from '../src/data/towns'
import { foeGmaxForm, tutorOptions, useGameStore } from '../src/stores/game'

beforeAll(() => Promise.all([loadAllData(), loadLearnMethods()]))
let now = Date.UTC(2026, 0, 1, 3)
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

const KEY = 'galar-swsh'
const SHIELD = 'galar-swsh:shield'
const galar = () => REGIONS.find((r) => r.key === KEY)!
type Game = ReturnType<typeof useGameStore>
const move = (id: string) => moveData(id)!
const done = (game: Game, ...ids: string[]) => game.obtained.push(...ids.map((id) => questKey(KEY, id)))
function run(game: Game, ms: number, stop?: () => boolean) {
  for (let t = 0; t < ms && !stop?.(); t += 100) {
    now += 100
    vi.setSystemTime(now)
    game.tick(100)
  }
}
/** 도전에 나오는 상대를 끝까지 이김 */
function beatAll(game: Game) {
  const out: { name: string; species: string; level: number; dynamax?: true | 'gmax' }[] = []
  while (game.league) {
    game.sendLeagueMon()
    const e = game.enemy!
    out.push({ name: e.trainer!.name, species: e.species, level: e.level, ...(e.dynamax && { dynamax: e.dynamax }) })
    game.onEnemyFainted()
  }
  return out
}

describe('다이맥스', () => {
  test('거다이맥스할 수 있는 포켓몬은 전용 기술을 쓰고, 다른 타입 기술은 보통 다이맥스 기술', () => {
    const form = gmaxFormFor('charizard')!.id
    expect(maxMove(move('flamethrower'), form).ko).toBe('거다이옥염')
    expect(maxMove(move('flamethrower')).ko).toBe('다이번')
    expect(maxMove(move('air-slash'), form).ko).toBe('다이제트')
    expect(gmaxFormFor('pidgeot')).toBeUndefined()
    expect([...NO_DYNAMAX].sort()).toEqual(['eternatus', 'zacian', 'zamazenta'])
  })

  test('다이수프: 다이버섯 3개로 거다이맥스할 수 있게 되고, 다시 먹이면 원래대로', () => {
    const game = gameIn(KEY)
    game.items[MAX_SOUP_ITEM] = MAX_SOUP_COST * 2 + 1
    game.party = [member('charizard', 60), member('pidgeot', 60)]
    expect(game.memberGmaxForm(game.party[0]!)).toBeUndefined()
    expect(game.feedMaxSoup(1)).toBe(false)
    expect(game.feedMaxSoup(0)).toBe(true)
    expect(game.memberGmaxForm(game.party[0]!)).toBe('charizard-gmax')
    expect(game.items[MAX_SOUP_ITEM]).toBe(MAX_SOUP_COST + 1)
    expect(game.feedMaxSoup(0)).toBe(true)
    expect(game.party[0]!.gmax).toBeUndefined()
    expect(game.feedMaxSoup(0)).toBe(false) // 다이버섯이 모자람
    expect(game.items[MAX_SOUP_ITEM]).toBe(1)
  })

  test('상대의 다이맥스는 3턴 뒤에 끝나고 HP가 절반으로 돌아옴', () => {
    const game = gameIn(KEY)
    game.party = [member('blissey', 100, ['growl'])]
    expect(game.startGym(KEY, 0)).toBe(true)
    // 아킬의 마지막 포켓몬 백솜모카는 다이맥스함
    for (;;) {
      game.sendLeagueMon()
      if (game.enemy!.dynamax) break
      game.onEnemyFainted()
    }
    const e = game.enemy!
    expect(e.species).toBe('eldegoss')
    const hp = () => maxHpOf({ ...e, evs: e.evs ?? [], dynamax: !!e.dyna })
    const max = hp()
    const turns: (number | undefined)[] = [e.dyna]
    for (let i = 0; i < 3; i++) {
      game.party[0]!.hp = null
      game.resolveTurn('growl')
      turns.push(game.enemy?.dyna)
    }
    expect(turns).toEqual([3, 2, 1, undefined])
    expect(hp()).toBe(max / 2)
    expect(game.enemy!.hp ?? max / 2).toBeLessThanOrEqual(max / 2)
  })

  test('자시안·자마젠타는 녹슨검·녹슨방패를 지니면 모습과 아이언헤드가 바뀜', () => {
    const b = (species: string, held?: Record<string, number>) => ({ species, level: 70, hp: 100, held })
    expect(battleForm(b('zacian', { 'rusted-sword': 1 }), 100)?.id).toBe('zacian-crowned')
    expect(battleForm(b('zamazenta', { 'rusted-shield': 1 }), 100)?.id).toBe('zamazenta-crowned')
    expect(battleForm(b('zacian', { 'rusted-shield': 1 }), 100)).toBeUndefined()
    expect(formMove('zacian-crowned', move('iron-head'))).toMatchObject({ ko: '거수참', power: 100 })
    expect(formMove('zamazenta-crowned', move('iron-head'))).toMatchObject({ ko: '거수탄' })
    expect(formMove('zacian', move('iron-head'))).toBeUndefined()
  })
})

describe('체육관·챔피언컵', () => {
  test('네 번째·여섯 번째 관장은 버전마다 다르고, 보상 기술머신도 다름', () => {
    expect(gymsOf(galar()).map((g) => g.name)).toEqual(['아킬', '야청', '순무', '채두', '포플러', '마쿠와', '두송', '금랑'])
    expect(gymsOf(galar(), SHIELD).map((g) => g.name)).toEqual(['아킬', '야청', '순무', '어니언', '포플러', '멜론', '두송', '금랑'])
    const reward = (i: number, list = KEY) => gymRewardItem(KEY, gymsOf(galar(), list)[i]!, list)
    expect(reward(3)).not.toBe(reward(3, SHIELD))
    expect(reward(5)).not.toBe(reward(5, SHIELD))
    // 두송만 다이맥스를 쓰지 않음
    for (const list of [KEY, SHIELD])
      for (const g of gymsOf(galar(), list)) expect(g.variants[0]!.some((m) => m.dynamax), g.name).toBe(g.name !== '두송')
  })

  test('금랑에게는 다른 배지 7개를 모은 뒤에 도전할 수 있음', () => {
    const game = gameIn(KEY)
    expect(game.gymLockReason(KEY, 7)).toContain('7개')
    for (const g of gymsOf(galar()).slice(0, 7)) game.badges.push(badgeId(galar(), g))
    expect(game.gymLockReason(KEY, 7)).toBe('')
  })

  test('챔피언컵: 마지막은 무한다이노와 단델이고, 단델은 내 스타팅에게 강한 쪽을 가짐', () => {
    expect(leagueWord(galar())).toBe('챔피언컵')
    for (const [mine, leon, hop] of [['grookey', 'cinderace', 'sobble'], ['scorbunny', 'inteleon', 'grookey'], ['sobble', 'rillaboom', 'scorbunny']] as const) {
      setActivePinia(createPinia())
      const game = gameIn(KEY, { badges: true })
      expect(game.receiveMon(KEY, 'starters', mine)).toBe(true)
      expect(game.startStory(KEY, 'hop-1')).toBe(true)
      expect(beatAll(game).map((f) => f.species), mine).toEqual(['wooloo', hop])
      expect(game.startLeague(KEY, false)).toBe(true)
      const foes = beatAll(game)
      expect([...new Set(foes.map((f) => f.name))]).toEqual(['비트', '야청', '채두', '금랑', '로즈', '무한다이노', '단델'])
      const last = foes.filter((f) => f.name === '단델')
      expect(last.map((f) => f.species), mine).toContain(leon)
      expect(last.at(-1)).toMatchObject({ species: 'charizard', level: 65, dynamax: 'gmax' })
      expect(game.leagueCleared).toContain(KEY)
    }
    const eternatus = leagueOf(galar())!.find((t) => t.name === '무한다이노')!
    expect(eternatus.variants[0]!.map((m) => m.form)).toEqual([undefined, 'eternatus-eternamax'])
    // 원작처럼 시합 사이에 회복함
    expect(leagueOf(galar())!.slice(1).every((t) => t.heal)).toBe(true)
  })

  test('확장팩의 스테이지는 엔딩 후', () => {
    const post = galar().stages.filter((s) => isPostgameStage(galar(), s)).map((s) => s.place)
    for (const p of ['청량한 습지초원', '허니컴섬', '출발의 설원', '다이맥스나무 언덕']) expect(post).toContain(p)
    for (const p of ['꾸벅졸음숲 (깊은 곳)', '10번도로']) expect(post).not.toContain(p)
  })
})

describe('이동 수단·마을', () => {
  test('물 위는 로토무자전거의 아쿠아모드로 달리고, 9번도로에서 받음', () => {
    const gifts = keyItemGiftsOf(KEY)
    expect(gifts.map((g) => g.item)).toEqual(expect.arrayContaining(['super-rod', 'flying-taxi', 'bicycle', 'rotom-aqua']))
    expect(isRide('rotom-aqua')).toBe(true)
    expect(gifts.find((g) => g.item === 'rotom-aqua')!.gate).toBe('9번도로')
    const lakeside = galar().stages.find((s) => s.place === '2번도로 (호수 건너편)')!
    expect(fieldGateOf(KEY, lakeside.place)?.moves).toEqual(['surf'])
  })

  test('마을이 이야기 순서대로 있음', () => {
    expect(townsOf(galar()).map((t) => t.name)).toEqual([
      '펄롱마을', '브래시마을', '엔진시티', '터프마을', '바우마을', '너클시티', '래터럴마을', '아라베스크마을', '키르쿠스마을', '스파이크마을', '슛시티', '마스터 도장', '프리즈마을',
    ])
  })
})

describe('스토리', () => {
  test('소도와 실디를 이기면 녹슨검·녹슨방패를 받고, 자시안·자마젠타가 나타남', () => {
    const game = gameIn(KEY, { league: true, badges: true })
    expect(game.monLockReason(KEY, 'heroes', 'zacian')).not.toBe('')
    done(game, 'fog-1', 'rose-tower', 'shrine')
    for (const id of ['hop-8', 'siblings-1', 'rampage-1', 'siblings-2', 'rampage-2', 'siblings-3']) {
      expect(game.questLockReason(KEY, id), id).toBe('')
      expect(game.startStory(KEY, id), id).toBe(true)
      const foes = beatAll(game)
      if (id.startsWith('rampage')) expect(foes.filter((f) => f.name !== '비트').every((f) => f.dynamax), id).toBe(true)
    }
    expect(game.items).toMatchObject({ 'rusted-sword': 1, 'rusted-shield': 1 })
    expect(game.monLockReason(KEY, 'heroes', 'zacian')).toBe('')
  })

  test('갑옷의 외딴섬: 수행을 마치면 치고마를 받고, 두 족자로 우라오스의 태세가 갈림', () => {
    const game = gameIn(KEY, { league: true, badges: true })
    for (const id of ['dojo-rival-1', 'mustard-1', 'trial-1', 'trial-2', 'trial-3']) {
      const ok = contentsOf(KEY).find((c) => c.quest?.id === id)!.quest!.battle ? game.startStory(KEY, id) : game.doQuest(KEY, id)
      expect(ok, id).toBe(true)
      beatAll(game)
    }
    expect(game.items[MAX_SOUP_ITEM]).toBe(3)
    expect(game.receiveMon(KEY, 'kubfu', 'kubfu')).toBe(true)
    expect(game.receiveMon(KEY, 'dojo-starters', 'bulbasaur')).toBe(true)
    expect(game.party.at(-1)).toMatchObject({ species: 'bulbasaur', gmax: true })
    expect(evolutionsOf('kubfu').map((e) => e.to).sort()).toEqual(['urshifu-rapid-strike', 'urshifu-single-strike'])
    for (const id of ['tower-darkness', 'tower-waters']) {
      expect(game.startStory(KEY, id)).toBe(true)
      beatAll(game)
    }
    expect(game.items).toMatchObject({ 'scroll-of-darkness': 1, 'scroll-of-waters': 1 })
  })

  test('스토리의 트레이너는 모두 우리 이름을 가짐', () => {
    for (const ct of contentsOf(KEY)) if (ct.quest?.battle) for (const t of storyTrainers(KEY, ct.quest.id)!) expect(t.name, ct.name).toMatch(/[가-힣]/)
  })
})

describe('화석·레이드배틀·전설', () => {
  test('가라르 파오리는 대파를 사용하면 창파나이트로 진화함', () => {
    const game = gameIn(KEY)
    game.party.push(member('farfetchd-galar', 30, ['peck']))
    const e = evolutionsOf('farfetchd-galar')[0]!
    expect(game.useEvolutionItem(1, e)).toBe(false)
    game.items.stick = 1
    expect(game.useEvolutionItem(1, e)).toBe(true)
    expect(game.party[1]!.species).toBe('sirfetchd')
  })

  test('화석은 두 개를 합쳐 복원함', () => {
    const game = gameIn(KEY)
    expect(game.receiveMon(KEY, 'restore', 'dracozolt')).toBe(false)
    game.items['fossilized-bird'] = 1
    expect(game.receiveMon(KEY, 'restore', 'dracozolt')).toBe(false)
    game.items['fossilized-drake'] = 1
    expect(game.receiveMon(KEY, 'restore', 'dracozolt')).toBe(true)
    expect(game.party.at(-1)).toMatchObject({ species: 'dracozolt', level: 10 })
    expect(game.items['fossilized-bird'] ?? 0).toBe(0)
    expect(game.receiveMon(KEY, 'dig-fossil', 'arctovish')).toBe(true)
    expect(game.items).toMatchObject({ 'fossilized-fish': 1, 'fossilized-dino': 1 })
  })

  test('맥스 레이드배틀: 거다이맥스한 채로 나타나고, 잡으면 거다이맥스할 수 있음', () => {
    const game = gameIn(KEY)
    expect(game.monLockReason(KEY, 'max-raid', 'lapras')).not.toBe('') // 배지 8개
    for (const g of gymsOf(galar())) game.badges.push(badgeId(galar(), g))
    for (const m of contentGet(KEY, 'max-raid')!.get!.mons) expect(gmaxFormFor(m.p), m.p).toBeDefined()
    expect(game.startSpecial(KEY, 'max-raid', 'lapras')).toBe(true)
    expect(foeGmaxForm(game.enemy!)).toBe('lapras-gmax')
    // 저장하고 불러와도 그대로
    expect(JSON.parse(JSON.stringify(game.enemy)).dyna).toBeGreaterThan(100)
    game.items['master-ball'] = 1
    expect(game.throwBall('master-ball')).toBe(true)
    run(game, 20_000, () => !game.enemy)
    const got = game.party.find((m) => m.species === 'lapras')!
    expect(got.gmax).toBe(true)
    expect(got.hp ?? 0).toBeLessThanOrEqual(400)
    expect(game.obtained).not.toContain(obtainKey(KEY, 'max-raid', 'lapras'))
  })

  test('레지기가스는 다섯 레지 포켓몬을 잡은 뒤에', () => {
    const game = gameIn(KEY, { league: true, badges: true })
    expect(game.monLockReason(KEY, 'new-regis', 'regieleki')).not.toBe('')
    game.caught.push('regirock', 'regice', 'registeel')
    expect(game.monLockReason(KEY, 'new-regis', 'regieleki')).toBe('')
    expect(game.monLockReason(KEY, 'regigigas', 'regigigas')).not.toBe('')
    game.caught.push('regieleki', 'regidrago')
    expect(game.monLockReason(KEY, 'regigigas', 'regigigas')).toBe('')
  })
})

describe('데이터', () => {
  test('기술레코드는 다리아래 벌판, 관장이 주는 기술머신은 장소가 없음', () => {
    const places = machinePlacesOf(KEY)
    expect(machineMovesOf(KEY)).toHaveLength(200)
    expect(places['swords-dance']).toEqual(['다리아래 벌판'])
    expect(places.fly).toEqual(['래터럴마을'])
    for (const m of ['magical-leaf', 'whirlpool', 'draining-kiss', 'breaking-swipe']) expect(places[m]).toBeUndefined()
  })

  test('기술가르침: 갑옷의 외딴섬 기술은 마스터 도장, 궁극 기술은 슛시티', () => {
    const at = (sp: string) => Object.fromEntries(tutorOptions(sp).flatMap((o) => o.sources.filter((s) => s.region === KEY).map((s) => [o.move, s.place])))
    expect(at('rillaboom')).toMatchObject({ 'frenzy-plant': '슛시티', 'grass-pledge': '너클시티', 'grassy-glide': '마스터 도장' })
    expect(at('dragapult')).toMatchObject({ 'draco-meteor': '키르쿠스마을 영웅의 탕' })
    expect(at('corviknight')).toMatchObject({ 'steel-beam': '엔진시티' })
  })

  test('이전 저장 데이터(stageOrder 11 까지)의 스테이지는 이름이 같은 장소로', () => {
    const id = galar().id
    LEGACY_V11[KEY]!.forEach((name, i) => {
      for (const order of [3, 7, 11]) {
        const got = migrateLegacyStageId(`${id}-${i + 1}`, order).map((s) => findStage(s)?.stage)
        expect(got.length, `${order} ${name}`).toBeGreaterThan(0)
        expect(got.every((s) => s!.place === name), `${order} ${name}`).toBe(true)
      }
    })
    const lgpe = REGIONS.find((r) => r.key === 'kanto-lgpe')!.id
    expect(migrateLegacyStageId(`${lgpe}-40`, 11)).toEqual([`${lgpe}-40`])
  })
})
