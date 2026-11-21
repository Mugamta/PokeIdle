// 스타팅 포켓몬: 지금 진행 세대(core/era)의 스타팅 3종 중 하나를 고르고, 개체값·성격만 뽑음
import { NATURES } from './natures'

/** 세대별 스타팅 포켓몬 (풀·불꽃·물) */
export const STARTERS_BY_GEN: Record<number, string[]> = {
  1: ['bulbasaur', 'charmander', 'squirtle'],
  2: ['chikorita', 'cyndaquil', 'totodile'],
  3: ['treecko', 'torchic', 'mudkip'],
  4: ['turtwig', 'chimchar', 'piplup'],
  5: ['snivy', 'tepig', 'oshawott'],
  6: ['chespin', 'fennekin', 'froakie'],
  7: ['rowlet', 'litten', 'popplio'],
  8: ['grookey', 'scorbunny', 'sobble'],
  9: ['sprigatito', 'fuecoco', 'quaxly'],
}
/** 모든 세대의 스타팅 (데이터 검사용) */
export const STARTERS: { id: string }[] = Object.values(STARTERS_BY_GEN).flat().map((id) => ({ id }))

/** 그 세대의 스타팅 3종 */
export const startersOf = (gen: number): string[] => STARTERS_BY_GEN[Math.max(1, Math.min(9, gen))]!

export const STARTER_LEVEL = 5

/** 다시 뽑기로 정해지는 것 (포켓몬은 직접 고름) */
export interface StarterRoll {
  nature: string
  ivs: number[]
}

/** 다시 뽑기 100회 이후 쓸 수 있는 고정 옵션 (둘 중 하나만) */
export type StarterFix = { kind: 'nature'; nature: string } | { kind: 'iv'; index: number }

/** 고정 옵션이 열리는 다시 뽑기 횟수 */
export const FIX_UNLOCK_REROLLS = 100

/** 성격·개체값 뽑기. 성격이 없는 세대(1·2세대)에도 성격은 뽑아 두고(숨김), 3세대부터 효과가 남 */
export function rollStarter(rand: () => number = Math.random, fix: StarterFix | null = null): StarterRoll {
  const natures = Object.keys(NATURES)
  const roll: StarterRoll = {
    nature: natures[Math.floor(rand() * natures.length)]!,
    ivs: Array.from({ length: 6 }, () => Math.floor(rand() * 32)),
  }
  if (fix?.kind === 'nature') roll.nature = fix.nature
  else if (fix?.kind === 'iv') roll.ivs[fix.index] = 31
  return roll
}
