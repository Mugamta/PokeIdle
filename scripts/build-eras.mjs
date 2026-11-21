// 세대별로 달라진 데이터 → src/data/eraChanges.json (게임 진행 세대에 따라 전투에 적용: src/core/era.ts)
// - moves: 기술의 예전 값. [그 세대까지 적용, {power, pp, acc, type, pri, chance}] (세대 오름차순)
// - typeChart: 예전 상성. [공격 타입, 방어 타입, 배율, 그 세대까지 적용]
// - types: 포켓몬의 예전 타입. {포켓몬: [[그 세대까지, [타입...]]]}
// - stats: 포켓몬의 예전 종족값. {포켓몬: [[그 세대까지, {능력 index: 값}]]}  (1세대 '특수'는 특공·특방 모두)
// PokeAPI CSV: move_changelog, type_efficacy_past, pokemon_types_past, pokemon_stats_past (scripts/.cache/csv, 없으면 내려받음)
// 사용: node scripts/build-eras.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const CSV_DIR = path.join(ROOT, '.cache', 'csv')
const BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/'
async function csv(name) {
  const file = path.join(CSV_DIR, name + '.csv')
  let text
  try {
    text = await readFile(file, 'utf8')
  } catch {
    const res = await fetch(BASE + name + '.csv')
    if (!res.ok) throw new Error(`${name}: ${res.status}`)
    text = await res.text()
    await mkdir(CSV_DIR, { recursive: true })
    await writeFile(file, text)
  }
  const [head, ...rows] = text.trim().split(/\r?\n/)
  const keys = head.split(',')
  return rows.map((r) => Object.fromEntries(r.split(',').map((v, i) => [keys[i], v])))
}

const vgGen = Object.fromEntries((await csv('version_groups')).map((v) => [v.id, Number(v.generation_id)]))
const vgOrder = Object.fromEntries((await csv('version_groups')).map((v) => [v.id, Number(v.order)]))
const moveIdent = Object.fromEntries((await csv('moves')).map((m) => [m.id, m.identifier]))
const typeIdent = Object.fromEntries((await csv('types')).map((t) => [t.id, t.identifier]))
const pokeIdent = Object.fromEntries((await csv('pokemon')).map((p) => [p.id, p.identifier]))
const num = (v) => (v === '' || v == null ? undefined : Number(v))

// 기술: 변경 기록의 값 = 그 작품에서 바뀌기 전 값 → 그 작품의 세대 - 1 까지 적용
const moves = {}
const changelog = (await csv('move_changelog')).sort((a, b) => vgOrder[a.changed_in_version_group_id] - vgOrder[b.changed_in_version_group_id])
for (const r of changelog) {
  const id = moveIdent[r.move_id]
  const until = vgGen[r.changed_in_version_group_id] - 1
  if (!id || until < 1) continue
  const v = {}
  if (r.power) v.power = num(r.power)
  if (r.pp) v.pp = num(r.pp)
  if (r.accuracy) v.acc = num(r.accuracy)
  if (r.type_id) v.type = typeIdent[r.type_id]
  if (r.priority) v.pri = num(r.priority)
  if (r.effect_chance) v.chance = num(r.effect_chance)
  if (!Object.keys(v).length) continue
  ;(moves[id] ??= []).push([until, v])
}
for (const list of Object.values(moves)) list.sort((a, b) => a[0] - b[0])

const typeChart = (await csv('type_efficacy_past')).map((r) => [typeIdent[r.damage_type_id], typeIdent[r.target_type_id], Number(r.damage_factor) / 100, Number(r.generation_id)])

const types = {}
const typeRows = {}
for (const r of await csv('pokemon_types_past')) {
  const id = pokeIdent[r.pokemon_id]
  if (!id) continue
  ;((typeRows[id] ??= {})[r.generation_id] ??= []).push([Number(r.slot), typeIdent[r.type_id]])
}
for (const [id, byGen] of Object.entries(typeRows))
  types[id] = Object.entries(byGen).map(([g, list]) => [Number(g), list.sort((a, b) => a[0] - b[0]).map((x) => x[1])]).sort((a, b) => a[0] - b[0])

// 능력 index: 0 HP, 1 공격, 2 방어, 3 특공, 4 특방, 5 스피드 (PokeAPI stat_id 1~6, 9 = 1세대 특수)
const STAT_INDEX = { 1: [0], 2: [1], 3: [2], 4: [3], 5: [4], 6: [5], 9: [3, 4] }
const statRows = {}
for (const r of await csv('pokemon_stats_past')) {
  const id = pokeIdent[r.pokemon_id]
  const idx = STAT_INDEX[r.stat_id]
  if (!id || !idx) continue
  const o = ((statRows[id] ??= {})[r.generation_id] ??= {})
  for (const i of idx) o[i] = Number(r.base_stat)
}
const stats = {}
for (const [id, byGen] of Object.entries(statRows)) stats[id] = Object.entries(byGen).map(([g, o]) => [Number(g), o]).sort((a, b) => a[0] - b[0])

await writeFile(path.join(ROOT, '..', 'src', 'data', 'eraChanges.json'), JSON.stringify({ moves, typeChart, types, stats }))
console.log('moves', Object.keys(moves).length, 'typeChart', typeChart.length, 'types', Object.keys(types).length, 'stats', Object.keys(stats).length)
