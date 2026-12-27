// serebii.net 알로라지방 장소 페이지의 야생 출현표 → scripts/.cache/encounters-alola.json (encounters-raw.json 과 같은 형식, build-encounters.mjs 가 합쳐 씀)
// 사용: node scripts/fetch-encounters-alola.mjs   (페이지는 scripts/.cache/serebii 에 저장해 두고 다시 받지 않음. --list 는 장소·구역·방법을 보여 줌)
//
// PokeAPI의 썬·문 출현표에는 낮·밤 구분이 없어 serebii의 표를 씀. 썬·문과 울트라썬·울트라문의 표가 같은 페이지에 있어 함께 읽음 (version 으로 구분).
// - 장소 slug 는 'alola-…' (scripts/encounter-groups.mjs 와 같음). 같은 구역의 풀숲들은 고르게 섞음. 레벨이 다른 곳만 AREA 로 나눔
// - 낮 표만 있는 곳(오하나목장 등)은 밤에도 같은 것으로 봄
// - 그림자(흔들리는 풀숲·덤불, 하늘, 물보라), 낚시 포인트의 거품, 나무열매나무, 쫓아가면 만나는 꼬시레 → 가끔 생기는 자리 (build-encounters.mjs 의 SPOT_METHODS)
// - 난입 배틀에서만 나오는 포켓몬도 가끔 생기는 자리와 같이 다룸. 날씨가 있어야 난입하는 포켓몬은 성립하지 않는 조건으로 넣음 → 특수 출현 0.1%
// - 섬스캔·고정 심볼·선물·교환은 콘텐츠 목록(src/data/contents.ts)에 있어 뺌
// - 울트라스페이스제로는 출현표가 아니라 한 마리씩 서 있는 포켓몬 목록이라 ULTRA_WILDS 에 직접 적음 (전설의 포켓몬은 콘텐츠 목록)
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const CACHE = path.join(ROOT, '.cache', 'serebii')

const VERSIONS = { 'Pokémon Sun': 'sun', 'Pokémon Moon': 'moon', 'Pokémon Ultra Sun': 'ultra-sun', 'Pokémon Ultra Moon': 'ultra-moon' }
const METHODS = {
  'Standard Walking': 'walk',
  Surfing: 'surf',
  'Surfing - Special Spots': 'surf-spots',
  Fishing: 'super-rod', // 알로라지방의 낚싯대는 하나뿐
  'Fishing - Bubbling Spots': 'super-rod-spots',
  'Rustling Spots': 'rustling-bush-ambush',
  'Shaking Plants Spots': 'rustling-bush-ambush',
  'Flying Pokémon': 'sky-ambush',
  'Underneath Berry Trees': 'berry-tree-ambush',
  'Chasing Wimpod': 'chase-ambush',
  'Weather SOS Battle': 'weather',
  'Weather Triggered SOS Battles': 'weather',
}
/** 난입 배틀 전용 → 그 방법의 가끔 생기는 자리 */
const SOS = { walk: 'sos-walk', surf: 'surf-spots', 'super-rod': 'super-rod-spots', 'super-rod-spots': 'super-rod-spots', 'rustling-bush-ambush': 'sos-walk' }
/** 도감에 따로 있는 모습의 그림 이름 → 포켓몬 id. 여기 없는 모습(플라베베의 꽃 색 등)은 기본 모습으로 */
const FORMS = { '741-p': 'oricorio-pom-pom', '741-pau': 'oricorio-pau', '741-s': 'oricorio-sensu', '745-m': 'lycanroc-midnight', '745-d': 'lycanroc-dusk' }

/** 구역 이름(anchor)·최저 레벨·버전 → 구역 slug. '' 이면 장소와 같은 구역, null 이면 뺌 (다른 장소로 나눈 곳) */
const same = () => ''
const PLACES = {
  // 1번도로의 남쪽(텐캐럿힐 앞)은 레벨이 높음 (타우로스를 타고 바위를 부수어야 갈 수 있음)
  'alola-route-1': ['route1', (a, lv) => ({ '': lv >= 10 ? null : '', "hau'olioutskirts": 'outskirts', trainerschool: 'school' })[a]],
  'alola-route-1-south': ['route1', (a, lv) => (a === '' && lv >= 10 ? '' : null)],
  ...Object.fromEntries([2, 3, 4].map((n) => [`alola-route-${n}`, [`route${n}`]])),
  'alola-route-5': ['route5', (_, lv) => (lv >= 18 ? null : '')],
  'alola-route-5-north': ['route5', (_, lv) => (lv >= 18 ? '' : null)],
  ...Object.fromEntries([6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((n) => [`alola-route-${n}`, [`route${n}`]])),
  'hauoli-city': ["hau'olicity", (a) => (a === 'beachfront' ? '' : a === 'shoppingdistrict' ? '' : a)],
  'hauoli-cemetery': ["hau'olicemetery"],
  'verdant-cavern': ['verdantcavern', same],
  'melemele-meadow': ['melemelemeadow'],
  'seaward-cave': ['seawardcave'],
  'kalae-bay': ["kala'ebay"],
  'melemele-sea': ['melemelesea', same],
  'ten-carat-hill': ['tencarathill', (a) => (a === 'farthesthollow' ? 'hollow' : 'cave')],
  'paniola-town': ['paniolatown'],
  'paniola-ranch': ['paniolaranch'],
  'brooklet-hill': ['brooklethill', same],
  'wela-volcano-park': ['welavolcanopark', same],
  'lush-jungle': ['lushjungle'],
  'digletts-tunnel': ["diglett'stunnel"],
  'memorial-hill': ['memorialhill'],
  'akala-outskirts': ['akalaoutskirts'],
  'hano-beach': ['hanobeach'],
  'malie-city': ['maliecity', same],
  'malie-garden': ['maliegarden'],
  'mount-hokulani': ['mounthokulani'],
  'blush-mountain': ['blushmountain'],
  'secluded-shore': ['secludedshore'],
  'tapu-village': ['tapuvillage'],
  'haina-desert': ['hainadesert'],
  'thrifty-megamart': ['thriftymegamart', same],
  'ulaula-meadow': ["ula'ulameadow"],
  'exeggutor-island': ['exeggutorisland'],
  'poni-wilds': ['poniwilds'],
  'poni-breaker-coast': ['ponibreakercoast'],
  'seafolk-village': ['seafolkvillage'],
  'ancient-poni-path': ['ancientponipath'],
  'vast-poni-canyon': ['vastponicanyon', (a) => ({ inside: 'inside', '2f': 'inside', '2fdeep': 'inside', '3f': 'inside', b1f: 'b1f', top: 'outside', undertree: 'outside' })[a]],
  // 울트라썬·울트라문은 산기슭의 레벨이 낮고, 카푸마을에서 바로 갈 수 있음 (썬·문은 리그 직전)
  'mount-lanakila-foot': ['mountlanakila', (a, _, v) => (a === '' && v.startsWith('ultra') ? '' : null)],
  'mount-lanakila': ['mountlanakila', (a, _, v) => ({ '': v.startsWith('ultra') ? null : 'mountainside', mountainside: 'mountainside', 'mid-point': 'mountainside', outside: 'mountainside', cave: 'cave', westroom: 'cave' })[a]],
  'poni-grove': ['ponigrove'],
  'poni-plains': ['poniplains'],
  'poni-meadow': ['ponimeadow'],
  'resolution-cave': ['resolutioncave', same],
  'poni-coast': ['ponicoast'],
  'poni-gauntlet': ['ponigauntlet'],
  // 울트라썬·울트라문에서 새로 생긴 곳. 경계터널은 풀숲이 없고 켈리몬·꼬시레만 튀어나옴 (나무열매나무만 있는 나무열매 밭·울라울라비치는 뺌)
  'sandy-cave': ['sandycave'],
  'dividing-peak-tunnel': ['dividingpeaktunnel', same, { 'chase-ambush': 'rustling-bush-ambush' }],
}
/** 울트라스페이스제로: 홀의 색(세계)마다 다섯 마리 중 하나가 서 있음. 두 버전이 같음 */
const ULTRA_WILDS = {
  'ultra-space-cliff': ['swellow', 'altaria', 'yanmega', 'sigilyph', 'swanna'],
  'ultra-space-water': ['quagsire', 'lombre', 'floatzel', 'stunfisk', 'barbaracle'],
  'ultra-space-plain': ['nuzleaf', 'grumpig', 'drapion', 'audino', 'heliolisk'],
  'ultra-space-cave': ['magcargo', 'medicham', 'hippowdon', 'abomasnow', 'crustle'],
}

async function page(name) {
  const file = path.join(CACHE, `pokearth_alola_${name}.html`)
  if (existsSync(file)) return readFile(file, 'latin1')
  const res = await fetch(`https://www.serebii.net/pokearth/alola/${name}.shtml`)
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
const byId = new Map(index.map((p) => [p.id, p]))
function speciesOf(num, form) {
  const base = dex.get(num)
  const id = FORMS[`${num}-${form}`] ?? (form === 'a' ? `${base.id}-alola` : base.id)
  if (byId.has(id)) return byId.get(id)
  throw new Error(`도감에 없는 모습: ${num}-${form}`)
}

/** 페이지의 출현표(간략 표) → [{ area, table, method, phase, version, sos, weight, min, max, species, rate }] */
function rows(html, where) {
  const re = /<a name="xy([^"]*)"|<table class="extradextable" id="([^"]*)"|<td colspan="\d+" class="(\w+)">(.*?)<\/td>|class="fooinfo">\s*(Initial|Additional S\.O\.S\.)\s+Slot(.*?)<\/td>|\/pokedex-(?:sm|usum)\/icon\/(\d+)(?:-([a-z0-9]+))?\.png|class="cen">\s*(\d+)%/g
  const out = []
  let area = ''
  let table = null
  let method = ''
  let phase = 'all'
  let version = ''
  let slot = null
  for (const m of html.matchAll(re)) {
    if (m[1] !== undefined) {
      area = m[1].replace(/^-/, '')
      table = null
    } else if (m[2] !== undefined) {
      table = m[2].endsWith('notfull') ? m[2] : null
      phase = 'all'
      slot = null
    } else if (!table) continue
    else if (m[3]) {
      const text = m[4].replace(/<[^>]+>/g, '').replace('&eacute;', 'é').split(' - Toggle')[0].trim()
      if (VERSIONS[text]) version = VERSIONS[text]
      else if (/^(sun|moon|usun|umoon)$/.test(m[3])) throw new Error(`${where}: 모르는 버전 "${text}"`)
      else if (text === 'Day' || text === 'Night') phase = text.toLowerCase()
      else {
        method = METHODS[text]
        phase = 'all'
        if (!method) throw new Error(`${where}: 모르는 방법 "${text}"`)
      }
    } else if (m[5]) {
      const lv = m[6].match(/Lv\.?[\s-]*(\d+)(?:\s*-\s*(\d+))?/)
      if (!lv) throw new Error(`${where} ${table}: 레벨 없음 "${m[6]}"`)
      slot = { sos: m[5] !== 'Initial', min: +lv[1], max: +(lv[2] ?? lv[1]), weight: +(m[6].match(/(\d+)%/)?.[1] ?? 0) }
    } else if (m[7]) out.push({ area, table, method, phase, version, ...slot, species: speciesOf(+m[7], m[8]), rate: null })
    else if (m[9]) out[out.length - 1].rate ??= +m[9]
  }
  return out
}

const result = { locations: {}, species: {} }
const info = new Map((await readFile(path.join(ROOT, '.cache', 'csv', 'pokemon_species.csv'), 'utf8')).trim().split(/\r?\n/).slice(1).map((l) => l.split(',')).map((c) => [+c[0], c]))
const cols = (await readFile(path.join(ROOT, '.cache', 'csv', 'pokemon_species.csv'), 'utf8')).split(/\r?\n/)[0].split(',')
const flag = (num, key) => info.get(num)[cols.indexOf(key)] === '1'
for (const [slug, [name, rename = (a) => a, methods = {}]] of Object.entries(PLACES)) {
  let list = rows(await page(name), name)
  for (const r of list) r.method = methods[r.method] ?? r.method
  for (const r of list) {
    const label = rename(r.area, r.min, r.version)
    if (label === undefined) throw new Error(`${name}: 구역 이름 없음 "${r.area}"`)
    r.label = label
  }
  list = list.filter((r) => r.label !== null)
  const out = []
  for (const r of list) {
    const alike = list.filter((x) => x.label === r.label && x.version === r.version && kindOf(x.method) === kindOf(r.method))
    // 난입 배틀: 처음부터 나오는 포켓몬은 빼고 난입 배틀 전용만
    if (r.sos && alike.some((x) => !x.sos && x.species === r.species)) continue
    const method = r.sos ? SOS[r.method] : r.method === 'weather' ? 'walk' : r.method
    if (!method) throw new Error(`${name}: 난입 배틀 방법 ${r.method}`)
    const single = !list.some((x) => x.label === r.label && x.version === r.version && x.method === r.method && x.phase === 'night')
    const conditions = [...(r.phase === 'all' || single ? [] : [`time-${r.phase}`]), ...(r.method === 'weather' ? ['weather-sos'] : [])]
    const p = r.species
    result.species[p.id] = { num: p.num, ko: p.ko, legendary: flag(p.num, 'is_legendary') || flag(p.num, 'is_mythical'), captureRate: p.capture }
    out.push({ area: r.label ? `${slug}-${r.label}` : slug, pokemon: p.id, version: r.version, method, min: r.min, max: r.max, chance: r.sos ? r.weight / 100 : (r.rate ?? 1), conditions })
  }
  result.locations[slug] = out
  if (process.argv.includes('--list')) console.log(slug, [...new Set(out.map((r) => `${r.area.slice(slug.length)}|${r.method}`))].join(' '))
}
for (const [slug, mons] of Object.entries(ULTRA_WILDS)) {
  result.locations[slug] = mons.flatMap((id) => {
    const p = byId.get(id)
    if (!p) throw new Error(`${slug}: 도감에 없는 포켓몬 ${id}`)
    result.species[id] = { num: p.num, ko: p.ko, legendary: false, captureRate: p.capture }
    return ['ultra-sun', 'ultra-moon'].map((version) => ({ area: slug, pokemon: id, version, method: slug === 'ultra-space-water' ? 'surf' : 'walk', min: 60, max: 60, chance: 20, conditions: [] }))
  })
}
/** 난입 배틀 전용인지 볼 때 함께 보는 방법 (낚시와 거품은 한 물가) */
function kindOf(m) {
  return m.startsWith('super-rod') ? 'fish' : m.startsWith('surf') ? 'surf' : 'walk'
}
await writeFile(path.join(ROOT, '.cache', 'encounters-alola.json'), JSON.stringify(result))
console.log(`encounters-alola.json: 장소 ${Object.keys(result.locations).length}, 포켓몬 ${Object.keys(result.species).length}, 행 ${Object.values(result.locations).reduce((n, r) => n + r.length, 0)}`)
