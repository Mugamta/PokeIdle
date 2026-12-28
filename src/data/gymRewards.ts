// 관장을 처음 이겼을 때 받는 기술머신 (원작 보상 기술).
// 이 게임의 기술머신 아이템(최신 작품 번호)에 그 기술이 없으면 주지 않음: 참기, 거품광선, 메가드레인, 사이코웨이브, 물의파동, 전격파,
//   진흙뿌리기, 연속자르기, 폭발펀치, 용의숨결, 날개쉬기, 제비반환, 벌레의저항, 드래곤테일 등 (기술머신 아이템이 생기면 자동으로 주게 됨)
import { dexData } from './dex'
import { isMachine, isRecord } from './items'

/** 지방 key → 관장 id (엔딩 후 관동 관장은 'kanto-' 를 붙임) → 기술 */
const REWARDS: Record<string, Record<string, string>> = {
  'kanto-rby': {
    brock: 'bide', misty: 'bubble-beam', 'lt-surge': 'thunderbolt', erika: 'mega-drain',
    koga: 'toxic', sabrina: 'psywave', blaine: 'fire-blast', giovanni: 'fissure',
  },
  'kanto-frlg': {
    brock: 'rock-tomb', misty: 'water-pulse', 'lt-surge': 'shock-wave', erika: 'giga-drain',
    koga: 'toxic', sabrina: 'calm-mind', blaine: 'fire-blast', giovanni: 'earthquake',
  },
  'kanto-lgpe': {
    brock: 'headbutt', misty: 'scald', 'lt-surge': 'thunderbolt', erika: 'mega-drain',
    koga: 'toxic', sabrina: 'calm-mind', blaine: 'fire-blast', giovanni: 'earthquake',
  },
  'johto-gs': {
    falkner: 'mud-slap', bugsy: 'fury-cutter', whitney: 'attract', morty: 'shadow-ball', chuck: 'dynamic-punch',
    jasmine: 'iron-tail', pryce: 'icy-wind', clair: 'dragon-breath', 'kanto-erika': 'giga-drain', 'kanto-janine': 'toxic',
  },
  'johto-hgss': {
    falkner: 'roost', bugsy: 'u-turn', whitney: 'attract', morty: 'shadow-ball', chuck: 'focus-punch',
    jasmine: 'iron-tail', pryce: 'hail', clair: 'dragon-pulse',
    'kanto-brock': 'rock-slide', 'kanto-misty': 'water-pulse', 'kanto-lt-surge': 'shock-wave', 'kanto-erika': 'giga-drain',
    'kanto-janine': 'poison-jab', 'kanto-sabrina': 'skill-swap', 'kanto-blaine': 'overheat', 'kanto-blue': 'trick-room',
  },
  'hoenn-rs': {
    roxanne: 'rock-tomb', brawly: 'bulk-up', wattson: 'shock-wave', flannery: 'overheat',
    norman: 'facade', winona: 'aerial-ace', 'tate-and-liza': 'calm-mind', wallace: 'water-pulse', juan: 'water-pulse',
  },
  'sinnoh-dp': {
    roark: 'stealth-rock', gardenia: 'grass-knot', maylene: 'drain-punch', wake: 'brine',
    fantina: 'shadow-claw', byron: 'flash-cannon', candice: 'avalanche', volkner: 'charge-beam',
  },
  // 5세대부터: 원작 보상 (기술머신)
  'unova-bw': {
    striaton: 'work-up', lenora: 'retaliate', burgh: 'struggle-bug', elesa: 'volt-switch',
    clay: 'bulldoze', skyla: 'acrobatics', brycen: 'frost-breath', opelucid: 'dragon-tail',
  },
  'unova-b2w2': {
    cheren: 'work-up', roxie: 'venoshock', burgh: 'struggle-bug', elesa: 'volt-switch',
    clay: 'bulldoze', skyla: 'acrobatics', opelucid: 'dragon-tail', marlon: 'scald',
  },
  'kalos-xy': {
    viola: 'infestation', grant: 'rock-tomb', korrina: 'power-up-punch', ramos: 'grass-knot',
    clemont: 'thunderbolt', valerie: 'dazzling-gleam', olympia: 'calm-mind', wulfric: 'ice-beam',
  },
  // 윤진은 원작처럼 비전머신 폭포오르기를 줌 (루네시티에서도 받을 수 있음: keyItemGifts.ts)
  'hoenn-oras': {
    roxanne: 'rock-tomb', brawly: 'bulk-up', wattson: 'volt-switch', flannery: 'overheat',
    norman: 'retaliate', winona: 'roost', 'tate-and-liza': 'calm-mind', wallace: 'waterfall',
  },
  'galar-swsh': {
    milo: 'magical-leaf', nessa: 'whirlpool', kabu: 'will-o-wisp', 'stow-on-side': 'revenge',
    opal: 'draining-kiss', circhester: 'rock-tomb', piers: 'snarl', raihan: 'breaking-swipe',
  },
}
// 실드: 어니언·멜론의 보상만 다름
REWARDS['galar-swsh:shield'] = { ...REWARDS['galar-swsh'], 'stow-on-side': 'hex', circhester: 'icy-wind' }
/** 기술머신이 아닌 보상: 지방 key → 관장 id → 아이템 (알로라지방의 시련에서 받는 Z크리스탈) */
const ITEM_REWARDS: Record<string, Record<string, string>> = {
  'alola-sm': {
    ilima: 'normalium', hala: 'fightinium', lana: 'waterium', kiawe: 'firium', mallow: 'grassium', olivia: 'rockium',
    sophocles: 'electrium', acerola: 'ghostium', nanu: 'darkinium', hapu: 'groundium', 'vast-poni': 'dragonium',
  },
}
ITEM_REWARDS['alola-usum'] = { ...ITEM_REWARDS['alola-sm'], mina: 'fairium' }
REWARDS['johto-c'] = REWARDS['johto-gs']!
REWARDS['hoenn-e'] = REWARDS['hoenn-rs']!
REWARDS['sinnoh-pt'] = REWARDS['sinnoh-dp']!

/** 그 기술의 기술머신 아이템 (소모되지 않는 기술머신 우선) */
export function machineOfMove(move: string): string | undefined {
  const ids = Object.entries(dexData.value?.items ?? {}).flatMap(([id, it]) => (isMachine(id) && it.move === move ? [id] : []))
  return ids.find((id) => !isRecord(id)) ?? ids[0]
}

/** 관장의 보상 기술 (데이터가 없으면 undefined). listId = 버전별 체육관 목록 */
export const gymRewardMove = (regionKey: string, gym: { id: string; postgame?: boolean }, listId: string = regionKey): string | undefined =>
  (REWARDS[listId] ?? REWARDS[regionKey])?.[`${gym.postgame ? 'kanto-' : ''}${gym.id}`]

/** 관장의 보상 아이템: 기술머신 (이 게임에 그 기술머신이 없으면 undefined) 또는 Z크리스탈 */
export function gymRewardItem(regionKey: string, gym: { id: string; postgame?: boolean }, listId: string = regionKey): string | undefined {
  const z = ITEM_REWARDS[regionKey]?.[gym.id]
  if (z) return dexData.value?.items[`${z}-z--held`] ? `${z}-z--held` : undefined
  const move = gymRewardMove(regionKey, gym, listId)
  return move ? machineOfMove(move) : undefined
}
