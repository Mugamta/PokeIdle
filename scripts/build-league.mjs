// 포켓몬 리그(사천왕 4명 + 챔피언) 데이터 → src/data/league.json
// 사용: node scripts/build-league.mjs (public/data/trainers/*.json 을 먼저 만들어 둘 것: build-trainers.mjs)
//
// 지방(작품) key → 도전 순서대로 5명. 첫 대전 엔트리만 씀 (재대결 엔트리 제외)
// 챔피언이 플레이어 스타팅에 따라 엔트리가 바뀌는 작품(라이벌 챔피언)은 variants 에 모두 넣음
// 5세대부터는 원작 데이터에 한국어 이름·개체값이 없어 { ids, name, title, iv } 로 직접 적음
// 한 지방에 묶인 버전의 리그가 다르면 "지방 key:버전" 으로 따로 (src/data/league.ts 의 LEAGUE_VERSIONS)
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const SRC = path.join(ROOT, '..', 'public', 'data', 'trainers')
const OUT = path.join(ROOT, '..', 'src', 'data', 'league.json')

// 5세대부터 (개체값은 자료가 없어 정한 값)
const elite = (id, name) => ({ ids: [id], name, title: '사천왕', iv: 30 })
// 블랙·화이트의 첫 리그: 사천왕을 이기면 N의 성이 나타나 챔피언이 된 N, 이어서 게치스와 싸움 (노간주는 엔딩 후: story)
// heal = 이 상대 앞에서 회복 (원작: N의 성에서 두 여신이 회복시켜 줌)
const BW = (n) => [
  elite('ELITEFOUR_1', '망초'),
  elite('ELITEFOUR_2', '블래리'),
  elite('ELITEFOUR_3', '카틀레야'),
  elite('ELITEFOUR_4', '연무'),
  { ids: [n], name: 'N', title: '플라스마단', iv: 30, champion: true, heal: true },
  { ids: ['PLASMA_7'], name: '게치스', title: '플라스마단', iv: 30 },
]

const SM = [
  elite('ELITEFOUR_1', '할라'),
  elite('ELITEFOUR_2', '라이치'),
  elite('ELITEFOUR_3', '아세로라'),
  elite('ELITEFOUR_4', '카일리'),
  { ids: ['ELITEFOUR_6', 'ELITEFOUR_7', 'ELITEFOUR_5'], name: '쿠쿠이박사', title: '포켓몬박사', iv: 30, champion: true },
]
// 울트라썬·울트라문: 멀레인이 사천왕이 되고, 챔피언 자리에서 하우와 첫 챔피언을 정하는 승부
const USUM = [
  elite('ELITEFOUR_1', '멀레인'),
  elite('ELITEFOUR_2', '라이치'),
  elite('ELITEFOUR_3', '아세로라'),
  elite('ELITEFOUR_4', '카일리'),
  // 하우는 플레이어에게 약한 스타팅을 가짐 → byStarter: 플레이어가 [불꽃, 물, 풀] 을 고름
  { ids: ['ELITEFOUR_6', 'ELITEFOUR_7', 'ELITEFOUR_5'], name: '하우', title: '포켓몬 트레이너', iv: 30, champion: true, byStarter: true },
]

// [작품 파일, [트레이너 id 또는 id 목록(스타팅별 변형)] ]
// 소드·실드: 사천왕 대신 관장들과 겨루는 파이널 토너먼트. 난입한 비트 → 1회전 → 2회전 → 결승 → (블랙나이트를 일으킨 로즈와 무한다이노) → 챔피언 단델.
// 원작처럼 시합마다 앞에서 회복함 (heal). 단델의 스타팅은 [내 스타팅이 물, 풀, 불꽃] 순서
const swsh = (shield) => {
  const match = (id, name) => ({ ids: [id], name, title: '체육관 관장', iv: 30, heal: true })
  return [
    { ...match('CHAMPIONCUP_5', '비트'), heal: undefined },
    match('CHAMPIONCUP_6', '야청'),
    shield ? match('CHAMPIONCUP_8', '어니언') : match('CHAMPIONCUP_7', '채두'),
    match('CHAMPIONCUP_9', '금랑'),
    { ids: ['MACROCOSMOS_2'], name: '로즈', title: '매크로코스모스', iv: 30, heal: true },
    {
      id: 'ETERNATUS', name: '무한다이노', title: '블랙나이트', heal: true,
      // 원작: Lv.60 무한다이노를 쓰러뜨리면 무한다이맥스해 자시안·자마젠타·호브와 넷이서 싸움 (여기서는 혼자)
      team: [
        { species: 'eternatus', level: 60, iv: 31, moves: ['cross-poison', 'dragon-pulse', 'flamethrower', 'dynamax-cannon'] },
        { species: 'eternatus', level: 60, iv: 31, moves: ['cross-poison', 'dragon-pulse', 'flamethrower', 'dynamax-cannon'], form: 'eternatus-eternamax' },
      ],
    },
    { ids: ['CHAMPIONCUP_11', 'CHAMPIONCUP_12', 'CHAMPIONCUP_10'], name: '단델', title: '챔피언', iv: 30, champion: true, byStarter: true, heal: true },
  ]
}

const LEAGUES = {
  'kanto-rby': ['red-blue', ['LORELEI_1', 'BRUNO_1', 'AGATHA_1', 'LANCE_1', ['RIVAL3_1', 'RIVAL3_2', 'RIVAL3_3']]],
  'kanto-rby:yellow': ['yellow', ['LORELEI_1', 'BRUNO_1', 'AGATHA_1', 'LANCE_1', ['RIVAL3_1', 'RIVAL3_2', 'RIVAL3_3']]],
  'johto-gs': ['gold-silver', ['WILL_WILL1', 'KOGA_KOGA1', 'BRUNO_BRUNO1', 'KAREN_KAREN1', 'CHAMPION_LANCE']],
  'johto-c': ['crystal', ['WILL_WILL1', 'KOGA_KOGA1', 'BRUNO_BRUNO1', 'KAREN_KAREN1', 'CHAMPION_LANCE']],
  'hoenn-rs': ['ruby-sapphire', ['SIDNEY', 'PHOEBE', 'GLACIA', 'DRAKE', 'STEVEN']],
  'hoenn-e': ['emerald', ['SIDNEY', 'PHOEBE', 'GLACIA', 'DRAKE', 'WALLACE']],
  'kanto-frlg': [
    'firered-leafgreen',
    [
      'ELITE_FOUR_LORELEI',
      'ELITE_FOUR_BRUNO',
      'ELITE_FOUR_AGATHA',
      'ELITE_FOUR_LANCE',
      ['CHAMPION_FIRST_SQUIRTLE', 'CHAMPION_FIRST_BULBASAUR', 'CHAMPION_FIRST_CHARMANDER'],
    ],
  ],
  'sinnoh-dp': [
    'diamond-pearl',
    ['ELITE_FOUR_AARON_AARON', 'ELITE_FOUR_BERTHA_BERTHA', 'ELITE_FOUR_FLINT_FLINT', 'ELITE_FOUR_LUCIEN_LUCIAN', 'CHAMPION_CYNTHIA'],
  ],
  'sinnoh-pt': ['platinum', ['ELITE_FOUR_AARON', 'ELITE_FOUR_BERTHA', 'ELITE_FOUR_FLINT', 'ELITE_FOUR_LUCIAN', 'CHAMPION_CYNTHIA']],
  'johto-hgss': [
    'heartgold-soulsilver',
    ['ELITE_FOUR_WILL_WILL', 'ELITE_FOUR_KOGA_KOGA', 'ELITE_FOUR_BRUNO_BRUNO', 'ELITE_FOUR_KAREN_KAREN', 'CHAMPION_LANCE'],
  ],
  'unova-bw': ['black-white', BW('PLASMA_5')],
  'unova-bw:white': ['black-white', BW('PLASMA_6')],
  'unova-b2w2': [
    'black-2-white-2',
    [
      elite('ELITEFOUR_1', '망초'),
      elite('ELITEFOUR_3', '블래리'),
      elite('ELITEFOUR_5', '카틀레야'),
      elite('ELITEFOUR_7', '연무'),
      { ids: ['ELITEFOUR_9'], name: '아이리스', title: '챔피언', iv: 30, champion: true },
    ],
  ],
  // 원작은 사천왕의 순서를 고를 수 있음. 카르네의 가디안은 메가진화함
  'kalos-xy': [
    'x-y',
    [
      elite('ELITEFOUR_1', '파키라'),
      elite('ELITEFOUR_4', '즈미'),
      elite('ELITEFOUR_2', '간피'),
      elite('ELITEFOUR_3', '드라세나'),
      { ids: ['ELITEFOUR_5'], name: '카르네', title: '챔피언', iv: 30, champion: true },
    ],
  ],
  // 첫 도전의 엔트리 (에피소드 델타 뒤에는 더 강한 엔트리로 바뀜). 성호의 메타그로스는 메가진화함
  'hoenn-oras': [
    'omega-ruby-alpha-sapphire',
    [
      elite('ELITEFOUR_1', '혁진'),
      elite('ELITEFOUR_2', '회연'),
      elite('ELITEFOUR_3', '미혜'),
      elite('ELITEFOUR_4', '권수'),
      { ids: ['ELITEFOUR_5'], name: '성호', title: '챔피언', iv: 30, champion: true },
    ],
  ],
  // 원작은 사천왕의 순서를 고를 수 있음. 아직 챔피언이 없는 리그라 챔피언 자리에서 쿠쿠이박사가 기다림 (첫 챔피언을 정하는 승부).
  // 쿠쿠이박사는 플레이어의 스타팅에 유리한 포켓몬을 가짐 → [물, 풀, 불꽃]
  'alola-sm': ['sun-moon', SM],
  'alola-sm:moon': ['sun-moon', SM],
  'alola-usum': ['ultra-sun-ultra-moon', USUM],
  'alola-usum:moon': ['ultra-sun-ultra-moon', USUM],
  // 챔피언은 먼저 사천왕을 이긴 라이벌 진우 (피죤투가 메가진화함). 엔트리는 [내 파트너가 피카츄, 이브이] 순서
  'kanto-lgpe': [
    'lets-go-pikachu-lets-go-eevee',
    [
      elite('ELITEFOUR_1', '칸나'),
      elite('ELITEFOUR_2', '시바'),
      elite('ELITEFOUR_3', '국화'),
      elite('ELITEFOUR_4', '목호'),
      { ids: ['ELITEFOUR_5', 'ELITEFOUR_6'], name: '진우', title: '챔피언', iv: 30, champion: true, byStarter: true },
    ],
  ],
  'galar-swsh': ['sword-shield', swsh(false)],
  'galar-swsh:shield': ['sword-shield', swsh(true)],
}

/** 1·2세대 DV(0~15) → 개체값, 3·4세대는 이미 0~31 */
const ivOf = (t, m) => (m.iv != null ? m.iv : t.dv ? Math.min(31, Math.round((t.dv.reduce((a, b) => a + b, 0) / t.dv.length) * 2)) : 0)

function mon(t, m, iv) {
  const out = { species: m.species, level: m.level, iv: iv ?? ivOf(t, m) }
  if (m.moves?.length) out.moves = m.moves
  if (m.item) out.item = m.item
  if (typeof m.abilitySlot === 'number') out.abilitySlot = m.abilitySlot
  if (m.form) out.form = m.form
  if (m.dynamax) out.dynamax = m.dynamax
  return out
}

const files = {}
const out = {}
for (const [key, [file, ids]] of Object.entries(LEAGUES)) {
  files[file] ??= JSON.parse(await readFile(path.join(SRC, `${file}.json`), 'utf8'))
  const byId = new Map(files[file].trainers.map((t) => [t.id, t]))
  out[key] = ids.map((entry) => {
    const x = typeof entry === 'string' || Array.isArray(entry) ? { ids: [entry].flat() } : entry
    // 자료에 없는 상대 (엔트리를 직접 적음)
    if (x.team) return { id: x.id, name: x.name, title: x.title, champion: false, ...(x.heal && { heal: true }), variants: [x.team] }
    const list = x.ids.map((i) => {
      const t = byId.get(i)
      if (!t) throw new Error(`${file}: ${i} 없음`)
      return t
    })
    const t = list[0]
    return {
      id: t.classId ?? t.id,
      name: x.name ?? t.nameKo ?? t.name,
      title: x.title ?? t.classKo ?? t.class,
      champion: x.champion ?? /champion/i.test(t.class),
      ...(x.heal && { heal: true }),
      ...(x.byStarter && { byStarter: true }),
      variants: list.map((v) => v.team.map((m) => mon(v, m, x.iv))),
    }
  })
}
await writeFile(OUT, JSON.stringify(out, null, 1) + '\n')
console.log(`league.json: ${Object.keys(out).length}개 지방`)
