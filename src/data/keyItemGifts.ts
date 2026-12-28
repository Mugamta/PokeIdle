// 중요한 도구(낚싯대·자전거)·비전머신 받는 곳 (원작 위치). 그곳에 가서 NPC에게 말을 걸면 받음. 받은 도구는 모든 지방 공용
// 비전머신은 상점에서 팔지 않고 여기서만 받음 (받은 비전머신은 가방에 들어가고 몇 번이든 씀)
// - town: 마을 화면의 NPC 건물에서 받음 / stage: 그 장소(스테이지)에 있을 때 콘텐츠 목록에서 받음
// - gate: 이 스테이지에 도착한 적이 있어야 받을 수 있음 (원작의 선행 조건 대신. 콘텐츠 목록의 잠금 표시에도 씀)
// 출처: serebii itemdex (Old Rod / Good Rod / Super Rod / Bicycle / Rotom Bike), X·Y 자전거는 Bulbapedia (Bicycle Shop)
// 비전머신 출처: 각 작품 공략 (Bulbapedia·serebii HM 목록). 이 게임에 머신 아이템이 없는 플래시·안개제거·바위오르기는 아직 없음
// 자전거를 주지 않는 작품: 썬·문·울트라썬·울트라문(라이드기어 → 포켓라이드: rides.ts), 레츠고(없음. 비전머신 대신 비술: rides.ts), 스칼렛·바이올렛(코라이돈·미라이돈), 레전드 아르세우스
import type { RodId } from './encounters'
import { isRide, rideName, type RideId } from './rides'

export type KeyItemId = RodId | 'bicycle'
/** 비전머신으로 주는 기술 → 그 기술을 가르치는 머신 아이템 (소용돌이는 비전머신 아이템이 없어 기술머신36) */
export const HM_ITEM = {
  cut: 'hm01',
  fly: 'hm02',
  surf: 'hm03',
  strength: 'hm04',
  waterfall: 'hm05',
  'rock-smash': 'hm06',
  dive: 'hm07',
  whirlpool: 'tm36',
} as const
export type HmMove = keyof typeof HM_ITEM
/** NPC에게 받는 머신 아이템 (팔 수 없음: 팔고 다시 받는 것을 막음) */
export const GIFT_MACHINES: ReadonlySet<string> = new Set(Object.values(HM_ITEM))
export const HM_KO: Record<HmMove, string> = {
  cut: '풀베기',
  fly: '공중날기',
  surf: '파도타기',
  strength: '괴력',
  waterfall: '폭포오르기',
  'rock-smash': '바위깨기',
  dive: '다이빙',
  whirlpool: '소용돌이',
}

export const KEY_ITEM_KO: Record<KeyItemId, string> = {
  'old-rod': '낡은낚싯대',
  'good-rod': '좋은낚싯대',
  'super-rod': '대단한낚싯대',
  bicycle: '자전거',
}

export interface KeyItemGift {
  /** 중요한 도구 또는 머신 아이템 id (비전머신이면 move 도 있음) */
  item: KeyItemId | RideId | (typeof HM_ITEM)[HmMove]
  /** 비전머신이 가르치는 기술 */
  move?: HmMove
  /** 받는 마을 (towns.ts 이름) */
  town?: string
  /** 받는 장소 (스테이지의 place) */
  stage?: string
  /** 주는 사람·있는 곳 */
  npc: string
  gate: string
  /** 원작의 선행 조건 등 (콘텐츠 설명에 덧붙임) */
  note?: string
}

export const isRodGift = (g: KeyItemGift): g is KeyItemGift & { item: RodId } => g.item in KEY_ITEM_KO && g.item !== 'bicycle'
export const isRideGift = (g: KeyItemGift): g is KeyItemGift & { item: RideId } => isRide(g.item)
export const isHmGift = (g: KeyItemGift): g is KeyItemGift & { move: HmMove } => !!g.move
/** 받는 것 이름 (예: "좋은낚싯대", "비전머신 풀베기", "비술 사선베기") */
export const giftName = (g: KeyItemGift) => (g.move ? `비전머신 ${HM_KO[g.move]}` : isRide(g.item) ? rideName(g.item) : KEY_ITEM_KO[g.item as KeyItemId])
const hm = (move: HmMove, at: { town: string } | { stage: string }, npc: string, gate: string, note?: string): KeyItemGift => ({
  item: HM_ITEM[move],
  move,
  ...at,
  npc,
  gate,
  ...(note && { note }),
})

const bike = (town: string, gate: string, note?: string): KeyItemGift => ({ item: 'bicycle', town, npc: '자전거가게', gate, ...(note && { note }) })

const KANTO: KeyItemGift[] = [
  { item: 'bicycle', town: '블루시티', npc: '자전거가게', gate: '6번도로', note: '원작: 갈색시티 포켓몬 팬클럽의 자전거 교환권 필요' },
  { item: 'old-rod', town: '갈색시티', npc: '낚시꾼의 집', gate: '6번도로' },
  { item: 'good-rod', town: '연분홍시티', npc: '낚시꾼의 집', gate: '15번도로' },
  { item: 'super-rod', stage: '12번도로', npc: '낚시꾼의 집', gate: '12번도로' },
  hm('cut', { town: '갈색시티' }, 'S.S.안느호 선장', '6번도로', '원작: S.S.안느호 티켓 필요'),
  hm('fly', { stage: '16번도로' }, '숨겨진 집의 소녀', '16번도로', '원작: 풀베기로 나무를 베고 들어감'),
  hm('surf', { stage: '사파리존' }, '비밀의 집', '사파리존'),
  hm('strength', { town: '연분홍시티' }, '사파리존 원장', '사파리존', '원작: 사파리존에서 찾은 금이빨을 전해 줌'),
]
// 파이어레드·리프그린: 일곱섬에서 받는 비전머신 두 개가 더 있음
const KANTO_FRLG: KeyItemGift[] = [
  ...KANTO,
  hm('rock-smash', { stage: '저녁 노을 길' }, '온천의 남자', '저녁 노을 길'),
  hm('waterfall', { stage: '얼음폭포 동굴' }, '얼음폭포 동굴 바닥', '얼음폭포 동굴'),
]
const JOHTO = (hgss: boolean): KeyItemGift[] => [
  { item: 'old-rod', stage: '32번도로', npc: '포켓몬센터의 낚시꾼', gate: '32번도로' },
  { item: 'bicycle', town: '금빛시티', npc: '자전거가게', gate: '34번도로' },
  { item: 'good-rod', town: '담청시티', npc: '낚시꾼의 집', gate: '39번도로' },
  { item: 'super-rod', stage: '12번도로', npc: '낚시꾼의 집', gate: '12번도로' },
  hm('cut', { stage: '너도밤나무숲' }, '숯가마 주인', '너도밤나무숲', '원작: 달아난 파오리를 찾아 줌'),
  hm('rock-smash', { stage: '36번도로' }, '길가의 남자', '36번도로', hgss ? undefined : '원작: 나무를 막던 꼬지모를 비킨 뒤 기술머신08로 받음 · 이 게임에서는 비전머신으로 받음'),
  hm('surf', { town: '인주시티' }, '가무연장', '불탄탑', '원작: 인주 체육관 관장 유빈을 이긴 뒤'),
  hm('fly', { town: '진청시티' }, '체육관 관장 사도의 아내', '41번도로', '원작: 진청 체육관 관장 사도를 이긴 뒤'),
  hm('strength', { town: '담청시티' }, '식당의 선원', '39번도로'),
  hm('whirlpool', { town: '황토마을' }, '로켓단 아지트의 목호', '분노의 호수', '원작: 분노의 호수 사건 뒤 로켓단 아지트를 함께 해치움 · 이 게임에서는 기술머신36으로 받음'),
  hm('waterfall', { stage: '얼음샛길' }, '얼음샛길 바닥', '얼음샛길'),
]
const HOENN: KeyItemGift[] = [
  { item: 'old-rod', town: '무로마을', npc: '낚시꾼', gate: '금잔터널' },
  { item: 'bicycle', town: '보라시티', npc: '자전거가게', gate: '110번도로', note: '원작: 마하자전거·곡예자전거 중 하나' },
  { item: 'good-rod', stage: '118번도로', npc: '낚시꾼', gate: '118번도로' },
  { item: 'super-rod', town: '이끼시티', npc: '낚시꾼의 집', gate: '121번도로' },
  hm('cut', { town: '금탄도시' }, '풀베기 아저씨의 집', '116번도로'),
  hm('rock-smash', { town: '보라시티' }, '바위깨기 아저씨의 집', '110번도로'),
  hm('strength', { stage: '금잔터널' }, '재회한 연인', '117번도로', '원작: 바위깨기로 터널을 뚫은 뒤'),
  hm('surf', { town: '등화도시' }, '민진의 아버지', '울퉁불퉁산길', '원작: 등화 체육관 관장(아버지)을 이긴 뒤'),
  hm('fly', { stage: '119번도로' }, '라이벌', '119번도로'),
  hm('dive', { town: '이끼시티' }, '성호', '121번도로', '원작: 이끼 체육관을 이긴 뒤'),
  hm('waterfall', { town: '루네시티' }, '윤진', '해저 동굴', '원작: 하늘기둥 사건 뒤'),
]
const SINNOH = (ver: 'dp' | 'pt' | 'bdsp'): KeyItemGift[] => [
  { item: 'old-rod', town: '축복시티', npc: '낚시꾼', gate: '203번도로' },
  { item: 'bicycle', town: '영원시티', npc: '자전거가게', gate: '206번도로', note: '원작: 갤럭시단 영원빌딩 사건 뒤' },
  ver === 'bdsp'
    ? { item: 'good-rod', stage: '209번도로', npc: '낚시꾼', gate: '209번도로' }
    : { item: 'good-rod', town: '연고시티', npc: '낚시꾼', gate: '209번도로' },
  { item: 'super-rod', town: '파이트에리어', npc: '낚시꾼', gate: '225번도로' },
  // 브릴리언트 다이아몬드·샤이닝 펄은 비전머신 대신 포켓치 앱(비전 기술)이라 없음
  ...(ver === 'bdsp'
    ? []
    : [
        hm('rock-smash', { stage: '무쇠게이트' }, '등산가', '무쇠게이트'),
        hm('cut', { town: '영원시티' }, '난천', '영원의숲', '원작: 영원 체육관을 이긴 뒤'),
        ver === 'pt'
          ? hm('strength', { stage: '강철섬' }, '현이', '강철섬')
          : hm('strength', { stage: '로스트타워' }, '꼭대기의 할머니', '로스트타워'),
        hm('fly', { town: '장막시티' }, '갤럭시단 창고', '215번도로', '원작: 갤럭시단 창고에서 찾음'),
        hm('surf', { town: '봉신마을' }, '난천의 할머니', '210번도로', '원작: 봉신마을 유적의 갤럭시단을 물리친 뒤'),
        hm('waterfall', { town: '물가시티' }, '체육관 관장 규리', '222번도로', '원작: 물가 체육관을 이긴 뒤'),
      ]),
]

// 하나: 낚싯대는 대단한낚싯대뿐이고 엔딩 후에 받음. 출처: serebii.net (BW·B2W2 TM/HM, Items)
const UNOVA_BW: KeyItemGift[] = [
  hm('cut', { town: '성신시티' }, '꿈을 연구하는 박사', '2번도로'),
  { item: 'bicycle', town: '뇌문시티', npc: '자전거가게 주인', gate: '4번도로', note: '원작: 플라스마단에게서 구해 준 답례' },
  hm('strength', { town: '뇌문시티' }, '북서쪽 집의 사람', '4번도로'),
  hm('fly', { town: '물풍경시티' }, '벨', '물풍경도개교', '원작: 벨과 승부한 뒤'),
  hm('surf', { stage: '태엽산' }, '노간주', '태엽산'),
  hm('waterfall', { stage: '18번도로' }, '집 안의 사람', '18번도로'),
  hm('dive', { town: '물결마을' }, '마을 사람', '13번도로'),
  { item: 'super-rod', town: '마름꽃마을', npc: '핸섬', gate: '11번도로', note: '원작: 엔딩 후' },
]
const UNOVA_B2W2: KeyItemGift[] = [
  hm('cut', { town: '모란만시티' }, '체육관 관장 보미카', '모란만콤비나트', '원작: 모란만 체육관을 이긴 뒤'),
  { item: 'bicycle', town: '구름시티', npc: '자전거가게', gate: '모란만콤비나트' },
  hm('strength', { stage: '구름하수도' }, '휴이', '구름하수도', '원작: 플라스마단을 함께 쫓아낸 뒤'),
  hm('fly', { stage: '5번도로' }, '벨', '5번도로'),
  hm('surf', { stage: '6번도로' }, '체렌', '6번도로'),
  hm('dive', { town: '물결마을' }, '휴이', '리버스마운틴'),
  hm('waterfall', { stage: '챔피언로드' }, 'N', '챔피언로드'),
  { item: 'super-rod', town: '마름꽃마을', npc: '주박사의 아버지', gate: '1번도로', note: '원작: 엔딩 후' },
]

// 칼로스. 출처: serebii.net (X·Y TM/HM, Items). 바위깨기는 기술머신94
const KALOS_XY: KeyItemGift[] = [
  hm('cut', { stage: '6번도로' }, '파르팽 궁전의 미로 정원', '6번도로'),
  { item: 'old-rod', town: '가라마을', npc: '수족관의 낚시꾼', gate: '땅이음의 동굴' },
  hm('rock-smash', { town: '가라마을' }, '마을 사람', '땅이음의 동굴', '원작: 기술머신94로 받음 · 이 게임에서는 비전머신으로 받음'),
  bike('삼채시티', '8번도로', '원작: 초록·노랑 중 색을 고름'),
  hm('strength', { town: '삼채시티' }, '체육관 관장 자크로', '반짝임의 동굴', '원작: 삼채 체육관을 이긴 뒤'),
  hm('surf', { town: '사라시티' }, '세레나', '비춤의 동굴', '원작: 사라 체육관을 이기고 메가링을 받은 뒤'),
  { item: 'good-rod', town: '비익시티', npc: '낚시꾼', gate: '12번도로' },
  hm('fly', { town: '비익시티' }, '플라타느박사', '12번도로', '원작: 비익 체육관을 이긴 뒤'),
  { item: 'super-rod', stage: '16번도로', npc: '낚시꾼의 집', gate: '16번도로' },
  hm('waterfall', { stage: '19번도로' }, '사나', '19번도로', '원작: 친구들과 승부한 뒤'),
]

// 오메가루비·알파사파이어. 출처: serebii.net (ORAS TM/HM, Pokéarth 의 도시별 도구)
const HOENN_ORAS: KeyItemGift[] = [
  { item: 'old-rod', town: '무로마을', npc: '체육관 옆의 낚시꾼', gate: '금잔터널' },
  bike('보라시티', '110번도로', '원작: 마하자전거·곡예자전거 중 하나 (부탁 세 가지를 들어주면 나머지도)'),
  { item: 'good-rod', stage: '118번도로', npc: '낚시꾼', gate: '118번도로' },
  { item: 'super-rod', town: '이끼시티', npc: '낚시꾼의 집', gate: '여울의 동굴' },
  hm('cut', { town: '금탄도시' }, '포켓몬센터 옆집', '116번도로'),
  hm('rock-smash', { town: '보라시티' }, '민진의 친척 아저씨', '110번도로', '원작: 보라 체육관 앞에서 민진을 이긴 뒤'),
  hm('strength', { stage: '112번도로' }, '봄이', '112번도로'),
  hm('surf', { town: '등화도시' }, '민진의 아버지', '울퉁불퉁산길', '원작: 등화 체육관 관장(아버지)을 이긴 뒤'),
  hm('fly', { stage: '119번도로' }, '봄이', '119번도로', '원작: 봄이와 승부한 뒤'),
  hm('dive', { town: '이끼시티' }, '성호', '여울의 동굴', '원작: 이끼 체육관을 이긴 뒤'),
  hm('waterfall', { town: '루네시티' }, '체육관 관장 윤진', '각성의 사당', '원작: 루네 체육관을 이긴 뒤'),
]

// 알로라 (썬·문 / 울트라썬·울트라문 같음). 비전머신이 없고 포켓라이드가 그 일을 함. 출처: serebii.net (SM·USUM Poké Ride, Fishing)
const ALOLA: KeyItemGift[] = [
  { item: 'ride-tauros', town: '릴리마을', npc: '섬의 왕 할라', gate: '3번도로', note: '원작: 할라의 큰 시련을 끝낸 뒤' },
  { item: 'ride-lapras', stage: '잔잔한물가언덕', npc: '캡틴 수련', gate: '잔잔한물가언덕' },
  { item: 'super-rod', stage: '잔잔한물가언덕', npc: '캡틴 수련', gate: '잔잔한물가언덕', note: '원작의 낚싯대는 한 종류뿐이라 이 게임에서는 대단한낚싯대로 받음 · 원작: 시련을 끝낸 뒤' },
  { item: 'ride-charizard', stage: '벨라화산공원', npc: '캡틴 키아웨', gate: '벨라화산공원', note: '원작: 시련을 끝낸 뒤' },
  { item: 'ride-machamp', stage: '포니옛길', npc: '하푸우의 할머니', gate: '포니옛길' },
]

// 레츠고. 낚싯대·자전거·비전머신이 없고 파트너 포켓몬에게 비술을 가르침. 출처: serebii.net (Let's Go Secret Techniques, Pokéarth 의 도시별 도구)
const KANTO_LGPE: KeyItemGift[] = [
  { item: 'secret-cut', town: '갈색시티', npc: 'S.S.안느호 선장', gate: '6번도로', note: '원작: S.S.안느호에서 진우와 승부한 뒤' },
  { item: 'secret-fly', town: '무지개시티', npc: '비술을 쓰는 사람', gate: '7번도로', note: '원작: 로켓단 아지트 사건 뒤' },
  { item: 'secret-surf', town: '연분홍시티', npc: '비술을 쓰는 사람', gate: '15번도로' },
  { item: 'secret-strength', town: '연분홍시티', npc: 'GO파크 원장', gate: '19번도로', note: '원작: 19번도로 모래사장에서 찾은 금틀니를 전해 줌' },
]

// 소드·실드. 낚싯대는 한 종류, 비전머신 대신 로토무자전거와 공중날기택시. 출처: serebii.net (Pokéarth 의 도로별 도구), 포켓몬 위키 "로토무자전거"·"공중날기택시"
const GALAR: KeyItemGift[] = [
  { item: 'super-rod', stage: '2번도로', npc: '호숫가의 낚시꾼', gate: '2번도로', note: '원작의 낚싯대는 한 종류뿐이라 이 게임에서는 대단한낚싯대로 받음' },
  { item: 'flying-taxi', town: '엔진시티', npc: '엔진스타디움의 택시 기사', gate: '엔진시티', note: '원작: 체육관 챌린지 개회식을 마친 뒤' },
  { item: 'bicycle', stage: '5번도로', npc: '다리 위에서 도와준 사람', gate: '5번도로', note: '원작: 로토무자전거. 옐단을 이긴 뒤' },
  { item: 'rotom-aqua', stage: '9번도로', npc: '옐단에게서 구해 준 사람', gate: '9번도로', note: '원작: 로토무자전거가 물 위도 달리게 됨' },
]

export const KEY_ITEM_GIFTS: Record<string, KeyItemGift[]> = {
  'kanto-rby': KANTO,
  'kanto-frlg': KANTO_FRLG,
  'johto-gs': JOHTO(false),
  'johto-c': JOHTO(false),
  'johto-hgss': JOHTO(true),
  'hoenn-rs': HOENN,
  'hoenn-e': HOENN,
  'sinnoh-dp': SINNOH('dp'),
  'sinnoh-pt': SINNOH('pt'),
  'sinnoh-bdsp': SINNOH('bdsp'),
  'unova-bw': UNOVA_BW,
  'unova-b2w2': UNOVA_B2W2,
  'kalos-xy': KALOS_XY,
  'hoenn-oras': HOENN_ORAS,
  'alola-sm': ALOLA,
  'alola-usum': ALOLA,
  'kanto-lgpe': KANTO_LGPE,
  'galar-swsh': GALAR,
}

export const keyItemGiftsOf = (regionKey: string): KeyItemGift[] => KEY_ITEM_GIFTS[regionKey] ?? []
/** 받는 곳 표시 (예: "갈색시티 낚시꾼의 집") */
export const giftPlace = (g: KeyItemGift) => `${g.town ?? g.stage} ${g.npc}`
