// scripts/.cache/encounters-raw.json (fetch-encounters.mjs 결과) → src/data/encounters/<지방 key>.json
// 사용: node scripts/build-encounters.mjs   (지방·장소 정의는 scripts/encounter-groups.mjs)
//
// 규칙
// - 스테이지는 장소 × 조우 방법 × 구역(층) × 버전으로 나눔. 출현표가 같은 구역·버전끼리는 하나로 묶음
//   · 조우 방법: 풀숲/동굴(walk), 박치기, 바위깨기는 각각 별도 육지 스테이지 ("29번도로 (박치기)")
//     수상 스테이지 "OO (수상)" = 파도타기 + 낚시. 방법별 출현표(methods)도 함께 저장 (게임에서 가진 수단에 따라 섞음)
//     all / day·night 는 모든 방법을 합친 전체 출현표 (도감·스테이지 정보용)
//   · 구역: 층·구역마다 ("달맞이산 B1F", "사파리존 (동쪽 구역)")
//   · 버전: 같은 지방으로 묶은 버전들 ("1번도로 (적·청)", "1번도로 (피카츄)"). 버전 그룹(기술 배치)이 다르면 출현표가 같아도 나눔
//   이름 = 장소 [층] (구역, 방법, 수상, 버전). 나누지 않은 스테이지는 장소 이름 그대로
// - base = 이전 저장 데이터(stageOrder 3)의 스테이지 이름 (저장 데이터 변환·기술가르침 조건용)
//   한국어 표기를 바로잡아 장소 이름을 바꾸면 src/data/legacyStages.ts 의 LEGACY_RENAMES 에 옛 이름을 적을 것
// - alt: 같은 장소·방법에서 나뉜 스테이지 중 출현 포켓몬 구성이 같은(레벨·출현율만 다른) 것끼리 같은 값 → 하나만 클리어하면 됨
// - 낮/밤 출현표를 따로 만듦. 원작 아침+낮 → 낮, 밤 → 밤. 시간 구분 없는 게임(FRLG)은 낮=밤
// - vg: 출현 데이터를 가져온 게임의 버전 그룹 (야생 포켓몬 기술 배치 기준), versions: PokeAPI 버전
// - 특수 조건(대량발생, 라디오, 요일, 벌레잡기대회, 도감 완성 후, 고정 심볼 등)으로만 나오는
//   일반 포켓몬은 출현율 0.1% 고정 (고정 심볼류는 풀숲 스테이지에). 전설/환상, 선물/교환 포켓몬은 제외
// - 5세대: 짙은 풀숲은 별도 육지 스테이지 "OO (짙은 풀숲)". 흔들리는 풀숲·흙먼지·다리 그림자·거품은 같은 곳의 출현표에 5%(SPOT_RATE)로 섞음
//   사계절 출현표는 네 계절을 평균 냄. 은혈(숨겨진 굴)은 특수 출현 0.1%
// - X·Y: 꽃밭·거친 땅은 풀숲과 같은 것으로 합침(METHOD_ALIAS). 풀숲보다 레벨이 훨씬 높은 꽃밭만 별도 스테이지 "OO (꽃밭)". 무리 배틀(horde)과 흔들리는 덤불·천장·하늘·쓰레기통에서 튀어나오는 것은
//   같은 곳의 출현표에 5%(SPOT_RATE)로 섞음. 프렌드사파리는 타입마다 한 스테이지, 세 칸의 포켓몬이 모두 고르게 나옴
//   짙은 풀숲과 엔딩 후 레벨인 층은 레벨이 맞는 육지 스테이지 뒤로 옮김 (group.byLevel)
// - 오메가루비·알파사파이어: 무리 배틀은 X·Y와 같음. 도감내비에만 나오는 다른 지방 포켓몬은 특수 출현 0.1%.
//   환상섬 등은 날마다 바뀌는 여덟 곳을 평균 냄. 긴 풀숲은 풀숲과 합침
// - 썬·문: 그림자·나무열매나무·쫓아가면 만나는 꼬시레와 난입 배틀에서만 나오는 포켓몬은 같은 곳의 출현표에 5%(SPOT_RATE)로 섞음.
//   날씨가 있어야 난입하는 포켓몬은 특수 출현 0.1%. 풀숲이 없는 장소의 나무열매나무·꼬시레는 뺌 (다른 곳에서도 나옴)
// - 소드·실드: 날씨·숨어 있는 포켓몬과 돌아다니는 포켓몬은 fetch-encounters-galar.mjs 에서 한 표로 줄임. 와일드에리어를 혼자 돌아다니는 강한 포켓몬은
//   레벨이 훨씬 높아 별도 육지 스테이지 "OO (강한 포켓몬)" (group.byLevel 로 레벨이 맞는 자리에)
// - 레츠고: 드물게 나타나는 포켓몬(이상해씨·럭키 등, 원작에서는 연속 포획을 하면 잘 나옴)은 같은 곳의 출현표에 합쳐서 1%(RARE_RATE)로 섞음
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { GROUPS } from './encounter-groups.mjs'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const raw = JSON.parse(await readFile(path.join(ROOT, '.cache', 'encounters-raw.json'), 'utf8'))

// 오메가루비·알파사파이어: serebii.net 의 표 (fetch-encounters-serebii.mjs)
const serebii = JSON.parse(await readFile(path.join(ROOT, '.cache', 'encounters-serebii.json'), 'utf8'))
// 알로라지방: serebii.net 의 표 (fetch-encounters-alola.mjs)
const alola = JSON.parse(await readFile(path.join(ROOT, '.cache', 'encounters-alola.json'), 'utf8'))
// 레츠고! 피카츄·레츠고! 이브이: serebii.net 의 표 (fetch-encounters-lgpe.mjs)
const lgpe = JSON.parse(await readFile(path.join(ROOT, '.cache', 'encounters-lgpe.json'), 'utf8'))
// 소드·실드: PokeAPI CSV 의 표를 줄인 것 (fetch-encounters-galar.mjs)
const galar = JSON.parse(await readFile(path.join(ROOT, '.cache', 'encounters-galar.json'), 'utf8'))
Object.assign(raw.locations, serebii.locations, alola.locations, lgpe.locations, galar.locations)
raw.species = { ...galar.species, ...lgpe.species, ...alola.species, ...serebii.species, ...raw.species }

const SPECIAL_RATE = 0.1
/** 5세대 흔들리는 풀숲 등이 나올 비중 */
const SPOT_RATE = 0.05
/** 레츠고의 드문 출현이 나올 비중 */
const RARE_RATE = 0.01

// 버전 표기 (스테이지 이름 뒤에 붙임)
const VERSION_KO = {
  red: '적', blue: '청', yellow: '피카츄', gold: '금', silver: '은', crystal: '크리스탈',
  ruby: '루비', sapphire: '사파이어', emerald: '에메랄드', firered: '파이어레드', leafgreen: '리프그린',
  diamond: '디아루가', pearl: '펄기아', platinum: '플라티나', heartgold: '하트골드', soulsilver: '소울실버',
  black: '블랙', white: '화이트', 'black-2': '블랙2', 'white-2': '화이트2', x: 'X', y: 'Y',
  'omega-ruby': '오메가루비', 'alpha-sapphire': '알파사파이어',
  sun: '썬', moon: '문', 'ultra-sun': '울트라썬', 'ultra-moon': '울트라문',
  'lets-go-pikachu': '레츠고! 피카츄', 'lets-go-eevee': '레츠고! 이브이', sword: '소드', shield: '실드',
}

// 버전 → 버전 그룹 (야생 포켓몬 기술 배치)
const VERSION_VG = {
  red: 'red-blue', blue: 'red-blue', yellow: 'yellow', gold: 'gold-silver', silver: 'gold-silver', crystal: 'crystal',
  ruby: 'ruby-sapphire', sapphire: 'ruby-sapphire', emerald: 'emerald', firered: 'firered-leafgreen', leafgreen: 'firered-leafgreen',
  diamond: 'diamond-pearl', pearl: 'diamond-pearl', platinum: 'platinum', heartgold: 'heartgold-soulsilver', soulsilver: 'heartgold-soulsilver',
  black: 'black-white', white: 'black-white', 'black-2': 'black-2-white-2', 'white-2': 'black-2-white-2', x: 'x-y', y: 'x-y',
  'omega-ruby': 'omega-ruby-alpha-sapphire', 'alpha-sapphire': 'omega-ruby-alpha-sapphire',
  sun: 'sun-moon', moon: 'sun-moon', 'ultra-sun': 'ultra-sun-ultra-moon', 'ultra-moon': 'ultra-sun-ultra-moon',
  'lets-go-pikachu': 'lets-go-pikachu-lets-go-eevee', 'lets-go-eevee': 'lets-go-pikachu-lets-go-eevee',
  sword: 'sword-shield', shield: 'sword-shield',
}

// 육지 조우 방법 (각각 별도 스테이지) → 이름에 붙는 표기
const LAND_METHODS = { walk: null, 'strong-walk': '강한 포켓몬', 'dark-grass': '짙은 풀숲', 'flower-field': '꽃밭', headbutt: '박치기', 'rock-smash': '바위깨기' }
// 수상 조우 방법별 가중치 (전체 출현표용)
const WATER_WEIGHTS = { surf: 0.4, 'old-rod': 0.2, 'good-rod': 0.2, 'super-rod': 0.2 }
const SPECIAL_METHODS = new Set(['static', 'pokeflute', 'squirt-bottle', 'honey-tree', 'feebas-tile-fishing', 'devon-scope', 'seaweed', 'hidden-grotto'])
// 콘텐츠 목록(src/data/contents.ts)에서 한 마리씩 싸우는 고정 심볼·꿀나무·빈티나 낚시: 출현표에는 넣지 않음
const CONTENT_METHODS = new Set(['static', 'pokeflute', 'squirt-bottle', 'devon-scope', 'seaweed', 'honey-tree', 'feebas-tile-fishing'])
const EXCLUDED_METHODS = new Set(['gift', 'gift-egg', 'npc-trade', 'berry-trees'])
// 같은 방법으로 묶어서 계산 (하트골드·소울실버 박치기 나무 높이별 구분)
// 도감에 따로 없는 모습 → 도감의 포켓몬 (배쓰나이 청색근의 모습, 호바귀의 크기)
const SPECIES_ALIAS = {
  'basculin-blue-striped': 'basculin-red-striped',
  'pumpkaboo-small': 'pumpkaboo-average', 'pumpkaboo-large': 'pumpkaboo-average', 'pumpkaboo-super': 'pumpkaboo-average',
}
const FLOWERS = new Set(['yellow-flowers', 'red-flowers', 'purple-flowers'])
const METHOD_ALIAS = { 'headbutt-low': 'headbutt', 'headbutt-normal': 'headbutt', 'headbutt-high': 'headbutt',
  ...Object.fromEntries([...FLOWERS].map((m) => [m, 'walk'])), 'rough-terrain': 'walk' }
// 5세대: 가끔 생기는 자리(흔들리는 풀숲 등) → 그 자리가 생기는 곳의 조우 방법
// X·Y: 무리 배틀, 덤불·땅속·천장·하늘·쓰레기통에서 튀어나오는 것
const SPOT_METHODS = {
  horde: 'walk', 'rustling-bush-ambush': 'walk', 'ground-ambush': 'walk', 'ceiling-ambush': 'walk', 'sky-ambush': 'walk', 'trash-can-ambush': 'walk',
  'berry-tree-ambush': 'walk', 'chase-ambush': 'walk', 'sos-walk': 'walk',
  'grass-spots': 'walk', 'cave-spots': 'walk', 'bridge-spots': 'walk', 'surf-spots': 'surf', 'super-rod-spots': 'super-rod',
  'rare-walk': 'walk', 'rare-surf': 'surf',
}

// 이전(stageOrder 3)에 장소와 다른 이름의 스테이지로 나눴던 구역. base 계산용. 키 = 장소 이름
const LEGACY_SPLITS = {
  '어둠의 동굴': [
    { name: '어둠의 동굴', areas: ['dark-cave-violet-city-entrance'] },
    { name: '어둠의 동굴 (검은먹시티 쪽)', areas: ['dark-cave-blackthorn-city-entrance'] },
  ],
  연결동굴: [
    { name: '연결동굴', areas: ['union-cave-1f', 'union-cave-b1f'] },
    { name: '연결동굴 B2F', areas: ['union-cave-b2f'] },
  ],
  야돈우물: [
    { name: '야돈우물', areas: ['slowpoke-well-1f'] },
    { name: '야돈우물 B1F', areas: ['slowpoke-well-b1f'] },
  ],
  절구산: [
    { name: '절구산', areas: ['mt-mortar-1f', 'mt-mortar-b1f', 'mt-mortar-lower-cave'] },
    { name: '절구산 (위층 동굴)', areas: ['mt-mortar-upper-cave'] },
  ],
  '알프의 유적': [
    { name: '알프의 유적', areas: ['ruins-of-alph-interior-a', 'ruins-of-alph-interior-b', 'ruins-of-alph-interior-c', 'ruins-of-alph-interior-d'] },
    { name: '알프의 유적 (바깥)', areas: ['ruins-of-alph-outside'] },
  ],
}

const dimOf = (c) =>
  c.startsWith('time-') ? 'time'
  : c.startsWith('radio-') ? 'radio'
  : c.startsWith('swarm-') ? 'swarm'
  : c.startsWith('bug-catching-contest-') ? 'contest'
  : c.startsWith('headbutt-tree-') ? 'tree'
  : c.startsWith('story-progress-') ? 'story'
  : c.startsWith('weekday-') ? 'weekday'
  : c.startsWith('radar-') ? 'radar'
  : c.startsWith('slot2-') ? 'slot2'
  : c.startsWith('johto-safari-blocks-') ? 'safari-blocks'
  : c.startsWith('great-marsh-daily-') ? 'marsh-daily'
  : c.startsWith('backlot-') ? 'backlot'
  : c.startsWith('season-') ? 'season'
  : c.startsWith('friend-safari-slot-') ? 'safari-slot'
  : c.startsWith('trash-can-type-') ? 'trash'
  : c.startsWith('mirage-day-') ? 'mirage'
  : c

// 일반(비특수) 상황에서 각 조건 차원이 가질 수 있는 값. 여러 개면 평균
function normalOptions(dim, phase) {
  switch (dim) {
    case 'time': return phase === 'day' ? ['time-morning', 'time-day'] : ['time-night']
    case 'radio': return ['radio-off']
    case 'swarm': return ['swarm-no']
    case 'contest': return ['bug-catching-contest-no']
    case 'tree': return ['headbutt-tree-common', 'headbutt-tree-rare']
    case 'story': return ['story-progress-before-national-dex']
    case 'radar': return ['radar-off']
    case 'slot2': return ['slot2-none']
    case 'safari-blocks': return ['johto-safari-blocks-inactive']
    case 'marsh-daily': return ['great-marsh-daily-slot-none']
    case 'backlot': return ['backlot-not-mentioned']
    case 'season': return ['season-spring', 'season-summer', 'season-autumn', 'season-winter']
    case 'safari-slot': return ['friend-safari-slot-1', 'friend-safari-slot-2', 'friend-safari-slot-3']
    case 'trash': return ['trash-can-type-daily']
    case 'mirage': return [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `mirage-day-${n}`)
    default: return [null] // weekday 등: 일반 상황에서는 해당 조건이 성립하지 않음
  }
}

function cartesian(lists) {
  return lists.reduce((acc, l) => acc.flatMap((a) => l.map((x) => [...a, x])), [[]])
}

// 한 그룹(버전·구역·방법)의 일반 출현 비율 {pokemon: share(0~1)} 과 레벨, 적용된 행 집합
function groupShares(rows, phase) {
  const dims = [...new Set(rows.flatMap((r) => r.conditions.map(dimOf)))]
  const contexts = cartesian(dims.map((d) => normalOptions(d, phase).map((v) => [d, v])))
  const shares = {}
  const levels = {}
  const used = new Set()
  let n = 0
  for (const ctx of contexts) {
    const chosen = new Map(ctx)
    const applicable = rows.filter((r) => r.conditions.every((c) => chosen.get(dimOf(c)) === c))
    const total = applicable.reduce((s, r) => s + r.chance, 0)
    if (!total) continue
    n++
    for (const r of applicable) {
      used.add(r)
      shares[r.pokemon] = (shares[r.pokemon] ?? 0) + r.chance / total
      const lv = (levels[r.pokemon] ??= [r.min, r.max])
      lv[0] = Math.min(lv[0], r.min)
      lv[1] = Math.max(lv[1], r.max)
    }
  }
  for (const k in shares) shares[k] /= n || 1
  return { shares, levels, used }
}

/** 보통 출현 + 가끔 생기는 자리(spot) 출현을 섞음. 한쪽만 있으면 그것만 */
function withSpots(rows, phase) {
  const spots = rows.filter((r) => r.spot)
  if (!spots.length) return groupShares(rows, phase)
  const a = groupShares(rows.filter((r) => !r.spot), phase)
  const b = groupShares(spots, phase)
  if (!Object.keys(a.shares).length) return b
  if (!Object.keys(b.shares).length) return a
  const out = { shares: {}, levels: {}, used: new Set([...a.used, ...b.used]) }
  const rate = spots[0].spot
  for (const [g, w] of [[a, 1 - rate], [b, rate]])
    for (const [p, s] of Object.entries(g.shares)) {
      out.shares[p] = (out.shares[p] ?? 0) + s * w
      const lv = (out.levels[p] ??= [...g.levels[p]])
      lv[0] = Math.min(lv[0], g.levels[p][0])
      lv[1] = Math.max(lv[1], g.levels[p][1])
    }
  return out
}

function buildTable(rows, weights, phase) {
  const byMethod = {}
  for (const r of rows) if (weights[r.method] != null) (byMethod[r.method] ??= []).push(r)
  const methods = Object.keys(byMethod)
  const wSum = methods.reduce((s, m) => s + weights[m], 0)

  const rate = {}
  const levels = {}
  const used = new Set()
  for (const m of methods) {
    // 버전·구역별 그룹 평균
    const groups = {}
    for (const r of byMethod[m]) (groups[`${r.version}|${r.area}`] ??= []).push(r)
    const gs = Object.values(groups).map((g) => withSpots(g, phase)).filter((g) => Object.keys(g.shares).length)
    for (const g of gs) {
      g.used.forEach((r) => used.add(r))
      for (const [p, s] of Object.entries(g.shares)) {
        rate[p] = (rate[p] ?? 0) + (s / gs.length) * (weights[m] / wSum)
        const lv = (levels[p] ??= [...g.levels[p]])
        lv[0] = Math.min(lv[0], g.levels[p][0])
        lv[1] = Math.max(lv[1], g.levels[p][1])
      }
    }
  }
  return { rate, levels, used }
}

function finalize(normal, specials) {
  const specialList = Object.entries(specials).filter(([p]) => !(p in normal.rate))
  const scale = 100 - SPECIAL_RATE * specialList.length
  const out = Object.entries(normal.rate)
    .map(([p, r]) => ({ p, min: normal.levels[p][0], max: normal.levels[p][1], rate: Math.max(0.1, Math.round(r * scale * 10) / 10) }))
    .sort((a, b) => b.rate - a.rate)
  for (const [p, lv] of specialList) out.push({ p, min: lv[0], max: lv[1], rate: SPECIAL_RATE, special: true })
  return out
}

/** withStatic = 정해진 칸에만 나오는 것(SPECIAL_METHODS)도 특수 출현으로 넣음 (풀숲 스테이지). 고정 심볼은 콘텐츠에서 다루므로 뺌 */
function buildStage(rows, weights, withStatic = false) {
  const normals = { day: buildTable(rows, weights, 'day'), night: buildTable(rows, weights, 'night') }
  if (!Object.keys(normals.day.rate).length && !Object.keys(normals.night.rate).length) return null
  // 특수: 낮/밤 어느 일반 상황에서도 적용되지 않은 행 + 고정 심볼류 (육지 스테이지에만)
  const usedAny = new Set([...normals.day.used, ...normals.night.used])
  const specials = {}
  const statics = {}
  for (const r of rows) {
    const isSpecialMethod = SPECIAL_METHODS.has(r.method)
    if (isSpecialMethod ? !withStatic : weights[r.method] == null || usedAny.has(r)) continue
    if (raw.species[r.pokemon].legendary) continue
    const lv = ((CONTENT_METHODS.has(r.method) ? statics : specials)[r.pokemon] ??= [r.min, r.max])
    lv[0] = Math.min(lv[0], r.min)
    lv[1] = Math.max(lv[1], r.max)
  }
  // 낮/밤 어느 쪽에서든 일반 출현하는 포켓몬은 특수에서 제외
  for (const p of [...Object.keys(normals.day.rate), ...Object.keys(normals.night.rate)]) {
    delete specials[p]
    delete statics[p]
  }
  // 고정 심볼이 있는 구역은 계속 따로 나눔 (스테이지 번호가 저장 데이터에 쓰이므로 구역 구분이 바뀌면 안 됨). 출력할 때 지움
  const own = Object.keys(statics).length ? { statics } : {}
  const tables = { day: finalize(normals.day, specials), night: finalize(normals.night, specials) }
  if (JSON.stringify(tables.day) === JSON.stringify(tables.night)) return { all: tables.day, ...own }
  return { ...tables, ...own }
}

// 구역 slug 의 장소 slug 뒤 부분 → 표기. 층(1F, B1F...)은 장소 이름 뒤에, 나머지는 괄호 안에
const AREA_KO = {
  area: '', 'south-towards-viridian-city': '남쪽', 'north-towards-pewter-city': '북쪽', 'pokemon-center': '포켓몬센터',
  middle: '중앙', 'area-1-east': '동쪽 구역', 'area-2-north': '북쪽 구역', 'area-3-west': '서쪽 구역',
  'violet-city-entrance': '도라지시티 쪽', 'blackthorn-city-entrance': '검은먹시티 쪽', outside: '바깥',
  'interior-a': '안쪽 A', 'interior-b': '안쪽 B', 'interior-c': '안쪽 C', 'interior-d': '안쪽 D',
  'lower-cave': '아래층 동굴', 'upper-cave': '위층 동굴', roof: '옥상', top: '꼭대기', back: '안쪽', 'backsmall-room': '안쪽 작은 방',
  '1fsmall-room': '1F 작은 방', entrance: '입구', 'weather-institute': '날씨연구소',
  'nwmach-bike-area': '북서쪽 마하자전거 구역', 'neacro-bike-area': '북동쪽 곡예자전거 구역', sw: '남서쪽', se: '남동쪽',
  summit: '정상', underwater: '해저', 'high-tide': '만조', 'low-tide': '간조', apex: '꼭대기',
  'expansion-south': '남쪽 확장 구역', 'expansion-north': '북쪽 확장 구역', cave: '동굴', inside: '안',
  '1f-cave-behind-team-rocket': '1F 로켓단 뒤 동굴',
  waterfall: '폭포', 'item-rooms': '아이템 방', 'exterior-snowfall': '바깥 눈', 'exterior-blizzard': '바깥 눈보라',
  '4f-small-room': '4F 작은 방', '1f-from-exterior': '1F 바깥 쪽',
  '26-plus-different-unown-caught': '안농 26종 이상 잡은 후', '10-25-different-unown-caught': '안농 10~25종 잡은 후',
  '0-9-different-unown-caught': '안농 9종 이하', 'dining-room': '식당', '2f-private-room': '2F 개인실',
  '2f-leftmost-room': '2F 맨 왼쪽 방', '2f-left-room': '2F 왼쪽 방', '2f-middle-room': '2F 가운데 방',
  '2f-right-room': '2F 오른쪽 방', '2f-rightmost-room': '2F 맨 오른쪽 방', cavern: '동굴 안',
  'before-galactic-intervention': '갤럭시단 사건 전', 'after-galactic-intervention': '갤럭시단 사건 후',
  'inside-b1f': '안 B1F', 'inside-exit': '안 출구', 'island-house': '섬의 집', 'heatran-chamber': '히드런의 방',
  'before-pillar-1': '첫째 기둥 앞', 'between-pillars-1-and-2': '첫째~둘째 기둥 사이', 'between-pillars-2-and-3': '둘째~셋째 기둥 사이',
  'after-pillar-3': '셋째 기둥 뒤', 'cave-gate': '동굴 입구', 'inside-cave': '동굴 안', peak: '정상',
  desert: '사막', plains: '평원', meadow: '초원', forest: '숲', swamp: '늪', marshland: '습지', mountain: '산',
  'rocky-beach': '바위 해변', wasteland: '황무지', savannah: '사바나', wetland: '습원',
  // 하나지방 (구역 이름은 공식 표기가 아니라 위치를 설명한 것)
  a: '위쪽', b: '아래쪽', c: '깊은 곳', d: '깊은 방', 'victory-road-gate': '게이트 앞', 'forest-cave': '숲속 동굴',
  'castelia-sewers-entrance': '구름하수도 쪽', 'relic-castle-entrance': '고대의 성 쪽', 'pwt-entrance': '물풍경시티 쪽',
  inner: '안쪽', outer: '바깥쪽', 'unknown-area-38': '안쪽 방',
  '1f-unknown-room': '1F', '4f-middle-room': '위층',
  ...Object.fromEntries([[53, 53, '1F'], [54, 61, '중간층'], [62, 66, '위층']].flatMap(([a, b, l]) => Array.from({ length: b - a + 1 }, (_, i) => [`unova-victory-road|unknown-area-${a + i}`, l]))),
  ...Object.fromEntries([48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60].map((n) => [`reversal-mountain|unknown-area-${n}`, n === 48 ? '바깥' : n === 50 || n === 56 ? '깊은 곳' : '안'])),
  ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`unova-victory-road-2|unknown-area-${71 + i}`, `${i + 1}구역`])),
  // 칼로스지방
  'glittering-cave|unknown-area-303': '통로', 'glittering-cave|unknown-area-304': '안쪽',
  'reflection-cave|unknown-area-305': '1F', 'reflection-cave|unknown-area-306': 'B1F', 'reflection-cave|unknown-area-307': 'B2F', 'reflection-cave|unknown-area-308': 'B3F',
  'frost-cavern|unknown-area-313': '바깥', 'frost-cavern|unknown-area-314': '1F', 'frost-cavern|unknown-area-315': '2F', 'frost-cavern|unknown-area-316': '3F', 'frost-cavern|unknown-area-317': '1F',
  'zygardes-chamber': 'B3F', 'terminus-cave|b1f-left': 'B1F', 'terminus-cave|b1f-right': 'B1F',
  'kalos-victory-road|unknown-area-322': '동굴 1', 'kalos-victory-road|unknown-area-324': '동굴 2', 'kalos-victory-road|unknown-area-326': '동굴 3', 'kalos-victory-road|unknown-area-328': '동굴 4',
  ...Object.fromEntries(Object.entries({
    normal: '노말', fire: '불꽃', fighting: '격투', water: '물', flying: '비행', grass: '풀', poison: '독', electric: '전기', ground: '땅',
    psychic: '에스퍼', rock: '바위', ice: '얼음', bug: '벌레', dragon: '드래곤', ghost: '고스트', dark: '악', steel: '강철', fairy: '페어리',
  }).map(([k, v]) => [`friend-safari|${k}`, v])),
  // 호연지방 (오메가루비·알파사파이어)
  south: '남쪽', north: '북쪽', nw: '북서쪽', ne: '북동쪽',
  'mt-moon-square': '달맞이산 광장', '1f-top': '1F 위쪽', mountainside: '산기슭',
  // 알로라지방
  // 가라르지방 (공식 표기가 아니라 위치를 설명한 것)
  main: '', 'steamdrift-way': '키르쿠스마을 쪽', 'circhester-bay': '키르쿠스마을 앞바다', 'near-station': '역 앞',
  outskirts: '하우올리시티 외곽', school: '트레이너스쿨', west: '서쪽', east: '동쪽', 'ten-carat-hill|hollow': '가장 깊은 공동', 'mount-lanakila|mountainside': '바깥',
}
function areaLabel(slug, area) {
  if (area === slug) return ''
  const suf = area.startsWith(slug + '-') ? area.slice(slug.length + 1) : area
  if (`${slug}|${suf}` in AREA_KO) return AREA_KO[`${slug}|${suf}`]
  if (suf in AREA_KO) return AREA_KO[suf]
  let m
  if ((m = suf.match(/^(b?)(\d+)f(?:-([a-z]))?$/))) return `${m[1].toUpperCase()}${m[2]}F${m[3] ? '-' + m[3].toUpperCase() : ''}`
  if ((m = suf.match(/^(b?\d+f)-(left|right)$/))) return `${areaLabel(slug, `${slug}-${m[1]}`)} ${m[2] === 'left' ? '왼쪽' : '오른쪽'}`
  if ((m = suf.match(/^1f-route-(\d+)$/))) return `1F ${m[1]}번도로 쪽`
  if ((m = suf.match(/^(south|north|east|west)-towards-/))) return { south: '남쪽', north: '북쪽', east: '동쪽', west: '서쪽' }[m[1]]
  if ((m = suf.match(/^room-(\d+)$/))) return `${m[1]}번 방`
  if ((m = suf.match(/^area-(\d+)$/))) return `${m[1]}구역`
  if ((m = suf.match(/^pillar-(\d+)$/))) return `${m[1]}번 기둥`
  console.warn(`구역 표기 없음: ${area}`)
  return suf
}
// 앞부분이 같은 표기는 뒷부분만 이음 (안쪽 A·안쪽 B → 안쪽 A·B)
function joinLabels(labels) {
  const parts = labels.map((l) => l.match(/^(.*) (\S+)$/))
  if (labels.length > 1 && parts.every((m) => m && m[1] === parts[0][1])) return `${parts[0][1]} ${parts.map((m) => m[2]).join('·')}`
  return labels.join('·')
}
const isFloor = (l) => /^B?\d+F(-[A-Z])?$/.test(l)

const speciesOf = (set) => [...new Set([set.all, set.day, set.night].flatMap((t) => t ?? []).map((e) => e.p))].sort().join(',')

/**
 * 장소의 한 조우 방법 출현을 구역 × 버전으로 나눔 → [{ areas, versions, set }]
 * 구역: 모든 버전의 출현표가 같은 구역끼리 묶음. 버전: 그 구역 묶음 안에서 출현표가 같은 버전끼리 묶음
 */
function variantsOf(group, rows, make) {
  const areas = [...new Set(rows.map((r) => r.area))]
  const areaGroups = []
  for (const area of areas) {
    const byVer = group.versions.map((v) => {
      const set = make(rows.filter((r) => r.area === area && r.version === v), [v])
      return set && JSON.stringify({ ...set, vg: undefined, versions: undefined })
    })
    if (byVer.every((x) => !x)) continue
    const sig = JSON.stringify(byVer)
    const hit = areaGroups.find((g) => g.sig === sig)
    if (hit) hit.areas.push(area)
    else areaGroups.push({ areas: [area], sig, byVer })
  }
  const out = []
  for (const g of areaGroups) {
    const vers = []
    g.byVer.forEach((sig, i) => {
      if (!sig) return
      const v = group.versions[i]
      // 버전 그룹(기술 배치)이 다르면 출현표가 같아도 나눔
      const hit = vers.find((x) => x.sig === sig && VERSION_VG[x.versions[0]] === VERSION_VG[v])
      if (hit) hit.versions.push(v)
      else vers.push({ sig, versions: [v] })
    })
    for (const v of vers) {
      // 묶인 구역·버전 전체로 다시 만듦 (vg·versions 반영)
      const set = make(rows.filter((r) => g.areas.includes(r.area) && v.versions.includes(r.version)), v.versions)
      out.push({ areas: g.areas, versions: v.versions, set })
    }
  }
  return out
}

/**
 * 레벨이 맞지 않는 육지 스테이지를 뒤로 옮김 (group.byLevel): 짙은 풀숲, 다음 장소보다 레벨이 5 넘게 높은 구역(엔딩 후에 가는 층).
 * 옮기는 곳 = 최고·평균 레벨이 비슷한 첫 육지 스테이지의 장소가 끝난 뒤, 없으면 맨 뒤 (레벨 순). 챔피언로드는 그대로 둠 (리그 직전)
 */
function orderByLevel(order, stages, road = '챔피언로드') {
  const level = (name) => {
    const s = stages[name]
    const list = [s.all, s.day, s.night].flatMap((t) => t ?? []).filter((e) => !e.special)
    const sum = list.reduce((a, e) => a + e.rate, 0) || 1
    return { max: Math.max(...list.map((e) => e.max)), avg: list.reduce((a, e) => a + e.rate * e.max, 0) / sum }
  }
  const items = order.map((name) => ({ name, place: stages[name].place, land: stages[name].kind === 'land', ...level(name) }))
  const late = new Set()
  items.forEach((x, i) => {
    if (!x.land || x.place === road) return
    const next = items.find((y, k) => k > i && y.land && y.place !== x.place)
    if (/짙은 풀숲|강한 포켓몬|[(,] ?꽃밭/.test(x.name) || (next && x.max > next.max + 5)) late.add(x)
  })
  const after = new Map()
  for (const x of late) {
    const i = items.indexOf(x)
    let at = items.findIndex((y, k) => k > i && y.land && !late.has(y) && y.max >= x.max && y.avg >= x.avg - 1)
    if (at >= 0) at = items.findLastIndex((y, k) => k >= at && y.place === items[at].place && items.slice(at, k).every((z) => z.place === y.place))
    if (late.has(items[at])) at = items.findLastIndex((y, k) => k < at && !late.has(y))
    after.set(items[at] ?? null, [...(after.get(items[at] ?? null) ?? []), x])
  }
  const byLv = (list) => (list ?? []).sort((a, b) => a.max - b.max)
  return [...items.filter((x) => !late.has(x)).flatMap((x) => [x, ...byLv(after.get(x))]), ...byLv(after.get(null))].map((x) => x.name)
}

const outDir = path.join(ROOT, '..', 'src', 'data', 'encounters')
await mkdir(outDir, { recursive: true })
for (const group of GROUPS) {
  const stages = {}
  const order = []
  const usedSpecies = new Set()
  for (const [place, slugs] of group.stages) {
    const slugList = [slugs].flat()
    const allRows = slugList.flatMap((slug) => raw.locations[slug] ?? [])
    // 풀숲보다 레벨이 훨씬 높은 꽃밭(22번도로: 나중에 가는 안쪽)은 별도 스테이지
    const grassMax = Math.max(0, ...allRows.filter((r) => r.method === 'walk').map((r) => r.max))
    const farFlowers = grassMax > 0 && allRows.some((r) => FLOWERS.has(r.method) && r.min > grassMax + 5)
    const rows = allRows
      .filter((r) => group.versions.includes(r.version) && !EXCLUDED_METHODS.has(r.method))
      // 하나지방의 고정 심볼은 모두 콘텐츠 목록에 있음 (구역을 나누는 기준으로도 쓰지 않음)
      .filter((r) => !(group.byLevel && r.method === 'static'))
      .map((r) => (SPECIES_ALIAS[r.pokemon] ? { ...r, pokemon: SPECIES_ALIAS[r.pokemon] } : r))
      .map((r) => (FLOWERS.has(r.method) && farFlowers ? { ...r, method: 'flower-field' } : r))
      .map((r) => (METHOD_ALIAS[r.method] ? { ...r, method: METHOD_ALIAS[r.method] } : SPOT_METHODS[r.method] ? { ...r, method: SPOT_METHODS[r.method], spot: r.method.startsWith('rare-') ? RARE_RATE : SPOT_RATE, conditionalLand: r.method === 'berry-tree-ambush' || r.method === 'chase-ambush' } : r))
      .filter((r, _, all) => !(r.conditionalLand && !all.some((x) => x.method === 'walk' && !x.spot)))
    // 은혈은 그 장소의 첫 풀숲 구역에 넣음
    const mainArea = rows.find((r) => r.method === 'walk')?.area
    for (const r of rows) if (r.method === 'hidden-grotto' && mainArea) r.area = mainArea
    // 풀숲이 없는 구역(물가·바위뿐인 방)의 튀어나오는 것도 첫 풀숲 구역에 넣음
    const walkAreas = new Set(rows.filter((r) => r.method === 'walk' && !r.spot).map((r) => r.area))
    for (const r of rows) if (r.spot && r.method === 'walk' && mainArea && walkAreas.size && !walkAreas.has(r.area)) r.area = [...walkAreas][0]
    const slugOf = (area) => slugList.find((s) => area === s || area.startsWith(s + '-')) ?? slugList[0]
    const legacyBase = (areas) => LEGACY_SPLITS[place]?.find((p) => areas.some((a) => p.areas.includes(a)))?.name ?? place
    const vgOf = (versions) => VERSION_VG[versions[0]] ?? group.vg

    const landVariants = Object.entries(LAND_METHODS).map(([m, label]) => [
      label,
      variantsOf(group, rows, (vr, versions) => {
        const t = buildStage(vr.filter((r) => r.method === m || SPECIAL_METHODS.has(r.method)), { [m]: 1 }, m === 'walk')
        return t && { place, kind: 'land', vg: vgOf(versions), versions, ...t }
      }),
    ])
    const hasLand = landVariants.some(([, v]) => v.length)
    const waterVariants = variantsOf(group, rows, (vr, versions) => {
      const water = buildStage(vr, WATER_WEIGHTS)
      if (!water) return null
      const methods = {}
      for (const m of Object.keys(WATER_WEIGHTS)) {
        const t = buildStage(vr, { [m]: 1 })
        if (t) methods[m] = t
      }
      return { place, kind: 'water', vg: vgOf(versions), versions, ...water, methods }
    })
    // 장소 전체에서 구역·버전이 여럿으로 나뉘었는지 (나뉘었으면 모든 스테이지 이름에 표기)
    const all = [...landVariants.flatMap(([, v]) => v), ...waterVariants]
    const multiArea = new Set(all.flatMap((v) => v.areas)).size > 1 && all.some((v) => v.areas.length < new Set(all.flatMap((x) => x.areas)).size)
    const multiVer = new Set(all.map((v) => v.versions.join())).size > 1

    // 이름 = 장소 [층] (구역, 방법, 수상, 버전)
    const emit = (variants, { kind, method, base }) => {
      const bySpecies = {}
      for (const v of variants) (bySpecies[speciesOf(v.set)] ??= []).push(v)
      for (const v of variants) {
        const labels = multiArea ? [...new Set(v.areas.map((a) => areaLabel(slugOf(a), a)))].filter(Boolean) : []
        const floor = labels.length && labels.every(isFloor) ? labels.join('·') : ''
        const tags = [
          ...(labels.length && !floor ? [joinLabels(labels)] : []),
          ...(method ? [method] : []),
          ...(kind === 'water' && hasLand ? ['수상'] : []),
          ...(multiVer ? [v.versions.map((x) => VERSION_KO[x]).join('·')] : []),
        ]
        // 장소 이름에 이미 괄호가 있으면 그 안에 이어 씀 (사파리존 (성도) → 사파리존 (성도, 정상))
        const own = place.match(/^(.*) \((.*)\)$/)
        const head = own ? own[1] : place
        const all = [...(own ? [own[2]] : []), ...tags]
        let name = `${head}${floor ? ' ' + floor : ''}${all.length ? ` (${all.join(', ')})` : ''}`
        while (stages[name]) name += '+'
        const b = typeof base === 'function' ? base(v.areas) : base
        const sp = speciesOf(v.set)
        const alt = bySpecies[sp].length > 1 ? `${place}|${kind}|${method ?? ''}#${Object.keys(bySpecies).indexOf(sp)}` : undefined
        const { statics: _, ...set } = v.set
        stages[name] = { ...set, ...(b !== name && { base: b }), ...(alt && { alt }) }
        order.push(name)
      }
    }

    const before = order.length
    for (const [label, variants] of landVariants) emit(variants, { kind: 'land', method: label, base: legacyBase })
    // 육지가 없는 장소(바닷길 등)는 장소 자리에, 있으면 육지 뒤에
    emit(waterVariants, { kind: 'water', method: null, base: `${place}${hasLand ? ' (수상)' : ''}` })
    if (order.length === before) console.warn(`${group.key}: 일반 출현 없음 → 제외: ${place}`)
  }
  if (group.byLevel) order.splice(0, order.length, ...orderByLevel(order, stages, group.road))
  for (const s of Object.values(stages))
    for (const t of [s.all, s.day, s.night]) t?.forEach((e) => usedSpecies.add(e.p))
  const species = {}
  for (const p of [...usedSpecies].sort((a, b) => raw.species[a].num - raw.species[b].num))
    species[p] = { num: raw.species[p].num, ko: raw.species[p].ko }
  await writeFile(path.join(outDir, `${group.key}.json`), JSON.stringify({ species, order, stages }))
  console.log(group.key.padEnd(12), 'stages', String(Object.keys(stages).length).padStart(3), 'species', Object.keys(species).length)
}
