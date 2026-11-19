// 중요한 도구(낚싯대·자전거) 받는 곳 (원작 위치). 그곳에 가서 NPC에게 말을 걸면 받음. 받은 도구는 모든 지방 공용
// - town: 마을 화면의 NPC 건물에서 받음 / stage: 그 장소(스테이지)에 있을 때 콘텐츠 목록에서 받음
// - gate: 이 스테이지에 도착한 적이 있어야 받을 수 있음 (원작의 선행 조건 대신. 콘텐츠 목록의 잠금 표시에도 씀)
// 출처: serebii itemdex (Old Rod / Good Rod / Super Rod / Bicycle / Rotom Bike), X·Y·오메가루비·알파사파이어 자전거는 Bulbapedia (Bicycle Shop)
// 자전거를 주지 않는 작품: 썬·문·울트라썬·울트라문(라이드기어), 레츠고(없음), 스칼렛·바이올렛(코라이돈·미라이돈), 레전드 아르세우스
import type { RodId } from './encounters'

export type KeyItemId = RodId | 'bicycle'

export const KEY_ITEM_KO: Record<KeyItemId, string> = {
  'old-rod': '낡은낚싯대',
  'good-rod': '좋은낚싯대',
  'super-rod': '대단한낚싯대',
  bicycle: '자전거',
}

export interface KeyItemGift {
  item: KeyItemId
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

export const isRodGift = (g: KeyItemGift): g is KeyItemGift & { item: RodId } => g.item !== 'bicycle'

const KANTO: KeyItemGift[] = [
  { item: 'bicycle', town: '블루시티', npc: '자전거가게', gate: '6번도로', note: '원작: 갈색시티 포켓몬 팬클럽의 자전거 교환권 필요' },
  { item: 'old-rod', town: '갈색시티', npc: '낚시꾼의 집', gate: '6번도로' },
  { item: 'good-rod', town: '연분홍시티', npc: '낚시꾼의 집', gate: '15번도로' },
  { item: 'super-rod', stage: '12번도로', npc: '낚시꾼의 집', gate: '12번도로' },
]
const JOHTO: KeyItemGift[] = [
  { item: 'old-rod', stage: '32번도로', npc: '포켓몬센터의 낚시꾼', gate: '32번도로' },
  { item: 'bicycle', town: '금빛시티', npc: '자전거가게', gate: '34번도로' },
  { item: 'good-rod', town: '담청시티', npc: '낚시꾼의 집', gate: '39번도로' },
  { item: 'super-rod', stage: '12번도로', npc: '낚시꾼의 집', gate: '12번도로' },
]
const HOENN: KeyItemGift[] = [
  { item: 'old-rod', town: '무로마을', npc: '낚시꾼', gate: '106번수로' },
  { item: 'bicycle', town: '보라시티', npc: '자전거가게', gate: '110번도로', note: '원작: 마하자전거·곡예자전거 중 하나' },
  { item: 'good-rod', stage: '118번도로', npc: '낚시꾼', gate: '118번도로' },
  { item: 'super-rod', town: '이끼시티', npc: '낚시꾼의 집', gate: '124번수로' },
]
const SINNOH = (bdsp: boolean): KeyItemGift[] => [
  { item: 'old-rod', town: '축복시티', npc: '낚시꾼', gate: '203번도로' },
  { item: 'bicycle', town: '영원시티', npc: '자전거가게', gate: '206번도로', note: '원작: 갤럭시단 영원빌딩 사건 뒤' },
  bdsp
    ? { item: 'good-rod', stage: '209번도로', npc: '낚시꾼', gate: '209번도로' }
    : { item: 'good-rod', town: '연고시티', npc: '낚시꾼', gate: '209번도로' },
  { item: 'super-rod', town: '배틀에리어', npc: '낚시꾼', gate: '225번도로' },
]

// 5세대 이후: 출현 데이터가 없어 낚싯대는 쓸 곳이 없으므로 자전거만
const bike = (town: string, gate: string, note?: string): KeyItemGift => ({ item: 'bicycle', town, npc: '자전거가게', gate, ...(note && { note }) })

export const KEY_ITEM_GIFTS: Record<string, KeyItemGift[]> = {
  'kanto-rby': KANTO,
  'kanto-frlg': KANTO,
  'johto-gs': JOHTO,
  'johto-c': JOHTO,
  'johto-hgss': JOHTO,
  'hoenn-rs': HOENN,
  'hoenn-e': HOENN,
  'sinnoh-dp': SINNOH(false),
  'sinnoh-pt': SINNOH(false),
  'sinnoh-bdsp': SINNOH(true),
  'unova-bw': [bike('뇌문시티', '4번도로')],
  'unova-b2w2': [bike('구름시티', '바람개비숲')],
  'kalos-xy': [bike('삼채시티', '8번도로', '원작: 초록·노랑 중 색을 고름')],
  'hoenn-oras': [bike('보라시티', '110번도로', '원작: 마하자전거·곡예자전거 중 하나 (부탁 세 가지를 들어주면 나머지도)')],
  'galar-swsh': [
    { item: 'bicycle', stage: '5번도로', npc: '다리 위에서 도와준 사람', gate: '5번도로', note: '원작: 로토무자전거 (9번도로에서 물 위를 달리게 개조)' },
  ],
}

export const keyItemGiftsOf = (regionKey: string): KeyItemGift[] => KEY_ITEM_GIFTS[regionKey] ?? []
/** 받는 곳 표시 (예: "갈색시티 낚시꾼의 집") */
export const giftPlace = (g: KeyItemGift) => `${g.town ?? g.stage} ${g.npc}`
