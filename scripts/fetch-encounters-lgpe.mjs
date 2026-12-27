// serebii.net 관동지방 장소 페이지의 레츠고! 피카츄·레츠고! 이브이 야생 출현표 → scripts/.cache/encounters-lgpe.json (encounters-raw.json 과 같은 형식, build-encounters.mjs 가 합쳐 씀)
// 사용: node scripts/fetch-encounters-lgpe.mjs   (페이지는 scripts/.cache/serebii 에 저장해 두고 다시 받지 않음)
//
// PokeAPI에도 레츠고의 출현표가 있지만 확률이 모두 100%라 serebii의 표를 씀.
// - 장소 slug 는 'lgpe-' + PokeAPI의 장소 slug (scripts/encounter-groups.mjs 와 같음). 층은 페이지의 구역 표시(#joh-1f)를 따름
// - 희귀 출현(Special Spawns: 이상해씨·럭키 등)은 확률이 적혀 있지 않음 → 'rare-walk'·'rare-surf' (build-encounters.mjs 의 RARE_RATE). 레벨은 그곳의 보통 출현과 같음
// - 하늘(리자몽 등을 타고 나는 곳, 엔딩 후)은 어디서나 거의 같으므로 모두 모아 'lgpe-sky' 한 곳으로. 전설의 새는 콘텐츠 목록(src/data/contents.ts)
// - 고정 심볼·선물·교환은 콘텐츠 목록에 있어 뺌
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const CACHE = path.join(ROOT, '.cache', 'serebii')

const VERSIONS = { "Pokémon: Let's Go, Pikachu!": 'lets-go-pikachu', "Pokémon: Let's Go, Eevee!": 'lets-go-eevee' }
const METHODS = {
  'Standard Walking': 'walk',
  'Special Spawns': 'rare-walk',
  'Standard In Water': 'surf',
  'In Water - Special Spawns': 'rare-surf',
  'In The Sky': 'sky',
  'In The Sky - Special Spawns': 'rare-sky',
  'Interactable Pokémon': null,
  'Gift Pokémon': null,
}
/** 장소 slug → 페이지 */
const PLACES = {
  ...Object.fromEntries(Array.from({ length: 25 }, (_, i) => [`kanto-${i >= 18 && i <= 20 ? 'sea-' : ''}route-${i + 1}`, `route${i + 1}`])),
  'viridian-forest': 'viridianforest',
  'mt-moon': 'mt.moon',
  'digletts-cave': "diglett'scave",
  'rock-tunnel': 'rocktunnel',
  'pokemon-tower': 'pokemontower',
  'seafoam-islands': 'seafoamislands',
  'pokemon-mansion': 'pokemonmansion',
  'kanto-power-plant': 'powerplant',
  'kanto-victory-road-2': 'victoryroad',
  'cerulean-cave': 'ceruleancave',
}
const AREAS = { south: 'south-towards-viridian-city', north: 'north-towards-pewter-city' }

async function page(name) {
  const file = path.join(CACHE, `pokearth_kanto_${name}.html`)
  if (existsSync(file)) return readFile(file, 'latin1')
  const res = await fetch(`https://www.serebii.net/pokearth/kanto/${name}.shtml`)
  if (!res.ok) throw new Error(`${res.status} ${name}`)
  const html = Buffer.from(await res.arrayBuffer()).toString('latin1')
  await mkdir(CACHE, { recursive: true })
  await writeFile(file, html, 'latin1')
  await new Promise((r) => setTimeout(r, 700))
  return html
}

const index = JSON.parse(await readFile(path.join(ROOT, '..', 'public', 'data', 'dex', 'index.json'), 'utf8'))
const dex = new Map()
for (const p of index) if (!dex.has(p.num)) dex.set(p.num, p)
const species = (await readFile(path.join(ROOT, '.cache', 'csv', 'pokemon_species.csv'), 'utf8')).trim().split(/\r?\n/).map((l) => l.split(','))
const flag = (num, key) => species[num][species[0].indexOf(key)] === '1'

/** 페이지의 출현표 → [{ area, method, version, num, rate, min, max }] */
function rows(html, where) {
  const re = /<a name="(joh-[^"]*|trainers|items)"|<td colspan="32" class="\w+">([\s\S]*?)<\/td>|pokedex-sm\/(\d+)\.shtml"><img src="[^"]*pokemon\/[^"]*"[^>]*class="wildsprite"|class="rate">([^<]*)<|class="level">([^<]*)</g
  const out = []
  let area = ''
  let method = null
  let version = ''
  let row = []
  let rates = 0
  let levels = 0
  for (const m of html.matchAll(re)) {
    if (m[1] !== undefined) {
      if (m[1].startsWith('joh-')) area = AREAS[m[1].slice(4)] ?? m[1].slice(4)
      method = null // 트레이너·도구 표에도 포켓몬 그림이 있음
    }
    else if (m[2] !== undefined) {
      const text = m[2].replace(/<[^>]+>/g, '').replace('&eacute;', 'é').trim()
      if (VERSIONS[text]) version = VERSIONS[text]
      else if (text in METHODS) method = METHODS[text]
      else throw new Error(`${where}: 모르는 방법 "${text}"`)
      row = []
      rates = levels = 0
    } else if (!method || !version) continue
    else if (m[3]) {
      row.push({ area, method, version, num: +m[3] })
      out.push(row.at(-1))
    } else if (m[4] !== undefined) row[rates++].rate = parseInt(m[4]) || null
    else if (m[5] !== undefined) {
      const lv = m[5].match(/(\d+)(?:\s*-\s*(\d+))?/)
      Object.assign(row[levels++], { min: +lv[1], max: +(lv[2] ?? lv[1]) })
    }
  }
  for (const r of out) if (!r.min || (!r.method.startsWith('rare') && !r.rate)) throw new Error(`${where}: 레벨·확률 없음 ${JSON.stringify(r)}`)
  return out
}

const result = { locations: {}, species: {} }
const sky = new Map()
for (const [slug, name] of Object.entries(PLACES)) {
  const list = rows(await page(name), name)
  const out = []
  for (const r of list) {
    const p = dex.get(r.num)
    const legendary = flag(p.num, 'is_legendary') || flag(p.num, 'is_mythical')
    result.species[p.id] = { num: p.num, ko: p.ko, legendary, captureRate: p.capture }
    // 희귀 출현의 레벨은 그곳의 보통 출현을 따름
    const same = r.method.startsWith('rare') ? list.find((x) => x.area === r.area && x.version === r.version && x.method === r.method.slice(5)) : r
    const row = { pokemon: p.id, version: r.version, min: same?.min ?? r.min, max: same?.max ?? r.max, chance: r.rate ?? 1, conditions: [] }
    if (r.method.endsWith('sky')) {
      if (!legendary) sky.set(`${p.id}|${r.version}`, { area: 'lgpe-sky', method: r.method === 'sky' ? 'walk' : 'rare-walk', ...row })
    } else out.push({ area: `lgpe-${slug}${r.area ? '-' + r.area : ''}`, method: r.method, ...row })
  }
  result.locations[`lgpe-${slug}`] = out
}
result.locations['lgpe-sky'] = [...sky.values()]

await writeFile(path.join(ROOT, '.cache', 'encounters-lgpe.json'), JSON.stringify(result))
console.log(`encounters-lgpe.json: 장소 ${Object.keys(result.locations).length}, 포켓몬 ${Object.keys(result.species).length}, 행 ${Object.values(result.locations).reduce((n, r) => n + r.length, 0)}`)
