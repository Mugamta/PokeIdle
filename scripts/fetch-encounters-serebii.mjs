// serebii.net 장소 페이지의 야생 출현표 → scripts/.cache/encounters-serebii.json (encounters-raw.json 과 같은 형식, build-encounters.mjs 가 합쳐 씀)
// 사용: node scripts/fetch-encounters-serebii.mjs   (페이지는 scripts/.cache/serebii 에 저장해 두고 다시 받지 않음. --list 는 표를 보여 주기만 함)
//
// 오메가루비·알파사파이어는 PokeAPI에 일부 도로만 있어(2026-12 기준 111번도로 뒤의 풀숲이 비어 있음) serebii의 표를 씀.
// - 장소 slug 는 'oras-…' (scripts/encounter-groups.mjs 와 같음). 표가 같은 층·방은 하나로 합침
// - 파도타기는 비율 대신 Common·Uncommon·Rare 로 적혀 있음 → WORD_RATE (PokeAPI에 있는 도로의 수치 50~65 / 15~30 / 5 / 1 에 맞춘 값)
// - 무리 배틀은 비율이 없어 PokeAPI의 값을 씀 (같은 장소·포켓몬의 평균). 바위깨기에 비율이 없으면 고르게
// - 도감내비 전용(전국도감을 받은 뒤 숨어 있는 다른 지방 포켓몬)은 일반 상황에서 성립하지 않는 조건으로 넣음 → 특수 출현 0.1%.
//   버전마다 다른 것(수레기·완철포, 던지미·타격귀)은 두 버전 모두에 넣음 (이것 때문에 스테이지가 버전별로 갈라지지 않게)
// - 환상섬·환상숲·환상동굴·환상산은 날마다 여덟 곳 중 하나가 나타남 → mirage-day-1~8 조건으로 넣어 여덟 곳을 평균 냄
// - 고정 심볼(Interactable)·선물·창공의 포켓몬은 콘텐츠 목록(src/data/contents.ts)에 있어 뺌
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const CACHE = path.join(ROOT, '.cache', 'serebii')
const CSV = path.join(ROOT, '.cache', 'csv')

/** 이름만 다르고 표가 같은 방 → 한 구역 */
const same = () => ''
const HOENN_VERSIONS = { 'Omega Ruby': 'omega-ruby', 'Alpha Sapphire': 'alpha-sapphire' }
/** slug → [페이지, PokeAPI 장소(무리 배틀 비율), 구역 이름 바꾸기(anchor 뒷부분 → 구역 slug, null 이면 뺌)] */
const PLACES = {
  ...Object.fromEntries(Array.from({ length: 34 }, (_, i) => [`oras-route-${101 + i}`, [`route${101 + i}`, `hoenn-route-${101 + i}`]])),
  'oras-petalburg-woods': ['petalburgwoods', 'petalburg-woods'],
  'oras-rusturf-tunnel': ['rusturftunnel', 'rusturf-tunnel'],
  'oras-granite-cave': ['granitecave', 'granite-cave'],
  'oras-fiery-path': ['fierypath', 'fiery-path'],
  'oras-meteor-falls': ['meteorfalls', 'meteor-falls', (a) => ({ '1f': '1f', '1froom2': 'back', b1f: 'b1f', b1froom2: 'backsmall-room' })[a]],
  'oras-jagged-pass': ['jaggedpass', 'jagged-pass'],
  'oras-new-mauville': ['newmauville', 'new-mauville'],
  'oras-scorched-slab': ['scorchedslab', 'scorched-slab', same],
  'oras-safari-zone': ['safarizone', 'hoenn-safari-zone', (a) => ({ northwest: 'nw', northeast: 'ne', southwest: 'sw', southeast: 'se' })[a]],
  'oras-mt-pyre': ['mt.pyre', 'mt-pyre'],
  'oras-shoal-cave': ['shoalcave', 'shoal-cave', (a) => (a.startsWith('hightide') ? 'high-tide' : (a.match(/^lowtide(b\df)$/)?.[1] ?? 'low-tide'))],
  'oras-seafloor-cavern': ['seafloorcavern', 'seafloor-cavern', same],
  'oras-cave-of-origin': ['caveoforigin', 'cave-of-origin', same],
  'oras-victory-road': ['victoryroad', 'hoenn-victory-road', same],
  'oras-sky-pillar': ['skypillar', 'sky-pillar', same],
  'oras-sea-mauville': ['seamauville', 'sea-mauville', (a) => (a === 'outside' ? 'outside' : 'inside')],
  'oras-battle-resort': ['battleresort', 'battle-resort', same],
  ...Object.fromEntries(['island', 'forest', 'cave', 'mountain'].map((k) => [`oras-mirage-${k}`, [`mirage${k}`, null, same, true]])),
}
const WORD_RATE = { Common: 60, Uncommon: 25, Rare: 5, 'Very Rare': 1 }
const METHODS = {
  'Standard Walking': 'walk',
  'Standard Walking - Tall Grass': 'walk',
  'Standard Surfing': 'surf',
  'Fishing - Old Rod': 'old-rod',
  'Fishing - Good Rod': 'good-rod',
  'Fishing - Super Rod': 'super-rod',
  'Rock Smash': 'rock-smash',
  Hordes: 'horde',
}
const DEXNAV = /^$|DexNav/ // 제목이 다른 글꼴로 적혀 비어 있는 페이지가 있음
const SKIP = /Interactable|Gift|Shaking/

async function page(name) {
  const file = path.join(CACHE, `pokearth_hoenn_${name}.html`)
  if (existsSync(file)) return readFile(file, 'latin1')
  const res = await fetch(`https://www.serebii.net/pokearth/hoenn/${name}.shtml`)
  if (!res.ok) throw new Error(`${res.status} ${name}`)
  const html = Buffer.from(await res.arrayBuffer()).toString('latin1')
  await mkdir(CACHE, { recursive: true })
  await writeFile(file, html, 'latin1')
  await new Promise((r) => setTimeout(r, 700))
  return html
}
async function csv(name) {
  const file = path.join(CSV, `${name}.csv`)
  if (!existsSync(file)) {
    const res = await fetch(`https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/${name}.csv`)
    if (!res.ok) throw new Error(`${name}: ${res.status}`)
    await mkdir(CSV, { recursive: true })
    await writeFile(file, await res.text())
  }
  const [head, ...rows] = (await readFile(file, 'utf8')).trim().split(/\r?\n/)
  const keys = head.split(',')
  return rows.map((r) => Object.fromEntries(r.split(',').map((v, i) => [keys[i], v])))
}

/** 페이지의 출현표 → [{ area, method, version, mons: [{ num, rate, min, max }] }] */
function tables(html, where) {
  // 구역 제목 · 방법 제목 / 버전 제목 · 포켓몬 그림 · 비율 · 레벨 순서로 나옴
  const re = /<a name="([^"]*)"><font size="4"><b><u>|<td colspan="24" class="[^"]*"[^>]*>(?:<a name="[^"]*">)?([^<]*)<|\/pokemon\/(\d{3})(?:-[a-z0-9]+)?\.png" class="wildsprite"|class="rate">([^<]*)<|class="level">\s*(\d+)(?:\s*-\s*(\d+))?\s*</g
  const out = []
  let area = ''
  let method = ''
  let version = ''
  let cur = null
  const flush = () => {
    if (cur && METHODS[method] !== undefined ? true : cur && DEXNAV.test(method)) {
      const { nums, rates, levels } = cur
      if (levels.length !== nums.length || (rates.length && rates.length !== nums.length)) throw new Error(`${where} ${area} ${method}: 포켓몬 ${nums.length}, 비율 ${rates.length}, 레벨 ${levels.length}`)
      const mons = nums.map((num, i) => ({ num, rate: WORD_RATE[rates[i]?.replace('%', '')] ?? (Number.parseFloat(rates[i]) || null), min: levels[i][0], max: levels[i][1] }))
      out.push({ area, method, version, mons })
    } else if (cur && !SKIP.test(method)) throw new Error(`${where}: 모르는 방법 "${method}"`)
    cur = null
  }
  for (const m of html.matchAll(re)) {
    if (m[1] !== undefined) {
      flush()
      area = m[1].replace(/^xy-?/, '')
      method = ''
    } else if (m[2] !== undefined) {
      flush()
      const ver = Object.keys(HOENN_VERSIONS).find((v) => m[2].endsWith(v))
      if (ver) version = HOENN_VERSIONS[ver]
      else method = m[2].trim()
    } else if (m[3]) {
      if (cur?.levels.length) flush()
      ;(cur ??= { nums: [], rates: [], levels: [] }).nums.push(+m[3])
    } else if (cur && m[4] !== undefined) cur.rates.push(m[4])
    else if (cur && m[5]) cur.levels.push([+m[5], +(m[6] ?? m[5])])
  }
  flush()
  return out
}

// 무리 배틀 비율: PokeAPI 장소 → 전국도감 번호 → 비율(%)
const [enc, slots, methods, areas, locations] = await Promise.all(['encounters', 'encounter_slots', 'encounter_methods', 'location_areas', 'locations'].map(csv))
const pick = (rows, value) => new Map(rows.map((r) => [r.id, value(r)]))
const slotOf = pick(slots, (s) => s)
const methodOf = pick(methods, (m) => m.identifier)
const locOf = pick(locations, (l) => l.identifier)
const areaOf = pick(areas, (a) => locOf.get(a.location_id))
const horde = {}
for (const e of enc) {
  if (e.version_id !== '25' && e.version_id !== '26') continue
  const s = slotOf.get(e.encounter_slot_id)
  if (methodOf.get(s.encounter_method_id) !== 'horde') continue
  const at = (horde[areaOf.get(e.location_area_id)] ??= {})
  const key = `${e.version_id}|${e.location_area_id}`
  ;((at[e.pokemon_id] ??= {})[key] ??= 0)
  at[e.pokemon_id][key] += +s.rarity
}
const hordeRate = (loc, num) => {
  const list = Object.values(horde[loc]?.[num] ?? {})
  return list.length ? list.reduce((a, b) => a + b, 0) / list.length : null
}

const index = JSON.parse(await readFile(path.join(ROOT, '..', 'public', 'data', 'dex', 'index.json'), 'utf8'))
const dex = new Map()
for (const p of index) if (!dex.has(p.num)) dex.set(p.num, p)
const info = pick(await csv('pokemon_species'), (s) => s)

const result = { locations: {}, species: {} }
for (const [slug, [name, pokeapi, rename = (a) => a, mirage]] of Object.entries(PLACES)) {
  const rows = []
  const list = tables(await page(name), name)
  const spots = [...new Set(list.map((t) => t.area))]
  for (const t of list) {
    if (DEXNAV.test(t.method)) {
      const both = list.filter((x) => x.area === t.area && DEXNAV.test(x.method)).flatMap((x) => x.mons)
      t.mons = [...new Map(both.map((m) => [m.num, m])).values()]
    }
    const label = rename(t.area)
    if (label === undefined) throw new Error(`${name}: 구역 이름 없음 ${t.area}`)
    // 바닷속(Underwater)의 해초: 원작은 다이빙으로 들어가 만남 → 콘텐츠 목록의 "해초 숲의 포켓몬"
    const underwater = t.area === 'underwater'
    const dexnav = DEXNAV.test(t.method)
    const kinds = list.filter((x) => x.area === t.area).map((x) => METHODS[x.method])
    const method = underwater ? 'seaweed' : dexnav ? (kinds.includes('walk') ? 'walk' : 'surf') : METHODS[t.method]
    const conditions = [...(dexnav ? ['dexnav-hidden'] : []), ...(mirage ? [`mirage-day-${spots.indexOf(t.area) + 1}`] : [])]
    for (const m of t.mons) {
      const p = dex.get(m.num)
      result.species[p.id] = { num: m.num, ko: p.ko, legendary: info.get(String(m.num)).is_legendary === '1' || info.get(String(m.num)).is_mythical === '1', captureRate: p.capture }
      const chance = method === 'horde' ? (hordeRate(pokeapi, m.num) ?? 100 / t.mons.length) : (m.rate ?? 100 / t.mons.length)
      rows.push({ area: label ? `${slug}-${label}` : slug, pokemon: p.id, version: t.version, method, min: m.min, max: m.max, chance, conditions })
    }
  }
  result.locations[slug] = rows
  if (process.argv.includes('--list')) console.log(slug, [...new Set(rows.map((r) => `${r.area.slice(slug.length)}|${r.method}`))].join(' '))
}
await writeFile(path.join(ROOT, '.cache', 'encounters-serebii.json'), JSON.stringify(result))
console.log(`encounters-serebii.json: 장소 ${Object.keys(result.locations).length}, 포켓몬 ${Object.keys(result.species).length}, 행 ${Object.values(result.locations).reduce((n, r) => n + r.length, 0)}`)
