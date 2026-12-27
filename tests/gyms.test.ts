import { describe, expect, test } from 'vitest'
import { gymContent, gymListOptions, gymsOf, isTrialRegion, requiredGyms } from '../src/data/gyms'
import { leagueOf } from '../src/data/league'
import { REGIONS } from '../src/data/stages'
import { findTown } from '../src/data/towns'

describe('체육관 데이터', () => {
  const withGyms = REGIONS.filter((r) => gymsOf(r).length)

  test('리그가 있는 지방은 모두 리그 전 체육관 8곳 (알로라는 시련 7개와 큰 시련 4개, 울트라썬·울트라문은 말리화의 시련까지 12개)', () => {
    for (const r of REGIONS.filter((r) => leagueOf(r))) {
      if (!isTrialRegion(r)) expect(requiredGyms(r).length, r.key).toBe(8)
      else expect([requiredGyms(r).filter((g) => g.trial === 'trial').length, requiredGyms(r).filter((g) => g.trial === 'grand').length], r.key).toEqual([r.key === 'alola-usum' ? 8 : 7, 4])
    }
  })

  test('관장 마을이 그 지방 마을 목록에 있고, 콘텐츠 목록의 체육관 항목과 연결됨', () => {
    for (const r of withGyms)
      for (const list of [r.key, ...gymListOptions(r).map((o) => o.id)])
        for (const g of gymsOf(r, list)) {
          // 시련의 장소는 마을이 아니라 스테이지일 수도 있음
          expect(findTown(r.id, g.town) ?? (g.trial && r.stages.find((s) => s.place === g.town)), `${r.key} ${g.town}`).toBeTruthy()
          for (const id of g.after ?? []) expect(gymsOf(r, list).findIndex((x) => x.id === id), `${r.key} ${g.id} after ${id}`).toBeLessThan(gymsOf(r, list).indexOf(g))
          expect(gymContent(r, g), `${r.key} ${g.town}`).toBeTruthy()
          expect(g.variants[0]!.length, `${r.key} ${g.name}`).toBeGreaterThan(0)
        }
  })
})
