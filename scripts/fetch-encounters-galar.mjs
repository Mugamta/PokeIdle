// PokeAPI CSV 덤프의 소드·실드(갑옷의 외딴섬·왕관의 설원 포함) 출현표 → scripts/.cache/encounters-galar.json (encounters-raw.json 과 같은 형식, build-encounters.mjs 가 합쳐 씀)
// 사용: node scripts/fetch-encounters-galar.mjs   (CSV는 scripts/.cache/csv 에 없으면 내려받음)
//
// 와일드에리어·확장팩은 날씨마다, 엔딩 전후로 표가 따로 있어 여기서 한 표로 줄임
// - 장소 slug 는 'swsh-' + PokeAPI의 장소 slug (scripts/encounter-groups.mjs 와 같음). 2번도로 호수 건너편·꾸벅졸음숲 안쪽·9번도로의 스파이크마을 앞은 나중에 가므로 따로 나눔 (PLACE_OF)
// - 날씨: 그 장소에 있는 날씨(와일드에리어 9가지)를 평균 냄
// - 레벨: 본편의 와일드에리어는 엔딩 전 표, 확장팩은 엔딩 후 표(Lv.60). 확장팩은 엔딩 후 스테이지로 넣음
// - 풀숲(walk) = 숨어 있는 포켓몬(walk)과 돌아다니는 포켓몬(overworld)을 반반. 나는 것·땅속 것은 그 절반 비중
// - 혼자 돌아다니는 강한 포켓몬(wanderer): 확장팩은 보통 출현과 레벨이 비슷해 같은 비중으로 섞고, 길·동굴은 가끔 나오는 자리(5%),
//   본편의 와일드에리어는 레벨이 훨씬 높아 'strong-walk' (별도 스테이지, 두 버전을 합침). 물 위의 것은 물 위의 표에 섞음.
//   그곳의 풀숲보다 레벨이 8 넘게 높은 나는 것·땅속 것도 'strong-walk'. 엔딩 후에 더 나타나는 것(Lv.60)은 그것뿐인 곳만 넣음
//   엔진시티의 것은 체육관 미션의 포켓몬이라 뺌
// - 나무열매나무는 'berry-tree-ambush', 물 위에서 쫓아오는 샤크니아는 'surf-spots' (5%)
// - 맥스레이드배틀·다이맥스 어드벤처·고정 심볼·선물·교환은 콘텐츠 목록(src/data/contents.ts)에 있어 뺌
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const CSV_DIR = path.join(ROOT, '.cache', 'csv')
const BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/'

/** 이 스크립트가 쓰는 CSV에는 따옴표로 묶인 칸이 없음 */
async function csv(name) {
  const file = path.join(CSV_DIR, name + '.csv')
  if (!existsSync(file)) {
    await mkdir(CSV_DIR, { recursive: true })
    const res = await fetch(BASE + name + '.csv')
    if (!res.ok) throw new Error(`${res.status} ${name}`)
    await writeFile(file, await res.text())
  }
  const [head, ...rows] = (await readFile(file, 'utf8')).trim().split(/\r?\n/).map((l) => l.split(','))
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])))
}
const byId = (rows) => new Map(rows.map((r) => [r.id, r]))

const [encounters, slotRows, methodRows, valueMap, valueRows, areaRows, locationRows, pokemonRows, speciesRows] = await Promise.all(
  ['encounters', 'encounter_slots', 'encounter_methods', 'encounter_condition_value_map', 'encounter_condition_values', 'location_areas', 'locations', 'pokemon', 'pokemon_species'].map(csv),
)
const [slots, methods, values, areas, locations, pokemon, species] = [slotRows, methodRows, valueRows, areaRows, locationRows, pokemonRows, speciesRows].map(byId)

// 버전 번호 → [버전, 확장팩인지]
const VERSIONS = { 33: ['sword', false], 34: ['shield', false], 35: ['sword', true], 50: ['shield', true], 36: ['sword', true], 51: ['shield', true] }
/** 엔딩 후에 가는 구역은 다른 장소로 (장소|구역 → slug) */
const PLACE_OF = { 'galar-route-2|lake': 'galar-route-2-lakeside', 'galar-route-2|lakeside': 'galar-route-2-lakeside', 'galar-route-9|outer-spikemuth': 'galar-route-9-spikemuth', 'slumbering-weald|deep': 'slumbering-weald-deep' }
/** 구역을 나누어 쓰는 장소 (그 밖은 한 표로 합침) */
const SPLIT = new Set(['galar-route-8', 'galar-route-9', 'galar-route-10'])
/** 본편의 와일드에리어: 엔딩 전후 표가 따로 있는 곳 */
const AFTER = 'story-progress-hall-of-fame'
const BEFORE = 'story-progress-before-hall-of-fame'

/** 도감에 따로 없는 모습 → 도감의 포켓몬 */
const ALIAS = {
  'basculin-blue-striped': 'basculin-red-striped', 'indeedee-female': 'indeedee-male', 'meowstic-female': 'meowstic-male',
  'pumpkaboo-small': 'pumpkaboo-average', 'pumpkaboo-large': 'pumpkaboo-average', 'pumpkaboo-super': 'pumpkaboo-average',
  'rotom-heat': 'rotom', 'rotom-wash': 'rotom', 'rotom-frost': 'rotom', 'rotom-fan': 'rotom', 'rotom-mow': 'rotom',
}

const conditions = new Map()
for (const m of valueMap) {
  if (!conditions.has(m.encounter_id)) conditions.set(m.encounter_id, [])
  conditions.get(m.encounter_id).push(values.get(m.encounter_condition_value_id).identifier)
}

// 장소 → 버전 → 구역 → 행
const places = new Map()
for (const e of encounters) {
  if (!VERSIONS[e.version_id]) continue
  const [version, dlc] = VERSIONS[e.version_id]
  const slot = slots.get(e.encounter_slot_id)
  const area = areas.get(e.location_area_id)
  const loc = locations.get(area.location_id).identifier
  const conds = conditions.get(e.id) ?? []
  // 화창한 초원의 엔딩 전 표에는 조건이 다른 이름으로 적혀 있음 (max-den-rarity-special). 두 표가 있는 곳만 고름
  if (dlc ? conds.includes(BEFORE) : conds.includes(AFTER)) continue
  const key = `${loc}|${area.identifier}`
  const slug = PLACE_OF[key] ?? loc
  if (!places.has(slug)) places.set(slug, [])
  places.get(slug).push({
    area: SPLIT.has(slug) ? area.identifier : '', version, dlc, method: methods.get(slot.encounter_method_id).identifier, rate: Number(slot.rarity),
    min: Number(e.min_level), max: Number(e.max_level), p: ((p) => ALIAS[p] ?? p)(pokemon.get(e.pokemon_id).identifier), weather: conds.find((c) => c.startsWith('weather-')) ?? null,
    // 구역을 합칠 때 구역마다 평균 냄 (area-2 등은 좁은 자리)
    sub: area.identifier,
  })
}

const WALK = { walk: 1, overworld: 1, 'overworld-flying': 0.5, 'overworld-dirt': 0.5 }
const round = (x) => Math.round(x * 1000) / 1000

/** 구역의 비중: 장소에 딸린 좁은 구역은 0.3 */
const subWeight = (sub) => (/area-\d/.test(sub) ? 0.3 : 1)

/** 방법별 비중으로 섞어 날씨마다 100%로 만들고 평균 냄 → { 포켓몬: { chance, min, max } } */
function mix(rows, weights) {
  const weathers = [...new Set(rows.map((r) => r.weather).filter(Boolean))]
  const tables = (weathers.length ? weathers : [null]).flatMap((w) => [...new Set(rows.map((r) => r.sub))].map((sub) => rows.filter((r) => r.sub === sub && (!r.weather || r.weather === w)))).filter((t) => t.length)
  const all = tables.reduce((a, t) => a + subWeight(t[0].sub), 0)
  const out = {}
  for (const table of tables) {
    const byMethod = Object.groupBy(table, (r) => r.method)
    const sum = Object.keys(byMethod).reduce((a, m) => a + weights[m], 0)
    for (const [m, list] of Object.entries(byMethod)) {
      const total = list.reduce((a, r) => a + r.rate, 0)
      for (const r of list) {
        const x = (out[r.p] ??= { chance: 0, min: r.min, max: r.max })
        x.chance += ((r.rate / total) * weights[m] * 100 * subWeight(r.sub)) / sum / all
        x.min = Math.min(x.min, r.min)
        x.max = Math.max(x.max, r.max)
      }
    }
  }
  return out
}

const result = { locations: {}, species: {} }
for (const [slug, all] of places) {
  const out = []
  const wild = all.some((r) => r.weather) && !all[0].dlc && !slug.startsWith('galar-route') // 본편의 와일드에리어
  const walkMax = Math.max(...all.filter((r) => r.method === 'walk').map((r) => r.max))
  for (const r of all) if (wild && (r.method === 'wanderer' || (/-(flying|dirt)$/.test(r.method) && r.min > walkMax + 8))) r.strong = true
  const emit = (area, version, method, table) => {
    for (const [p, x] of Object.entries(table)) {
      const row = pokemonRows.find((r) => r.identifier === p)
      const sp = species.get(row.species_id)
      result.species[p] = { num: Number(row.species_id), legendary: sp.is_legendary === '1' || sp.is_mythical === '1', captureRate: Number(sp.capture_rate) }
      out.push({ area: `swsh-${slug}${area ? '-' + area : ''}`, pokemon: p, version, method, min: x.min, max: x.max, chance: round(x.chance), conditions: [] })
    }
  }
  for (const area of new Set(all.map((r) => r.area)))
    for (const version of ['sword', 'shield']) {
      const rows = all.filter((r) => r.area === area && r.version === version && !r.strong)
      const pick = (...ms) => rows.filter((r) => ms.includes(r.method))
      const dlc = rows[0]?.dlc
      emit(area, version, 'walk', mix(pick(...Object.keys(WALK), ...(dlc ? ['wanderer'] : [])), { ...WALK, wanderer: 1 }))
      if (!dlc && !wild && slug !== 'motostoke') emit(area, version, 'ground-ambush', mix(pick('wanderer'), { wanderer: 1 }))
      emit(area, version, 'berry-tree-ambush', mix(pick('berry-trees'), { 'berry-trees': 1 }))
      emit(area, version, 'super-rod', mix(pick('bubbling-spots'), { 'bubbling-spots': 1 }))
      emit(area, version, 'surf', mix(pick('overworld-water', ...(dlc ? ['wanderer-water'] : [])), { 'overworld-water': 1, 'wanderer-water': 0.5 }))
      emit(area, version, 'surf-spots', mix(pick('chase-water', ...(dlc ? [] : ['wanderer-water'])), { 'chase-water': 1, 'wanderer-water': 1 }))
    }
  if (wild) {
    // 강한 포켓몬: 두 버전을 합친 표를 두 버전에 똑같이
    const own = all.filter((r) => r.strong)
    const before = own.filter((r) => r.min < 60)
    const strong = mix((before.length ? before : own).map((r) => ({ ...r, sub: r.sub + r.version, method: 'wanderer' })), { wanderer: 1 })
    for (const version of ['sword', 'shield']) emit('', version, 'strong-walk', strong)
  }
  if (out.length) result.locations[`swsh-${slug}`] = out
}

// 한국어 이름: 도감에 따로 있는 모습은 그 이름 (가라르 지그제구리 등)
const dex = JSON.parse(await readFile(path.join(ROOT, '..', 'public', 'data', 'dex', 'index.json'), 'utf8'))
const koOf = new Map(dex.map((p) => [p.id, p.ko]))
for (const [id, s] of Object.entries(result.species)) s.ko = koOf.get(id) ?? dex.find((p) => p.num === s.num && !p.base).ko

await writeFile(path.join(ROOT, '.cache', 'encounters-galar.json'), JSON.stringify(result))
console.log(`encounters-galar.json: 장소 ${Object.keys(result.locations).length}, 포켓몬 ${Object.keys(result.species).length}, 행 ${Object.values(result.locations).reduce((n, r) => n + r.length, 0)}`)
