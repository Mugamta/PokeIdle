// 체육관 관장 데이터 → src/data/gyms.json
// 사용: node scripts/build-gyms.mjs (public/data/trainers/*.json 을 먼저 만들어 둘 것: build-trainers.mjs)
//
// 지방(작품) key → 배지 순서대로 관장. 첫 대전 엔트리만 씀 (재대결 엔트리 제외)
// 한 지방에 묶인 버전의 관장 엔트리가 다르면 "지방 key:버전" 으로 따로 (src/data/league.ts 의 LEAGUE_VERSIONS 와 같은 id)
// - town: 체육관 건물이 있는 마을 (src/data/towns.ts 의 이름)
// - alias: 콘텐츠 목록(src/data/contents.ts)의 장소 이름이 town 과 다를 때
// - badge: 배지 이름 (포켓몬 위키(ko.fandom.com)의 표기)
// - names: 플레이어의 스타팅에 따라 관장이 바뀌는 체육관(성신)의 관장 이름. 엔트리(variants)와 같은 [물, 풀, 불꽃] 순서
// - 5세대부터는 원작 데이터에 한국어 이름·개체값이 없어 직접 적음 (개체값 30은 정한 값)
// - 6세대 자료는 에이스가 가운데에 적혀 있어 레벨이 가장 높은 포켓몬을 맨 뒤로 옮김
// - others: 다른 관장의 배지를 모두 모아야 도전 가능 (상록 체육관)
// - postgame: 엔딩 후 체육관 (성도 작품의 관동 체육관). 리그 도전 조건에 들어가지 않음
// - 알로라지방은 체육관 대신 섬 순례의 시련(trial: 'trial', 주인 포켓몬과 승부)과 큰 시련(trial: 'grand', 섬의 왕·여왕과 승부)
//   town = 시련이 있는 스테이지의 장소 또는 마을, badge = 받는 Z크리스탈, captain = 시련의 캡틴, after = 먼저 끝내야 하는 시련
//   boost = 주인 포켓몬의 오라 (승부를 시작할 때 오르는 능력). 원작은 주인 포켓몬이 싸우는 중에 동료를 부르지만 여기서는 동료 → 주인 포켓몬 차례로 나옴
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const SRC = path.join(ROOT, '..', 'public', 'data', 'trainers')
const OUT = path.join(ROOT, '..', 'src', 'data', 'gyms.json')

/** 원작 데이터에 한국어 이름이 없는 관장 */
const NAME_KO = { Wake: '맥시' }

// [관장 key, 트레이너 id, 마을, 배지, 추가 정보]
const kanto = (ids) => [
  ['brock', ids[0], '회색시티', '회색배지'],
  ['misty', ids[1], '블루시티', '블루배지'],
  ['lt-surge', ids[2], '갈색시티', '오렌지배지'],
  ['erika', ids[3], '무지개시티', '무지개배지'],
  ['koga', ids[4], '연분홍시티', '핑크배지'],
  ['sabrina', ids[5], '노랑시티', '골드배지'],
  ['blaine', ids[6], '홍련마을', '진홍색배지', { alias: '홍련섬' }],
  ['giovanni', ids[7], '상록시티', '그린배지', { others: true }],
]
const RBY = ['BROCK_1', 'MISTY_1', 'LT_SURGE_1', 'ERIKA_1', 'KOGA_1', 'SABRINA_1', 'BLAINE_1', 'GIOVANNI_3']
const FRLG = ['LEADER_BROCK', 'LEADER_MISTY', 'LEADER_LT_SURGE', 'LEADER_ERIKA', 'LEADER_KOGA', 'LEADER_SABRINA', 'LEADER_BLAINE', 'LEADER_GIOVANNI']

// 레츠고 (7세대). 첫 대전 엔트리 (재대결은 스토리: build-story.mjs)
const LGPE_NAMES = ['웅', '이슬', '마티스', '민화', '독수', '초련', '강연', '비주기']
const LGPE = kanto(LGPE_NAMES.map((_, i) => `GYMS_${i + 1}`)).map(([key, id, town, badge, extra], i) => [key, id, town, badge, { ...extra, name: LGPE_NAMES[i], alias: undefined }])

const johto = (ids) => [
  ['falkner', ids[0], '도라지시티', '윙배지'],
  ['bugsy', ids[1], '고동마을', '인섹트배지'],
  ['whitney', ids[2], '금빛시티', '레귤러배지'],
  ['morty', ids[3], '인주시티', '팬텀배지'],
  ['chuck', ids[4], '진청시티', '쇼크배지'],
  ['jasmine', ids[5], '담청시티', '스틸배지'],
  ['pryce', ids[6], '황토마을', '아이스배지'],
  ['clair', ids[7], '검은먹시티', '라이징배지'],
  // 엔딩 후 관동 (콘텐츠 목록 순서)
  ['lt-surge', ids[8], '갈색시티', '오렌지배지', { postgame: true }],
  ['sabrina', ids[9], '노랑시티', '골드배지', { postgame: true }],
  ['erika', ids[10], '무지개시티', '무지개배지', { postgame: true }],
  ['misty', ids[11], '블루시티', '블루배지', { postgame: true }],
  ['brock', ids[12], '회색시티', '회색배지', { postgame: true }],
  ['janine', ids[13], '연분홍시티', '핑크배지', { postgame: true }],
  // 원작: 쌍둥이섬 체육관 (화산 폭발 뒤 옮김). 마을 목록에 쌍둥이섬이 없어 홍련마을에 둠
  ['blaine', ids[14], '홍련마을', '진홍색배지', { postgame: true, alias: '쌍둥이섬' }],
  ['blue', ids[15], '상록시티', '그린배지', { postgame: true, others: true }],
]
const GSC = [
  'FALKNER_FALKNER1', 'BUGSY_BUGSY1', 'WHITNEY_WHITNEY1', 'MORTY_MORTY1', 'CHUCK_CHUCK1', 'JASMINE_JASMINE1', 'PRYCE_PRYCE1', 'CLAIR_CLAIR1',
  'LT_SURGE_LT_SURGE1', 'SABRINA_SABRINA1', 'ERIKA_ERIKA1', 'MISTY_MISTY1', 'BROCK_BROCK1', 'JANINE_JANINE1', 'BLAINE_BLAINE1', 'BLUE_BLUE1',
]
const HGSS = [
  'LEADER_FALKNER_FALKNER', 'LEADER_BUGSY_BUGSY', 'LEADER_WHITNEY', 'LEADER_MORTY_MORTY', 'LEADER_CHUCK_CHUCK', 'LEADER_JASMINE_JASMINE', 'LEADER_PRYCE_PRYCE', 'LEADER_CLAIR_CLAIR',
  'LEADER_LT_SURGE_LT__SURGE', 'LEADER_SABRINA_SABRINA', 'LEADER_ERIKA_ERIKA', 'LEADER_MISTY_MISTY', 'LEADER_BROCK_BROCK', 'LEADER_JANINE_JANINE', 'LEADER_BLAINE_BLAINE', 'LEADER_BLUE_BLUE',
]

const hoenn = (ids) => [
  ['roxanne', ids[0], '금탄도시', '스톤배지'],
  ['brawly', ids[1], '무로마을', '너클배지'],
  ['wattson', ids[2], '보라시티', '다이나모배지'],
  ['flannery', ids[3], '용암마을', '히트배지'],
  ['norman', ids[4], '등화도시', '밸런스배지'],
  ['winona', ids[5], '검방울시티', '페더배지'],
  ['tate-and-liza', ids[6], '이끼시티', '마인드배지'],
  [ids[7] === 'WALLACE' ? 'wallace' : 'juan', ids[7], '루네시티', '레인배지'],
]

// 오메가루비·알파사파이어 (6세대). 체육관 순서·배지는 루비·사파이어와 같음
const ORAS_NAMES = ['원규', '철구', '암페어', '민지', '종길', '은송', '풍&란', '윤진']
const ORAS_GYMS = hoenn([1, 2, 3, 4, 5, 6, 7, 8].map((n) => `GYMS_${n}`)).map(([key, ...rest], i) => [i === 7 ? 'wallace' : key, ...rest, { name: ORAS_NAMES[i] }])

const SINNOH_GYM = {
  roark: ['무쇠시티', '콜배지'],
  gardenia: ['영원시티', '포리스트배지'],
  maylene: ['장막시티', '코블배지'],
  wake: ['들판시티', '펜배지'],
  fantina: ['연고시티', '레릭배지'],
  byron: ['운하시티', '마인배지'],
  candice: ['선단시티', '글레이셔배지'],
  volkner: ['물가시티', '비컨배지'],
}
const sinnoh = (order, idOf) => order.map((k) => [k, idOf(k), ...SINNOH_GYM[k]])
const DP_ORDER = ['roark', 'gardenia', 'maylene', 'wake', 'fantina', 'byron', 'candice', 'volkner']
const PT_ORDER = ['roark', 'gardenia', 'fantina', 'maylene', 'wake', 'byron', 'candice', 'volkner']

// 하나 (5세대). 첫 체육관은 플레이어가 고른 스타팅에게 유리한 관장이 상대함. 여덟 번째는 버전에 따라 사간·아이리스
const BW_GYMS = (last, name) => [
  ['striaton', ['GYMS_3', 'GYMS_2', 'GYMS_1'], '성신시티', '트라이배지', { name: '덴트·팟·콘', names: ['콘', '덴트', '팟'] }],
  ['lenora', 'GYMS_4', '칠보시티', '베이직배지', { name: '알로에' }],
  ['burgh', 'GYMS_5', '구름시티', '비틀배지', { name: '아티' }],
  ['elesa', 'GYMS_6', '뇌문시티', '볼트배지', { name: '카밀레' }],
  ['clay', 'GYMS_7', '물풍경시티', '퀘이크배지', { name: '야콘' }],
  ['skyla', 'GYMS_8', '궐수시티', '제트배지', { name: '풍란' }],
  ['brycen', 'GYMS_9', '설화시티', '아이시클배지', { name: '담죽' }],
  ['opelucid', last, '쌍용시티', '레전드배지', { name }],
]
const B2W2_GYMS = [
  ['cheren', 'GYMS_1', '부채시티', '베이직배지', { name: '체렌' }],
  ['roxie', 'GYMS_3', '모란만시티', '톡식배지', { name: '보미카' }],
  ['burgh', 'GYMS_5', '구름시티', '비틀배지', { name: '아티' }],
  ['elesa', 'GYMS_7', '뇌문시티', '볼트배지', { name: '카밀레' }],
  ['clay', 'GYMS_9', '물풍경시티', '퀘이크배지', { name: '야콘' }],
  ['skyla', 'GYMS_11', '궐수시티', '제트배지', { name: '풍란' }],
  ['opelucid', 'GYMS_13', '쌍용시티', '레전드배지', { name: '사간' }],
  ['marlon', 'GYMS_15', '기하시티', '웨이브배지', { name: '시즈' }],
]

// 칼로스 (6세대). 미르 체육관은 사라·비익을 지나 발전소를 되찾은 뒤에 열림
const XY_GYMS = [
  ['viola', 'GYMS_1', '백단시티', '버그배지', { name: '비올라' }],
  ['grant', 'GYMS_2', '삼채시티', '월배지', { name: '자크로' }],
  ['korrina', 'GYMS_3', '사라시티', '파이트배지', { name: '코르니' }],
  ['ramos', 'GYMS_4', '비익시티', '플랜트배지', { name: '후쿠지' }],
  ['clemont', 'GYMS_5', '미르시티', '볼티지배지', { name: '시트론' }],
  ['valerie', 'GYMS_6', '후늬시티', '페어리배지', { name: '마슈' }],
  ['olympia', 'GYMS_7', '향전시티', '사이킥배지', { name: '고지카' }],
  ['wulfric', 'GYMS_8', '이설시티', '아이스버그배지', { name: '우르프' }],
]

// 알로라 (썬·문). 시련의 자료에는 동료 포켓몬이 뒤에 적혀 있음. 첫 시련은 썬(형사구스)과 문(알로라 레트라)의 주인 포켓몬이 다름
const ALL_STATS = { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 }
const trial = (key, n, town, badge, totem, boost, extra = {}) => [key, `ISLANDTRIALS_${n}`, town, badge, { name: totem, title: '주인 포켓몬', trial: 'trial', boost, ...extra }]
const kahuna = (key, n, town, badge, name, title, after, extra = {}) => [key, `GRANDTRIALS_${n}`, town, badge, { name, title, trial: 'grand', after, ...extra }]
const SM_TRIALS = (moon) => [
  trial('ilima', 1, '우거진 동굴', '노말Z', moon ? '알로라 레트라' : '형사구스', { def: 1 }, { captain: '일리마', pick: moon ? [2, 3] : [0, 1] }),
  kahuna('hala', 1, '릴리마을', '격투Z', '할라', '섬의 왕', ['ilima']),
  trial('lana', 2, '잔잔한물가언덕', '물Z', '약어리', { def: 1 }, { captain: '수련' }),
  trial('kiawe', 3, '벨라화산공원', '불꽃Z', '염뉴트', { spd: 1 }, { captain: '키아웨' }),
  trial('mallow', 4, '셰이드정글', '풀Z', '라란티스', { spe: 1 }, { captain: '마오' }),
  kahuna('olivia', 2, '아칼라외곽', '바위Z', '라이치', '섬의 여왕', ['lana', 'kiawe', 'mallow'], { alias: '생명의 유적' }),
  trial('sophocles', 5, '호쿠라니큰산', '전기Z', '투구뿌논', ALL_STATS, { captain: '마마네', alias: '호쿠라니천문대' }),
  trial('acerola', 6, '슈퍼·메가싸네 철거지', '고스트Z', '따라큐', ALL_STATS, { captain: '아세로라' }),
  kahuna('nanu', 3, '말리에시티', '악Z', '나누', '섬의 왕', ['sophocles', 'acerola']),
  kahuna('hapu', 4, '포니대협곡', '땅Z', '하푸우', '섬의 여왕', ['nanu'], { alias: '포니대협곡 입구' }),
  trial('vast-poni', 7, '포니대협곡', '드래곤Z', '짜랑고우거', ALL_STATS, { after: ['hapu'] }),
]

// 울트라썬·울트라문: 말리화의 시련이 생기고, 하푸우의 큰 시련은 포니대협곡의 시련과 네크로즈마 사건 뒤 나시·아일랜드에서. 첫 시련의 주인 포켓몬만 버전마다 다름
const USUM_TRIALS = (moon) => [
  trial('ilima', 1, '우거진 동굴', '노말Z', moon ? '알로라 레트라' : '형사구스', { def: 1 }, { captain: '일리마', pick: moon ? [2, 3] : [0, 1] }),
  kahuna('hala', 1, '릴리마을', '격투Z', '할라', '섬의 왕', ['ilima']),
  trial('lana', 2, '잔잔한물가언덕', '물Z', '깨비물거미', { spe: 1 }, { captain: '수련' }),
  trial('kiawe', 3, '벨라화산공원', '불꽃Z', '알로라 텅구리', { spe: 1 }, { captain: '키아웨' }),
  trial('mallow', 4, '셰이드정글', '풀Z', '라란티스', { spe: 1 }, { captain: '마오' }),
  kahuna('olivia', 2, '아칼라외곽', '바위Z', '라이치', '섬의 여왕', ['lana', 'kiawe', 'mallow'], { alias: '생명의 유적' }),
  trial('sophocles', 5, '호쿠라니큰산', '전기Z', '토게데마루', { def: 1 }, { captain: '마마네', alias: '호쿠라니천문대' }),
  trial('acerola', 6, '슈퍼·메가싸네 철거지', '고스트Z', '따라큐', ALL_STATS, { captain: '아세로라' }),
  kahuna('nanu', 3, '말리에시티', '악Z', '나누', '섬의 왕', ['sophocles', 'acerola']),
  trial('vast-poni', 7, '포니대협곡', '드래곤Z', '짜랑고우거', ALL_STATS, { after: ['nanu'] }),
  trial('mina', 8, '바다민족의 마을', '페어리Z', '에리본', ALL_STATS, { captain: '말리화', after: ['vast-poni'] }),
  kahuna('hapu', 4, '나시·아일랜드', '땅Z', '하푸우', '섬의 여왕', ['mina']),
]

// 가라르 (소드·실드). 관장은 마지막 포켓몬을 다이맥스·거다이맥스함 (두송 제외).
// 래터럴마을·키르쿠스마을은 버전마다 관장·배지가 다름 (배지 기록은 같이 씀)
const SWSH_GYMS = (shield) => [
  ['milo', 'GYMS_1', '터프마을', '풀배지', { name: '아킬' }],
  ['nessa', 'GYMS_2', '바우마을', '물배지', { name: '야청' }],
  ['kabu', 'GYMS_3', '엔진시티', '불꽃배지', { name: '순무' }],
  shield ? ['stow-on-side', 'GYMS_5', '래터럴마을', '고스트배지', { name: '어니언' }] : ['stow-on-side', 'GYMS_4', '래터럴마을', '격투배지', { name: '채두' }],
  ['opal', 'GYMS_6', '아라베스크마을', '페어리배지', { name: '포플러' }],
  shield ? ['circhester', 'GYMS_8', '키르쿠스마을', '얼음배지', { name: '멜론' }] : ['circhester', 'GYMS_7', '키르쿠스마을', '바위배지', { name: '마쿠와' }],
  ['piers', 'GYMS_9', '스파이크마을', '악배지', { name: '두송' }],
  ['raihan', 'GYMS_10', '너클시티', '드래곤배지', { name: '금랑', others: true }],
]

const GYMS = {
  'kanto-rby': ['red-blue', kanto(RBY)],
  'kanto-rby:yellow': ['yellow', kanto(RBY)],
  'johto-gs': ['gold-silver', johto(GSC)],
  'johto-c': ['crystal', johto(GSC)],
  'hoenn-rs': ['ruby-sapphire', hoenn(['ROXANNE', 'BRAWLY', 'WATTSON', 'FLANNERY', 'NORMAN', 'WINONA', 'TATE_AND_LIZA', 'WALLACE'])],
  'hoenn-e': ['emerald', hoenn(['ROXANNE_1', 'BRAWLY_1', 'WATTSON_1', 'FLANNERY_1', 'NORMAN_1', 'WINONA_1', 'TATE_AND_LIZA_1', 'JUAN_1'])],
  'kanto-frlg': ['firered-leafgreen', kanto(FRLG)],
  'sinnoh-dp': ['diamond-pearl', sinnoh(DP_ORDER, (k) => `LEADER_${k.toUpperCase()}_${k.toUpperCase()}`)],
  'sinnoh-pt': ['platinum', sinnoh(PT_ORDER, (k) => `LEADER_${k.toUpperCase()}`)],
  'johto-hgss': ['heartgold-soulsilver', johto(HGSS)],
  'unova-bw': ['black-white', BW_GYMS('GYMS_10', '사간')],
  'unova-bw:white': ['black-white', BW_GYMS('GYMS_11', '아이리스')],
  'unova-b2w2': ['black-2-white-2', B2W2_GYMS],
  'kalos-xy': ['x-y', XY_GYMS],
  'hoenn-oras': ['omega-ruby-alpha-sapphire', ORAS_GYMS],
  'alola-sm': ['sun-moon', SM_TRIALS(false)],
  'alola-sm:moon': ['sun-moon', SM_TRIALS(true)],
  'alola-usum': ['ultra-sun-ultra-moon', USUM_TRIALS(false)],
  'alola-usum:moon': ['ultra-sun-ultra-moon', USUM_TRIALS(true)],
  'kanto-lgpe': ['lets-go-pikachu-lets-go-eevee', LGPE],
  'galar-swsh': ['sword-shield', SWSH_GYMS(false)],
  'galar-swsh:shield': ['sword-shield', SWSH_GYMS(true)],
}

/** 1·2세대 DV(0~15) → 개체값, 3·4세대는 이미 0~31 (build-league.mjs 와 같음) */
const ivOf = (t, m) => (m.iv != null ? m.iv : t.noIv ? 30 : t.dv ? Math.min(31, Math.round((t.dv.reduce((a, b) => a + b, 0) / t.dv.length) * 2)) : 0)

function mon(t, m) {
  const out = { species: m.species, level: m.level, iv: ivOf(t, m) }
  if (m.moves?.length) out.moves = m.moves
  if (m.item) out.item = m.item
  if (typeof m.abilitySlot === 'number') out.abilitySlot = m.abilitySlot
  if (m.form) out.form = m.form
  if (m.dynamax) out.dynamax = m.dynamax
  return out
}

/** 레벨이 가장 높은 포켓몬(여럿이면 뒤쪽)을 맨 뒤로 */
function aceLast(team) {
  const top = Math.max(...team.map((m) => m.level))
  const at = team.findLastIndex((m) => m.level === top)
  return [...team.slice(0, at), ...team.slice(at + 1), team[at]]
}

const files = {}
const out = {}
for (const [key, [file, list]] of Object.entries(GYMS)) {
  files[file] ??= JSON.parse(await readFile(path.join(SRC, `${file}.json`), 'utf8'))
  const byId = new Map(files[file].trainers.map((t) => [t.id, files[file].gen >= 5 ? { ...t, noIv: true } : t]))
  out[key] = list.map(([id, tid, town, badge, { boost, pick, ...extra } = {}]) => {
    const ts = [tid].flat().map((i) => {
      const t = byId.get(i)
      if (!t) throw new Error(`${file}: ${i} 없음`)
      return t
    })
    const t = ts[0]
    return {
      id,
      name: t.nameKo ?? NAME_KO[t.name] ?? t.name,
      title: t.classKo ?? '체육관 관장',
      champion: false,
      town,
      badge,
      ...extra,
      variants: ts.map((x) => {
        const mons = pick ? x.team.filter((_, i) => pick.includes(i)) : x.team
        const team = (files[file].gen >= 6 ? aceLast(mons) : mons).map((m) => mon(x, m))
        if (boost) team.at(-1).boost = boost
        return team
      }),
    }
  })
}
await writeFile(OUT, JSON.stringify(out, null, 1) + '\n')
console.log(`gyms.json: ${Object.keys(out).length}개 지방, 관장 ${Object.values(out).reduce((n, l) => n + l.length, 0)}명`)
