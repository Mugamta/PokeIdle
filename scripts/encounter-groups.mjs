// 버전별 지방(스테이지 묶음) 정의 — fetch-encounters.mjs / build-encounters.mjs 공용
//
// - 스토리가 같은 버전 쌍(적·녹, 금·은 ...)과 피카츄판은 한 지방으로 묶음. 장소는 구역·조우 방법·버전별 스테이지로 나눔 (build-encounters.mjs)
// - 스토리가 달라진 마이너 버전(크리스탈·에메랄드·플라티나)과 리메이크는 별도 지방
// - stages: 스토리 진행 순서. [스테이지 이름, PokeAPI location slug(들)]
//   한국어 이름이 없는 장소(한국 미발매 작품 전용 장소)는 영문판 이름 그대로
//   `// 확인필요` = 공식 한국어 표기 확인 안 됨
//   'oras-…' 는 serebii 페이지에서 읽은 장소 (fetch-encounters-serebii.mjs), 알로라지방은 모두 fetch-encounters-alola.mjs, 'lgpe-…'(레츠고)는 fetch-encounters-lgpe.mjs, 'swsh-…'(소드·실드)는 fetch-encounters-galar.mjs 의 장소
// - 출현 데이터를 넣은 1~7세대와 소드·실드만 여기서 정의. 나머지 지방은 src/data/stages.ts 에서 이름만 나열
//   (PokeAPI에 있는 8세대 이후 데이터는 docs/TODO.md 참고)

const r = (n) => [`${n}번도로`, n >= 19 && n <= 21 ? `kanto-sea-route-${n}` : `kanto-route-${n}`]
const kr = (...ns) => ns.map(r)
const jr = (...ns) => ns.map((n) => [`${n}번도로`, n === 40 || n === 41 ? `johto-sea-route-${n}` : `johto-route-${n}`])
const hr = (...ns) => ns.map((n) => [`${n}번${WATER_HOENN.has(n) ? '수로' : '도로'}`, `hoenn-route-${n}`])
const sr = (...ns) => ns.map((n) => [`${n}번${[220, 223, 226, 230].includes(n) ? '수로' : '도로'}`, `sinnoh-${[220, 223, 226, 230].includes(n) ? 'sea-' : ''}route-${n}`])
const WATER_HOENN = new Set([105, 106, 107, 108, 109, 122, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134])

// ---------- 관동 ----------
const KANTO_MAIN = [
  ...kr(1, 22, 2),
  ['상록숲', 'viridian-forest'],
  ...kr(3),
  ['달맞이산', 'mt-moon'],
  ...kr(4, 24, 25, 5, 6, 11),
  ['디그다의 굴', 'digletts-cave'],
  ...kr(9, 10),
  ['돌산터널', 'rock-tunnel'],
  ...kr(8, 7),
  ['포켓몬타워', 'pokemon-tower'],
  ...kr(12, 13, 14, 15),
  ['사파리존', 'kanto-safari-zone'],
  ...kr(16, 17, 18, 19, 20),
  ['쌍둥이섬', 'seafoam-islands'],
  ['포켓몬저택', 'pokemon-mansion'],
  ...kr(21),
  ['무인발전소', 'kanto-power-plant'],
  ...kr(23),
  ['챔피언로드', 'kanto-victory-road-2'],
]
const CERULEAN_CAVE = ['블루시티동굴', 'cerulean-cave']
/** 레츠고! 피카츄·레츠고! 이브이: 사파리존 대신 GO파크가 있음 (야생 출현 없음). 하늘은 엔딩 후 리자몽 등을 타고 나는 곳 */
const KANTO_LGPE = [...KANTO_MAIN.filter(([ko]) => ko !== '사파리존'), CERULEAN_CAVE, ['관동의 하늘', 'sky']].map(([ko, slug]) => [ko, `lgpe-${slug}`])

// 파이어레드·리프그린 일곱섬: 한국 미발매·리메이크 없음 → 포켓몬스터 스페셜 번역 (나무위키 일곱섬 문서 기준)
const SEVII_STORY = [
  ['저녁 노을 길', 'kindle-road'],
  ['보물만', 'treasure-beach'],
  ['횃불산', 'mt-ember'],
  ['곶 언저리', 'cape-brink'],
  ['유대의 다리', 'bond-bridge'],
  ['열매숲', 'berry-forest'],
]
const SEVII_POST = [
  ['얼음폭포 동굴', 'icefall-cave'],
  ['5섬 공터', 'five-isle-meadow'],
  ['추억의 탑', 'memorial-pillar'],
  ['물의 미로', 'water-labyrinth'],
  ['럭셔리 리조트', 'resort-gorgeous'],
  ['돌아올 수 없는 동굴', 'lost-cave'],
  ['떨어진 섬', 'outcast-island'],
  ['녹색 산책길', 'green-path'],
  ['물의 산책길', 'water-path'],
  ['유적의 골짜기', 'ruin-valley'],
  ['기호의 풀숲', 'pattern-bush'],
  ['계곡입구', 'canyon-entrance'],
  ['칠보계곡', 'sevault-canyon'],
  ['옥포그리 유적', 'tanoby-ruins'],
]

// ---------- 성도 (+ 엔딩 후 관동) ----------
const johto = ({ hgss = false } = {}) => [
  ...jr(29, 46, 30, 31),
  ['어둠의 동굴', 'dark-cave'],
  ['모다피의 탑', 'sprout-tower'],
  ...jr(32),
  ['알프의 유적', 'ruins-of-alph'],
  ['연결동굴', 'union-cave'],
  ...jr(33),
  ['야돈우물', 'slowpoke-well'],
  ['너도밤나무숲', 'ilex-forest'],
  ...jr(34, 35),
  ['자연공원', 'national-park'],
  ...jr(36, 37),
  ['불탄탑', 'burned-tower'],
  ...jr(38, 39, 40, 41),
  ['소용돌이섬', 'whirl-islands'],
  ...jr(42),
  ['절구산', 'mt-mortar'],
  ...jr(43),
  ['분노의 호수', 'lake-of-rage'],
  ...jr(44),
  ['얼음샛길', 'ice-path'],
  ['용의 굴', 'dragons-den'],
  ...jr(45),
  ...(hgss ? [...jr(47, 48), ['사파리존 (성도)', 'johto-safari-zone']] : []),
  ...kr(27, 26),
  ['챔피언로드', 'kanto-victory-road-1'],
  ['방울탑', 'bell-tower'],
  // 엔딩 후 관동
  ...kr(6, 5, 7, 8),
  ['무인발전소', 'kanto-power-plant'],
  ...kr(9, 10),
  ['돌산터널', 'rock-tunnel'],
  ...kr(24, 25, 4),
  ['달맞이산', 'mt-moon'],
  ...kr(3, 2),
  ...(hgss ? [['상록숲', 'viridian-forest']] : []),
  ...kr(22, 1),
  ['디그다의 굴', 'digletts-cave'],
  ...kr(11, 12, 13, 14, 15, 16, 17, 18, 19, 20),
  ...(hgss ? [['쌍둥이섬', 'seafoam-islands']] : []),
  ...kr(21),
  ...(hgss ? [CERULEAN_CAVE] : []),
  ...kr(28),
  ['은빛산', 'mt-silver'],
]

// ---------- 호연 ----------
const hoenn = ({ emerald = false } = {}) => [
  ...hr(101, 103, 102, 104),
  ['등화숲', 'petalburg-woods'],
  ...hr(116),
  ['금잔터널', 'rusturf-tunnel'],
  ...hr(105, 106),
  ['바위 동굴', 'granite-cave'],
  ...hr(107, 108),
  ['버려진배', 'abandoned-ship'],
  ...hr(109, 110, 117, 111),
  ...(emerald ? [['환영탑', 'mirage-tower']] : []),
  ...hr(112),
  ['불꽃샛길', 'fiery-path'],
  ...hr(113, 114),
  ['유성의 폭포', 'meteor-falls'],
  ['울퉁불퉁산길', 'jagged-pass'],
  ...hr(115, 118),
  ['뉴보라', 'new-mauville'],
  ...hr(119, 120, 121),
  ['사파리존', 'hoenn-safari-zone'],
  ['송화산', 'mt-pyre'],
  ...hr(122, 123, 124, 125),
  ['여울의 동굴', 'shoal-cave'],
  ...hr(126, 127, 128),
  ['해저 동굴', 'seafloor-cavern'],
  ['각성의 사당', 'cave-of-origin'],
  ...hr(129, 130, 131),
  ['하늘기둥', 'sky-pillar'],
  ...hr(132, 133, 134),
  ['챔피언로드', 'hoenn-victory-road'],
  ...(emerald ? [['사막의 지하도', 'desert-underpass'], ['아틀리에의 구멍', 'artisan-cave']] : []),
]

// ---------- 호연 (오메가루비·알파사파이어) ----------
// 한국어 지명: WikiDex 목록 + 포켓몬 위키(ko.fandom)
const orr = (...ns) => hr(...ns).map(([name], i) => [name, `oras-route-${ns[i]}`])
const HOENN_ORAS = [
  ...orr(101, 103, 102, 104),
  ['등화숲', 'oras-petalburg-woods'],
  ...orr(116),
  ['금잔터널', 'oras-rusturf-tunnel'],
  ...orr(105, 106),
  ['바위 동굴', 'oras-granite-cave'],
  ...orr(107, 108),
  ['씨보라', 'oras-sea-mauville'],
  ...orr(109, 110, 117, 112),
  ['불꽃샛길', 'oras-fiery-path'],
  ...orr(113, 114),
  ['유성의 폭포', 'oras-meteor-falls'],
  ...orr(115),
  ['울퉁불퉁산길', 'oras-jagged-pass'],
  ...orr(111), // 사막: 고고고글을 받은 뒤
  ['뉴보라', 'oras-new-mauville'],
  ...orr(118, 119, 120),
  ['가뭄의 암굴', 'oras-scorched-slab'],
  ...orr(121),
  ['사파리존', 'oras-safari-zone'],
  ['송화산', 'oras-mt-pyre'],
  ...orr(122, 123, 124, 125),
  ['여울의 동굴', 'oras-shoal-cave'],
  ...orr(126, 127, 128),
  ['해저 동굴', 'oras-seafloor-cavern'],
  ['각성의 사당', 'oras-cave-of-origin'],
  ...orr(129, 130, 131, 132, 133, 134),
  ['챔피언로드', 'oras-victory-road'],
]
// 엔딩 후: 하늘기둥은 에피소드 델타에서 열림. 환상의 장소는 무한의피리로 창공을 날아서 감
const HOENN_ORAS_POST = [
  ['환상섬', 'oras-mirage-island'],
  ['환상숲', 'oras-mirage-forest'],
  ['환상동굴', 'oras-mirage-cave'],
  ['환상산', 'oras-mirage-mountain'],
  ['하늘기둥', 'oras-sky-pillar'],
  ['배틀리조트', 'oras-battle-resort'],
]

// ---------- 신오 ----------
const sinnoh = ({ platinum = false } = {}) => [
  ...sr(201, 202, 203),
  ['무쇠게이트', 'oreburgh-gate'],
  ['무쇠탄갱', 'oreburgh-mine'],
  ...sr(204),
  ['골짜기 발전소', 'valley-windworks'],
  ...sr(205),
  ['골풀무제철소', 'fuego-ironworks'],
  ['영원의숲', 'eterna-forest'],
  ['꽃향기의 꽃밭', 'floaroma-meadow'],
  ...sr(211, 206),
  ['험한 샛길', 'ravaged-path'],
  ['미혹의 동굴', 'wayward-cave'],
  ...sr(207),
  ['천관산', 'mt-coronet'],
  ...sr(208, 209),
  ['로스트타워', 'lost-tower'],
  ['신수유적', 'solaceon-ruins'],
  ...sr(210, 215, 214),
  ['마니아터널', ['maniac-tunnel', 'ruin-maniac-cave']],
  ...sr(213),
  ...sr(212),
  ['자랑의 뒷마당', 'trophy-garden'],
  ['숲의 양옥집', 'old-chateau'],
  ['대습초원', 'great-marsh'],
  ...sr(218),
  ['강철섬', 'iron-island'],
  ['입지호수', 'lake-valor'],
  ['입지호수근처', 'valor-lakefront'],
  ['진실호수', 'lake-verity'],
  ...sr(216, 217),
  ['예지호수근처', 'acuity-lakefront'],
  ['예지호수', 'lake-acuity'],
  ['선단신전', 'snowpoint-temple'],
  ['창기둥', 'spear-pillar'],
  ...(platinum ? [['깨어진 세계', 'distortion-world']] : []),
  ...sr(219, 220, 221, 222, 223),
  ['챔피언로드', 'sinnoh-victory-road'],
  ...sr(224),
  ['꽃의 낙원', 'flower-paradise'],
  ['신월섬', 'newmoon-island'],
  ['리조트에리어', 'resort-area'],
  ...sr(225, 226, 227),
  ['하드마운틴', 'stark-mountain'],
  ...sr(228, 229, 230),
  ['귀혼동굴', 'turnback-cave'],
  ['송별의 샘', 'sendoff-spring'],
]

// ---------- 하나 ----------
// 한국어 지명: WikiDex 목록 + 포켓몬 위키(ko.fandom) 문서 제목
const UNOVA_SEA = { 17: 'unova-route-17', 21: 'unova-route-21' }
const ur = (...ns) => ns.map((n) => [`${n}번${UNOVA_SEA[n] ? '수로' : '도로'}`, `unova-route-${n}`])

const UNOVA_BW = [
  ...ur(1, 2),
  ['성신시티', 'striaton-city'],
  ['꿈터', 'dreamyard'],
  ...ur(3),
  ['지하수맥굴', 'wellspring-cave'],
  ['바람개비숲', 'pinwheel-forest'],
  ...ur(4),
  ['리조트데저트', 'desert-resort'],
  ['고대의 성', 'relic-castle'],
  ...ur(16),
  ['미혹의 숲', 'lostlorn-forest'],
  ...ur(5),
  ['물풍경도개교', 'driftveil-drawbridge'],
  ['물풍경시티', 'driftveil-city'],
  ['냉동컨테이너', 'cold-storage'],
  ...ur(6),
  ['전기돌동굴', 'chargestone-cave'],
  ...ur(7),
  ['타워오브해븐', 'celestial-tower'],
  ['태엽산', 'twist-mountain'],
  ['설화시티', 'icirrus-city'],
  ['용나선탑', 'dragonspiral-tower'],
  ['궐수의 동굴', 'mistralton-cave'],
  ['길잡이의 공간', 'guidance-chamber'],
  ...ur(17, 18),
  ['P2래버러토리', 'p2-laboratory'], // 확인필요 (한국어 표기)
  ...ur(8),
  ['설화의 습지초원', 'moor-of-icirrus'],
  ...ur(9),
  ['수행의 바위동굴', 'challengers-cave'],
  ...ur(10),
  ['시련의 석굴', 'trial-chamber'],
  ['챔피언로드', 'unova-victory-road'],
]
const UNOVA_BW_POST = [
  ...ur(11),
  ['빌리지브리지', 'village-bridge'],
  ...ur(12, 13),
  ['자이언트홀', 'giant-chasm'],
  ['물결마을', 'undella-town'],
  ['물결만', 'undella-bay'],
  ...ur(14),
  ['풍요의 사당', 'abundant-shrine'],
  ...ur(15),
  ['원더브리지', 'marvelous-bridge'],
]
const UNOVA_B2W2 = [
  ['부채시티', 'aspertia-city'],
  ...ur(19, 20),
  ['산가지목장', 'floccesy-ranch'],
  ['모란만시티', 'virbank-city'],
  ['모란만콤비나트', 'virbank-complex'],
  ['구름시티', 'castelia-city'],
  ['구름하수도', 'castelia-sewers'],
  ...ur(4),
  ['리조트데저트', 'desert-resort'],
  ['고대의 성', 'relic-castle'],
  ...ur(16),
  ['미혹의 숲', 'lostlorn-forest'],
  ...ur(5),
  ['물풍경도개교', 'driftveil-drawbridge'],
  ['고대샛길', 'relic-passage'],
  ...ur(6),
  ['궐수의 동굴', 'mistralton-cave'],
  ['길잡이의 공간', 'guidance-chamber'],
  ['전기돌동굴', 'chargestone-cave'],
  ...ur(7),
  ['타워오브해븐', 'celestial-tower'],
  ['리버스마운틴', 'reversal-mountain'],
  ['스트레인저 하우스', 'strange-house'],
  ['물결마을', 'undella-town'],
  ['물결만', 'undella-bay'],
  ...ur(14),
  ['풍요의 사당', 'abundant-shrine'],
  ...ur(13, 12),
  ['빌리지브리지', 'village-bridge'],
  ...ur(11, 9),
  ['기하시티', 'humilau-city'],
  ...ur(21),
  ['해변동혈', 'seaside-cave'],
  ...ur(22),
  ['자이언트홀', 'giant-chasm'],
  ...ur(23),
  ['챔피언로드', ['unova-victory-road-2', 'unova-victory-road']],
]
const UNOVA_B2W2_POST = [
  ...ur(15),
  ['원더브리지', 'marvelous-bridge'],
  ['바람개비숲', 'pinwheel-forest'],
  ...ur(3),
  ['지하수맥굴', 'wellspring-cave'],
  ['성신시티', 'striaton-city'],
  ['꿈터', 'dreamyard'],
  ...ur(2, 1, 17, 18),
  ['P2래버러토리', 'p2-laboratory'], // 확인필요 (한국어 표기)
  ['야콘로드', 'clay-tunnel'],
  ['땅밑유적', 'underground-ruins'],
  ['바위산의 방', 'rocky-mountain-room'],
  ['쇠철의 방', 'iron-room'],
  ['빙산의 방', 'glacier-room'],
  ['태엽산', 'twist-mountain'],
  ['설화시티', 'icirrus-city'],
  ...ur(8),
  ['설화의 습지초원', 'moor-of-icirrus'],
  ['용나선탑', 'dragonspiral-tower'],
  ['자연보호구역', 'nature-sanctuary'],
]

// ---------- 칼로스 (X·Y) ----------
const xr = (...ns) => ns.map((n) => [`${n}번도로`, `kalos-route-${n}`])
const KALOS = [
  ...xr(2),
  ['백단숲', 'santalune-forest'],
  ...xr(3, 22, 4, 5, 6),
  ['파르팽 궁전', 'parfum-palace'],
  ...xr(7),
  ['땅이음의 동굴', 'connecting-cave'],
  ...xr(8),
  ['가라마을', 'ambrette-town'],
  ...xr(9),
  ['반짝임의 동굴', 'glittering-cave'],
  ['삼채시티', 'cyllage-city'],
  ...xr(10, 11),
  ['비춤의 동굴', 'reflection-cave'],
  ['사라시티', 'shalour-city'],
  ...xr(12),
  ['아쥐르만', 'azure-bay'],
  ...xr(13, 14),
  ['후늬시티', 'laverre-city'],
  ...xr(15),
  ['황폐해진 호텔', 'lost-hotel'],
  ...xr(16),
  ['프로스트케이브', 'frost-cavern'],
  ...xr(17, 18),
  ['끝의 동굴', 'terminus-cave'],
  ['배롱마을', 'couriway-town'],
  ...xr(19, 20),
  ['포켓몬마을', 'pokemon-village'],
  ...xr(21),
  ['챔피언로드', 'kalos-victory-road'],
]
const KALOS_POST = [['프렌드사파리', 'friend-safari']]

// ---------- 알로라 (썬·문) ----------
const ar = (...ns) => ns.map((n) => [n === 15 ? '15번수로' : `${n}번도로`, `alola-route-${n}`])
const ALOLA_SM = [
  // 멜레멜레섬
  ...ar(1),
  ['하우올리시티', 'hauoli-city'],
  ...ar(2),
  ['하우올리 묘원', 'hauoli-cemetery'],
  ['우거진 동굴', 'verdant-cavern'],
  ...ar(3),
  ['멜레멜레 화원', 'melemele-meadow'],
  ['바다연결동굴', 'seaward-cave'],
  // 아칼라섬
  ...ar(4),
  ['오하나마을', 'paniola-town'],
  ['오하나목장', 'paniola-ranch'],
  ['1번도로 (텐캐럿힐 쪽)', 'alola-route-1-south'],
  ['텐캐럿힐', 'ten-carat-hill'], // 멜레멜레섬. 켄타로스를 타고 바위를 부수어야 들어감 (오하나목장 뒤)
  ['칼라에만', 'kalae-bay'],
  ['멜레멜레해', 'melemele-sea'],
  ...ar(5),
  ['잔잔한물가언덕', 'brooklet-hill'],
  ...ar(6, 7),
  ['벨라화산공원', 'wela-volcano-park'],
  ...ar(8),
  ['5번도로 (셰이드정글 쪽)', 'alola-route-5-north'],
  ['셰이드정글', 'lush-jungle'],
  ['디그다터널', 'digletts-tunnel'],
  ...ar(9),
  ['메모리얼힐', 'memorial-hill'],
  ['아칼라외곽', 'akala-outskirts'],
  ['하노하노비치', 'hano-beach'],
  // 울라울라섬
  ['말리에시티', 'malie-city'],
  ['말리에 정원', 'malie-garden'],
  ...ar(10),
  ['호쿠라니큰산', 'mount-hokulani'],
  ...ar(11, 12),
  ['화끈산', 'blush-mountain'],
  ['울라울라 뒤쪽 해안', 'secluded-shore'],
  ...ar(13),
  ['카푸마을', 'tapu-village'],
  ...ar(14),
  ['하이나사막', 'haina-desert'],
  ['슈퍼·메가싸네 철거지', 'thrifty-megamart'],
  ...ar(15, 16),
  ['울라울라 화원', 'ulaula-meadow'],
  ...ar(17),
  // 포니섬
  ['바다민족의 마을', 'seafolk-village'],
  ['포니들판', 'poni-wilds'],
  ['포니옛길', 'ancient-poni-path'],
  ['포니의 거친 해안', 'poni-breaker-coast'],
  ['나시·아일랜드', 'exeggutor-island'],
  ['포니대협곡', 'vast-poni-canyon'],
  ['라나키라마운틴', 'mount-lanakila'],
]
/** 울트라썬·울트라문: 새 장소(해변 동굴·경계터널)가 있고, 라나키라마운틴 산기슭은 카푸마을에서 바로 감. 울라울라비치(썬·문의 울라울라 뒤쪽 해안)에는 풀숲·물가 출현이 없음 */
const ALOLA_USUM = ALOLA_SM.filter(([ko]) => ko !== '울라울라 뒤쪽 해안').flatMap((s) => {
  if (s[0] === '우거진 동굴') return [['해변 동굴', 'sandy-cave'], s] // 하우올리시티 옆 빅웨이브비치
  if (s[0] === '8번도로') return [['경계터널', 'dividing-peak-tunnel'], s] // 7번도로 ↔ 8번도로
  if (s[0] === '카푸마을') return [s, ['라나키라마운틴 (산기슭)', 'mount-lanakila-foot']]
  return [s]
})
/** 엔딩 후에 길이 열리는 포니섬 안쪽 */
const ALOLA_SM_POST = [
  ['포니수림', 'poni-grove'],
  ['포니광야', 'poni-plains'],
  ['포니 화원', 'poni-meadow'],
  ['엔드케이브', 'resolution-cave'],
  ['포니해안', 'poni-coast'],
  ['포니험로', 'poni-gauntlet'],
]
/** 울트라워프라이드로 가는 울트라스페이스제로 (Lv.60): 홀의 색마다 다른 세계 */
const ALOLA_USUM_POST = [
  ...ALOLA_SM_POST,
  ['울트라스페이스제로 (절벽의 세계)', 'ultra-space-cliff'], // 빨간 홀
  ['울트라스페이스제로 (물의 세계)', 'ultra-space-water'], // 파란 홀
  ['울트라스페이스제로 (평지의 세계)', 'ultra-space-plain'], // 초록 홀
  ['울트라스페이스제로 (동굴의 세계)', 'ultra-space-cave'], // 노란 홀
]

// ---------- 가라르 ----------
const gr = (...ns) => ns.map((n) => [`${n}번도로`, `swsh-galar-route-${n}`])
const GALAR = [
  ['꾸벅졸음숲', 'swsh-slumbering-weald'],
  ...gr(1, 2),
  // 와일드에리어 남쪽
  ['화창한 초원', 'swsh-rolling-fields'],
  ['터검니호 서쪽', 'swsh-west-lake-axewell'],
  ['밀로틱호 남쪽', 'swsh-south-lake-miloch'],
  ['터검니호 동쪽', 'swsh-east-lake-axewell'],
  ['햇살비추는숲', 'swsh-dappled-grove'],
  ['엔진시티', 'swsh-motostoke'],
  ...gr(3),
  ['가라르광산', 'swsh-galar-mine'],
  ...gr(4, 5),
  ['바우마을', 'swsh-hulbury'],
  ['제2광산', 'swsh-galar-mine-no-2'],
  ['엔진시티 변두리', 'swsh-motostoke-outskirts'],
  // 남쪽이지만 레벨이 높은 곳과, 엔진시티를 지나 너클시티로 가는 북쪽
  ['밀로틱호 북쪽', 'swsh-north-lake-miloch'],
  ['감시탑 유적지', 'swsh-watchtower-ruins'],
  ['엔진 리버사이드', 'swsh-motostoke-riverbank'],
  ['다리아래 벌판', 'swsh-bridge-field'],
  ['스톤즈들판', 'swsh-stony-wilderness'],
  ['너클 구릉', 'swsh-hammerlocke-hills'],
  ...gr(6),
  ['거인의 모자', 'swsh-giants-cap'],
  ['거인의 의자', 'swsh-giants-seat'],
  ['루미너스메이즈숲', 'swsh-glimwood-tangle'],
  ['터검니호의 눈동자', 'swsh-axews-eye'],
  ...gr(7, 8, 9),
  ['9번도로 (스파이크마을 앞)', 'swsh-galar-route-9-spikemuth'],
  ['2번도로 (호수 건너편)', 'swsh-galar-route-2-lakeside'], // 물 위를 달리는 로토무자전거가 있어야 감 (9번도로에서 받음)
  ['모래먼지구덩이', 'swsh-dusty-bowl'],
  ['거인의 거울 연못', 'swsh-giants-mirror'],
  ['꾸벅졸음숲 (깊은 곳)', 'swsh-slumbering-weald-deep'], // 원작은 챔피언컵 도중에 녹슨검·녹슨방패를 찾으러 감
  ...gr(10),
]
/** 엔딩 후: 역린호수, 갑옷섬(갑옷의 외딴섬), 왕관설원(왕관의 설원) */
const GALAR_POST = [
  ['역린호수', 'swsh-lake-of-outrage'],
  ['인사의 들판', 'swsh-fields-of-honor'],
  ['청량한 습지초원', 'swsh-soothing-wetlands'],
  ['집중의 숲', 'swsh-forest-of-focus'],
  ['챌린지비치', 'swsh-challenge-beach'],
  ['파이트케이브', 'swsh-brawlers-cave'],
  ['챌린지로드', 'swsh-challenge-road'],
  ['투지의 동굴', 'swsh-courageous-cavern'],
  ['원환의 만', 'swsh-loop-lagoon'],
  ['단련 평원', 'swsh-training-lowlands'],
  ['연습의 동굴', 'swsh-warm-up-tunnel'],
  ['냄비바닥사막', 'swsh-potbottom-desert'],
  ['워크아웃 바다', 'swsh-workout-sea'],
  ['열도 바다', 'swsh-stepping-stone-sea'],
  ['외딴섬 해역', 'swsh-insular-sea'],
  ['허니컴 바다', 'swsh-honeycalm-sea'],
  ['허니컴섬', 'swsh-honeycalm-island'],
  ['출발의 설원', 'swsh-slippery-slope'],
  ['빙점 설원', 'swsh-frostpoint-field'],
  ['거인의 침소', 'swsh-giants-bed'],
  ['옛 무덤', 'swsh-old-cemetery'],
  ['설중 계곡', 'swsh-snowslide-slope'],
  ['등정터널', 'swsh-tunnel-to-the-top'],
  ['정상으로 가는 눈길', 'swsh-path-to-the-peak'],
  ['거인의 밑창', 'swsh-giants-foot'],
  ['해명 동굴', 'swsh-roaring-sea-caves'],
  ['얼어붙은 바다', 'swsh-frigid-sea'],
  ['세갈래 들판', 'swsh-three-point-pass'],
  ['볼레이크 호반', 'swsh-ballimere-lake'],
  ['호반 동굴', 'swsh-lakeside-cave'],
  ['다이맥스나무 언덕', 'swsh-dyna-tree-hill'],
]

/**
 * key: 지방 key (src/data/stages.ts 와 같아야 함)
 * versions: PokeAPI version (출현표를 섞을 버전), vg: 야생 포켓몬 기술 배치 기준 버전 그룹
 * byLevel: 짙은 풀숲·엔딩 후 레벨인 구역을 레벨이 맞는 자리로 옮김. 고정 심볼은 모두 콘텐츠 목록에 있어 출현표를 나눌 때 보지 않음 (5세대부터)
 * road: 포켓몬리그 직전의 장소 (기본값 챔피언로드). 순서를 바꾸지 않음
 */
export const GROUPS = [
  { key: 'kanto-rby', versions: ['red', 'blue', 'yellow'], vg: 'red-blue', stages: [...KANTO_MAIN, CERULEAN_CAVE] },
  { key: 'johto-gs', versions: ['gold', 'silver'], vg: 'gold-silver', stages: johto() },
  { key: 'johto-c', versions: ['crystal'], vg: 'crystal', stages: johto() },
  { key: 'hoenn-rs', versions: ['ruby', 'sapphire'], vg: 'ruby-sapphire', stages: hoenn() },
  { key: 'hoenn-e', versions: ['emerald'], vg: 'emerald', stages: hoenn({ emerald: true }) },
  {
    key: 'kanto-frlg', versions: ['firered', 'leafgreen'], vg: 'firered-leafgreen',
    stages: [...KANTO_MAIN.slice(0, KANTO_MAIN.findIndex(([n]) => n === '무인발전소')), ...SEVII_STORY, ...KANTO_MAIN.slice(KANTO_MAIN.findIndex(([n]) => n === '무인발전소')), CERULEAN_CAVE, ...SEVII_POST],
  },
  { key: 'sinnoh-dp', versions: ['diamond', 'pearl'], vg: 'diamond-pearl', stages: sinnoh() },
  { key: 'sinnoh-pt', versions: ['platinum'], vg: 'platinum', stages: sinnoh({ platinum: true }) },
  { key: 'johto-hgss', versions: ['heartgold', 'soulsilver'], vg: 'heartgold-soulsilver', stages: johto({ hgss: true }) },
  { key: 'unova-bw', versions: ['black', 'white'], vg: 'black-white', byLevel: true, stages: [...UNOVA_BW, ...UNOVA_BW_POST] },
  { key: 'unova-b2w2', versions: ['black-2', 'white-2'], vg: 'black-2-white-2', byLevel: true, stages: [...UNOVA_B2W2, ...UNOVA_B2W2_POST] },
  { key: 'kalos-xy', versions: ['x', 'y'], vg: 'x-y', byLevel: true, stages: [...KALOS, ...KALOS_POST] },
  { key: 'hoenn-oras', versions: ['omega-ruby', 'alpha-sapphire'], vg: 'omega-ruby-alpha-sapphire', byLevel: true, stages: [...HOENN_ORAS, ...HOENN_ORAS_POST] },
  { key: 'alola-sm', versions: ['sun', 'moon'], vg: 'sun-moon', byLevel: true, road: '라나키라마운틴', stages: [...ALOLA_SM, ...ALOLA_SM_POST] },
  { key: 'alola-usum', versions: ['ultra-sun', 'ultra-moon'], vg: 'ultra-sun-ultra-moon', byLevel: true, road: '라나키라마운틴', stages: [...ALOLA_USUM, ...ALOLA_USUM_POST] },
  { key: 'kanto-lgpe', versions: ['lets-go-pikachu', 'lets-go-eevee'], vg: 'lets-go-pikachu-lets-go-eevee', byLevel: true, stages: KANTO_LGPE },
  { key: 'galar-swsh', versions: ['sword', 'shield'], vg: 'sword-shield', byLevel: true, road: '10번도로', stages: [...GALAR, ...GALAR_POST] },
]
