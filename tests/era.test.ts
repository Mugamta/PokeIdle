// 세대 규칙: 진행 세대에 따라 기술·상성·타입·종족값·전투 규칙이 바뀜
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { battler, loadAllData } from './helpers'
import { abilityOf, moveData, statsOf, typeEffect, typesOf } from '../src/core/battle'
import { critChance, critMult, dvsOf, eraChanges, LATEST_GEN, setEra } from '../src/core/era'
import { useGameStore } from '../src/stores/game'
import { dexData } from '../src/data/dex'
import { calcStats } from '../src/data/natures'

beforeAll(loadAllData)
beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
})
afterEach(() => setEra(LATEST_GEN))

describe('세대 규칙', () => {
  test('1세대: 고스트→에스퍼 무효, 독↔벌레 2배, 얼음→불꽃 보통', () => {
    setEra(1)
    expect(typeEffect('ghost', battler('alakazam', 50, []))).toBe(0)
    expect(typeEffect('bug', battler('ekans', 50, []))).toBe(2)
    expect(typeEffect('poison', battler('caterpie', 50, []))).toBe(2)
    expect(typeEffect('ice', battler('charmander', 50, []))).toBe(1)
    setEra(LATEST_GEN)
    expect(typeEffect('ghost', battler('alakazam', 50, []))).toBe(2)
    expect(typeEffect('bug', battler('ekans', 50, []))).toBe(0.5)
  })

  test('5세대까지 강철이 고스트·악 반감, 6세대부터 보통', () => {
    setEra(5)
    expect(typeEffect('ghost', battler('registeel', 50, []))).toBe(0.5)
    setEra(6)
    expect(typeEffect('ghost', battler('registeel', 50, []))).toBe(1)
  })

  test('3세대까지 물리/특수는 타입으로', () => {
    setEra(3)
    expect(moveData('fire-punch')!.cls).toBe('special')
    expect(moveData('shadow-ball')!.cls).toBe('physical')
    expect(moveData('growl')!.cls).toBe('status')
    setEra(4)
    expect(moveData('fire-punch')!.cls).toBe('physical')
    expect(moveData('shadow-ball')!.cls).toBe('special')
  })

  test('기술 값: 1세대 물기는 노말, 예전 위력', () => {
    setEra(1)
    expect(moveData('bite')!.type).toBe('normal')
    expect(moveData('karate-chop')!.type).toBe('normal')
    setEra(LATEST_GEN)
    expect(moveData('bite')!.type).toBe('dark')
    // 바뀐 위력이 있는 기술 하나: 세대마다 값이 다름
    setEra(5)
    const old = moveData('thunderbolt')!.power
    setEra(6)
    expect(moveData('thunderbolt')!.power).toBe(90)
    expect(old).toBe(95)
  })

  test('포켓몬 타입·종족값: 페어리 이전 픽시는 노말, 1세대 특수', () => {
    setEra(5)
    expect(typesOf(battler('clefairy', 50, []))).toEqual(['normal'])
    setEra(6)
    expect(typesOf(battler('clefairy', 50, []))).toEqual(['fairy'])
    setEra(1)
    expect(typesOf(battler('magnemite', 50, []))).toEqual(['electric'])
    // 1세대 피카츄: 특수 50 (특공 = 특방)
    const s1 = statsOf(battler('pikachu', 50, []))
    expect(s1[3]).toBe(s1[4])
  })

  test('특성은 3세대부터, 급소는 5세대까지 2배', () => {
    setEra(2)
    expect(abilityOf(battler('gengar', 50, [], { ability: 'cursed-body' }))).toBeNull()
    setEra(3)
    expect(abilityOf(battler('gengar', 50, [], { ability: 'cursed-body' }))).toBe('cursed-body')
    expect(critMult(5)).toBe(2)
    expect(critMult(6)).toBe(1.5)
    expect(critChance(0, 100, 1)).toBeCloseTo(50 / 256)
    expect(critChance(0, 100, 7)).toBeCloseTo(1 / 24)
  })

  test('성격은 3세대부터 능력치에 영향', () => {
    const base = [45, 49, 49, 65, 65, 45]
    const ivs = [31, 31, 31, 31, 31, 31]
    const evs = [0, 0, 0, 0, 0, 0]
    setEra(2)
    expect(calcStats(base, 50, ivs, evs, 'modest')).toEqual(calcStats(base, 50, ivs, evs, 'hardy'))
    setEra(3)
    expect(calcStats(base, 50, ivs, evs, 'modest')[3]).toBeGreaterThan(calcStats(base, 50, ivs, evs, 'hardy')[3]!)
  })

  test('1·2세대 개체값(DV): 0~15, HP는 홀짝으로, 특수 하나', () => {
    // 저장값 → DV: 공격 31→15, 방어 20→10, 특공 7→3, 스피드 30→15. HP = 8·1 + 4·0 + 2·1 + 1 = 11
    expect(dvsOf([0, 31, 20, 7, 31, 30])).toEqual([11, 15, 10, 3, 3, 15])
    const base = [45, 49, 49, 65, 65, 45]
    const evs = [0, 0, 0, 0, 0, 0]
    setEra(1)
    // DV 15 → 능력치에 30이 들어감 (Lv.100: ⌊(2×49 + 30)⌋ + 5 = 133)
    expect(calcStats(base, 100, [31, 31, 31, 31, 0, 31], evs, 'hardy')[1]).toBe(133)
    // 특수방어는 특수공격 DV를 씀
    const s = calcStats(base, 100, [31, 31, 31, 31, 0, 31], evs, 'hardy')
    expect(s[3]).toBe(s[4])
    setEra(3)
    expect(calcStats(base, 100, [31, 31, 31, 31, 0, 31], evs, 'hardy')[1]).toBe(134)
  })

  test('진행 세대 = 리그를 제패하지 않은 가장 이른 세대', () => {
    const game = useGameStore()
    game.validate()
    expect(game.eraGen).toBe(1)
    game.leagueCleared.push('kanto-rby')
    expect(game.eraGen).toBe(2)
    game.leagueCleared.push('johto-gs')
    expect(game.eraGen).toBe(2)
    game.leagueCleared.push('johto-c')
    expect(game.eraGen).toBe(3)
    game.leagueCleared.push('hoenn-rs', 'hoenn-e', 'kanto-frlg', 'sinnoh-dp', 'sinnoh-pt', 'johto-hgss')
    expect(game.eraGen).toBe(5)
  })

  test('세대 변화 안내: 1→2세대에 규칙·기술 변화가 있음', () => {
    const dex = dexData.value!
    const moves = Object.fromEntries(Object.values(dex.moves).map((m) => [m.id, { power: m.power ?? undefined, pp: m.pp ?? undefined, acc: m.acc ?? undefined, type: m.type }]))
    const species = Object.fromEntries(dex.index.map((p) => [p.id, { types: p.types, stats: p.stats }]))
    const r = eraChanges(2, { moves, species })
    expect(r.rules.length).toBeGreaterThan(0)
    expect(r.moves.some((m) => m.id === 'bite' && m.before.type === 'normal' && m.after.type === 'dark')).toBe(true)
    expect(r.species.some((s) => s.id === 'pikachu' && s.stats)).toBe(true)
  })
})
