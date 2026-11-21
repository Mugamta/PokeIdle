// 작품(버전 그룹)별로 기술머신·기술레코드로 가르치는 기술 목록 → src/data/machines.json
// 비전머신(6세대까지 machine_number 101 이상)은 상점에서 팔지 않으므로 뺌 (원작 위치에서 받음: keyItemGifts.ts)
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

const vgRows = await csv('version_groups')
const vgs = Object.fromEntries(vgRows.map((v) => [v.id, v.identifier]))
// 비전머신이 있던 작품: 6세대까지 (7세대부터 machine_number 101 이상은 기술머신·기술레코드)
const hasHm = Object.fromEntries(vgRows.map((v) => [v.id, Number(v.generation_id) <= 6]))
const moves = Object.fromEntries((await csv('moves')).map((m) => [m.id, m.identifier]))
const out = {}
for (const m of await csv('machines')) {
  const vg = vgs[m.version_group_id]
  const move = moves[m.move_id]
  if (!vg || !move || (hasHm[m.version_group_id] && Number(m.machine_number) >= 101)) continue
  ;(out[vg] ??= new Set()).add(move)
}
const json = Object.fromEntries(Object.entries(out).map(([vg, set]) => [vg, [...set].sort()]))
await writeFile(path.join(ROOT, '..', 'src', 'data', 'machines.json'), JSON.stringify(json))
console.log(Object.entries(json).map(([vg, l]) => `${vg} ${l.length}`).join(', '))
