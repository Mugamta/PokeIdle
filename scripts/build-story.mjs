// 스토리 이벤트(라이벌·악의 조직 등)에서 싸우는 트레이너 → src/data/story.json
// 사용: node scripts/build-story.mjs (public/data/trainers/*.json 을 먼저 만들어 둘 것: build-trainers.mjs)
//
// 지방(작품) key → 이벤트 id (src/data/contents.ts 의 ContentQuest.id 중 battle 인 것) → 싸우는 순서대로 트레이너
// - 회복 없이 이어서 싸우므로 조직의 조무래기는 원작의 일부만 넣음 (그곳에 실제로 있는 트레이너)
// - 라이벌처럼 플레이어의 스타팅에 따라 엔트리가 바뀌면 [물, 풀, 불꽃] 순서 (라이벌이 가진 스타팅의 타입 = 플레이어가 불꽃, 물, 풀)
// - 합친 지방(적·청·피카츄)은 적·청 엔트리. 다이아몬드·펄 조무래기의 위치는 Bulbapedia 의 장소별 트레이너 표로 확인
// - 5세대부터는 원작 데이터에 한국어 이름·개체값이 없어 이름을 직접 적고, 개체값은 GEN5_IV 로 정함
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const SRC = path.join(ROOT, '..', 'public', 'data', 'trainers')
const OUT = path.join(ROOT, '..', 'src', 'data', 'story.json')

/** 트레이너 한 명: 직함, 이름(없으면 원작 데이터의 한국어 이름), 트레이너 id (스타팅에 따라 바뀌면 3개) */
const t = (title, name, ...ids) => ({ title, name, ids })
/** 조직의 조무래기 여러 명 */
const grunts = (team, ...ids) => ids.map((id) => t(team, '조무래기', id))
/** 데이터에 없는 상대 (엔트리를 직접 적음) */
const custom = (title, name, team) => ({ title, name, team })
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

// ---------- 관동 ----------
const RBY = (() => {
  const rival = (prefix, from) => [t('라이벌', '그린', ...range(from, from + 2).map((n) => `${prefix}_${n}`))]
  const rocket = (...ns) => grunts('로켓단', ...ns.map((n) => `ROCKET_${n}`))
  return {
    'rival-1': rival('RIVAL1', 1),
    'rival-2': rival('RIVAL1', 4),
    'mt-moon': rocket(1, 2, 3, 4),
    'rival-3': rival('RIVAL1', 7),
    'nugget-bridge': [
      t('금구슬다리', '곤충채집 소년', 'BUG_CATCHER_9'),
      t('금구슬다리', '짧은 치마', 'LASS_8'),
      t('금구슬다리', '반바지 꼬마', 'YOUNGSTER_4'),
      t('금구슬다리', '짧은 치마', 'LASS_7'),
      t('금구슬다리', '캠프 보이', 'JR_TRAINER_M_3'),
      ...rocket(6),
    ],
    'cerulean-thief': rocket(5),
    'ss-anne': rival('RIVAL2', 1),
    'rocket-hideout': [...rocket(7, 16, 17), t('로켓단 보스', '비주기', 'GIOVANNI_1')],
    'rival-5': rival('RIVAL2', 4),
    'marowak-ghost': [custom('포켓몬타워', '유령', [{ species: 'marowak', level: 30, iv: 15 }])],
    'pokemon-tower': rocket(19, 20, 21),
    'rival-6': rival('RIVAL2', 7),
    silph: [...rocket(40, 41), t('로켓단 보스', '비주기', 'GIOVANNI_2')],
    'fighting-dojo': [...[2, 3, 4, 5].map((n) => t('격투도장', '태권왕', `BLACKBELT_${n}`)), t('격투도장', '사범', 'BLACKBELT_1')],
    'rival-7': rival('RIVAL2', 10),
  }
})()

const FRLG = (() => {
  const rival = (at) => [t('라이벌', '그린', ...['SQUIRTLE', 'BULBASAUR', 'CHARMANDER'].map((s) => `RIVAL_${at}_${s}`))]
  const rocket = (...ns) => grunts('로켓단', ...ns.map((n) => (n === 1 ? 'TEAM_ROCKET_GRUNT' : `TEAM_ROCKET_GRUNT_${n}`)))
  const dojo = (id, name = '태권왕') => t('격투도장', name, `BLACK_BELT_${id}`)
  return {
    'rival-1': rival('OAKS_LAB'),
    'rival-2': rival('ROUTE22_EARLY'),
    'mt-moon': rocket(1, 2, 3, 4),
    'rival-3': rival('CERULEAN'),
    'nugget-bridge': [
      t('금구슬다리', '곤충채집 소년', 'BUG_CATCHER_CALE'),
      t('금구슬다리', '짧은 치마', 'LASS_ALI'),
      t('금구슬다리', '반바지 꼬마', 'YOUNGSTER_TIMMY'),
      t('금구슬다리', '짧은 치마', 'LASS_RELI'),
      t('금구슬다리', '캠프 보이', 'CAMPER_ETHAN'),
      ...rocket(6),
    ],
    'cerulean-thief': rocket(5),
    'ss-anne': rival('SS_ANNE'),
    'rocket-hideout': [...rocket(7, 16, 17), t('로켓단 보스', '비주기', 'BOSS_GIOVANNI')],
    'rival-5': rival('POKEMON_TOWER'),
    'marowak-ghost': [custom('포켓몬타워', '유령', [{ species: 'marowak', level: 30, iv: 0 }])],
    'pokemon-tower': rocket(19, 20, 21),
    'rival-6': rival('SILPH'),
    silph: [...rocket(40, 41), t('로켓단 보스', '비주기', 'BOSS_GIOVANNI_2')],
    'fighting-dojo': [dojo('MIKE'), dojo('HIDEKI'), dojo('AARON'), dojo('HITOSHI'), dojo('KOICHI', '사범')],
    'rival-7': rival('ROUTE22_LATE'),
    ruby: rocket(43, 44),
    icefall: rocket(45),
    sapphire: [...rocket(42), t('로켓단', '간부', 'TEAM_ROCKET_ADMIN'), ...rocket(47, 48), t('로켓단', '간부', 'TEAM_ROCKET_ADMIN_2')],
  }
})()

// ---------- 성도 ----------
const GSC = (crystal) => {
  const STARTERS = ['TOTODILE', 'CHIKORITA', 'CYNDAQUIL']
  const rival = (prefix) => [t('라이벌', '실버', ...STARTERS.map((s) => `${prefix}_${s}`))]
  const rocket = (...ids) => grunts('로켓단', ...ids.map((id) => (typeof id === 'number' ? `GRUNTM_GRUNTM_${id}` : id)))
  const exec = (id) => t('로켓단', '간부', id)
  return {
    'rival-1': rival('RIVAL1_RIVAL1_1'),
    'sprout-tower': [t('장로', '청성', 'SAGE_LI')],
    'slowpoke-well': rocket(29, 2, 'GRUNTF_GRUNTF_1', 1),
    'rival-2': rival('RIVAL1_RIVAL1_2'),
    'rival-3': rival('RIVAL1_RIVAL1_3'),
    'kimono-girls': kimono('KIMONO_GIRL'),
    ...(crystal && { eusine: [t('포켓몬 트레이너', '수호', 'MYSTICALMAN_EUSINE')] }),
    'rocket-base': [...rocket(16, 20, 'GRUNTF_GRUNTF_5'), exec('EXECUTIVEM_EXECUTIVEM_4'), exec('EXECUTIVEF_EXECUTIVEF_2')],
    'rival-4': rival('RIVAL1_RIVAL1_4'),
    'radio-tower': [...rocket(3), exec('EXECUTIVEM_EXECUTIVEM_3'), exec('EXECUTIVEM_EXECUTIVEM_2'), exec('EXECUTIVEF_EXECUTIVEF_1'), exec('EXECUTIVEM_EXECUTIVEM_1')],
    'karate-king': [t('태권왕', '노현', 'BLACKBELT_T_KIYO')],
    'rival-5': rival('RIVAL1_RIVAL1_5'),
    'power-plant': rocket(31),
    'rival-6': rival('RIVAL2_RIVAL2_1'),
    'rival-7': rival('RIVAL2_RIVAL2_2'),
    red: [t('포켓몬 트레이너', '레드', 'RED_RED1')],
  }
}
/** 전통무용수 (원작에서 싸우는 순서) */
const kimono = (prefix) =>
  [['NAOKO', '난주'], ['SAYO', '예솔'], ['ZUKI', '태희'], ['KUNI', '수정'], ['MIKI', '옥희']].map(([id, name]) => t('전통무용수', name, `${prefix}_${id}`))

const HGSS = (() => {
  // [리아코, 치코리타, 브케인 계열] 순서의 번호 (1 = 번호 없음)
  const rival = (...ns) => [t('라이벌', '실버', ...ns.map((n) => (n === 1 ? 'RIVAL_SILVER' : `RIVAL_SILVER_${n}`)))]
  const rocket = (...ns) => grunts('로켓단', ...ns.map((n) => (typeof n === 'number' ? (n === 1 ? 'TEAM_ROCKET_GRUNT' : `TEAM_ROCKET_GRUNT_${n}`) : n)))
  const exec = (id) => t('로켓단 간부', undefined, id)
  return {
    'rival-1': rival(3, 6, 2),
    'sprout-tower': [t('장로', '청성', 'ELDER_LI')],
    'slowpoke-well': [...rocket(2, 1, 'TEAM_ROCKET_F_GRUNT'), exec('EXECUTIVE_PROTON_PROTON')],
    'rival-2': rival(10, 1, 7),
    'rival-3': rival(11, 4, 8),
    'kimono-girls': kimono('KIMONO_GIRL'),
    eusine: [t('포켓몬 트레이너', '수호', 'MYSTERY_MAN_EUSINE')],
    'rocket-base': [...rocket(15, 20, 'TEAM_ROCKET_F_GRUNT_5'), exec('EXECUTIVE_PETREL_PETREL_2'), exec('EXECUTIVE_ARIANA_ARIANA_2')],
    'rival-4': rival(12, 17, 18),
    'radio-tower': [...rocket(3), exec('EXECUTIVE_PETREL_PETREL'), exec('EXECUTIVE_PROTON_PROTON_2'), exec('EXECUTIVE_ARIANA_ARIANA'), exec('EXECUTIVE_ARCHER_ARCHER')],
    'karate-king': [t('태권왕', '노현', 'BLACK_BELT_KIYO')],
    'rival-5': rival(13, 5, 9),
    'power-plant': rocket(24),
    'rival-6': rival(16, 14, 15),
    'rival-7': rival(21, 19, 20),
    red: [t('포켓몬 트레이너', '레드', 'PKMN_TRAINER_RED_RED')],
    giovanni: [t('로켓단 보스', '비주기', 'ROCKET_BOSS_GIOVANNI')],
  }
})()

// ---------- 호연 ----------
// 라이벌: 물짱이·나무지기·아차모 계열 = 플레이어가 아차모(TORCHIC), 물짱이(MUDKIP), 나무지기(TREECKO)
const PLAYER_HOENN = ['TORCHIC', 'MUDKIP', 'TREECKO']
const aqua = (...ids) => grunts('아쿠아단', ...ids)
const magma = (...ids) => grunts('마그마단', ...ids)
const boss = (id) => t(undefined, undefined, id)
// 루비·사파이어: 마그마단은 루비, 아쿠아단은 사파이어의 엔트리
const RS = (() => {
  const rival = (n) => [t('라이벌', '봄이', `MAY_${n + 6}`, `MAY_${n}`, `MAY_${n + 3}`)]
  const g = (...ns) => ns.map((n) => `GRUNT_${n}`)
  return {
    'rival-1': rival(1),
    'petalburg-woods': [...magma(...g(36)), ...aqua(...g(9))],
    rusturf: [...magma(...g(42)), ...aqua(...g(15))],
    museum: [...magma(...g(46, 47)), ...aqua(...g(19, 20))],
    'rival-3': rival(2),
    'wally-1': [boss('WALLY_2')],
    'chimney-magma': [...magma(...g(40)), boss('TABITHA_2'), boss('MAXIE_3')],
    'chimney-aqua': [...aqua(...g(13)), boss('MATT_2'), boss('ARCHIE_3')],
    'weather-institute': [...magma(...g(43)), boss('COURTNEY_1'), ...aqua(...g(16)), boss('SHELLY_1')],
    'rival-4': rival(3),
    'rival-5': [t('라이벌', '봄이', ...PLAYER_HOENN.map((s) => `MAY_LILYCOVE_${s}`))],
    hideout: [...magma(...g(30)), boss('TABITHA_1'), ...aqua(...g(3)), boss('MATT_1')],
    'seafloor-magma': [...magma(...g(34)), boss('COURTNEY_2'), boss('MAXIE_2')],
    'seafloor-aqua': [...aqua(...g(7)), boss('SHELLY_2'), boss('ARCHIE_2')],
    'wally-2': [boss('WALLY_1')],
  }
})()
const EMERALD = (() => {
  const rival = (at) => [t('라이벌', '봄이', ...PLAYER_HOENN.map((s) => `MAY_${at}_${s}`))]
  const g = (at, ...ns) => ns.map((n) => `GRUNT_${at}${n ? `_${n}` : ''}`)
  return {
    'rival-1': rival('ROUTE_103'),
    'petalburg-woods': aqua(...g('PETALBURG_WOODS', 0)),
    'rival-2': rival('RUSTBORO'),
    rusturf: aqua(...g('RUSTURF_TUNNEL', 0)),
    museum: aqua(...g('MUSEUM', 1, 2)),
    'rival-3': rival('ROUTE_110'),
    'wally-1': [boss('WALLY_MAUVILLE')],
    'mt-chimney': [...magma(...g('MT_CHIMNEY', 1, 2)), boss('TABITHA_MT_CHIMNEY'), boss('MAXIE_MT_CHIMNEY')],
    'weather-institute': [...aqua(...g('WEATHER_INST', 1, 4, 3)), boss('SHELLY_WEATHER_INSTITUTE')],
    'rival-4': rival('ROUTE_119'),
    'rival-5': rival('LILYCOVE'),
    'mt-pyre': aqua(...g('MT_PYRE', 1, 2, 3, 4)),
    'magma-hideout': [...magma(...g('MAGMA_HIDEOUT', 4, 16)), boss('TABITHA_MAGMA_HIDEOUT'), boss('MAXIE_MAGMA_HIDEOUT')],
    'aqua-hideout': [...aqua(...g('AQUA_HIDEOUT', 1, 7, 8)), boss('MATT')],
    'space-center': [...magma(...g('SPACE_CENTER', 2, 7)), boss('TABITHA_MOSSDEEP'), boss('MAXIE_MOSSDEEP')],
    seafloor: [...aqua(...g('SEAFLOOR_CAVERN', 2, 5)), boss('SHELLY_SEAFLOOR_CAVERN'), boss('ARCHIE')],
    'wally-2': [boss('WALLY_VR_1')],
    steven: [boss('STEVEN')],
  }
})()

// ---------- 신오 ----------
const galactic = (...ids) => grunts('갤럭시단', ...ids)
const DP = (() => {
  // 라이벌: 팽도리·모부기·불꽃숭이 계열
  const rival = (n) => [t('라이벌', '용식', ...[n + 2, n, n + 1].map((k) => `PKMN_TRAINER_BARRY_CEDRIC${k === 1 ? '' : `_${k}`}`))]
  const m = (...ns) => galactic(...ns.map((n) => `GALACTIC_GRUNT${n === 1 ? '' : `_${n}`}`))
  const f = (...ns) => galactic(...ns.map((n) => `GALACTIC_F_GRUNT${n === 1 ? '' : `_${n}`}`))
  return {
    'rival-203': rival(1),
    windworks: [...m(35, 3, 4), boss('COMMANDER_MARS_MARS')],
    'eterna-building': [...m(5), ...f(1, 2), boss('COMMANDER_JUPITER_JUPITER')],
    'rival-209': rival(4),
    warehouse: m(37, 38),
    'rival-pastoria': rival(7),
    celestic: m(11),
    'rival-canalave': rival(10),
    'iron-island': m(31, 32),
    lakes: [...m(12), boss('COMMANDER_SATURN_SATURN'), ...f(6), boss('COMMANDER_MARS_MARS_2')],
    'galactic-hq': [...m(22, 23), boss('GALACTIC_BOSS_CYRUS'), boss('COMMANDER_SATURN_SATURN_2')],
    'spear-pillar': [boss('COMMANDER_MARS_MARS_3'), boss('COMMANDER_JUPITER_JUPITER_2'), boss('GALACTIC_BOSS_CYRUS_2')],
    'rival-league': rival(13),
    'rival-fight': rival(19),
  }
})()
const PT = (() => {
  const rival = (at) => [t('라이벌', '용식', ...['CHIMCHAR', 'PIPLUP', 'TURTWIG'].map((s) => `RIVAL_${at}_${s}`))]
  const g = (...ids) => galactic(...ids.map((id) => `GALACTIC_GRUNT_${id}`))
  return {
    'rival-201': rival('ROUTE_201'),
    'rival-203': rival('ROUTE_203'),
    windworks: [...g('VALLEY_WINDWORKS_1', 'VALLEY_WINDWORKS_2', 'VALLEY_WINDWORKS_3'), boss('COMMANDER_MARS_VALLEY_WINDWORKS')],
    'eterna-building': [...g('TEAM_GALACTIC_ETERNA_BUILDING_1F_1', 'TEAM_GALACTIC_ETERNA_BUILDING_3F'), boss('COMMANDER_JUPITER_TEAM_GALACTIC_ETERNA_BUILDING')],
    'rival-209': rival('ROUTE_209'),
    warehouse: g('VEILSTONE_CITY_1', 'VEILSTONE_CITY_2'),
    'rival-pastoria': rival('PASTORIA_CITY'),
    celestic: [...g('CELESTIC_TOWN'), boss('GALACTIC_BOSS_CYRUS_CELESTIC_TOWN_RUINS')],
    'rival-canalave': rival('CANALAVE_CITY'),
    'iron-island': g('IRON_ISLAND_1', 'IRON_ISLAND_2'),
    lakes: [...g('LAKE_VALOR_3'), boss('COMMANDER_SATURN_VALOR_CAVERN'), ...g('LAKE_VERITY_4'), boss('COMMANDER_MARS_LAKE_VERITY')],
    'galactic-hq': [...g('GALACTIC_HQ_1F', 'GALACTIC_HQ_3F_3'), boss('GALACTIC_BOSS_CYRUS_GALACTIC_HQ'), boss('COMMANDER_SATURN_GALACTIC_HQ')],
    'spear-pillar': [...g('SPEAR_PILLAR_1', 'SPEAR_PILLAR_2'), boss('COMMANDER_MARS_SPEAR_PILLAR'), boss('COMMANDER_JUPITER_SPEAR_PILLAR')],
    'distortion-world': [boss('GALACTIC_BOSS_CYRUS_DISTORTION_WORLD')],
    'rival-league': rival('POKEMON_LEAGUE'),
    'rival-fight': rival('FIGHT_AREA'),
    'stark-mountain': [boss('COMMANDER_MARS_STARK_MOUNTAIN'), boss('COMMANDER_JUPITER_STARK_MOUNTAIN')],
  }
})()

// ---------- 하나 ----------
/** 스타팅 순서가 [주리비얀, 뚜꾸리, 수댕이를 고름] 인 엔트리 세 개 → [물, 풀, 불꽃] */
const starters = (page, n) => [n + 1, n + 2, n].map((i) => `${page}_${i}`)
const plasma = (page, ...ns) => grunts('플라스마단', ...ns.map((n) => `${page}_${n}`))
const BW = (() => {
  const cheren = (n) => t('라이벌', '체렌', ...starters('CHEREN', n))
  const bianca = (n) => t('라이벌', '벨', ...starters('BIANCA', n))
  const n = (i, title = '포켓몬 트레이너') => t(title, 'N', `PLASMA_${i}`)
  return {
    'rival-1': [bianca(1), cheren(1)],
    'n-1': [n(1)],
    'bianca-2': [bianca(4)],
    'cheren-2': [cheren(4)],
    dreamyard: plasma('DREAMYARD', 1, 2),
    'cheren-3': [cheren(7)],
    wellspring: plasma('WELLSPRINGCAVE', 1, 2, 3),
    'n-2': [n(2)],
    'dragon-skull': plasma('PINWHEELFOREST', 1, 2, 3, 4),
    castelia: plasma('CASTELIACITY', 1),
    'bianca-3': [bianca(7)],
    'cheren-4': [cheren(10)],
    nimbasa: plasma('NIMBASACITY', 1),
    'n-3': [n(3, '플라스마단')],
    'cheren-5': [cheren(13)],
    'bianca-4': [bianca(10)],
    'cold-storage': plasma('COLDSTORAGE', 1, 2, 3, 4),
    chargestone: [...plasma('CHARGESTONECAVE', 2, 4, 8), n(4, '플라스마단')],
    'cheren-6': [cheren(16)],
    'dragonspiral-tower': plasma('DRAGONSPIRALTOWER', 2, 5, 6, 8),
    'relic-castle': plasma('RELICCASTLE', 1, 3, 5, 7),
    'bianca-5': [bianca(13)],
    'cheren-7': [cheren(19)],
    // 엔딩 후
    'sage-ryoku': plasma('RELICCASTLE', 8),
    'sage-bronius': plasma('CHARGESTONECAVE', 9, 10),
    'bianca-6': [bianca(16)],
    'cheren-8': [cheren(22)],
    cynthia: [t('포켓몬 트레이너', '난천', 'STRONGTRAINERS_1')],
    alder: [t('챔피언', '노간주', 'ELITEFOUR_9')],
  }
})()
const B2W2 = (() => {
  const hugh = (n) => [t('라이벌', '휴이', ...starters('RIVAL', n))]
  const p = (id, title, name) => t(title, name, id)
  const zinzolin = (id) => p(id, '플라스마단', '비오')
  const shadow = (n) => p(`TEAMPLASMA_${n}`, '플라스마단', '다크 트리니티')
  return {
    'rival-1': hugh(1),
    'rival-2': hugh(4),
    virbank: [...plasma('VIRBANKCITY', 1), ...plasma('ROUTE20', 1)],
    sewers: plasma('CASTELIASEWERS', 1, 2),
    'colress-1': [p('TEAMPLASMA_1', '포켓몬 트레이너', '아크로마')],
    nimbasa: plasma('NIMBASACITY', 3, 4),
    rood: [p('TEAMPLASMA_2', '포켓몬 트레이너', '로트')],
    'frigate-1': plasma('PLASMAFRIGATE', 1, 2, 3, 4),
    'rival-3': hugh(13),
    lacunosa: [...plasma('LACUNOSATOWN', 2), zinzolin('TEAMPLASMA_3')],
    opelucid: [...plasma('OPELUCIDCITY', 1, 3), zinzolin('TEAMPLASMA_4'), shadow(5)],
    'frigate-2': [...plasma('PLASMAFRIGATE', 7, 9, 11), zinzolin('TEAMPLASMA_6')],
    'frigate-3': [...plasma('PLASMAFRIGATE', 32, 29), zinzolin('PLASMAFRIGATE_42'), p('TEAMPLASMA_7', '플라스마단', '아크로마')],
    'shadow-triad': [shadow(8), shadow(9), shadow(10)],
    ghetsis: [p('TEAMPLASMA_11', '플라스마단', '게치스')],
    'rival-4': hugh(22),
    // 엔딩 후
    'rival-5': hugh(25),
    'rival-6': hugh(28),
    'n-castle': [p('N_1', '포켓몬 트레이너', 'N'), p('N_2', '포켓몬 트레이너', 'N')],
    'colress-2': [p('TEAMPLASMA_12', '포켓몬 트레이너', '아크로마')],
    'striaton-trio': [p('STRONGTRAINERS_3', '포켓몬 트레이너', '덴트'), p('STRONGTRAINERS_4', '포켓몬 트레이너', '팟'), p('STRONGTRAINERS_5', '포켓몬 트레이너', '콘')],
    alder: [p('STRONGTRAINERS_1', '포켓몬 트레이너', '노간주')],
    cynthia: [p('STRONGTRAINERS_2', '포켓몬 트레이너', '난천')],
    benga: [p('STRONGTRAINERS_6', '보스 트레이너', '뱅가'), p('STRONGTRAINERS_7', '보스 트레이너', '뱅가')],
  }
})()

// ---------- 칼로스 ----------
const XY = (() => {
  // 라이벌은 세레나로 고정 (원작: 주인공이 남자면 세레나, 여자면 칼름. 엔트리는 같음).
  // 자료의 _1·_2·_3 = 주인공이 개구마르·도치마론·푸호꼬를 고름 → [물, 풀, 불꽃] = 주인공이 [불꽃, 물, 풀]
  const serena = (page) => [t('라이벌', '세레나', ...[3, 1, 2].map((i) => `${page}_${i}`))]
  // 사나는 라이벌과 반대로 주인공에게 약한 타입의 스타팅을 고름 → 주인공이 [불꽃, 물, 풀] 이면 [풀, 불꽃, 물]
  const shauna = (...ids) => t('포켓몬 트레이너', '사나', ...ids)
  const friend = (name, id) => t('포켓몬 트레이너', name, id)
  const flare = (page, ...ns) => grunts('플레어단', ...ns.map((n) => `${page}_${n}`))
  const p = (id, name, title = '플레어단') => t(title, name, id)
  return {
    'shauna-1': [shauna('AQUACORDETOWN_2', 'AQUACORDETOWN_3', 'AQUACORDETOWN_1')],
    sycamore: [
      custom('포켓몬박사', '플라타느박사', ['bulbasaur', 'charmander', 'squirtle'].map((species) => ({ species, level: 10, iv: 20 }))),
    ],
    'tierno-1': [friend('티에르노', 'ROUTE5_1')],
    'friends-1': [friend('티에르노', 'ROUTE7_1'), friend('트로바', 'ROUTE7_2')],
    'glittering-cave': flare('GLITTERINGCAVE', 1, 2, 3, 4),
    'route-10': flare('ROUTE10', 1, 2, 3),
    'korrina-1': [p('GEOSENGETOWN_1', '코르니', '체육관 관장')],
    'rival-1': serena('TOWEROFMASTERY'),
    'mega-ring': [p('TOWEROFMASTERY_7', '코르니', '메가진화 계승자')],
    'rival-2': serena('COUMARINECITY'),
    'power-plant-pass': flare('ROUTE13', 1),
    'power-plant': [...flare('KALOSPOWERPLANT', 2, 6), t('플레어단', '간부', 'KALOSPOWERPLANT_9'), p('KALOSPOWERPLANT_10', '아케비')],
    'rival-3': serena('ROUTE14'),
    'ball-factory': [...flare('POKEBALLFACTORY', 1, 3), t('플레어단', '간부', 'POKEBALLFACTORY_5'), p('POKEBALLFACTORY_6', '코레아'), p('POKEBALLFACTORY_7', '바라')],
    'frost-cavern': [...flare('FROSTCAVERN', 1), p('FROSTCAVERN_2', '모미지')],
    'rival-4': serena('ANISTARCITY'),
    'flare-cafe': [...flare('FLARECAFE', 1, 2), p('LYSANDRELABS_1', '플라드리')],
    'lysandre-labs': [p('LYSANDRELABS_3', '아케비'), p('LYSANDRELABS_11', '코레아'), p('LYSANDRELABS_12', '바라'), p('LYSANDRELABS_13', '모미지'), p('LYSANDRELABS_14', '크세로시키')],
    'flare-hq': [...flare('GEOSENGETOWN', 2), p('TEAMFLAREHQ_1', '플라드리'), t('플레어단', '간부', 'TEAMFLAREHQ_4'), t('플레어단', '간부', 'TEAMFLAREHQ_10')],
    lysandre: [p('TEAMFLAREHQ_12', '플라드리', '플레어단 보스')],
    'sycamore-2': [p('COURIWAYTOWN_1', '플라타느박사', '포켓몬박사')],
    'friends-2': [shauna('ROUTE19_2', 'ROUTE19_3', 'ROUTE19_1'), friend('티에르노', 'ROUTE19_4'), friend('트로바', 'ROUTE19_5')],
    'rival-5': serena('VICTORYROAD'),
    // 엔딩 후
    az: [friend('AZ', 'AZ_1')],
    'rival-6': serena('KILOUDECITY'),
    essentia: [1, 2, 3, 4].map((n) => friend('에스프리', `LOOKER_${n}`)),
  }
})()

// ---------- 호연 (오메가루비·알파사파이어) ----------
const ORAS = (() => {
  // 라이벌은 루비·사파이어처럼 봄이로 고정 (원작: 주인공이 남자면 봄이, 여자면 휘웅. 엔트리는 같음).
  // 자료는 나무지기·아차모·물짱이 계열 순서로 세 개씩 → [물, 풀, 불꽃]
  const rival = (n) => [t('라이벌', '봄이', ...[n + 2, n, n + 1].map((i) => `RIVAL_${i}`))]
  const p = (title, name, id) => t(title, name, id)
  const g = (page, ...ns) => ns.map((n) => `${page}_${n}`)
  const story = (n) => `AQUAMAGMA_${n}`
  const [TABITHA, COURTNEY] = ['호걸', '구열'].map((name) => (id) => p('마그마단 간부', name, id))
  const [SHELLY, MATT] = ['이연', '해조'].map((name) => (id) => p('아쿠아단 간부', name, id))
  const maxie = (id) => p('마그마단 리더', '마적', id)
  const archie = (id) => p('아쿠아단 리더', '아강', id)
  const wally = (n) => [p('포켓몬 트레이너', '민진', `WALLY_${n}`)]
  // 마그마단은 오메가루비, 아쿠아단은 알파사파이어의 엔트리
  return {
    'rival-1': rival(1),
    'petalburg-woods': [...magma('PETALBURGWOODS_1'), ...aqua('PETALBURGWOODS_2')],
    rusturf: [...magma('RUSTURFTUNNEL_1'), ...aqua('RUSTURFTUNNEL_2')],
    museum: [...magma(...g('SLATEPORTCITY', 1, 2)), ...aqua(...g('SLATEPORTCITY', 3, 4))],
    'rival-3': rival(4),
    'wally-1': wally(1),
    'meteor-falls': [...magma('METEORFALLS_1'), TABITHA(story(1)), ...aqua('METEORFALLS_3'), SHELLY(story(2))],
    'chimney-magma': [...magma('MT.CHIMNEY_1'), TABITHA(story(3)), maxie(story(4))],
    'chimney-aqua': [...aqua('MT.CHIMNEY_4'), SHELLY(story(5)), archie(story(6))],
    'southern-island': [COURTNEY(story(7)), MATT(story(8))],
    'weather-institute': [...magma(...g('ROUTE119', 7)), TABITHA(story(9)), ...aqua(...g('ROUTE119', 12)), SHELLY(story(10))],
    'rival-4': rival(7),
    'mt-pyre': [...magma(...g('MT.PYRE', 1)), COURTNEY(story(11)), ...aqua(...g('MT.PYRE', 7)), MATT(story(12))],
    'rival-5': rival(10),
    harbor: [...magma(...g('SLATEPORTCITY', 5, 6)), ...aqua(...g('SLATEPORTCITY', 7, 8))],
    hideout: [...magma(...g('MAGMAHIDEOUT', 1)), COURTNEY(story(13)), ...aqua(...g('AQUAHIDEOUT', 1)), MATT(story(14))],
    'seafloor-magma': [...magma(...g('SEAFLOORCAVERN', 2, 8)), maxie(story(15))],
    'seafloor-aqua': [...aqua(...g('SEAFLOORCAVERN', 4, 11)), archie(story(16))],
    'wally-2': wally(2),
    'aarune-1': [p('비밀기지마스터', '성한', 'FORTREECITY_1')],
    // 엔딩 후 (에피소드 델타는 DELTAEPISODE)
    'rival-6': rival(13),
    'delta-admins': [COURTNEY('DELTAEPISODE_1'), MATT('DELTAEPISODE_2')],
    'delta-cave': [p('포켓몬 트레이너', '피아나', 'DELTAEPISODE_3')],
    'space-center': [...magma(...g('MOSSDEEPCITY', 2)), COURTNEY('DELTAEPISODE_4'), ...aqua(...g('MOSSDEEPCITY', 5)), MATT('DELTAEPISODE_5')],
    'delta-wallace': [p('체육관 관장', '윤진', 'DELTAEPISODE_6')],
    'delta-zinnia': [p('전승자', '피아나', 'DELTAEPISODE_7')],
    'wally-3': wally(3),
    'wally-4': wally(4),
    'aarune-2': [p('비밀기지마스터', '성한', 'FORTREECITY_2')],
  }
})()

// ---------- 알로라 (썬·문) ----------
const SM = (() => {
  // 자료(Serebii)는 플레이어가 나몰빼미, 나옹마, 누리공을 고른 순서로 세 개씩 → [물, 풀, 불꽃] = 플레이어가 불꽃, 물, 풀
  // (하우는 플레이어에게 약한 쪽을 고름: 엔트리 순서만 맞추면 됨)
  const byStarter = (id, n) => [n + 1, n + 2, n].map((i) => `${id}_${i}`)
  const hau = (n) => [t('라이벌', '하우', ...byStarter('HAU', n))]
  const p = (title, name, ...ids) => t(title, name, ...ids)
  const g = (page, ...ns) => ns.map((n) => `${page}_${n}`)
  const skull = (...ids) => grunts('스컬단', ...ids)
  const employee = (...ids) => ids.map((id) => t('에테르재단', '직원', id))
  const gladion = (n) => p('스컬단', '글라디오', `GLADION_${n}`)
  const plumeria = (n) => p('스컬단 간부', '플루메리', `TEAMSKULL_${n}`)
  const guzma = (n) => p('스컬단 보스', '구즈마', `TEAMSKULL_${n}`)
  const lusamine = (n) => p('에테르재단 대표', '루자미네', `AETHERFOUNDATION_${n}`)
  const trainer = '포켓몬 트레이너'
  /** 이브이 진화형 한 마리로 싸우는 왕년의 트레이너들 (엔딩 후 이브이 퀘스트) */
  const eevee = (name, species, moves, level = 55) => custom('왕년의 트레이너', name, [{ species, level, iv: 30, moves }])
  const moriMon = (species, moves) => ({ species, level: 62, iv: 30, moves })
  return {
    'hau-1': hau(1),
    'hau-2': hau(4),
    hauoli: [...skull("HAU'OLICITY_2"), p('캡틴', '일리마', "HAU'OLICITY_3")],
    'hau-3': hau(7),
    'ilima-2': [p('캡틴', '일리마', 'ROUTE1_1')],
    'dexio-sina': [p(trainer, '덱시오', 'HEAHEACITY_1'), p(trainer, '지나', 'HEAHEACITY_2')],
    'hau-4': hau(10),
    'gladion-1': [gladion(1)],
    'skull-route6': skull('ROUTE6_1'),
    'battle-royal': [t('라이벌', '하우', ...byStarter('HAU', 13)), gladion(2)],
    'digletts-tunnel': skull(...g("DIGLETT'STUNNEL", 1, 2)),
    'hau-5': [t('라이벌', '하우', ...byStarter("DIGLETT'STUNNEL", 3))],
    'memorial-hill': skull('MEMORIALHILL_1'),
    'plumeria-1': [plumeria(1)],
    'aether-ub': [{ ...p('에테르파라다이스', '울트라비스트', 'AETHERFOUNDATION_1'), boost: { def: 2 } }],
    'hau-6': hau(16),
    'guzma-1': [guzma(2)],
    'skull-route10': skull(...g('ROUTE10', 1, 2)),
    molayne: [p(trainer, '멀레인', 'MOUNTHOKULANI_1')],
    'skull-route15': skull('ROUTE15_1'),
    'plumeria-2': [plumeria(3)],
    'po-town': skull('ROUTE17_2', 'ROUTE17_4', ...g('POTOWN', 2, 5, 6)),
    'guzma-2': [guzma(4)],
    'gladion-2': [gladion(3)],
    'aether-invasion': [...employee(...g('AETHERPARADISE', 1, 5)), p('에테르재단 지부장', '자우보', 'AETHERPARADISE_6'), ...employee(...g('AETHERPARADISE', 9, 10)), p('에테르재단 지부장', '자우보', 'AETHERFOUNDATION_2')],
    'guzma-3': [...skull(...g('AETHERPARADISE', 23, 24)), guzma(5)],
    'lusamine-1': [lusamine(3)],
    'skull-poni': skull(...g('ANCIENTPONIPATH', 1, 2)),
    // 오라: WikiDex "Samina" 문서
    'lusamine-2': [{ ...lusamine(4), boosts: { clefable: { spd: 1 }, milotic: { atk: 1 }, mismagius: { spe: 1 }, lilligant: { spa: 1 }, bewear: { def: 1 } } }],
    'gladion-3': [p(trainer, '글라디오', ...byStarter('GLADION', 5))],
    'hau-7': hau(22),
    // 엔딩 후
    'defense-hau': hau(25),
    'defense-gladion': [p(trainer, '글라디오', ...byStarter('GLADION', 8))],
    'defense-plumeria': [p(trainer, '플루메리', 'TEAMSKULL_7')],
    'guzma-4': [p(trainer, '구즈마', 'TEAMSKULL_6')],
    'faba-2': [p('에테르재단', '자우보', 'AETHERFOUNDATION_5')],
    'nanu-2': [p('섬의 왕', '나누', 'SEAFOLKVILLAGE_1')],
    'dexio-2': [p(trainer, '덱시오', 'ANCIENTPONIPATH_3')],
    'red-blue': [p(trainer, '레드', 'BATTLETREE_1'), p(trainer, '그린', 'BATTLETREE_2')],
    'eevee-quest': [
      eevee('샤미드 사용자', 'vaporeon', ['haze', 'muddy-water', 'last-resort', 'hydro-pump']),
      eevee('쥬피썬더 사용자', 'jolteon', ['thunder-wave', 'discharge', 'last-resort', 'thunder']),
      eevee('부스터 사용자', 'flareon', ['smog', 'lava-plume', 'last-resort', 'flare-blitz']),
      eevee('에브이 사용자', 'espeon', ['morning-sun', 'psychic', 'last-resort', 'power-swap']),
      eevee('블래키 사용자', 'umbreon', ['moonlight', 'mean-look', 'last-resort', 'guard-swap']),
      eevee('리피아 사용자', 'leafeon', ['synthesis', 'sunny-day', 'last-resort', 'leaf-blade']),
      eevee('글레이시아 사용자', 'glaceon', ['mirror-coat', 'hail', 'last-resort', 'blizzard']),
      eevee('님피아 사용자의 손녀', 'sylveon', ['light-screen', 'moonblast', 'last-resort', 'psych-up'], 54),
      eevee('이브이 사용자', 'eevee', ['baton-pass', 'double-edge', 'last-resort', 'trump-card'], 57),
    ],
    morimoto: [
      custom('GAME FREAK', '모리모토', [
        moriMon('kangaskhan', ['fake-out', 'dizzy-punch', 'sucker-punch', 'earthquake']),
        moriMon('jolteon', ['quick-attack', 'thunder', 'baby-doll-eyes', 'thunder-wave']),
        moriMon('flareon', ['quick-attack', 'flare-blitz', 'baby-doll-eyes', 'will-o-wisp']),
        moriMon('vaporeon', ['quick-attack', 'hydro-pump', 'baby-doll-eyes', 'toxic']),
        moriMon('machamp', ['dynamic-punch', 'stone-edge', 'poison-jab', 'dual-chop']),
        moriMon('dragonite', ['hurricane', 'draco-meteor', 'thunder', 'blizzard']),
      ]),
    ],
  }
})()

// ---------- 알로라 (울트라썬·울트라문) ----------
// 버전마다 상대가 다른 것: 울트라조사대(달스·미린)와 네크로즈마는 둘 다 차례로, 레인보우로켓단의 보스는 울트라썬의 엔트리
const USUM = (() => {
  // 자료(Serebii)의 순서는 썬·문과 같음 → [물, 풀, 불꽃] = 플레이어가 불꽃, 물, 풀
  const byStarter = (id, n) => [n + 1, n + 2, n].map((i) => `${id}_${i}`)
  const hau = (n) => [t('라이벌', '하우', ...byStarter('HAU', n))]
  const p = (title, name, ...ids) => t(title, name, ...ids)
  const g = (page, ...ns) => ns.map((n) => `${page}_${n}`)
  const skull = (...ids) => grunts('스컬단', ...ids)
  const rocket = (...ns) => grunts('레인보우로켓단', ...g("TEAMROCKET'SCASTLE", ...ns))
  const boss = (title, name, n) => p(title, name, `TEAMRAINBOWROCKET_${n}`)
  const employee = (...ns) => ns.map((n) => t('에테르재단', '직원', `AETHERPARADISE_${n}`))
  const recon = (n) => [p('울트라조사대', '달스', `ULTRARECONSQUAD_${n}`), p('울트라조사대', '미린', `ULTRARECONSQUAD_${n + 1}`)]
  const gym = (n) => ['금희', '경희', '공희', '송희', '관장'].map((name, i) => p('체육관오브관동', name, `MALIEGYM_${n + i}`))
  const trainer = '포켓몬 트레이너'
  const all = { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 }
  const eevee = (name, species, moves, level = 55) => custom('왕년의 트레이너', name, [{ species, level, iv: 30, moves }])
  const necrozma = (name, form, level, moves, boost) => custom('빛을 빼앗는 포켓몬', name, [{ species: 'necrozma', form, level, iv: 31, moves, ...(boost && { boost }) }])
  const gameFreak = (name, level, team) => custom('GAME FREAK', name, Object.entries(team).map(([species, moves]) => ({ species, level, iv: 30, moves })))
  return {
    'hau-1': hau(1),
    'hau-2': hau(4),
    hauoli: [...skull("HAU'OLICITY_1"), p('캡틴', '일리마', "HAU'OLICITY_2")],
    'hau-3': hau(7),
    'recon-1': recon(1),
    'skull-bigwave': skull('BIGWAVEBEACH_1'),
    'dexio-sina': [p(trainer, '덱시오', 'HEAHEACITY_1'), p(trainer, '지나', 'HEAHEACITY_2')],
    'hau-4': hau(10),
    'skull-paniola': skull('PANIOLATOWN_4'),
    'gladion-1': [p('스컬단', '글라디오', 'GLADION_1')],
    'recon-2': recon(3),
    'skull-route6': skull('ROUTE6_1'),
    'battle-royal': [t('라이벌', '하우', ...byStarter('HAU', 13)), p('스컬단', '글라디오', 'GLADION_2')],
    'digletts-tunnel': skull(...g("DIGLETT'STUNNEL", 1, 2)),
    'hau-5': [t('라이벌', '하우', ...byStarter("DIGLETT'STUNNEL", 3))],
    'memorial-hill': skull('MEMORIALHILL_1'),
    'plumeria-1': [p('스컬단 간부', '플루메리', 'TEAMSKULL_1')],
    'aether-ub': [{ ...p('에테르파라다이스', '울트라비스트', 'AETHERFOUNDATION_1'), boost: { def: 2 } }],
    'hau-6': hau(16),
    'kanto-gym': gym(1),
    'skull-malie': skull('MALIECITY_5'),
    'guzma-1': [p('스컬단 보스', '구즈마', 'TEAMSKULL_2')],
    'skull-route10': skull(...g('ROUTE10', 1, 2)),
    'skull-route15': skull('ROUTE15_1'),
    'plumeria-2': [p('스컬단 간부', '플루메리', 'TEAMSKULL_3')],
    'po-town': skull('ROUTE17_2', 'ROUTE17_4', ...g('POTOWN', 2, 5, 6)),
    'guzma-2': [...skull('SHADYHOUSE_8'), p('스컬단 보스', '구즈마', 'TEAMSKULL_4')],
    'gladion-2': [p('스컬단', '글라디오', 'GLADION_3')],
    'aether-invasion': [...employee(1, 5), p('에테르재단 지부장', '자우보', 'AETHERPARADISE_7'), ...employee(10, 13), p('에테르재단 지부장', '자우보', 'AETHERFOUNDATION_2')],
    'recon-3': recon(5),
    'guzma-3': [...skull(...g('AETHERPARADISE', 27, 28)), p('스컬단 보스', '구즈마', 'TEAMSKULL_5')],
    'lusamine-1': [p('에테르재단 대표', '루자미네', 'AETHERFOUNDATION_3')],
    'skull-poni': skull(...g('ANCIENTPONIPATH', 1, 2)),
    'recon-4': recon(7),
    'necrozma-1': [
      necrozma('네크로즈마 (울트라썬)', 'necrozma-dusk', 50, ['sunsteel-strike', 'morning-sun', 'psycho-cut', 'night-slash']),
      necrozma('네크로즈마 (울트라문)', 'necrozma-dawn', 50, ['moongeist-beam', 'moonlight', 'psychic', 'power-gem']),
    ],
    'ultra-necrozma': [necrozma('울트라네크로즈마', 'necrozma-ultra', 60, ['photon-geyser', 'smart-strike', 'power-gem', 'dragon-pulse'], all)],
    'mina-petals-1': [p('캡틴', '말리화', 'SEAFOLKVILLAGE_1'), p('캡틴', '일리마', "HAU'OLICEMETERY_1"), p('캡틴', '마오', 'LUSHJUNGLE_2'), p('캡틴', '수련', 'LUSHJUNGLE_1')],
    'mina-petals-2': [p('등산가', '키아웨의 동료', 'WELAVOLCANOPARK_1'), p('캡틴', '마마네', 'HOKULANIOBSERVATORY_1'), p('섬의 왕', '나누', 'AETHERHOUSE_2')],
    'gladion-3': [p(trainer, '글라디오', ...byStarter('GLADION', 5))],
    // 엔딩 후
    'hala-2': [p('섬의 왕', '할라', 'IKITOWN_5')],
    'ilima-2': [p('캡틴', '일리마', "HAU'OLICITY_5")],
    'captains-akala': [p('캡틴', '수련', 'BROOKLETHILL_1'), p('캡틴', '키아웨', 'ROYALAVENUE_5'), p('캡틴', '마오', 'LUSHJUNGLE_3')],
    'dexio-2': [p(trainer, '덱시오', 'PONIPLAINS_1')],
    'dexio-3': [p(trainer, '덱시오', 'ROUTE16_1')],
    'rainbow-gate': [...grunts('레인보우로켓단', ...g('AETHERPARADISE', 30, 33)), boss('에테르재단 지부장', '자우보', 1)],
    'rainbow-aqua': [...rocket(6, 10), boss('아쿠아단 보스', '아강', 2)],
    'rainbow-magma': [...rocket(15, 17), boss('마그마단 보스', '마적', 3)],
    'rainbow-galactic': [...rocket(23, 26), boss('갤럭시단 보스', '태홍', 4)],
    'rainbow-flare': [...rocket(30, 32), boss('플레어단 보스', '플라드리', 6)],
    'rainbow-plasma': [boss('플라스마단 보스', '게치스', 8)],
    'rainbow-giovanni': [boss('레인보우로켓단 보스', '비주기', 10)],
    'faba-2': [p('에테르재단', '자우보', 'AETHERFOUNDATION_5')],
    'kanto-gym-2': gym(7),
    'ryuki-1': [p(trainer, '용규', 'MALIEGYM_12')],
    'eevee-quest': [
      eevee('샤미드 사용자', 'vaporeon', ['haze', 'muddy-water', 'last-resort', 'hydro-pump']),
      eevee('쥬피썬더 사용자', 'jolteon', ['thunder-wave', 'discharge', 'last-resort', 'thunder']),
      eevee('부스터 사용자', 'flareon', ['smog', 'lava-plume', 'last-resort', 'flare-blitz']),
      eevee('에브이 사용자', 'espeon', ['morning-sun', 'psychic', 'last-resort', 'power-swap']),
      eevee('블래키 사용자', 'umbreon', ['moonlight', 'mean-look', 'last-resort', 'guard-swap']),
      eevee('리피아 사용자', 'leafeon', ['synthesis', 'sunny-day', 'last-resort', 'leaf-blade']),
      eevee('글레이시아 사용자', 'glaceon', ['mirror-coat', 'hail', 'last-resort', 'blizzard']),
      eevee('님피아 사용자의 손녀', 'sylveon', ['light-screen', 'moonblast', 'last-resort', 'psych-up'], 54),
      eevee('이브이 사용자', 'eevee', ['baton-pass', 'double-edge', 'last-resort', 'trump-card'], 57),
    ],
    morimoto: [
      gameFreak('모리모토', 57, {
        gengar: ['shadow-ball', 'dark-pulse', 'sludge-bomb', 'psychic'],
        machamp: ['dynamic-punch', 'stone-edge', 'poison-jab', 'dual-chop'],
        dragonite: ['hurricane', 'draco-meteor', 'thunder', 'blizzard'],
      }),
      gameFreak('이와오', 56, {
        kecleon: ['sucker-punch', 'shadow-claw', 'rock-slide', 'brick-break'],
        ambipom: ['double-hit', 'dual-chop', 'u-turn', 'aerial-ace'],
        blissey: ['fire-blast', 'thunder', 'blizzard', 'dazzling-gleam'],
      }),
    ],
    'red-blue': [p(trainer, '레드', 'BATTLETREE_1'), p(trainer, '그린', 'BATTLETREE_2')],
    'defense-hau': hau(25),
    'defense-gladion': [p(trainer, '글라디오', ...byStarter('GLADION', 8))],
    'defense-kukui': [p('포켓몬박사', '쿠쿠이박사', ...['ELITEFOUR_22', 'ELITEFOUR_23', 'ELITEFOUR_21'])],
    'defense-guzma': [p(trainer, '구즈마', 'TEAMSKULL_7')],
    'defense-plumeria': [p(trainer, '플루메리', 'TEAMSKULL_8')],
    'defense-lusamine': [p('에테르재단 대표', '루자미네', 'ELITEFOUR_27')],
    'defense-hapu': [p('섬의 여왕', '하푸우', 'ELITEFOUR_17')],
    'defense-sophocles': [p('캡틴', '마마네', 'ELITEFOUR_18')],
    'defense-ryuki': [p(trainer, '용규', 'ELITEFOUR_15')],
  }
})()

/** 마스터 트레이너가 있는 곳 → 번호 (= 상대하는 포켓몬의 전국도감 순서). 같은 도로의 건물·지하통로는 그 도로로, 무지개시티의 로켓단 아지트는 따로 */
const LGPE_MASTERS = {
  'route-2': [12, 16, 47],
  'viridian-forest': [13, 25],
  viridian: [43, 52, 63, 69, 96],
  pewter: [21, 39, 44, 76, 140, 141],
  'route-3': [29],
  'mt-moon': [36, 46, 137, 139],
  'route-4': [1, 23, 32, 55, 129],
  cerulean: [20, 61, 62, 84, 124, 145],
  'route-24': [48, 102],
  'route-25': [121],
  'route-5': [56, 81, 82],
  'route-6': [37],
  vermilion: [68, 83, 98],
  'route-11': [11, 27, 57],
  'digletts-cave': [50, 51],
  'route-9': [38],
  'route-10': [5, 19, 65, 125],
  'rock-tunnel': [41, 74],
  lavender: [92, 93, 94, 105],
  'pokemon-tower': [26, 70, 97, 131],
  'route-8': [15, 104],
  'route-7': [28, 30, 33, 58, 95],
  celadon: [4, 59, 71, 88, 122, 130, 133, 134, 135, 136, 142],
  'rocket-hideout': [24, 53, 110, 112],
  saffron: [35, 64, 77, 78, 106, 107],
  'silph-co': [40, 66, 99],
  'route-12': [7, 18, 60, 117, 118],
  'route-13': [14, 119],
  'route-14': [2, 45],
  'route-15': [49, 85, 114, 123],
  'route-16': [17, 108],
  'route-17': [101, 109, 111, 132],
  'route-18': [10, 22, 127],
  fuchsia: [67, 113, 115, 128],
  'route-19': [90, 116, 120],
  'route-20': [8, 9, 72, 73, 91],
  'seafoam-islands': [86, 87, 144],
  cinnabar: [103, 138],
  'pokemon-mansion': [89, 126],
  'route-21': [54, 79, 80],
  'power-plant': [100],
  'route-23': [3, 6, 31, 34, 143],
  'victory-road': [42, 75],
}
const LGPE = (() => {
  // 스타팅에 따라 바뀌는 상대는 [내 파트너가 피카츄, 이브이] 순서 (라이벌은 다른 쪽 파트너를 데리고 다님)
  const rival = (n) => [t('라이벌', '진우', `RIVAL_${n}`, `RIVAL_${n + 1}`)]
  const g = (page, ...ns) => ns.map((n) => `${page}_${n}`)
  const rocket = (page, ...ns) => grunts('로켓단', ...g(page, ...ns))
  const team = (name, n) => t('로켓단', name, `TEAMROCKET_${n}`)
  const duo = (n) => [team('로사', n), team('로이', n + 1)]
  const archer = (n) => t('로켓단 간부', '아폴로', `TEAMROCKET_${n}`)
  const boss = (n) => t('로켓단 보스', '비주기', `TEAMROCKET_${n}`)
  const trainer = '포켓몬 트레이너'
  const nugget = (name, n) => t('금구슬다리', name, `ROUTE24_${n}`)
  const coach = (place, n) => [t(place, '코치 트레이너', `COACHTRAINERS_${n}`)]
  const leader = (name, n) => [t('체육관 관장', name, `GYMREMATCH_${n}`)]
  return {
    'rival-1': rival(1),
    'rival-2': rival(3),
    'mt-moon': [...rocket('MT.MOON', 10, 11, 12), ...duo(1)],
    'rival-3': rival(5),
    'nugget-bridge': [nugget('곤충채집 소년', 1), nugget('짧은 치마', 2), nugget('반바지 꼬마', 3), nugget('짧은 치마', 4), nugget('캠프 보이', 5), ...rocket('ROUTE24', 6)],
    'cerulean-thief': rocket('CERULEANCITY', 3),
    'mina-1': [t('캡틴', '말리화', 'VERMILIONCITY_1')],
    'ss-anne': rival(7),
    'route-10': rocket('ROUTE10', 1),
    'rival-5': rival(9),
    'rocket-hideout': [...rocket('CELADONCITY', 1), ...rocket('ROCKETHIDEOUT', 2, 4, 9, 11), ...duo(3), archer(5), boss(6)],
    'marowak-ghost': [custom('포켓몬타워', '유령', [{ species: 'marowak', level: 30, iv: 15 }])],
    'pokemon-tower': duo(7),
    'blue-1': [t(trainer, '그린', 'BLUE_1')],
    silph: [...rocket('SILPHCO', 4, 9, 16, 21), archer(9), ...duo(10), boss(12)],
    'fighting-dojo': [...[17, 16, 15, 14].map((n) => t('격투도장', '태권왕', `SAFFRONCITY_${n}`)), t('격투도장', '사범', 'SAFFRONCITY_18')],
    'rival-7': rival(13),
    // 코치 트레이너: 이기면 기술머신·도구를 줌
    'coach-3': coach('3번도로', 1),
    'coach-4': coach('4번도로', 2),
    'coach-25': coach('25번도로', 10),
    'coach-11': coach('11번도로', 5),
    'coach-10': coach('10번도로', 4),
    'coach-7': coach('7번도로', 3),
    'coach-tower': coach('포켓몬타워', 14),
    'coach-saffron': coach('노랑시티', 13),
    'coach-12': coach('12번도로', 6),
    'coach-15': coach('15번도로', 7),
    'coach-17': coach('17번도로', 8),
    'coach-seafoam': coach('쌍둥이섬', 16),
    'coach-21': coach('21번도로', 9),
    'coach-power-plant': coach('무인발전소', 15),
    'coach-mansion': coach('포켓몬저택', 17),
    'coach-victory-road': [...coach('챔피언로드', 18), ...coach('챔피언로드', 19)],
    // 엔딩 후
    'coach-cerulean': coach('블루시티', 11),
    morimoto: [t('GAME FREAK', '모리모토', 'COACHTRAINERS_12')],
    'mina-2': [t('캡틴', '말리화', 'VERMILIONCITY_2')],
    'blue-2': [t('체육관 관장', '그린', 'BLUE_2')],
    'green-1': [t(trainer, '블루', 'GREEN_1')],
    'archer-2': [t(trainer, '아폴로', 'TEAMROCKET_14')],
    'jessie-james': duo(15),
    'brock-2': leader('웅', 1),
    'misty-2': leader('이슬', 2),
    'surge-2': leader('마티스', 3),
    'erika-2': leader('민화', 4),
    'koga-2': leader('독수', 5),
    'sabrina-2': leader('초련', 6),
    'blaine-2': leader('강연', 7),
    'league-2': [
      t('사천왕', '칸나', 'ELITEFOUR_7'),
      t('사천왕', '시바', 'ELITEFOUR_8'),
      t('사천왕', '국화', 'ELITEFOUR_9'),
      t('사천왕', '목호', 'ELITEFOUR_10'),
      t('라이벌', '진우', 'ELITEFOUR_11', 'ELITEFOUR_12'),
    ],
    // 마스터 트레이너 (원작은 저마다 같은 포켓몬 한 마리끼리 승부): 있는 곳마다 한 번에 상대함
    ...Object.fromEntries(Object.entries(LGPE_MASTERS).map(([id, ns]) => [`master-${id}`, ns.map((n) => ({ ids: [`MASTER_${n}`], master: true }))])),
    red: [t(trainer, '레드', 'RED_1')],
  }
})()

// ---------- 가라르 (소드·실드) ----------
const SWSH = (() => {
  const g = (page, ...ns) => ns.map((n) => `${page}_${n}`)
  // 자료는 플레이어가 [풀, 불꽃, 물]을 고른 순서 → [불꽃, 물, 풀] (story.ts RIVAL_VARIANT). 호브는 플레이어에게 약한 쪽, 단델은 강한 쪽을 가짐
  const byStarter = (id, n) => [n + 1, n + 2, n].map((i) => `${id}_${i}`)
  const hop = (n) => [t('라이벌', '호브', ...byStarter('HOP', n))]
  const bede = (n) => [t('라이벌', '비트', `BEDE_${n}`)]
  const marnie = (n) => [t('라이벌', '마리', `MARNIE_${n}`)]
  const yell = (page, ...ns) => grunts('옐단', ...g(page, ...ns))
  const macro = (page, ...ns) => g(page, ...ns).map((id) => t('매크로코스모스', '직원', id))
  const leader = (name, id) => t('체육관 관장', name, id)
  const cup = (name, n) => leader(name, `CHAMPIONCUPREMATCH_${n}`)
  const star = (title, name, n) => t(title, name, `GALARIANSTARTOURNAMENT_${n}`)
  const [klara, avery] = ['도정', '세이버리'].map((name) => (n, title = '라이벌') => t(title, name, `KLARAAVERY_${n}`))
  const pupils = (page, ...ns) => g(page, ...ns).map((id) => t('마스터 도장', '문하생', id))
  const mustard = (id) => t('마스터 도장', '마스터드', id)
  // 트레이너 없이 날뛰는 다이맥스 포켓몬 (자료에 버전별 포켓몬이 함께 적혀 있어 하나만 고름)
  const rampage = (n, pick = 0) => ({ ids: [`SORDWARDSHIELBERT_${n}`], title: '날뛰는 포켓몬', self: true, pick, dyna: true })
  const siblings = (a, b) => [t('자칭 왕족', '소도', `SORDWARDSHIELBERT_${a}`), t('자칭 왕족', '실디', `SORDWARDSHIELBERT_${b}`)]
  const TYPES = ['노말', '벌레', '비행', '물', '바위', '격투', '독', '고스트', '얼음', '땅', '풀', '전기', '드래곤', '강철', '불꽃']
  const challengers = (from) => range(from, from + 4).map((i) => t('체육관 챌린저', `${TYPES[i]} 타입 사용자`, `CHAMPIONCUPREMATCH_${37 + i}`))
  const trainer = '포켓몬 트레이너'
  return {
    'hop-1': hop(1),
    'hop-2': hop(4),
    'yell-1': yell('MOTOSTOKE', 1, 2, 6, 7),
    'hop-3': hop(7),
    'bede-1': bede(1),
    'yell-2': yell('ROUTE5', 1, 2),
    'hop-4': hop(10),
    'bede-2': bede(2),
    'yell-3': yell('GALARMINENO.2', 5, 6),
    'marnie-1': marnie(1),
    'yell-4': yell('ROUTE6', 1, 2),
    'hop-5': hop(13),
    'bede-3': bede(3),
    'hop-6': hop(16),
    'hop-7': hop(19),
    'yell-5': yell('ROUTE9', 1),
    'marnie-2': marnie(2),
    'yell-6': yell('SPIKEMUTH', 1, 2, 3, 4, 5),
    'semifinal-1': [t('세미파이널 토너먼트', '마리', 'CHAMPIONCUP_1')],
    'semifinal-2': [{ ...t('세미파이널 토너먼트', '호브', ...byStarter('CHAMPIONCUP', 2)), dyna: true }],
    'macro-key': macro('WYNDON', 2, 3, 4),
    'rose-tower': [...macro('ROSETOWER', 1, 5, 6, 7, 8, 9, 10), t('매크로코스모스', '올리브', 'MACROCOSMOS_1')],
    // 엔딩 후
    'hop-8': [{ ...hop(25)[0], dyna: true }],
    'siblings-1': siblings(1, 2),
    'rampage-1': [rampage(3), rampage(4), rampage(5)],
    'siblings-2': siblings(6, 7),
    'rampage-2': [rampage(8), rampage(8, 1), leader('비트', 'BEDE_5'), rampage(10), rampage(10, 1), rampage(11)],
    'siblings-3': siblings(12, 13),
    'hop-9': hop(28),
    'marnie-3': [leader('마리', 'MARNIE_5')],
    'challengers-1': challengers(0),
    'challengers-2': challengers(5),
    'challengers-3': challengers(10),
    'cup-1': [cup('아킬', 1), cup('야청', 5), cup('순무', 7), cup('채두', 9), cup('어니언', 11)],
    'cup-2': [cup('비트', 13), cup('마쿠와', 15), cup('멜론', 17), cup('두송', 21), cup('금랑', 23)],
    'leon-2': [t('배틀타워 오너', '단델', ...byStarter('CHAMPIONCUPREMATCH', 31))],
    // 갑옷섬
    'dojo-rival-1': [klara(2), avery(4)],
    'mustard-1': [mustard('MUSTARD_2')],
    'trial-2': [klara(6), avery(8)],
    'trial-3': [klara(10), avery(12)],
    'tower-darkness': [...pupils('TOWEROFDARKNESS', 2, 4, 6, 8), mustard('MUSTARD_4')],
    'tower-waters': [...pupils('TOWEROFWATERS', 2, 4, 6, 8), mustard('MUSTARD_4')],
    'mustard-2': [mustard('MUSTARD_6')],
    'dojo-rival-2': [klara(18, '체육관 관장'), avery(17, '체육관 관장')],
    honey: [t('마스터 도장', '반디나', 'MASTERDOJO_13')],
    'mustard-3': [mustard('MASTERDOJO_17')],
    // 왕관설원
    'peony-1': [t('탐험대장', '피오니', 'SLIPPERYSLOPE_1')],
    'peony-2': [t('탐험대장', '피오니', 'MAXLAIR_1')],
    // 가라르 스타 토너먼트와 그 뒤
    'star-tournament': [
      star('체육관 관장', '야청', 9),
      star('체육관 관장', '순무', 10),
      star(trainer, '포플러', 14),
      star('체육관 관장', '마리', 17),
      star(trainer, '두송', 18),
      star('체육관 관장', '금랑', 19),
      star(trainer, '단델', 20),
    ],
    'cup-3': [cup('아킬', 3), cup('야청', 6), cup('순무', 8), cup('채두', 10), cup('어니언', 12)],
    'cup-4': [cup('비트', 14), cup('마쿠와', 16), cup('멜론', 18), cup('마리', 20), cup('금랑', 24)],
    'cup-hop': [t(trainer, '호브', ...[28, 30, 26].map((n) => `CHAMPIONCUPREMATCH_${n}`))],
    'leon-3': [t('배틀타워 오너', '단델', ...byStarter('CHAMPIONCUPREMATCH', 34))],
  }
})()

const STORY = {
  'kanto-rby': ['red-blue', RBY],
  'johto-gs': ['gold-silver', GSC(false)],
  'johto-c': ['crystal', GSC(true)],
  'hoenn-rs': ['ruby-sapphire', RS],
  'hoenn-e': ['emerald', EMERALD],
  'kanto-frlg': ['firered-leafgreen', FRLG],
  'sinnoh-dp': ['diamond-pearl', DP],
  'sinnoh-pt': ['platinum', PT],
  'johto-hgss': ['heartgold-soulsilver', HGSS],
  'unova-bw': ['black-white', BW],
  'unova-b2w2': ['black-2-white-2', B2W2],
  'kalos-xy': ['x-y', XY],
  'hoenn-oras': ['omega-ruby-alpha-sapphire', ORAS],
  'alola-sm': ['sun-moon', SM],
  'alola-usum': ['ultra-sun-ultra-moon', USUM],
  'kanto-lgpe': ['lets-go-pikachu-lets-go-eevee', LGPE],
  'galar-swsh': ['sword-shield', SWSH],
}

/** 1·2세대 DV(0~15) → 개체값, 3·4세대는 이미 0~31 (build-gyms.mjs 와 같음) */
const ivOf = (tr, m) => (m.iv != null ? m.iv : tr.dv ? Math.min(31, Math.round((tr.dv.reduce((a, b) => a + b, 0) / tr.dv.length) * 2)) : 0)
/** 5세대부터의 개체값 (자료가 없어 정한 값): 조무래기 0, 라이벌과 함께 여행하는 친구 20, 그 밖의 이름 있는 트레이너 30 */
const FRIENDS = new Set(['사나', '티에르노', '트로바'])
const GEN5_IV = (x) => (x.name === '조무래기' || x.name === '직원' ? 0 : x.title === '라이벌' || FRIENDS.has(x.name) ? 20 : 30)
function mon(tr, m, iv) {
  const out = { species: m.species, level: m.level, iv: iv ?? ivOf(tr, m) }
  if (m.moves?.length) out.moves = m.moves
  if (m.item) out.item = m.item
  if (typeof m.abilitySlot === 'number') out.abilitySlot = m.abilitySlot
  if (m.nature) out.nature = m.nature // 레츠고의 마스터 트레이너만 자료가 있음
  if (m.form) out.form = m.form
  if (m.dynamax && m.species !== 'dubwool') out.dynamax = m.dynamax // 호브의 배우르에 붙은 표시는 자료의 오류
  return out
}

const dex = JSON.parse(await readFile(path.join(SRC, '..', 'dex', 'index.json'), 'utf8'))
const speciesKo = new Map((dex.species ?? dex).map((s) => [s.id, s.ko]))
const out = {}
let count = 0
for (const [key, [file, events]] of Object.entries(STORY)) {
  const data = JSON.parse(await readFile(path.join(SRC, `${file}.json`), 'utf8'))
  const byId = new Map(data.trainers.map((x) => [x.id, x]))
  out[key] = {}
  for (const [id, list] of Object.entries(events)) {
    out[key][id] = list.map((x, i) => {
      count++
      if (x.team) return { id: `${id}-${i}`, name: x.name, title: x.title, champion: false, variants: [x.team] }
      const trs = x.ids.map((tid) => {
        const tr = byId.get(tid)
        if (!tr) throw new Error(`${key} ${id}: ${tid} 없음`)
        return tr
      })
      const name = x.master ? '마스터 트레이너' : x.self ? speciesKo.get(trs[0].team[x.pick].species) : (x.name ?? trs[0].nameKo)
      const title = x.master ? speciesKo.get(trs[0].team[0].species) : (x.title ?? trs[0].classKo)
      if (!name || !title) throw new Error(`${key} ${id}: ${trs[0].id} 이름 없음 (${trs[0].name}, ${trs[0].class})`)
      const variants = trs.map((tr) => (x.pick != null ? [tr.team[x.pick]] : tr.team).map((m) => mon(tr, m, data.gen >= 5 ? GEN5_IV(x) : undefined)))
      // 마지막 포켓몬을 다이맥스함 (자료에 표시가 빠진 것)
      if (x.dyna) for (const team of variants) team.at(-1).dynamax ??= true
      // 오라로 능력이 오른 포켓몬 (울트라비스트)
      if (x.boost) for (const team of variants) team.at(-1).boost = x.boost
      if (x.boosts) for (const team of variants) for (const m of team) if (x.boosts[m.species]) m.boost = x.boosts[m.species]
      return { id: `${id}-${i}`, name, title, champion: false, variants }
    })
  }
}
// 줄 바꿈: 이벤트마다 한 줄
const lines = Object.entries(out).map(([key, events]) => ` ${JSON.stringify(key)}: {\n${Object.entries(events).map(([id, l]) => `  ${JSON.stringify(id)}: ${JSON.stringify(l)}`).join(',\n')}\n }`)
await writeFile(OUT, `{\n${lines.join(',\n')}\n}\n`)
console.log(`story.json: ${Object.keys(out).length}개 지방, 이벤트 ${Object.values(out).reduce((n, e) => n + Object.keys(e).length, 0)}개, 트레이너 ${count}명`)
