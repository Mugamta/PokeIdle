// 콘텐츠로 얻는 포켓몬(전설·선물·화석 등)에 쓰는 데이터: 환상의 포켓몬 목록, 게임코너 코인, 지하통로 광석 캐기
import type { GetHow } from './contents'

/** 환상의 포켓몬 (원작은 배포 이벤트 전용). 지방도감 완성 조건에서 뺌 */
export const MYTHICALS: ReadonlySet<string> = new Set([
  'mew', 'celebi', 'jirachi', 'deoxys-normal', 'phione', 'manaphy', 'darkrai', 'shaymin-land', 'arceus',
  'victini', 'keldeo-ordinary', 'meloetta-aria', 'genesect',
  'diancie', 'hoopa', 'volcanion',
  'magearna', 'marshadow', 'zeraora', 'meltan', 'melmetal',
  'zarude',
])

/** 1~8세대 전설·환상의 포켓몬(울트라비스트 포함) 전국도감 번호 (배틀타워에 나오지 않음) */
const LEGEND_RANGES: [number, number][] = [
  [144, 146], [150, 151], [243, 245], [249, 251], [377, 386], [480, 494], [638, 649], [716, 721],
  [772, 773], [785, 809], [888, 898],
]
export const isLegendNum = (num: number): boolean => LEGEND_RANGES.some(([a, b]) => num >= a && num <= b)

/** 떠돌이 포켓몬이 야생 조우 대신 나타날 확률 (한 번 조우할 때마다) */
export const ROAM_RATE = 0.02
/** 쓰러뜨린 특별 포켓몬이 다시 나타날 때까지 */
export const SPECIAL_WAIT_MS = 10 * 60_000

/** 꿀나무에 꿀을 바른 뒤 포켓몬이 모여들 때까지 (원작 6시간) */
export const HONEY_WAIT_MS = 10 * 60_000
/** 꿀나무에 모인 포켓몬 고르기 */
export function rollHoney<T extends { rate?: number }>(mons: T[]): T {
  let r = Math.random() * mons.reduce((a, m) => a + (m.rate ?? 0), 0)
  return mons.find((m) => (r -= m.rate ?? 0) < 0) ?? mons[0]!
}

/** 얻는 방법별 버튼·완료 표시 */
export const GET_LABEL: Record<GetHow, { act: string; done: string }> = {
  battle: { act: '도전', done: '잡음' },
  roam: { act: '보기', done: '잡음' },
  gift: { act: '받기', done: '받음' },
  prize: { act: '교환소', done: '' },
  trade: { act: '교환', done: '교환함' },
  fossil: { act: '받기', done: '받음' },
  restore: { act: '복원', done: '' },
  honey: { act: '보기', done: '' },
}

/** 화석 도구 (포켓몬으로 복원하는 데 쓰므로 팔 수 없음) */
export const FOSSIL_ITEMS: ReadonlySet<string> = new Set([
  'helix-fossil', 'dome-fossil', 'old-amber', 'root-fossil', 'claw-fossil', 'skull-fossil', 'armor-fossil', 'cover-fossil', 'plume-fossil',
  'jaw-fossil', 'sail-fossil',
  'fossilized-bird', 'fossilized-fish', 'fossilized-drake', 'fossilized-dino',
])

/** 게임코너에서 파는 코인 [개수, 가격] (원작 가격) */
export const COIN_PACKS: [number, number][] = [
  [50, 1000],
  [500, 10_000],
]

/** 지하통로 광석 캐기: 한 번 캔 뒤 다시 캘 수 있을 때까지 */
export const DIG_WAIT_MS = 5 * 60_000
/** 한 번에 캐는 개수 */
export const DIG_COUNT = 4
/** 지하통로에서 나오는 것 [아이템, 비중] (원작에서 캘 수 있는 것 중 이 게임에서 쓸모가 있는 것) */
export const DIG_TABLE: [string, number][] = [
  ['red-shard', 16], ['blue-shard', 16], ['yellow-shard', 16], ['green-shard', 16],
  ['heart-scale', 8], ['hard-stone', 5], ['revive', 5], ['oval-stone', 2], ['max-revive', 1],
  ['fire-stone', 2], ['water-stone', 2], ['leaf-stone', 2], ['thunder-stone', 2], ['moon-stone', 2], ['sun-stone', 2],
  ['star-piece', 1], ['rare-bone', 1],
  ['skull-fossil', 1], ['armor-fossil', 1],
  ['helix-fossil', 0.5], ['dome-fossil', 0.5], ['old-amber', 0.5], ['root-fossil', 0.5], ['claw-fossil', 0.5],
]
export function rollDig(): string {
  let r = Math.random() * DIG_TABLE.reduce((a, [, w]) => a + w, 0)
  return (DIG_TABLE.find(([, w]) => (r -= w) < 0) ?? DIG_TABLE[0]!)[0]
}
