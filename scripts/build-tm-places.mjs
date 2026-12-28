// 기술머신을 얻는 곳 (원작) → src/data/tmPlaces.json
// 사용: node scripts/build-tm-places.mjs   (serebii.net 의 작품별 TM/HM 페이지를 scripts/.cache/serebii 에 받아 씀)
//
// 지방 key → { 기술 id: [장소, ...] }. 장소 = 스테이지의 place 또는 마을 이름. 그중 한 곳에 갈 수 있게 되면 상점에서 그 기술머신을 팖 (fieldGates.ts)
// 넣지 않는 것 (리그를 제패하면 작품의 기술머신을 모두 팔므로 그때부터 살 수 있음)
// - 체육관 보상: 관장을 이기면 줌 (gymRewards.ts)
// - 배틀타워·배틀서브웨이·PWT 등의 BP 상품, 줍기로만 얻는 것, 전국도감·엔딩 뒤에 받는 것
// - 소드·실드의 기술레코드는 와일드에리어의 맥스 레이드배틀 보상·와트 상점의 상품 → 북쪽 와일드에리어(다리아래 벌판)에 가면 팖
// - 에메랄드는 자료가 없어 루비·사파이어와 같은 것으로 봄
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const CACHE = path.join(ROOT, '.cache', 'serebii')
const OUT = path.join(ROOT, '..', 'src', 'data', 'tmPlaces.json')

// ---------- 장소: [영문 표기, 우리 장소 이름 (null = 넣지 않음)]. 앞에서부터 처음 맞는 것 ----------
const SKIP = [
  [/gym\b/i, null],
  [/battle (tower|frontier|subway|maison)|world tournament|battle points|pokewalker|pickup|traded/i, null],
]
const KANTO = [
  [/mt\.? moon/i, '달맞이산'],
  [/celadon|^game corner|TR hideout|rocket hideout/i, '무지개시티'],
  [/pewter/i, '회색시티'],
  [/pokemon tower/i, '포켓몬타워'],
  [/silph|saffron/i, '8번도로'], // 노랑시티 (콘텐츠 목록과 같은 도착 조건)
  [/fus?chs?ia/i, '연분홍시티'],
  [/s\.?s\.? anne|vermil/i, '갈색시티'],
  [/cerulean cave/i, '블루시티동굴'],
  [/cerulean/i, '블루시티'],
  [/pokemon mansion/i, '포켓몬저택'],
  [/cinnabar/i, '홍련마을'],
  [/viridian forest/i, '상록숲'],
  [/viridian/i, '상록시티'],
  [/power plant/i, '무인발전소'],
  [/seafoam/i, '쌍둥이섬'],
  [/rock tunnel/i, '돌산터널'],
  [/safari zone/i, '사파리존'],
  [/island 5/i, '5섬'],
  [/island 6/i, '6섬'],
]
const JOHTO = [
  [/clair gives/i, null],
  [/miltank/i, '39번도로'],
  [/power plant/i, '10번도로'],
  [/sudowoodo/i, '36번도로'],
  [/spearow/i, '31번도로'],
  [/tohjo/i, '27번도로'],
  [/underground passage/i, '5번도로'],
  [/route 28/i, null], // 엔딩 후
  [/ilex/i, '너도밤나무숲'],
  [/goldenrod/i, '금빛시티'],
  [/lake of rage/i, '분노의 호수'],
  [/national park/i, '자연공원'],
  [/slowpoke/i, '야돈우물'],
  [/burn(ed|t) tower/i, '불탄탑'],
  [/lighthouse|olivine/i, '담청시티'],
  [/union cave/i, '연결동굴'],
  [/mt\. mortar/i, '절구산'],
  [/ice (cave|path)/i, '얼음샛길'],
  [/mahog/i, '황토마을'],
  [/dark cave/i, '어둠의 동굴'],
  [/sprout/i, '모다피의 탑'],
  [/mt\. silver/i, '은빛산'],
  [/safari zone/i, null],
  ...KANTO,
]
const HOENN = [
  [/pacifidlog/i, '황금마을'],
  [/slateport/i, '잿빛도시'],
  [/fortree/i, '검방울시티'],
  [/abandoned ship/i, '버려진배'],
  [/mauville/i, '보라시티'],
  [/lil?y?cove/i, '해안시티'],
  [/s\.s\. tidal/i, null], // 엔딩 후
  [/meteor falls/i, '유성의 폭포'],
  [/fiery path/i, '불꽃샛길'],
  [/shoal cave/i, '여울의 동굴'],
  [/scorched slab/i, '120번도로'],
  [/trick house/i, '110번도로'],
  [/safari zone/i, '사파리존'],
  [/seafloor/i, '해저 동굴'],
  [/fallarbor/i, '단풍마을'],
  [/ve[nr]d?anturf/i, '잔디마을'],
  [/granite cave/i, '바위 동굴'],
  [/mt\. pyre/i, '송화산'],
  [/rustboro/i, '금탄도시'],
  [/victory road/i, '챔피언로드'],
  [/sootopolis/i, '루네시티'],
  [/petalburg woods/i, '등화숲'],
  [/dewford/i, '무로마을'],
  [/aqua hideout|magma hideout/i, '해안시티'],
]
// 오메가루비·알파사파이어 (뉴보라의 부탁을 들어주고 받는 10만볼트는 이벤트 보상: contents.ts)
const HOENN_ORAS = [
  [/new mauville mission/i, null],
  [/sea mauville/i, '씨보라'],
  [/ss tidal/i, null], // 엔딩 후
  [/mirage island/i, '환상섬'],
  [/mirage forest/i, '환상숲'],
  [/mirage cave/i, '환상동굴'],
  [/mirage mountain/i, '환상산'],
  [/sky pillar/i, '하늘기둥'],
  [/battle resort/i, '배틀리조트'],
  [/scorched slab/i, '가뭄의 암굴'],
  [/jagged pass/i, '울퉁불퉁산길'],
  [/mt\. chimney/i, '112번도로'], // 굴뚝산 (로프웨이)
  [/lavaridge/i, '용암마을'],
  [/mossdeep/i, '이끼시티'],
  [/ever grande/i, '그랜드시티'],
  ...HOENN,
]
const SINNOH = [
  [/exchange at fight area|battle tower pri[cz]e/i, null],
  [/oreburgh gate/i, '무쇠게이트'],
  [/mt\. coronet/i, '천관산'],
  [/deserted escape path|ravaged path/i, '험한 샛길'],
  [/veilstone|game arcade|slot game|galactic warehouse/i, '장막시티'],
  [/jubilife/i, '축복시티'],
  [/iron (mountain|island)/i, '강철섬'],
  [/power plant/i, '골짜기 발전소'],
  [/fuego/i, '골풀무제철소'],
  [/wayward/i, '미혹의 동굴'],
  [/lost tower/i, '로스트타워'],
  [/lake verity/i, '진실호수'],
  [/lake acuity/i, '예지호수'],
  [/lake val[eo]?r side/i, '입지호수근처'],
  [/lake val/i, '입지호수'],
  [/contact square|amity square|hearthome/i, '연고시티'],
  [/solaceon/i, '신수마을'],
  [/eterna mansion|forest manor|old chateau/i, '숲의 양옥집'],
  [/eterna forest/i, '영원의숲'],
  [/eterna/i, '영원시티'],
  [/canalave/i, '운하시티'],
  [/pokemon mansion/i, '212번도로'],
  [/floaroma/i, '꽃향기마을'],
  [/stark/i, '하드마운틴'],
  [/sandgem/i, '잔모래마을'],
]
const UNOVA = [
  [/gift from sage/i, null], // 엔딩 후 칠현인 (contents.ts)
  [/defeat (?!rival)\w+$/i, null], // 체육관
  [/giant chasm/i, '자이언트홀'],
  [/juniper after seeing (60|100)/i, null],
  [/nuvema/i, '마름꽃마을'],
  [/runway|mistralton (city|pokemart)/i, '궐수시티'],
  [/mistralton cave/i, '궐수의 동굴'],
  [/icirrus/i, '설화시티'],
  [/moor/i, '설화의 습지초원'],
  [/nimbasa/i, '뇌문시티'],
  [/pinwheel/i, '바람개비숲'],
  [/p2 lab/i, 'P2래버러토리'],
  [/relic castle/i, '고대의 성'],
  [/abundant/i, '풍요의 사당'],
  [/desert resort/i, '리조트데저트'],
  [/tubeline/i, '빌리지브리지'],
  [/castelia sewers/i, '구름하수도'],
  [/castelia/i, '구름시티'],
  [/wellspring/i, '지하수맥굴'],
  [/freezer/i, '냉동컨테이너'],
  [/celestial/i, '타워오브해븐'],
  [/dragonspiral/i, '용나선탑'],
  [/challenger/i, '수행의 바위동굴'],
  [/dreamyard/i, '꿈터'],
  [/twist mountain/i, '태엽산'],
  [/striaton/i, '성신시티'],
  [/seaside/i, '해변동혈'],
  [/lacunosa/i, '보배마을'],
  [/floccesy ranch/i, '산가지목장'],
  [/aspertia/i, '부채시티'],
  [/reversal/i, '리버스마운틴'],
  [/marine tube/i, '기하시티'],
  [/virbank complex/i, '모란만콤비나트'],
  [/n's castle/i, null],
  [/lentimas/i, '산로마을'],
  [/driftveil/i, '물풍경시티'],
  [/plasma frigate/i, '해변동혈'],
  [/lostlorn/i, '미혹의 숲'],
]
const KALOS = [
  [/kiloude/i, '기남시티'],
  [/shalour|tower of mastery/i, '사라시티'],
  [/snowbelle/i, '이설시티'],
  [/anistar/i, '향전시티'],
  [/lysandre/i, null], // 이벤트 보상 (contents.ts)
  [/lumiose/i, '미르시티'],
  [/parfum/i, '6번도로'],
  [/connecting/i, '땅이음의 동굴'],
  [/pokemon village/i, '포켓몬마을'],
  [/terminus/i, '끝의 동굴'],
  [/cyllage/i, '삼채시티'],
  [/laverre/i, '후늬시티'],
  [/dend[ei]m/i, '버들비마을'],
  [/power plant/i, '13번도로'],
  [/camphr?ier/i, '고목내마을'],
  [/couriway/i, '배롱마을'],
  [/lost hotel/i, '황폐해진 호텔'],
  [/coumarine/i, '비익시티'],
  [/glittering/i, '반짝임의 동굴'],
  [/geosenge/i, '옥유마을'],
  [/reflection/i, '비춤의 동굴'],
  [/frost cavern/i, '프로스트케이브'],
  [/azure/i, '아쥐르만'],
  [/random hotel/i, null],
  [/ambrette/i, '가라마을'],
]

// 썬·문
const ALOLA = [
  [/support us/i, null],
  [/lake of the (moone|sunne)|ula'ula meadow/i, '울라울라 화원'],
  [/hau'oli cemetery/i, '하우올리 묘원'],
  [/hau'oli/i, '하우올리시티'],
  [/iki town/i, '릴리마을'],
  [/verdant cavern/i, '우거진 동굴'],
  [/ten carat/i, '텐캐럿힐'],
  [/sandy cave/i, '해변 동굴'],
  [/seaward cave/i, '바다연결동굴'],
  [/kala'e/i, '칼라에만'],
  [/melemele sea/i, '멜레멜레해'],
  [/heahea/i, '환대시티'],
  [/paniola ranch/i, '오하나목장'],
  [/paniola town/i, '오하나마을'],
  [/brooklet/i, '잔잔한물가언덕'],
  [/royal avenue/i, '로열 애버뉴'],
  [/wela volcano/i, '벨라화산공원'],
  [/lush jungle/i, '셰이드정글'],
  [/konikoni/i, '코니코니시티'],
  [/akala outskirts/i, '아칼라외곽'],
  [/hano (grand|beach)/i, '하노하노리조트'],
  [/aether paradise/i, '에테르파라다이스'],
  [/malie/i, '말리에시티'],
  [/hokulani/i, '호쿠라니큰산'],
  [/blush mountain/i, '화끈산'],
  [/haina/i, '하이나사막'],
  [/shady house|po town/i, '포마을'],
  [/seafolk/i, '바다민족의 마을'],
  [/poni plains/i, '포니들판'],
  [/ancient poni/i, '포니옛길'],
  [/poni breaker/i, '포니의 거친 해안'],
  [/poni coast/i, '포니해안'],
  [/poni meadow/i, '포니 화원'],
  [/vast poni/i, '포니대협곡'],
  [/resolution cave/i, '엔드케이브'],
  [/lanakila/i, '라나키라마운틴'],
]
const GALAR = [
  [/drop reward/i, null], // 뒤의 'Wild Area' 로 정함
  [/hammerlocke/i, '너클시티'],
  [/motostoke riverbank/i, '엔진 리버사이드'],
  [/motostoke/i, '엔진시티'],
  [/wyndon/i, '슛시티'],
  [/stow/i, '래터럴마을'],
  [/turffield/i, '터프마을'],
  [/circhester/i, '키르쿠스마을'],
  [/ballonlea/i, '아라베스크마을'],
  [/glimwood/i, '루미너스메이즈숲'],
  [/galar mine no/i, '제2광산'],
  [/galar mine/i, '가라르광산'],
  [/hulbury/i, '바우마을'],
  [/wedgehurst/i, '브래시마을'],
  [/lake of outrage/i, '역린호수'],
  [/dusty bowl/i, '모래먼지구덩이'],
  [/bridge field/i, '다리아래 벌판'],
  [/giant's seat/i, '거인의 의자'],
  [/rolling fields/i, '화창한 초원'],
  [/spikemuth/i, '스파이크마을'],
  [/slumbering weald/i, '꾸벅졸음숲 (깊은 곳)'],
  [/axew's eye/i, '터검니호의 눈동자'],
  [/wild area/i, '다리아래 벌판'], // 와트 상점·레이드배틀
]

// 지방 → [페이지, 버전 그룹(machines.json), 장소 표]
const REGIONS = {
  'kanto-rby': ['rb', 'red-blue', KANTO],
  'johto-gs': ['gs', 'gold-silver', JOHTO],
  'johto-c': ['crystal', 'crystal', JOHTO],
  'hoenn-rs': ['rubysapphire', 'ruby-sapphire', HOENN],
  'hoenn-e': ['rubysapphire', 'emerald', HOENN],
  'kanto-frlg': ['fireredleafgreen', 'firered-leafgreen', KANTO],
  'sinnoh-dp': ['diamondpearl', 'diamond-pearl', SINNOH],
  'sinnoh-pt': ['platinum', 'platinum', SINNOH],
  'johto-hgss': ['heartgoldsoulsilver', 'heartgold-soulsilver', JOHTO],
  'unova-bw': ['blackwhite', 'black-white', UNOVA],
  'unova-b2w2': ['black2white2', 'black-2-white-2', UNOVA],
  'kalos-xy': ['xy', 'x-y', KALOS],
  'hoenn-oras': ['omegarubyalphasapphire', 'omega-ruby-alpha-sapphire', HOENN_ORAS],
  'alola-sm': ['sunmoon', 'sun-moon', ALOLA],
  'alola-usum': ['ultrasunultramoon', 'ultra-sun-ultra-moon', ALOLA],
  'kanto-lgpe': ['letsgopikachueevee', 'lets-go-pikachu-lets-go-eevee', KANTO],
  'galar-swsh': ['swordshield', 'sword-shield', GALAR],
}

/** 페이지에 도시 이름만 있지만 관장(여덟 명)과 엔딩 후의 코치 트레이너(블루시티)에게서만 얻는 것 */
const GYM_ONLY = {
  'kanto-lgpe': ['headbutt', 'scald', 'thunderbolt', 'mega-drain', 'toxic', 'calm-mind', 'fire-blast', 'earthquake', 'megahorn'],
  'galar-swsh': ['magical-leaf', 'whirlpool', 'will-o-wisp', 'revenge', 'hex', 'draining-kiss', 'rock-tomb', 'icy-wind', 'snarl', 'breaking-swipe'],
}

const flat = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const moves = JSON.parse(await readFile(path.join(ROOT, '..', 'public', 'data', 'dex', 'moves.json'), 'utf8'))
const moveIds = new Map(Object.values(moves).map((m) => [flat(m.id), m.id]))
const machines = JSON.parse(await readFile(path.join(ROOT, '..', 'src', 'data', 'machines.json'), 'utf8'))
/** 페이지의 표기가 다른 기술 */
const ALIAS = { dragonsbreath: 'dragon-breath', softboiled: 'soft-boiled', selfdestruct: 'self-destruct' }
const moveOf = (name) => ALIAS[flat(name)] ?? moveIds.get(flat(name))

/** 비전머신이 없어진 7세대부터는 페이지 이름이 다름 (소드·실드는 기술머신과 기술레코드) */
const PAGES = { sunmoon: ['tm'], ultrasunultramoon: ['tm'], letsgopikachueevee: ['tms'], swordshield: ['tm', 'tr'] }
async function page(dir, name) {
  const file = path.join(CACHE, `${dir}_${name}.html`)
  if (existsSync(file)) return readFile(file, 'latin1')
  const res = await fetch(`https://www.serebii.net/${dir}/${name}.shtml`)
  if (!res.ok) throw new Error(`${res.status} ${dir}`)
  const html = Buffer.from(await res.arrayBuffer()).toString('latin1')
  await mkdir(CACHE, { recursive: true })
  await writeFile(file, html, 'latin1')
  await new Promise((r) => setTimeout(r, 700))
  return html
}

/** [기술 id, 얻는 곳(영문)] 목록 (비전머신 제외) */
function rows(html) {
  const cells = [...html.replace(/<script[\s\S]*?<\/script>/g, '').matchAll(/<td\b[^>]*>([\s\S]*?)(?=<td\b|<\/td>|<\/tr>)/gi)].map((m) =>
    m[1].replace(/<br\s*\/?>/gi, ' / ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&eacute;|\xe9/g, 'e').replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim(),
  )
  // 번호 칸("TM01", 루비·사파이어는 "01") 바로 뒤가 기술 이름인 곳
  const at = []
  cells.forEach((c, i) => {
    if (/^((TM|HM|TR) ?)?\d{2,3}$/i.test(c) && moveOf(cells[i + 1] ?? '')) at.push(i)
  })
  const list = at.map((i, k) => [cells[i], cells.slice(i + 1, at[k + 1] ?? i + 11).filter(Boolean)])
  // 장소 = 칸 수가 가장 흔한 줄의 마지막 칸 (표 뒤에 다른 글이 붙는 줄이 있음)
  const widths = {}
  for (const [, b] of list) widths[b.length] = (widths[b.length] ?? 0) + 1
  const width = +Object.entries(widths).sort((a, b) => b[1] - a[1])[0][0]
  return list.map(([, b]) => [moveOf(b[0]), b[Math.min(width, b.length) - 1]])
}

/** towns.ts 의 마을 이름 (지방 구분 없이. 지방별 확인은 tests/data.test.ts) */
const towns = new Set([...(await readFile(path.join(ROOT, '..', 'src', 'data', 'towns.ts'), 'utf8')).matchAll(/^ +\['([^']+)'/gm)].map((m) => m[1]))

const out = {}
for (const [key, [dir, vg, table]] of Object.entries(REGIONS)) {
  const enc = JSON.parse(await readFile(path.join(ROOT, '..', 'src', 'data', 'encounters', `${key}.json`), 'utf8'))
  const stages = new Set(enc.order.map((o) => enc.stages[o].place))
  const known = new Set(machines[vg])
  const places = {}
  const list = []
  for (const name of PAGES[dir] ?? ['tmhm']) list.push(...rows(await page(dir, name)))
  for (const [move, text] of list) {
    if (!known.has(move) || GYM_ONLY[key]?.includes(move)) continue
    const found = []
    for (const part of text.split(' / ')) {
      const hit = [...SKIP, ...table].find(([re]) => re.test(part))
      const route = part.match(/route (\d+)/i)
      let place = hit ? hit[1] : route ? `${route[1]}번도로` : /victory road/i.test(part) ? '챔피언로드' : undefined
      const sea = place?.replace(/번도로$/, '번수로')
      if (place && !stages.has(place) && stages.has(sea)) place = sea
      if (place === undefined || (place && !stages.has(place) && !towns.has(place))) console.warn(`${key} ${move}: "${part}" → ${place} 없는 장소`)
      else if (place && !found.includes(place)) found.push(place)
    }
    if (found.length) places[move] = found
  }
  out[key] = places
  console.log(`${key}: 기술머신 ${known.size}개 중 ${Object.keys(places).length}개`)
}
const lines = Object.entries(out).map(([key, p]) => ` ${JSON.stringify(key)}: ${JSON.stringify(p)}`)
await writeFile(OUT, `{\n${lines.join(',\n')}\n}\n`)
