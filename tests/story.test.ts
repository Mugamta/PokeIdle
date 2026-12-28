// 스토리 이벤트(라이벌·악의 조직·심부름)·중요한 도구: 데이터 검사 + 스토어 동작
import { createPinia, setActivePinia } from 'pinia'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { gameIn, loadAllData, member } from './helpers'
import { speciesOf } from '../src/core/battle'
import { contentGet, contentQuest, contentsInTown, contentsOf, questKey } from '../src/data/contents'
import { dexData } from '../src/data/dex'
import { machineOfMove } from '../src/data/gymRewards'
import { gymsOf } from '../src/data/gyms'
import { keyItemGiftsOf } from '../src/data/keyItemGifts'
import { regionPlayable } from '../src/data/league'
import { findStage, REGIONS } from '../src/data/stages'
import STORY_JSON from '../src/data/story.json'
import { questRewards, RIVAL_VARIANT, storyTrainers } from '../src/data/story'
import { townsOf } from '../src/data/towns'
import { runLabel, runTeam, useGameStore } from '../src/stores/game'

beforeAll(loadAllData)
beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
})

const playable = REGIONS.filter((r) => regionPlayable(r))
const quests = () => playable.flatMap((r) => contentsOf(r.key).flatMap((ct) => (ct.quest ? [{ region: r, ct, q: ct.quest }] : [])))
/** 진행 중인 도전을 끝까지 이김 */
function win(game: ReturnType<typeof useGameStore>) {
  while (game.league) {
    game.sendLeagueMon()
    game.onEnemyFainted()
  }
}

describe('이벤트 데이터', () => {
  test('id 가 지방 안에서 겹치지 않고, 조건·도구가 가리키는 이벤트가 같은 지방에 있음', () => {
    const problems: string[] = []
    for (const r of playable) {
      const list = contentsOf(r.key)
      const ids = list.flatMap((ct) => (ct.quest ? [ct.quest.id] : []))
      ids.forEach((id, i) => ids.indexOf(id) !== i && problems.push(`${r.key} ${id} 겹침`))
      // 'q' 는 이벤트 기록의 key 에 쓰므로 포켓몬 콘텐츠의 id 로 쓸 수 없음
      if (list.some((ct) => ct.get?.id === 'q')) problems.push(`${r.key} get id q`)
      for (const ct of list)
        for (const id of [...(ct.quest?.cond?.quest ?? []), ...(ct.get?.cond?.quest ?? []), ...(ct.from ? [ct.from] : [])])
          if (!ids.includes(id)) problems.push(`${r.key} ${ct.name}: 이벤트 ${id} 없음`)
    }
    expect(problems).toEqual([])
  })

  test('승부 이벤트마다 상대가 있고, 쓰이지 않는 상대는 없음', () => {
    const battles = quests().filter(({ q }) => q.battle).map(({ region, q }) => `${region.key} ${q.id}`)
    const data = Object.entries(STORY_JSON as Record<string, object>).flatMap(([key, m]) => Object.keys(m).map((id) => `${key} ${id}`))
    expect([...battles].sort()).toEqual([...data].sort())
  })

  test('배지 조건은 모을 수 있는 배지 수 이하, 해결했을 때의 글이 있음', () => {
    for (const { region, q } of quests()) {
      expect(q.text.length, `${region.key} ${q.id}`).toBeGreaterThan(5)
      if (q.cond?.badges) expect(q.cond.badges, `${region.key} ${q.id}`).toBeLessThanOrEqual(gymsOf(region).length)
      for (const p of q.cond?.caught ?? []) expect(speciesOf(p), p).toBeTruthy()
    }
  })

  test('보상 아이템·기술이 실제로 있음', () => {
    for (const { region, q } of quests())
      for (const [id, n] of q.reward ?? []) {
        expect(n, `${region.key} ${q.id}`).toBeGreaterThan(0)
        if (id.startsWith('move:')) expect(dexData.value!.movesById[id.slice(5)], id).toBeTruthy()
        else expect(dexData.value!.items[id], `${region.key} ${q.id} ${id}`).toBeTruthy()
      }
    // 이 게임에 기술머신이 없는 기술은 주지 않음
    expect(questRewards({ reward: [['move:flash', 1], ['potion', 2]] })).toEqual([...(machineOfMove('flash') ? [[machineOfMove('flash'), 1]] : []), ['potion', 2]])
  })

  test('트레이너: 포켓몬·기술이 실제로 있고 레벨이 1~100, 1~6마리', () => {
    const problems: string[] = []
    for (const [key, events] of Object.entries(STORY_JSON))
      for (const id of Object.keys(events))
        for (const t of storyTrainers(key, id)!) {
          if (!t.title || !t.name || t.champion) problems.push(`${key} ${id} 이름`)
          for (const team of t.variants) {
            if (team.length < 1 || team.length > 6) problems.push(`${key} ${id} ${t.name}: ${team.length}마리`)
            for (const m of team) {
              if (!speciesOf(m.species)) problems.push(`${key} ${id}: ${m.species}`)
              if (!(m.level >= 1 && m.level <= 100)) problems.push(`${key} ${id} ${m.species}: Lv ${m.level}`)
              if (m.moves?.some((mv) => !dexData.value!.movesById[mv])) problems.push(`${key} ${id} ${m.species}: 기술 ${m.moves}`)
            }
          }
        }
    expect(problems).toEqual([])
  })

  test('라이벌 엔트리는 [물, 풀, 불꽃] 순서 (벨·사나·하우·호브는 플레이어의 스타팅에게 약한 쪽을 고르므로 [풀, 불꽃, 물])', () => {
    let checked = 0
    for (const [key, events] of Object.entries(STORY_JSON))
      for (const id of Object.keys(events))
        for (const t of storyTrainers(key, id)!) {
          if (t.variants.length < 2) continue
          // 글라디오는 실버디가 지닌 메모리의 타입으로 고름
          if (t.name === '글라디오') {
            expect(t.variants.map((v) => v.find((m) => m.species === 'silvally')!.item), `${key} ${id}`).toEqual(['water-memory', 'grass-memory', 'fire-memory'])
            continue
          }
          // 레츠고의 진우는 내 파트너와 다른 쪽 (피카츄 → 이브이 계열, 이브이 → 피카츄 계열)
          if (t.name === '진우') {
            const last = t.variants.map((v) => v.at(-1)!.species)
            expect([['eevee', 'pikachu'], ['jolteon', 'raichu']], `${key} ${id}`).toContainEqual(last)
            continue
          }
          expect(t.variants, `${key} ${id}`).toHaveLength(3)
          const types = ['벨', '사나', '하우', '호브'].includes(t.name) ? ['grass', 'fire', 'water'] : ['water', 'grass', 'fire']
          checked++
          t.variants.forEach((team, i) => {
            // 이 엔트리에만 있는 포켓몬(스타팅 계열) 중에 그 타입이 있음
            const own = team.filter((m) => !t.variants.every((v) => v.some((x) => x.species === m.species)))
            expect(own.some((m) => speciesOf(m.species)!.types.includes(types[i]!)), `${key} ${id} ${types[i]}`).toBe(true)
          })
        }
    expect(checked).toBeGreaterThan(20)
  })

  test('파이어레드·리프그린은 일곱섬의 비전머신도 받음', () => {
    const moves = (key: string) => keyItemGiftsOf(key).flatMap((g) => (g.move ? [g.move] : []))
    expect(moves('kanto-frlg')).toEqual(expect.arrayContaining(['rock-smash', 'waterfall']))
    expect(moves('kanto-rby')).not.toContain('waterfall')
    expect(moves('johto-gs')).toContain('rock-smash')
  })
})

describe('이벤트 진행', () => {
  test('승부 이벤트: 그곳에서 차례로 싸우고, 이기면 보상을 한 번만 받고 원래 자리로', () => {
    const game = gameIn('johto-gs')
    const from = game.currentStageId
    expect(game.questDone('johto-gs', 'slowpoke-well')).toBe(false)
    expect(game.doQuest('johto-gs', 'slowpoke-well')).toBe(false)
    expect(game.startStory('johto-gs', 'slowpoke-well')).toBe(true)
    expect(game.league).toMatchObject({ region: 'johto-gs', story: 'slowpoke-well', from })
    expect(runLabel(game.league!)).toBe('이벤트 승부')
    expect(findStage(game.currentStageId)!.stage.place).toBe('야돈우물')
    game.sendLeagueMon()
    expect(game.enemy).toMatchObject({ boss: true, trainer: { title: '로켓단' } })
    // 도전 중에는 다른 이벤트를 시작할 수 없음
    expect(game.startStory('johto-gs', 'rival-1')).toBe(false)
    win(game)
    expect(game.currentStageId).toBe(from)
    expect(game.questDone('johto-gs', 'slowpoke-well')).toBe(true)
    expect(game.contentDone('johto-gs', contentQuest('johto-gs', 'slowpoke-well')!)).toBe(true)
    expect(game.items['lure-ball']).toBe(1)
    // 다시 이겨도 보상·기록은 그대로
    expect(game.startStory('johto-gs', 'slowpoke-well')).toBe(true)
    win(game)
    expect(game.items['lure-ball']).toBe(1)
    expect(game.obtained.filter((k) => k === questKey('johto-gs', 'slowpoke-well'))).toHaveLength(1)
  })

  test('모든 승부 이벤트를 처음부터 끝까지 진행할 수 있음 (포켓몬마다 기술이 있음)', () => {
    for (const r of playable) {
      setActivePinia(createPinia())
      const game = gameIn(r.key, { league: true, badges: true })
      for (const ct of contentsOf(r.key)) for (const id of [ct.quest?.cond?.quest ?? []].flat()) if (!game.questDone(r.key, id)) game.obtained.push(questKey(r.key, id))
      for (const ct of contentsOf(r.key)) {
        if (!ct.quest?.battle) continue
        for (const p of ct.quest.cond?.caught ?? []) if (!game.caught.includes(p)) game.caught.push(p)
        // 요일·밤 조건은 여기서 보지 않음
        const lock = game.questLockReason(r.key, ct.quest.id)
        if (/요일|밤/.test(lock)) continue
        expect(lock, `${r.key} ${ct.name}`).toBe('')
        expect(game.startStory(r.key, ct.quest.id), `${r.key} ${ct.name}`).toBe(true)
        let n = 0
        while (game.league) {
          game.sendLeagueMon()
          expect(game.enemy!.moves!.length, `${r.key} ${ct.name} ${game.enemy!.species}`).toBeGreaterThan(0)
          game.onEnemyFainted()
          n++
        }
        const variant = game.storyVariant(r.key, ct.quest.id)
        expect(n).toBe(storyTrainers(r.key, ct.quest.id)!.reduce((a, t) => a + runTeam({ variant }, t).length, 0))
        expect(game.questDone(r.key, ct.quest.id)).toBe(true)
      }
    }
  })

  test('지거나 떠나면 해결되지 않고 다시 도전할 수 있음', () => {
    const game = gameIn('kanto-rby')
    expect(game.startStory('kanto-rby', 'silph')).toBe(game.questLockReason('kanto-rby', 'silph') === '')
    game.league = null
    expect(game.startStory('kanto-rby', 'nugget-bridge')).toBe(true)
    game.sendLeagueMon()
    game.retreat()
    expect(game.league).toBeNull()
    expect(game.faint).not.toBeNull()
    expect(game.questDone('kanto-rby', 'nugget-bridge')).toBe(false)
    expect(game.startStory('kanto-rby', 'nugget-bridge')).toBe(false) // 회복 중
    game.faint = null
    expect(game.startStory('kanto-rby', 'nugget-bridge')).toBe(true)
    game.moveTo(REGIONS[0]!.stages[0]!.id)
    expect(game.league).toBeNull()
    expect(game.obtained).toEqual([])
  })

  test('먼저 해야 하는 이벤트·장소·배지를 알려 줌', () => {
    const fresh = useGameStore()
    fresh.validate()
    fresh.chooseStarter(member())
    expect(fresh.questLockReason('kanto-rby', 'nugget-bridge')).toContain('도착')
    expect(fresh.startStory('kanto-rby', 'nugget-bridge')).toBe(false)

    setActivePinia(createPinia())
    const game = gameIn('johto-gs')
    expect(game.questLockReason('johto-gs', 'rival-2')).toBe('「야돈우물 로켓단」을 먼저 해결해야 합니다')
    expect(game.questLockReason('johto-gs', 'lighthouse')).toMatch(/비전신약.*먼저 받아야 합니다/)
    expect(game.questLockReason('johto-gs', 'red')).toContain('배지 16개')
    // 태권왕을 이겨야 배루키를 받음
    expect(game.monLockReason('johto-gs', 'tyrogue', 'tyrogue')).toContain('태권왕')
    expect(game.startStory('johto-gs', 'karate-king')).toBe(true)
    win(game)
    expect(game.receiveMon('johto-gs', 'tyrogue', 'tyrogue')).toBe(true)
  })

  test('싸우지 않는 이벤트·도구: 조건을 채우면 바로 해결되고 다시 받지 못함', () => {
    const game = gameIn('johto-gs')
    expect(game.doQuest('johto-gs', 'lighthouse')).toBe(false)
    const potion = contentQuest('johto-gs', 'secret-potion')!
    for (const id of potion.quest.cond?.quest ?? []) game.obtained.push(questKey('johto-gs', id))
    expect(game.doQuest('johto-gs', 'secret-potion')).toBe(true)
    expect(game.doQuest('johto-gs', 'lighthouse')).toBe(true)
    expect(game.doQuest('johto-gs', 'mystery-egg')).toBe(true)
    expect(game.items['poke-ball']).toBeGreaterThanOrEqual(5)
    const balls = game.items['poke-ball']
    expect(game.doQuest('johto-gs', 'mystery-egg')).toBe(false)
    expect(game.items['poke-ball']).toBe(balls)
  })

  test('기록은 난이도마다 따로, 진행 중인 승부는 저장 데이터와 맞지 않으면 취소', () => {
    const game = gameIn('johto-gs')
    game.doQuest('johto-gs', 'mystery-egg')
    game.setDifficulty('normal')
    expect(game.questDone('johto-gs', 'mystery-egg')).toBe(false)
    game.setDifficulty('easy')
    expect(game.questDone('johto-gs', 'mystery-egg')).toBe(true)

    expect(game.startStory('johto-gs', 'slowpoke-well')).toBe(true)
    game.validate()
    expect(game.league?.story).toBe('slowpoke-well')
    game.league!.story = 'no-such-event'
    game.validate()
    expect(game.league).toBeNull()
  })

  test('라이벌은 그 지방에서 받은 스타팅(없으면 처음 고른 포켓몬)에게 유리한 타입을 데리고 나옴', () => {
    const ace = (key: string, id: string) => {
      const game = useGameStore()
      const t = storyTrainers(key, id)!.find((x) => x.variants.length > 1)!
      return runTeam({ variant: game.storyVariant(key, id) }, t).map((m) => m.species)
    }
    const game = gameIn('johto-gs') // 처음 고른 포켓몬: 리자몽 (불꽃)
    expect(game.storyVariant('johto-gs', 'rival-1')).toBe(RIVAL_VARIANT.fire)
    expect(ace('johto-gs', 'rival-1')).toContain('totodile')
    game.receiveMon('johto-gs', 'starters', 'totodile')
    expect(ace('johto-gs', 'rival-1')).toContain('chikorita')
    // 리그를 제패하고 다른 스타팅을 받아도 처음 받은 것 기준
    game.leagueCleared.push('johto-gs')
    game.receiveMon('johto-gs', 'starters', 'chikorita')
    expect(ace('johto-gs', 'rival-1')).toContain('chikorita')
    expect(ace('kanto-rby', 'rival-1')).toContain('squirtle')
  })

  test('특별 포켓몬의 이벤트 조건: 라디오탑을 되찾아 깃털을 얻어야 칠색조·루기아를 만남', () => {
    const game = gameIn('johto-gs', { league: true, badges: true })
    for (const id of ['ho-oh', 'lugia']) {
      const g = contentGet('johto-gs', id)!.get!
      expect(game.monLockReason('johto-gs', id, g.mons[0]!.p)).toContain('「')
    }
    // 깃털까지의 이벤트를 앞에서부터 차례로
    for (let left = 200; left-- && game.contentLockReason('johto-gs', 'ho-oh'); ) {
      const next = contentsOf('johto-gs').find((ct) => ct.quest && !game.questDone('johto-gs', ct.quest.id) && !game.questLockReason('johto-gs', ct.quest.id))
      if (!next) break
      if (next.quest!.battle) {
        expect(game.startStory('johto-gs', next.quest!.id), next.name).toBe(true)
        win(game)
      } else expect(game.doQuest('johto-gs', next.quest!.id), next.name).toBe(true)
    }
    expect(game.contentLockReason('johto-gs', 'ho-oh')).toBe('')
    expect(game.contentLockReason('johto-gs', 'lugia')).toBe('')
    expect(game.startSpecial('johto-gs', 'ho-oh', 'ho-oh')).toBe(true)
  })
})

describe('마을 화면의 이벤트', () => {
  test('장소가 그 마을인 것만 (이름이 비슷한 다른 곳·체육관·낚싯대는 빼고)', () => {
    const names = (key: string, town: string) => contentsInTown(key, town).map((ct) => ct.name)
    expect(contentsInTown('johto-c', '진청시티').map((ct) => ct.place)).toEqual(expect.arrayContaining(['진청시티 약국']))
    expect(names('kanto-rby', '블루시티').length).toBeGreaterThan(0)
    expect(contentsInTown('kanto-rby', '블루시티').some((ct) => ct.place.startsWith('블루시티동굴'))).toBe(false)
    expect(names('kanto-rby', '')).toEqual([])
    for (const r of playable)
      for (const t of townsOf(r)) for (const ct of contentsInTown(r.key, t.name)) expect(ct.kind === 'gym' || !!ct.gift, `${r.key} ${ct.name}`).toBe(false)
  })
})
