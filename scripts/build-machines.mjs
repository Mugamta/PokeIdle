// 작품(버전 그룹)별로 기술머신·비전머신·기술레코드로 가르치는 기술 목록 → src/data/machines.json
// 상점에서 파는 기술머신을 진행 상황(클리어한 지방의 작품)으로 거르는 데 씀
// 사용: node scripts/build-machines.mjs   (scripts/.cache/csv 의 PokeAPI CSV 사용. 없으면 build-dex.mjs 를 먼저 실행)
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const csv = async (name) => {
  const text = await readFile(path.join(ROOT, '.cache', 'csv', name + '.csv'), 'utf8')
  const [head, ...rows] = text.trim().split(/\r?\n/)
  const keys = head.split(',')
  return rows.map((r) => Object.fromEntries(r.split(',').map((v, i) => [keys[i], v])))
}

const vgs = Object.fromEntries((await csv('version_groups')).map((v) => [v.id, v.identifier]))
const moves = Object.fromEntries((await csv('moves')).map((m) => [m.id, m.identifier]))
const out = {}
for (const m of await csv('machines')) {
  const vg = vgs[m.version_group_id]
  const move = moves[m.move_id]
  if (!vg || !move) continue
  ;(out[vg] ??= new Set()).add(move)
}
const json = Object.fromEntries(Object.entries(out).map(([vg, set]) => [vg, [...set].sort()]))
await writeFile(path.join(ROOT, '..', 'src', 'data', 'machines.json'), JSON.stringify(json))
console.log(Object.entries(json).map(([vg, l]) => `${vg} ${l.length}`).join(', '))
