// 5세대(블랙·화이트, 블랙2·화이트2) 주요 트레이너 → public/data/trainers/<버전 그룹>.json
// 사용: node scripts/build-trainers-gen5.mjs   (--list 를 붙이면 번호·엔트리 목록만 보여 줌)
//
// 5세대는 디컴파일 자료가 없어 serebii.net 의 관장·사천왕·라이벌·플라스마단 페이지를 읽음 (scripts/.cache/serebii 에 저장해 두고 다시 받지 않음)
// - 플라스마단 조무래기 등은 장소 페이지(pokearth/unova)에서 이름이 GRUNTS 와 맞는 것만. 두 작품이 한 페이지에 있어 두 파일에 같이 들어감 (레벨로 구분)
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

const FILES = {
  'black-white': { versions: ['black', 'white'], dir: 'blackwhite', pages: ['gyms', 'elitefour', 'cheren', 'bianca', 'plasma', 'strongtrainers'] },
  'black-2-white-2': { versions: ['black-2', 'white-2'], dir: 'black2white2', pages: ['gyms', 'elitefour', 'rival', 'teamplasma', 'n', 'strongtrainers'] },
}

const PLACES = [
  'dreamyard', 'wellspringcave', 'pinwheelforest', 'casteliacity', 'nimbasacity', 'coldstorage', 'driftveilcity', 'chargestonecave', 'dragonspiraltower', 'reliccastle',
  'virbankcity', 'route20', 'casteliasewers', 'plasmafrigate', 'opelucidcity', 'seasidecave', 'giantchasm', 'floccesyranch', 'route4', 'lacunosatown',
]
const GRUNTS = /plasma|shadow|sage|colress|zinzolin/i

const json = async (f) => JSON.parse(await readFile(path.join(DEX, f), 'utf8'))
const species = new Map()
for (const p of await json('index.json')) if (!species.has(p.num)) species.set(p.num, p)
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

/** 한 트레이너 표 → 엔트리 */
function parseTable(html, where) {
  const nums = [...html.matchAll(/<a href="\/pokedex-bw\/(\d+)\.shtml"><img/g)].map((m) => +m[1])
  const levels = [...html.matchAll(/Level\s*(\d+)/g)].map((m) => +m[1])
  const abils = [...html.matchAll(/\/abilitydex\/([a-z0-9]+)\.shtml/g)].map((m) => m[1])
  const attacks = [...html.matchAll(/<b>Attacks<\/b>:([\s\S]*?)<\/td>/g)].map((m) => [...m[1].matchAll(/attackdex-bw\/([a-z0-9-]+)\.shtml/g)].map((x) => x[1]))
  const holds = [...html.matchAll(/<b>Hold Item<\/b>:([\s\S]*?)<\/td>/g)].map((m) => m[1].match(/title="([^"]+)"/)?.[1])
  if (!nums.length) return null
  if (levels.length !== nums.length || attacks.length !== nums.length) throw new Error(`${where}: 포켓몬 ${nums.length}, 레벨 ${levels.length}, 기술 ${attacks.length}`)
  return nums.map((num, i) => {
    const sp = species.get(num)
    if (!sp) throw new Error(`${where}: 전국도감 ${num} 없음`)
    const mon = { species: sp.id, level: levels[i] }
    mon.moves = attacks[i].map((m) => {
      const id = ALIAS[flat(m)] ?? moveIds.get(flat(m))
      if (!id) console.warn(`${where}: 기술 ${m} 없음`)
      return id
    }).filter(Boolean)
    if (holds[i]) {
      const id = itemIds.get(flat(holds[i]))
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

const list = process.argv.includes('--list')
for (const [file, { versions, dir, pages }] of Object.entries(FILES)) {
  const trainers = []
  for (const [from, name] of [...pages.map((p) => [dir, p]), ...PLACES.map((p) => ['pokearth/unova', p])]) {
    const place = from !== dir
    const html = await page(from, name)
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
      if (place && !GRUNTS.test(cell)) return
      const team = parseTable(body, `${file} ${id}`)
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
  await writeFile(path.join(OUT, `${file}.json`), JSON.stringify({ version: file, gen: 5, versions, source: 'serebii.net', trainers }))
  console.log(`${file}: 트레이너 ${trainers.length}명`)
}
