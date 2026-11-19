// 낚싯대 받는 곳 (원작 위치). 그곳에 가서 NPC에게 말을 걸면 받음
// - town: 마을 화면의 낚시꾼 집에서 받음 / stage: 그 장소(스테이지)에 있을 때 콘텐츠 목록에서 받음
// - gate: 콘텐츠 목록의 잠금 표시용 ("그곳에 도착했다"고 볼 스테이지 이름)
// 출처: serebii itemdex (Old Rod / Good Rod / Super Rod)
import type { RodId } from './encounters'

export interface RodGift {
  rod: RodId
  /** 받는 마을 (towns.ts 이름) */
  town?: string
  /** 받는 장소 (스테이지의 place) */
  stage?: string
  /** 말을 거는 사람·있는 곳 */
  npc: string
  gate: string
}

const KANTO: RodGift[] = [
  { rod: 'old-rod', town: '갈색시티', npc: '낚시꾼의 집', gate: '6번도로' },
  { rod: 'good-rod', town: '연분홍시티', npc: '낚시꾼의 집', gate: '15번도로' },
  { rod: 'super-rod', stage: '12번도로', npc: '낚시꾼의 집', gate: '12번도로' },
]
const JOHTO: RodGift[] = [
  { rod: 'old-rod', stage: '32번도로', npc: '포켓몬센터의 낚시꾼', gate: '32번도로' },
  { rod: 'good-rod', town: '담청시티', npc: '낚시꾼의 집', gate: '39번도로' },
  { rod: 'super-rod', stage: '12번도로', npc: '낚시꾼의 집', gate: '12번도로' },
]
const HOENN: RodGift[] = [
  { rod: 'old-rod', town: '무로마을', npc: '낚시꾼', gate: '106번수로' },
  { rod: 'good-rod', stage: '118번도로', npc: '낚시꾼', gate: '118번도로' },
  { rod: 'super-rod', town: '이끼시티', npc: '낚시꾼의 집', gate: '124번수로' },
]
const SINNOH = (bdsp: boolean): RodGift[] => [
  { rod: 'old-rod', town: '축복시티', npc: '낚시꾼', gate: '203번도로' },
  bdsp
    ? { rod: 'good-rod', stage: '209번도로', npc: '낚시꾼', gate: '209번도로' }
    : { rod: 'good-rod', town: '연고시티', npc: '낚시꾼', gate: '209번도로' },
  { rod: 'super-rod', town: '배틀에리어', npc: '낚시꾼', gate: '225번도로' },
]

export const ROD_GIFTS: Record<string, RodGift[]> = {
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
}

export const rodGiftsOf = (regionKey: string): RodGift[] => ROD_GIFTS[regionKey] ?? []
/** 받는 곳 표시 (예: "갈색시티 낚시꾼의 집") */
export const rodGiftPlace = (g: RodGift) => `${g.town ?? g.stage} ${g.npc}`
