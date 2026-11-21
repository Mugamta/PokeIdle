// 세대(시대) 규칙: 게임 진행 세대에 따라 기술·상성·타입·종족값·전투 규칙이 그 세대의 것으로 바뀜
// - 지금 세대 = 리그를 아직 제패하지 않은 지방 중 가장 이른 세대 (게임 스토어가 setEra 로 알려 줌)
// - 데이터로 바뀌는 것: 기술 위력·명중·PP·타입·우선도·부가효과 확률, 타입 상성, 포켓몬 타입·종족값 (eraChanges.json, scripts/build-eras.mjs)
// - 규칙으로 바뀌는 것: 아래 함수들 (물리/특수 구분, 특성·지닌 도구 유무, 급소, 상태이상)
import ERA_JSON from '../data/eraChanges.json'

/** 최신 세대 (데이터 기본값이 이 세대) */
export const LATEST_GEN = 9

type MoveVals = { power?: number; pp?: number; acc?: number; type?: string; pri?: number; chance?: number }
const ERA = ERA_JSON as unknown as {
  moves: Record<string, [number, MoveVals][]>
  typeChart: [string, string, number, number][]
  types: Record<string, [number, string[]][]>
  stats: Record<string, [number, Record<string, number>][]>
}

let era = LATEST_GEN
export const getEra = () => era
export function setEra(gen: number) {
  era = Math.max(1, Math.min(LATEST_GEN, gen))
}

/** 그 세대에 적용되는 예전 값 (값마다 따로: 그 세대 이후 처음 바뀐 기록의 예전 값) */
function pastValue<T>(list: [number, Partial<Record<string, T>>][] | undefined, key: string, gen = era): T | undefined {
  if (!list) return undefined
  for (const [until, v] of list) if (until >= gen && v[key] !== undefined) return v[key]
  return undefined
}

/** 지금 세대의 기술 값 (바뀐 것만) */
export function eraMoveValues(id: string, gen = era): MoveVals {
  const list = ERA.moves[id]
  if (!list || gen >= LATEST_GEN) return {}
  const out: MoveVals = {}
  for (const k of ['power', 'pp', 'acc', 'type', 'pri', 'chance'] as const) {
    const v = pastValue(list, k, gen)
    if (v !== undefined) (out as Record<string, unknown>)[k] = v
  }
  return out
}

/** 3세대까지: 기술의 물리/특수는 타입으로 정해짐 */
const SPECIAL_TYPES = new Set(['fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy'])
export function eraCategory(cls: 'physical' | 'special' | 'status', type: string, gen = era): 'physical' | 'special' | 'status' {
  if (cls === 'status' || gen > 3 || type === 'typeless') return cls
  return SPECIAL_TYPES.has(type) ? 'special' : 'physical'
}

/** 지금 세대의 타입 상성 배율 */
export function eraTypeFactor(atk: string, def: string, base: number, gen = era): number {
  let best: [number, number] | null = null
  for (const [a, d, f, until] of ERA.typeChart) if (a === atk && d === def && until >= gen && (!best || until < best[1])) best = [f, until]
  return best ? best[0] : base
}

/** 지금 세대의 포켓몬 타입 */
export function eraSpeciesTypes(species: string, types: string[], gen = era): string[] {
  const list = ERA.types[species]
  if (!list) return types
  for (const [until, t] of list) if (until >= gen) return t
  return types
}

/** 지금 세대의 종족값 */
export function eraSpeciesStats(species: string, stats: number[], gen = era): number[] {
  const list = ERA.stats[species]
  if (!list || gen >= LATEST_GEN) return stats
  return stats.map((v, i) => pastValue(list, String(i), gen) ?? v)
}

// ---------- 규칙 ----------
/** 특성: 3세대부터 */
export const abilitiesExist = (gen = era) => gen >= 3
/** 성격: 3세대부터 (그 전에는 능력치 보정 없음) */
export const naturesExist = (gen = era) => gen >= 3
/**
 * 1·2세대 개체값(DV): 공격·방어·스피드·특수가 0~15, 특수공격·특수방어는 같은 '특수' 값,
 * HP는 나머지 넷의 홀짝(공격 8, 방어 4, 스피드 2, 특수 1)으로 정해짐. 능력치 계산에는 2배로 들어감.
 * 저장된 개체값(0~31)의 절반을 DV로 씀 (3세대가 되면 저장된 값이 그대로 개체값이 됨)
 */
export const oldIvs = (gen = era) => gen <= 2
export function dvsOf(ivs: readonly number[]): number[] {
  const dv = (i: number) => Math.floor((ivs[i] ?? 0) / 2)
  const atk = dv(1), def = dv(2), spc = dv(3), spe = dv(5)
  const hp = ((atk & 1) << 3) | ((def & 1) << 2) | ((spe & 1) << 1) | (spc & 1)
  return [hp, atk, def, spc, spc, spe]
}
/** 화면에 보일 개체값: 1·2세대는 DV, 그 뒤는 그대로 */
export const eraIvs = (ivs: readonly number[], gen = era): number[] => (oldIvs(gen) ? dvsOf(ivs) : [...ivs])
/** 개체값 최대: 1·2세대 15, 그 뒤 31 */
export const ivMax = (gen = era) => (oldIvs(gen) ? 15 : 31)
/**
 * 1·2세대 노력치(stat exp): 쓰러뜨린 포켓몬의 종족값만큼 모든 능력치에 쌓임 (능력치마다 최대 65535, 합계 한계 없음).
 * 특수공격·특수방어는 같은 '특수' 값(3번 칸)을 씀. 능력치에는 ⌊⌈√노력치⌉/4⌋ (최대 64)가 들어감
 */
export const STAT_EXP_MAX = 65535
/** 1·2세대 영양제: 한 번에 2560, 25600 이상이면 더 못 씀 */
export const VITAMIN_STAT_EXP = 2560
export const VITAMIN_STAT_EXP_CAP = 25600
/** 저장 칸 (특수방어 = 특수 칸) */
export const statExpSlot = (i: number) => (i === 4 ? 3 : i)
/** stat exp → 같은 효과를 내는 노력치 (⌈√x⌉: ⌊이 값/4⌋가 원작의 ⌊⌈√x⌉/4⌋와 같음) */
export const statExpEvs = (se: readonly number[] | undefined): number[] =>
  Array.from({ length: 6 }, (_, i) => Math.ceil(Math.sqrt(se?.[statExpSlot(i)] ?? 0)))
/** 지닌 도구: 2세대부터 */
export const heldItemsExist = (gen = era) => gen >= 2
/** 급소 확률 (급소 랭크별). 1세대는 스피드 기준이라 따로 */
export function critChance(stage: number, baseSpeed: number, gen = era): number {
  if (gen === 1) return Math.min(255 / 256, ((baseSpeed / 2) * (stage > 0 ? 8 : 1)) / 256)
  const table = gen <= 5 ? [1 / 16, 1 / 8, 1 / 4, 1 / 3, 1 / 2] : gen === 6 ? [1 / 16, 1 / 8, 1 / 2, 1] : [1 / 24, 1 / 8, 1 / 2, 1]
  return table[Math.min(stage, table.length - 1)]!
}
/** 급소 데미지 배율 (5세대까지 2배) */
export const critMult = (gen = era) => (gen <= 5 ? 2 : 1.5)
/** 화상 데미지 (최대 HP 대비): 1세대 1/16, 2~6세대 1/8, 7세대부터 1/16 */
export const burnFraction = (gen = era) => (gen === 1 || gen >= 7 ? 1 / 16 : 1 / 8)
/** 독 데미지: 1세대 1/16, 그 뒤 1/8 */
export const poisonFraction = (gen = era) => (gen === 1 ? 1 / 16 : 1 / 8)
/** 마비 스피드 배율: 6세대까지 1/4 */
export const paralysisSpeed = (gen = era) => (gen <= 6 ? 0.25 : 0.5)
/** 잠든 턴 수 [최소, 최대] */
export const sleepTurns = (gen = era): [number, number] => (gen === 1 ? [1, 7] : gen === 2 ? [1, 6] : gen <= 4 ? [2, 5] : [1, 3])
/** 얼음 상태가 저절로 녹을 확률: 1세대는 녹지 않음(불꽃 기술에 맞아야), 2세대 약 10% */
export const thawChance = (gen = era) => (gen === 1 ? 0 : gen === 2 ? 25 / 256 : 0.2)

// ---------- 세대가 바뀔 때 보여 줄 변화 ----------
const RULE_CHANGES: Record<number, string[]> = {
  2: [
    '지닌 도구가 생겼습니다 (포켓몬에게 지니게 한 도구가 효과를 냅니다)',
    '강철·악 타입의 상성이 생겼습니다',
    '상성 변경: 고스트 → 에스퍼 효과가 굉장함(1세대는 버그로 무효), 독 ↔ 벌레 서로 효과가 보통, 얼음 → 불꽃 효과가 별로',
    '급소 확률이 스피드와 관계없이 1/16이 됩니다',
    '화상·독 데미지가 최대 HP의 1/8이 됩니다',
    '얼음 상태가 저절로 녹을 수 있게 됩니다',
    '특수 능력치가 특수공격·특수방어로 나뉩니다',
  ],
  3: ['특성이 생겼습니다', '성격이 생겼습니다 (포켓몬마다 정해져 있던 성격이 능력치를 10% 올리고 내립니다)', '개체값이 0~15에서 0~31로 바뀌고, HP·특수방어 개체값이 따로 정해집니다', '노력치가 바뀝니다: 쓰러뜨린 포켓몬마다 정해진 능력치만 오르고 능력치 252·합계 510까지 (쌓아 둔 노력치는 같은 효과의 값으로 바뀜)'],
  4: ['물리/특수가 타입이 아니라 기술마다 정해집니다 (예: 불꽃펀치는 물리, 섀도볼은 특수)'],
  5: ['잠든 턴 수가 1~3턴으로 줄어듭니다'],
  6: [
    '페어리 타입이 생겼습니다 (일부 포켓몬의 타입이 바뀝니다)',
    '강철 타입이 고스트·악 기술을 반감하지 않습니다',
    '급소 데미지가 1.5배로 줄어듭니다',
  ],
  7: ['화상 데미지가 1/16로 줄어듭니다', '마비 시 스피드가 1/2로 덜 떨어집니다', '급소 확률이 1/24로 줄어듭니다'],
}
export interface EraChangeReport {
  gen: number
  rules: string[]
  moves: { id: string; before: MoveVals; after: MoveVals }[]
  species: { id: string; types?: [string[], string[]]; stats?: [number[], number[]] }[]
}

/** from 세대 → to 세대로 바뀔 때 달라지는 것 (to 세대 기준 한 세대씩) */
export function eraChanges(gen: number, current: { moves: Record<string, MoveVals>; species: Record<string, { types: string[]; stats: number[] }> }): EraChangeReport {
  const prev = gen - 1
  const moves: EraChangeReport['moves'] = []
  for (const id of Object.keys(ERA.moves)) {
    const base = current.moves[id]
    if (!base) continue
    const before = { ...base, ...eraMoveValues(id, prev) }
    const after = { ...base, ...eraMoveValues(id, gen) }
    const diff = (['power', 'pp', 'acc', 'type', 'pri', 'chance'] as const).filter((k) => before[k] !== after[k])
    if (diff.length) moves.push({ id, before: pick(before, diff), after: pick(after, diff) })
  }
  const species: EraChangeReport['species'] = []
  for (const id of new Set([...Object.keys(ERA.types), ...Object.keys(ERA.stats)])) {
    const base = current.species[id]
    if (!base) continue
    const t0 = eraSpeciesTypes(id, base.types, prev)
    const t1 = eraSpeciesTypes(id, base.types, gen)
    const s0 = eraSpeciesStats(id, base.stats, prev)
    const s1 = eraSpeciesStats(id, base.stats, gen)
    const row: EraChangeReport['species'][number] = { id }
    if (t0.join() !== t1.join()) row.types = [t0, t1]
    if (s0.join() !== s1.join()) row.stats = [s0, s1]
    if (row.types || row.stats) species.push(row)
  }
  return { gen, rules: RULE_CHANGES[gen] ?? [], moves, species }
}
const pick = (o: MoveVals, keys: readonly (keyof MoveVals)[]): MoveVals => Object.fromEntries(keys.map((k) => [k, o[k]])) as MoveVals
