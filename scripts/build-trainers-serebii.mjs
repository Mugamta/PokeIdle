// 5~7세대(블랙·화이트, 블랙2·화이트2, X·Y, 오메가루비·알파사파이어, 썬·문, 울트라썬·울트라문) 주요 트레이너 → public/data/trainers/<버전 그룹>.json
// 사용: node scripts/build-trainers-serebii.mjs   (--list 를 붙이면 번호·엔트리 목록만 보여 줌)
//
// 5세대부터는 디컴파일 자료가 없어 serebii.net 의 관장·사천왕·라이벌·플라스마단 페이지를 읽음 (scripts/.cache/serebii 에 저장해 두고 다시 받지 않음)
// - 악의 조직 조무래기 등은 장소 페이지(pokearth)에서 이름이 grunts 와 맞는 것만. 5세대는 두 작품이 한 페이지에 있어 두 파일에 같이 들어감 (레벨로 구분)
//   썬·문은 울트라썬·울트라문과 한 페이지에 있어 자기 작품의 구역(anchor)만 읽음
//   6세대의 장소 페이지에는 기술이 없음 → 원작의 기본 규칙대로 그 레벨까지 배운 레벨업 기술 중 마지막 4개 (PokeAPI pokemon_moves.csv)
// - id = "페이지_번호" (그 페이지에서 나오는 순서). label = 스타팅·버전에 따른 엔트리 구분 ("Snivy Chosen" 등)
// - 개체값은 페이지에 없어 넣지 않음 → 쓰는 쪽(build-league·gyms·story)에서 정함
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const CACHE = path.join(ROOT, '.cache', 'serebii')
const DEX = path.join(ROOT, '..', 'public', 'data', 'dex')
const OUT = path.join(ROOT, '..', 'public', 'data', 'trainers')

const UNOVA = { gen: 5, dex: 'bw', region: 'unova', grunts: /plasma|shadow|sage|colress|zinzolin/i }
const KALOS = { gen: 6, vg: '15', dex: 'xy', region: 'kalos', grunts: /flare|lysandre|xerosic|aliana|bryony|celosia|mable|calem|serena|tierno|trevor|shauna|korrina|sycamore|\baz\b|diantha|cherie|essentia|emma/i }
const HOENN = { gen: 6, vg: '16', dex: 'xy', region: 'hoenn', grunts: /magma|aqua|maxie|archie|courtney|tabitha|shelly|matt\b|zinnia|steven|wallace|wally|brendan|may\b|lisia|chaz|norman|aarune/i }
const ALOLA = { gen: 7, region: 'alola', grunts: /skull|guzma|plumeria|gladion|\bhau\b|aether|faba|lusamine|dexio|sina\b|kukui|molayne|looker|nanu|hapu|ilima|colress|ryuki|samson|\bred\b|\bblue\b|cynthia|wally|grimsley/i }
// 울트라썬·울트라문에만 나오는 상대와 장소 (울트라조사대, 레인보우로켓단, 말리화의 시련, 관동체육관)
const ULTRA = {
  ...ALOLA,
  grunts: new RegExp(`${ALOLA.grunts.source}|rocket|archie|maxie|cyrus|lysandre|ghetsis|giovanni|recon|dulse|zossie|soliera|phyco|mina\\b|\\blana\\b|mallow|kiawe|sophocles|acerola|olivia|\\bhala\\b|hiker david|kahili|kantonian`, 'i'),
  places: ['bigwavebeach', 'sandycave', 'dividingpeaktunnel', 'heaheabeach', 'pikachuvalley', 'plainsgrotto', "ula'ulabeach", 'shadyhouse', 'altarofthesunne', 'mahalotrail', 'ultramegalopolis', 'megalotower', 'ultraforest', "teamrocket'scastle"],
}
const FILES = {
  'black-white': { ...UNOVA, versions: ['black', 'white'], dir: 'blackwhite', pages: ['gyms', 'elitefour', 'cheren', 'bianca', 'plasma', 'strongtrainers'] },
  'black-2-white-2': { ...UNOVA, versions: ['black-2', 'white-2'], dir: 'black2white2', pages: ['gyms', 'elitefour', 'rival', 'teamplasma', 'n', 'strongtrainers'] },
  'x-y': { ...KALOS, versions: ['x', 'y'], dir: 'xy', pages: ['gyms', 'elitefour', 'teamflare', 'az', 'looker'] },
  'omega-ruby-alpha-sapphire': { ...HOENN, versions: ['omega-ruby', 'alpha-sapphire'], dir: 'omegarubyalphasapphire', pages: ['gyms', 'elitefour', 'rival', 'wally', 'aquamagma', 'deltaepisode'] },
  'sun-moon': { ...ALOLA, dex: 'sm', section: 'sm', versions: ['sun', 'moon'], dir: 'sunmoon', pages: ['islandtrials', 'grandtrials', 'elitefour', 'hau', 'gladion', 'teamskull', 'aetherfoundation', 'ultrabeasts', 'specialbattle'] },
  'ultra-sun-ultra-moon': {
    ...ULTRA, dex: 'sm', section: 'usum', versions: ['ultra-sun', 'ultra-moon'], dir: 'ultrasunultramoon',
    pages: ['islandtrials', 'grandtrials', 'elitefour', 'hau', 'gladion', 'teamskull', 'aetherfoundation', 'ultrareconsquad', 'teamrainbowrocket', 'maliegym'],
  },
}

const PLACES = {
  unova: [
    'dreamyard', 'wellspringcave', 'pinwheelforest', 'casteliacity', 'nimbasacity', 'coldstorage', 'driftveilcity', 'chargestonecave', 'dragonspiraltower', 'reliccastle',
    'virbankcity', 'route20', 'casteliasewers', 'plasmafrigate', 'opelucidcity', 'seasidecave', 'giantchasm', 'floccesyranch', 'route4', 'lacunosatown',
  ],
  kalos: [
    'aquacordetown', 'route2', 'santaluneforest', 'route4', 'lumiosecity', 'route5', 'camphriertown', 'parfumpalace', 'route6', 'route7', 'glitteringcave', 'ambrettetown', 'cyllagecity',
    'route10', 'geosengetown', 'route11', 'reflectioncave', 'shalourcity', 'towerofmastery', 'route12', 'coumarinecity', 'route13', 'kalospowerplant', 'route14', 'laverrecity', 'pokeballfactory',
    'route15', 'dendemilletown', 'frostcavern', 'route16', 'route17', 'anistarcity', 'flarecafe', 'lysandrelabs', 'teamflarehq', 'route18', 'terminuscave', 'couriwaytown', 'route19', 'snowbellecity',
    'route20', 'pokemonvillage', 'route21', 'victoryroad', 'kiloudecity',
  ],
  hoenn: [
    'route103', 'petalburgwoods', 'rustborocity', 'route116', 'rusturftunnel', 'granitecave', 'slateportcity', 'route110', 'mauvillecity', 'meteorfalls', 'mt.chimney', 'jaggedpass', 'lavaridgetown', 'route118',
    'southernisland', 'route119', 'fortreecity', 'route120', 'mt.pyre', 'lilycovecity', 'magmahideout', 'aquahideout', 'mossdeepcity', 'route128', 'seafloorcavern', 'caveoforigin', 'sootopoliscity',
    'victoryroad', 'evergrandecity', 'battleresort', 'skypillar', 'littleroottown', 'petalburgcity', 'seamauville', 'verdanturftown', 'route117', 'scorchedslab',
  ],
  alola: [
    'route1', 'ikitown', "hau'olicity", 'route2', "hau'olicemetery", 'verdantcavern', 'route3', 'melemelemeadow', 'seawardcave', 'route4', 'paniolatown', 'paniolaranch', 'route5', 'brooklethill', 'route6',
    'heaheacity', 'royalavenue', 'route7', 'welavolcanopark', 'route8', 'lushjungle', "diglett'stunnel", 'route9', 'konikonicity', 'memorialhill', 'akalaoutskirts', 'ruinsoflife', 'hanobeach', 'hanograndresort',
    'aetherparadise', 'maliecity', 'maliegarden', 'route10', 'mounthokulani', 'hokulaniobservatory', 'route11', 'route12', 'blushmountain', 'route13', 'tapuvillage', 'route14', 'thriftymegamart', 'route15', 'aetherhouse', 'route16',
    "ula'ulameadow", 'route17', 'potown', 'hainadesert', 'seafolkvillage', 'poniwilds', 'ancientponipath', 'ponibreakercoast', 'vastponicanyon', 'mountlanakila', 'ponigrove', 'poniplains', 'ponimeadow', 'ponicoast', 'ponigauntlet', 'battletree',
  ],
}

const json = async (f) => JSON.parse(await readFile(path.join(DEX, f), 'utf8'))
const species = new Map()
/** 그림 이름의 뒷부분 → 도감에 따로 있는 모습 */
const FORMS = { '741-p': 'oricorio-pom-pom', '741-pau': 'oricorio-pau', '741-s': 'oricorio-sensu', '745-m': 'lycanroc-midnight', '745-d': 'lycanroc-dusk' }
for (const p of await json('index.json')) {
  if (!species.has(p.num)) species.set(p.num, p)
  if (p.area === 'alola') species.set(`${p.num}-a`, p)
  for (const [k, id] of Object.entries(FORMS)) if (id === p.id) species.set(k, p)
}
const { abilities } = await json('battle.json')
const flat = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
/** 기술은 { 번호: { id } }, 도구는 { id: ... } */
const idsOf = (data) => Object.entries(data).map(([k, v]) => v.id ?? k)
const byFlat = (data) => new Map(idsOf(data).map((id) => [flat(id), id]))
const moveIds = byFlat(await json('moves.json'))
const itemIds = byFlat(await json('items.json'))
// 지금과 표기가 다른 이름
const ALIAS = { faintattack: 'feint-attack', hijumpkick: 'high-jump-kick', vicegrip: 'vice-grip', visegrip: 'vice-grip', softboiled: 'soft-boiled', selfdestruct: 'self-destruct', smellingsalt: 'smelling-salts' }

async function page(dir, name) {
  const file = path.join(CACHE, `${dir.replaceAll('/', '_')}_${name}.html`)
  if (existsSync(file)) return readFile(file, 'latin1')
  const res = await fetch(`https://www.serebii.net/${dir}/${name}.shtml`)
  if (!res.ok) throw new Error(`${res.status} ${dir}/${name}`)
  const html = Buffer.from(await res.arrayBuffer()).toString('latin1')
  await mkdir(CACHE, { recursive: true })
  await writeFile(file, html, 'latin1')
  await new Promise((r) => setTimeout(r, 700))
  return html
}
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()

/** 포켓몬 번호 → [레벨, 순서, 기술 번호] (레벨업 기술, 버전 그룹별) */
async function levelMoves(vg) {
  const out = new Map()
  for (const line of (await readFile(path.join(ROOT, '.cache', 'csv', 'pokemon_moves.csv'), 'utf8')).split(/\r?\n/)) {
    const [pid, v, move, method, level, order] = line.split(',')
    if (v !== vg || method !== '1') continue
    if (!out.has(+pid)) out.set(+pid, [])
    out.get(+pid).push([+level, +(order || 0), +move])
  }
  return out
}
const movesById = await json('moves.json')
/** 그 레벨에 알고 있는 기술 (마지막 4개, 같은 기술은 한 번) */
function lastMoves(table, num, level) {
  const list = (table.get(num) ?? []).filter(([lv]) => lv <= level).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([, , m]) => movesById[m]?.id).filter(Boolean)
  return [...new Set(list.reverse())].slice(0, 4).reverse()
}

/** 한 트레이너 표 → 엔트리 */
function parseTable(html, where, dex, table) {
  const icons = [...html.matchAll(new RegExp(`<a href="/pokedex-${dex}/(\\d+)\\.shtml"><img src="([^"]*)"`, 'g'))]
  // 링크가 다른 포켓몬으로 걸린 곳이 있어 그림의 번호를 씀 (울트라썬·울트라문 짜랑고우거의 동료 음번)
  const nums = icons.map((m) => +(m[2].match(/(\d{3})(?:-[a-z0-9]+)?\.png$/)?.[1] ?? m[1]))
  const forms = icons.map((m) => m[2].match(/\d+-([a-z]+)\.png$/)?.[1])
  const levels = [...html.matchAll(/Level\s*(\d+)/g)].map((m) => +m[1])
  const abils = [...html.matchAll(/\/abilitydex\/([a-z0-9]+)\.shtml/g)].map((m) => m[1])
  const attacks = [...html.matchAll(/<b>Attacks<\/b>:([\s\S]*?)<\/td>/g)].map((m) => {
    const links = [...m[1].matchAll(/attackdex-(?:bw|xy|sm)\/([a-z0-9-]+)\.shtml/g)].map((x) => x[1])
    // 기술 링크 없이 이름만 적힌 표도 있음 (오메가루비·알파사파이어 사천왕)
    return links.length ? links : m[1].split(/<br\s*\/?>/).map(text).filter(Boolean)
  })
  const holds = [...html.matchAll(/<b>Hold Item<\/b>:([\s\S]*?)<\/td>/g)].map((m) => m[1].match(/title="([^"]+)"/)?.[1] ?? m[1].match(/itemdex\/sprites\/([a-z0-9-]+)\.png/)?.[1])
  if (!nums.length) return null
  if (levels.length !== nums.length || (attacks.length && attacks.length !== nums.length)) throw new Error(`${where}: 포켓몬 ${nums.length}, 레벨 ${levels.length}, 기술 ${attacks.length}`)
  return nums.map((num, i) => {
    const sp = species.get(`${num}-${forms[i]}`) ?? species.get(num)
    if (!sp) throw new Error(`${where}: 전국도감 ${num} 없음`)
    const mon = { species: sp.id, level: levels[i] }
    mon.moves = !attacks.length ? lastMoves(table, num, levels[i]) : attacks[i].map((m) => {
      const id = ALIAS[flat(m)] ?? moveIds.get(flat(m))
      if (!id) console.warn(`${where}: 기술 ${m} 없음`)
      return id
    }).filter(Boolean)
    if (holds[i]) {
      const id = itemIds.get(flat(holds[i])) ?? itemIds.get(flat(`${holds[i]} held`)) // Z크리스탈은 지니는 도구 쪽 id
      if (id) mon.item = id
      else console.warn(`${where}: 도구 ${holds[i]} 없음`)
    }
    if (abils.length === nums.length) {
      const slot = sp.abilities.findIndex(([id, hidden]) => !hidden && flat(abilities[id] ?? '') === abils[i])
      if (slot >= 0) mon.abilitySlot = slot + 1
    }
    return mon
  })
}

/** 두 작품이 함께 있는 장소 페이지(알로라)에서 자기 작품의 트레이너 구역만 남김 (제목 순서는 그대로) */
function ofSection(html, section) {
  if (!section) return html
  let own = false
  return html.replace(/<a name="trainers(sm|usum)[^"]*">|<a name="(?:xy|items)[^"]*">|<table class="trainer"[\s\S]*?(?=<table class="trainer"|<a name=|$)/g, (m, sec) => {
    if (sec) own = sec === section
    else if (!m.startsWith('<table')) own = false
    else if (!own) return ''
    return m
  })
}

const list = process.argv.includes('--list')
for (const [file, { gen, vg, dex, region, grunts, versions, dir, pages, section, places = [] }] of Object.entries(FILES)) {
  const trainers = []
  const table = vg && (await levelMoves(vg))
  for (const [from, name] of [...pages.map((p) => [dir, p]), ...[...PLACES[region], ...places].map((p) => [`pokearth/${region}`, p])]) {
    const place = from !== dir
    const html = ofSection(await page(from, name), place && section)
    let n = 0
    // 표마다 자르고, 앞쪽에서 가장 가까운 제목을 장소로
    const starts = [...html.matchAll(/<table class="(?:trainer|dextable)"[^>]*>/g)].map((m) => m.index)
    starts.forEach((at, i) => {
      const rest = html.slice(at, starts[i + 1] ?? html.length)
      // 도구 줄(표의 마지막) 뒤에 오는 다른 표는 뺌
      const hold = rest.indexOf('<b>Hold Item</b>')
      const end = hold < 0 ? -1 : rest.indexOf('</table>', hold)
      const body = end < 0 ? rest : rest.slice(0, end)
      const id = `${name.toUpperCase()}_${n + 1}`
      const cell = body.match(/<td\s*(?:class="foocontent"[^>]*)?>([\s\S]*?)<\/td>/g)?.map(text).find(Boolean) ?? ''
      if (place && !grunts.test(cell)) return
      const team = parseTable(body, `${file} ${id}`, dex, table)
      if (!team) return
      n++
      const before = html.slice(0, at)
      const heading = [...before.matchAll(/<u>([\s\S]*?)<\/u>/g)].at(-1)
      trainers.push({ id, name: cell, label: text(body.match(/<i>([\s\S]*?)<\/i>/)?.[1] ?? ''), location: text(heading?.[1] ?? ''), team })
    })
  }
  if (list) {
    console.log(`\n## ${file}`)
    for (const t of trainers) console.log(`${t.id} | ${t.name} | ${t.location} | ${t.label} | ${t.team.map((m) => `${m.species} ${m.level}`).join(', ')}`)
    continue
  }
  await writeFile(path.join(OUT, `${file}.json`), JSON.stringify({ version: file, gen, versions, source: 'serebii.net', trainers }))
  console.log(`${file}: 트레이너 ${trainers.length}명`)
}
