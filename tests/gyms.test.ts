import { describe, expect, test } from 'vitest'
import { gymContent, gymListOptions, gymsOf, requiredGyms } from '../src/data/gyms'
import { leagueOf } from '../src/data/league'
import { REGIONS } from '../src/data/stages'
import { findTown } from '../src/data/towns'

describe('체육관 데이터', () => {
  const withGyms = REGIONS.filter((r) => gymsOf(r).length)

  test('리그가 있는 지방은 모두 리그 전 체육관 8곳', () => {
    for (const r of REGIONS.filter((r) => leagueOf(r))) expect(requiredGyms(r).length, r.key).toBe(8)
  })

  test('관장 마을이 그 지방 마을 목록에 있고, 콘텐츠 목록의 체육관 항목과 연결됨', () => {
    for (const r of withGyms)
      for (const list of [r.key, ...gymListOptions(r).map((o) => o.id)])
        for (const g of gymsOf(r, list)) {
          expect(findTown(r.id, g.town), `${r.key} ${g.town}`).toBeTruthy()
          expect(gymContent(r, g), `${r.key} ${g.town}`).toBeTruthy()
          expect(g.variants[0]!.length, `${r.key} ${g.name}`).toBeGreaterThan(0)
        }
  })
})
