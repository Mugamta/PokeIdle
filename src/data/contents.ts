// 지방별 콘텐츠: 야생 포켓몬 필드(스테이지)는 아니지만 가야 하는 곳·퀘스트라인·특별한 콘텐츠 목록
// (체육관, 스토리 이벤트, 중요한 도구, 선물·교환 포켓몬, 화석, 특별 포켓몬, 전설·환상, 기술 가르침, 배틀시설, 미니게임)
// "준비 중"인 것은 목록만 있음 (내용은 나중에 채움)
// - need: 진행 방식. visit = 가기만 하면 됨, gimmick = 도구·조건·퍼즐이 필요, special = 별도 콘텐츠(시설·미니게임·배틀 등)
// - gate: "그곳에 도착했다"고 볼 스테이지 이름 (stages.ts 의 이름 또는 나누기 전 이름). 가 본 적 있으면 열림
// - ready: 게임에서 이용할 수 있음. 없으면 "준비 중"
// - get: 이 콘텐츠에서 얻는 포켓몬 (전설·선물·화석·경품·교환). 출현 데이터가 있어 플레이할 수 있는 지방에서만 이용 가능
//   레벨은 원작 기준 (PokeAPI 조우 데이터의 static·gift, 없는 것은 원작 공략 기준)
// - quest: 스토리 이벤트·중요한 도구. 한 번 해결하면 지금 난이도에 완료 기록이 남고, 다른 콘텐츠의 조건(cond.quest)이 됨
//   트레이너와 싸우는 것(battle)의 상대는 story.json (scripts/build-story.mjs). from: 다른 이벤트를 해결하면 얻는 도구
//   보상은 원작에서 그때 받는 것 중 이 게임에 있는 아이템 (출처: 1~4세대 Bulbapedia, 5세대부터 serebii.net)
// - wild: 스테이지의 야생 출현으로 만나는 것 (안내용)
// - 기술 가르침은 tutors.ts, 낚싯대·자전거·비전머신은 keyItemGifts.ts 에서 자동으로 만듦
// 공식 한국어 표기·장소를 확인하지 못한 것에는 `// 확인필요`
import { giftName, giftPlace, keyItemGiftsOf, type KeyItemGift } from './keyItemGifts'
import { tutorCostText, tutorPlacesOf } from './tutors'
import type { FieldMove } from './fieldGates'
import { josa, type Stages } from '../core/battle'
import { REGIONS } from './stages'

export type ContentKind = 'gym' | 'event' | 'item' | 'gift' | 'fossil' | 'special' | 'legend' | 'tutor' | 'facility' | 'minigame'
export const CONTENT_KIND_LABEL: Record<ContentKind, string> = {
  gym: '체육관',
  event: '이벤트',
  item: '중요한 도구',
  gift: '선물·교환',
  fossil: '화석',
  special: '특별 포켓몬',
  legend: '전설·환상',
  tutor: '기술 가르침',
  facility: '배틀시설',
  minigame: '미니게임',
}
/** 표시 순서 */
export const CONTENT_KINDS = Object.keys(CONTENT_KIND_LABEL) as ContentKind[]

export type ContentNeed = 'visit' | 'gimmick' | 'special'
export const CONTENT_NEED_LABEL: Record<ContentNeed, string> = { visit: '방문', gimmick: '기믹', special: '특수' }

/**
 * 포켓몬을 얻는 방법
 * - battle: 그곳에 가서 한 마리와 싸워 잡음 / roam: 열리면 그 지방 야생에서 가끔 나타남 (떠돌이)
 * - gift: 바로 받음 / prize: 게임코너 경품 (코인, 몇 번이든) / trade: 파티의 포켓몬과 교환
 * - fossil: 화석(도구)을 받음 / restore: 가진 화석을 포켓몬으로 복원
 * - honey: 꿀나무에 꿀을 바르고 기다리면 한 마리가 모여듦 (rate 확률로 하나, 몇 번이든)
 */
export type GetHow = 'battle' | 'roam' | 'gift' | 'prize' | 'trade' | 'fossil' | 'restore' | 'honey'
export interface ContentMon {
  p: string
  /** 레벨 (교환은 건네준 포켓몬의 레벨을 따르므로 0) */
  lv: number
  /** 레벨이 정해져 있지 않으면 lv ~ lvMax */
  lvMax?: number
  /** 꿀나무: 나올 확률 (%) */
  rate?: number
  /** 경품 코인 */
  coin?: number
  /** 교환: 건네줄 포켓몬 */
  give?: string
  /** 화석: 도구 id */
  item?: string
  /** 화석: 함께 필요한 두 번째 도구 (가라르지방의 화석은 두 개를 합쳐 복원함) */
  item2?: string
  /** 거다이맥스할 수 있음 (선물·교환). 싸우는 포켓몬이면 거다이맥스한 채로 나타나고, 잡으면 거다이맥스할 수 있음 */
  gmax?: true
  /** 전투를 시작할 때 이미 올라 있는 능력 랭크 (울트라비스트의 오라) */
  boost?: Stages
  /** 선물: 이미 배우고 있는 특별한 기술 (파도타기 피카츄) */
  moves?: string[]
  /** 선물: 정해진 개체값 (여섯 능력 모두. 레츠고의 파트너) */
  iv?: number
}
/** 도착 조건(gate) 말고 더 필요한 것 */
export interface ContentCond {
  /** 그 지방 포켓몬 리그 제패 */
  league?: true
  /** 그 지방에서 받은 배지 수 */
  badges?: number
  /** 지방도감 완성 (환상의 포켓몬 제외) */
  dex?: true
  /** 도감에 잡은 기록이 있어야 하는 포켓몬 */
  caught?: string[]
  /** 요일 (0 = 일요일) */
  weekday?: number
  night?: true
  /** 파티 포켓몬 중 하나가 알아야 하는 비전 기술 */
  move?: FieldMove
  /** 먼저 해결해야 하는 이벤트·도구 (같은 지방의 ContentQuest.id) */
  quest?: string[]
  /** 낚싯대 (아무거나) */
  rod?: true
}
export interface ContentGet {
  /** 저장에 쓰는 id (지방 안에서 겹치지 않음. 저장 데이터가 깨지므로 바꾸지 말 것) */
  id: string
  how: GetHow
  mons: ContentMon[]
  /** 하나만 고름. 나머지는 그 지방 리그를 제패한 뒤에 받을 수 있음 */
  pick?: true
  /** 무엇이 나올지 모름 (한 번만) */
  random?: true
  /** 몇 번이든 다시 나타남 (교환이면 몇 번이든 교환) */
  repeat?: true
  cond?: ContentCond
  /** 가격 (원) */
  money?: number
  /** 물가에서 싸움: gate 와 같은 장소에서 이름에 이 글자가 있는 수상 스테이지로 감 */
  water?: string
}

/** 스토리 이벤트·중요한 도구: 한 번 해결하면 지금 난이도에 완료 기록이 남음 */
export interface ContentQuest {
  /** 저장에 쓰는 id (지방 안에서 겹치지 않음. 저장 데이터가 깨지므로 바꾸지 말 것) */
  id: string
  /** 해결했을 때 나오는 글 */
  text: string
  /** 트레이너와 싸워 이겨야 함 (상대는 story.ts) */
  battle?: true
  /** 처음 해결했을 때 받는 것 [아이템 id 또는 'move:기술 id' (그 기술의 기술머신), 개수] */
  reward?: [string, number][]
  cond?: ContentCond
}

export interface Content {
  kind: ContentKind
  need: ContentNeed
  name: string
  /** 있는 곳 */
  place: string
  gate: string
  desc: string
  ready?: boolean
  /** 중요한 도구 받는 곳 (그곳에 가면 받을 수 있음) */
  gift?: KeyItemGift
  /** 얻는 포켓몬 */
  get?: ContentGet
  /** 스토리 이벤트·중요한 도구 */
  quest?: ContentQuest
  /** 이 이벤트(ContentQuest.id)를 해결하면 얻는 도구 */
  from?: string
  /** 스테이지의 야생 출현으로 만남 */
  wild?: true
  /** 배틀타워 (연승하면 BP) */
  tower?: true
  /** 지하통로 광석 캐기 */
  dig?: true
}

const c = (kind: ContentKind, need: ContentNeed, name: string, place: string, gate: string, desc = ''): Content => ({
  kind,
  need,
  name,
  place,
  gate,
  desc,
})
/** 콘텐츠에 얻는 포켓몬을 붙임. mons = { 포켓몬: 레벨 } */
const get = (ct: Content, id: string, how: GetHow, mons: Record<string, number> | ContentMon[], more: Partial<ContentGet> = {}): Content => ({
  ...ct,
  get: { id, how, mons: Array.isArray(mons) ? mons : Object.entries(mons).map(([p, lv]) => ({ p, lv })), ...more },
})
type QuestMore = Omit<ContentQuest, 'id' | 'text' | 'battle'>
/** 싸우지 않는 이벤트·받는 도구 */
const quest = (ct: Content, id: string, text: string, more: QuestMore = {}): Content => ({ ...ct, quest: { id, text, ...more } })
/** 트레이너와 싸우는 이벤트 */
const duel = (ct: Content, id: string, text: string, more: QuestMore = {}): Content => ({ ...ct, quest: { id, text, battle: true, ...more } })
/** 이벤트를 해결하면 얻는 도구 */
const from = (ct: Content, id: string): Content => ({ ...ct, from: id })
/** 스테이지의 야생 출현으로 만나는 포켓몬 */
const wild = (ct: Content): Content => ({ ...ct, wild: true })
/** 라이벌과의 승부 */
const rival = (name: string, at: string, gate: string, id: string, text: string, cond?: ContentCond, reward?: ContentQuest['reward']): Content =>
  duel(c('event', 'special', `라이벌 ${name} (${at})`, at, gate), id, text, { ...(cond && { cond }), ...(reward && { reward }) })
/** 화석: { 포켓몬: 도구 } */
const fossils = (lv: number, items: Record<string, string>): ContentMon[] => Object.entries(items).map(([p, item]) => ({ p, lv, item }))
/** 화석 도구 목록 (한 개 또는 두 개) */
export const fossilsOf = (m: Pick<ContentMon, 'item' | 'item2'>): string[] => [m.item, m.item2].filter((x): x is string => !!x)
/** 게임 내 교환: { 받는 포켓몬: 주는 포켓몬 } */
const trades = (list: Record<string, string>): ContentMon[] => Object.entries(list).map(([p, give]) => ({ p, lv: 0, give }))
/** 게임코너 경품: { 포켓몬: [레벨, 코인] } */
const prizes = (list: Record<string, [number, number]>): ContentMon[] => Object.entries(list).map(([p, [lv, coin]]) => ({ p, lv, coin }))
/** 빈티나가 숨어 있는 정해진 칸에서 낚시: 원작은 그 칸을 찾아야 하고, 찾으면 절반이 빈티나 */
const feebas = (place: string, gate: string, water: string, lv: number, lvMax: number, desc: string): Content =>
  get(c('special', 'gimmick', '빈티나 낚시', place, gate, desc), 'feebas', 'battle', [{ p: 'feebas', lv, lvMax }], { repeat: true, water, cond: { rod: true } })
/**
 * 꿀나무: 원작의 조우표(그룹 A 흔함·B 드묾)를 섞은 확률.
 * 원작은 A 70% · B 20% · 허탕 10% (먹고자 나무 네 그루만 먹고자 1%) → 허탕 없이 A 75% · B 20% · 먹고자 5%
 */
const honeyMons = (a: Record<string, number>, b: Record<string, number>): ContentMon[] => {
  const rate: Record<string, number> = { munchlax: 5 }
  for (const [table, share] of [[a, 0.75], [b, 0.2]] as const) for (const [p, r] of Object.entries(table)) rate[p] = (rate[p] ?? 0) + r * share
  return Object.entries(rate).sort((x, y) => y[1] - x[1]).map(([p, r]) => ({ p, lv: 5, lvMax: 15, rate: r }))
}
/** 배틀타워: 7연승 세트마다 BP */
const tower = (ct: Content): Content => ({ ...ct, tower: true })
/** 환상의 포켓몬: 원작은 배포 이벤트 전용이라, 대신 리그 제패 + 지방도감 완성 */
const MYTH = { cond: { league: true, dex: true } } satisfies Partial<ContentGet>

// ======================= 관동 =======================
type KantoVer = 'rby' | 'frlg'
const KANTO_GYMS: Content[] = [
  c('gym', 'special', '회색 체육관 (웅)', '회색시티', '상록숲', '바위 타입'),
  c('gym', 'special', '블루 체육관 (이슬)', '블루시티', '4번도로', '물 타입'),
  c('gym', 'special', '갈색 체육관 (마티스)', '갈색시티', '6번도로', '전기 타입 · 쓰레기통 스위치 퍼즐'),
  c('gym', 'special', '무지개 체육관 (민화)', '무지개시티', '7번도로', '풀 타입'),
  c('gym', 'special', '연분홍 체육관 (독수)', '연분홍시티', '15번도로', '독 타입 · 보이지 않는 벽'),
  c('gym', 'special', '노랑 체육관 (초련)', '노랑시티', '8번도로', '에스퍼 타입 · 워프 패널'),
  c('gym', 'special', '홍련 체육관 (강연)', '홍련섬', '포켓몬저택', '불꽃 타입 · 퀴즈 · 포켓몬저택의 비밀열쇠 필요'),
  c('gym', 'special', '상록 체육관 (비주기)', '상록시티', '1번도로', '땅 타입 · 배지 7개 필요'),
]
const KANTO_STORY = (v: KantoVer): Content[] => {
  const green = (...a: [string, string, string, string, ContentCond?]) => rival('그린', ...a)
  return [
    green('태초마을', '1번도로', 'rival-1', '첫 승부에서 이겼다! 그린은 더 강해지겠다며 먼저 길을 떠났다.'),
    quest(c('event', 'visit', '오박사의 소포 배달', '상록시티 프렌들리숍', '1번도로', '소포를 전하면 도감과 몬스터볼을 받음'), 'parcel', '소포를 받은 오박사가 포켓몬도감과 몬스터볼을 건네주었다.', {
      reward: [['poke-ball', 5]],
    }),
    green('22번도로', '22번도로', 'rival-2', '그린은 상록 체육관이 잠겨 있다고 투덜대며 떠났다.'),
    duel(c('event', 'visit', '로켓단 (달맞이산)', '달맞이산', '달맞이산', '화석을 노리는 로켓단'), 'mt-moon', '화석을 캐던 로켓단이 달맞이산에서 달아났다.'),
    green('블루시티', '4번도로', 'rival-3', '그린은 이수재의 이야기를 들려주고 떠났다.'),
    duel(c('event', 'visit', '금구슬다리', '24번도로', '24번도로', '다섯 명을 이기면 상품'), 'nugget-bridge', '다섯 명을 모두 이기고 금구슬을 받았다. 상품을 건넨 남자는 로켓단이었다!', {
      reward: [['nugget', 1]],
    }),
    quest(
      c('event', 'visit', '이수재 돕기', '25번도로 바닷가의 집', '25번도로', '포켓몬과 합체한 이수재를 도와주면 승선티켓'),
      'bill',
      '전송 장치를 움직여 이수재를 원래 모습으로 되돌렸다. 답례로 S.S.안느호의 승선티켓을 받았다.',
    ),
    duel(c('event', 'visit', '블루시티 도둑맞은 집', '블루시티', '4번도로', '로켓단이 훔친 기술머신'), 'cerulean-thief', '집을 턴 로켓단에게서 훔친 기술머신을 되찾았다.', {
      reward: [['move:dig', 1]],
      cond: { quest: ['bill'] },
    }),
    duel(c('event', 'gimmick', 'S.S.안느호 (라이벌 그린)', '갈색시티 항구', '6번도로', '승선티켓 필요 · 배 안에서 그린과 승부'), 'ss-anne', '그린을 이기고 뱃멀미를 하던 선장의 등을 문질러 주었다.', {
      cond: { quest: ['bill'] },
    }),
    duel(c('event', 'gimmick', '로켓단 아지트', '무지개시티 게임코너 지하', '7번도로', '포스터 뒤 스위치 · 엘리베이터열쇠'), 'rocket-hideout', '비주기는 다음을 기약하며 사라졌다. 남겨진 실프스코프를 손에 넣었다.'),
    green('포켓몬타워', '포켓몬타워', 'rival-5', '그린은 포켓몬도감을 채우러 간다며 떠났다.'),
    duel(
      c('event', 'gimmick', '포켓몬타워의 로켓단', '보라타운 포켓몬타워', '포켓몬타워', '텅구리 어미의 유령을 달랜 뒤 · 후지노인 구출'),
      'pokemon-tower',
      '로켓단을 쫓아내고 후지노인을 구했다. 답례로 포켓몬피리를 받았다.',
      { cond: { quest: ['marowak-ghost'] } },
    ),
    ...(v === 'frlg'
      ? [quest(c('item', 'visit', '차', '무지개맨션 할머니', '7번도로'), 'tea', '할머니가 목마른 사람에게 주라며 따뜻한 차를 나누어 주었다.')]
      : []),
    quest(
      c('event', 'gimmick', '노랑시티 경비원', '노랑시티 관문', '7번도로', v === 'frlg' ? '무지개맨션 할머니의 차 필요' : '무지개백화점 옥상 음료 필요'),
      'saffron-guard',
      '목이 마른 경비원에게 마실 것을 건네자 노랑시티로 가는 길을 열어 주었다.',
      v === 'frlg' ? { cond: { quest: ['tea'] } } : {},
    ),
    green('실프주식회사', '8번도로', 'rival-6', '그린은 상록 체육관과 포켓몬리그로 가겠다며 떠났다.', { quest: ['pokemon-tower', 'saffron-guard'] }),
    duel(c('event', 'gimmick', '실프주식회사 해방', '노랑시티 실프주식회사', '8번도로', '카드키 필요 · 워프 패널'), 'silph', '비주기가 물러가고 실프주식회사가 자유를 되찾았다. 사장이 마스터볼을 건네주었다.', {
      reward: [['master-ball', 1]],
      cond: { quest: ['pokemon-tower', 'saffron-guard'] },
    }),
    duel(c('event', 'gimmick', '노랑시티 격투도장', '노랑시티', '8번도로', '사범과 제자들과 연달아 승부'), 'fighting-dojo', '격투도장의 사범을 이겼다. 도장의 포켓몬 중 하나를 골라 받을 수 있다.', {
      cond: { quest: ['saffron-guard'] },
    }),
    quest(c('event', 'gimmick', '포켓몬저택 비밀의열쇠', '홍련섬 포켓몬저택', '포켓몬저택', '석상 스위치로 문을 여닫음'), 'mansion-key', '석상의 스위치로 문을 여닫으며 지하로 내려가 비밀의열쇠를 찾았다.'),
    quest(c('event', 'gimmick', '챔피언로드 바위 퍼즐', '챔피언로드', '챔피언로드', '괴력으로 바위를 스위치 위로'), 'victory-road', '괴력으로 바위를 밀어 스위치를 모두 누르자 막힌 길이 열렸다.', {
      cond: { move: 'strength' },
    }),
    green('포켓몬리그 앞', '23번도로', 'rival-7', '그린은 먼저 포켓몬리그에서 기다리겠다고 했다.', { badges: 8 }),
  ]
}
const KANTO_ITEMS = (v: KantoVer): Content[] => [
  c('item', 'gimmick', '비전머신 플래시', '2번도로 관문 (오박사 조수)', '2번도로', '포켓몬 10종 이상 잡기'),
  from(c('item', 'visit', '승선티켓', '25번도로 이수재', '25번도로'), 'bill'),
  from(c('item', 'gimmick', '실프스코프', '로켓단 아지트', '7번도로'), 'rocket-hideout'),
  from(c('item', 'gimmick', '포켓몬피리', '포켓몬타워 후지노인', '포켓몬타워'), 'pokemon-tower'),
  from(c('item', 'gimmick', '카드키', '실프주식회사', '8번도로'), 'silph'),
  from(c('item', 'gimmick', '비밀의열쇠', '포켓몬저택', '포켓몬저택'), 'mansion-key'),
  ...(v === 'frlg'
    ? [quest(c('item', 'visit', '달리기 신발', '상록시티 (오박사 조수)', '1번도로'), 'running-shoes', '오박사의 조수가 달리기 신발을 전해 주었다.')]
    : []),
]
const KANTO_TRADES: Record<string, string> = {
  'mr-mime': 'abra',
  jynx: 'poliwhirl',
  farfetchd: 'spearow',
  seel: 'ponyta',
  electrode: 'raichu',
  tangela: 'venonat',
  nidorina: 'nidorino',
  'nidoran-f': 'nidoran-m',
}
const KANTO_GIFTS = (v: KantoVer): Content[] => [
  ...(v === 'frlg'
    ? [get(c('gift', 'visit', '이상해씨 / 파이리 / 꼬부기', '태초마을 오박사', '1번도로'), 'starters', 'gift', { bulbasaur: 5, charmander: 5, squirtle: 5 }, { pick: true })]
    : []),
  get(c('gift', 'visit', '잉어킹 판매', '달맞이산 앞 포켓몬센터', '3번도로', '500원에 잉어킹'), 'magikarp', 'gift', { magikarp: 5 }, { money: 500 }),
  get(c('gift', 'visit', '이브이', '무지개맨션 옥상', '7번도로'), 'eevee', 'gift', { eevee: 25 }),
  get(c('gift', 'gimmick', '라프라스', '실프주식회사', '8번도로', '로켓단을 몰아낸 뒤'), 'lapras', 'gift', { lapras: v === 'frlg' ? 25 : 15 }, { cond: { quest: ['silph'] } }),
  get(
    c('gift', 'gimmick', '홍수몬 / 시라소몬', '노랑시티 격투도장', '8번도로', '도장 사범을 이기면 둘 중 하나'),
    'dojo',
    'gift',
    v === 'frlg' ? { hitmonchan: 25, hitmonlee: 25 } : { hitmonchan: 30, hitmonlee: 30 },
    { pick: true, cond: { quest: ['fighting-dojo'] } },
  ),
  get(
    c('gift', 'special', '게임코너 경품 포켓몬', '무지개시티 게임코너', '7번도로', '코인으로 교환'),
    'game-corner',
    'prize',
    prizes({
      abra: [9, 180],
      clefairy: [8, 500],
      ...(v === 'rby' ? { nidorina: [17, 1200], nidorino: [17, 1200] } : {}),
      pinsir: [18, 2500],
      dratini: [18, 2800],
      scyther: [25, 5500],
      porygon: [26, 9999],
    }),
  ),
  get(
    c('gift', 'gimmick', '게임 내 교환', '관동 각지', '2번도로', '파티의 포켓몬을 건네주고 교환'),
    'trades',
    'trade',
    trades({ ...KANTO_TRADES, lickitung: v === 'frlg' ? 'golduck' : 'slowbro' }),
  ),
  ...(v === 'rby'
    ? [
        get(c('gift', 'gimmick', '이상해씨 (피카츄판)', '블루시티', '4번도로', '피카츄 친밀도 필요'), 'bulbasaur', 'gift', { bulbasaur: 10 }),
        get(c('gift', 'visit', '파이리 (피카츄판)', '24번도로', '24번도로'), 'charmander', 'gift', { charmander: 10 }),
        get(c('gift', 'gimmick', '꼬부기 (피카츄판)', '갈색시티', '6번도로', '배지 필요'), 'squirtle', 'gift', { squirtle: 10 }, { cond: { badges: 3 } }),
      ]
    : []),
]
const KANTO_FOSSILS = (v: KantoVer): Content[] => {
  const lv = v === 'rby' ? 30 : 5
  return [
    get(c('fossil', 'gimmick', '조개화석 / 껍질화석', '달맞이산 안쪽', '달맞이산', '둘 중 하나 선택'), 'moon-fossil', 'fossil', fossils(lv, { omanyte: 'helix-fossil', kabuto: 'dome-fossil' }), { pick: true }),
    get(c('fossil', 'gimmick', '비밀의호박', '회색시티 박물관 뒤편', '3번도로', '풀베기 필요'), 'old-amber', 'fossil', fossils(lv, { aerodactyl: 'old-amber' })),
    get(c('fossil', 'visit', '화석 복원', '홍련섬 포켓몬연구소', '포켓몬저택'), 'restore', 'restore', fossils(lv, { omanyte: 'helix-fossil', kabuto: 'dome-fossil', aerodactyl: 'old-amber' })),
  ]
}
const KANTO_SPECIAL = (v: KantoVer): Content[] => [
  get(c('special', 'gimmick', '잠만보 (12번도로)', '12번도로', '12번도로', '포켓몬피리로 깨움'), 'snorlax-12', 'battle', { snorlax: 30 }, { cond: { quest: ['pokemon-tower'] } }),
  get(c('special', 'gimmick', '잠만보 (16번도로)', '16번도로', '16번도로', '포켓몬피리로 깨움'), 'snorlax-16', 'battle', { snorlax: 30 }, { cond: { quest: ['pokemon-tower'] } }),
  get(
    c('special', 'visit', '찌리리공·붐볼 함정', '무인발전소', '무인발전소', '아이템인 척하는 포켓몬'),
    'voltorb-trap',
    'battle',
    v === 'frlg' ? { voltorb: 34, electrode: 34 } : { voltorb: 40, electrode: 43 },
  ),
  duel(
    c('special', 'gimmick', '포켓몬타워 유령 (텅구리 어미)', '포켓몬타워', '포켓몬타워', '실프스코프로 정체를 밝힘 · 잡을 수 없음'),
    'marowak-ghost',
    '유령의 정체는 새끼를 걱정하던 텅구리 어미였다. 어미의 영혼은 편안히 잠들었다.',
    { cond: { quest: ['rocket-hideout'] } },
  ),
]
const KANTO_LEGENDS = (moltres: string): Content[] => [
  get(c('legend', 'gimmick', '프리져', '쌍둥이섬 깊은 곳', '쌍둥이섬', '괴력으로 바위를 떨어뜨려 물살을 막음'), 'articuno', 'battle', { articuno: 50 }),
  get(c('legend', 'visit', '썬더', '무인발전소 안쪽', '무인발전소'), 'zapdos', 'battle', { zapdos: 50 }),
  get(c('legend', 'visit', '파이어', moltres, moltres), 'moltres', 'battle', { moltres: 50 }),
  get(c('legend', 'special', '뮤츠', '블루시티동굴 가장 깊은 곳', '블루시티동굴', '엔딩 후'), 'mewtwo', 'battle', { mewtwo: 70 }, { cond: { league: true } }),
  get(c('legend', 'special', '뮤', '이벤트', '챔피언로드', '원작은 배포 이벤트 전용'), 'mew', 'gift', { mew: 5 }, MYTH),
]
const KANTO_MINIGAMES = (v: KantoVer): Content[] => [
  c('minigame', 'special', '게임코너 (슬롯)', '무지개시티', '7번도로'),
  ...(v === 'rby' ? [c('minigame', 'special', '피카츄 서핑 비치 (피카츄판)', '19번도로 바닷가의 집', '19번도로')] : []),
]

// ======================= 일곱섬 (파이어레드·리프그린) =======================
// 원작: 리그를 제패한 뒤 1섬의 기계에 넣을 루비·사파이어를 찾음
const SEVII: Content[] = [
  quest(c('item', 'visit', '트라이패스', '1섬', '저녁 노을 길', '1섬·2섬·3섬을 오가는 배표'), 'tri-pass', '이수재의 친구 서유석이 1섬·2섬·3섬을 오갈 수 있는 트라이패스를 주었다.'),
  duel(c('event', 'gimmick', '루비 찾기', '횃불산', '횃불산', '엔딩 후 · 로켓단 두 명 · 점자'), 'ruby', '동굴을 파헤치던 로켓단을 물리치고 점자를 풀어 루비를 찾았다.', { cond: { league: true } }),
  duel(c('event', 'gimmick', '칸나와 로켓단', '4섬 얼음폭포 동굴', '얼음폭포 동굴', '칸나를 도와 로켓단을 쫓아냄'), 'icefall', '칸나와 함께 얼음폭포 동굴의 로켓단을 쫓아냈다. 로켓단은 5섬의 창고로 달아났다.', {
    cond: { quest: ['ruby'] },
  }),
  duel(c('event', 'gimmick', '사파이어 찾기 (로켓단 창고)', '5섬', '5섬 공터', '암호 두 개 필요'), 'sapphire', '로켓단 창고의 간부들을 이기고 빼앗긴 사파이어를 되찾았다.', { cond: { quest: ['icefall'] } }),
  quest(c('event', 'visit', '1섬 네트워크 기계', '1섬', '저녁 노을 길', '루비와 사파이어 필요'), 'network', '루비와 사파이어를 끼우자 기계가 빛나며 먼 호연지방과 이어졌다.', {
    cond: { quest: ['ruby', 'sapphire'] },
  }),
  quest(c('event', 'gimmick', '옥포그리 석실', '옥포그리 유적', '옥포그리 유적', '괴력으로 바위를 밀어 석실을 엶 · 안농'), 'tanoby', '계곡입구의 바위를 모두 구멍에 밀어 넣자 멀리서 석실이 열리는 소리가 들렸다.', {
    cond: { move: 'strength' },
  }),
  quest(c('event', 'visit', '길 잃은 아가씨', '돌아올 수 없는 동굴', '돌아올 수 없는 동굴'), 'lost-cave', '동굴에서 길을 잃은 아가씨를 밖으로 데려다주고 럭셔리볼을 받았다.', { reward: [['luxury-ball', 1]] }),
  quest(c('event', 'visit', '열매숲 소녀', '열매숲', '열매숲', '슬리퍼를 따라간 소녀'), 'berry-forest', '겁에 질린 소녀를 2섬의 아버지에게 데려다주고 달의돌을 받았다.', { reward: [['moon-stone', 1]] }),
  get(c('special', 'visit', '슬리퍼', '열매숲', '열매숲', '소녀를 데려간 포켓몬'), 'hypno', 'battle', { hypno: 30 }),
  get(c('gift', 'visit', '토게피 알', '5섬 물의 미로', '물의 미로'), 'togepi-egg', 'gift', { togepi: 5 }),
  get(
    c('legend', 'special', '루기아 / 칠색조 / 테오키스', '배꼽 바위 · 탄생의 섬', '챔피언로드', '원작은 배포 이벤트 전용'),
    'event-islands',
    'battle',
    { lugia: 70, 'ho-oh': 70, 'deoxys-normal': 30 },
    MYTH,
  ),
  c('facility', 'special', '트레이너 타워', '7섬', '계곡입구', '타임어택'),
]
// ======================= 성도 =======================
type JohtoVer = 'gs' | 'c' | 'hgss'
const JOHTO_GYMS: Content[] = [
  c('gym', 'special', '도라지 체육관 (비상)', '도라지시티', '31번도로', '비행 타입'),
  c('gym', 'special', '고동 체육관 (호일)', '고동마을', '33번도로', '벌레 타입'),
  c('gym', 'special', '금빛 체육관 (꼭두)', '금빛시티', '34번도로', '노말 타입'),
  c('gym', 'special', '인주 체육관 (유빈)', '인주시티', '37번도로', '고스트 타입 · 보이지 않는 길'),
  c('gym', 'special', '진청 체육관 (사도)', '진청시티', '41번도로', '격투 타입 · 파도타기 필요'),
  c('gym', 'special', '담청 체육관 (규리)', '담청시티', '39번도로', '강철 타입 · 등대의 아리 치료 후'),
  c('gym', 'special', '황토 체육관 (류옹)', '황토마을', '42번도로', '얼음 타입 · 미끄러지는 얼음 바닥'),
  c('gym', 'special', '검은먹 체육관 (이향)', '검은먹시티', '얼음샛길', '드래곤 타입 · 용의 굴 시험'),
  c('gym', 'special', '갈색 체육관 (마티스)', '갈색시티', '6번도로', '엔딩 후 관동'),
  c('gym', 'special', '노랑 체육관 (초련)', '노랑시티', '5번도로', '엔딩 후 관동'),
  c('gym', 'special', '무지개 체육관 (민화)', '무지개시티', '7번도로', '엔딩 후 관동'),
  c('gym', 'special', '블루 체육관 (이슬)', '블루시티', '24번도로', '엔딩 후 관동 · 이슬이 돌아와야 함'),
  c('gym', 'special', '회색 체육관 (웅)', '회색시티', '3번도로', '엔딩 후 관동'),
  c('gym', 'special', '연분홍 체육관 (도희)', '연분홍시티', '15번도로', '엔딩 후 관동'),
  c('gym', 'special', '쌍둥이섬 체육관 (강연)', '쌍둥이섬', '20번도로', '엔딩 후 관동 · 화산 폭발 후 옮긴 체육관'),
  c('gym', 'special', '상록 체육관 (그린)', '상록시티', '1번도로', '엔딩 후 관동'),
]
const JOHTO_STORY = (v: JohtoVer): Content[] => [
  quest(c('event', 'visit', '포켓몬 할아버지의 알', '30번도로 포켓몬 할아버지의 집', '30번도로', '이상한알을 공박사에게 전달'), 'mystery-egg', '이상한알을 공박사에게 전해 주었다. 조수가 몬스터볼을 나누어 주었다.', {
    reward: [['poke-ball', 5]],
  }),
  rival('실버', '무궁시티', '30번도로', 'rival-1', '공박사의 연구소에서 포켓몬을 훔친 소년이었다. 이름은 실버라고 한다.'),
  duel(c('event', 'gimmick', '모다피의 탑 수련', '도라지시티 모다피의 탑', '모다피의 탑', '꼭대기의 장로'), 'sprout-tower', '장로 청성이 포켓몬과의 마음이 통했다며 수련을 인정해 주었다.'),
  duel(c('event', 'gimmick', '야돈우물 로켓단', '고동마을 야돈우물', '야돈우물', '야돈 꼬리를 자르는 로켓단'), 'slowpoke-well', `야돈의 꼬리를 자르던 로켓단을 쫓아냈다. 강집이 직접 만든 ${v === 'hgss' ? '스피드볼' : '루어볼'}을 주었다.`, {
    reward: [[v === 'hgss' ? 'fast-ball' : 'lure-ball', 1]],
  }),
  rival('실버', '고동마을', '33번도로', 'rival-2', '실버는 약한 로켓단이 싫다고 내뱉고 떠났다.', { quest: ['slowpoke-well'] }),
  quest(c('event', 'gimmick', '너도밤나무숲 파오리 찾기', '너도밤나무숲', '너도밤나무숲', '도망친 파오리를 숯장수에게'), 'farfetchd', '나뭇가지를 밟아 가며 파오리를 몰아 숯장수에게 데려다주었다. 답례로 목탄을 받았다.', {
    reward: [['charcoal', 1]],
  }),
  rival('실버', '불탄탑', '불탄탑', 'rival-3', '실버는 전설의 포켓몬을 찾고 있다고 했다.'),
  quest(c('event', 'visit', '불탄탑 전설의 개', '인주시티 불탄탑', '불탄탑', '지하에서 세 마리가 깨어나 달아남'), 'burned-tower', '지하에 잠들어 있던 라이코·앤테이·스이쿤이 깨어나 성도 각지로 달아났다!', {
    cond: { quest: ['rival-3'] },
  }),
  duel(
    c('event', 'special', '인주시티 가무연장', '인주시티', '불탄탑', `전통무용수 다섯 명과 연달아 승부${v === 'hgss' ? ' · 배지 8개 필요' : ''}`),
    'kimono-girls',
    v === 'hgss' ? '전통무용수 다섯 명을 모두 이겼다. 전설의 포켓몬을 부르는 춤을 추어 주겠다고 한다.' : '전통무용수 다섯 명을 모두 이겼다. 구경하던 신사가 파도타기를 가르쳐 주겠다고 한다.',
    v === 'hgss' ? { cond: { badges: 8 } } : {},
  ),
  quest(c('event', 'gimmick', '담청 등대 아리 치료', '담청시티 등대', '39번도로', '진청시티 약국의 비전신약 필요'), 'lighthouse', '비전신약을 먹은 전룡 아리가 기운을 되찾아 등대에 다시 불이 켜졌다.', {
    cond: { quest: ['secret-potion'] },
  }),
  duel(c('event', 'gimmick', '절구산 태권왕 (노현)', '절구산 지하', '절구산', '수행하러 떠난 격투도장 사범'), 'karate-king', '태권왕 노현을 이겼다. 실력을 인정한 노현이 배루키를 맡기고 싶어 한다.'),
  ...(v === 'gs'
    ? []
    : [
        duel(c('event', 'visit', '스이쿤을 쫓는 수호', '진청시티', '41번도로', '수호와 함께 스이쿤을 쫓음'), 'eusine', '스이쿤이 마음에 둔 트레이너가 누구인지 확인한 수호는 다시 길을 떠났다.', {
          cond: { quest: ['burned-tower'] },
        }),
      ]),
  duel(c('event', 'gimmick', '로켓단 아지트 (황토마을)', '황토마을 기념품 가게 지하', '분노의 호수', '찌리리공 함정·암호 · 목호와 함께'), 'rocket-base', '목호와 힘을 합쳐 분노의 호수에 이상한 전파를 보내던 장치를 멈추었다.'),
  rival('실버', '금빛시티 지하통로', '42번도로', 'rival-4', '실버는 자신이 왜 지는지 고민하며 떠났다. 지하 창고로 가는 길이 열렸다.', { badges: 7, quest: ['rocket-base'] }),
  duel(c('event', 'gimmick', '라디오탑 점거', '금빛시티 라디오탑', '42번도로', '지하의열쇠·카드키 · 간부 네 명'), 'radio-tower', `로켓단이 해산을 선언했다! 국장이 답례로 ${v === 'c' ? '크리스탈방울' : '무지갯빛깃털과 은빛깃털'}을 건네주었다.`, {
    cond: { quest: ['rival-4'] },
  }),
  quest(c('event', 'gimmick', '용의 굴 시험', '용의 굴', '용의 굴', '장로의 질문 · 배지 7개 필요'), 'dragons-den', '포켓몬을 대하는 마음을 묻는 장로의 질문에 모두 답해 인정을 받았다.', { cond: { badges: 7 } }),
  rival('실버', '챔피언로드', '챔피언로드', 'rival-5', '실버는 목호의 말이 무슨 뜻인지 조금 알 것 같다고 했다.'),
  duel(c('event', 'gimmick', '무인발전소 부품 찾기', '관동 발전소 · 24번도로', '9번도로', '엔딩 후 · 로켓단이 훔쳐 간 기계부품'), 'power-plant', '훔친 기계부품을 되찾아 발전소가 다시 움직였다. 보라타운 라디오탑에서 포켓몬피리 채널을 들을 수 있게 되었다.'),
  quest(c('event', 'gimmick', '리니어', '금빛시티 ↔ 노랑시티', '5번도로', '리니어패스 필요'), 'magnet-train', '리니어를 타고 금빛시티와 노랑시티를 순식간에 오갔다.', { cond: { quest: ['magnet-pass'] } }),
  rival('실버', '달맞이산', '달맞이산', 'rival-6', '실버의 포켓몬들이 전보다 훨씬 실버를 믿고 따르는 것 같다.'),
  rival('실버', '석영고원', '챔피언로드', 'rival-7', '실버는 언젠가 반드시 최강의 트레이너가 되겠다고 했다.', { league: true, quest: ['rival-6'] }),
  duel(c('event', 'gimmick', '은빛산 (레드)', '은빛산 꼭대기', '은빛산', '배지 16개'), 'red', '……레드는 말없이 사라졌다.', { cond: { badges: 16 } }),
  ...(v === 'gs' ? [] : [quest(c('event', 'gimmick', '알프의 유적 안농 퍼즐', '알프의 유적', '알프의 유적', '석판 퍼즐'), 'unown-puzzle', '석판을 맞추자 바닥이 꺼지며 안농이 있는 방으로 떨어졌다.')]),
  ...(v === 'hgss'
    ? [
        duel(c('event', 'special', '동성폭포의 비주기', '동성폭포', '27번도로', '세레비와 함께 3년 전으로'), 'giovanni', '3년 전, 라디오 방송을 듣고 돌아가려던 비주기를 막아 냈다.', { cond: { caught: ['celebi'] } }),
      ]
    : []),
]
const JOHTO_ITEMS = (v: JohtoVer): Content[] => [
  quest(c('item', 'visit', '포켓기어', '연두마을 (엄마)', '29번도로'), 'pokegear', '엄마가 수리를 맡겼던 포켓기어를 건네주었다.'),
  c('item', 'visit', '비전머신 플래시', '모다피의 탑 꼭대기', '모다피의 탑'),
  quest(c('item', 'visit', '꼬부기물뿌리개', '금빛시티 꽃집', '35번도로', '꼭두를 이긴 뒤'), 'squirt-bottle', '꽃집 점원이 이상한 나무에 물을 뿌려 보라며 꼬부기물뿌리개를 빌려주었다.', { cond: { badges: 3 } }),
  quest(c('item', 'visit', '라디오카드', '금빛시티 라디오탑 퀴즈', '35번도로'), 'radio-card', '퀴즈 다섯 문제를 모두 맞혀 라디오카드를 받았다.'),
  quest(c('item', 'visit', '비전신약', '진청시티 약국', '41번도로', '등대의 아리에게 필요한 약'), 'secret-potion', '약국 주인이 아픈 포켓몬에게 먹이라며 비전신약을 지어 주었다.'),
  ...(v === 'c'
    ? [
        from(c('item', 'gimmick', '크리스탈방울', '금빛시티 라디오탑 국장', '42번도로'), 'radio-tower'),
        quest(c('item', 'visit', '은빛깃털', '회색시티의 할아버지', '3번도로', '엔딩 후 관동'), 'silver-wing', '회색시티의 할아버지가 은빛깃털을 맡겼다.'),
        quest(c('item', 'gimmick', '무지갯빛깃털', '방울탑 1층의 수도승', '방울탑', '엔딩 후 · 라이코·앤테이·스이쿤을 모두 데려가면'), 'rainbow-wing', '세 마리의 전설의 포켓몬을 본 수도승이 무지갯빛깃털을 건네주었다.', {
          cond: { league: true, caught: ['raikou', 'entei', 'suicune'] },
        }),
      ]
    : [
        from(c('item', 'gimmick', '무지갯빛깃털', '금빛시티 라디오탑 국장', '42번도로', `원작: ${v === 'gs' ? '은' : '소울실버'}에서는 엔딩 후 회색시티의 할아버지`), 'radio-tower'),
        from(c('item', 'gimmick', '은빛깃털', '금빛시티 라디오탑 국장', '42번도로', `원작: ${v === 'gs' ? '금' : '하트골드'}에서는 엔딩 후 회색시티의 할아버지`), 'radio-tower'),
      ]),
  quest(c('item', 'gimmick', '리니어패스', '노랑시티 흉내쟁이', '5번도로', '잃어버린 삐삐 인형을 찾아 줌'), 'magnet-pass', '팬클럽에 있던 삐삐 인형을 찾아 주고 리니어패스를 받았다.', { cond: { quest: ['power-plant'] } }),
  ...(v === 'hgss'
    ? [
        quest(c('item', 'gimmick', '쪽빛구슬 / 주홍구슬', '30번도로 포켓몬 할아버지의 집', '30번도로', '레드를 이긴 뒤 · 하트골드는 쪽빛구슬, 소울실버는 주홍구슬'), 'orbs', '포켓몬 할아버지가 호연지방에서 온 신비한 구슬을 맡겼다. 매몰탑 안쪽에서 무언가가 반응하는 것 같다.', {
          cond: { quest: ['red'] },
        }),
      ]
    : []),
]
const JOHTO_GIFTS = (v: JohtoVer): Content[] => [
  get(c('gift', 'visit', '치코리타 / 브케인 / 리아코', '연두마을 공박사', '29번도로'), 'starters', 'gift', { chikorita: 5, cyndaquil: 5, totodile: 5 }, { pick: true }),
  get(c('gift', 'visit', '토게피 알', '도라지시티 포켓몬센터 (공박사 조수)', '31번도로'), 'togepi-egg', 'gift', { togepi: v === 'hgss' ? 1 : 5 }),
  get(c('gift', 'visit', '이브이', '금빛시티 빌', '34번도로'), 'eevee', 'gift', { eevee: v === 'hgss' ? 5 : 20 }),
  get(c('gift', 'gimmick', '배루키', '절구산 태권왕', '절구산', '태권왕 노현을 이기면'), 'tyrogue', 'gift', { tyrogue: 10 }, { cond: { quest: ['karate-king'] } }),
  get(c('gift', 'visit', '단단지', '진청시티 마니아', '41번도로', '맡겼다가 돌려받는 포켓몬'), 'shuckle', 'gift', { shuckle: v === 'hgss' ? 20 : 15 }), // 확인필요
  ...(v !== 'gs' ? [get(c('gift', 'gimmick', '미뇽', '용의 굴 장로', '용의 굴', '장로의 질문에 답한 뒤'), 'dratini', 'gift', { dratini: 15 }, { cond: { quest: ['dragons-den'] } })] : []),
  get(
    c('gift', 'gimmick', '게임 내 교환', '성도 각지', '31번도로', '파티의 포켓몬을 건네주고 교환'),
    'trades',
    'trade',
    trades({
      onix: 'bellsprout',
      machop: v === 'c' ? 'abra' : 'drowzee',
      voltorb: 'krabby',
      ...(v === 'gs' ? { rhydon: 'dragonair', rapidash: 'gloom', aerodactyl: 'chansey' } : { dodrio: 'dragonair', xatu: 'haunter', magneton: 'dugtrio' }),
      ...(v === 'c' ? { aerodactyl: 'chansey' } : {}),
      ...(v === 'hgss' ? { rhyhorn: 'bonsly' } : {}),
    }),
  ),
  ...(v !== 'hgss'
    ? [
        get(
          c('gift', 'special', '게임코너 경품 포켓몬', '금빛시티 게임코너', '35번도로', '코인으로 교환'),
          'game-corner',
          'prize',
          prizes(v === 'gs' ? { abra: [10, 200], ekans: [10, 700], sandshrew: [10, 700], dratini: [10, 2100] } : { abra: [5, 100], cubone: [15, 800], wobbuffet: [15, 1500] }),
        ),
        get(
          c('gift', 'special', '게임코너 경품 포켓몬', '무지개시티 게임코너', '7번도로', '코인으로 교환 · 엔딩 후 관동'),
          'game-corner-kanto',
          'prize',
          prizes(v === 'gs' ? { 'mr-mime': [15, 3333], eevee: [15, 6666], porygon: [15, 9999] } : { pikachu: [25, 2222], porygon: [15, 5555], larvitar: [40, 8888] }),
        ),
      ]
    : []),
  ...(v === 'c'
    ? [
        get(
          c('gift', 'visit', '이상한 알 (크리스탈)', '키우미집', '34번도로', '무엇이 태어날지 모름'),
          'odd-egg',
          'gift',
          { pichu: 5, cleffa: 5, igglybuff: 5, smoochum: 5, magby: 5, elekid: 5, tyrogue: 5 },
          { random: true },
        ),
      ]
    : []),
  ...(v === 'hgss'
    ? [
        get(
          c('gift', 'gimmick', '관동 스타팅 포켓몬', '태초마을 오박사', '1번도로', '엔딩 후 · 배지 16개'),
          'kanto-starters',
          'gift',
          { bulbasaur: 5, charmander: 5, squirtle: 5 },
          { pick: true, cond: { badges: 16 } },
        ),
        get(
          c('gift', 'gimmick', '호연 스타팅 포켓몬', '노랑시티 (성호)', '5번도로', '엔딩 후 · 레드를 이긴 뒤'),
          'hoenn-starters',
          'gift',
          { treecko: 5, torchic: 5, mudkip: 5 },
          { pick: true, cond: { quest: ['red'] } },
        ),
        c('gift', 'special', '포켓워커 포켓몬', '포켓워커 코스', '29번도로'),
      ]
    : []),
]
const JOHTO_SPECIAL: Content[] = [
  get(c('special', 'gimmick', '꼬지모', '36번도로', '36번도로', '꼬부기물뿌리개 필요'), 'sudowoodo', 'battle', { sudowoodo: 20 }, { cond: { quest: ['squirt-bottle'] } }),
  get(c('special', 'gimmick', '빨간 갸라도스', '분노의 호수', '분노의 호수'), 'red-gyarados', 'battle', { gyarados: 30 }),
  get(c('special', 'visit', '라프라스 (금요일)', '연결동굴 B2F', '연결동굴 B2F', '금요일에만'), 'lapras', 'battle', { lapras: 20 }, { cond: { weekday: 5 } }),
  get(c('special', 'gimmick', '잠만보', '11번도로 디그다의 굴 앞', '11번도로', '라디오의 포켓몬피리 채널 · 발전소를 고친 뒤'), 'snorlax', 'battle', { snorlax: 50 }, { cond: { quest: ['power-plant'] } }),
  get(c('special', 'visit', '찌리리공 함정', '로켓단 아지트', '42번도로'), 'voltorb-trap', 'battle', { voltorb: 23 }),
]
const JOHTO_LEGENDS = (v: JohtoVer): Content[] => [
  get(c('legend', 'special', '라이코·앤테이', '성도 각지 (배회)', '불탄탑', '불탄탑에서 깨어난 뒤 떠돌아다님'), 'beasts', 'roam', { raikou: 40, entei: 40 }, { cond: { quest: ['burned-tower'] } }),
  get(
    c(
      'legend',
      v === 'gs' ? 'special' : 'gimmick',
      '스이쿤',
      v === 'gs' ? '성도 각지 (배회)' : v === 'c' ? '방울탑' : '25번도로',
      v === 'gs' ? '불탄탑' : v === 'c' ? '방울탑' : '25번도로',
      v === 'c' ? '크리스탈방울 필요' : v === 'hgss' ? '엔딩 후 · 수호와 함께' : '불탄탑에서 깨어난 뒤 떠돌아다님',
    ),
    'suicune',
    v === 'gs' ? 'roam' : 'battle',
    { suicune: 40 },
    { cond: { quest: [v === 'gs' ? 'burned-tower' : v === 'c' ? 'radio-tower' : 'eusine'] } },
  ),
  get(c('legend', 'gimmick', '루기아', '소용돌이섬 가장 깊은 곳', '소용돌이섬', `은빛깃털 필요${v === 'hgss' ? ' · 전통무용수의 춤' : ''}`), 'lugia', 'battle', { lugia: v === 'gs' ? 40 : v === 'c' ? 60 : 45 }, {
    cond: { quest: v === 'c' ? ['silver-wing'] : v === 'gs' ? ['radio-tower'] : ['radio-tower', 'kimono-girls'] },
  }),
  get(c('legend', 'gimmick', '칠색조', '방울탑 꼭대기', '방울탑', `무지갯빛깃털 필요${v === 'hgss' ? ' · 전통무용수의 춤' : ''}`), 'ho-oh', 'battle', { 'ho-oh': v === 'gs' ? 40 : v === 'c' ? 60 : 45 }, {
    cond: { quest: v === 'c' ? ['rainbow-wing'] : v === 'gs' ? ['radio-tower'] : ['radio-tower', 'kimono-girls'] },
  }),
  get(c('legend', 'special', '세레비', '너도밤나무숲 사당', '너도밤나무숲', '원작은 GS볼 이벤트'), 'celebi', 'battle', { celebi: 30 }, MYTH),
  ...(v === 'hgss'
    ? [
        get(c('legend', 'gimmick', '프리져', '쌍둥이섬', '쌍둥이섬'), 'articuno', 'battle', { articuno: 50 }),
        get(c('legend', 'visit', '썬더', '무인발전소 앞', '10번도로'), 'zapdos', 'battle', { zapdos: 50 }),
        get(c('legend', 'visit', '파이어', '은빛산', '은빛산'), 'moltres', 'battle', { moltres: 50 }),
        get(c('legend', 'special', '뮤츠', '블루시티동굴', '블루시티동굴', '배지 16개'), 'mewtwo', 'battle', { mewtwo: 70 }, { cond: { badges: 16 } }),
        get(
          c('legend', 'special', '라티아스 / 라티오스', '관동 각지 (배회)', '22번도로', '하트골드는 라티오스, 소울실버는 라티아스'),
          'eon-duo',
          'roam',
          { latias: 35, latios: 35 },
        ),
        get(
          c('legend', 'gimmick', '그란돈 / 가이오가', '매몰탑', '47번도로', '하트골드는 쪽빛구슬로 가이오가, 소울실버는 주홍구슬로 그란돈'),
          'weather-duo',
          'battle',
          { groudon: 50, kyogre: 50 },
          { cond: { quest: ['orbs'] } },
        ),
        get(c('legend', 'gimmick', '레쿠쟈', '매몰탑', '47번도로', '연둣빛구슬 · 그란돈·가이오가를 데려가면'), 'rayquaza', 'battle', { rayquaza: 50 }, { cond: { caught: ['groudon', 'kyogre'] } }),
        get(
          c('legend', 'special', '디아루가·펄기아·기라티나', '알프의 유적', '알프의 유적', '원작은 아르세우스 이벤트'),
          'creation-trio',
          'gift',
          { dialga: 1, palkia: 1, 'giratina-altered': 1 },
          { pick: true, cond: { caught: ['arceus'] } },
        ),
      ]
    : []),
]
const JOHTO_MINIGAMES = (v: JohtoVer): Content[] => [
  c('minigame', 'special', '곤충채집 대회', '자연공원', '자연공원', '화·목·토요일'),
  ...(v !== 'hgss' ? [c('minigame', 'special', '게임코너 (슬롯·카드)', '금빛시티', '35번도로')] : []),
  ...(v === 'hgss'
    ? [
        c('minigame', 'special', '포켓슬론', '포켓슬론돔', '35번도로'),
        c('minigame', 'special', '볼 장식 (볼실)', '금빛시티', '34번도로'), // 확인필요
      ]
    : []),
]

// ======================= 호연 =======================
type HoennVer = 'rs' | 'e'
const HOENN_GYMS = (v: HoennVer): Content[] => [
  c('gym', 'special', '금탄 체육관 (원규)', '금탄도시', '104번도로', '바위 타입'),
  c('gym', 'special', '무로 체육관 (철구)', '무로마을', '금잔터널', '격투 타입 · 어두운 체육관'),
  c('gym', 'special', '보라 체육관 (암페어)', '보라시티', '110번도로', '전기 타입 · 스위치 퍼즐'),
  c('gym', 'special', '용암 체육관 (민지)', '용암마을', '울퉁불퉁산길', '불꽃 타입'),
  c('gym', 'special', '등화 체육관 (종길)', '등화도시', '102번도로', '노말 타입 · 아버지'),
  c('gym', 'special', '검방울 체육관 (은송)', '검방울시티', '119번도로', '비행 타입'),
  c('gym', 'special', '이끼 체육관 (풍&란)', '이끼시티', '121번도로', '에스퍼 타입 · 더블배틀'),
  c('gym', 'special', `루네 체육관 (${v === 'e' ? '아단' : '윤진'})`, '루네시티', '126번수로', v === 'e' ? '물 타입 · 미끄러지는 얼음 바닥' : '물 타입'),
]
const HOENN_STORY = (v: HoennVer): Content[] => {
  const e = v === 'e'
  const team = e ? '아쿠아단' : '마그마단(루비)·아쿠아단(사파이어)'
  return [
    quest(c('event', 'visit', '털보박사 구출', '101번도로', '101번도로', '스타팅 포켓몬'), 'birch', '야생 포켓몬에게 쫓기던 털보박사를 구해 주었다. 박사가 포켓몬을 한 마리 골라 가져가라고 한다.'),
    duel(c('event', 'special', '라이벌 봄이 (103번도로)', '103번도로', '103번도로'), 'rival-1', '봄이를 이겼다! 연구소로 돌아가자 봄이가 몬스터볼을 나누어 주었다.', { reward: [['poke-ball', 5]] }),
    duel(c('event', 'visit', '등화숲 데봉 직원', '등화숲', '등화숲', `연구 서류를 노리는 ${team}`), 'petalburg-woods', '데봉 코포레이션의 직원을 구하고 답례로 슈퍼볼을 받았다.', { reward: [['great-ball', 1]] }),
    ...(e ? [rival('봄이', '금탄도시', '116번도로', 'rival-2', '봄이는 등화숲에서 수상한 사람들을 보았다고 했다.')] : []),
    duel(c('event', 'gimmick', '금잔터널 데봉화물', '금잔터널', '금잔터널', '도둑맞은 화물 되찾기'), 'rusturf', '도둑맞은 데봉화물을 되찾고 피코를 구했다. 답례로 슈퍼볼을 받았다.', { reward: [['great-ball', 1]] }),
    quest(c('event', 'visit', '성호에게 줄 편지', '바위 동굴', '바위 동굴', '데봉 사장의 부탁'), 'steven-letter', '바위 동굴 깊은 곳에서 성호를 만나 편지를 전했다. 답례로 기술머신을 받았다.', {
      reward: [['move:steel-wing', 1]],
      cond: { quest: ['rusturf'] },
    }),
    duel(c('event', 'visit', '바다의 과학박물관', '잿빛도시', '109번수로', `데봉화물을 노리는 ${team}`), 'museum', '해양관장에게 데봉화물을 전했다. 달아나던 조무래기가 기술머신을 놓고 갔다.', {
      reward: [['move:thief', 1]],
      cond: { quest: ['rusturf'] },
    }),
    rival('봄이', '110번도로', '110번도로', 'rival-3', '봄이가 포켓몬을 키우는 실력이 대단하다며 감탄했다.'),
    duel(c('event', 'special', '민진 (보라시티)', '보라시티', '110번도로', '체육관 앞에서 만난 민진'), 'wally-1', '민진은 아직 부족하다는 것을 깨닫고 잔디마을로 돌아가 더 강해지겠다고 했다.'),
    ...(e
      ? [duel(c('event', 'gimmick', '굴뚝산 정상 (마그마단)', '굴뚝산', '112번도로', '로프웨이 · 운석으로 화산을 깨우려는 마적'), 'mt-chimney', '마그마단이 화산에 쓰려던 운석을 되찾았다.')]
      : [
          duel(c('event', 'gimmick', '굴뚝산 정상 (루비 · 마그마단)', '굴뚝산', '112번도로', '로프웨이 · 운석으로 화산을 깨우려는 마적'), 'chimney-magma', '마그마단이 화산에 쓰려던 운석을 되찾았다.'),
          duel(c('event', 'gimmick', '굴뚝산 정상 (사파이어 · 아쿠아단)', '굴뚝산', '112번도로', '로프웨이 · 운석으로 화산을 막으려는 아강'), 'chimney-aqua', '아쿠아단이 화산에 쓰려던 운석을 되찾았다.'),
        ]),
    quest(c('event', 'gimmick', '뉴보라 발전기', '뉴보라', '뉴보라', '배지 5개를 모으면 암페어가 지하의열쇠를 맡김'), 'new-mauville', '발전기를 멈추어 보라시티를 지켰다. 암페어가 기술머신을 선물했고, 안쪽에서 천둥의돌도 주웠다.', {
      reward: [['move:thunderbolt', 1], ['thunder-stone', 1]],
      cond: { badges: 5 },
    }),
    quest(c('event', 'gimmick', '버려진배 탐험', '버려진배', '버려진배', '다이빙 · 룸키 찾기 · 탐지기'), 'abandoned-ship', '가라앉은 방에서 탐지기를 찾아 해양관장에게 전했다. 답례로 심해의이빨과 심해의비늘을 받았다.', {
      reward: [['deep-sea-tooth', 1], ['deep-sea-scale', 1]],
      cond: { move: 'dive' },
    }),
    duel(c('event', 'gimmick', '날씨연구소 구출', '119번도로 날씨연구소', '119번도로', `연구소를 점거한 ${team}`), 'weather-institute', '날씨연구소를 되찾았다. 연구원이 날씨에 따라 모습이 바뀌는 포켓몬을 맡아 달라고 한다.'),
    rival('봄이', '119번도로', '119번도로', 'rival-4', '봄이는 하늘을 날아 다음 도시로 가 보자고 했다.', { quest: ['weather-institute'] }),
    rival('봄이', '해안시티', '121번도로', 'rival-5', '봄이는 미로마을로 돌아가 아버지의 연구를 돕겠다고 했다.'),
    e
      ? duel(c('event', 'gimmick', '송화산 구슬', '송화산 정상', '송화산', '주홍구슬과 쪽빛구슬'), 'mt-pyre', '아쿠아단과 마그마단이 구슬을 하나씩 가지고 달아났다. 노부부가 마그마단의 표식을 건네주었다.')
      : quest(c('event', 'gimmick', '송화산 구슬', '송화산 정상', '송화산', '주홍구슬과 쪽빛구슬'), 'mt-pyre', '한발 늦었다. 구슬은 이미 빼앗긴 뒤였다. 노부부가 남은 구슬을 맡겼다.'),
    ...(e
      ? [
          duel(c('event', 'gimmick', '마그마단아지트', '울퉁불퉁산길', '울퉁불퉁산길', '마그마단의 표식 필요'), 'magma-hideout', '깨어난 그란돈이 어디론가 사라졌다. 마적은 그 뒤를 쫓아갔다.', { cond: { quest: ['mt-pyre'] } }),
          duel(c('event', 'gimmick', '아쿠아단아지트', '해안시티', '121번도로', '워프 패널 · 잠수함'), 'aqua-hideout', '해조를 이겼지만 아쿠아단은 잠수함을 타고 떠났다. 보물 방에서 마스터볼을 찾았다.', {
            reward: [['master-ball', 1]],
            cond: { quest: ['magma-hideout'] },
          }),
          duel(c('event', 'gimmick', '이끼 우주센터 습격', '이끼 우주센터', '121번도로', '성호와 함께 마그마단을 막음 · 배지 7개 필요'), 'space-center', '로켓 연료를 노리던 마그마단을 성호와 함께 물리쳤다. 1층의 선원이 태양의돌을 주었다.', {
            reward: [['sun-stone', 1]],
            cond: { badges: 7, quest: ['aqua-hideout'] },
          }),
          duel(c('event', 'gimmick', '해저 동굴 (아쿠아단)', '해저 동굴', '해저 동굴', '다이빙 · 바위 퍼즐'), 'seafloor', '아강이 주홍구슬로 가이오가를 깨우자 큰비가 내리기 시작했다. 그란돈과 가이오가가 루네시티에서 맞붙었다!', { cond: { quest: ['space-center'] } }),
          quest(c('event', 'gimmick', '하늘기둥 레쿠쟈 깨우기', '하늘기둥', '하늘기둥', '윤진과 함께'), 'sky-pillar', '꼭대기에서 잠들어 있던 레쿠쟈가 깨어나 루네시티로 날아가 두 포켓몬의 싸움을 멈추었다.', { cond: { quest: ['seafloor'] } }),
        ]
      : [
          duel(c('event', 'gimmick', '마그마단아지트·아쿠아단아지트', '해안시티', '121번도로', '워프 패널 · 잠수함 · 루비는 마그마단, 사파이어는 아쿠아단'), 'hideout', '간부를 이겼지만 단원들은 잠수함을 타고 떠났다. 보물 방에서 마스터볼을 찾았다.', {
            reward: [['master-ball', 1]],
          }),
          quest(c('event', 'visit', '이끼 우주센터', '이끼 우주센터', '121번도로'), 'space-center', '우주선이 무사히 발사되었다. 1층의 선원이 태양의돌을 주었다.', { reward: [['sun-stone', 1]] }),
          duel(c('event', 'gimmick', '해저 동굴 (루비 · 마그마단)', '해저 동굴', '해저 동굴', '다이빙 · 바위 퍼즐'), 'seafloor-magma', '마적이 깨운 그란돈이 각성의 사당으로 사라졌다. 호연 전체에 뜨거운 햇살이 내리쬔다.', { cond: { quest: ['hideout'] } }),
          duel(c('event', 'gimmick', '해저 동굴 (사파이어 · 아쿠아단)', '해저 동굴', '해저 동굴', '다이빙 · 바위 퍼즐'), 'seafloor-aqua', '아강이 깨운 가이오가가 각성의 사당으로 사라졌다. 호연 전체에 큰비가 쏟아진다.', { cond: { quest: ['hideout'] } }),
        ]),
    quest(c('event', 'gimmick', '점자 수수께끼 (고시의 석실)', '134번수로 해저', '134번수로', '시라칸과 고래왕 · 다이빙 필요'), 'braille', '점자의 가르침대로 시라칸과 고래왕을 보이자 땅이 울리며 호연 어딘가의 문 세 개가 열렸다.', {
      cond: { caught: ['relicanth', 'wailord'], move: 'dive' },
    }),
    duel(c('event', 'special', '민진 (챔피언로드)', '챔피언로드', '챔피언로드'), 'wally-2', '민진은 이기지 못했지만 언젠가 꼭 따라잡겠다며 웃었다.'),
    c('event', 'special', '비밀기지', '호연 각지', '111번도로', '비밀의힘으로 기지 만들기'),
    ...(e
      ? [
          quest(c('event', 'gimmick', '환영탑', '111번도로 사막', '환영탑', '고고고글 필요 · 화석을 고르면 무너짐'), 'mirage-tower', '사라졌다 나타나는 탑의 꼭대기에 올라 화석 두 개를 발견했다.', { cond: { quest: ['go-goggles'] } }),
          quest(c('event', 'visit', '사막의 지하도', '114번도로 근처', '사막의 지하도', '환영탑에서 고르지 않은 화석이 묻힌 곳'), 'desert-underpass', '화석 마니아가 파 놓은 지하도 끝에서 모래에 묻힌 화석을 발견했다.', { cond: { league: true } }),
          quest(c('event', 'visit', '아틀리에의 구멍', '배틀프런티어', '아틀리에의 구멍'), 'artisan-cave', '벽마다 그림이 그려진 동굴에서 루브도 무리를 발견했다.'),
          duel(c('event', 'special', '성호와의 승부', '유성의 폭포 깊은 곳', '유성의 폭포', '엔딩 후'), 'steven', '성호는 앞으로도 돌과 포켓몬을 찾아 여행하겠다고 했다.', { cond: { league: true } }),
        ]
      : []),
  ]
}
const HOENN_ITEMS: Content[] = [
  quest(c('item', 'visit', '달리기 신발', '미로마을 (엄마)', '102번도로'), 'running-shoes', '엄마가 여행에 도움이 될 거라며 달리기 신발을 건네주었다.'),
  c('item', 'visit', '비전머신 플래시', '바위 동굴 입구', '바위 동굴'),
  quest(c('item', 'visit', '포켓내비', '금탄도시 데봉 코포레이션', '104번도로', '데봉화물을 되찾은 뒤'), 'pokenav', '데봉 사장이 새로 개발한 포켓내비를 선물했다.', { cond: { quest: ['rusturf'] } }),
  quest(c('item', 'visit', '고고고글', '용암마을 (라이벌)', '울퉁불퉁산길', '배지 4개를 모은 뒤'), 'go-goggles', '봄이가 모래바람 속에서도 걸을 수 있는 고고고글을 주었다.', { cond: { badges: 4 } }),
  quest(c('item', 'visit', '데봉스코프', '120번도로 (성호)', '120번도로'), 'devon-scope', '성호가 보이지 않는 포켓몬을 볼 수 있는 데봉스코프를 주었다.'),
]
const HOENN_GIFTS = (v: HoennVer): Content[] => [
  get(c('gift', 'visit', '나무지기 / 아차모 / 물짱이', '101번도로', '101번도로'), 'starters', 'gift', { treecko: 5, torchic: 5, mudkip: 5 }, { pick: true }),
  get(c('gift', 'visit', '마자 알', '용암마을 할머니', '울퉁불퉁산길'), 'wynaut-egg', 'gift', { wynaut: 5 }),
  get(c('gift', 'visit', '캐스퐁', '119번도로 날씨연구소', '119번도로', '연구소를 구한 뒤'), 'castform', 'gift', { castform: 25 }, { cond: { quest: ['weather-institute'] } }),
  get(c('gift', 'visit', '메탕', '루네시티 성호의 집', '126번수로', '엔딩 후'), 'beldum', 'gift', { beldum: 5 }, { cond: { league: true } }),
  get(
    c('gift', 'gimmick', '게임 내 교환', '호연 각지', '104번도로', '파티의 포켓몬을 건네주고 교환'),
    'trades',
    'trade',
    trades(v === 'e' ? { seedot: 'ralts', plusle: 'volbeat', horsea: 'bagon', meowth: 'skitty' } : { makuhita: 'slakoth', skitty: 'pikachu', corsola: 'bellossom' }),
  ),
  ...(v === 'e'
    ? [
        get(
          c('gift', 'gimmick', '성도 스타팅 포켓몬', '털보박사 연구소', '101번도로', '엔딩 후 호연도감 완성'),
          'johto-starters',
          'gift',
          { chikorita: 5, cyndaquil: 5, totodile: 5 },
          { pick: true, ...MYTH },
        ),
      ]
    : []),
]
const HOENN_FOSSILS = (v: HoennVer): Content[] => [
  get(
    c('fossil', 'gimmick', '뿌리화석 / 발톱화석', v === 'e' ? '환영탑 꼭대기' : '111번도로 사막', '111번도로', '고고고글 필요 · 둘 중 하나'),
    'desert-fossil',
    'fossil',
    fossils(20, { lileep: 'root-fossil', anorith: 'claw-fossil' }),
    { pick: true, cond: { quest: [v === 'e' ? 'mirage-tower' : 'go-goggles'] } },
  ),
  get(c('fossil', 'visit', '화석 복원', '금탄도시 데봉 코포레이션', '104번도로'), 'restore', 'restore', fossils(20, { lileep: 'root-fossil', anorith: 'claw-fossil' })),
]
const HOENN_SPECIAL: Content[] = [
  get(c('special', 'gimmick', '켈리몬', '119·120번도로', '120번도로', '데봉스코프 필요'), 'kecleon', 'battle', { kecleon: 30 }, { cond: { quest: ['devon-scope'] } }),
  feebas('119번도로 물가의 정해진 칸', '119번도로', '119번도로', 20, 25, '원작: 400여 칸 중 여섯 칸에서만 낚임 (유행어가 바뀌면 자리도 바뀜)'),
  get(
    c('special', 'gimmick', '해초 숲의 포켓몬', '124·126번수로 해저', '124번수로', '해저의 해초 속에 숨어 있음'),
    'seafloor',
    'battle',
    { clamperl: 30, relicanth: 30 },
    { repeat: true, cond: { move: 'dive' } },
  ),
  get(c('special', 'visit', '찌리리공 함정', '뉴보라', '뉴보라'), 'voltorb-trap', 'battle', { voltorb: 25, electrode: 30 }),
]
const HOENN_LEGENDS = (v: HoennVer): Content[] => [
  get(
    c('legend', 'gimmick', v === 'rs' ? '그란돈 / 가이오가' : '그란돈·가이오가', v === 'rs' ? '각성의 사당' : '해저 동굴 · 각성의 사당', v === 'rs' ? '각성의 사당' : '해저 동굴', v === 'rs' ? '' : '엔딩 후'),
    'weather-duo',
    'battle',
    v === 'rs' ? { groudon: 45, kyogre: 45 } : { groudon: 70, kyogre: 70 },
    { cond: v === 'rs' ? { quest: ['seafloor-magma', 'seafloor-aqua'] } : { league: true } },
  ),
  get(c('legend', 'gimmick', '레쿠쟈', '하늘기둥 꼭대기', '하늘기둥', '마하자전거로 금 간 바닥 통과'), 'rayquaza', 'battle', { rayquaza: 70 }, v === 'e' ? { cond: { quest: ['sky-pillar'] } } : {}),
  get(c('legend', 'gimmick', '레지락', '사막유적', '111번도로', '점자 수수께끼'), 'regirock', 'battle', { regirock: 40 }, { cond: { quest: ['braille'] } }),
  get(c('legend', 'gimmick', '레지아이스', '작은 섬 옆굴', '105번수로', '점자 수수께끼'), 'regice', 'battle', { regice: 40 }, { cond: { quest: ['braille'] } }),
  get(c('legend', 'gimmick', '레지스틸', '고대의 무덤', '120번도로', '점자 수수께끼'), 'registeel', 'battle', { registeel: 40 }, { cond: { quest: ['braille'] } }),
  get(c('legend', 'special', '라티아스 / 라티오스', '호연 각지 (배회)', '챔피언로드', '엔딩 후'), 'eon-duo', 'roam', { latias: 40, latios: 40 }, { cond: { league: true } }),
  get(c('legend', 'special', '지라치', '이벤트', '챔피언로드', '원작은 배포 이벤트 전용'), 'jirachi', 'gift', { jirachi: 5 }, MYTH),
  get(c('legend', 'special', '테오키스', '탄생의 섬', '챔피언로드', '원작은 배포 이벤트 전용'), 'deoxys', 'battle', { 'deoxys-normal': 30 }, MYTH),
  ...(v === 'e'
    ? [
        get(
          c('legend', 'special', '뮤 / 루기아 / 칠색조', '머나먼고도 · 배꼽 바위', '챔피언로드', '원작은 배포 이벤트 전용'),
          'event-islands',
          'battle',
          { mew: 30, lugia: 70, 'ho-oh': 70 },
          MYTH,
        ),
      ]
    : []),
]
const HOENN_MINIGAMES = (v: HoennVer): Content[] => [
  c('minigame', 'special', '포켓몬 콘테스트', '호연 각지의 콘테스트회장', '117번도로'),
  c('minigame', 'special', '게임코너', '보라시티', '110번도로'),
  c('minigame', 'special', '나무열매 블렌더 (포록)', '호연 각지', '117번도로'), // 확인필요
  ...(v === 'e' ? [c('minigame', 'special', '트레이너 힐', '호연 각지', '챔피언로드')] : []), // 확인필요
]
const FRONTIER_EM: Content[] = [
  tower(c('facility', 'special', '배틀타워', '배틀프런티어', '챔피언로드')),
  c('facility', 'special', '배틀돔', '배틀프런티어', '챔피언로드', '토너먼트'),
  c('facility', 'special', '배틀팰리스', '배틀프런티어', '챔피언로드', '포켓몬이 성격대로 스스로 싸움'),
  c('facility', 'special', '배틀아레나', '배틀프런티어', '챔피언로드', '3턴 판정승부'),
  c('facility', 'special', '배틀팩토리', '배틀프런티어', '챔피언로드', '빌린 포켓몬으로 싸우고 교환'),
  c('facility', 'special', '배틀튜브', '배틀프런티어', '챔피언로드', '세 갈래 길'),
  c('facility', 'special', '배틀피라미드', '배틀프런티어', '챔피언로드', '도구 없이 층 탐험'),
  c('facility', 'special', '배틀텐트', '호연 각지 3곳', '110번도로', '배틀프런티어 축소판'), // 확인필요
]

// ======================= 신오 =======================
type SinnohVer = 'dp' | 'pt' | 'bdsp'
/** 체육관 순서: 플라티나는 멜리사가 3번째 */
const SINNOH_GYMS = (v: SinnohVer): Content[] => {
  const fantina = c('gym', 'special', '연고 체육관 (멜리사)', '연고시티', '208번도로', '고스트 타입')
  return [
    c('gym', 'special', '무쇠 체육관 (강석)', '무쇠시티', '무쇠게이트', '바위 타입'),
    c('gym', 'special', '영원 체육관 (유채)', '영원시티', '영원의숲', '풀 타입'),
    ...(v === 'pt' ? [fantina] : []),
    c('gym', 'special', '장막 체육관 (자두)', '장막시티', '215번도로', '격투 타입'),
    c('gym', 'special', '들판 체육관 (맥시)', '들판시티', '212번도로', '물 타입'),
    ...(v === 'pt' ? [] : [fantina]),
    c('gym', 'special', '운하 체육관 (동관)', '운하시티', '218번도로', '강철 타입'),
    c('gym', 'special', '선단 체육관 (무청)', '선단시티', '217번도로', '얼음 타입'),
    c('gym', 'special', '물가 체육관 (전진)', '물가시티', '222번도로', '전기 타입'),
  ]
}
const SINNOH_STORY = (v: SinnohVer): Content[] => {
  const pt = v === 'pt'
  const barry = (...a: [string, string, string, string, ContentCond?]) => rival('용식', ...a)
  return [
    quest(c('event', 'visit', '진실호수 가방', '201번도로', '201번도로', '스타팅 포켓몬'), 'lake-bag', '호숫가에서 덤벼든 야생 포켓몬을 가방에 있던 포켓몬으로 물리쳤다. 마박사가 그 포켓몬을 맡기기로 했다.'),
    ...(pt ? [barry('201번도로', '201번도로', 'rival-201', '용식은 벌금 100만 원이라고 외치며 달려갔다.')] : []),
    barry('203번도로', '203번도로', 'rival-203', '용식은 첫 번째 체육관이 있는 무쇠시티로 달려갔다.'),
    duel(c('event', 'gimmick', '골짜기 발전소 갤럭시단', '골짜기 발전소', '골짜기 발전소', '발전소키 필요'), 'windworks', '마스가 이끄는 갤럭시단을 쫓아내고 발전소를 되찾았다. 금요일마다 흔들풍손이 찾아온다고 한다.'),
    quest(
      c('event', 'visit', '영원의숲 동행', '영원의숲', '영원의숲', '모미와 함께'),
      'eterna-forest',
      `모미와 함께 영원의숲을 무사히 빠져나왔다.${pt ? ' 답례로 평온의방울을 받았다.' : ''}`,
      pt ? { reward: [['soothe-bell', 1]] } : {},
    ),
    quest(c('event', 'gimmick', '숲의 양옥집', '숲의 양옥집', '숲의 양옥집', '밤의 텔레비전'), 'old-chateau', '아무도 없는 양옥집에서 사람 그림자가 스쳐 지나갔다. 2층의 텔레비전이 밤마다 저절로 켜진다고 한다.'),
    duel(c('event', 'gimmick', '갤럭시단 영원시티 빌딩', '영원시티', '영원의숲', '자전거가게 주인 구출'), 'eterna-building', '주피터를 이기고 붙잡혀 있던 자전거가게 주인과 포켓몬들을 구했다.'),
    pt
      ? barry('209번도로', '209번도로', 'rival-209', '용식은 더 강해져야겠다며 달려갔다.')
      : barry('연고시티', '208번도로', 'rival-209', '용식은 더 강해져야겠다며 달려갔다.'),
    duel(c('event', 'gimmick', '갤럭시단 창고', '장막시티', '215번도로', `창고 앞의 갤럭시단 두 명 · 배지 ${pt ? 4 : 3}개 필요`), 'warehouse', '포켓몬도감을 빼앗으려던 갤럭시단 두 명을 물리쳤다. 창고 안으로 들어갈 수 있게 되었다.', {
      cond: { badges: pt ? 4 : 3 },
    }),
    barry('들판시티', '212번도로', 'rival-pastoria', '용식은 들판 체육관의 관장이 대단했다고 이야기하고 떠났다.'),
    duel(c('event', 'visit', '봉신마을 유적', '봉신마을', '210번도로', '고대의부적 배달 · 고라파덕 무리 통과'), 'celestic', `${pt ? '유적을 조사하던 태홍을' : '유적을 부수려던 갤럭시단을'} 이기고 난천의 할머니에게 고대의부적을 전했다.`, {
      cond: { quest: ['secret-potion'] },
    }),
    barry('운하시티', '218번도로', 'rival-canalave', '용식은 다리 위에서 다음 승부를 약속했다.'),
    duel(c('event', 'visit', '강철섬 동행', '강철섬', '강철섬', '현이와 동행 · 갤럭시단 두 명'), 'iron-island', '현이와 함께 동굴의 갤럭시단을 쫓아냈다. 현이가 포켓몬의 알을 맡기고 싶어 한다.'),
    duel(c('event', 'gimmick', '호수 습격', '입지호수 · 진실호수', '입지호수', '새턴과 마스 · 배지 6개 필요'), 'lakes', '새턴과 마스를 이겼지만 호수의 포켓몬 세 마리는 갤럭시단에게 붙잡힌 뒤였다.', { cond: { badges: 6 } }),
    duel(c('event', 'gimmick', '갤럭시단 아지트', '장막시티', '215번도로', '창고열쇠·갤럭시단의열쇠 · 배지 7개 필요'), 'galactic-hq', '태홍은 마스터볼을 건네고 창기둥으로 떠났다. 새턴을 이기고 붙잡힌 세 마리를 풀어 주었다.', {
      reward: [['master-ball', 1]],
      cond: { badges: 7, quest: ['lakes'] },
    }),
    duel(c('event', 'gimmick', '창기둥', '천관산 정상', '천관산', pt ? '마스와 주피터' : '마스와 주피터, 그리고 태홍'), 'spear-pillar', pt ? '태홍이 새로운 세계를 만들려는 순간, 그림자 속에서 나타난 기라티나가 태홍을 깨어진세계로 끌고 갔다.' : '호수의 세 마리가 나타나 붉은 쇠사슬을 끊었다. 태홍은 새로운 세계를 포기하지 않겠다며 사라졌다.', {
      cond: { quest: ['galactic-hq'] },
    }),
    ...(pt
      ? [duel(c('event', 'gimmick', '깨어진세계 (태홍)', '천관산 아래', '천관산', '중력이 뒤틀린 퍼즐'), 'distortion-world', '태홍은 감정이 없는 세계를 꿈꾸며 깨어진세계 저편으로 사라졌다. 안쪽에서 기라티나가 기다리고 있다.', { cond: { quest: ['spear-pillar'] } })]
      : []),
    barry('포켓몬리그 앞', '챔피언로드', 'rival-league', '용식은 네가 챔피언이 되면 자기가 다음에 이기겠다고 했다.', { badges: 8 }),
    barry('파이트에리어', '225번도로', 'rival-fight', '용식은 배틀타워에서 아버지를 넘어서겠다고 했다.', { league: true }),
    pt
      ? duel(c('event', 'gimmick', '하드마운틴의 갤럭시단', '하드마운틴', '하드마운틴', '엔딩 후 · 마스와 주피터'), 'stark-mountain', '갤럭시단의 남은 간부가 붙잡히고 화산의돌이 제자리로 돌아갔다. 화산 깊은 곳이 뜨거워지고 있다.', { cond: { league: true } })
      : quest(c('event', 'gimmick', '하드마운틴 동행', '하드마운틴', '하드마운틴', '엔딩 후 · 맥과 함께'), 'stark-mountain', '맥이 가져갔던 화산의돌을 제자리에 돌려놓았다. 화산 깊은 곳이 뜨거워지고 있다.', { cond: { league: true } }),
    { ...c('event', 'special', v === 'bdsp' ? '그랜드 지하통로' : '지하통로', '신오 지하', '203번도로', '광석 캐기 (조각·진화의돌·화석) · 비밀기지는 준비 중'), dig: true },
  ]
}
const SINNOH_ITEMS: Content[] = [
  quest(c('item', 'visit', '포켓치', '축복시티', '203번도로', '피에로 세 명의 퀴즈'), 'poketch', '퀴즈를 모두 맞혀 포켓치를 받았다.'),
  c('item', 'visit', '비전머신 안개제거', '대습초원', '대습초원'),
  quest(c('item', 'visit', '비전신약', '입지호수근처 (난천)', '입지호수근처', '두통에 시달리는 고라파덕 무리를 달래는 약'), 'secret-potion', '달아나는 갤럭시단을 쫓아간 호숫가에서 난천이 비전신약을 건네주었다.'),
  c('item', 'visit', '비전머신 바위오르기', '217번도로', '217번도로'),
]
const SINNOH_GIFTS = (v: SinnohVer): Content[] => [
  get(c('gift', 'visit', '모부기 / 불꽃숭이 / 팽도리', '201번도로', '201번도로'), 'starters', 'gift', { turtwig: 5, chimchar: 5, piplup: 5 }, { pick: true }),
  get(c('gift', 'visit', '토게피 알', '영원시티 (난천)', '영원의숲', '갤럭시단 빌딩 사건 뒤'), 'togepi-egg', 'gift', { togepi: 1 }, { cond: { quest: ['eterna-building'] } }),
  get(c('gift', 'visit', '이브이', '연고시티', '208번도로'), 'eevee', 'gift', { eevee: v === 'pt' ? 20 : 5 }),
  get(c('gift', 'visit', '리오르 알', '강철섬 (현이)', '강철섬', '함께 갤럭시단을 쫓아낸 뒤'), 'riolu-egg', 'gift', { riolu: 1 }, { cond: { quest: ['iron-island'] } }),
  get(
    c('gift', 'gimmick', '게임 내 교환', '신오 각지', '203번도로', '파티의 포켓몬을 건네주고 교환'),
    'trades',
    'trade',
    trades({ abra: 'machop', chatot: 'buizel', haunter: 'medicham', magikarp: 'finneon' }),
  ),
]
const SINNOH_FOSSILS: Content[] = [
  get(c('fossil', 'gimmick', '두개의화석 / 방패의화석', '지하통로', '203번도로', '버전에 따라 하나'), 'underground-fossil', 'fossil', fossils(20, { cranidos: 'skull-fossil', shieldon: 'armor-fossil' }), { pick: true }),
  get(
    c('fossil', 'visit', '화석 복원', '무쇠시티 탄광박물관', '무쇠게이트'),
    'restore',
    'restore',
    fossils(20, {
      cranidos: 'skull-fossil',
      shieldon: 'armor-fossil',
      omanyte: 'helix-fossil',
      kabuto: 'dome-fossil',
      aerodactyl: 'old-amber',
      lileep: 'root-fossil',
      anorith: 'claw-fossil',
    }),
  ),
]
const SINNOH_SPECIAL = (v: SinnohVer): Content[] => [
  get(c('special', 'gimmick', '흔들풍손 (금요일)', '골짜기 발전소', '골짜기 발전소', '갤럭시단을 쫓아낸 뒤 금요일에만'), 'drifloon', 'battle', { drifloon: 22 }, { cond: { weekday: 5, quest: ['windworks'] } }),
  get(c('special', 'gimmick', '화강돌', '209번도로 부서진 탑', '209번도로', '원작: 쐐기돌을 끼우고 지하통로에서 32명과 이야기'), 'spiritomb', 'battle', { spiritomb: 25 }),
  get(
    c('special', 'gimmick', '꿀나무', '205번도로 등 신오 각지의 꿀나무', '205번도로', '달콤한꿀을 발라 두면 포켓몬이 모여듦 · 원작은 6시간을 기다림'),
    'honey-tree',
    'honey',
    v === 'pt'
      ? honeyMons({ combee: 40, wurmple: 20, burmy: 20, cherubi: 10, aipom: 10 }, { burmy: 40, combee: 20, cherubi: 20, aipom: 15, heracross: 5 })
      : honeyMons(
          { wurmple: 40, silcoon: 10, cascoon: 10, combee: 20, burmy: 10, cherubi: 5, aipom: 5 },
          { combee: 40, burmy: 20, cherubi: 20, aipom: 10, wurmple: 5, heracross: 5 },
        ),
    { repeat: true, money: 100 },
  ),
  feebas('천관산 B1F 호수의 정해진 칸', v === 'bdsp' ? '천관산' : '천관산 B1F', 'B1F', 10, 20, '원작: 안개 낀 호수의 네 칸에서만 낚임 (날마다 바뀜)'),
  wild(c('special', 'gimmick', '대습초원 매일 바뀌는 포켓몬', '대습초원', '대습초원', '원작: 날마다 바뀜 · 대습초원에서 낮은 확률로 나타남')),
  wild(c('special', 'visit', '안농', '신수유적', '신수유적', '유적의 방에서 나타남')),
  ...(v !== 'bdsp'
    ? [
        wild(c('special', 'gimmick', '포켓몬 레이더 포켓몬', '신오 각지', '201번도로', '원작: 전국도감 이후 · 풀숲에서 낮은 확률로 나타남 (연쇄는 없음)')),
        wild(c('special', 'gimmick', 'GBA 카트리지 포켓몬 (듀얼 슬롯)', '신오 각지', '201번도로', '풀숲에서 낮은 확률로 나타남')),
      ]
    : []),
]
const SINNOH_LEGENDS = (v: SinnohVer): Content[] => [
  v === 'pt'
    ? get(c('legend', 'gimmick', '기라티나', '깨어진세계', '천관산', '태홍을 이긴 뒤'), 'giratina', 'battle', { 'giratina-altered': 47 }, { cond: { quest: ['distortion-world'] } })
    : get(c('legend', 'gimmick', '디아루가 / 펄기아', '창기둥', '천관산', '태홍을 이긴 뒤'), 'time-space', 'battle', { dialga: 47, palkia: 47 }, { cond: { quest: ['spear-pillar'] } }),
  ...(v === 'pt'
    ? [get(c('legend', 'gimmick', '디아루가·펄기아', '창기둥', '천관산', '엔딩 후'), 'time-space', 'battle', { dialga: 70, palkia: 70 }, { cond: { league: true, quest: ['spear-pillar'] } })]
    : []),
  get(c('legend', 'visit', '유크시', '예지호수 동굴', '예지호수', '창기둥 사건 뒤'), 'uxie', 'battle', { uxie: 50 }, { cond: { quest: ['spear-pillar'] } }),
  get(c('legend', 'special', '엠라이트', '신오 각지 (배회)', '진실호수', '창기둥 사건 뒤'), 'mesprit', 'roam', { mesprit: 50 }, { cond: { quest: ['spear-pillar'] } }),
  get(c('legend', 'visit', '아그놈', '입지호수 동굴', '입지호수', '창기둥 사건 뒤'), 'azelf', 'battle', { azelf: 50 }, { cond: { quest: ['spear-pillar'] } }),
  get(c('legend', 'gimmick', '히드런', '하드마운틴 깊은 곳', '하드마운틴', '엔딩 후'), 'heatran', 'battle', { heatran: v === 'pt' ? 50 : 70 }, { cond: { league: true, quest: ['stark-mountain'] } }),
  get(
    c('legend', 'gimmick', '레지기가스', '선단신전', '선단신전', '레지락·레지아이스·레지스틸 필요'),
    'regigigas',
    'battle',
    { regigigas: v === 'pt' ? 1 : 70 },
    { cond: { caught: ['regirock', 'regice', 'registeel'] } },
  ),
  get(c('legend', 'special', '크레세리아', '만월섬 → 배회', '218번도로', '엔딩 후'), 'cresselia', 'roam', { cresselia: 50 }, { cond: { league: true } }),
  get(c('legend', 'special', '다크라이', '신월섬', '218번도로', '원작은 배포 이벤트 전용'), 'darkrai', 'battle', { darkrai: v === 'pt' ? 50 : 40 }, MYTH),
  get(c('legend', 'special', '마나피 / 피오네', '이벤트', '챔피언로드', '원작은 포켓몬 레인저의 알 · 마나피가 낳은 알'), 'manaphy', 'gift', { manaphy: 1, phione: 1 }, MYTH),
  get(c('legend', 'special', '쉐이미', '꽃의 낙원', '챔피언로드', '원작은 배포 이벤트 전용'), 'shaymin', 'battle', { 'shaymin-land': 30 }, MYTH),
  get(c('legend', 'special', '아르세우스', '창기둥 위', '천관산', '원작은 배포 이벤트 전용'), 'arceus', 'battle', { arceus: 80 }, {
    cond: { league: true, dex: true, caught: ['dialga', 'palkia', 'giratina-altered'] },
  }),
  get(c('legend', 'gimmick', '로토무', '숲의 양옥집', '숲의 양옥집', '밤에 텔레비전 조사'), 'rotom', 'battle', { rotom: v === 'pt' ? 20 : 15 }, { cond: { night: true } }),
  ...(v !== 'pt' ? [get(c('legend', 'gimmick', '기라티나', '귀혼동굴', '귀혼동굴'), 'giratina', 'battle', { 'giratina-altered': 70 })] : []),
  ...(v === 'pt'
    ? [
        get(
          c('legend', 'gimmick', '레지락·레지아이스·레지스틸', '신오 각지의 유적', '선단신전', '레지기가스를 데려가면'),
          'regi-trio',
          'battle',
          { regirock: 30, regice: 30, registeel: 30 },
          { cond: { caught: ['regigigas'] } },
        ),
        get(
          c('legend', 'special', '전설의 새 세 마리 (배회)', '신오 각지', '챔피언로드', '엔딩 후 오박사'),
          'birds',
          'roam',
          { articuno: 60, zapdos: 60, moltres: 60 },
          { cond: { league: true } },
        ),
      ]
    : []),
  ...(v === 'bdsp' ? [c('legend', 'special', '해당화파크', '221번도로', '챔피언로드', '엔딩 후 · 판으로 소환')] : []),
]
const SINNOH_MINIGAMES: Content[] = [
  c('minigame', 'special', '포켓몬 콘테스트', '연고시티 콘테스트회장', '208번도로'),
  c('minigame', 'special', '대습초원 사파리', '대습초원', '대습초원'),
  c('minigame', 'special', '게임코너', '장막시티', '215번도로'),
  c('minigame', 'special', '포핀 만들기', '연고시티 포핀하우스', '208번도로'),
  c('minigame', 'special', '상호교류광장', '연고시티 근처', '209번도로'),
]

// 하트골드·소울실버 / 플라티나 배틀프런티어
const FRONTIER_GEN4 = (gate: string): Content[] => [
  tower(c('facility', 'special', '배틀타워', '배틀프런티어', gate)),
  c('facility', 'special', '배틀팩토리', '배틀프런티어', gate, '빌린 포켓몬으로 싸우고 교환'),
  c('facility', 'special', '배틀룰렛', '배틀프런티어', gate, '룰렛 효과 속 배틀'),
  c('facility', 'special', '배틀캐슬', '배틀프런티어', gate, '캐슬포인트로 회복·정보'),
  c('facility', 'special', '배틀스테이지', '배틀프런티어', gate, '포켓몬 한 마리로 타입별 연승'),
]

// 브릴리언트 다이아몬드·샤이닝 펄 스테이지 목록(stages.ts SINNOH)은 이름이 조금 다르고 없는 장소가 있음 → 가까운 스테이지로
const BDSP_GATE: Record<string, string> = {
  입지호수근처: '입지호수',
  무쇠게이트: '무쇠탄갱',
  영원의숲: '영원의 숲',
  '골짜기 발전소': '골짜기발전소',
  '숲의 양옥집': '영원의 숲',
  '자랑의 뒷마당': '212번도로',
  선단신전: '217번도로',
}
const bdspGates = (list: Content[]): Content[] => list.map((x) => ({ ...x, gate: BDSP_GATE[x.gate] ?? x.gate }))

// ======================= 하나 =======================
// 출처: serebii.net (블랙·화이트 / 블랙2·화이트2의 이벤트·선물·전설 포켓몬 목록), 한국어 이름은 포켓몬 위키(ko.fandom.com)·WikiDex
const UNOVA_STARTERS: Record<string, number> = { snivy: 5, tepig: 5, oshawott: 5 }
/** 칠보박물관에서 복원할 수 있는 화석 (모두 Lv.25) */
const OLD_FOSSILS = {
  omanyte: 'helix-fossil',
  kabuto: 'dome-fossil',
  aerodactyl: 'old-amber',
  lileep: 'root-fossil',
  anorith: 'claw-fossil',
  cranidos: 'skull-fossil',
  shieldon: 'armor-fossil',
}
const UNOVA_FOSSILS = { tirtouga: 'cover-fossil', archen: 'plume-fossil' }
const UNOVA_RESTORE = (gate: string): Content[] => [
  get(c('fossil', 'gimmick', '옛날 화석', '태엽산', '태엽산', '엔딩 후 · 원작: 날마다 하나씩 받음'), 'twist-fossil', 'fossil', fossils(25, OLD_FOSSILS), { pick: true, cond: { league: true } }),
  get(c('fossil', 'visit', '화석 복원', '칠보시티 칠보박물관', gate), 'restore', 'restore', fossils(25, { ...UNOVA_FOSSILS, ...OLD_FOSSILS })),
]
/** 칠현인: 엔딩 후 하나 각지에 숨어 있음. 핸섬에게 붙잡히기 전에 기술머신을 줌 */
const sage = (name: string, place: string, id: string, move: string, foes = false): Content => {
  const ct = c('event', foes ? 'special' : 'visit', `칠현인 ${name}`, place, place, `엔딩 후${foes ? ' · 플라스마단이 지키고 있음' : ''}`)
  return (foes ? duel : quest)(ct, `sage-${id}`, `숨어 있던 칠현인 ${josa(name, '을', '를')} 찾아냈다. ${josa(name, '은', '는')} 기술머신을 건네고 핸섬을 따라갔다.`, {
    reward: [[`move:${move}`, 1]],
    cond: { league: true },
  })
}

const UNOVA_BW: Content[] = [
  c('gym', 'special', '성신 체육관 (덴트·팟·콘)', '성신시티', '2번도로', '고른 스타팅에게 유리한 타입 (풀·불꽃·물)'),
  c('gym', 'special', '칠보 체육관 (알로에)', '칠보시티', '3번도로', '노말 타입'),
  c('gym', 'special', '구름 체육관 (아티)', '구름시티', '바람개비숲', '벌레 타입'),
  c('gym', 'special', '뇌문 체육관 (카밀레)', '뇌문시티', '4번도로', '전기 타입'),
  c('gym', 'special', '물풍경 체육관 (야콘)', '물풍경시티', '물풍경도개교', '땅 타입'),
  c('gym', 'special', '궐수 체육관 (풍란)', '궐수시티', '전기돌동굴', '비행 타입'),
  c('gym', 'special', '설화 체육관 (담죽)', '설화시티', '태엽산', '얼음 타입'),
  c('gym', 'special', '쌍용 체육관 (사간 / 아이리스)', '쌍용시티', '9번도로', '드래곤 타입 · 블랙은 사간, 화이트는 아이리스'),

  duel(c('event', 'special', '라이벌 벨·체렌 (마름꽃마을)', '마름꽃마을 주인공의 방', '1번도로', '첫 승부 · 두 사람과 차례로'), 'rival-1', '방은 엉망이 되었지만 첫 승부를 모두 이겼다! 셋은 주박사의 연구소로 향했다.'),
  duel(c('event', 'visit', 'N (넝쿨마을)', '넝쿨마을 광장', '1번도로', '플라스마단의 연설 뒤에 나타난 청년'), 'n-1', 'N은 네 포켓몬의 목소리를 더 듣고 싶다는 알 수 없는 말을 남기고 떠났다.'),
  rival('벨', '2번도로', '2번도로', 'bianca-2', '벨은 다음에는 지지 않겠다며 성신시티로 달려갔다.'),
  rival('체렌', '성신시티 트레이너스쿨', '2번도로', 'cheren-2', '체렌은 상태이상을 다루는 법을 다시 확인하겠다며 칠판으로 돌아갔다.'),
  duel(c('event', 'gimmick', '꿈터의 플라스마단', '꿈터', '꿈터', '몽나를 괴롭히는 두 사람'), 'dreamyard', '몽얌나가 보여 준 환상에 놀란 플라스마단이 달아났다. 남겨진 꿈의연기를 연구소에 전해 주었다.'),
  duel(c('event', 'special', '라이벌 체렌 (3번도로)', '3번도로', '3번도로'), 'cheren-3', '승부가 끝나자마자 플라스마단이 아이의 포켓몬을 빼앗아 달아났다. 체렌이 상처약을 나누어 주었다.', {
    reward: [['super-potion', 1]],
  }),
  duel(c('event', 'visit', '지하수맥굴의 플라스마단', '지하수맥굴', '지하수맥굴', '아이의 포켓몬을 되찾기'), 'wellspring', '빼앗긴 포켓몬을 아이에게 돌려주었다. 유치원 아이들이 답례로 볼을 주었다.', {
    reward: [['heal-ball', 3]],
    cond: { quest: ['cheren-3'] },
  }),
  duel(c('event', 'visit', 'N (칠보시티)', '칠보박물관 앞', '3번도로'), 'n-2', 'N은 아무도 보지 못한 것을 보고 싶다며, 전설의 포켓몬 이야기를 꺼내고 사라졌다.'),
  duel(c('event', 'gimmick', '도둑맞은 드래곤의 뼈', '바람개비숲', '바람개비숲', '칠보박물관에서 달아난 플라스마단 추적'), 'dragon-skull', '플라스마단에게서 드래곤의 뼈를 되찾아 알로에에게 돌려주었다. 답례로 달의돌을 받았다.', {
    reward: [['moon-stone', 1]],
    cond: { badges: 2 },
  }),
  duel(c('event', 'visit', '구름시티의 플라스마단', '구름시티', '바람개비숲', '벨의 몽나를 빼앗아 간 곳'), 'castelia', '숨어 있던 건물을 찾아내 벨의 몽나를 되찾았다. 게치스는 포켓몬의 해방을 이야기하며 물러갔다.', {
    cond: { quest: ['dragon-skull'] },
  }),
  rival('벨', '구름시티 게이트', '바람개비숲', 'bianca-3', '벨은 몽나와 함께 더 강해지겠다고 했다.', { badges: 3 }),
  rival('체렌', '4번도로', '4번도로', 'cheren-4', '체렌은 강해진다는 것이 무엇인지 생각에 잠겼다.', { badges: 3 }),
  duel(c('event', 'visit', '뇌문시티의 플라스마단', '뇌문시티', '4번도로', '붙잡힌 할아버지 돕기'), 'nimbasa', '플라스마단에게 몰려 있던 자전거가게 할아버지를 구해 주었다. 플라스마단은 유원지로 달아났다.'),
  duel(c('event', 'special', 'N (관람차)', '뇌문시티 유원지', '4번도로'), 'n-3', '관람차 안에서 N은 자신이 플라스마단의 왕이라고 밝혔다.', { cond: { quest: ['nimbasa'] } }),
  rival('체렌', '5번도로', '5번도로', 'cheren-5', '승부를 지켜보던 카밀레가 도개교를 내려 주었다.', { badges: 4 }),
  rival('벨', '물풍경시티', '물풍경도개교', 'bianca-4', '벨은 모두가 강해질 수는 없지만 하고 싶은 일을 찾겠다고 했다.'),
  duel(c('event', 'gimmick', '냉동컨테이너의 플라스마단', '냉동컨테이너', '냉동컨테이너', '야콘의 부탁'), 'cold-storage', '컨테이너 안에서 떨고 있던 칠현인 비오와 플라스마단을 찾아냈다. 야콘이 체육관의 문을 열어 주었다.'),
  duel(c('event', 'gimmick', '전기돌동굴의 플라스마단·N', '전기돌동굴', '전기돌동굴', '떠 있는 돌 밀기 · N과 승부'), 'chargestone', 'N은 너는 이상도 진실도 아닌 다른 답을 가진 트레이너라고 말했다. 뒤따라온 주박사가 행복의알을 건네주었다.', {
    reward: [['lucky-egg', 1]],
    cond: { badges: 5, quest: ['cold-storage'] },
  }),
  rival('체렌', '7번도로', '7번도로', 'cheren-6', '노간주는 체렌에게 강해져서 무엇을 하고 싶은지 물었다.', { badges: 6 }),
  duel(c('event', 'gimmick', '용나선탑의 플라스마단', '용나선탑', '용나선탑', '꼭대기까지 추적'), 'dragonspiral-tower', '꼭대기에 닿았을 때 N은 이미 전설의 드래곤포켓몬을 깨운 뒤였다. N은 또 한 마리의 드래곤포켓몬을 찾아 자신을 막아 보라고 했다.', {
    cond: { badges: 7 },
  }),
  duel(c('event', 'gimmick', '고대의 성의 플라스마단', '고대의 성 아래쪽', '고대의 성 (아래쪽)', '전설의 돌을 찾아서'), 'relic-castle', '게치스는 이곳에 돌이 없다는 것을 확인하고 물러갔다. 칠보박물관의 알로에에게서 연락이 왔다.', {
    cond: { quest: ['dragonspiral-tower'] },
  }),
  quest(c('event', 'visit', '칠보박물관의 하얀 돌·검은 돌', '칠보시티 칠보박물관', '3번도로', '고대의 성에 다녀온 뒤'), 'legend-stone', '사막에서 발굴되어 박물관에 잠들어 있던 돌을 받았다. 전설의 드래곤포켓몬이 모습을 바꾼 것이라고 한다.', {
    cond: { quest: ['relic-castle'] },
  }),
  duel(c('event', 'special', '라이벌 벨 (8번도로)', '8번도로', '8번도로'), 'bianca-5', '벨은 여행을 떠나길 잘했다며 회복약을 나누어 주었다.', { reward: [['full-restore', 1]], cond: { badges: 7 } }),
  quest(c('event', 'visit', '주박사 (쌍용시티)', '쌍용시티', '9번도로', '쌍용 체육관을 이긴 뒤'), 'juniper', '주박사가 포켓몬리그로 가는 길을 알려 주며 마스터볼을 건네주었다.', { reward: [['master-ball', 1]], cond: { badges: 8 } }),
  duel(c('event', 'special', '라이벌 체렌 (10번도로)', '10번도로', '10번도로'), 'cheren-7', '체렌과 벨은 챔피언로드의 문 앞에서 응원을 보냈다. 벨이 기력의덩어리를 건네주었다.', {
    reward: [['max-revive', 1]],
    cond: { badges: 8 },
  }),
  sage('로트', '18번도로', 'rood', 'double-team'),
  sage('아줄', '꿈터', 'gorm', 'swords-dance'),
  sage('녹시', '고대의 성', 'ryoku', 'calm-mind', true),
  sage('비오', '냉동컨테이너', 'zinzolin', 'hone-claws'),
  sage('스므라', '전기돌동굴', 'bronius', 'rock-polish', true),
  sage('쟈로', '14번도로', 'giallo', 'bulk-up'),
  rival('벨', '마름꽃마을 · 엔딩 후', '1번도로', 'bianca-6', '벨은 주박사의 연구를 돕기로 했다고 한다.', { league: true }),
  rival('체렌', '챔피언로드 · 엔딩 후', '챔피언로드', 'cheren-8', '체렌은 왜 강해지고 싶은지 조금은 알 것 같다고 했다.', { league: true }),
  duel(c('event', 'special', '챔피언 노간주', '포켓몬리그', '챔피언로드', '엔딩 후 · 하나지방의 챔피언'), 'alder', '노간주를 이겼다! 노간주는 즐거운 승부였다며 크게 웃었다.', { cond: { league: true } }),
  duel(c('event', 'special', '난천 (물결마을)', '물결마을 별장', '13번도로', '엔딩 후 · 신오지방의 챔피언'), 'cynthia', '난천을 이겼다! 난천은 이 지방의 신화를 더 조사해 보겠다고 했다.', { cond: { league: true } }),

  quest(c('item', 'visit', '다우징머신', '칠보시티 (벨)', '3번도로'), 'dowsing-machine', '벨이 다우징머신을 나누어 주었다.'),
  from(c('item', 'gimmick', '라이트스톤 / 다크스톤', '칠보시티 칠보박물관', '3번도로', '블랙은 라이트스톤, 화이트는 다크스톤'), 'legend-stone'),

  get(c('gift', 'visit', '주리비얀 / 뚜꾸리 / 수댕이', '마름꽃마을 주박사', '1번도로'), 'starters', 'gift', UNOVA_STARTERS, { pick: true }),
  get(c('gift', 'visit', '야나프 / 바오프 / 앗차프', '꿈터', '꿈터', '원작: 스타팅에 따라 한 마리'), 'monkeys', 'gift', { pansage: 10, pansear: 10, panpour: 10 }, { pick: true }),
  get(c('gift', 'gimmick', '조로아', '구름시티', '바람개비숲', '세레비를 잡은 뒤 · 원작은 배포된 세레비 필요'), 'zorua', 'gift', { zorua: 10 }, { cond: { caught: ['celebi'] } }),
  get(c('gift', 'visit', '활화르바 알', '18번도로 집', '18번도로'), 'larvesta-egg', 'gift', { larvesta: 1 }),
  get(c('gift', 'visit', '잉어킹 판매', '원더브리지', '원더브리지', '500원에 잉어킹'), 'magikarp', 'gift', { magikarp: 5 }, { money: 500 }),
  get(
    c('gift', 'gimmick', '게임 내 교환', '하나 각지', '물풍경도개교', '파티의 포켓몬을 건네주고 교환'),
    'trades',
    'trade',
    trades({ 'basculin-red-striped': 'minccino', emolga: 'boldore', munchlax: 'cinccino', rotom: 'ditto' }),
  ),
  get(c('fossil', 'gimmick', '덮개화석 / 깃털화석', '고대의 성', '고대의 성', '둘 중 하나 선택'), 'relic-fossil', 'fossil', fossils(25, UNOVA_FOSSILS), { pick: true }),
  ...UNOVA_RESTORE('3번도로'),

  get(c('special', 'gimmick', '깜놀버슬 (6번도로)', '6번도로', '6번도로', '아이템인 척하는 포켓몬'), 'foongus-6', 'battle', { foongus: 20 }),
  get(c('special', 'gimmick', '깜놀버슬·뽀록나 (10번도로)', '10번도로', '10번도로', '아이템인 척하는 포켓몬'), 'foongus-10', 'battle', { foongus: 30, amoonguss: 40 }),
  get(c('special', 'gimmick', '조로아크', '미혹의 숲', '미혹의 숲', '라이코·앤테이·스이쿤을 잡은 뒤 · 원작은 배포된 세 마리 중 하나 필요'), 'zoroark', 'battle', { zoroark: 25 }, {
    cond: { caught: ['raikou', 'entei', 'suicune'] },
  }),
  get(c('special', 'gimmick', '몽얌나 (금요일)', '꿈터 지하', '꿈터', '엔딩 후 금요일에만'), 'musharna', 'battle', { musharna: 50 }, { cond: { league: true, weekday: 5 } }),
  get(c('special', 'gimmick', '불카모스', '고대의 성 깊은 방', '고대의 성 (깊은 방)', '엔딩 후'), 'volcarona', 'battle', { volcarona: 70 }, { cond: { league: true } }),
  wild(c('special', 'visit', '흔들리는 풀숲·흙먼지·물거품', '하나 각지', '1번도로', '원작: 가끔 생기는 자리 · 야생에서 낮은 확률로 나타남')),

  get(c('legend', 'special', '비크티니', '리버티가든섬', '바람개비숲', '원작은 배포된 리버티티켓 전용'), 'victini', 'battle', { victini: 15 }, MYTH),
  get(c('legend', 'gimmick', '레시라무 / 제크로무', 'N의 성', '챔피언로드', '칠보박물관의 돌 · 원작은 N과 싸우기 직전 (블랙은 레시라무, 화이트는 제크로무)'), 'dragons', 'battle', { reshiram: 50, zekrom: 50 }, {
    cond: { league: true, quest: ['legend-stone'] },
  }),
  get(c('legend', 'gimmick', '코바르온', '궐수의 동굴 길잡이의 공간', '길잡이의 공간'), 'cobalion', 'battle', { cobalion: 42 }),
  get(c('legend', 'gimmick', '비리디온', '바람개비숲', '바람개비숲', '코바르온을 만난 뒤'), 'virizion', 'battle', { virizion: 42 }, { cond: { caught: ['cobalion'] } }),
  get(c('legend', 'gimmick', '테라키온', '챔피언로드 시련의 석굴', '시련의 석굴', '코바르온을 만난 뒤'), 'terrakion', 'battle', { terrakion: 42 }, { cond: { caught: ['cobalion'] } }),
  get(c('legend', 'special', '토네로스 / 볼트로스', '하나 각지 (배회)', '7번도로', '배지를 모두 모은 뒤 · 블랙은 토네로스, 화이트는 볼트로스'), 'genies', 'roam', { 'tornadus-incarnate': 40, 'thundurus-incarnate': 40 }, { cond: { badges: 8 } }),
  get(c('legend', 'gimmick', '랜드로스', '풍요의 사당', '풍요의 사당', '토네로스·볼트로스 필요'), 'landorus', 'battle', { 'landorus-incarnate': 70 }, {
    cond: { caught: ['tornadus-incarnate', 'thundurus-incarnate'] },
  }),
  get(c('legend', 'gimmick', '큐레무', '자이언트홀', '자이언트홀 (숲속 동굴)', '엔딩 후'), 'kyurem', 'battle', { kyurem: 75 }, { cond: { league: true } }),

  tower(c('facility', 'special', '배틀서브웨이', '뇌문시티', '4번도로', '열차 칸마다 트레이너와 연승')),
  c('minigame', 'special', '포켓몬 뮤지컬', '뇌문시티', '4번도로'), // 확인필요
]

const UNOVA_B2W2: Content[] = [
  c('gym', 'special', '부채 체육관 (체렌)', '부채시티', '산가지목장', '노말 타입'),
  c('gym', 'special', '모란만 체육관 (보미카)', '모란만시티', '산가지목장', '독 타입'),
  c('gym', 'special', '구름 체육관 (아티)', '구름시티', '모란만콤비나트', '벌레 타입'),
  c('gym', 'special', '뇌문 체육관 (카밀레)', '뇌문시티', '4번도로', '전기 타입'),
  c('gym', 'special', '물풍경 체육관 (야콘)', '물풍경시티', '물풍경도개교', '땅 타입'),
  c('gym', 'special', '궐수 체육관 (풍란)', '궐수시티', '전기돌동굴', '비행 타입'),
  c('gym', 'special', '쌍용 체육관 (사간)', '쌍용시티', '11번도로', '드래곤 타입'),
  c('gym', 'special', '기하 체육관 (시즈)', '기하시티', '9번도로', '물 타입'),

  rival('휴이', '부채시티', '19번도로', 'rival-1', '휴이는 5년 전 플라스마단에게 빼앗긴 여동생의 쌔비냥을 되찾겠다고 했다.'),
  quest(c('event', 'visit', '길을 잃은 하데리어', '산가지목장', '산가지목장', '목장 주인의 부탁'), 'ranch', '목장 안쪽에서 하데리어를 찾아 주었다. 곁에 있던 플라스마단은 허둥지둥 달아났다.'),
  rival('휴이', '산가지목장', '산가지목장', 'rival-2', '휴이는 이 정도면 함께 싸울 만하다며 고개를 끄덕였다.'),
  duel(c('event', 'visit', '모란만시티의 플라스마단', '모란만시티', '모란만콤비나트', '휴이와 함께 추적'), 'virbank', '휴이와 함께 플라스마단을 쫓아냈다. 휴이는 배를 타고 구름시티로 향했다.', { cond: { badges: 2 } }),
  duel(c('event', 'gimmick', '구름하수도의 플라스마단', '구름하수도', '구름하수도', '휴이와 함께'), 'sewers', '하수도에 숨어 있던 플라스마단이 달아났다. 그 자리에 포켓몬의 힘을 연구한다는 아크로마가 나타났다.'),
  duel(c('event', 'special', '아크로마 (4번도로)', '4번도로', '4번도로', '길을 막은 암팰리스를 움직인 뒤'), 'colress-1', '아크로마는 포켓몬의 힘을 끌어내는 방법을 찾고 있다고 했다. 답례로 타우린을 받았다.', {
    reward: [['protein', 1]],
    cond: { badges: 3 },
  }),
  duel(c('event', 'visit', '뇌문시티의 플라스마단', '뇌문시티', '4번도로'), 'nimbasa', '플라스마단을 쫓아냈다. 새로운 플라스마단은 하나지방을 힘으로 차지하려 하고 있다.', { cond: { badges: 4 } }),
  duel(c('event', 'visit', '로트 (옛 플라스마단의 집)', '물풍경시티', '물풍경도개교', '플라스마단을 떠난 사람들'), 'rood', '로트는 이곳에서 돌려주지 못한 포켓몬들을 돌보며 N을 기다린다고 했다. 네게라면 맡길 수 있는 포켓몬이 있다고 한다.'),
  duel(c('event', 'special', '플라스마 프리깃 (물풍경시티)', '물풍경시티 앞바다', '물풍경도개교', '날아오른 배 · 갑판의 플라스마단'), 'frigate-1', '갑판의 플라스마단을 이겼지만 다크 트리니티에게 붙잡혀 배 밖으로 쫓겨났다. 배는 하늘로 떠올라 사라졌다.', {
    cond: { badges: 5 },
  }),
  quest(c('event', 'visit', '주박사 (타워오브해븐)', '타워오브해븐', '타워오브해븐'), 'juniper-tower', '탑을 찾은 주박사가 행복의알을 건네주었다.', { reward: [['lucky-egg', 1]] }),
  quest(c('event', 'visit', '주박사 (궐수시티)', '궐수시티', '전기돌동굴', '궐수 체육관을 이긴 뒤'), 'juniper-mistralton', '산로마을로 가는 비행기를 알려 준 주박사가 마스터볼을 건네주었다.', {
    reward: [['master-ball', 1]],
    cond: { badges: 6 },
  }),
  rival('휴이', '물결마을', '리버스마운틴', 'rival-3', '휴이는 플라스마단의 배를 반드시 찾아내겠다고 했다.'),
  duel(c('event', 'visit', '보배마을의 비오', '보배마을', '13번도로', '큐레무의 옛이야기가 전해지는 마을'), 'lacunosa', '비오는 하나지방을 얼려 버리겠다고 큰소리치고 물러갔다.'),
  duel(c('event', 'gimmick', '얼어붙은 쌍용시티', '쌍용시티', '11번도로', '유전자쐐기를 노리는 플라스마단'), 'opelucid', '도시를 뒤덮은 얼음 속에서 플라스마단을 이겼지만, 다크 트리니티가 유전자쐐기를 가지고 달아났다.', { cond: { badges: 7 } }),
  duel(c('event', 'gimmick', '플라스마 프리깃 (21번수로)', '21번수로 앞바다', '해변동혈', '해변동혈을 지나 배에 올라탐'), 'frigate-2', '붙잡혀 있는 큐레무를 발견했지만 배가 자이언트홀로 날아올랐다.', { cond: { badges: 8, quest: ['opelucid'] } }),
  duel(c('event', 'gimmick', '플라스마 프리깃 (자이언트홀)', '자이언트홀', '자이언트홀', '비오·아크로마와 마지막 승부'), 'frigate-3', '아크로마는 포켓몬의 힘을 끌어내는 것은 트레이너와의 유대라는 답을 얻었다며 길을 내주었다.', { cond: { quest: ['frigate-2'] } }),
  duel(c('event', 'special', '다크 트리니티', '자이언트홀', '자이언트홀', '세 사람과 차례로'), 'shadow-triad', '다크 트리니티를 물리쳤다. 휴이는 그들이 데리고 있던 여동생의 쌔비냥을 되찾았다.', { cond: { quest: ['frigate-3'] } }),
  duel(c('event', 'special', '게치스 (자이언트홀)', '자이언트홀 깊은 곳', '자이언트홀', '전설의 드래곤포켓몬과 큐레무'), 'ghetsis', 'N이 데려온 드래곤포켓몬까지 삼킨 큐레무가 원래대로 돌아가고, 게치스는 다크 트리니티와 함께 사라졌다. 자이언트홀이 조용해졌다.', {
    cond: { quest: ['shadow-triad'] },
  }),
  duel(c('event', 'special', '라이벌 휴이 (챔피언로드)', '챔피언로드', '챔피언로드'), 'rival-4', '휴이는 포켓몬리그에서 이기고 오라며 기술머신을 건네주었다.', { reward: [['move:thunderbolt', 1]], cond: { badges: 8 } }),
  rival('휴이', '물결마을 · 엔딩 후', '리버스마운틴', 'rival-5', '휴이는 여동생과 쌔비냥이 건강하게 지낸다는 소식을 전해 주었다.', { league: true }),
  rival('휴이', '물풍경시티 · 엔딩 후', '물풍경도개교', 'rival-6', '휴이는 포켓몬 월드 토너먼트에서 다시 만나자고 했다.', { league: true }),
  duel(c('event', 'special', 'N (N의 성)', 'N의 성', '챔피언로드', '엔딩 후 · 제크로무 / 레시라무와 승부'), 'n-castle', 'N은 진실과 이상이 함께 있는 세상을 이야기하며 돌을 맡겼다. 용나선탑에 가면 돌이 깨어날 것이라고 한다.', { cond: { league: true } }),
  duel(c('event', 'special', '아크로마 (P2래버러토리)', 'P2래버러토리', 'P2래버러토리', '엔딩 후'), 'colress-2', '연구를 이어 가던 아크로마와 멋진 승부를 했다. 아크로마가 마스터볼을 건네주었다.', { reward: [['master-ball', 1]], cond: { league: true } }),
  duel(c('event', 'special', '덴트·팟·콘 (성신시티)', '성신시티', '꿈터', '엔딩 후 · 세 사람과 차례로'), 'striaton-trio', '관장에서 물러난 세 사람은 더 넓은 세상에서 수행하고 있다고 한다.', { cond: { league: true } }),
  duel(c('event', 'special', '노간주 (산가지마을)', '산가지마을', '19번도로', '엔딩 후 · 전 챔피언'), 'alder', '노간주를 이겼다! 노간주는 새 챔피언의 탄생을 기뻐했다.', { cond: { league: true } }),
  duel(c('event', 'special', '난천 (물결마을)', '물결마을 별장', '리버스마운틴', '엔딩 후 · 신오지방의 챔피언'), 'cynthia', '난천을 이겼다! 난천은 또 휴가를 오겠다고 했다.', { cond: { league: true } }),
  duel(c('event', 'special', '뱅가', '블랙시티 / 화이트포레스트', '15번도로', '엔딩 후 · 노간주의 손자 · 두 버전의 엔트리와 차례로'), 'benga', '뱅가를 이겼다! 뱅가는 산가지마을의 할아버지 집에 선물을 두고 가겠다고 했다.', { cond: { league: true } }),

  quest(c('event', 'visit', '마음의 공동', '20번도로', '20번도로', '엔딩 후 · 주박사와 함께'), 'cave-of-being', '동굴에서 세 개의 빛이 하나지방 곳곳으로 날아갔다. 주박사가 빛의 뒤를 쫓아 달라고 부탁했다.', { cond: { league: true } }),

  quest(c('item', 'gimmick', '초승달깃털', '스트레인저 하우스', '스트레인저 하우스', '움직이는 가구 사이로 지나감'), 'lunar-wing', '악몽에 시달리던 소녀의 기억을 따라가 방 안쪽에서 초승달깃털을 찾았다.'),
  quest(c('item', 'visit', '화산의돌', '18번도로 절벽 위', '18번도로'), 'magma-stone', '절벽 위에 숨겨져 있던 화산의돌을 찾았다. 리버스마운틴 깊은 곳과 이어져 있는 돌이라고 한다.', { cond: { league: true } }),
  from(c('item', 'gimmick', '라이트스톤 / 다크스톤', 'N의 성', '챔피언로드', '블랙2는 다크스톤, 화이트2는 라이트스톤'), 'n-castle'),

  get(c('gift', 'visit', '주리비얀 / 뚜꾸리 / 수댕이', '부채시티 벨', '19번도로'), 'starters', 'gift', UNOVA_STARTERS, { pick: true }),
  get(c('gift', 'gimmick', '조로아', '물풍경시티 로트', '물풍경도개교', 'N이 돌보던 포켓몬'), 'zorua', 'gift', { zorua: 25 }, { cond: { quest: ['rood'] } }),
  get(c('gift', 'visit', '사철록', '6번도로 연구소', '6번도로'), 'deerling', 'gift', { deerling: 30 }),
  get(c('gift', 'gimmick', '이브이', '구름시티 꿈 연구실', '모란만콤비나트', '엔딩 후'), 'eevee', 'gift', { eevee: 10 }, { cond: { league: true } }),
  get(c('gift', 'visit', '핑복 알', '칠보시티', '바람개비숲'), 'happiny-egg', 'gift', { happiny: 1 }),
  get(c('gift', 'gimmick', '딥상어동 / 미뇽', '산가지마을 노간주의 집', '19번도로', '뱅가를 이긴 뒤 · 원작: 버전에 따라 한 마리, 색이 다름'), 'benga-gift', 'gift', { gible: 1, dratini: 1 }, { cond: { quest: ['benga'] } }),
  get(c('gift', 'visit', '잉어킹 판매', '원더브리지', '원더브리지', '500원에 잉어킹'), 'magikarp', 'gift', { magikarp: 5 }, { money: 500 }),
  get(
    c('gift', 'gimmick', '게임 내 교환', '하나 각지', '4번도로', '파티의 포켓몬을 건네주고 교환'),
    'trades',
    'trade',
    trades({ petilil: 'cottonee', cottonee: 'petilil', gigalith: 'emolga', tangrowth: 'mantine', rotom: 'ditto', ambipom: 'excadrill', alakazam: 'hippowdon' }),
  ),
  get(c('fossil', 'visit', '덮개화석 / 깃털화석', '칠보시티 알로에', '바람개비숲', '둘 중 하나 선택'), 'lenora-fossil', 'fossil', fossils(25, UNOVA_FOSSILS), { pick: true }),
  ...UNOVA_RESTORE('바람개비숲'),

  get(c('special', 'gimmick', '워글 / 버랜지나', '4번도로', '4번도로', '원작: 정해진 요일에만 · 블랙2는 버랜지나, 화이트2는 워글'), 'braviary', 'battle', { braviary: 25, mandibuzz: 25 }),
  get(c('special', 'gimmick', '깜놀버슬 (6번도로)', '6번도로', '6번도로', '아이템인 척하는 포켓몬'), 'foongus-6', 'battle', { foongus: 29 }),
  get(c('special', 'gimmick', '깜놀버슬 (7번도로)', '7번도로', '7번도로', '아이템인 척하는 포켓몬'), 'foongus-7', 'battle', { foongus: 36 }),
  get(c('special', 'gimmick', '뽀록나 (11번도로)', '11번도로', '11번도로', '아이템인 척하는 포켓몬'), 'amoonguss-11', 'battle', { amoonguss: 47 }),
  get(c('special', 'gimmick', '뽀록나 (23번도로)', '23번도로', '23번도로', '아이템인 척하는 포켓몬'), 'amoonguss-23', 'battle', { amoonguss: 56 }),
  get(c('special', 'gimmick', '불카모스', '고대의 성 깊은 방', '고대의 성 (깊은 방)', '퀘이크배지를 받은 뒤'), 'volcarona', 'battle', { volcarona: 35 }, { cond: { badges: 5 } }),
  get(c('special', 'gimmick', '탱탱겔', '물결만', '물결마을', '원작: 정해진 요일에만'), 'jellicent', 'battle', { 'jellicent-male': 40 }),
  get(c('special', 'gimmick', '암팰리스', '해변동혈', '해변동혈', '아크로마머신으로 움직임'), 'crustle', 'battle', { crustle: 42 }, { cond: { badges: 8 } }),
  get(c('special', 'gimmick', '액스라이즈', '자연보호구역', '자연보호구역', '원작: 색이 다른 포켓몬'), 'haxorus', 'battle', { haxorus: 60 }),
  wild(c('special', 'visit', '흔들리는 풀숲·흙먼지·물거품', '하나 각지', '19번도로', '원작: 가끔 생기는 자리 · 야생에서 낮은 확률로 나타남')),
  wild(c('special', 'gimmick', '은혈 포켓몬', '하나 각지의 은혈', '20번도로', '원작: 풀숲 안쪽에 숨겨진 구멍 · 그 장소의 풀숲에서 아주 낮은 확률로 나타남')),

  get(c('legend', 'gimmick', '코바르온', '13번도로', '13번도로'), 'cobalion', 'battle', { cobalion: 45 }),
  get(c('legend', 'gimmick', '비리디온', '11번도로', '11번도로'), 'virizion', 'battle', { virizion: 45 }),
  get(c('legend', 'gimmick', '테라키온', '22번도로', '22번도로'), 'terrakion', 'battle', { terrakion: 45 }),
  get(c('legend', 'gimmick', '제크로무 / 레시라무', '용나선탑', '용나선탑', 'N을 이긴 뒤 · 블랙2는 제크로무, 화이트2는 레시라무'), 'dragons', 'battle', { zekrom: 70, reshiram: 70 }, { cond: { quest: ['n-castle'] } }),
  get(c('legend', 'gimmick', '큐레무', '자이언트홀', '자이언트홀', '제크로무·레시라무를 잡은 뒤'), 'kyurem', 'battle', { kyurem: 70 }, { cond: { league: true, caught: ['zekrom', 'reshiram'] } }),
  get(c('legend', 'special', '라티아스 / 라티오스', '꿈터', '꿈터', '블랙2는 라티오스, 화이트2는 라티아스'), 'latis', 'battle', { latias: 68, latios: 68 }, { cond: { league: true } }),
  get(c('legend', 'gimmick', '유크시', '칠보시티 칠보박물관 앞', '바람개비숲', '마음의 공동을 찾은 뒤'), 'uxie', 'battle', { uxie: 65 }, { cond: { quest: ['cave-of-being'] } }),
  get(c('legend', 'gimmick', '엠라이트', '타워오브해븐', '타워오브해븐', '마음의 공동을 찾은 뒤'), 'mesprit', 'battle', { mesprit: 65 }, { cond: { quest: ['cave-of-being'] } }),
  get(c('legend', 'gimmick', '아그놈', '23번도로', '23번도로', '마음의 공동을 찾은 뒤'), 'azelf', 'battle', { azelf: 65 }, { cond: { quest: ['cave-of-being'] } }),
  get(c('legend', 'gimmick', '레지락', '땅밑유적 바위산의 방', '바위산의 방'), 'regirock', 'battle', { regirock: 65 }),
  get(c('legend', 'gimmick', '레지아이스', '땅밑유적 빙산의 방', '빙산의 방', '레지락을 잡은 뒤 · 원작: 화이트2의 열쇠 필요'), 'regice', 'battle', { regice: 65 }, { cond: { caught: ['regirock'] } }),
  get(c('legend', 'gimmick', '레지스틸', '땅밑유적 쇠철의 방', '쇠철의 방', '레지락을 잡은 뒤 · 원작: 블랙2의 열쇠 필요'), 'registeel', 'battle', { registeel: 65 }, { cond: { caught: ['regirock'] } }),
  get(c('legend', 'gimmick', '레지기가스', '태엽산', '태엽산', '레지락·레지아이스·레지스틸 필요'), 'regigigas', 'battle', { regigigas: 68 }, { cond: { caught: ['regirock', 'regice', 'registeel'] } }),
  get(c('legend', 'gimmick', '크레세리아', '원더브리지', '원더브리지', '초승달깃털 필요'), 'cresselia', 'battle', { cresselia: 68 }, { cond: { quest: ['lunar-wing'] } }),
  get(c('legend', 'gimmick', '히드런', '리버스마운틴', '리버스마운틴', '엔딩 후 · 화산의돌 필요'), 'heatran', 'battle', { heatran: 68 }, { cond: { league: true, quest: ['magma-stone'] } }),
  get(c('legend', 'special', '케르디오', '이벤트', '설화의 습지초원', '원작은 배포 이벤트 전용'), 'keldeo', 'gift', { 'keldeo-ordinary': 15 }, MYTH),
  get(c('legend', 'special', '메로엣타', '이벤트', '구름시티', '원작은 배포 이벤트 전용'), 'meloetta', 'gift', { 'meloetta-aria': 50 }, MYTH),
  get(c('legend', 'special', '게노세크트', '이벤트', 'P2래버러토리', '원작은 배포 이벤트 전용'), 'genesect', 'gift', { genesect: 15 }, MYTH),

  tower(c('facility', 'special', '배틀서브웨이', '뇌문시티', '4번도로', '열차 칸마다 트레이너와 연승')),
  c('facility', 'special', '포켓몬 월드 토너먼트', '물풍경시티', '물풍경도개교', '역대 관장·챔피언과 토너먼트'),
  c('minigame', 'special', '포켓우드', '모란만시티', '모란만콤비나트', '영화 촬영'),
  c('minigame', 'special', '조인애버뉴', '구름시티 북쪽', '모란만콤비나트', '상점가 키우기'),
]

// ======================= 칼로스 (6세대) =======================
// 출처: serebii.net 의 X·Y 페이지 (Pokéarth Kalos, Gift·Interactable·Legendary Pokémon, Team Flare, TM/HM, Items, Looker)
const KALOS_FOSSILS = { tyrunt: 'jaw-fossil', amaura: 'sail-fossil' }
/** 엔딩 후 반짝임의 동굴의 바위에서 나오는 옛 화석 */
const KALOS_OLD_FOSSILS = { ...OLD_FOSSILS, ...UNOVA_FOSSILS }
/** 메가링을 강화하면 칼로스 곳곳에서 찾을 수 있는 메가스톤 */
const SUNDIAL_STONES = [
  'heracronite', 'pinsirite', 'alakazite', 'mawilite', 'tyranitarite', 'aggronite', 'medichamite', 'houndoominite', 'manectite', 'scizorite', 'gyaradosite', 'banettite', 'garchompite',
]

const KALOS_XY: Content[] = [
  c('gym', 'special', '백단 체육관 (비올라)', '백단시티', '3번도로', '벌레 타입'),
  c('gym', 'special', '삼채 체육관 (자크로)', '삼채시티', '반짝임의 동굴', '바위 타입 · 암벽 타기'),
  c('gym', 'special', '사라 체육관 (코르니)', '사라시티', '비춤의 동굴', '격투 타입'),
  c('gym', 'special', '비익 체육관 (후쿠지)', '비익시티', '12번도로', '풀 타입'),
  c('gym', 'special', '미르 체육관 (시트론)', '미르시티', '13번도로', '전기 타입 · 프리즘타워의 퀴즈 · 원작: 발전소를 되찾은 뒤'),
  c('gym', 'special', '후늬 체육관 (마슈)', '후늬시티', '14번도로', '페어리 타입 · 워프 패널'),
  c('gym', 'special', '향전 체육관 (고지카)', '향전시티', '17번도로', '에스퍼 타입'),
  c('gym', 'special', '이설 체육관 (우르프)', '이설시티', '19번도로', '얼음 타입 · 원작: 포켓몬마을에 있는 우르프를 찾아간 뒤'),

  duel(c('event', 'special', '사나 (수미마을)', '수미마을', '2번도로', '첫 포켓몬을 받은 뒤 첫 승부'), 'shauna-1', '첫 승부에서 이겼다! 세레나·사나·티에르노·트로바와 함께하는 여행이 시작되었다.'),
  quest(c('event', 'visit', '팬지의 학습장치', '백단시티', '3번도로', '백단 체육관을 이긴 뒤 · 관장 비올라의 언니'), 'alexa', '체육관을 나서자 기자 팬지가 축하한다며 학습장치를 건네주었다.', {
    reward: [['exp-share', 1]],
    cond: { badges: 1 },
  }),
  duel(c('event', 'special', '플라타느박사 (미르시티)', '미르시티 플라타느연구소', '4번도로', '이상해씨·파이리·꼬부기와 승부'), 'sycamore', '플라타느박사는 메가진화의 수수께끼를 풀어 달라며 관동지방의 포켓몬을 한 마리 고르게 해 주었다.'),
  duel(c('event', 'special', '티에르노 (5번도로)', '5번도로', '5번도로', '춤을 좋아하는 친구'), 'tierno-1', '티에르노는 춤추는 듯한 가재군의 움직임을 더 연구해 보겠다고 했다.'),
  quest(c('event', 'gimmick', '트리미앙 찾기', '파르팽 궁전', '6번도로', '미로 정원에서 달아난 트리미앙 쫓기'), 'poke-flute', '미로 정원에서 트리미앙을 찾아 주자 궁전의 주인이 포켓몬피리를 빌려주었다. 밤하늘에 불꽃이 터졌다.'),
  duel(c('event', 'special', '티에르노·트로바 (7번도로)', '7번도로', '7번도로', '원작: 세레나와 함께 태그배틀'), 'friends-1', '두 사람은 도감을 더 채우겠다며 배틀샤토를 나섰다.'),
  duel(c('event', 'gimmick', '반짝임의 동굴의 플레어단', '반짝임의 동굴', '반짝임의 동굴', '화석을 노리는 플레어단'), 'glittering-cave', '플레어단이 달아났다. 구해 준 화석 연구원이 답례로 화석을 하나 고르라고 했다.'),
  duel(c('event', 'visit', '10번도로의 플레어단', '10번도로', '10번도로', '늘어선 돌을 조사하는 플레어단'), 'route-10', '길에 늘어선 돌을 조사하던 플레어단을 쫓아냈다.'),
  duel(c('event', 'special', '코르니 (옥유마을)', '옥유마을', '10번도로', '루카리오 두 마리와 승부'), 'korrina-1', '코르니의 루카리오 한 마리가 네게서 눈을 떼지 못한다. 코르니는 사라 체육관에서 기다리겠다고 했다.'),
  rival('세레나', '사라시티 마스터타워', '비춤의 동굴', 'rival-1', '하나뿐인 메가링을 받을 사람은 네가 되었다. 콘콤부르는 먼저 사라 체육관의 배지를 받아 오라고 했다.'),
  duel(c('event', 'gimmick', '메가링과 코르니 (마스터타워 꼭대기)', '사라시티 마스터타워', '비춤의 동굴', '사라 체육관을 이긴 뒤 · 원작은 루카리오끼리 메가진화 승부'), 'mega-ring', '메가진화의 계승자로 인정받아 메가링과 루카리오나이트를 받았다. 코르니의 루카리오도 함께 가고 싶어 한다.', {
    reward: [['lucarionite', 1]],
    cond: { badges: 3, quest: ['rival-1'] },
  }),
  rival('세레나', '비익시티', '12번도로', 'rival-2', '세레나는 네 곁에 있으면 자신이 더 강해지는 것 같다고 했다.'),
  duel(c('event', 'visit', '13번도로의 플레어단', '13번도로', '13번도로', '발전소 앞을 막은 조무래기'), 'power-plant-pass', '달아난 조무래기가 발전소패스를 떨어뜨렸다.'),
  duel(c('event', 'gimmick', '칼로스발전소 해방', '칼로스발전소', '13번도로', '발전소패스 필요'), 'power-plant', '플레어단이 빼돌리던 전기가 미르시티로 돌아왔다. 프리즘타워에 다시 불이 켜졌다.', { cond: { badges: 4, quest: ['power-plant-pass'] } }),
  rival('세레나', '14번도로', '14번도로', 'rival-3', '승부를 마친 친구들은 근처의 으스스한 집을 구경하러 갔다.'),
  duel(c('event', 'gimmick', '볼 공장의 플레어단', '후늬시티 볼 공장', '14번도로', '후늬 체육관을 이긴 뒤 · 트로바와 함께'), 'ball-factory', '볼을 독차지하려던 플레어단을 몰아냈다. 사장이 마스터볼과 큰금구슬을 모두 건네주었다.', {
    reward: [['master-ball', 1], ['big-nugget', 1]],
    cond: { badges: 6 },
  }),
  duel(c('event', 'gimmick', '프로스트케이브의 플레어단', '프로스트케이브 안쪽', '프로스트케이브', '눈설왕을 괴롭히는 플레어단'), 'frost-cavern', '모미지가 물러갔다. 풀려난 눈설왕이 눈설왕나이트를 건네주었다.', { reward: [['abomasite', 1]] }),
  rival('세레나', '향전시티', '17번도로', 'rival-4', '세레나는 네게 한 번도 이기지 못하는 이유를 생각하기 시작했다.'),
  duel(c('event', 'special', '플라드리 카페', '미르시티 플라드리 카페', '17번도로', '향전 체육관을 이긴 뒤 · 플레어단 보스의 정체'), 'flare-cafe', '세상을 되돌리겠다고 선언한 플라드리가 책장 뒤의 래버러토리로 사라졌다.', { cond: { badges: 7 } }),
  duel(c('event', 'gimmick', '플라드리 래버러토리', '미르시티 플라드리 래버러토리', '17번도로', '플레어단의 과학자 다섯 명과 연달아 승부'), 'lysandre-labs', '엘리베이터키로 지하 깊은 곳에 내려가 3000년을 살아온 남자 AZ를 만났다. 최종병기는 끝내 옥유마을에서 깨어났다.', {
    reward: [['move:taunt', 1]],
    cond: { quest: ['flare-cafe'] },
  }),
  duel(c('event', 'gimmick', '플레어단 비밀기지', '옥유마을 플레어단 비밀기지', '17번도로', '플라드리와 두 번째 승부'), 'flare-hq', '최종병기에 힘을 빼앗기던 전설의 포켓몬이 눈을 떴다.', { cond: { quest: ['lysandre-labs'] } }),
  duel(c('event', 'special', '플라드리와 마지막 승부', '옥유마을 플레어단 비밀기지', '17번도로', '갸라도스가 메가진화함'), 'lysandre', '플라드리가 마지막으로 쏜 최종병기가 기지를 무너뜨렸다. 칼로스지방은 평화를 되찾았다.', { cond: { quest: ['flare-hq'] } }),
  duel(c('event', 'special', '플라타느박사 (배롱마을)', '배롱마을', '끝의 동굴', '플레어단을 막은 뒤'), 'sycamore-2', '플라타느박사는 플라드리를 말리지 못한 것을 뉘우치며, 너희에게 고맙다고 했다.', { cond: { quest: ['lysandre'] } }),
  duel(c('event', 'special', '사나·티에르노·트로바 (19번도로)', '19번도로', '19번도로', '다리 위에서 세 사람과 차례로'), 'friends-2', '세 친구는 저마다 여행에서 찾은 꿈을 들려주었다.', { cond: { badges: 7 } }),
  duel(c('event', 'special', '라이벌 세레나 (챔피언로드)', '챔피언로드', '챔피언로드', '포켓몬리그 앞에서'), 'rival-5', '세레나는 최고의 라이벌이 되어 주어 고맙다며 기력의덩어리를 건네주었다.', { reward: [['max-revive', 1]], cond: { badges: 8 } }),
  duel(c('event', 'special', 'AZ', '미르시티', '챔피언로드', '엔딩 후 · 3000년을 살아온 남자'), 'az', '승부를 마친 AZ의 얼굴에 웃음이 떠올랐다. 하늘에서 3000년 전에 헤어진 플라엣테가 내려와 AZ의 품에 안겼다.', { cond: { league: true } }),
  rival('세레나', '기남시티 · 엔딩 후', '챔피언로드', 'rival-6', '세레나는 앱솔나이트를 건네며, 다음에는 메가진화한 포켓몬끼리 겨루자고 했다.', { league: true, quest: ['tmv-pass'] }, [['absolite', 1]]),
  quest(c('event', 'visit', '메가링 강화', '향전시티 해시계', '17번도로', '엔딩 후 · 기남시티에서 세레나를 이긴 뒤 · 원작: 밤 8~9시에만 메가스톤이 보임'), 'sundial', '해시계의 빛으로 메가링이 더 강해졌다. 칼로스 곳곳에서 빛나는 메가스톤을 찾아냈다.', {
    reward: SUNDIAL_STONES.map((id) => [id, 1]),
    cond: { league: true, quest: ['mega-ring', 'rival-6'] },
  }),
  quest(c('event', 'visit', '카르네와의 만남', '미르시티 카페', '챔피언로드', '엔딩 후 · 챔피언 카르네'), 'diantha', '쉬고 있던 카르네가 자신의 랄토스를 맡기고 싶다며 가디안나이트를 함께 건네주었다.', { reward: [['gardevoirite', 1]], cond: { league: true } }),
  quest(c('event', 'gimmick', '핸섬 하우스', '미르시티 핸섬 하우스', '챔피언로드', '엔딩 후 · 핸섬티켓 다섯 장 찾기'), 'looker', '핸섬의 조수가 되어 뒷골목의 소녀 마티에르와 냐스퍼 모냥을 만났다. 얼마 뒤 포켓몬을 훔치는 괴한 에스프리가 나타났다.', { cond: { league: true } }),
  duel(c('event', 'special', '에스프리', '미르시티 플라드리 래버러토리', '챔피언로드', '엔딩 후 · 네 번 연달아 승부'), 'essentia', '슈트에 조종당하던 마티에르를 구했다. 크세로시키는 잘못을 뉘우치고 핸섬과 함께 떠났다.', { cond: { quest: ['looker'] } }),

  quest(c('item', 'visit', '홀로캐스터', '22번도로 (플라드리)', '22번도로'), 'holo-caster', '플라타느박사와 아는 사이라는 플라드리가 홀로캐스터를 선물해 주었다.'),
  from(c('item', 'gimmick', '포켓몬피리', '파르팽 궁전', '6번도로'), 'poke-flute'),
  from(c('item', 'gimmick', '메가링', '사라시티 마스터타워', '비춤의 동굴'), 'mega-ring'),
  from(c('item', 'visit', '발전소패스', '13번도로', '13번도로'), 'power-plant-pass'),
  from(c('item', 'gimmick', '엘리베이터키', '미르시티 플라드리 래버러토리', '17번도로'), 'lysandre-labs'),
  quest(c('item', 'visit', 'TMV패스', '미르시티 (플라타느박사)', '챔피언로드', '엔딩 후 · 기남시티로 가는 초고속철도'), 'tmv-pass', '플라타느박사가 챔피언이 된 것을 축하하며 TMV패스를 건네주었다.', { cond: { league: true } }),
  quest(c('item', 'visit', '부적금화', '파르팽 궁전', '6번도로'), 'amulet-coin', '궁전 안에서 부적금화를 찾았다.', { reward: [['amulet-coin', 1]] }),
  quest(c('item', 'visit', '캥카나이트', '반짝임의 동굴', '반짝임의 동굴'), 'kangaskhanite', '동굴 안쪽에서 캥카나이트를 찾았다.', { reward: [['kangaskhanite', 1]] }),
  quest(c('item', 'visit', '프테라나이트', '가라마을 화석 연구소', '반짝임의 동굴', '플레어단에게서 연구원을 구한 뒤'), 'aerodactylite', '연구소 사람이 프테라나이트를 건네주었다.', { reward: [['aerodactylite', 1]], cond: { quest: ['glittering-cave'] } }),
  quest(c('item', 'gimmick', '전룡나이트', '아쥐르만', '아쥐르만'), 'ampharosite', '바다 건너 섬에서 전룡나이트를 받았다.', { reward: [['ampharosite', 1]] }),
  quest(c('item', 'visit', '행복의알', '비익시티', '12번도로', '원작: 포켓몬과 친하면 받음'), 'lucky-egg', '포켓몬과 사이가 아주 좋아 보인다며 행복의알을 건네주었다.', { reward: [['lucky-egg', 1]] }),
  quest(c('item', 'visit', '팬텀나이트', '후늬시티', '14번도로'), 'gengarite', '오컬트마니아가 팬텀나이트를 건네주었다.', { reward: [['gengarite', 1]] }),
  quest(c('item', 'gimmick', '뮤츠나이트X / 뮤츠나이트Y', '이름없는 동굴', '포켓몬마을', '뮤츠를 잡은 뒤 · X는 뮤츠나이트X, Y는 뮤츠나이트Y'), 'mewtwonite', '뮤츠가 있던 자리에 이상한 돌이 남아 있었다.', {
    reward: [['mewtwonite-x', 1], ['mewtwonite-y', 1]],
    cond: { league: true, caught: ['mewtwo'] },
  }),

  get(c('gift', 'visit', '도치마론 / 푸호꼬 / 개구마르', '수미마을 티에르노', '2번도로'), 'starters', 'gift', { chespin: 5, fennekin: 5, froakie: 5 }, { pick: true }),
  get(c('gift', 'gimmick', '이상해씨 / 파이리 / 꼬부기', '미르시티 플라타느연구소', '4번도로', '플라타느박사를 이긴 뒤 · 원작: 메가스톤도 함께 받음 (여기서는 상점에서 팖)'), 'kanto-starters', 'gift', { bulbasaur: 10, charmander: 10, squirtle: 10 }, {
    pick: true,
    cond: { quest: ['sycamore'] },
  }),
  get(c('gift', 'gimmick', '루카리오', '사라시티 마스터타워', '비춤의 동굴', '메가링을 받은 뒤 코르니에게서'), 'lucario', 'gift', { lucario: 32 }, { cond: { quest: ['mega-ring'] } }),
  get(c('gift', 'visit', '라프라스', '12번도로', '12번도로'), 'lapras', 'gift', { lapras: 30 }),
  get(c('gift', 'gimmick', '랄토스', '미르시티 카페', '챔피언로드', '엔딩 후 · 원작: 카르네와 아무 포켓몬이나 교환'), 'ralts', 'gift', { ralts: 30 }, { cond: { quest: ['diantha'] } }),
  get(
    c('gift', 'gimmick', '게임 내 교환', '칼로스 각지', '3번도로', '파티의 포켓몬을 건네주고 교환'),
    'trades',
    'trade',
    trades({ farfetchd: 'bunnelby', steelix: 'luvdisc', bisharp: 'jigglypuff', magikarp: 'gyarados' }),
  ),
  get(c('fossil', 'gimmick', '턱화석 / 지느러미화석', '반짝임의 동굴', '반짝임의 동굴', '플레어단을 쫓아낸 뒤 둘 중 하나 선택'), 'cave-fossil', 'fossil', fossils(20, KALOS_FOSSILS), { pick: true, cond: { quest: ['glittering-cave'] } }),
  get(c('fossil', 'gimmick', '옛날 화석', '반짝임의 동굴', '반짝임의 동굴', '엔딩 후 · 원작: 바위깨기로 부순 바위에서 가끔 나옴'), 'old-fossil', 'fossil', fossils(20, KALOS_OLD_FOSSILS), { pick: true, cond: { league: true } }),
  get(c('fossil', 'visit', '화석 복원', '가라마을 화석 연구소', '반짝임의 동굴'), 'restore', 'restore', fossils(20, { ...KALOS_FOSSILS, ...KALOS_OLD_FOSSILS })),

  get(c('special', 'gimmick', '잠만보 (7번도로)', '7번도로', '7번도로', '포켓몬피리로 깨움'), 'snorlax', 'battle', { snorlax: 15 }, { cond: { quest: ['poke-flute'] } }),
  wild(c('special', 'visit', '무리배틀·튀어나오는 포켓몬', '칼로스 각지', '5번도로', '원작: 다섯 마리가 한꺼번에 나오거나 풀숲 밖에서 덮침 · 야생에서 낮은 확률로 나타남')),
  wild(c('special', 'visit', '프렌드사파리', '기남시티', '챔피언로드', '엔딩 후 · 원작: 등록한 친구마다 타입이 하나씩 열림 · 여기서는 타입마다 스테이지가 있음')),

  get(c('legend', 'gimmick', '제르네아스 / 이벨타르', '옥유마을 플레어단 비밀기지', '17번도로', 'X는 제르네아스, Y는 이벨타르'), 'xerneas', 'battle', { xerneas: 50, yveltal: 50 }, { cond: { quest: ['flare-hq'] } }),
  get(c('legend', 'gimmick', '지가르데', '끝의 동굴 깊은 곳', '끝의 동굴', '엔딩 후'), 'zygarde', 'battle', { 'zygarde-50': 70 }, { cond: { league: true } }),
  get(c('legend', 'special', '프리져 / 썬더 / 파이어', '칼로스 각지 (배회)', '챔피언로드', '엔딩 후 · 원작: 고른 스타팅에 따라 한 마리 · 여러 번 달아난 뒤 해신의 굴에서 만남'), 'birds', 'roam', { articuno: 70, zapdos: 70, moltres: 70 }, { cond: { league: true } }),
  get(c('legend', 'gimmick', '뮤츠', '이름없는 동굴', '포켓몬마을', '엔딩 후'), 'mewtwo', 'battle', { mewtwo: 70 }, { cond: { league: true } }),
  get(c('legend', 'special', '디안시', '이벤트', '비춤의 동굴', '원작은 배포 이벤트 전용'), 'diancie', 'gift', { diancie: 50 }, MYTH),
  get(c('legend', 'special', '후파', '이벤트', '17번도로', '원작은 배포 이벤트 전용'), 'hoopa', 'gift', { hoopa: 50 }, MYTH),
  get(c('legend', 'special', '볼케니온', '이벤트', '13번도로', '원작은 배포 이벤트 전용'), 'volcanion', 'gift', { volcanion: 70 }, MYTH),

  tower(c('facility', 'special', '배틀하우스', '기남시티', '챔피언로드', '엔딩 후 연승')),
  c('facility', 'special', '배틀샤토', '7번도로', '7번도로', '작위를 올리며 트레이너와 승부'),
  c('minigame', 'special', '포켓파를레', '칼로스 각지', '2번도로', '포켓몬과 놀며 친해짐'),
  c('minigame', 'special', '슈퍼트레이닝', '칼로스 각지', '2번도로', '기초 포인트 훈련'),
]

// ======================= 호연 (오메가루비·알파사파이어) =======================
// 출처: serebii.net 의 오메가루비·알파사파이어 페이지 (Pokéarth Hoenn, Gift·Interactable·Legendary Pokémon, Team Magma & Aqua, Delta Episode, Mega Evolutions, TM/HM, Items)
// 한국어 이름은 포켓몬 위키(ko.fandom.com). 버전마다 다른 것(조직·전설 등)은 두 버전을 모두 넣음
const ORAS_DESERT_FOSSILS = { lileep: 'root-fossil', anorith: 'claw-fossil' }
/** 환상의 장소의 바위에서 나오는 화석 */
const ORAS_MIRAGE_FOSSILS = { omanyte: 'helix-fossil', kabuto: 'dome-fossil', aerodactyl: 'old-amber', cranidos: 'skull-fossil', shieldon: 'armor-fossil', ...UNOVA_FOSSILS }
/** 그란돈·가이오가 사건 뒤 호연 곳곳에서 찾을 수 있는 메가스톤 */
const ORAS_PRIMAL_STONES = [
  'venusaurite', 'charizardite-x', 'charizardite-y', 'kangaskhanite', 'aerodactylite', 'mewtwonite-x', 'mewtwonite-y', 'ampharosite', 'scizorite', 'houndoominite', 'tyranitarite', 'gardevoirite', 'abomasite', 'lopunnite', 'pinsirite',
]
/** 에피소드 델타 뒤에 받는 메가스톤 */
const ORAS_DELTA_STONES = ['blastoisinite', 'gengarite', 'salamencite', 'galladite', 'metagrossite']
/** 메가스톤 하나 찾기 */
const megaStone = (name: string, id: string, place: string, gate: string, desc: string, text: string, cond?: ContentCond): Content =>
  quest(c('item', 'gimmick', name, place, gate, desc), id, text, { reward: [[id, 1]], ...(cond && { cond }) })

const HOENN_ORAS: Content[] = [
  c('gym', 'special', '금탄 체육관 (원규)', '금탄도시', '104번도로', '바위 타입 · 박물관처럼 꾸민 체육관'),
  c('gym', 'special', '무로 체육관 (철구)', '무로마을', '금잔터널', '격투 타입'),
  c('gym', 'special', '보라 체육관 (암페어)', '보라시티', '110번도로', '전기 타입 · 스위치 퍼즐'),
  c('gym', 'special', '용암 체육관 (민지)', '용암마을', '울퉁불퉁산길', '불꽃 타입'),
  c('gym', 'special', '등화 체육관 (종길)', '등화도시', '102번도로', '노말 타입 · 아버지'),
  c('gym', 'special', '검방울 체육관 (은송)', '검방울시티', '119번도로', '비행 타입'),
  c('gym', 'special', '이끼 체육관 (풍&란)', '이끼시티', '여울의 동굴', '에스퍼 타입 · 더블배틀'),
  c('gym', 'special', '루네 체육관 (윤진)', '루네시티', '각성의 사당', '물 타입 · 밟으면 금이 가는 얼음 바닥'),

  quest(c('event', 'visit', '털보박사 구출', '101번도로', '101번도로', '스타팅 포켓몬'), 'birch', '야생 포켓몬에게 쫓기던 털보박사를 구해 주었다. 박사가 포켓몬을 한 마리 골라 가져가라고 한다.'),
  duel(c('event', 'special', '라이벌 봄이 (103번도로)', '103번도로', '103번도로'), 'rival-1', '봄이를 이겼다! 연구소로 돌아가자 봄이가 몬스터볼을 나누어 주었다.', { reward: [['poke-ball', 10]] }),
  duel(c('event', 'visit', '등화숲 데봉 직원', '등화숲', '등화숲', '연구 서류를 노리는 마그마단(오메가루비)·아쿠아단(알파사파이어)'), 'petalburg-woods', '데봉 코포레이션의 직원을 구하고 답례로 학습장치를 받았다.', { reward: [['exp-share', 1]] }),
  duel(c('event', 'gimmick', '금잔터널 데봉화물', '금잔터널', '금잔터널', '도둑맞은 화물 되찾기'), 'rusturf', '도둑맞은 데봉화물을 되찾고 피코를 구했다. 데봉 직원이 답례로 리피드볼을 건네주었다.', { reward: [['repeat-ball', 1]] }),
  quest(c('event', 'visit', '성호에게 줄 편지', '바위 동굴', '바위 동굴', '데봉 사장의 부탁 · 원시의 모습이 그려진 벽화'), 'steven-letter', '바위 동굴 깊은 곳의 벽화 앞에서 성호를 만나 편지를 전했다. 답례로 기술머신을 받았다.', {
    reward: [['move:steel-wing', 1]],
    cond: { quest: ['rusturf'] },
  }),
  duel(c('event', 'visit', '바다의 과학박물관', '잿빛도시', '110번도로', '데봉화물을 노리는 조직'), 'museum', '해양관장에게 데봉화물을 전했다. 조무래기 한 사람이 기술머신을 주고 달아났다.', {
    reward: [['move:thief', 1]],
    cond: { quest: ['rusturf'] },
  }),
  rival('봄이', '110번도로', '110번도로', 'rival-3', '봄이가 숨겨진 도구를 찾아 주는 다우징머신 쓰는 법을 알려 주었다.'),
  duel(c('event', 'special', '민진 (보라시티)', '보라시티', '110번도로', '체육관 앞에서 만난 민진'), 'wally-1', '민진은 아직 부족하다는 것을 깨닫고 잔디마을로 돌아가 더 강해지겠다고 했다.'),
  duel(c('event', 'gimmick', '유성의 폭포의 운석', '유성의 폭포', '유성의 폭포', '운석을 노리는 마그마단(오메가루비)·아쿠아단(알파사파이어)'), 'meteor-falls', '간부는 빼앗은 운석을 들고 굴뚝산으로 달아났다.'),
  duel(c('event', 'gimmick', '굴뚝산 정상 (오메가루비 · 마그마단)', '굴뚝산', '112번도로', '로프웨이 · 운석으로 화산을 깨우려는 마적'), 'chimney-magma', '메가진화한 폭타를 쓰러뜨리고, 마그마단이 화산에 쓰려던 운석을 되찾았다.', { cond: { quest: ['meteor-falls'] } }),
  duel(c('event', 'gimmick', '굴뚝산 정상 (알파사파이어 · 아쿠아단)', '굴뚝산', '112번도로', '로프웨이 · 운석으로 화산을 잠재우려는 아강'), 'chimney-aqua', '메가진화한 샤크니아를 쓰러뜨리고, 아쿠아단이 화산에 쓰려던 운석을 되찾았다.', { cond: { quest: ['meteor-falls'] } }),
  quest(c('event', 'gimmick', '뉴보라 발전기', '뉴보라', '뉴보라', '배지 5개를 모으면 암페어가 지하의열쇠를 맡김'), 'new-mauville', '발전기를 멈추어 보라시티를 지켰다. 암페어가 기술머신을 선물했고, 안쪽에서 천둥의돌과 금속코트도 주웠다.', {
    reward: [['move:thunderbolt', 1], ['thunder-stone', 1], ['metal-coat', 1]],
    cond: { badges: 5 },
  }),
  duel(c('event', 'gimmick', '남쪽의 외딴섬', '남쪽의 외딴섬', '118번도로', '성호와 함께 라티오스·라티아스를 지킴 · 등화 체육관을 이긴 뒤'), 'southern-island', '조직을 물리치자 성호가 키스톤이 박힌 메가뱅글을 건네주었다. 구해 준 라티오스와 라티아스도 함께 가고 싶어 한다.', {
    reward: [['latiosite', 1], ['latiasite', 1]],
    cond: { badges: 5 },
  }),
  duel(c('event', 'gimmick', '날씨연구소 구출', '119번도로 날씨연구소', '119번도로', '연구소를 점거한 마그마단(오메가루비)·아쿠아단(알파사파이어)'), 'weather-institute', '날씨연구소를 되찾았다. 연구원이 날씨에 따라 모습이 바뀌는 포켓몬을 맡아 달라고 한다.'),
  rival('봄이', '119번도로', '119번도로', 'rival-4', '봄이는 하늘을 날아 다음 도시로 가 보자고 했다.', { quest: ['weather-institute'] }),
  duel(c('event', 'special', '비밀기지마스터 성한', '검방울시티', '119번도로', '비밀기지 만드는 법을 알려 준 여행자'), 'aarune-1', '성한은 더 멋진 비밀기지를 만들어 보라며 웃었다.'),
  rival('봄이', '해안시티', '121번도로', 'rival-5', '봄이는 미로마을로 돌아가 아버지의 연구를 돕겠다고 했다.'),
  duel(c('event', 'gimmick', '송화산 구슬', '송화산 정상', '송화산', '주홍구슬과 쪽빛구슬을 노리는 간부'), 'mt-pyre', '간부는 막았지만 구슬 하나는 이미 빼앗긴 뒤였다. 노부부가 남은 구슬을 맡겼다.'),
  duel(c('event', 'gimmick', '잠수정 해구 1호', '잿빛도시 항구', '송화산', '해양관장의 잠수정을 노리는 조직'), 'harbor', '조무래기들이 시간을 버는 사이 잠수정을 빼앗겼다. 조직의 아지트는 해안시티에 있는 듯하다.', { cond: { quest: ['mt-pyre'] } }),
  duel(c('event', 'gimmick', '마그마단아지트·아쿠아단아지트', '해안시티', '121번도로', '워프 패널 · 잠수정 · 오메가루비는 마그마단, 알파사파이어는 아쿠아단'), 'hideout', '간부를 이겼지만 단원들은 잠수정을 타고 떠났다. 보물 방에서 마스터볼을 찾았다.', {
    reward: [['master-ball', 1]],
    cond: { quest: ['harbor'] },
  }),
  quest(c('event', 'visit', '이끼 우주센터', '이끼시티 우주센터', '여울의 동굴'), 'space-visit', '우주 개발 이야기를 들려준 선원이 태양의돌을 주었다.', { reward: [['sun-stone', 1]] }),
  duel(c('event', 'gimmick', '해저 동굴 (오메가루비 · 마그마단)', '해저 동굴', '해저 동굴', '다이빙 · 바위 퍼즐'), 'seafloor-magma', '마적이 깨운 그란돈이 각성의 사당으로 사라졌다. 호연 전체에 뜨거운 햇살이 내리쬔다.', { cond: { quest: ['hideout'] } }),
  duel(c('event', 'gimmick', '해저 동굴 (알파사파이어 · 아쿠아단)', '해저 동굴', '해저 동굴', '다이빙 · 바위 퍼즐'), 'seafloor-aqua', '아강이 깨운 가이오가가 각성의 사당으로 사라졌다. 호연 전체에 큰비가 쏟아진다.', { cond: { quest: ['hideout'] } }),
  quest(c('event', 'gimmick', '점자 수수께끼 (고시의 석실)', '134번수로 해저', '134번수로', '시라칸과 고래왕 · 다이빙 필요'), 'braille', '점자의 가르침대로 시라칸과 고래왕을 보이자 땅이 울리며 호연 어딘가의 문 세 개가 열렸다.', {
    cond: { caught: ['relicanth', 'wailord'], move: 'dive' },
  }),
  duel(c('event', 'special', '민진 (챔피언로드)', '챔피언로드', '챔피언로드', '엘레이드가 메가진화함'), 'wally-2', '민진은 이기지 못했지만 언젠가 꼭 따라잡겠다며 각성의돌을 건네주었다.', { reward: [['dawn-stone', 1]] }),
  // 엔딩 후: 에피소드 델타
  duel(c('event', 'special', '에피소드 델타 ① 등화도시', '등화도시', '챔피언로드', '엔딩 후 · 민진의 키스톤을 노리는 간부'), 'delta-admins', '구열과 해조는 유성의 폭포로 떠났다. 그사이 민진의 키스톤은 이미 사라지고 없었다. 성호가 커다란 운석이 별을 향해 오고 있다고 알려 왔다.', { cond: { league: true } }),
  duel(c('event', 'special', '에피소드 델타 ② 피아나', '바위 동굴', '바위 동굴', '엔딩 후 · 벽화 앞에서 만난 유성의 민족'), 'delta-cave', '피아나는 운석 조각을 건네고, 상상력이 부족하다는 말을 남기고 떠났다.', { cond: { quest: ['delta-admins'] } }),
  duel(c('event', 'gimmick', '에피소드 델타 ③ 우주센터', '이끼시티 우주센터', '여울의 동굴', '엔딩 후 · 데봉에서 훔친 부품을 되찾음'), 'space-center', '피아나가 전이 장치를 부수었다. 운석을 이 별에서 옮기면 다른 세계가 위험해진다고 한다. 키스톤을 빼앗긴 마적과 아강은 메가스톤을 너에게 맡겼다.', {
    reward: [['cameruptite', 1], ['sharpedonite', 1]],
    cond: { quest: ['delta-cave'] },
  }),
  duel(c('event', 'special', '에피소드 델타 ④ 윤진', '하늘기둥', '하늘기둥', '엔딩 후 · 하늘기둥에 오를 자격을 시험함'), 'delta-wallace', '윤진이 하늘기둥의 문을 열었다. 꼭대기에서 피아나가 레쿠쟈를 부르고 있다.', { cond: { quest: ['space-center'] } }),
  duel(c('event', 'special', '에피소드 델타 ⑤ 전승자 피아나', '하늘기둥 꼭대기', '하늘기둥', '엔딩 후 · 레쿠쟈를 잡은 뒤 · 보만다가 메가진화함'), 'delta-zinnia', '레쿠쟈의 등에 올라 우주로 날아가 운석을 부수었다. 쪼개진 운석 속에서 이상한 삼각형이 나타났다!', { cond: { quest: ['delta-wallace'], caught: ['rayquaza'] } }),
  duel(c('event', 'special', '라이벌 봄이 (103번도로 · 엔딩 후)', '103번도로', '챔피언로드', '엔딩 후 · 스타팅 포켓몬이 메가진화함'), 'rival-6', '봄이는 처음 만난 날을 떠올리며, 앞으로도 좋은 라이벌로 지내자고 했다.', { cond: { league: true } }),
  duel(c('event', 'special', '비밀기지마스터 성한 (엔딩 후)', '검방울시티', '챔피언로드', '엔딩 후 · 원작: 비밀기지 플래티넘 랭크의 보상 한카리아스나이트'), 'aarune-2', '성한이 최고의 비밀기지 주인으로 인정하며 한카리아스나이트를 건네주었다.', { reward: [['garchompite', 1]], cond: { league: true, quest: ['aarune-1'] } }),
  quest(c('event', 'visit', '해변에 쓰러진 핸섬', '배틀리조트', '배틀리조트', '에피소드 델타 뒤 · 기억을 잃은 핸섬'), 'looker', '해변에 쓰러져 있던 핸섬을 오두막으로 데려다주었다. 핸섬이 답례로 다부니나이트를 건네주었다.', { reward: [['audinite', 1]], cond: { quest: ['delta-zinnia'] } }),
  duel(c('event', 'special', '민진 (배틀하우스 앞)', '배틀리조트', '배틀리조트', '에피소드 델타 뒤'), 'wally-3', '민진은 배틀하우스에서 더 강해져서 다시 도전하겠다고 했다.', { cond: { quest: ['delta-zinnia'] } }),
  duel(c('event', 'special', '민진과 마지막 승부', '배틀리조트', '배틀리조트', '에피소드 델타 뒤 · Lv.79~81'), 'wally-4', '민진은 이제 누구의 등도 쫓지 않고 나란히 걷겠다며 웃었다.', { cond: { quest: ['wally-3'] } }),
  c('event', 'special', '슈퍼 비밀기지', '호연 각지', '111번도로', '비밀의힘으로 기지 만들기 · 원작: 다른 사람의 기지도 찾아감'),

  quest(c('item', 'visit', '고고고글', '용암마을 (봄이)', '울퉁불퉁산길', '용암 체육관을 이긴 뒤'), 'go-goggles', '봄이가 모래바람 속에서도 걸을 수 있는 고고고글을 주었다.', { cond: { badges: 4 } }),
  from(c('item', 'gimmick', '메가뱅글', '남쪽의 외딴섬', '118번도로'), 'southern-island'),
  quest(c('item', 'visit', '데봉스코프', '120번도로 (성호)', '120번도로', '원작: 고른 스타팅의 메가스톤도 함께 받음 (여기서는 상점에서 팖)'), 'devon-scope', '성호가 보이지 않는 포켓몬을 볼 수 있는 데봉스코프를 주었다.'),
  quest(c('item', 'gimmick', '무한의피리', '루네시티 (성호)', '각성의 사당', '원시회귀한 그란돈·가이오가를 잡은 뒤 · 라티오스·라티아스를 불러 하늘을 남'), 'eon-flute', '성호가 무한의피리를 건네주었다. 피리를 불자 라티오스와 라티아스가 날아왔다. 이제 호연의 하늘을 마음껏 날 수 있다! 마적과 아강은 주홍구슬과 쪽빛구슬을 맡기고 떠났다.', { reward: [['red-orb', 1], ['blue-orb', 1]], cond: { caught: ['groudon', 'kyogre'] } }),
  quest(c('item', 'gimmick', '탐지기와 방울', '씨보라', '씨보라', '다이빙 · 물에 잠긴 조종실 · 그란돈·가이오가 사건 뒤'), 'scanner', '물에 잠긴 방에서 탐지기를 찾아 해양관장에게 전했다. 답례로 받은 크리스탈방울과 해명의방울이 씨보라 쪽에서 울리는 소리에 응답한다.', { cond: { quest: ['eon-flute'], move: 'dive' } }),
  quest(c('item', 'gimmick', '무한티켓', '등화도시 (종길)', '챔피언로드', '엔딩 후 · 원작은 배포 이벤트·엇갈림 통신으로 받음 · 남쪽의 외딴섬에서 다른 한 마리를 만남'), 'eon-ticket', '무한티켓을 들고 남쪽의 외딴섬에 다시 가서 마음의물방울을 찾았다.', { reward: [['soul-dew', 1]], cond: { league: true, quest: ['southern-island'] } }),
  quest(c('item', 'visit', '선제공격손톱', '금탄도시 트레이너스쿨', '104번도로'), 'quick-claw', '트레이너스쿨 선생님이 선제공격손톱을 주었다.', { reward: [['quick-claw', 1]] }),
  quest(c('item', 'visit', '실크스카프', '무로마을', '금잔터널'), 'silk-scarf', '유행에 밝은 엘리트 트레이너가 실크스카프를 주었다.', { reward: [['silk-scarf', 1]] }),
  quest(c('item', 'visit', '평온의방울', '잿빛도시 포켓몬 애호가클럽', '110번도로', '원작: 친해진 포켓몬을 보여 주면 받음'), 'soothe-bell', '포켓몬과 사이가 좋아 보인다며 평온의방울을 주었다.', { reward: [['soothe-bell', 1]] }),
  quest(c('item', 'visit', '부적금화', '미로마을 (엄마)', '울퉁불퉁산길', '등화 체육관을 이긴 뒤'), 'amulet-coin', '아버지를 이겼다는 소식에 엄마가 부적금화를 건네주었다.', { reward: [['amulet-coin', 1]], cond: { badges: 5 } }),
  quest(c('item', 'visit', '진화의휘석', '123번도로 낚시꾼의 오두막', '123번도로'), 'eviolite', '낚시꾼의 문제에 "잉어킹"이라고 답하고 진화의휘석을 받았다.', { reward: [['eviolite', 1]] }),
  quest(c('item', 'gimmick', '먹다남은음식', '타이드립호', '챔피언로드', '에피소드 델타 뒤 · 잿빛도시·해안시티·배틀리조트를 잇는 배'), 'leftovers', '타이드립호의 선실에서 먹다남은음식을 찾았다.', { reward: [['leftovers', 1]], cond: { quest: ['delta-zinnia'] } }),
  megaStone('강철톤나이트', 'steelixite', '바위 동굴', '바위 동굴', '원작: 마하자전거로 미끄러운 비탈을 오름', '미끄러운 비탈 위에서 강철톤나이트를 찾았다.'),
  megaStone('보스로라나이트', 'aggronite', '금잔터널', '금잔터널', '바위깨기로 길을 뚫음', '터널을 막은 바위를 부수고 보스로라나이트를 찾았다.', { move: 'rock-smash' }),
  megaStone('후디나이트', 'alakazite', '잿빛도시 시장', '110번도로', '', '시장 구석에서 후디나이트를 찾았다.'),
  megaStone('썬더볼트나이트', 'manectite', '110번도로 사이클링로드', '110번도로', '', '사이클링로드에서 썬더볼트나이트를 찾았다.'),
  megaStone('입치트나이트', 'mawilite', '잔디마을', '117번도로', '', '마을 구석에서 입치트나이트를 찾았다.'),
  megaStone('피죤투나이트', 'pidgeotite', '금탄도시 데봉 코포레이션', '117번도로', '잔디마을에서 버섯꼬를 찾아 주고 받은 돌을 데봉 사장에게 보여 줌', '데봉 사장이 돌을 살펴보더니 피죤투나이트라고 알려 주었다.'),
  megaStone('독침붕나이트', 'beedrillite', '씨보라', '씨보라', '다이빙이 필요함', '물에 잠긴 복도 끝에서 독침붕나이트를 찾았다.', { move: 'dive' }),
  megaStone('파비코리나이트', 'altarianite', '해안시티 포켓몬 애호가클럽', '121번도로', '파비코리를 보여 줌', '파비코리를 보여 주자 수집가가 파비코리나이트를 주었다.', { caught: ['altaria'] }),
  megaStone('앱솔나이트', 'absolite', '사파리존', '사파리존', '원작: 곡예자전거로 오르는 언덕 위', '높은 언덕 위에서 앱솔나이트를 찾았다.'),
  quest(c('item', 'gimmick', '요가램나이트 · 다크펫나이트', '송화산', '송화산'), 'mt-pyre-stones', '송화산을 오르다 요가램나이트와 다크펫나이트를 찾았다.', { reward: [['medichamite', 1], ['banettite', 1]] }),
  megaStone('갸라도스나이트', 'gyaradosite', '123번도로 낚시꾼의 오두막', '123번도로', '', '오두막의 포챠나를 쓰다듬자 입에 물고 있던 갸라도스나이트를 내려놓았다.'),
  quest(c('item', 'gimmick', '야도란나이트 · 얼음귀신나이트', '여울의 동굴', '여울의 동굴', '원작: 야도란나이트는 여울의소금과 여울조개껍질 네 개씩과 교환'), 'shoal-stones', '소금과 조개껍질을 모아 준 답례로 야도란나이트를 받고, 얼음에 덮인 안쪽 방에서 얼음귀신나이트를 찾았다.', { reward: [['slowbronite', 1], ['glalitite', 1]] }),
  megaStone('헤라크로스나이트', 'heracronite', '127번수로', '127번수로', '', '남동쪽 모래사장에서 헤라크로스나이트를 찾았다.'),
  megaStone('깜까미나이트', 'sablenite', '루네시티', '각성의 사당', '', '각성의 사당 입구 근처에서 깜까미나이트를 찾았다.'),
  quest(c('item', 'gimmick', '호연 각지의 메가스톤', '호연 각지', '각성의 사당', '그란돈·가이오가 사건 뒤 · 원작: 곳곳에 떨어져 있음'), 'primal-stones', '원시의 힘이 휩쓸고 간 호연 곳곳에서 빛나는 메가스톤을 찾아냈다.', {
    reward: ORAS_PRIMAL_STONES.map((id) => [id, 1]),
    cond: { quest: ['eon-flute'] },
  }),
  quest(c('item', 'gimmick', '에피소드 델타의 메가스톤', '호연 각지', '하늘기둥', '에피소드 델타 뒤 · 원작: 메타그로스나이트는 성호를 다시 이긴 뒤'), 'delta-stones', '여행에서 만난 사람들이 고맙다며 메가스톤을 하나씩 건네주었다.', {
    reward: ORAS_DELTA_STONES.map((id) => [id, 1]),
    cond: { quest: ['delta-zinnia'] },
  }),

  get(c('gift', 'visit', '나무지기 / 아차모 / 물짱이', '101번도로', '101번도로'), 'starters', 'gift', { treecko: 5, torchic: 5, mudkip: 5 }, { pick: true }),
  get(c('gift', 'visit', '피카츄', '잿빛도시 콘테스트회장', '110번도로', '원작: 콘테스트 라이브에 처음 나간 뒤 받는, 옷을 갈아입는 피카츄'), 'cosplay-pikachu', 'gift', { pikachu: 20 }),
  get(c('gift', 'visit', '마자 알', '용암마을 할머니', '울퉁불퉁산길'), 'wynaut-egg', 'gift', { wynaut: 1 }),
  get(c('gift', 'gimmick', '라티오스 / 라티아스', '남쪽의 외딴섬', '118번도로', '오메가루비는 라티오스, 알파사파이어는 라티아스 · 다른 한 마리는 무한티켓으로 만남'), 'eon-duo', 'gift', { latios: 30, latias: 30 }, { cond: { quest: ['southern-island'] } }),
  get(c('gift', 'visit', '캐스퐁', '119번도로 날씨연구소', '119번도로', '연구소를 구한 뒤'), 'castform', 'gift', { castform: 30 }, { cond: { quest: ['weather-institute'] } }),
  get(c('gift', 'visit', '토게피 알', '용암마을 할머니', '각성의 사당', '그란돈·가이오가 사건 뒤'), 'togepi-egg', 'gift', { togepi: 1 }, { cond: { quest: ['eon-flute'] } }),
  get(c('gift', 'gimmick', '성도 스타팅 포켓몬', '101번도로 털보박사', '챔피언로드', '엔딩 후'), 'johto-starters', 'gift', { chikorita: 5, cyndaquil: 5, totodile: 5 }, { pick: true, cond: { league: true } }),
  get(c('gift', 'gimmick', '하나 스타팅 포켓몬', '101번도로 털보박사', '하늘기둥', '에피소드 델타 뒤'), 'unova-starters', 'gift', UNOVA_STARTERS, { pick: true, cond: { quest: ['delta-zinnia'] } }),
  get(c('gift', 'gimmick', '신오 스타팅 포켓몬', '101번도로 털보박사', '하늘기둥', '에피소드 델타 뒤 · 원작: 포켓몬리그를 다시 제패한 뒤'), 'sinnoh-starters', 'gift', { turtwig: 5, chimchar: 5, piplup: 5 }, { pick: true, cond: { quest: ['delta-zinnia'] } }),
  get(c('gift', 'visit', '메탕', '이끼시티 성호의 집', '하늘기둥', '에피소드 델타 뒤'), 'beldum', 'gift', { beldum: 1 }, { cond: { quest: ['delta-zinnia'] } }),
  get(c('gift', 'visit', '폭타 / 샤크니아', '배틀리조트', '배틀리조트', '에피소드 델타 뒤 · 조직을 떠난 두 단원에게서'), 'deserters', 'gift', { camerupt: 40, sharpedo: 40 }, { cond: { quest: ['delta-zinnia'] } }),
  get(c('gift', 'gimmick', '게임 내 교환', '호연 각지', '104번도로', '파티의 포켓몬을 건네주고 교환'), 'trades', 'trade', trades({ makuhita: 'slakoth', skitty: 'spinda', corsola: 'bellossom' })),

  get(c('fossil', 'gimmick', '뿌리화석 / 발톱화석', '111번도로 사막', '111번도로', '고고고글 필요 · 둘 중 하나'), 'desert-fossil', 'fossil', fossils(20, ORAS_DESERT_FOSSILS), { pick: true, cond: { quest: ['go-goggles'] } }),
  get(c('fossil', 'gimmick', '환상의 장소의 화석', '환상섬 등 환상의 장소', '환상섬', '바위깨기로 부순 바위에서 나옴 · 원작: 버전마다 나오는 화석이 다름'), 'mirage-fossil', 'fossil', fossils(20, ORAS_MIRAGE_FOSSILS), { pick: true, cond: { move: 'rock-smash' } }),
  get(c('fossil', 'visit', '화석 복원', '금탄도시 데봉 코포레이션', '104번도로'), 'restore', 'restore', fossils(20, { ...ORAS_DESERT_FOSSILS, ...ORAS_MIRAGE_FOSSILS })),

  get(c('special', 'visit', '찌리리공 함정', '뉴보라', '뉴보라'), 'voltorb-trap', 'battle', { voltorb: 20 }),
  get(c('special', 'visit', '붐볼 함정', '해안시티 조직 아지트', '121번도로'), 'electrode-trap', 'battle', { electrode: 40 }, { cond: { quest: ['harbor'] } }),
  get(c('special', 'gimmick', '켈리몬', '119·120번도로', '120번도로', '데봉스코프 필요 · 원작: 용암마을 Lv.40, 이끼 우주센터 Lv.45도 있음'), 'kecleon', 'battle', { kecleon: 30 }, { cond: { quest: ['devon-scope'] } }),
  get(c('special', 'gimmick', '화강돌', '씨보라', '씨보라', '그란돈·가이오가 사건 뒤 · 쐐기돌에 깃든 기척'), 'spiritomb', 'battle', { spiritomb: 50 }, { cond: { quest: ['eon-flute'], move: 'dive' } }),
  get(
    c('special', 'gimmick', '해초 숲의 포켓몬', '107·124·126·128~130번수로 해저', '124번수로', '해저의 해초 속에 숨어 있음'),
    'seafloor',
    'battle',
    [{ p: 'chinchou', lv: 25 }, { p: 'clamperl', lv: 30 }, { p: 'lanturn', lv: 30 }, { p: 'relicanth', lv: 30, lvMax: 35 }],
    { repeat: true, cond: { move: 'dive' } },
  ),
  get(
    c('special', 'gimmick', '창공의 포켓몬', '호연의 하늘', '각성의 사당', '무한의피리로 하늘을 나는 동안 만남'),
    'soaring',
    'battle',
    ['murkrow', 'taillow', 'wingull', 'pelipper', 'swablu', 'drifloon', 'braviary'].map((p) => ({ p, lv: 40, lvMax: 45 })),
    { repeat: true, cond: { quest: ['eon-flute'] } },
  ),
  wild(c('special', 'visit', '무리배틀', '호연 각지', '102번도로', '원작: 다섯 마리가 한꺼번에 나옴 · 야생에서 낮은 확률로 나타남')),
  wild(c('special', 'visit', '도감 내비 전용 포켓몬', '호연 각지', '101번도로', '원작: 그란돈·가이오가 사건 뒤 도감 내비로만 만남 · 야생에서 0.1% 확률로 나타남')),
  wild(c('special', 'visit', '빈티나', '119번도로', '119번도로', '원작: 다리 밑 등 정해진 칸 · 여기서는 119번도로 낚시에서 나타남')),
  wild(c('special', 'gimmick', '환상의 장소', '환상섬 · 환상숲 · 환상동굴 · 환상산', '챔피언로드', '원작: 날마다 하늘에서 한 곳씩 나타남 · 여기서는 엔딩 후 스테이지로 모두 갈 수 있음')),

  get(c('legend', 'gimmick', '그란돈 / 가이오가', '각성의 사당', '각성의 사당', '오메가루비는 그란돈, 알파사파이어는 가이오가 · 원작: 원시회귀한 모습으로 싸움'), 'weather-duo', 'battle', { groudon: 45, kyogre: 45 }, { cond: { quest: ['seafloor-magma', 'seafloor-aqua'] } }),
  get(c('legend', 'gimmick', '레쿠쟈', '하늘기둥 꼭대기', '하늘기둥', '에피소드 델타'), 'rayquaza', 'battle', { rayquaza: 70 }, { cond: { quest: ['delta-wallace'] } }),
  get(c('legend', 'special', '테오키스', '우주', '하늘기둥', '에피소드 델타 · 레쿠쟈와 함께 운석을 부순 뒤'), 'deoxys', 'battle', { 'deoxys-normal': 80 }, { cond: { quest: ['delta-zinnia'] } }),
  get(c('legend', 'gimmick', '레지락', '사막유적', '111번도로', '점자 수수께끼'), 'regirock', 'battle', { regirock: 40 }, { cond: { quest: ['braille'] } }),
  get(c('legend', 'gimmick', '레지아이스', '작은 섬 옆굴', '105번수로', '점자 수수께끼'), 'regice', 'battle', { regice: 40 }, { cond: { quest: ['braille'] } }),
  get(c('legend', 'gimmick', '레지스틸', '고대의 무덤', '120번도로', '점자 수수께끼'), 'registeel', 'battle', { registeel: 40 }, { cond: { quest: ['braille'] } }),
  get(c('legend', 'gimmick', '레지기가스', '작은 섬 옆굴', '105번수로', '레지락·레지아이스·레지스틸 필요'), 'regigigas', 'battle', { regigigas: 50 }, { cond: { caught: ['regirock', 'regice', 'registeel'] } }),
  get(c('legend', 'gimmick', '칠색조 / 루기아', '씨보라', '씨보라', '크리스탈방울(오메가루비 · 칠색조), 해명의방울(알파사파이어 · 루기아)'), 'tower-duo', 'battle', { 'ho-oh': 50, lugia: 50 }, { cond: { quest: ['scanner'] } }),
  get(c('legend', 'gimmick', '히드런', '가뭄의 암굴', '가뭄의 암굴', '그란돈·가이오가 사건 뒤'), 'heatran', 'battle', { heatran: 50 }, { cond: { quest: ['eon-flute'] } }),
  get(c('legend', 'gimmick', '라이코 / 앤테이 / 스이쿤', '미개척의 숲 (하늘에서)', '각성의 사당', '칠색조·루기아 필요 · 원작: 시각에 따라 한 마리씩'), 'beasts', 'battle', { raikou: 50, entei: 50, suicune: 50 }, { cond: { quest: ['eon-flute'], caught: ['ho-oh', 'lugia'] } }),
  get(c('legend', 'gimmick', '유크시 / 엠라이트 / 아그놈', '미지의 동굴 (하늘에서)', '각성의 사당', '원작: 아주 친한 포켓몬 세 마리와 함께 · 시각에 따라 한 마리씩'), 'lake-trio', 'battle', { uxie: 50, mesprit: 50, azelf: 50 }, { cond: { quest: ['eon-flute'] } }),
  get(c('legend', 'gimmick', '코바르온 / 테라키온 / 비리디온', '이름없는 평원 (하늘에서)', '각성의 사당', '원작: 기초 포인트를 다 채운 포켓몬 세 마리와 함께 · 요일마다 한 마리씩'), 'swords', 'battle', { cobalion: 50, terrakion: 50, virizion: 50 }, { cond: { quest: ['eon-flute'] } }),
  get(c('legend', 'gimmick', '토네로스 / 볼트로스', '호연의 하늘 (먹구름)', '각성의 사당', '캐스퐁 필요 · 오메가루비는 토네로스, 알파사파이어는 볼트로스'), 'genies', 'battle', { 'tornadus-incarnate': 50, 'thundurus-incarnate': 50 }, { cond: { quest: ['eon-flute'], caught: ['castform'] } }),
  get(c('legend', 'gimmick', '랜드로스', '호연의 하늘 (먹구름)', '각성의 사당', '토네로스·볼트로스 필요'), 'landorus', 'battle', { 'landorus-incarnate': 50 }, { cond: { quest: ['eon-flute'], caught: ['tornadus-incarnate', 'thundurus-incarnate'] } }),
  get(c('legend', 'gimmick', '디아루가 / 펄기아', '크게 갈라진 곳 (하늘에서)', '각성의 사당', '유크시·엠라이트·아그놈 필요 · 오메가루비는 펄기아, 알파사파이어는 디아루가'), 'creation-duo', 'battle', { dialga: 50, palkia: 50 }, { cond: { quest: ['eon-flute'], caught: ['uxie', 'mesprit', 'azelf'] } }),
  get(c('legend', 'gimmick', '기라티나', '크게 갈라진 곳 (하늘에서)', '각성의 사당', '디아루가·펄기아 필요'), 'giratina', 'battle', { 'giratina-altered': 50 }, { cond: { quest: ['eon-flute'], caught: ['dialga', 'palkia'] } }),
  get(c('legend', 'gimmick', '레시라무 / 제크로무', '희미한 동굴 (하늘에서)', '각성의 사당', '오메가루비는 레시라무, 알파사파이어는 제크로무 · 원작: Lv.100 포켓몬과 함께'), 'tao-duo', 'battle', { reshiram: 50, zekrom: 50 }, { cond: { quest: ['eon-flute'] } }),
  get(c('legend', 'gimmick', '큐레무', '비틀린 굴 (하늘에서)', '각성의 사당', '레시라무·제크로무 필요'), 'kyurem', 'battle', { kyurem: 50 }, { cond: { quest: ['eon-flute'], caught: ['reshiram', 'zekrom'] } }),
  get(c('legend', 'gimmick', '크레세리아', '궁형의 섬 (하늘에서)', '각성의 사당', '원작: 아주 드물게 나타나는 섬'), 'cresselia', 'battle', { cresselia: 50 }, { cond: { quest: ['eon-flute'] } }),
  get(c('legend', 'special', '지라치', '이벤트', '챔피언로드', '원작은 배포 이벤트 전용'), 'jirachi', 'gift', { jirachi: 5 }, MYTH),

  tower(c('facility', 'special', '배틀하우스', '배틀리조트', '배틀리조트', '엔딩 후 연승')),
  c('minigame', 'special', '포켓몬 콘테스트 라이브', '잿빛도시·잔디마을·단풍마을·해안시티', '110번도로', '루티아와 함께하는 콘테스트'),
  c('minigame', 'special', '포켓파를레 · 슈퍼트레이닝', '호연 각지', '101번도로'),
]

// ======================= 알로라 (썬·문) =======================
// 출처: serebii.net 의 썬·문 페이지 (Island Trials, Hau, Gladion, Team Skull, Aether Foundation, Gift·Legendary Pokémon, Ultra Beasts, Zygarde, Island Scan, Eevee Quest, Items, TM)
// 한국어 이름은 포켓몬 위키(ko.fandom.com). 버전마다 다른 것(전설·울트라비스트 등)은 두 버전을 모두 넣음
const SM_FOSSILS = { cranidos: 'skull-fossil', shieldon: 'armor-fossil', ...UNOVA_FOSSILS }
/** 타입:널이 진화한 실버디에게 지니게 하는 메모리 */
const SM_MEMORIES = ['fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy']
/** Z크리스탈 하나 찾기 */
const zCrystal = (name: string, type: string, place: string, gate: string, desc: string, text: string, cond?: ContentCond): Content =>
  quest(c('item', 'gimmick', name, place, gate, desc), `z-${type}`, text, { reward: [[`${type}-z--held`, 1]], ...(cond && { cond }) })
/** 섬스캔: 원작은 요일마다 한 마리씩 */
const islandScan = (island: string, id: string, gate: string, mons: Record<string, number>, desc = '', cond?: ContentCond): Content =>
  get(c('special', 'gimmick', `섬스캔 (${island})`, island, gate, ['로토무도감의 QR 스캔 · 원작: QR코드로 100포인트를 모으면 그날의 한 마리가 나타남', desc].filter(Boolean).join(' · ')), id, 'battle', mons, { repeat: true, ...(cond && { cond }) })
/** 울트라비스트: 울트라홀의 오라로 능력 하나가 2랭크 오른 채 나타남 */
const ultraBeast = (name: string, p: string, lv: number, boost: ContentMon['boost'], place: string, gate: string, desc: string, before: string[], quests: string[] = ['ultra-beasts']): Content =>
  get(c('legend', 'gimmick', `울트라비스트 ${name}`, place, gate, desc), p, 'battle', [{ p, lv, boost }], { cond: { quest: quests, ...(before.length && { caught: before }) } })

const ALOLA_SM: Content[] = [
  c('gym', 'special', '일리마의 시련', '우거진 동굴', '우거진 동굴', '노말 타입 · 굴에 숨은 포켓몬을 쓰러뜨리고 노말Z의 받침대로'),
  c('gym', 'special', '할라의 큰 시련', '릴리마을', '3번도로', '멜레멜레섬의 왕 · 격투 타입'),
  c('gym', 'special', '수련의 시련', '잔잔한물가언덕', '잔잔한물가언덕', '물 타입 · 라프라스를 타고 물보라의 정체를 살핌'),
  c('gym', 'special', '키아웨의 시련', '벨라화산공원', '벨라화산공원', '불꽃 타입 · 텅구리의 춤에서 달라진 곳 찾기'),
  c('gym', 'special', '마오의 시련', '셰이드정글', '셰이드정글', '풀 타입 · 요리 재료 모으기'),
  c('gym', 'special', '라이치의 큰 시련', '생명의 유적', '아칼라외곽', '아칼라섬의 여왕 · 바위 타입'),
  c('gym', 'special', '마마네의 시련', '호쿠라니천문대', '호쿠라니큰산', '전기 타입 · 소리 맞히기 퀴즈'),
  c('gym', 'special', '아세로라의 시련', '슈퍼·메가싸네 철거지', '슈퍼·메가싸네 철거지', '고스트 타입 · 포켓파인더로 유령 찍기'),
  c('gym', 'special', '나누의 큰 시련', '말리에시티', '17번도로', '울라울라섬의 왕 · 악 타입'),
  c('gym', 'special', '하푸우의 큰 시련', '포니대협곡 입구', '포니대협곡', '포니섬의 여왕 · 땅 타입'),
  c('gym', 'special', '포니대협곡의 시련', '포니대협곡', '포니대협곡', '드래곤 타입 · 캡틴이 없는 시련'),

  quest(c('event', 'visit', '코스모그 구출', '릴리마을 마할로 산길', '1번도로', '스타팅 포켓몬'), 'start', '깨비참에게 둘러싸인 코스모그를 감싸자 흔들다리가 무너졌다. 카푸꼬꼬꼭이 떨어지는 두 사람을 구해 주고 빛나는돌을 남기고 갔다. 섬의 왕 할라가 포켓몬을 한 마리 골라 가져가라고 한다.'),
  rival('하우', '릴리마을', '1번도로', 'hau-1', '첫 승부에서 이겼다! 할라가 빛나는돌로 Z파워링을 만들어 주기로 했다.', { quest: ['start'] }),
  duel(c('event', 'special', '라이벌 하우 (릴리마을 축제)', '릴리마을', '1번도로', '카푸꼬꼬꼭에게 바치는 승부'), 'hau-2', '섬의 수호신에게 바치는 승부에서 이겼다! 할라가 Z파워링을 건네주었다. 이제 섬 순례를 떠날 수 있다.', { cond: { quest: ['hau-1'] } }),
  quest(c('event', 'visit', '트레이너스쿨', '1번도로 (트레이너스쿨)', '1번도로 (트레이너스쿨)', '쿠쿠이박사의 과제'), 'trainers-school', '선생님들을 모두 이기고 트레이너스쿨을 졸업했다. 쿠쿠이박사가 학습장치를 주었다.', { reward: [['exp-share', 1]] }),
  duel(c('event', 'special', '스컬단과 캡틴 일리마', '하우올리시티', '하우올리시티', '선착장에서 소란을 피우는 스컬단'), 'hauoli', '스컬단을 쫓아내고 일리마의 실력 시험도 통과했다. 일리마는 우거진 동굴에서 기다리겠다고 했다.'),
  rival('하우', '3번도로', '3번도로', 'hau-3', '하우는 할라의 큰 시련에 도전하러 마을로 돌아가자고 했다.'),
  quest(c('event', 'visit', '사라진 코스모그', '멜레멜레 화원', '멜레멜레 화원', '릴리에의 부탁'), 'meadow', '노란 꽃밭에서 놀고 있던 코스모그를 찾아 릴리에에게 데려다주었다.'),
  duel(c('event', 'special', '일리마 (1번도로)', '1번도로', '1번도로', '일리마의 시련을 끝낸 뒤'), 'ilima-2', '일리마는 섬 순례를 즐기라며 응원해 주었다.', { cond: { badges: 1 } }),
  duel(c('event', 'special', '덱시오와 지나', '환대시티', '4번도로', '칼로스지방에서 온 두 사람 · 원작: 둘 중 한 사람을 고름'), 'dexio-sina', '덱시오가 지가르데큐브를 맡겼다. 알로라 곳곳에 흩어진 지가르데의 셀을 모아 달라고 한다.'),
  quest(c('event', 'visit', '공간연구소', '환대시티', '4번도로', '버넷박사와 울트라홀 연구'), 'burnet', '버넷박사에게 다른 세계로 이어지는 울트라홀과 그곳에서 온다는 울트라비스트 이야기를 들었다.'),
  rival('하우', '오하나마을', '4번도로', 'hau-4', '하우는 오하나목장에서 만나자며 먼저 달려갔다.'),
  duel(c('event', 'special', '글라디오 (5번도로)', '5번도로', '5번도로', '스컬단에 고용된 소년 · 타입:널'), 'gladion-1', '글라디오는 스컬단의 조무래기들을 돌려보내고 말없이 사라졌다.'),
  duel(c('event', 'visit', '머드나기를 괴롭히는 스컬단', '6번도로', '6번도로', '하푸우와의 만남'), 'skull-route6', '스컬단을 쫓아내고 머드나기를 구했다. 하푸우가 고맙다고 인사했다.'),
  duel(c('event', 'special', '배틀로열 체험', '로열 애버뉴 로열돔', '6번도로', '로열마스크가 권한 승부 · 원작: 네 사람이 한꺼번에 싸움'), 'battle-royal', '하우와 글라디오를 이기고 로열마스크에게 칭찬을 들었다. 어딘가 쿠쿠이박사와 닮았다.'),
  duel(c('event', 'visit', '디그다터널의 스컬단', '디그다터널', '디그다터널'), 'digletts-tunnel', '디그다를 괴롭히던 스컬단을 하우와 함께 쫓아냈다.'),
  rival('하우', '디그다터널', '디그다터널', 'hau-5', '하우는 라이치의 큰 시련도 기대된다며 웃었다.', { quest: ['digletts-tunnel'] }),
  duel(c('event', 'visit', '메모리얼힐의 스컬단', '메모리얼힐', '메모리얼힐', '야돈의 꼬리를 노리는 조무래기'), 'memorial-hill', '스컬단을 쫓아냈다. 구해 준 야돈 곁의 에테르재단 직원이 인공섬에 초대하겠다고 했다.'),
  duel(c('event', 'special', '스컬단 간부 플루메리', '아칼라외곽', '아칼라외곽', '귀여운 동생들의 원수를 갚으러 옴'), 'plumeria-1', '플루메리는 다음에는 봐주지 않겠다며 물러났다.'),
  duel(c('event', 'special', '에테르파라다이스 견학', '에테르파라다이스', '하노하노비치', '라이치의 큰 시련을 끝낸 뒤 · 울트라홀에서 나타난 텅비드'), 'aether-ub', '울트라홀에서 나온 텅비드를 물리치자 구멍이 닫혔다. 루자미네 대표는 그 포켓몬을 구해야 한다고 했다.', { cond: { badges: 6 } }),
  rival('하우', '말리에시티', '말리에시티', 'hau-6', '하우는 말리에 정원에서 쿠쿠이박사를 만나자고 했다.'),
  duel(c('event', 'special', '스컬단 보스 구즈마 (말리에 정원)', '말리에시티 말리에 정원', '말리에 정원', '알로라에 포켓몬리그를 세우려는 쿠쿠이박사와 맞섬'), 'guzma-1', '구즈마를 이겼다! 쿠쿠이박사는 라나키라마운틴 꼭대기에 알로라의 첫 포켓몬리그를 세우겠다고 한다.'),
  duel(c('event', 'visit', '10번도로의 스컬단', '10번도로', '10번도로', '호쿠라니천문대로 가는 버스 정류장'), 'skull-route10', '버스 정류장 표지판을 훔치려던 스컬단을 쫓아냈다.'),
  duel(c('event', 'special', '멀레인', '호쿠라니큰산 호쿠라니천문대', '호쿠라니큰산', '천문대 소장 · 마마네의 사촌 형'), 'molayne', '멀레인이 쿠쿠이박사의 가면과 강철Z를 맡겼다.', { reward: [['steelium-z--held', 1]] }),
  duel(c('event', 'visit', '15번수로의 스컬단', '15번수로', '15번수로', '에테르하우스로 가는 길목'), 'skull-route15', '조무래기를 쫓아냈다. 스컬단이 에테르하우스의 포켓몬을 노리고 있는 듯하다.'),
  duel(c('event', 'special', '플루메리 (에테르하우스)', '에테르하우스', '15번수로', '아세로라의 시련을 끝낸 뒤'), 'plumeria-2', '스컬단이 아이들의 영구스를 데려갔다. 플루메리는 돌려받고 싶으면 포마을로 혼자 오라고 했다.', { cond: { quest: ['skull-route15'] } }),
  duel(c('event', 'gimmick', '스컬단의 아지트 포마을', '포마을', '17번도로', '늘 비가 내리는, 스컬단이 차지한 마을 · 벽을 돌아 들어감'), 'po-town', '조무래기들을 물리치고 수상한 저택 앞까지 왔다.', { cond: { quest: ['plumeria-2'] } }),
  duel(c('event', 'gimmick', '구즈마 (수상한 저택)', '포마을 수상한 저택', '17번도로', '암호를 대야 열리는 보스의 방'), 'guzma-2', '구즈마를 이기고 영구스를 되찾았다. 저택의 상자에서 벌레Z도 찾았다.', { reward: [['buginium-z--held', 1]], cond: { quest: ['po-town'] } }),
  duel(c('event', 'special', '글라디오 (에테르하우스)', '에테르하우스', '15번수로', '릴리에가 플루메리를 따라간 뒤'), 'gladion-2', '코스모그가 위험하다는 말을 들은 글라디오가 배를 준비했다. 목적지는 에테르파라다이스다.', { cond: { quest: ['guzma-2'] } }),
  duel(c('event', 'gimmick', '에테르파라다이스 잠입', '에테르파라다이스', '17번도로', '나누의 큰 시련을 끝낸 뒤 · 글라디오·하우와 함께'), 'aether-invasion', '자우보 지부장에게서 엘리베이터 열쇠를 빼앗았다. 대표의 저택은 맨 안쪽이다.', { cond: { quest: ['gladion-2'], badges: 9 } }),
  duel(c('event', 'gimmick', '구즈마 (에테르파라다이스)', '에테르파라다이스', '17번도로', '대표의 저택을 지키는 스컬단'), 'guzma-3', '구즈마를 이기고 루자미네의 방으로 들어갔다.', { cond: { quest: ['aether-invasion'] } }),
  duel(c('event', 'special', '에테르재단 대표 루자미네', '에테르파라다이스', '17번도로', '릴리에와 글라디오의 어머니'), 'lusamine-1', '루자미네는 코스모그의 힘으로 연 울트라홀 너머로 사라졌다. 글라디오가 마스터볼을 건네주고, 릴리에는 전설의 포켓몬을 부르는 두 피리 이야기를 했다.', { reward: [['master-ball', 1]], cond: { quest: ['guzma-3'] } }),
  duel(c('event', 'visit', '포니옛길의 스컬단', '포니옛길', '포니옛길', '돌아오지 않는 보스를 걱정하는 단원들'), 'skull-poni', '플루메리가 구즈마를 부탁한다며 독Z를 건네주었다.', { reward: [['poisonium-z--held', 1]], cond: { quest: ['lusamine-1'] } }),
  quest(c('event', 'visit', '나시·아일랜드의 피리', '나시·아일랜드', '나시·아일랜드', '바다민족의 마을 촌장의 배를 타고 감'), 'exeggutor-island', '비를 피하며 릴리에와 이야기를 나눈 뒤, 섬 안쪽 받침대에서 피리를 찾았다.', { cond: { quest: ['lusamine-1'] } }),
  quest(c('event', 'gimmick', '일륜의 제단 / 월륜의 제단', '포니대협곡 꼭대기', '포니대협곡', '썬은 일륜의 제단, 문은 월륜의 제단 · 태양의피리와 달의피리를 붊 · 모든 시련을 끝낸 뒤'), 'altar', '두 피리의 소리에 제단이 빛나자 코스모움이 솔가레오(썬)·루나아라(문)로 진화했다. 그 등에 올라 울트라홀로 뛰어들었다.', { cond: { quest: ['exeggutor-island'], badges: 11 } }),
  duel(c('event', 'special', '울트라스페이스의 루자미네', '울트라스페이스', '포니대협곡', '텅비드와 하나가 된 루자미네 · 포켓몬들이 오라에 싸여 있음'), 'lusamine-2', '루자미네를 텅비드에게서 떼어 내 함께 돌아왔다. 릴리에는 코스모그였던 포켓몬이 여행을 함께하고 싶어 한다고 했다.', { cond: { quest: ['altar'] } }),
  duel(c('event', 'special', '글라디오 (라나키라마운틴)', '라나키라마운틴', '라나키라마운틴', '실버디로 진화한 파트너'), 'gladion-3', '글라디오는 자신도 언젠가 리그에 도전하겠다고 했다.'),
  rival('하우', '라나키라마운틴', '라나키라마운틴', 'hau-7', '하우는 할아버지를 넘어서겠다는 다짐을 새로 했다.'),
  // 엔딩 후
  quest(c('event', 'visit', '릴리에의 작별', '하우올리시티', '하우올리시티', '엔딩 후'), 'farewell', '릴리에는 어머니를 낫게 하려고 관동지방으로 떠났다. 하우와 함께 멀어지는 배를 배웅했다.', { cond: { league: true } }),
  quest(c('event', 'special', '울트라비스트 사냥', '8번도로 로드사이드모텔', '8번도로', '엔딩 후 · 국제경찰 핸섬과 리라의 부탁 · 원작: 리라와 먼저 승부'), 'ultra-beasts', '리라에게 실력을 인정받았다. 에테르파라다이스의 비케가 울트라비스트용으로 만든 울트라볼을 건네주었다.', { reward: [['beast-ball', 10]], cond: { league: true } }),
  duel(c('event', 'special', '나누 (바다민족의 마을)', '바다민족의 마을', '바다민족의 마을', '엔딩 후 · 종이신도·철화구야를 잡은 뒤 · 10년 전 사건의 이야기'), 'nanu-2', '나누는 이제 말리지 않겠다며, 마지막 울트라비스트가 엔드케이브에 있다고 알려 주었다.', { cond: { league: true, caught: ['kartana', 'celesteela'] } }),
  duel(c('event', 'special', '구즈마 (하우올리시티 해변)', '하우올리시티', '하우올리시티', '엔딩 후 · 할라의 제자로 돌아간 구즈마'), 'guzma-4', '구즈마는 처음부터 다시 단련하겠다며 각성의돌을 건네주었다.', { reward: [['dawn-stone', 1]], cond: { league: true } }),
  duel(c('event', 'special', '자우보 (에테르파라다이스)', '에테르파라다이스', '하노하노비치', '엔딩 후'), 'faba-2', '평직원이 된 자우보는 다시 지부장 자리로 올라가겠다고 했다.', { cond: { league: true } }),
  duel(c('event', 'special', '덱시오의 키스톤', '포니옛길', '포니옛길', '엔딩 후 · 메가진화를 쓰는 덱시오'), 'dexio-2', '덱시오가 Z파워링에 끼울 키스톤과 후디나이트를 선물했다.', { reward: [['alakazite', 1]], cond: { league: true } }),
  duel(c('event', 'special', '이브이 퀘스트', '로열 애버뉴', '6번도로', '엔딩 후 · 왕년의 이브이 진화형 사용자 여덟 사람 · 원작: 알로라 곳곳을 찾아다님'), 'eevee-quest', '여덟 사람과 마지막 이브이 사용자까지 모두 이기고 이브이Z를 받았다.', { reward: [['eevium-z--held', 1]], cond: { league: true } }),
  duel(c('event', 'special', 'GAME FREAK 모리모토', '환대시티 GAME FREAK', '4번도로', '엔딩 후 · Lv.62'), 'morimoto', '모리모토를 이겼다! 정말 강하다며 감탄했다.', { cond: { league: true } }),
  duel(c('event', 'special', '레드와 그린', '포니험로 배틀트리', '포니험로', '엔딩 후 · 관동지방에서 온 두 전설 · 원작: 둘 중 한 사람을 고름'), 'red-blue', '두 사람을 이겼다! 그린이 배틀트리로 초대하며 관동 스타팅 포켓몬의 메가스톤을 건네주었다.', {
    reward: [['venusaurite', 1], ['charizardite-x', 1], ['charizardite-y', 1], ['blastoisinite', 1]],
    cond: { league: true },
  }),
  duel(c('event', 'special', '챔피언 방어전 하우', '포켓몬리그', '라나키라마운틴', '엔딩 후 · 원작: 리그에 다시 갈 때마다 도전자가 무작위로 나옴'), 'defense-hau', '챔피언의 자리를 지켜 냈다! 하우는 몇 번이든 다시 도전하겠다고 했다.', { cond: { league: true } }),
  duel(c('event', 'special', '챔피언 방어전 글라디오', '포켓몬리그', '라나키라마운틴', '엔딩 후'), 'defense-gladion', '챔피언의 자리를 지켜 냈다! 글라디오와 실버디는 조용히 돌아섰다.', { cond: { league: true } }),
  duel(c('event', 'special', '챔피언 방어전 플루메리', '포켓몬리그', '라나키라마운틴', '엔딩 후'), 'defense-plumeria', '챔피언의 자리를 지켜 냈다! 플루메리는 후련한 얼굴로 웃었다.', { cond: { league: true } }),

  from(c('item', 'visit', 'Z파워링', '릴리마을 (할라)', '1번도로', 'Z크리스탈과 함께 Z기술을 쓰게 해 줌'), 'hau-2'),
  quest(c('item', 'visit', '로토무도감', '1번도로 (쿠쿠이박사)', '1번도로'), 'rotom-dex', '포켓몬 도감에 로토무가 들어갔다. 가야 할 곳을 알려 주는 든든한 길동무다.', { cond: { quest: ['hau-2'] } }),
  from(c('item', 'gimmick', '지가르데큐브', '환대시티 (덱시오)', '4번도로', '지가르데의 셀과 코어를 모음'), 'dexio-sina'),
  quest(c('item', 'visit', '포켓라이드 바랜드 서치', '오하나목장 (마오)', '오하나목장', '숨겨진 도구를 냄새로 찾음'), 'ride-stoutland', '마오가 라이드기어에 바랜드를 등록해 주었다. 냄새를 맡아 숨겨진 도구를 찾아낸다.'),
  quest(c('item', 'visit', '포켓라이드 만마드 대시', '12번도로 (하푸우)', '12번도로', '울퉁불퉁한 바윗길을 지남'), 'ride-mudsdale', '하푸우가 라이드기어에 만마드를 등록해 주었다. 울퉁불퉁한 바윗길도 거뜬하다.'),
  quest(c('item', 'visit', '포켓라이드 샤크니아 제트', '15번수로 (블래리)', '15번수로', '물 위를 빠르게 달리며 바위를 부숨'), 'ride-sharpedo', '블래리가 라이드기어에 샤크니아를 등록해 주었다. 물 위의 바위를 부수며 달린다.'),
  from(c('item', 'gimmick', '태양의피리 · 달의피리', '나시·아일랜드', '나시·아일랜드', '썬은 달의피리, 문은 태양의피리를 여기서 찾음 · 다른 하나는 글라디오가 줌'), 'exeggutor-island'),
  from(c('item', 'gimmick', '키스톤', '포니옛길 (덱시오)', '포니옛길', '엔딩 후 · 메가진화'), 'dexio-2'),
  quest(c('item', 'visit', '선제공격손톱', '1번도로 (트레이너스쿨)', '1번도로 (트레이너스쿨)'), 'quick-claw', '트레이너스쿨에서 선제공격손톱을 받았다.', { reward: [['quick-claw', 1]] }),
  quest(c('item', 'visit', '평온의방울', '3번도로', '3번도로'), 'soothe-bell', '3번도로에서 평온의방울을 받았다.', { reward: [['soothe-bell', 1]] }),
  quest(c('item', 'visit', '부적금화', '오하나목장', '오하나목장'), 'amulet-coin', '목장에서 부적금화를 받았다.', { reward: [['amulet-coin', 1]] }),
  quest(c('item', 'visit', '진화의휘석', '코니코니시티', '아칼라외곽'), 'eviolite', '코니코니시티에서 진화의휘석을 받았다.', { reward: [['eviolite', 1]] }),
  quest(c('item', 'visit', '행복의알', '1번도로 (쿠쿠이박사)', '말리에시티', '원작: 도감을 채우면 받음'), 'lucky-egg', '쿠쿠이박사가 도감을 보고 감탄하며 행복의알을 주었다.', { reward: [['lucky-egg', 1]] }),
  quest(c('item', 'visit', '업그레이드', '에테르하우스', '15번수로'), 'up-grade', '에테르하우스에서 업그레이드를 받았다.', { reward: [['up-grade', 1]] }),
  quest(c('item', 'gimmick', '괴상한패치', '에테르파라다이스', '17번도로', '루자미네를 막은 뒤'), 'dubious-disc', '연구실에서 괴상한패치를 찾았다.', { reward: [['dubious-disc', 1]], cond: { quest: ['lusamine-1'] } }),
  quest(c('item', 'gimmick', '생명의구슬', '엔드케이브', '엔드케이브', '엔딩 후'), 'life-orb', '동굴 안쪽에서 생명의구슬을 찾았다.', { reward: [['life-orb', 1]] }),
  zCrystal('비행Z', 'flyinium', '텐캐럿힐', '텐캐럿힐', '켄타로스 러시로 바위를 부수고 들어감', '텐캐럿힐의 받침대에서 비행Z를 찾았다.'),
  zCrystal('피카츄Z', 'pikanium', '코니코니시티', '아칼라외곽', '피카츄를 보여 줌', '피카츄를 보여 주자 피카츄를 좋아하는 사람이 피카츄Z를 주었다.', { caught: ['pikachu'] }),
  quest(c('item', 'visit', '모크나이퍼Z · 어흥염Z · 누리레느Z', '말리에시티 말리에 정원 (쿠쿠이박사)', '말리에 정원', '구즈마를 이긴 뒤 · 원작: 고른 스타팅의 것 하나'), 'z-starters', '쿠쿠이박사가 스타팅 포켓몬의 마지막 모습을 위한 Z크리스탈을 주었다.', {
    reward: [['decidium-z--held', 1], ['incinium-z--held', 1], ['primarium-z--held', 1]],
    cond: { quest: ['guzma-1'] },
  }),
  zCrystal('에스퍼Z', 'psychium', '하이나사막', '하이나사막', '모래바람 속의 갈림길', '사막 깊은 곳의 받침대에서 에스퍼Z를 찾았다.'),
  zCrystal('페어리Z', 'fairium', '포니대협곡 (말리화)', '포니대협곡', '포니대협곡의 시련을 끝낸 뒤 · 시련을 준비하지 않은 캡틴', '말리화가 시련 대신이라며 페어리Z를 주었다.', { badges: 11 }),
  zCrystal('알로라이Z', 'aloraichium', '바다민족의 마을', '바다민족의 마을', '알로라 라이츄를 보여 줌', '알로라 라이츄를 보여 주자 알로라이Z를 주었다.', { caught: ['raichu-alola'] }),
  zCrystal('얼음Z', 'icium', '라나키라마운틴', '라나키라마운틴', '리그로 가는 동굴 안', '얼어붙은 동굴의 받침대에서 얼음Z를 찾았다.'),
  zCrystal('카푸Z', 'tapunium', '전쟁의 유적', '1번도로', '엔딩 후 · 카푸꼬꼬꼭과 승부한 뒤', '카푸꼬꼬꼭이 있던 자리에 카푸Z가 남아 있었다.', { league: true, caught: ['tapu-koko'] }),
  quest(c('item', 'visit', '메모리', '에테르파라다이스 (글라디오)', '하노하노비치', '엔딩 후 · 타입:널이 진화한 실버디의 타입을 바꾸는 도구'), 'memories', '글라디오가 타입:널과 함께 메모리를 모두 맡겼다.', {
    reward: SM_MEMORIES.map((t) => [`${t}-memory`, 1]),
    cond: { league: true },
  }),

  get(c('gift', 'visit', '나몰빼미 / 냐오불 / 누리공', '릴리마을 (할라)', '1번도로'), 'starters', 'gift', { rowlet: 5, litten: 5, popplio: 5 }, { pick: true }),
  get(c('gift', 'visit', '이브이 알', '오하나목장 키우미집', '오하나목장'), 'eevee-egg', 'gift', { eevee: 1 }),
  get(c('gift', 'visit', '프테라', '바다민족의 마을', '바다민족의 마을'), 'aerodactyl', 'gift', { aerodactyl: 40 }),
  get(c('gift', 'visit', '폴리곤', '에테르하우스', '15번수로', '엔딩 후 · 재단 직원의 사과'), 'porygon', 'gift', { porygon: 30 }, { cond: { league: true } }),
  get(c('gift', 'gimmick', '타입:널', '에테르파라다이스 (글라디오)', '하노하노비치', '엔딩 후'), 'type-null', 'gift', { 'type-null': 40 }, { cond: { league: true } }),
  get(
    c('gift', 'gimmick', '게임 내 교환', '알로라 각지', '2번도로', '파티의 포켓몬을 건네주고 교환'),
    'trades',
    'trade',
    trades({ machop: 'spearow', bounsweet: 'lillipup', poliwhirl: 'zubat', happiny: 'pancham', 'golem-alola': 'haunter', steenee: 'granbull', talonflame: 'bewear' }),
  ),

  get(c('fossil', 'visit', '라이치의 보석점 화석', '코니코니시티', '아칼라외곽', '원작: 하나에 7000원 · 썬은 두개의화석·날개화석, 문은 방패의화석·덮개화석'), 'shop-fossil', 'fossil', fossils(15, SM_FOSSILS)), // 확인필요 (버전별로 파는 화석)
  get(c('fossil', 'visit', '화석 복원', '8번도로 화석복원소', '8번도로'), 'restore', 'restore', fossils(15, SM_FOSSILS)), // 확인필요 (복원 레벨)

  wild(c('special', 'visit', '난입배틀', '알로라 각지', '1번도로', '원작: 싸우던 포켓몬이 동료를 부름 · 여기서는 동료로만 나오는 포켓몬이 야생에서 낮은 확률로 나타남')),
  islandScan('멜레멜레섬', 'scan-melemele', '3번도로', { totodile: 12, deino: 13, horsea: 18, klink: 8, chikorita: 10, litwick: 10, cyndaquil: 12 }),
  islandScan('아칼라섬', 'scan-akala', '아칼라외곽', { spheal: 19, luxio: 20, honedge: 23, venipede: 14, bellsprout: 16, marill: 17, gothita: 17 }),
  islandScan('울라울라섬', 'scan-ulaula', '16번도로', { swinub: 31, duosion: 33, roselia: 34, staravia: 27, vigoroth: 27, axew: 28, rhyhorn: 30 }),
  islandScan('포니섬', 'scan-poni', '나시·아일랜드', { serperior: 43, samurott: 43, emboar: 43 }),
  islandScan('포니섬 북쪽', 'scan-poni-2', '포니험로', { conkeldurr: 57, togekiss: 59, leavanny: 57, eelektross: 55 }, '엔딩 후'),

  get(c('legend', 'gimmick', '솔가레오 / 루나아라', '일륜의 제단 / 월륜의 제단', '포니대협곡', '썬은 솔가레오, 문은 루나아라'), 'cover', 'battle', { solgaleo: 55, lunala: 55 }, { cond: { quest: ['lusamine-2'] } }),
  get(c('legend', 'gimmick', '코스모그', '울라울라 화원 일륜의 호수 / 월륜의 호수', '울라울라 화원', '엔딩 후 · 솔가레오·루나아라와 함께 낮과 밤이 뒤집힌 세계로'), 'cosmog', 'gift', { cosmog: 5 }, { cond: { league: true, caught: ['solgaleo', 'lunala'] } }),
  get(c('legend', 'gimmick', '카푸꼬꼬꼭', '전쟁의 유적', '1번도로', '엔딩 후 · 멜레멜레섬의 수호신'), 'tapu-koko', 'battle', { 'tapu-koko': 60 }, { cond: { league: true } }),
  get(c('legend', 'gimmick', '카푸나비나', '생명의 유적', '아칼라외곽', '엔딩 후 · 아칼라섬의 수호신'), 'tapu-lele', 'battle', { 'tapu-lele': 60 }, { cond: { league: true } }),
  get(c('legend', 'gimmick', '카푸브루루', '결실의 유적', '하이나사막', '엔딩 후 · 울라울라섬의 수호신'), 'tapu-bulu', 'battle', { 'tapu-bulu': 60 }, { cond: { league: true } }),
  get(c('legend', 'gimmick', '카푸느지느', '피안의 유적', '포니의 거친 해안', '엔딩 후 · 포니섬의 수호신'), 'tapu-fini', 'battle', { 'tapu-fini': 60 }, { cond: { league: true } }),
  ultraBeast('텅비드', 'nihilego', 55, { spd: 2 }, '벨라화산공원 · 디그다터널', '디그다터널', '엔딩 후 · UB01 PARASITE', []),
  ultraBeast('매시붕', 'buzzwole', 65, { def: 2 }, '멜레멜레 화원', '멜레멜레 화원', '엔딩 후 · 썬 · 원작: 두 마리', ['nihilego']),
  ultraBeast('페로코체', 'pheromosa', 60, { spe: 2 }, '우거진 동굴', '우거진 동굴', '엔딩 후 · 문 · 원작: 네 마리', ['nihilego']),
  ultraBeast('전수목', 'xurkitree', 65, { spa: 2 }, '셰이드정글 · 메모리얼힐', '셰이드정글', '엔딩 후 · 원작: 두 마리 · 말리화와 먼저 승부', ['buzzwole', 'pheromosa']),
  ultraBeast('종이신도', 'kartana', 60, { atk: 2 }, '17번도로 · 말리에 정원', '17번도로', '엔딩 후 · 썬 · 원작: 네 마리', ['xurkitree']),
  ultraBeast('철화구야', 'celesteela', 65, { def: 2 }, '하이나사막 · 말리에 정원', '하이나사막', '엔딩 후 · 문 · 원작: 두 마리', ['xurkitree']),
  ultraBeast('악식킹', 'guzzlord', 70, { atk: 2 }, '엔드케이브', '엔드케이브', '엔딩 후', [], ['nanu-2']),
  get(c('legend', 'gimmick', '네크로즈마', '텐캐럿힐 가장 깊은 공동', '텐캐럿힐', '엔딩 후 · 울트라비스트를 모두 잡은 뒤'), 'necrozma', 'battle', { necrozma: 75 }, { cond: { league: true, caught: ['guzzlord'] } }),
  quest(c('legend', 'gimmick', '지가르데 셀 모으기', '알로라 각지', '17번도로', '지가르데큐브 필요 · 원작: 셀 95개와 코어 5개'), 'zygarde-cells', '알로라 곳곳을 뒤져 지가르데의 셀과 코어를 쉰 개 넘게 모았다. 16번도로의 연구 캠핑카에서 지가르데를 조합할 수 있다.', { cond: { quest: ['dexio-sina'] } }),
  get(c('legend', 'gimmick', '지가르데', '16번도로 지가르데 연구 캠핑카', '16번도로', '셀 50개 · 50%폼 · 원작: 셀을 모두 모으면 스웜체인지 특성을 가진 지가르데도 조합함'), 'zygarde', 'gift', { 'zygarde-50': 50 }, { cond: { quest: ['zygarde-cells'] } }),
  get(c('legend', 'special', '마기아나', '하우올리시티', '하우올리시티', '원작은 QR코드 배포 이벤트 전용'), 'magearna', 'gift', { magearna: 50 }, MYTH),
  get(c('legend', 'special', '마샤도', '이벤트', '라나키라마운틴', '원작은 배포 이벤트 전용'), 'marshadow', 'gift', { marshadow: 50 }, MYTH),

  tower(c('facility', 'special', '배틀트리', '포니험로', '포니험로', '엔딩 후 연승')),
  c('facility', 'special', '배틀로열', '로열 애버뉴 로열돔', '6번도로', '네 사람이 한꺼번에 싸우는 승부'),
  c('minigame', 'special', '포켓리조트', '알로라 앞바다', '1번도로', '박스의 포켓몬이 노는 섬 · 나무열매와 콩'),
  c('minigame', 'special', '페스서클', '알로라 각지', '1번도로', '다른 트레이너와 교류하는 성'),
  c('minigame', 'special', '포켓파인더', '알로라 각지', '2번도로', '포켓몬 사진 찍기'),
  c('minigame', 'special', '대단한 특훈', '하우올리시티', '하우올리시티', '레벨 100 포켓몬의 개체값 단련 · 은색병뚜껑·금색병뚜껑'),
]

// ======================= 알로라 (울트라썬·울트라문) =======================
// 출처: serebii.net 의 울트라썬·울트라문 페이지 (Island Trials, Hau, Gladion, Ultra Recon Squad, Team Rainbow Rocket, Ultra Wormhole, Ultra Beasts, Gift·Legendary Pokémon, Totem Stickers, Island Scan, Items, TM)
// 한국어 이름은 포켓몬 위키(ko.fandom.com). 썬·문과 같이 버전마다 다른 것은 두 버전을 모두 넣음
const USUM_FOSSILS = { ...OLD_FOSSILS, ...UNOVA_FOSSILS, ...KALOS_FOSSILS }
/** 울트라워프라이드로 가는 전설의 포켓몬: 홀 빛깔마다 가는 세계가 다름 (모두 Lv.60) */
const warpLegend = (name: string, hole: string, id: string, mons: string[], desc: string, caught?: string[]): Content =>
  get(c('legend', 'gimmick', name, `울트라스페이스제로 (${hole} 울트라홀)`, '포니대협곡', `솔가레오·루나아라를 타고 하는 울트라워프라이드${desc ? ` · ${desc}` : ''}`), id, 'battle', Object.fromEntries(mons.map((p) => [p, 60])), { cond: { quest: ['ultra-necrozma'], ...(caught && { caught }) } })
/** 울트라워프라이드로 가는 울트라비스트의 고향 (하얀 울트라홀): 오라가 없고 몇 번이든 만남 */
const warpBeast = (name: string, p: string, world: string, desc: string): Content =>
  get(c('legend', 'gimmick', `울트라비스트 ${name}`, `${world} (하얀 울트라홀)`, '포니대협곡', `울트라워프라이드 · ${desc}`), p, 'battle', { [p]: 60 }, { repeat: true, cond: { quest: ['ultra-necrozma'] } })
/** 주인실을 모아 오박사에게 받는 주인 포켓몬 */
const totemGift = (stickers: number, gate: string, mons: Record<string, number>, desc = ''): Content =>
  get(c('gift', 'gimmick', `주인 포켓몬 (주인실 ${stickers}장)`, '환대비치 (오박사)', gate, ['원작: 알로라 곳곳에 붙은 주인실을 모으면 받는 커다란 포켓몬', desc].filter(Boolean).join(' · ')), `totem-${stickers}`, 'gift', mons)

const ALOLA_USUM: Content[] = [
  c('gym', 'special', '일리마의 시련', '우거진 동굴', '우거진 동굴', '노말 타입 · 굴에 숨은 포켓몬을 쓰러뜨리고 노말Z의 받침대로'),
  c('gym', 'special', '할라의 큰 시련', '릴리마을', '3번도로', '멜레멜레섬의 왕 · 격투 타입'),
  c('gym', 'special', '수련의 시련', '잔잔한물가언덕', '잔잔한물가언덕', '물 타입 · 라프라스를 타고 물보라의 정체를 살핌'),
  c('gym', 'special', '키아웨의 시련', '벨라화산공원', '벨라화산공원', '불꽃 타입 · 텅구리의 춤 사진에서 달라진 곳 찾기'),
  c('gym', 'special', '마오의 시련', '셰이드정글', '셰이드정글', '풀 타입 · 요리 재료 모으기'),
  c('gym', 'special', '라이치의 큰 시련', '생명의 유적', '아칼라외곽', '아칼라섬의 여왕 · 바위 타입'),
  c('gym', 'special', '마마네의 시련', '호쿠라니천문대', '호쿠라니큰산', '전기 타입 · 부품을 이어 정전을 고침'),
  c('gym', 'special', '아세로라의 시련', '슈퍼·메가싸네 철거지', '슈퍼·메가싸네 철거지', '고스트 타입 · 포켓파인더로 유령 찍기'),
  c('gym', 'special', '나누의 큰 시련', '말리에시티', '17번도로', '울라울라섬의 왕 · 악 타입'),
  c('gym', 'special', '포니대협곡의 시련', '포니대협곡', '포니대협곡', '드래곤 타입 · 캡틴이 없는 시련'),
  c('gym', 'special', '말리화의 시련', '바다민족의 마을', '바다민족의 마을', '페어리 타입 · 다른 캡틴들에게서 일곱 빛깔 꽃잎을 모음'),
  c('gym', 'special', '하푸우의 큰 시련', '나시·아일랜드', '나시·아일랜드', '포니섬의 여왕 · 땅 타입'),

  quest(c('event', 'visit', '1번도로의 영구스', '1번도로', '1번도로', '이사 온 날의 첫 모험'), 'start', '야생 영구스 떼에게 쫓기자 쿠쿠이박사가 달려와 세 포켓몬 중 하나를 골라 함께 싸우게 해 주었다.'),
  rival('하우', '1번도로', '1번도로', 'hau-1', '첫 승부에서 이겼다! 하우는 릴리마을까지 함께 가자고 했다.', { quest: ['start'] }),
  quest(c('event', 'visit', '코스모그 구출', '릴리마을 마할로 산길', '1번도로', '릴리에의 부탁'), 'cosmog-bridge', '깨비참에게 둘러싸인 코스모그를 감싸자 흔들다리가 무너졌다. 카푸꼬꼬꼭이 떨어지는 두 사람을 구해 주고 빛나는돌을 남기고 갔다.', { cond: { quest: ['hau-1'] } }),
  duel(c('event', 'special', '라이벌 하우 (릴리마을 축제)', '릴리마을', '1번도로', '카푸꼬꼬꼭에게 바치는 승부'), 'hau-2', '섬의 수호신에게 바치는 승부에서 이겼다! 할라가 Z파워링을 건네주었다. 낯선 차림의 두 사람이 신기한 듯 축제를 바라보고 있었다.', { cond: { quest: ['cosmog-bridge'] } }),
  quest(c('event', 'visit', '트레이너스쿨', '1번도로 (트레이너스쿨)', '1번도로 (트레이너스쿨)', '쿠쿠이박사의 과제'), 'trainers-school', '선생님들을 모두 이기고 트레이너스쿨을 졸업했다. 쿠쿠이박사가 학습장치를 주었다.', { reward: [['exp-share', 1]] }),
  duel(c('event', 'special', '스컬단과 캡틴 일리마', '하우올리시티', '하우올리시티', '선착장에서 소란을 피우는 스컬단'), 'hauoli', '스컬단을 쫓아내고 일리마의 실력 시험도 통과했다. 일리마는 우거진 동굴에서 기다리겠다고 했다.'),
  rival('하우', '3번도로', '3번도로', 'hau-3', '하우는 할라의 큰 시련에 도전하러 마을로 돌아가자고 했다.'),
  duel(c('event', 'special', '울트라조사대 (바다연결동굴)', '바다연결동굴', '바다연결동굴', '울트라썬은 달스와 아마모, 울트라문은 미린과 시오니라 · 사라진 코스모그를 찾는 길'), 'recon-1', '다른 세계에서 왔다는 두 사람은 빛을 빼앗긴 자기들의 세계를 구하러 왔다고 했다. 꽃밭에서 놀던 코스모그도 찾아 릴리에에게 데려다주었다.'),
  quest(c('event', 'visit', '알로라포토클럽', '하우올리시티', '하우올리시티', '할라의 큰 시련을 끝낸 뒤'), 'photo-club', '포켓몬과 함께 기념사진을 찍었다. 이제 다른 섬으로 떠날 차례다.', { cond: { badges: 2 } }),
  duel(c('event', 'visit', '빅웨이브비치의 스컬단', '빅웨이브비치', '2번도로', '만타인서핑을 훼방 놓는 조무래기'), 'skull-bigwave', '스컬단을 쫓아냈다. 답례로 만타인을 타고 파도를 넘어 아칼라섬으로 건너갔다.', { cond: { quest: ['photo-club'] } }),
  duel(c('event', 'special', '덱시오와 지나', '환대시티', '4번도로', '칼로스지방에서 온 두 사람 · 원작: 둘 중 한 사람을 고름'), 'dexio-sina', '두 사람은 알로라 곳곳에 붙은 주인실 이야기를 들려주고 다음에 또 만나자고 했다.'),
  rival('하우', '오하나마을', '4번도로', 'hau-4', '하우는 오하나목장에서 만나자며 먼저 달려갔다.'),
  duel(c('event', 'visit', '식스테일을 괴롭히는 스컬단', '오하나마을', '4번도로', '알로라의 모습을 한 식스테일'), 'skull-paniola', '스컬단을 쫓아냈다. 지친 식스테일은 에테르재단이 맡아 돌보기로 했다.', { cond: { quest: ['hau-4'] } }),
  duel(c('event', 'special', '글라디오 (5번도로)', '5번도로', '5번도로', '스컬단에 고용된 소년 · 타입:널'), 'gladion-1', '글라디오는 스컬단의 조무래기들을 돌려보내고 말없이 사라졌다.'),
  duel(c('event', 'special', '울트라조사대 (오하나목장)', '오하나목장', '오하나목장', '수련의 시련을 끝낸 뒤 · 처음 보는 포켓몬 베베놈'), 'recon-2', '조사대는 빛나는 Z크리스탈에 놀라며, 빛을 빼앗은 네크로즈마의 이야기를 꺼냈다.', { cond: { badges: 3 } }),
  duel(c('event', 'visit', '머드나기를 괴롭히는 스컬단', '6번도로', '6번도로', '하푸우와의 만남'), 'skull-route6', '스컬단을 쫓아내고 머드나기를 구했다. 하푸우가 고맙다고 인사했다.'),
  duel(c('event', 'special', '배틀로열 체험', '로열 애버뉴 로열돔', '6번도로', '로열마스크가 권한 승부 · 원작: 네 사람이 한꺼번에 싸움'), 'battle-royal', '하우와 글라디오를 이기고 로열마스크에게 칭찬을 들었다. 어딘가 쿠쿠이박사와 닮았다.'),
  duel(c('event', 'visit', '디그다터널의 스컬단', '디그다터널', '디그다터널'), 'digletts-tunnel', '디그다를 괴롭히던 스컬단을 하우와 함께 쫓아냈다.'),
  rival('하우', '디그다터널', '디그다터널', 'hau-5', '하우는 라이치의 큰 시련도 기대된다며 웃었다.', { quest: ['digletts-tunnel'] }),
  duel(c('event', 'visit', '메모리얼힐의 스컬단', '메모리얼힐', '메모리얼힐', '야돈의 꼬리를 노리는 조무래기'), 'memorial-hill', '스컬단을 쫓아냈다. 구해 준 야돈 곁에서 에테르재단의 자우보가 고개를 끄덕였다.'),
  duel(c('event', 'special', '스컬단 간부 플루메리', '아칼라외곽', '아칼라외곽', '귀여운 동생들의 원수를 갚으러 옴'), 'plumeria-1', '플루메리는 다음에는 봐주지 않겠다며 물러났다.'),
  duel(c('event', 'special', '에테르파라다이스 견학', '에테르파라다이스', '하노하노비치', '라이치의 큰 시련을 끝낸 뒤 · 울트라홀에서 나타난 텅비드'), 'aether-ub', '울트라홀에서 나온 텅비드를 물리치자 구멍이 닫혔다. 울트라조사대는 재단과 손을 잡고 네크로즈마를 막으려 한다.', { cond: { badges: 6 } }),
  rival('하우', '말리에시티', '말리에시티', 'hau-6', '하우는 루가루암Z를 건네주며 말리에 정원에서 쿠쿠이박사를 만나자고 했다.', undefined, [['lycanium-z--held', 1]]),
  duel(c('event', 'special', '체육관오브관동', '말리에시티 체육관오브관동', '말리에시티', '관동지방의 체육관을 흉내 낸 곳 · 원작: 입장료 1000원, 하루에 한 번'), 'kanto-gym', '관장까지 모두 이기고 주황배지를 닮은 기념품을 받았다. 관장은 언젠가 진짜 체육관을 세우겠다고 했다.'),
  duel(c('event', 'visit', '말리에시티의 스컬단', '말리에시티', '말리에시티', '도서관으로 가는 길을 막은 조무래기'), 'skull-malie', '스컬단을 쫓아내고 도서관에서 빛을 빼앗은 포켓몬의 전설을 읽었다.'),
  duel(c('event', 'special', '스컬단 보스 구즈마 (말리에 정원)', '말리에시티 말리에 정원', '말리에 정원', '알로라에 포켓몬리그를 세우려는 쿠쿠이박사와 맞섬'), 'guzma-1', '구즈마를 이겼다! 쿠쿠이박사는 라나키라마운틴 꼭대기에 알로라의 첫 포켓몬리그를 세우겠다고 한다.'),
  duel(c('event', 'visit', '10번도로의 스컬단', '10번도로', '10번도로', '호쿠라니천문대로 가는 버스 정류장'), 'skull-route10', '버스 정류장 표지판을 훔치려던 스컬단을 쫓아냈다.'),
  quest(c('event', 'visit', '네크로즈마 이야기', '카푸마을', '카푸마을', '울트라조사대가 들려주는 울트라메가로폴리스의 옛날'), 'necrozma-tale', '세계에 빛을 나눠 주던 네크로즈마는 사람들이 빛을 욕심낸 탓에 상처를 입었고, 그 뒤로 빛을 빼앗으며 떠돈다고 한다.'),
  duel(c('event', 'visit', '15번수로의 스컬단', '15번수로', '15번수로', '에테르하우스로 가는 길목'), 'skull-route15', '조무래기를 쫓아냈다. 스컬단이 에테르하우스의 포켓몬을 노리고 있는 듯하다.'),
  duel(c('event', 'special', '플루메리 (에테르하우스)', '에테르하우스', '15번수로', '아세로라의 시련을 끝낸 뒤'), 'plumeria-2', '스컬단이 아이들의 영구스를 데려갔다. 플루메리는 돌려받고 싶으면 포마을로 혼자 오라고 했다.', { cond: { quest: ['skull-route15'] } }),
  duel(c('event', 'gimmick', '스컬단의 아지트 포마을', '포마을', '17번도로', '늘 비가 내리는, 스컬단이 차지한 마을 · 벽을 돌아 들어감'), 'po-town', '조무래기들을 물리치고 수상한 저택 앞까지 왔다.', { cond: { quest: ['plumeria-2'] } }),
  duel(c('event', 'gimmick', '구즈마 (수상한 저택)', '포마을 수상한 저택', '17번도로', '암호를 대야 열리는 보스의 방'), 'guzma-2', '구즈마를 이기고 영구스를 되찾았다. 저택의 상자에서 벌레Z도 찾았다.', { reward: [['buginium-z--held', 1]], cond: { quest: ['po-town'] } }),
  duel(c('event', 'special', '글라디오 (에테르하우스)', '에테르하우스', '15번수로', '릴리에가 끌려간 뒤'), 'gladion-2', '코스모그가 위험하다는 말을 들은 글라디오가 배를 준비했다. 목적지는 에테르파라다이스다.', { cond: { quest: ['guzma-2'] } }),
  duel(c('event', 'gimmick', '에테르파라다이스 잠입', '에테르파라다이스', '17번도로', '나누의 큰 시련을 끝낸 뒤 · 글라디오·하우와 함께'), 'aether-invasion', '지하 연구실을 지나 자우보 지부장을 이겼다. 대표의 저택은 맨 안쪽이다.', { cond: { quest: ['gladion-2'], badges: 9 } }),
  duel(c('event', 'special', '울트라조사대 (에테르파라다이스)', '에테르파라다이스', '17번도로', '네크로즈마를 막으려고 재단을 돕는 두 사람'), 'recon-3', '조사대는 네크로즈마와 맞설 만한 트레이너인지 시험하고 싶었다며 길을 비켜 주었다.', { cond: { quest: ['aether-invasion'] } }),
  duel(c('event', 'gimmick', '구즈마 (에테르파라다이스)', '에테르파라다이스', '17번도로', '대표의 저택을 지키는 스컬단'), 'guzma-3', '구즈마를 이기고 루자미네의 방으로 들어갔다.', { cond: { quest: ['recon-3'] } }),
  duel(c('event', 'special', '에테르재단 대표 루자미네', '에테르파라다이스', '17번도로', '릴리에와 글라디오의 어머니'), 'lusamine-1', '루자미네는 네크로즈마에게서 포켓몬들을 지키겠다며 코스모그의 힘으로 연 울트라홀로 뛰어들고, 구즈마도 뒤를 따랐다. 코스모그는 코스모움이 되어 움직이지 않는다. 글라디오가 마스터볼과 피리 하나를 건네주었다.', { reward: [['master-ball', 1]], cond: { quest: ['guzma-3'] } }),
  duel(c('event', 'visit', '포니옛길의 스컬단', '포니옛길', '포니옛길', '돌아오지 않는 보스를 걱정하는 단원들'), 'skull-poni', '플루메리가 구즈마를 부탁한다며 독Z를 건네주었다.', { reward: [['poisonium-z--held', 1]], cond: { quest: ['lusamine-1'] } }),
  quest(c('event', 'visit', '나시·아일랜드의 피리', '나시·아일랜드', '나시·아일랜드', '바다민족의 마을 촌장의 배를 타고 감'), 'exeggutor-island', '비를 피하며 릴리에와 이야기를 나눈 뒤, 섬 안쪽 받침대에서 피리를 찾았다.', { cond: { quest: ['lusamine-1'] } }),
  duel(c('event', 'special', '울트라조사대 (포니대협곡)', '포니대협곡', '포니대협곡', '제단으로 가는 길목'), 'recon-4', '조사대는 네크로즈마가 가까이 와 있다며, 제단에서 무슨 일이 생기면 돕겠다고 했다.', { cond: { quest: ['exeggutor-island'] } }),
  duel(c('event', 'gimmick', '일륜의 제단 / 월륜의 제단', '포니대협곡 꼭대기', '포니대협곡', '태양의피리와 달의피리를 붊 · 포니대협곡의 시련을 끝낸 뒤 · 울트라썬은 황혼의 갈기, 울트라문은 새벽의 날개'), 'necrozma-1', '두 피리의 소리에 코스모움이 솔가레오(울트라썬)·루나아라(울트라문)로 진화한 순간, 울트라홀에서 루자미네와 구즈마가 떨어지고 네크로즈마가 나타나 그 빛을 삼켰다. 물리쳤지만 네크로즈마는 하늘의 빛을 빼앗아 달아났다.', { cond: { quest: ['recon-4'], badges: 10 } }),
  duel(c('event', 'gimmick', '울트라네크로즈마', '울트라메가로폴리스 메가로타워', '포니대협곡', '조사대가 빌려준 루나아라(울트라썬)·솔가레오(울트라문)를 타고 가는 빛을 잃은 세계 · 모든 능력이 오라로 오름'), 'ultra-necrozma', '울트라네크로즈마를 이겼다! 알로라와 울트라메가로폴리스에 빛이 돌아왔다. 이제 제단에서 울트라워프라이드로 울트라스페이스를 여행할 수 있다.', { cond: { quest: ['necrozma-1'] } }),
  duel(c('event', 'gimmick', '무지개 꽃잎 (멜레멜레섬 · 아칼라섬)', '하우올리 묘원 · 셰이드정글', '셰이드정글', '말리화의 시련 준비 · 원작: 울트라썬은 마오, 울트라문은 수련과 승부'), 'mina-petals-1', '말리화에게 분홍 꽃잎을 받고, 일리마·마오·수련과도 승부해 꽃잎을 받았다.', { cond: { quest: ['ultra-necrozma'] } }),
  duel(c('event', 'gimmick', '무지개 꽃잎 (벨라화산공원 · 울라울라섬)', '벨라화산공원 · 호쿠라니천문대 · 에테르하우스', '호쿠라니큰산', '말리화의 시련 준비 · 원작: 울트라문에서만 나누와 승부'), 'mina-petals-2', '일곱 빛깔 꽃잎을 모두 모아 무지개꽃을 완성했다. 바다민족의 마을에서 말리화의 시련이 기다린다.', { cond: { quest: ['mina-petals-1'] } }),
  duel(c('event', 'special', '글라디오 (라나키라마운틴)', '라나키라마운틴', '라나키라마운틴', '하푸우의 큰 시련을 끝낸 뒤 · 실버디로 진화한 파트너'), 'gladion-3', '글라디오는 릴리에가 마할로 산길에서 기다린다고 알려 주었다.', { cond: { badges: 12 } }),
  // 엔딩 후
  quest(c('event', 'visit', '릴리마을의 잔치', '릴리마을', '1번도로', '엔딩 후 · 첫 챔피언을 축하하는 밤'), 'party', '알로라의 첫 챔피언을 축하하는 잔치가 열렸다. 릴리에와 함께 전쟁의 유적을 찾아가 카푸꼬꼬꼭을 만났다.', { cond: { league: true } }),
  duel(c('event', 'special', '할라 (재대결)', '릴리마을', '1번도로', '엔딩 후 · 원작: 고르지 않은 두 스타팅의 Z크리스탈을 받음'), 'hala-2', '할라는 섬의 왕으로서 이보다 기쁜 승부는 없었다고 했다.', { cond: { league: true } }),
  duel(c('event', 'special', '일리마 (재대결)', '우거진 동굴', '우거진 동굴', '엔딩 후 · 주인 포켓몬을 진정시켜 달라는 부탁'), 'ilima-2', '일리마는 새로운 목표가 생겼다며 다시 단련하겠다고 했다.', { cond: { league: true } }),
  duel(c('event', 'special', '아칼라섬의 캡틴 세 사람', '셰이드정글', '셰이드정글', '엔딩 후 · 수련·키아웨·마오'), 'captains-akala', '세 캡틴을 모두 이겼다! 마오가 특별 요리를 대접해 주었다.', { cond: { league: true } }),
  duel(c('event', 'special', '덱시오의 키스톤', '포니광야', '포니광야', '엔딩 후 · 메가진화를 쓰는 덱시오'), 'dexio-2', '덱시오가 Z파워링에 끼울 키스톤과 후디나이트를 선물했다.', { reward: [['alakazite', 1]], cond: { league: true } }),
  duel(c('event', 'special', '덱시오와 지가르데', '16번도로 지가르데 연구 캠핑카', '16번도로', '엔딩 후 · 엔드케이브의 지가르데를 만난 뒤'), 'dexio-3', '덱시오는 지가르데가 당신을 따르고 싶어 한다며 지가르데큐브와 함께 맡겼다.', { cond: { league: true, caught: ['zygarde-50'] } }),
  duel(c('event', 'gimmick', '레인보우로켓단의 습격', '에테르파라다이스 (로켓단의 성)', '하노하노비치', '엔딩 후 · 두파팡·차곡차곡 소동이 끝난 뒤 · 마마네가 보낸 다급한 연락'), 'rainbow-gate', '에테르파라다이스가 로켓단의 성으로 바뀌어 있었다. 레인보우로켓단에 붙은 자우보를 이기고 성 안으로 들어갔다.', { cond: { league: true, caught: ['blacephalon', 'stakataka'] } }),
  duel(c('event', 'gimmick', '아쿠아단 보스 아강', '로켓단의 성 왼쪽 방', '하노하노비치', '워프 패널로 이어진 방 · 가이오가가 바다를 넓힌 세계에서 온 아강'), 'rainbow-aqua', '아강은 이 세계의 자신은 어떤 답을 찾았느냐고 묻고는 원래 세계로 돌아갔다.', { cond: { quest: ['rainbow-gate'] } }),
  duel(c('event', 'gimmick', '마그마단 보스 마적', '로켓단의 성 오른쪽 방', '하노하노비치', '그란돈이 대지를 넓힌 세계에서 온 마적'), 'rainbow-magma', '마적은 부하들을 걱정하며 원래 세계로 돌아갔다.', { cond: { quest: ['rainbow-gate'] } }),
  duel(c('event', 'gimmick', '갤럭시단 보스 태홍', '로켓단의 성 위층 왼쪽 방', '하노하노비치', '새 우주를 만들려던 세계에서 온 태홍 · 열쇠를 가진 조무래기 찾기'), 'rainbow-galactic', '태홍은 마음이라는 것의 힘을 인정할 수 없다는 말을 남기고 사라졌다.', { cond: { quest: ['rainbow-aqua', 'rainbow-magma'] } }),
  duel(c('event', 'gimmick', '플레어단 보스 플라드리', '로켓단의 성 위층 오른쪽 방', '하노하노비치', '최종병기를 쏜 세계에서 온 플라드리 · 버튼 둘 중 하나를 누름'), 'rainbow-flare', '플라드리는 아름다운 세계를 지켜 보이라는 말과 함께 사라졌다.', { cond: { quest: ['rainbow-aqua', 'rainbow-magma'] } }),
  duel(c('event', 'gimmick', '플라스마단 보스 게치스', '로켓단의 성 (루자미네의 방)', '하노하노비치', '릴리에를 인질로 잡은 게치스'), 'rainbow-plasma', '게치스가 끝까지 발버둥 치자 아크로마가 나타나 그를 원래 세계로 돌려보냈다.', { cond: { quest: ['rainbow-galactic', 'rainbow-flare'] } }),
  duel(c('event', 'gimmick', '레인보우로켓단 보스 비주기', '로켓단의 성 꼭대기', '하노하노비치', '전설의 포켓몬을 손에 넣은 세계의 비주기 · 메가뮤츠'), 'rainbow-giovanni', '비주기를 이겼다! 성은 에테르파라다이스로 돌아오고, 비케가 되찾은 큰금구슬을 한 아름 안겨 주었다.', { reward: [['big-nugget', 55]], cond: { quest: ['rainbow-plasma'] } }),
  duel(c('event', 'special', '자우보 (에테르파라다이스)', '에테르파라다이스', '하노하노비치', '레인보우로켓단을 물리친 뒤'), 'faba-2', '평직원이 된 자우보는 다시 지부장 자리로 올라가겠다고 했다.', { cond: { quest: ['rainbow-giovanni'] } }),
  duel(c('event', 'special', '체육관오브관동 (재대결)', '말리에시티 체육관오브관동', '말리에시티', '엔딩 후'), 'kanto-gym-2', '훨씬 강해진 체육관 사람들을 모두 이겼다.', { cond: { league: true, quest: ['kanto-gym'] } }),
  duel(c('event', 'special', '용규', '말리에시티 체육관오브관동', '말리에시티', '드래곤 타입 체육관을 세우려는 록 음악가'), 'ryuki-1', '용규는 체육관을 세우기 전에 챔피언의 자리부터 노리겠다고 했다.', { cond: { quest: ['kanto-gym-2'] } }),
  duel(c('event', 'special', '이브이 퀘스트', '로열 애버뉴', '6번도로', '엔딩 후 · 왕년의 이브이 진화형 사용자 여덟 사람 · 원작: 알로라 곳곳을 찾아다님'), 'eevee-quest', '여덟 사람과 마지막 이브이 사용자까지 모두 이기고 이브이Z를 받았다.', { reward: [['eevium-z--held', 1]], cond: { league: true } }),
  duel(c('event', 'special', 'GAME FREAK 모리모토와 이와오', '환대시티 GAME FREAK', '4번도로', '엔딩 후'), 'morimoto', '두 사람을 모두 이겼다! 정말 강하다며 감탄했다.', { cond: { league: true } }),
  duel(c('event', 'special', '레드와 그린', '포니험로 배틀트리', '포니험로', '엔딩 후 · 관동지방에서 온 두 전설 · 원작: 둘 중 한 사람을 고름'), 'red-blue', '두 사람을 이겼다! 그린이 배틀트리로 초대하며 관동 스타팅 포켓몬의 메가스톤을 건네주었다.', {
    reward: [['venusaurite', 1], ['charizardite-x', 1], ['charizardite-y', 1], ['blastoisinite', 1]],
    cond: { league: true },
  }),
  ...(
    [
      ['하우', 'hau', '하우는 몇 번이든 다시 도전하겠다고 했다.'],
      ['글라디오', 'gladion', '글라디오와 실버디는 조용히 돌아섰다.'],
      ['쿠쿠이박사', 'kukui', '쿠쿠이박사는 꿈꾸던 리그에서 최고의 승부를 했다며 크게 웃었다.'],
      ['구즈마', 'guzma', '구즈마는 자신을 탓하지 않고 파트너들의 어깨를 두드렸다.'],
      ['플루메리', 'plumeria', '플루메리는 후련한 얼굴로 웃었다.'],
      ['루자미네', 'lusamine', '루자미네는 아이들에게 자랑할 승부였다고 했다.'],
      ['하푸우', 'hapu', '하푸우는 만마드를 쓰다듬으며 다음을 기약했다.'],
      ['마마네', 'sophocles', '마마네는 새 발명품으로 다시 도전하겠다고 했다.'],
      ['용규', 'ryuki', '용규는 더 뜨거운 무대에서 다시 만나자고 했다.'],
    ] as const
  ).map(([name, id, text]) => duel(c('event', 'special', `챔피언 방어전 ${name}`, '포켓몬리그', '라나키라마운틴', '엔딩 후 · 원작: 리그에 다시 갈 때마다 도전자가 무작위로 나옴'), `defense-${id}`, `챔피언의 자리를 지켜 냈다! ${text}`, { cond: { league: true } })),

  from(c('item', 'visit', 'Z파워링', '릴리마을 (할라)', '1번도로', 'Z크리스탈과 함께 Z기술을 쓰게 해 줌'), 'hau-2'),
  quest(c('item', 'visit', '로토무도감', '1번도로 (쿠쿠이박사)', '1번도로'), 'rotom-dex', '포켓몬 도감에 로토무가 들어갔다. 가야 할 곳을 알려 주는 든든한 길동무다.', { cond: { quest: ['hau-2'] } }),
  quest(c('item', 'visit', '포켓라이드 바랜드 서치', '오하나목장 (마오)', '오하나목장', '숨겨진 도구를 냄새로 찾음'), 'ride-stoutland', '마오가 라이드기어에 바랜드를 등록해 주었다. 냄새를 맡아 숨겨진 도구를 찾아낸다.'),
  quest(c('item', 'visit', '포켓라이드 만마드 대시', '12번도로 (하푸우)', '12번도로', '울퉁불퉁한 바윗길을 지남'), 'ride-mudsdale', '하푸우가 라이드기어에 만마드를 등록해 주었다. 울퉁불퉁한 바윗길도 거뜬하다.'),
  quest(c('item', 'visit', '포켓라이드 샤크니아 제트', '15번수로 (블래리)', '15번수로', '물 위를 빠르게 달리며 바위를 부숨'), 'ride-sharpedo', '블래리가 라이드기어에 샤크니아를 등록해 주었다. 물 위의 바위를 부수며 달린다.'),
  from(c('item', 'gimmick', '태양의피리 · 달의피리', '나시·아일랜드', '나시·아일랜드', '울트라썬은 달의피리, 울트라문은 태양의피리를 여기서 찾음 · 다른 하나는 글라디오가 줌'), 'exeggutor-island'),
  from(c('item', 'gimmick', '키스톤', '포니광야 (덱시오)', '포니광야', '엔딩 후 · 메가진화'), 'dexio-2'),
  from(c('item', 'gimmick', '지가르데큐브', '16번도로 (덱시오)', '16번도로', '엔딩 후 · 지가르데의 폼과 기술을 바꿈'), 'dexio-3'),
  quest(c('item', 'visit', '선제공격손톱', '1번도로 (트레이너스쿨)', '1번도로 (트레이너스쿨)'), 'quick-claw', '트레이너스쿨에서 선제공격손톱을 받았다.', { reward: [['quick-claw', 1]] }),
  quest(c('item', 'gimmick', '광각렌즈', '1번도로 (트레이너스쿨)', '1번도로 (트레이너스쿨)', '한밤의 트레이너스쿨 7대 불가사의 · 원작: 밤에만'), 'wide-lens', '학교에 떠도는 일곱 가지 불가사의를 모두 풀고 광각렌즈를 받았다.', { reward: [['wide-lens', 1]], cond: { badges: 1 } }),
  quest(c('item', 'visit', '평온의방울', '3번도로', '3번도로'), 'soothe-bell', '3번도로에서 평온의방울을 받았다.', { reward: [['soothe-bell', 1]] }),
  quest(c('item', 'visit', '빛의점토', '해변 동굴', '해변 동굴', '빅웨이브비치 옆'), 'light-clay', '동굴 안쪽에서 빛의점토를 찾았다.', { reward: [['light-clay', 1]] }),
  quest(c('item', 'visit', '멘탈허브', '환대시티', '4번도로', '두고 간 몬스터볼의 주인 찾기'), 'mental-herb', '두고 간 볼을 주인에게 찾아 주고 멘탈허브를 받았다.', { reward: [['mental-herb', 1]] }),
  quest(c('item', 'visit', '부적금화', '오하나목장', '오하나목장'), 'amulet-coin', '목장에서 부적금화를 받았다.', { reward: [['amulet-coin', 1]] }),
  quest(c('item', 'visit', '진화의휘석', '코니코니시티', '아칼라외곽'), 'eviolite', '코니코니시티에서 진화의휘석을 받았다.', { reward: [['eviolite', 1]] }),
  quest(c('item', 'visit', '행복의알', '1번도로 (쿠쿠이박사)', '말리에시티', '원작: 도감을 채우면 받음'), 'lucky-egg', '쿠쿠이박사가 도감을 보고 감탄하며 행복의알을 주었다.', { reward: [['lucky-egg', 1]] }),
  quest(c('item', 'visit', '힘의머리띠', '10번도로', '10번도로', '흩어진 포곰곰 찾기'), 'muscle-band', '숨어 있던 포곰곰들을 모두 찾아 주고 힘의머리띠를 받았다.', { reward: [['muscle-band', 1]] }),
  quest(c('item', 'visit', '구애안경', '카푸마을', '카푸마을'), 'choice-specs', '카푸마을에서 구애안경을 찾았다.', { reward: [['choice-specs', 1]] }),
  quest(c('item', 'visit', '업그레이드', '에테르하우스', '15번수로'), 'up-grade', '에테르하우스에서 업그레이드를 받았다.', { reward: [['up-grade', 1]] }),
  quest(c('item', 'gimmick', '괴상한패치', '에테르파라다이스', '17번도로', '루자미네를 막은 뒤'), 'dubious-disc', '연구실에서 괴상한패치를 찾았다.', { reward: [['dubious-disc', 1]], cond: { quest: ['lusamine-1'] } }),
  quest(c('item', 'visit', '기합의띠', '포니들판', '포니들판'), 'focus-sash', '포니들판에서 기합의띠를 찾았다.', { reward: [['focus-sash', 1]] }),
  quest(c('item', 'visit', '생명의구슬', '라나키라마운틴', '라나키라마운틴'), 'life-orb', '눈 덮인 산길에서 생명의구슬을 찾았다.', { reward: [['life-orb', 1]] }),
  zCrystal('비행Z', 'flyinium', '텐캐럿힐', '텐캐럿힐', '켄타로스 러시로 바위를 부수고 들어감', '텐캐럿힐의 받침대에서 비행Z를 찾았다.'),
  zCrystal('피카츄Z', 'pikanium', '하노하노리조트', '하노하노비치', '피카츄를 보여 줌 · 원작: 피카츄를 스타로 만드는 촬영', '함께 간 피카츄가 촬영장의 스타가 되어 피카츄Z를 받았다.', { caught: ['pikachu'] }),
  zCrystal('잠만보Z', 'snorlium', '환대시티 파도소리호텔', '4번도로', '잠만보를 보여 줌', '잠만보를 보여 주자 호텔 손님이 잠만보Z를 주었다.', { caught: ['snorlax'] }),
  quest(c('item', 'visit', '모크나이퍼Z · 어흥염Z · 누리레느Z', '말리에시티 말리에 정원 (쿠쿠이박사)', '말리에 정원', '구즈마를 이긴 뒤 · 원작: 고른 스타팅의 것 하나, 나머지는 엔딩 후 할라와 다시 싸워 받음'), 'z-starters', '쿠쿠이박사가 스타팅 포켓몬의 마지막 모습을 위한 Z크리스탈을 주었다.', {
    reward: [['decidium-z--held', 1], ['incinium-z--held', 1], ['primarium-z--held', 1]],
    cond: { quest: ['guzma-1'] },
  }),
  zCrystal('강철Z', 'steelium', '호쿠라니큰산 호쿠라니천문대 (멀레인)', '호쿠라니큰산', '마마네의 시련을 끝낸 뒤', '천문대 소장 멀레인이 시련을 돌파한 것을 축하하며 강철Z를 주었다.', { badges: 7 }),
  zCrystal('에스퍼Z', 'psychium', '하이나사막', '하이나사막', '모래바람 속의 갈림길', '사막 깊은 곳의 받침대에서 에스퍼Z를 찾았다.'),
  zCrystal('따라큐Z', 'mimikium', '슈퍼·메가싸네 철거지', '슈퍼·메가싸네 철거지', '나누의 큰 시련을 끝낸 뒤 · 원작: 밤에만', '철거지 안쪽 방의 따라큐가 다시 찾아온 것을 반기며 따라큐Z를 남겼다.', { badges: 9 }),
  zCrystal('짜랑고우거Z', 'kommonium', '포니광야 (황야 옆굴)', '포니광야', '포니대협곡의 시련을 끝낸 뒤', '황야 옆굴의 받침대에서 짜랑고우거Z를 찾았다.', { badges: 10 }),
  zCrystal('알로라이Z', 'aloraichium', '바다민족의 마을', '바다민족의 마을', '알로라 라이츄를 보여 줌', '알로라 라이츄를 보여 주자 알로라이Z를 주었다.', { caught: ['raichu-alola'] }),
  zCrystal('얼음Z', 'icium', '라나키라마운틴', '라나키라마운틴', '리그로 가는 동굴 안', '얼어붙은 동굴의 받침대에서 얼음Z를 찾았다.'),
  zCrystal('솔가레오Z', 'solganium', '마할로 산길', '라나키라마운틴', '울트라썬 · 솔가레오를 잡은 뒤', '솔가레오의 빛이 솔가레오Z가 되었다.', { caught: ['solgaleo'] }),
  zCrystal('루나아라Z', 'lunalium', '마할로 산길', '라나키라마운틴', '울트라문 · 루나아라를 잡은 뒤', '루나아라의 빛이 루나아라Z가 되었다.', { caught: ['lunala'] }),
  zCrystal('울트라네크로Z', 'ultranecrozium', '라나키라마운틴', '라나키라마운틴', '네크로즈마를 잡은 뒤 · 원작: 합체한 네크로즈마가 울트라네크로즈마로 변신할 때 씀', '네크로즈마가 나눠 준 빛이 울트라네크로Z가 되었다.', { caught: ['necrozma'] }),
  zCrystal('카푸Z', 'tapunium', '전쟁의 유적', '1번도로', '엔딩 후 · 카푸꼬꼬꼭과 승부한 뒤', '카푸꼬꼬꼭이 있던 자리에 카푸Z가 남아 있었다.', { league: true, caught: ['tapu-koko'] }),
  quest(c('item', 'visit', '울트라볼과 메모리', '포니옛길 (비케)', '포니옛길', '엔딩 후 · 메모리는 타입:널이 진화한 실버디의 타입을 바꾸는 도구'), 'memories', '비케가 글라디오의 부탁이라며 타입:널과 메모리를 맡기고, 울트라비스트를 위한 울트라볼도 건네주었다. 포니수림 쪽 하늘이 심상치 않다고 한다.', {
    reward: [['beast-ball', 10], ...SM_MEMORIES.map((t): [string, number] => [`${t}-memory`, 1])],
    cond: { league: true },
  }),

  get(c('gift', 'visit', '나몰빼미 / 냐오불 / 누리공', '1번도로 (쿠쿠이박사)', '1번도로'), 'starters', 'gift', { rowlet: 5, litten: 5, popplio: 5 }, { pick: true }),
  get(c('gift', 'visit', '이브이 알', '오하나목장 키우미집', '오하나목장'), 'eevee-egg', 'gift', { eevee: 1 }),
  totemGift(20, '아칼라외곽', { gumshoos: 20, 'raticate-alola': 20 }, '울트라썬은 형사구스, 울트라문은 알로라 레트라'),
  totemGift(40, '아칼라외곽', { 'marowak-alola': 25, araquanid: 25 }, '울트라썬은 알로라 텅구리, 울트라문은 깨비물거미'),
  totemGift(50, '말리에 정원', { lurantis: 30, salazzle: 30 }, '울트라썬은 라란티스, 울트라문은 염뉴트'),
  totemGift(70, '호쿠라니큰산', { vikavolt: 35, togedemaru: 35 }, '울트라썬은 투구뿌논, 울트라문은 토게데마루'),
  totemGift(80, '17번도로', { 'mimikyu-disguised': 40 }),
  totemGift(100, '포니대협곡', { ribombee: 50, 'kommo-o': 50 }, '울트라썬은 에리본, 울트라문은 짜랑고우거'),
  get(c('gift', 'visit', '프테라', '바다민족의 마을', '바다민족의 마을'), 'aerodactyl', 'gift', { aerodactyl: 40 }),
  get(c('gift', 'gimmick', '파도타기 피카츄', '환대비치 만타인서핑', '포니들판', '원작: 네 해변의 만타인서핑에서 모두 최고 기록을 세우면 받음 · 파도타기를 배운 피카츄'), 'surf-pikachu', 'gift', [{ p: 'pikachu', lv: 40, moves: ['surf'] }]),
  get(c('gift', 'gimmick', '베베놈', '울트라메가로폴리스 (울트라조사대)', '포니대협곡', '울트라네크로즈마를 이긴 뒤 · 용의파동을 배우면 아고용으로 진화'), 'poipole', 'gift', { poipole: 40 }, { cond: { quest: ['ultra-necrozma'] } }),
  get(c('gift', 'gimmick', '타입:널', '포니옛길 (비케)', '포니옛길', '엔딩 후 · 글라디오가 맡긴 포켓몬'), 'type-null', 'gift', { 'type-null': 60 }, { cond: { league: true } }),
  get(c('gift', 'visit', '폴리곤', '에테르하우스', '15번수로', '레인보우로켓단을 물리친 뒤 · 재단 직원의 사과'), 'porygon', 'gift', { porygon: 30 }, { cond: { quest: ['rainbow-giovanni'] } }),
  get(
    c('gift', 'gimmick', '게임 내 교환', '알로라 각지', '2번도로', '파티의 포켓몬을 건네주고 교환'),
    'trades',
    'trade',
    trades({ hawlucha: 'spearow', noibat: 'lillipup', barboach: 'tentacool', arbok: 'trumbeak', trevenant: 'phantump', shellos: 'granbull', tauros: 'bewear' }),
  ),

  get(c('fossil', 'visit', '포켓리조트의 화석', '포켓리조트 (탐험 섬)', '아칼라외곽', '원작: 박스의 포켓몬이 굴을 탐험하다 가끔 찾아옴'), 'shop-fossil', 'fossil', fossils(15, USUM_FOSSILS)), // 확인필요 (버전별로 나오는 화석)
  get(c('fossil', 'visit', '화석 복원', '8번도로 화석복원소', '8번도로'), 'restore', 'restore', fossils(15, USUM_FOSSILS)), // 확인필요 (복원 레벨)

  wild(c('special', 'visit', '난입배틀', '알로라 각지', '1번도로', '원작: 싸우던 포켓몬이 동료를 부름 · 여기서는 동료로만 나오는 포켓몬이 야생에서 낮은 확률로 나타남')),
  wild(c('special', 'gimmick', '울트라스페이스제로의 야생 포켓몬', '울트라스페이스제로', '울트라스페이스제로 (절벽의 세계)', '엔딩 후 · 울트라워프라이드로 가는 네 세계 (절벽·물·평지·동굴)')),
  get(c('special', 'gimmick', '슬리퍼 사건', '하우올리시티', '하우올리시티', '라이치의 큰 시련을 끝낸 뒤 · 사라진 아이들을 재운 슬리퍼'), 'hypno', 'battle', { hypno: 29 }, { cond: { badges: 6 } }),
  get(c('special', 'gimmick', '이븐곰 쇼', '하우올리시티 쇼핑몰', '하우올리시티', '라이치의 큰 시련을 끝낸 뒤 · 무대에서 날뛰는 이븐곰'), 'bewear', 'battle', { bewear: 28 }, { cond: { badges: 6 } }),
  get(c('special', 'gimmick', '사람으로 변신한 메타몽', '9번도로 경찰서 · 코니코니시티', '9번도로', '라이치의 큰 시련을 끝낸 뒤 · 원작: 숨어 있는 메타몽 다섯 마리를 찾고 3만원을 받음'), 'ditto-five', 'battle', { ditto: 29 }, { repeat: true, cond: { badges: 6 } }),
  islandScan('멜레멜레섬', 'scan-melemele', '3번도로', { charmander: 12, squirtle: 12, onix: 14, horsea: 18, scatterbug: 9, bulbasaur: 10, litwick: 9 }),
  islandScan('아칼라섬', 'scan-akala', '아칼라외곽', { ralts: 17, spheal: 19, combusken: 20, honedge: 24, beedrill: 14, grovyle: 16, marshtomp: 17 }),
  islandScan('울라울라섬', 'scan-ulaula', '16번도로', { rhyhorn: 32, swinub: 33, prinplup: 35, grotle: 36, pidgeot: 29, monferno: 29, axew: 30 }),
  islandScan('포니섬', 'scan-poni', '나시·아일랜드', { chesnaught: 45, greninja: 44, delphox: 44 }),
  islandScan('포니섬 북쪽', 'scan-poni-2', '포니험로', { eelektross: 55, aggron: 57, rotom: 61, leavanny: 57 }, '엔딩 후'),

  get(c('legend', 'gimmick', '솔가레오 / 루나아라', '마할로 산길', '라나키라마운틴', '울트라썬은 솔가레오, 울트라문은 루나아라 · 라나키라마운틴에서 글라디오를 이긴 뒤 릴리에가 기다림'), 'cover', 'battle', { solgaleo: 60, lunala: 60 }, { cond: { quest: ['gladion-3'] } }),
  get(c('legend', 'gimmick', '네크로즈마', '라나키라마운틴', '라나키라마운틴', '빛을 잃고 약해진 네크로즈마 · 원작: 네크로플러스솔·네크로플러스루나로 솔가레오·루나아라와 합체'), 'necrozma', 'battle', { necrozma: 65 }, { cond: { quest: ['gladion-3'] } }),
  get(c('legend', 'gimmick', '코스모그', '울라울라 화원 일륜의 호수 / 월륜의 호수', '울라울라 화원', '엔딩 후 · 솔가레오·루나아라와 함께 낮과 밤이 뒤집힌 세계로'), 'cosmog', 'gift', { cosmog: 5 }, { cond: { league: true, caught: ['solgaleo', 'lunala'] } }),
  get(c('legend', 'gimmick', '카푸꼬꼬꼭', '전쟁의 유적', '1번도로', '엔딩 후 · 멜레멜레섬의 수호신'), 'tapu-koko', 'battle', { 'tapu-koko': 60 }, { cond: { quest: ['party'] } }),
  get(c('legend', 'gimmick', '카푸나비나', '생명의 유적', '아칼라외곽', '엔딩 후 · 아칼라섬의 수호신'), 'tapu-lele', 'battle', { 'tapu-lele': 60 }, { cond: { league: true } }),
  get(c('legend', 'gimmick', '카푸브루루', '결실의 유적', '하이나사막', '엔딩 후 · 울라울라섬의 수호신'), 'tapu-bulu', 'battle', { 'tapu-bulu': 60 }, { cond: { league: true } }),
  get(c('legend', 'gimmick', '카푸느지느', '피안의 유적', '포니의 거친 해안', '엔딩 후 · 포니섬의 수호신'), 'tapu-fini', 'battle', { 'tapu-fini': 60 }, { cond: { league: true } }),
  warpBeast('텅비드', 'nihilego', '울트라딥시', 'UB01 PARASITE'),
  warpBeast('매시붕', 'buzzwole', '울트라정글', '울트라썬'),
  warpBeast('페로코체', 'pheromosa', '울트라데저트', '울트라문'),
  warpBeast('전수목', 'xurkitree', '울트라플랜트', 'UB03 LIGHTNING'),
  warpBeast('종이신도', 'kartana', '울트라포레스트', '울트라썬'),
  warpBeast('철화구야', 'celesteela', '울트라밸리', '울트라문'),
  warpBeast('악식킹', 'guzzlord', '울트라빌딩', 'UB05 GLUTTON · 무너진 도시'),
  get(c('legend', 'gimmick', '울트라비스트 두파팡 / 차곡차곡', '포니수림', '포니수림', '엔딩 후 · 울트라썬은 두파팡, 울트라문은 차곡차곡 · 비케에게 울트라볼을 받은 뒤 · 원작: 두 마리'), 'poni-grove', 'battle', { blacephalon: 60, stakataka: 60 }, { cond: { quest: ['memories'] } }),
  warpLegend('프리져 / 썬더 / 파이어 / 칠색조 / 크레세리아', '빨간', 'warp-red', ['articuno', 'zapdos', 'moltres', 'ho-oh', 'cresselia'], '절벽의 세계 · 칠색조는 울트라썬'),
  warpLegend('토네로스 / 볼트로스 / 이벨타르', '빨간', 'warp-red-2', ['tornadus-incarnate', 'thundurus-incarnate', 'yveltal'], '절벽의 세계 · 울트라썬은 토네로스, 울트라문은 볼트로스와 이벨타르'),
  warpLegend('랜드로스', '빨간', 'warp-landorus', ['landorus-incarnate'], '토네로스·볼트로스 필요', ['tornadus-incarnate', 'thundurus-incarnate']),
  warpLegend('레쿠쟈', '빨간', 'warp-rayquaza', ['rayquaza'], '가이오가·그란돈 필요', ['kyogre', 'groudon']),
  warpLegend('뮤츠 / 라이코 / 앤테이 / 코바르온 / 테라키온 / 비리디온', '초록', 'warp-green', ['mewtwo', 'raikou', 'entei', 'cobalion', 'terrakion', 'virizion'], '평지의 세계 · 울트라썬은 라이코, 울트라문은 앤테이'),
  warpLegend('디아루가 / 레시라무 / 제크로무 / 제르네아스', '초록', 'warp-green-2', ['dialga', 'reshiram', 'zekrom', 'xerneas'], '평지의 세계 · 제크로무는 울트라문, 나머지는 울트라썬'),
  warpLegend('루기아 / 라티아스 / 라티오스 / 가이오가', '파란', 'warp-blue', ['lugia', 'latias', 'latios', 'kyogre'], '물의 세계 · 라티오스는 울트라썬, 나머지는 울트라문'),
  warpLegend('유크시 / 엠라이트 / 아그놈', '파란', 'warp-blue-2', ['uxie', 'mesprit', 'azelf'], '물의 세계'),
  warpLegend('스이쿤', '파란', 'warp-suicune', ['suicune'], '라이코·앤테이 필요', ['raikou', 'entei']),
  warpLegend('큐레무', '파란', 'warp-kyurem', ['kyurem'], '레시라무·제크로무 필요', ['reshiram', 'zekrom']),
  warpLegend('레지락 / 레지아이스 / 레지스틸 / 레지기가스', '노란', 'warp-yellow', ['regirock', 'regice', 'registeel', 'regigigas'], '동굴의 세계 · 레지기가스는 울트라문'),
  warpLegend('그란돈 / 펄기아 / 히드런', '노란', 'warp-yellow-2', ['groudon', 'palkia', 'heatran'], '동굴의 세계 · 펄기아는 울트라문, 나머지는 울트라썬'),
  warpLegend('기라티나', '노란', 'warp-giratina', ['giratina-altered'], '디아루가·펄기아 필요', ['dialga', 'palkia']),
  get(c('legend', 'gimmick', '지가르데', '엔드케이브', '엔드케이브', '엔딩 후 · 50%폼'), 'zygarde', 'battle', { 'zygarde-50': 60 }, { cond: { league: true } }),
  get(c('legend', 'gimmick', '덱시오의 지가르데', '16번도로 지가르데 연구 캠핑카', '16번도로', '엔딩 후 · 50%폼 · 덱시오를 이긴 뒤'), 'zygarde-gift', 'gift', { 'zygarde-50': 63 }, { cond: { quest: ['dexio-3'] } }),
  get(c('legend', 'special', '마기아나', '하우올리시티', '하우올리시티', '원작은 QR코드 배포 이벤트 전용'), 'magearna', 'gift', { magearna: 50 }, MYTH),
  get(c('legend', 'special', '마샤도', '환대시티 파도소리호텔', '4번도로', '원작은 배포 이벤트 전용'), 'marshadow', 'gift', { marshadow: 50 }, MYTH),
  get(c('legend', 'special', '제라오라', '이벤트', '라나키라마운틴', '원작은 배포 이벤트 전용'), 'zeraora', 'gift', { zeraora: 50 }, MYTH),

  tower(c('facility', 'special', '배틀트리', '포니험로', '포니험로', '엔딩 후 연승')),
  c('facility', 'special', '배틀로열', '로열 애버뉴 로열돔', '6번도로', '네 사람이 한꺼번에 싸우는 승부'),
  c('facility', 'special', '배틀에이전트', '페스서클', '1번도로', '빌린 포켓몬 한 마리와 다른 트레이너의 도움으로 싸우는 승부'),
  c('minigame', 'special', '만타인서핑', '빅웨이브비치 · 환대비치 · 울라울라비치 · 포니비치', '2번도로', '파도를 타며 기술을 펼치고 BP를 받음'),
  c('minigame', 'special', '알로라포토클럽', '하우올리시티 외 네 곳', '하우올리시티', '포켓몬과 함께 사진 찍기'),
  c('minigame', 'special', '울트라워프라이드', '일륜의 제단 / 월륜의 제단', '포니대협곡', '솔가레오·루나아라를 타고 울트라홀을 찾아 멀리 날수록 드문 포켓몬이 나옴'),
  c('minigame', 'special', '포켓리조트', '알로라 앞바다', '1번도로', '박스의 포켓몬이 노는 섬 · 나무열매와 콩'),
  c('minigame', 'special', '페스서클', '알로라 각지', '1번도로', '다른 트레이너와 교류하는 성'),
  c('minigame', 'special', '포켓파인더', '알로라 각지', '2번도로', '포켓몬 사진 찍기'),
  c('minigame', 'special', '대단한 특훈', '하우올리시티', '하우올리시티', '레벨 100 포켓몬의 개체값 단련 · 은색병뚜껑·금색병뚜껑'),
]

// ======================= 관동 (레츠고! 피카츄·레츠고! 이브이) =======================
// 출처: serebii.net 의 레츠고 페이지 (Pokéarth Kanto, Rival, Team Rocket, Blue·Green·Red, Coach·Master Trainers, Gift·Trade·Legendary Pokémon, Wild Battles, Secret Techniques, Mega Evolution)
// 한국어 이름은 포켓몬 위키(ko.fandom.com). 게임코너는 문을 닫았고, 사파리존 자리에는 GO파크가 있음
const LGPE_FOSSILS = { omanyte: 'helix-fossil', kabuto: 'dome-fossil', aerodactyl: 'old-amber' }
/** 석영고원의 스톤 장수가 파는 메가스톤 */
const LGPE_STONES = ['beedrillite', 'pidgeotite', 'alakazite', 'slowbronite', 'gengarite', 'kangaskhanite', 'pinsirite', 'gyaradosite', 'aerodactylite']
/** 전설의 포켓몬은 모든 능력이 한 단계 올라 있음 */
const LGPE_AURA: ContentMon['boost'] = { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 }
/** 포켓몬센터에서 관동의 모습을 알로라의 모습과 바꿔 줌 (원작에서도 몇 번이든). ids = 바꾸는 포켓몬 */
const alolaTrade = (town: string, gate: string, id: string, ids: string[], desc = ''): Content =>
  get(
    c('gift', 'gimmick', `알로라의 모습 교환 (${town})`, `${town} 포켓몬센터`, gate, ['파티의 포켓몬을 건네주고 교환 · 몇 번이든', desc].filter(Boolean).join(' · ')),
    id,
    'trade',
    trades(Object.fromEntries(ids.map((p) => [`${p}-alola`, p]))),
    { repeat: true },
  )
/** 코치 트레이너: 이기면 기술머신이나 도구를 줌 */
const coach = (place: string, gate: string, id: string, reward?: [string, number][], desc = '', cond?: ContentCond): Content =>
  duel(c('event', 'visit', `코치 트레이너 (${place})`, place, gate, desc), id, '코치 트레이너를 이겼다! 좋은 승부였다며 앞으로도 힘내라고 격려해 주었다.', {
    ...(reward && { reward }),
    ...(cond && { cond }),
  })
/** 마스터 트레이너가 있는 곳 [story.json 의 id (master-*), 장소, 도착 조건, 상대 수] */
const LGPE_MASTERS: [string, string, string, number][] = [
  ['route-2', '2번도로', '2번도로', 3],
  ['viridian-forest', '상록숲', '상록숲', 2],
  ['viridian', '상록시티', '1번도로', 5],
  ['pewter', '회색시티', '상록숲', 6],
  ['route-3', '3번도로', '3번도로', 1],
  ['mt-moon', '달맞이산', '달맞이산', 4],
  ['route-4', '4번도로', '4번도로', 5],
  ['cerulean', '블루시티', '4번도로', 6],
  ['route-24', '24번도로', '24번도로', 2],
  ['route-25', '25번도로', '25번도로', 1],
  ['route-5', '5번도로 · 지하통로', '5번도로', 3],
  ['route-6', '6번도로', '6번도로', 1],
  ['vermilion', '갈색시티', '6번도로', 3],
  ['route-11', '11번도로', '11번도로', 3],
  ['digletts-cave', '디그다의 굴', '디그다의 굴', 2],
  ['route-9', '9번도로', '9번도로', 1],
  ['route-10', '10번도로', '10번도로', 4],
  ['rock-tunnel', '돌산터널', '돌산터널', 2],
  ['lavender', '보라타운', '돌산터널', 4],
  ['pokemon-tower', '포켓몬타워', '포켓몬타워', 4],
  ['route-8', '8번도로', '8번도로', 2],
  ['route-7', '7번도로 · 지하통로', '7번도로', 5],
  ['celadon', '무지개시티', '7번도로', 11],
  ['rocket-hideout', '무지개시티 로켓단 아지트', '7번도로', 4],
  ['saffron', '노랑시티', '8번도로', 6],
  ['silph-co', '노랑시티 실프주식회사', '8번도로', 3],
  ['route-12', '12번도로', '12번도로', 5],
  ['route-13', '13번도로', '13번도로', 2],
  ['route-14', '14번도로', '14번도로', 2],
  ['route-15', '15번도로', '15번도로', 4],
  ['route-16', '16번도로', '16번도로', 2],
  ['route-17', '17번도로', '17번도로', 4],
  ['route-18', '18번도로', '18번도로', 3],
  ['fuchsia', '연분홍시티', '15번도로', 4],
  ['route-19', '19번도로', '19번도로', 3],
  ['route-20', '20번도로', '20번도로', 5],
  ['seafoam-islands', '쌍둥이섬', '쌍둥이섬', 3],
  ['cinnabar', '홍련마을', '포켓몬저택', 2],
  ['pokemon-mansion', '포켓몬저택', '포켓몬저택', 2],
  ['route-21', '21번도로', '21번도로', 3],
  ['power-plant', '무인발전소', '무인발전소', 1],
  ['route-23', '23번도로', '23번도로', 5],
  ['victory-road', '챔피언로드', '챔피언로드', 2],
]
const gymRematch = (name: string, place: string, gate: string, id: string, text: string): Content =>
  duel(c('event', 'special', `${name} (재대결)`, place, gate, '엔딩 후 · 원작: 하루에 한 번'), id, text, { cond: { league: true } })

const KANTO_LGPE: Content[] = [
  c('gym', 'special', '회색 체육관 (웅)', '회색시티', '상록숲', '바위 타입 · 원작: 풀이나 물 타입 포켓몬을 데리고 있어야 들어감'),
  c('gym', 'special', '블루 체육관 (이슬)', '블루시티', '4번도로', '물 타입 · 원작: Lv15 이상의 포켓몬을 보여 줘야 들어감'),
  c('gym', 'special', '갈색 체육관 (마티스)', '갈색시티', '6번도로', '전기 타입 · 쓰레기통 스위치 퍼즐 · 원작: 비술 사선베기로 앞의 나무를 벰'),
  c('gym', 'special', '무지개 체육관 (민화)', '무지개시티', '7번도로', '풀 타입 · 꽃 아치 미로 · 원작: 귀여운 포켓몬을 보여 줘야 들어감'),
  c('gym', 'special', '연분홍 체육관 (독수)', '연분홍시티', '15번도로', '독 타입 · 보이지 않는 벽 · 원작: 포켓몬 50종을 잡아야 들어감'),
  c('gym', 'special', '노랑 체육관 (초련)', '노랑시티', '8번도로', '에스퍼 타입 · 워프 패널 · 원작: 실프주식회사를 해방한 뒤 Lv45 이상의 포켓몬을 보여 줘야 들어감'),
  c('gym', 'special', '홍련 체육관 (강연)', '홍련마을', '포켓몬저택', '불꽃 타입 · 퀴즈쇼 · 원작: 포켓몬저택의 비밀의열쇠 필요'),
  c('gym', 'special', '상록 체육관 (비주기)', '상록시티', '1번도로', '땅 타입 · 움직이는 바닥 · 배지 7개 필요'),

  quest(c('event', 'visit', '오박사의 소포 배달', '상록시티 프렌들리숍', '1번도로', '소포를 전하면 도감과 몬스터볼을 받음'), 'parcel', '소포를 받은 오박사가 포켓몬도감과 몬스터볼을 건네주었다.', { reward: [['poke-ball', 5]] }),
  rival('진우', '태초마을', '1번도로', 'rival-1', '첫 승부에서 이겼다! 진우는 누가 먼저 도감을 채우는지 겨루자며 달려 나갔다.', { quest: ['parcel'] }),
  rival('진우', '22번도로', '22번도로', 'rival-2', '진우는 배지가 없으면 포켓몬리그에 갈 수 없다고 알려 주고 회색시티로 떠났다.', { quest: ['rival-1'] }),
  duel(c('event', 'visit', '로켓단 (달맞이산)', '달맞이산', '달맞이산', '화석을 노리는 로켓단 · 로사와 로이'), 'mt-moon', '로사와 로이는 두고 보자며 화석을 남겨 두고 달아났다.'),
  rival('진우', '블루시티', '4번도로', 'rival-3', '진우는 바닷가의 집에서 말하는 포켓몬을 보았다며 깜짝 놀란 얼굴로 달아났다.'),
  duel(c('event', 'visit', '금구슬다리', '24번도로', '24번도로', '다섯 명을 이기면 상품'), 'nugget-bridge', '다섯 명을 모두 이기고 금구슬을 받았다. 상품을 건넨 남자는 로켓단이었다!', { reward: [['nugget', 1]] }),
  quest(c('event', 'visit', '이수재 돕기', '25번도로 바닷가의 집', '25번도로', '포켓몬과 합체한 이수재를 도와주면 승선티켓'), 'bill', '전송 장치를 움직여 이수재를 원래 모습으로 되돌렸다. 답례로 S.S.안느호의 승선티켓 두 장을 받아 한 장을 진우에게 주었다.'),
  duel(c('event', 'visit', '블루시티 도둑맞은 집', '블루시티', '4번도로', '로켓단이 훔친 기술머신'), 'cerulean-thief', '집을 턴 로켓단에게서 훔친 기술머신을 되찾았다.', { reward: [['move:dig', 1]], cond: { badges: 2, quest: ['bill'] } }),
  duel(c('event', 'visit', '알로라의 캡틴 말리화', '갈색시티 항구', '6번도로', '그림을 그리러 여행하는 페어리 타입 캡틴'), 'mina-1', '말리화는 좋은 그림이 떠올랐다며 만족한 얼굴로 바다를 바라보았다.'),
  duel(c('event', 'gimmick', 'S.S.안느호 (라이벌 진우)', '갈색시티 항구', '6번도로', '승선티켓 필요 · 선장실 앞에서 진우와 승부'), 'ss-anne', '진우를 이기고 뱃멀미를 하던 선장의 등을 문질러 주었다. 선장은 파트너에게 비술을 가르쳐 주겠다고 했다.', { cond: { quest: ['bill'] } }),
  quest(c('item', 'visit', '비술 반짝이기', '2번도로', '2번도로', '마티스를 이긴 뒤 디그다의 굴을 지나서 · 어두운 돌산터널을 밝힘'), 'light-up', '파트너가 비술 반짝이기를 배웠다! 진우가 나타나 돌산터널로 가는 길을 안내해 주었다.', { cond: { badges: 3 } }),
  duel(c('event', 'visit', '로켓단과 사천왕 칸나 (10번도로)', '10번도로', '10번도로', '달맞이산에서 진 것을 앙갚음하러 온 로켓단'), 'route-10', '로켓단에게 둘러싸였을 때 사천왕 칸나가 나타나 세 명을 맡아 주었다. 남은 한 명을 쫓아냈다.', { cond: { quest: ['mt-moon'] } }),
  rival('진우', '포켓몬타워', '포켓몬타워', 'rival-5', '승부 소리에 놀란 탕구리가 달아났다. 진우는 어미를 찾는 탕구리가 걱정된다고 했다.'),
  duel(c('event', 'gimmick', '로켓단 아지트', '무지개시티 게임코너 지하', '7번도로', '포스터 뒤 스위치 · 엘리베이터열쇠 · 로사와 로이, 간부 아폴로'), 'rocket-hideout', '비주기는 다음을 기약하며 사라졌다. 남겨진 실프스코프를 손에 넣었다.'),
  duel(c('event', 'gimmick', '포켓몬타워의 로켓단', '보라타운 포켓몬타워', '포켓몬타워', '텅구리 어미의 유령을 달랜 뒤 · 후지노인 구출'), 'pokemon-tower', '로사와 로이를 쫓아내고 후지노인을 구했다. 답례로 포켓몬피리를 받았다.', { cond: { quest: ['marowak-ghost'] } }),
  quest(c('item', 'visit', '차', '무지개시티 (웅)', '7번도로', '회색시티 관장 웅이 줌'), 'tea', '여행 중이던 웅이 직접 끓인 차를 나누어 주었다.'),
  quest(c('event', 'gimmick', '노랑시티 경비원', '노랑시티 관문', '7번도로', '웅이 준 차 필요'), 'saffron-guard', '목이 마른 경비원에게 차를 건네자 노랑시티로 가는 길을 열어 주었다.', { cond: { quest: ['tea'] } }),
  duel(c('event', 'special', '그린 (실프주식회사 앞)', '노랑시티 실프주식회사', '8번도로', '실력을 확인하려는 그린과 승부'), 'blue-1', '그린은 이 정도면 맡길 수 있겠다며 관동 곳곳의 로켓단을 쫓으러 떠났다. 진우와 함께 실프주식회사로 들어갔다.', { cond: { quest: ['pokemon-tower', 'saffron-guard'] } }),
  duel(c('event', 'gimmick', '실프주식회사 해방', '노랑시티 실프주식회사', '8번도로', '카드키 필요 · 워프 패널 · 아폴로, 로사와 로이, 비주기'), 'silph', '비주기가 물러가고 실프주식회사가 자유를 되찾았다. 사장이 마스터볼을 건네주었다.', { reward: [['master-ball', 1]], cond: { quest: ['blue-1'] } }),
  duel(c('event', 'gimmick', '노랑시티 격투도장', '노랑시티', '8번도로', '사범과 제자들과 연달아 승부'), 'fighting-dojo', '격투도장의 사범을 이겼다. 도장의 포켓몬 중 하나를 골라 받을 수 있다.', { cond: { quest: ['saffron-guard'] } }),
  quest(c('event', 'visit', '모래사장의 로사와 로이', '19번도로', '19번도로', 'GO파크 원장의 금틀니'), 'gold-teeth', '로사와 로이는 모래에서 파낸 금틀니를 돈이 안 된다며 떠넘기고 달아났다. GO파크 원장이 찾던 물건이다.'),
  quest(c('event', 'gimmick', '포켓몬저택 비밀의열쇠', '홍련마을 포켓몬저택', '포켓몬저택', '석상 스위치로 문을 여닫음'), 'mansion-key', '석상의 스위치로 문을 여닫으며 지하로 내려가 비밀의열쇠를 찾았다.'),
  quest(c('event', 'visit', '키스톤과 메가스톤', '태초마을 오박사연구소', '1번도로', '배지 7개를 모은 뒤 · 상록 체육관이 잠겨 있어 오박사를 찾아감'), 'mega-stones', '그린이 진우와 함께 로켓단을 물리친 것을 칭찬하며 키스톤과 메가스톤을 건네주었다. 이제 메가진화를 할 수 있다!', {
    reward: [['venusaurite', 1], ['charizardite-x', 1], ['charizardite-y', 1], ['blastoisinite', 1]],
    cond: { badges: 7, quest: ['silph'] },
  }),
  rival('진우', '포켓몬리그 앞', '22번도로', 'rival-7', '진우는 이제 지켜 주지 않아도 되겠다며, 먼저 포켓몬리그에서 기다리겠다고 했다.', { badges: 8 }),
  quest(c('event', 'gimmick', '챔피언로드 바위 퍼즐', '챔피언로드', '챔피언로드', '비술 밀어내기로 바위를 스위치 위로'), 'victory-road', '바위를 밀어 스위치를 모두 누르자 막힌 길이 열렸다.', { cond: { move: 'strength' } }),

  coach('3번도로', '3번도로', 'coach-3'),
  coach('4번도로', '4번도로', 'coach-4', [['move:pay-day', 1]]),
  coach('25번도로', '25번도로', 'coach-25', [['move:seismic-toss', 1]]),
  coach('11번도로', '11번도로', 'coach-11'),
  coach('10번도로', '10번도로', 'coach-10', [['move:brick-break', 1]]),
  coach('7번도로', '7번도로', 'coach-7', [['move:facade', 1]]),
  coach('포켓몬타워', '포켓몬타워', 'coach-tower'),
  coach('노랑시티', '8번도로', 'coach-saffron', [['move:thunder-punch', 1]], '격투도장', { quest: ['fighting-dojo'] }),
  coach('12번도로', '12번도로', 'coach-12', [['move:dream-eater', 1]]),
  coach('15번도로', '15번도로', 'coach-15', [['move:fire-punch', 1]]),
  coach('17번도로', '17번도로', 'coach-17', [['move:drill-run', 1]]),
  coach('쌍둥이섬', '쌍둥이섬', 'coach-seafoam', [['rare-candy', 5]]),
  coach('21번도로', '21번도로', 'coach-21', [['move:ice-punch', 1]]),
  coach('무인발전소', '무인발전소', 'coach-power-plant', [['rare-candy', 5]]),
  coach('포켓몬저택', '포켓몬저택', 'coach-mansion', [['move:rock-slide', 1]]),
  coach('챔피언로드', '챔피언로드', 'coach-victory-road', [['move:outrage', 1]], '코치 트레이너 두 명'),

  coach('블루시티', '4번도로', 'coach-cerulean', [['move:megahorn', 1]], '엔딩 후', { league: true }),
  duel(c('event', 'special', 'GAME FREAK 모리모토', '무지개시티 GAME FREAK', '7번도로', '엔딩 후 · 게임을 만든 사람들의 사무실'), 'morimoto', '모리모토는 분하지만 즐거운 승부였다며 포인트맥스를 한 아름 안겨 주었다.', { reward: [['pp-max', 10]], cond: { league: true } }),
  duel(c('event', 'special', '말리화 (재대결)', '갈색시티 항구', '6번도로', '엔딩 후'), 'mina-2', '말리화는 알로라에도 놀러 오라며 은색병뚜껑을 건네주었다.', { reward: [['bottle-cap', 1]], cond: { league: true, quest: ['mina-1'] } }),
  duel(c('event', 'special', '새로운 관장 그린', '상록시티', '1번도로', '엔딩 후 · 비주기가 떠난 상록 체육관'), 'blue-2', '새 관장이 된 그린을 이겼다! 그린은 다음에는 지지 않겠다고 했다.', { cond: { league: true } }),
  duel(c('event', 'special', '블루 (블루시티동굴)', '블루시티동굴', '블루시티동굴', '엔딩 후 · 뮤츠를 잡은 뒤 · 어둠 속에서 포켓몬으로 잘못 보고 볼을 던짐'), 'green-1', '블루는 뮤츠를 놓친 것을 아쉬워하며, 뮤츠가 있던 자리에서 주운 이상한 돌 두 개를 건네주었다.', {
    reward: [['mewtwonite-x', 1], ['mewtwonite-y', 1]],
    cond: { league: true, caught: ['mewtwo'] },
  }),
  duel(c('event', 'special', '남겨진 아폴로', '무지개시티 로켓단 아지트', '7번도로', '엔딩 후 · 해산한 로켓단의 간부'), 'archer-2', '아폴로는 비주기가 돌아올 날을 기다리겠다며 텅 빈 아지트를 떠났다.', { cond: { league: true, quest: ['rocket-hideout'] } }),
  duel(c('event', 'special', '로사와 로이 (17번도로)', '17번도로', '17번도로', '엔딩 후 · 마지막 승부'), 'jessie-james', '로사와 로이는 기분 나쁜 느낌이라고 외치며 하늘 저편으로 날아갔다.', { cond: { league: true } }),
  gymRematch('웅', '회색시티', '상록숲', 'brock-2', '웅은 더 단단해져서 돌아오겠다고 했다.'),
  gymRematch('이슬', '블루시티', '4번도로', 'misty-2', '이슬은 다음에는 꼭 이기겠다며 분해했다.'),
  gymRematch('마티스', '갈색시티', '6번도로', 'surge-2', '마티스는 짜릿한 승부였다며 크게 웃었다.'),
  gymRematch('민화', '무지개시티', '7번도로', 'erika-2', '민화는 꽃처럼 아름다운 승부였다며 미소 지었다.'),
  gymRematch('독수', '연분홍시티', '15번도로', 'koga-2', '독수는 수련이 부족했다며 연기 속으로 사라졌다.'),
  gymRematch('초련', '노랑시티', '8번도로', 'sabrina-2', '초련은 이 결과도 이미 보았다고 말했다.'),
  gymRematch('강연', '홍련마을', '포켓몬저택', 'blaine-2', '강연은 하얗게 불태웠다며 모자를 벗어 인사했다.'),
  duel(c('event', 'special', '포켓몬리그 (재대결)', '석영고원 포켓몬리그', '챔피언로드', '엔딩 후 · 더 강해진 사천왕과, 챔피언 자리에 도전하는 진우'), 'league-2', '사천왕과 진우의 도전을 모두 물리치고 챔피언 자리를 지켰다!', { cond: { league: true } }),
  ...LGPE_MASTERS.map(([id, place, gate, n]) =>
    duel(c('event', 'special', `마스터 트레이너 (${place})`, place, gate, `엔딩 후 · ${n}명과 연달아 승부 · 원작: 저마다 같은 포켓몬 한 마리끼리 승부하고 이기면 그 포켓몬의 칭호를 받음`), `master-${id}`, `${place}의 마스터 트레이너를 모두 이겼다!`, { cond: { league: true } }),
  ),
  duel(c('event', 'special', '레드', '석영고원', '챔피언로드', '엔딩 후 · 무지개시티의 마스터 트레이너를 모두 이긴 뒤 · 원작: 마스터 트레이너 6명을 이기면 나타남'), 'red', '레드는 말없이 고개를 끄덕이고 조용히 떠났다.', { cond: { league: true, quest: ['master-celadon'] } }),

  from(c('item', 'visit', '승선티켓', '25번도로 이수재', '25번도로'), 'bill'),
  from(c('item', 'gimmick', '실프스코프', '무지개시티 로켓단 아지트', '7번도로'), 'rocket-hideout'),
  from(c('item', 'gimmick', '포켓몬피리', '포켓몬타워 후지노인', '포켓몬타워'), 'pokemon-tower'),
  from(c('item', 'gimmick', '카드키', '노랑시티 실프주식회사', '8번도로'), 'silph'),
  from(c('item', 'visit', '금틀니', '19번도로', '19번도로'), 'gold-teeth'),
  from(c('item', 'gimmick', '비밀의열쇠', '포켓몬저택', '포켓몬저택'), 'mansion-key'),
  from(c('item', 'visit', '키스톤', '태초마을 오박사연구소', '1번도로'), 'mega-stones'),
  quest(c('item', 'visit', '석영고원의 스톤 장수', '석영고원 포켓몬센터', '챔피언로드', '엔딩 후 · 메가스톤 9개 · 원작: 한 개에 30000원'), 'stone-salesman', '스톤 장수가 새 챔피언에게 주는 축하 선물이라며 메가스톤을 모두 건네주었다.', {
    reward: LGPE_STONES.map((id): [string, number] => [id, 1]),
    cond: { league: true },
  }),

  get(c('gift', 'visit', '파트너 피카츄 / 파트너 이브이', '태초마을 오박사연구소', '1번도로', '피카츄 버전은 피카츄, 이브이 버전은 이브이 · 개체값이 모두 최고이고 파트너만 배우는 기술이 있음 · 진화하지 않음'), 'starters', 'gift', [
    { p: 'pikachu-starter', lv: 5, iv: 31 },
    { p: 'eevee-starter', lv: 5, iv: 31 },
  ], { pick: true }),
  get(c('gift', 'visit', '잉어킹 판매', '4번도로 포켓몬센터', '3번도로', '500원에 잉어킹'), 'magikarp', 'gift', { magikarp: 5 }, { money: 500 }),
  get(c('gift', 'visit', '이상해씨', '블루시티', '4번도로', '다친 포켓몬을 돌보는 사람 · 원작: 포켓몬 30마리를 잡은 뒤'), 'bulbasaur', 'gift', { bulbasaur: 12 }),
  get(c('gift', 'visit', '파이리', '24번도로', '24번도로', '잘 키울 자신이 없는 트레이너 · 원작: 포켓몬 50마리를 잡은 뒤'), 'charmander', 'gift', { charmander: 14 }),
  get(c('gift', 'visit', '꼬부기', '갈색시티', '6번도로', '장난꾸러기를 붙잡은 경찰 · 원작: 포켓몬 60마리를 잡은 뒤'), 'squirtle', 'gift', { squirtle: 16 }),
  get(c('gift', 'gimmick', '페르시온', '갈색시티', '6번도로', '가디를 잡은 뒤 · 원작: 피카츄 버전에서 가디를 다섯 마리 잡으면 받음'), 'persian', 'gift', { persian: 16 }, { cond: { caught: ['growlithe'] } }),
  get(c('gift', 'gimmick', '윈디', '갈색시티', '6번도로', '나옹을 잡은 뒤 · 원작: 이브이 버전에서 나옹을 다섯 마리 잡으면 받음'), 'arcanine', 'gift', { arcanine: 16 }, { cond: { caught: ['meowth'] } }),
  get(c('gift', 'gimmick', '라프라스', '노랑시티 실프주식회사', '8번도로', '로켓단에게서 지켜 달라는 부탁'), 'lapras', 'gift', { lapras: 34 }, { cond: { quest: ['silph'] } }),
  get(c('gift', 'gimmick', '홍수몬 / 시라소몬', '노랑시티 격투도장', '8번도로', '도장 사범을 이기면 둘 중 하나'), 'dojo', 'gift', { hitmonchan: 30, hitmonlee: 30 }, { pick: true, cond: { quest: ['fighting-dojo'] } }),
  get(c('gift', 'gimmick', '폴리곤', '노랑시티', '8번도로', '실프주식회사를 해방한 뒤 · 포켓몬을 개발한 연구원'), 'porygon', 'gift', { porygon: 34 }, { cond: { quest: ['silph'] } }),
  alolaTrade('블루시티', '4번도로', 'trade-cerulean', ['rattata']),
  alolaTrade('갈색시티', '6번도로', 'trade-vermilion', ['geodude']),
  alolaTrade('보라타운', '돌산터널', 'trade-lavender', ['diglett']),
  alolaTrade('무지개시티', '7번도로', 'trade-celadon', ['sandshrew', 'vulpix'], '피카츄 버전은 모래두지, 이브이 버전은 식스테일'),
  alolaTrade('노랑시티', '8번도로', 'trade-saffron', ['raichu']),
  alolaTrade('연분홍시티', '15번도로', 'trade-fuchsia', ['marowak']),
  alolaTrade('홍련마을', '포켓몬저택', 'trade-cinnabar', ['grimer', 'meowth'], '피카츄 버전은 질퍽이, 이브이 버전은 나옹'),
  alolaTrade('석영고원', '챔피언로드', 'trade-indigo', ['exeggutor']),

  get(c('fossil', 'gimmick', '조개화석 / 껍질화석', '달맞이산 안쪽', '달맞이산', '둘 중 하나 선택'), 'moon-fossil', 'fossil', fossils(44, { omanyte: 'helix-fossil', kabuto: 'dome-fossil' }), { pick: true }),
  get(c('fossil', 'gimmick', '비밀의호박', '회색시티 박물관 뒤편', '상록숲', '비술 사선베기 필요'), 'old-amber', 'fossil', fossils(44, { aerodactyl: 'old-amber' }), { cond: { move: 'cut' } }),
  get(c('fossil', 'gimmick', '블루시티동굴의 화석', '블루시티동굴', '블루시티동굴', '엔딩 후 · 원작: 날마다 바닥에서 다시 발견됨'), 'cave-fossil', 'fossil', fossils(44, LGPE_FOSSILS), { cond: { league: true } }),
  get(c('fossil', 'visit', '화석 복원', '홍련마을 포켓몬연구소', '포켓몬저택'), 'restore', 'restore', fossils(44, LGPE_FOSSILS)),

  duel(c('special', 'gimmick', '포켓몬타워 유령 (텅구리 어미)', '포켓몬타워', '포켓몬타워', '실프스코프로 정체를 밝힘 · 잡을 수 없음'), 'marowak-ghost', '유령의 정체는 새끼를 걱정하던 텅구리 어미였다. 진우가 탕구리를 안아 주자 어미의 영혼은 편안히 잠들었다.', { cond: { quest: ['rocket-hideout'] } }),
  get(c('special', 'gimmick', '잠만보 (12번도로)', '12번도로', '12번도로', '포켓몬피리로 깨움 · 공격이 올라 있음'), 'snorlax-12', 'battle', [{ p: 'snorlax', lv: 34, boost: { atk: 1 } }], { cond: { quest: ['pokemon-tower'] } }),
  get(c('special', 'gimmick', '잠만보 (16번도로)', '16번도로', '16번도로', '포켓몬피리로 깨움 · 방어가 올라 있음'), 'snorlax-16', 'battle', [{ p: 'snorlax', lv: 34, boost: { def: 1 } }], { cond: { quest: ['pokemon-tower'] } }),
  get(c('special', 'visit', '붐볼 함정', '무인발전소', '무인발전소', '아이템인 척하는 포켓몬 · 원작: 네 마리'), 'electrode-trap', 'battle', [{ p: 'electrode', lv: 42, lvMax: 43 }]),
  wild(c('special', 'visit', '드문 포켓몬', '관동 각지', '3번도로', '원작: 연속으로 잡을수록 도감에 나오지 않는 포켓몬(이상해씨·파이리·라프라스 등)이 잘 나타남 · 여기서는 야생에서 1% 확률로 나타남')),
  wild(c('special', 'gimmick', '관동의 하늘', '관동의 하늘', '관동의 하늘', '엔딩 후 · 원작: 리자몽·망나뇽·프테라를 타고 날아다니며 만남')),

  get(c('legend', 'gimmick', '프리져', '쌍둥이섬 깊은 곳', '쌍둥이섬', '바위를 떨어뜨려 물살을 막음 · 모든 능력이 올라 있음'), 'articuno', 'battle', [{ p: 'articuno', lv: 50, boost: LGPE_AURA }]),
  get(c('legend', 'visit', '썬더', '무인발전소 안쪽', '무인발전소', '모든 능력이 올라 있음'), 'zapdos', 'battle', [{ p: 'zapdos', lv: 50, boost: LGPE_AURA }]),
  get(c('legend', 'visit', '파이어', '챔피언로드', '챔피언로드', '모든 능력이 올라 있음'), 'moltres', 'battle', [{ p: 'moltres', lv: 50, boost: LGPE_AURA }]),
  get(c('legend', 'special', '뮤츠', '블루시티동굴 가장 깊은 곳', '블루시티동굴', '엔딩 후 · 모든 능력이 올라 있음'), 'mewtwo', 'battle', [{ p: 'mewtwo', lv: 70, boost: LGPE_AURA }], { cond: { league: true } }),
  get(c('legend', 'special', '하늘을 나는 전설의 새', '관동의 하늘', '관동의 하늘', '엔딩 후 · 세 마리를 잡은 뒤 · 원작: 하늘에서 아주 드물게 다시 나타남'), 'sky-birds', 'battle', ['articuno', 'zapdos', 'moltres'].map((p) => ({ p, lv: 3, lvMax: 56 })), {
    repeat: true,
    cond: { league: true, caught: ['articuno', 'zapdos', 'moltres'] },
  }),
  get(c('legend', 'special', '뮤', '이벤트', '챔피언로드', '원작은 몬스터볼 Plus에 들어 있음'), 'mew', 'gift', { mew: 1 }, MYTH),
  get(c('legend', 'special', '멜탄', '연분홍시티 GO파크', '15번도로', '원작은 Pokémon GO의 이상한상자에서 나온 멜탄을 데려옴 · 멜탄의사탕으로 멜메탈로 진화'), 'meltan', 'gift', { meltan: 30 }, MYTH), // 확인필요 (원작의 레벨은 GO의 CP에 따라 다름)

  c('minigame', 'special', 'GO파크', '연분홍시티', '15번도로', 'Pokémon GO에서 데려온 포켓몬이 노니는 공원'),
  c('minigame', 'special', '파트너와 놀기', '관동 각지', '1번도로', '파트너를 쓰다듬고 나무열매를 주고 옷을 갈아입힘'),
]

// ======================= 가라르 (소드·실드) =======================
// 원작은 갑옷섬·왕관설원에 이야기 도중에도 갈 수 있지만, 이 게임에서는 엔딩 후 스테이지 (레벨 60 이상)
/** 가라르지방의 화석: 두 개를 합쳐 복원함 */
const GALAR_FOSSILS: ContentMon[] = [
  { p: 'dracozolt', lv: 10, item: 'fossilized-bird', item2: 'fossilized-drake' },
  { p: 'arctozolt', lv: 10, item: 'fossilized-bird', item2: 'fossilized-dino' },
  { p: 'dracovish', lv: 10, item: 'fossilized-fish', item2: 'fossilized-drake' },
  { p: 'arctovish', lv: 10, item: 'fossilized-fish', item2: 'fossilized-dino' },
]
/** 와일드에리어의 포켓몬굴에 거다이맥스한 모습으로 나타나는 포켓몬 */
const GALAR_RAIDS = [
  'butterfree', 'machamp', 'gengar', 'kingler', 'lapras', 'snorlax', 'garbodor', 'corviknight', 'orbeetle', 'drednaw', 'coalossal', 'flapple', 'appletun', 'sandaconda',
  'toxtricity-amped', 'toxtricity-low-key', 'centiskorch', 'hatterene', 'grimmsnarl', 'alcremie', 'copperajah', 'duraludon',
]
const galarRival = (name: string, at: string, gate: string, id: string, text: string, cond?: ContentCond, desc = ''): Content =>
  duel(c('event', 'special', `라이벌 ${name} (${at})`, at, gate, desc), id, text, cond ? { cond } : {})
/** 다이맥스 어드벤처: 굴의 가장 깊은 곳에서 기다리는 전설의 포켓몬 (Lv.70) */
const adventure = (name: string, id: string, mons: string[], cond: ContentCond = { quest: ['max-lair'] }, desc = ''): Content =>
  get(c('legend', 'gimmick', `다이맥스 어드벤처 (${name})`, '맥스다이맥스굴', '출발의 설원', `엔딩 후${desc} · 원작: 빌린 포켓몬 네 마리로 굴을 나아가 가장 깊은 곳에서 만남`), id, 'battle', Object.fromEntries(mons.map((p) => [p, 70])), { cond })

const GALAR_SWSH: Content[] = [
  c('gym', 'special', '터프 체육관 (아킬)', '터프마을', '4번도로', '풀 타입 · 우르 떼를 몰아 문을 여는 미션'),
  c('gym', 'special', '바우 체육관 (야청)', '바우마을', '5번도로', '물 타입 · 물줄기를 멈추며 길을 찾는 미션 · 원작: 등대에서 야청을 만난 뒤'),
  c('gym', 'special', '엔진 체육관 (순무)', '엔진시티', '엔진시티 변두리', '불꽃 타입 · 야생 포켓몬을 잡거나 쓰러뜨려 점수를 모으는 미션'),
  c('gym', 'special', '래터럴 체육관 (채두 / 어니언)', '래터럴마을', '6번도로', '소드는 격투 타입 채두, 실드는 고스트 타입 어니언 · 놀이기구를 타고 구멍을 피해 내려가는 미션'),
  c('gym', 'special', '아라베스크 체육관 (포플러)', '아라베스크마을', '루미너스메이즈숲', '페어리 타입 · 승부 도중에 문제를 내는 연극 미션'),
  c('gym', 'special', '키르쿠스 체육관 (마쿠와 / 멜론)', '키르쿠스마을', '8번도로', '소드는 바위 타입 마쿠와, 실드는 얼음 타입 멜론 · 모래바람 속에서 구멍을 찾아 피하는 미션'),
  c('gym', 'special', '스파이크 체육관 (두송)', '스파이크마을', '9번도로 (스파이크마을 앞)', '악 타입 · 마을 전체가 체육관이고 다이맥스를 쓰지 않음'),
  c('gym', 'special', '너클 체육관 (금랑)', '너클시티', '7번도로', '드래곤 타입 · 날씨를 다루는 마지막 관장 · 배지 7개 필요'),

  galarRival('호브', '펄롱마을', '꾸벅졸음숲', 'hop-1', '첫 승부에서 이겼다! 호브는 형 단델 같은 챔피언이 되겠다며 함께 체육관 챌린지에 도전하자고 했다.'),
  quest(c('event', 'gimmick', '안개 속의 포켓몬', '꾸벅졸음숲', '꾸벅졸음숲', '숲으로 들어간 우르를 찾으러 감 · 기술이 전혀 통하지 않음'), 'fog-1', '짙은 안개 속에서 신비한 포켓몬과 마주쳤다. 기술은 모두 몸을 그대로 통과했고, 정신을 차려 보니 두 사람을 찾으러 온 단델이 서 있었다.', { cond: { quest: ['hop-1'] } }),
  quest(c('event', 'visit', '소니아와 포켓몬도감', '브래시마을 연구소', '1번도로', '매그놀리아박사의 손녀 소니아'), 'dex', '소니아가 스마트폰에 포켓몬도감을 넣어 주고 매그놀리아박사를 찾아가 보라고 했다. 몬스터볼도 받았다.', { reward: [['poke-ball', 5]] }),
  galarRival('호브', '매그놀리아박사의 집', '2번도로', 'hop-2', '승부를 지켜본 단델이 추천장을 써 주었다! 하늘에서 떨어진 소원의별로 박사가 다이맥스 밴드를 만들어 주었다.', { quest: ['hop-1', 'dex'] }, '단델에게 실력을 보여 주는 승부'),
  quest(c('event', 'visit', '와일드에리어의 소니아', '와일드에리어 역 앞', '화창한 초원', '꾸벅졸음숲의 비밀을 조사하러 나선 소니아'), 'wild-area', '소니아는 꾸벅졸음숲에서 본 포켓몬을 조사하러 여행을 떠난다며 포켓몬 박스와 볼을 건네주었다.', { reward: [['great-ball', 5]], cond: { quest: ['hop-2'] } }),
  duel(c('event', 'special', '호텔의 옐단', '엔진시티 호텔', '엔진시티', '마리를 응원하는 사람들'), 'yell-1', '프런트를 막고 있던 옐단을 호브와 함께 이겼다. 마리가 나타나 응원이 지나쳤다며 사과하고 옐단을 돌려보냈다.', { cond: { quest: ['hop-2'] } }),
  quest(c('event', 'visit', '체육관 챌린지 개회식', '엔진시티 엔진스타디움', '엔진시티', '추천장을 내고 등번호를 정함'), 'opening', '로즈 위원장의 인사와 함께 관장들이 경기장에 들어섰다. 많은 사람들의 환호 속에서 체육관 챌린지가 시작되었다!', { cond: { quest: ['yell-1'] } }),
  galarRival('호브', '엔진시티', '엔진시티', 'hop-3', '호브는 첫 번째 관장이 기다리는 터프마을까지 누가 먼저 가는지 겨루자고 했다.', { quest: ['opening'] }),
  galarRival('비트', '가라르광산', '가라르광산', 'bede-1', '로즈 위원장에게 추천받았다는 비트는 소원의별을 모으고 있었다. 진심이 아니었다며 차갑게 돌아섰다.'),
  quest(c('event', 'visit', '터프마을의 지상화', '터프마을', '4번도로', '언덕에 그려진 거대한 그림'), 'geoglyph', '소니아와 함께 언덕의 지상화를 살펴보았다. 하늘의 검은 소용돌이 「블랙나이트」와 거대해져 날뛰는 포켓몬을 그린 것 같다.'),
  duel(c('event', 'special', '옐단 (5번도로)', '5번도로', '5번도로', '다리 앞에서 자전거를 빼앗으려는 옐단'), 'yell-2', '옐단을 쫓아내고 곤란해하던 사람을 구했다. 답례로 로토무자전거를 주겠다고 한다.'),
  galarRival('호브', '5번도로', '5번도로', 'hop-4', '다리 위의 승부에서 이겼다! 호브는 바우마을의 야청도 꼭 이기겠다며 뛰어갔다.'),
  quest(c('event', 'visit', '로즈 위원장의 초대', '바우마을 레스토랑', '5번도로', '배지 2개를 모은 뒤'), 'rose-dinner', '로즈 위원장이 승리를 축하하며 식사에 초대했다. 가라르의 역사가 궁금하다면 너클시티의 보물고에 가 보라고 했다.', { cond: { badges: 2 } }),
  galarRival('비트', '제2광산', '제2광산', 'bede-2', '비트는 소원의별을 더 많이 모아 위원장에게 인정받겠다며 떠났다.', { quest: ['bede-1'] }),
  duel(c('event', 'special', '옐단 (제2광산)', '제2광산', '제2광산', '호브와 함께 상대함'), 'yell-3', '굴에서 소란을 피우던 옐단을 쫓아냈다. 마침 수행하고 있던 관장 순무가 엔진시티에서 기다리겠다고 했다.', { cond: { quest: ['bede-2'] } }),
  galarRival('마리', '엔진시티 호텔', '엔진시티 변두리', 'marnie-1', '마리는 챔피언이 되고 싶은 이유가 있다며, 순무와의 승부를 응원해 주었다.'),
  quest(c('event', 'visit', '너클시티의 보물고', '너클시티 보물고', '스톤즈들판', '순무를 이긴 뒤 · 관장 금랑이 지키는 곳'), 'tapestry', '금랑이 보물고의 태피스트리를 보여 주었다. 소원의별과 재앙, 그리고 왕이 된 두 젊은이가 그려져 있었다. 가라르를 구한 영웅은 한 명이 아니었던 걸까?', { cond: { badges: 3 } }),
  duel(c('event', 'special', '옐단 (6번도로)', '6번도로', '6번도로', '길을 막은 옐단'), 'yell-4', '길을 막고 있던 옐단을 쫓아냈다. 래터럴마을로 가는 길이 열렸다.'),
  galarRival('호브', '래터럴마을', '6번도로', 'hop-5', '비트에게 진 뒤 형의 이름에 먹칠을 했다는 말을 들은 호브는, 우르를 빼고 새로운 팀을 시험하며 고민하고 있었다.'),
  galarRival('비트', '래터럴마을 유적', '6번도로', 'bede-3', '소원의별을 얻으려고 벽화를 부수던 비트를 막았다. 로즈 위원장은 비트의 도전 자격을 거두었다. 무너진 벽화 뒤에서 두 영웅과 두 포켓몬의 석상이 나타났다!', { badges: 4, quest: ['bede-2'] }, '래터럴 체육관을 이긴 뒤'),
  quest(c('event', 'visit', '포플러의 후계자', '아라베스크마을', '루미너스메이즈숲', '배지 5개를 모은 뒤'), 'opal-heir', '포플러는 갈 곳을 잃은 비트에게서 핑크를 보았다며, 후계자로 삼겠다고 그대로 끌고 갔다.', { cond: { badges: 5, quest: ['bede-3'] } }),
  galarRival('호브', '7번도로', '7번도로', 'hop-6', '몇 번이고 팀을 바꿔 본 호브는 아직 답을 찾지 못했지만, 조금은 알 것 같다고 했다.', { quest: ['hop-5'] }),
  quest(c('event', 'visit', '키르쿠스마을의 태피스트리', '키르쿠스마을 레스토랑', '8번도로', '배지 6개를 모은 뒤 · 소니아·호브와 함께'), 'circhester', '레스토랑에 걸린 태피스트리에는 검과 방패를 지닌 두 마리의 포켓몬이 그려져 있었다. 꾸벅졸음숲에서 만난 포켓몬과 꼭 닮았다.', { cond: { badges: 6, quest: ['tapestry'] } }),
  galarRival('호브', '키르쿠스마을', '8번도로', 'hop-7', '호브는 배우르와 함께 자기답게 싸우기로 마음먹었다. 다시 웃는 얼굴로 챔피언이 되겠다고 외쳤다!', { badges: 6, quest: ['hop-6'] }),
  duel(c('event', 'special', '옐단 (9번도로)', '9번도로', '9번도로', '곤란해하는 사람을 괴롭히는 옐단'), 'yell-5', '옐단을 쫓아냈다. 구해 준 사람이 로토무자전거를 물 위에서도 달릴 수 있게 손봐 주겠다고 했다.'),
  galarRival('마리', '스파이크마을 앞', '9번도로 (스파이크마을 앞)', 'marnie-2', '셔터가 내려져 마을에 들어갈 수 없었지만, 승부에서 진 마리가 뒷길로 들여보내 주었다.', { quest: ['marnie-1'] }),
  duel(c('event', 'special', '스파이크마을의 옐단', '스파이크마을', '9번도로 (스파이크마을 앞)', '다섯 명과 연달아 승부'), 'yell-6', '옐단의 정체는 마리를 챔피언으로 만들고 싶은 스파이크 체육관의 트레이너들이었다. 관장 두송은 마리의 오빠였다!', { cond: { quest: ['marnie-2'] } }),
  duel(c('event', 'special', '세미파이널 토너먼트 (마리)', '슛시티 슛스타디움', '10번도로', '배지 8개를 모은 뒤 · 챔피언컵에 나갈 도전자를 정하는 토너먼트'), 'semifinal-1', '마리는 관장 자리를 이으라는 오빠의 말을 떠올리며, 앞으로의 승부를 응원하겠다고 했다.', { cond: { badges: 8 } }),
  duel(c('event', 'special', '세미파이널 토너먼트 (호브)', '슛시티 슛스타디움', '10번도로', '세미파이널 토너먼트의 결승'), 'semifinal-2', '세미파이널 토너먼트에서 우승했다! 호브는 눈물을 닦고, 단델을 이기고 챔피언이 되어 달라고 했다.', { cond: { quest: ['semifinal-1'] } }),
  duel(c('event', 'special', '열쇠를 가진 직원', '슛시티', '10번도로', '로즈타워로 가는 모노레일의 열쇠 · 매크로코스모스'), 'macro-key', '올리브의 명령으로 열쇠를 들고 달아나던 직원을 옐단과 함께 붙잡았다. 이제 로즈타워에 갈 수 있다.', { cond: { quest: ['semifinal-2'] } }),
  duel(c('event', 'special', '로즈타워 (올리브)', '슛시티 로즈타워', '10번도로', '식사에 오지 않는 단델을 찾으러 · 매크로코스모스 직원들과 올리브'), 'rose-tower', '천 년 뒤의 에너지를 걱정하는 로즈 위원장은 내일의 시합을 미루자고 했지만, 단델은 챔피언으로서 거절했다. 모두 함께 호텔로 돌아왔다.', { cond: { quest: ['macro-key'] } }),
  quest(c('event', 'gimmick', '꾸벅졸음숲의 사당', '꾸벅졸음숲 (깊은 곳)', '꾸벅졸음숲 (깊은 곳)', '챔피언컵에서 로즈가 일으키는 블랙나이트에 맞설 힘을 찾음'), 'shrine', '안개가 걷힌 숲속의 사당에서 녹슨검과 녹슨방패를 찾았다. 호브와 하나씩 나누어 가졌다.', { cond: { quest: ['fog-1', 'rose-tower'] } }),

  galarRival('호브', '꾸벅졸음숲의 사당', '꾸벅졸음숲 (깊은 곳)', 'hop-8', '녹슨검과 녹슨방패를 돌려놓으러 온 사당에서 호브와 승부해 이겼다. 그때, 묘한 머리 모양의 두 사람이 나타났다.', { league: true, quest: ['shrine'] }, '엔딩 후'),
  duel(c('event', 'special', '소도와 실디', '꾸벅졸음숲의 사당', '꾸벅졸음숲 (깊은 곳)', '엔딩 후 · 자칭 왕족의 후예'), 'siblings-1', '소도와 실디는 소니아의 책이 거짓이라고 우기며 녹슨검과 녹슨방패 중 하나를 빼앗아 달아났다.', { cond: { quest: ['hop-8'] } }),
  duel(c('event', 'gimmick', '날뛰는 다이맥스 포켓몬 (1)', '터프·바우·엔진스타디움', '엔진시티 변두리', '엔딩 후 · 세 곳의 스타디움에 나타난 포켓몬 · 원작: 관장·호브와 함께 싸우는 맥스 레이드배틀'), 'rampage-1', '관장들과 함께 달코퀸·갸라도스·코터스를 진정시켰다. 누군가 소원의별로 포켓몬을 억지로 다이맥스시킨 것 같다.', { cond: { quest: ['siblings-1'] } }),
  duel(c('event', 'special', '습격당한 연구소', '브래시마을 연구소', '1번도로', '엔딩 후 · 호브와 함께 소도와 실디를 상대함'), 'siblings-2', '두 사람은 이겼지만, 그사이에 연구소에 맡겨 둔 나머지 하나마저 빼앗기고 말았다.', { cond: { quest: ['rampage-1'] } }),
  duel(c('event', 'gimmick', '날뛰는 다이맥스 포켓몬 (2)', '래터럴·아라베스크·키르쿠스·너클스타디움', '8번도로', '엔딩 후 · 새 관장이 된 비트의 시험도 있음'), 'rampage-2', '가라르 곳곳의 스타디움을 모두 진정시켰다. 두송이 소도와 실디의 냄새를 쫓아 너클스타디움으로 안내해 주었다.', { cond: { quest: ['siblings-2'] } }),
  duel(c('event', 'special', '소도와 실디 (너클스타디움)', '너클시티 너클스타디움 꼭대기', '7번도로', '엔딩 후 · 전설의 포켓몬에게 억지로 소원의별의 힘을 쏟아부음'), 'siblings-3', '소도와 실디를 이기고 녹슨검과 녹슨방패를 되찾았다. 폭주한 전설의 포켓몬이 하늘로 달아나자, 또 한 마리가 모습을 드러냈다!', {
    reward: [['rusted-sword', 1], ['rusted-shield', 1]],
    cond: { quest: ['rampage-2'] },
  }),
  galarRival('호브', '꾸벅졸음숲의 사당 (마지막)', '꾸벅졸음숲 (깊은 곳)', 'hop-9', '전설의 포켓몬에게 인정받은 호브는 포켓몬박사가 되겠다는 새 꿈을 찾았다. 이제 호브는 소니아의 조수다!', { quest: ['siblings-3'] }, '엔딩 후 · 소드는 자마젠타, 실드는 자시안을 데리고 있음'),
  duel(c('event', 'special', '새로운 관장 마리', '스파이크마을', '9번도로 (스파이크마을 앞)', '엔딩 후 · 두송의 뒤를 이은 관장'), 'marnie-3', '관장이 된 마리를 이겼다! 마리는 다음에는 챔피언컵에서 이기겠다고 했다.', { cond: { league: true } }),
  ...['1', '2', '3'].map((n) =>
    duel(c('event', 'special', `챔피언컵 예선 (${n}조)`, '슛시티 슛스타디움', '10번도로', '엔딩 후 · 여러 타입의 체육관 챌린저 다섯 명과 연달아 승부'), `challengers-${n}`, `예선 ${n}조의 체육관 챌린저를 모두 이겼다!`, { cond: { league: true } }),
  ),
  duel(c('event', 'special', '챔피언컵 (첫째 날)', '슛시티 슛스타디움', '10번도로', '엔딩 후 · 아킬, 야청, 순무, 채두, 어니언'), 'cup-1', '챔피언컵의 첫째 날 시합을 모두 이겼다!', { cond: { league: true } }),
  duel(c('event', 'special', '챔피언컵 (둘째 날)', '슛시티 슛스타디움', '10번도로', '엔딩 후 · 비트, 마쿠와, 멜론, 두송, 금랑'), 'cup-2', '챔피언컵에서 우승했다! 챔피언의 자리를 지켜 냈다.', { cond: { quest: ['cup-1'] } }),
  duel(c('event', 'special', '배틀타워의 단델', '슛시티 배틀타워', '10번도로', '엔딩 후 · 로즈타워를 배틀타워로 바꾼 새 오너'), 'leon-2', '단델은 가라르의 모두가 강해지는 것이 꿈이라며, 배틀타워에서 언제든 기다리겠다고 했다.', { cond: { league: true } }),

  duel(c('event', 'special', '갑옷섬의 입문자 (도정 / 세이버리)', '갑옷섬역', '인사의 들판', '엔딩 후 · 소드는 도정, 실드는 세이버리'), 'dojo-rival-1', '함께 마스터 도장에 입문하게 된 도정과 세이버리를 이겼다. 두 사람은 비전의 갑옷은 자기 것이라고 했다.', { cond: { league: true } }),
  duel(c('event', 'special', '마스터 도장 입문', '마스터 도장', '청량한 습지초원', '엔딩 후 · 단델의 스승이자 옛 챔피언 마스터드'), 'mustard-1', '마스터드는 비전의 갑옷을 건 세 가지 수행을 시작하겠다고 했다.', { cond: { quest: ['dojo-rival-1'] } }),
  quest(c('event', 'gimmick', '첫 번째 수행', '청량한 습지초원', '청량한 습지초원', '엔딩 후 · 도복을 훔쳐 간 발 빠른 야돈 잡기'), 'trial-1', '눈 깜짝할 새 달아나는 야돈 세 마리를 모두 붙잡고 도복을 되찾았다. 첫 번째 수행을 통과했다!', { cond: { quest: ['mustard-1'] } }),
  duel(c('event', 'gimmick', '두 번째 수행', '연습의 동굴', '연습의 동굴', '엔딩 후 · 다이수프에 넣을 다이버섯 세 개 찾기'), 'trial-2', '다이버섯을 가로채려는 도정과 세이버리를 이겼다. 반디나가 끓여 준 다이수프는 포켓몬을 거다이맥스할 수 있게 해 준다. 다이버섯도 나누어 받았다.', {
    reward: [['max-mushrooms', 3]],
    cond: { quest: ['trial-1'] },
  }),
  duel(c('event', 'special', '세 번째 수행', '마스터 도장', '청량한 습지초원', '엔딩 후 · 비전의 갑옷을 건 승부'), 'trial-3', '세 가지 수행을 모두 통과했다! 비전의 갑옷이란 마스터드가 맡긴 포켓몬 치고마였다.', { cond: { quest: ['trial-2'] } }),
  duel(c('event', 'gimmick', '악의 탑', '악의 탑', '챌린지로드', '엔딩 후 · 문하생 네 명과 마스터드 · 원작: 두 탑 중 하나만 고르고 치고마 한 마리로 오름'), 'tower-darkness', '악의 탑의 꼭대기에서 마스터드를 이겼다. 악의 족자를 받았다.', { reward: [['scroll-of-darkness', 1]], cond: { quest: ['trial-3'] } }),
  duel(c('event', 'gimmick', '물의 탑', '물의 탑', '챌린지비치', '엔딩 후 · 문하생 네 명과 마스터드 · 원작: 두 탑 중 하나만 고르고 치고마 한 마리로 오름'), 'tower-waters', '물의 탑의 꼭대기에서 마스터드를 이겼다. 물의 족자를 받았다.', { reward: [['scroll-of-waters', 1]], cond: { quest: ['trial-3'] } }),
  quest(c('event', 'gimmick', '다이꿀 찾기', '허니컴섬', '허니컴섬', '엔딩 후 · 우라오스가 마실 다이수프에 넣을 꿀 · 호브와 함께'), 'max-honey', '거대한 나무를 지키던 다이맥스한 비퀸을 호브와 함께 진정시키고 다이꿀을 받았다.', { reward: [['max-honey', 3]], cond: { quest: ['trial-3'] } }),
  duel(c('event', 'special', '마스터드의 진심', '마스터 도장', '청량한 습지초원', '엔딩 후 · 겉옷을 벗어 던진 옛 챔피언'), 'mustard-2', '있는 힘을 다한 마스터드를 이겼다! 18년 동안 챔피언이었던 사람의 진심이었다.', { cond: { quest: ['tower-darkness', 'tower-waters', 'max-honey'] } }),
  duel(c('event', 'special', '체육관 관장 도정 / 세이버리', '마스터 도장', '청량한 습지초원', '엔딩 후 · 수행을 마치고 관장이 된 두 사람'), 'dojo-rival-2', '독 타입 관장 도정과 에스퍼 타입 관장 세이버리는 다음에는 슛스타디움에서 만나자고 했다.', { cond: { quest: ['mustard-2'] } }),
  duel(c('event', 'special', '반디나', '마스터 도장', '청량한 습지초원', '엔딩 후 · 원작: 도장을 끝까지 고쳐 준 뒤'), 'honey', '문하생들에게 숨겨 온 실력을 보여 준 반디나를 이겼다.', { cond: { quest: ['mustard-2'] } }),
  duel(c('event', 'special', '마스터드 (재대결)', '마스터 도장', '청량한 습지초원', '엔딩 후'), 'mustard-3', '마스터드는 아직도 배울 것이 있다며 껄껄 웃었다.', { cond: { quest: ['honey'] } }),

  duel(c('event', 'special', '피오니와 니아', '왕관설원 역 앞', '출발의 설원', '엔딩 후 · 딸과 여행 온 강철 사나이'), 'peony-1', '피오니를 이기는 사이에 딸 니아는 맥스다이맥스굴로 달아났다. 피오니는 전설의 포켓몬 탐험대의 대장을 맡기겠다며 전설의메모와 마스터볼을 건네주었다.', { reward: [['master-ball', 1]], cond: { league: true } }),
  quest(c('event', 'gimmick', '맥스다이맥스굴', '맥스다이맥스굴', '출발의 설원', '엔딩 후 · 다이맥스 어드벤처'), 'max-lair', '니아와 함께 굴을 탐험하며 다이맥스한 포켓몬들을 만났다. 이제 언제든 다이맥스 어드벤처를 할 수 있다.', { cond: { quest: ['peony-1'] } }),
  quest(c('event', 'gimmick', '풍요의 왕', '프리즈마을', '빙점 설원', '엔딩 후 · 전설의메모1 · 석상에 빠진 조각'), 'calyrex-1', '베개 밑에서 찾은 목각왕관을 석상에 씌우자 풍요의 왕 버드렉스가 나타났다! 사람들에게 잊혀 힘을 잃었다고 한다.', { cond: { quest: ['peony-1'] } }),
  quest(c('event', 'gimmick', '당근씨와 유대의고삐', '프리즈마을', '정상으로 가는 눈길', '엔딩 후 · 얼음밭에서는 차가운당근, 무덤가에서는 검은당근이 자람'), 'calyrex-2', '당근씨를 심어 기른 당근으로 버드렉스의 애마를 불러냈다. 갈기와 빛나는꽃잎을 엮은 유대의고삐로 왕과 애마의 유대가 되살아났다. 왕관신전에서 힘을 되찾은 왕이 기다린다.', { cond: { quest: ['calyrex-1'] } }),
  quest(c('event', 'gimmick', '발자국 조사', '출발의 설원 (소니아)', '출발의 설원', '엔딩 후 · 원작: 발자국을 종류마다 50개 찾음'), 'footprints', '소니아의 부탁으로 왕관설원 곳곳의 발자국을 조사했다. 세 종류의 발자국은 코바르온·테라키온·비리디온의 것이었다!', { cond: { league: true } }),
  quest(c('event', 'gimmick', '전설의 나무', '다이맥스나무 언덕', '다이맥스나무 언덕', '엔딩 후 · 전설의메모3'), 'dyna-tree', '커다란 붉은 나무의 열매를 두고 세 마리의 새포켓몬이 다투고 있었다. 이쪽을 알아채자 저마다 다른 곳으로 날아갔다.', { cond: { quest: ['peony-1'] } }),
  duel(c('event', 'special', '탐험대장 피오니', '맥스다이맥스굴', '출발의 설원', '엔딩 후 · 전설의메모를 모두 푼 뒤'), 'peony-2', '모든 전설을 확인한 피오니와 전력으로 승부해 이겼다! 피오니는 니아와 함께 다음 모험을 준비한다고 했다.', { cond: { quest: ['calyrex-2', 'dyna-tree', 'max-lair'], caught: ['regirock', 'regice', 'registeel'] } }),
  quest(c('event', 'gimmick', '울트라홀에서 온 포켓몬', '맥스다이맥스굴', '출발의 설원', '엔딩 후 · 굴 안쪽에 열린 울트라홀'), 'ultra-beyond', '굴 깊은 곳에 울트라홀이 열렸다! 이제 다이맥스 어드벤처에서 울트라비스트도 만날 수 있다.', { reward: [['beast-ball', 10]], cond: { quest: ['peony-2'] } }),

  duel(c('event', 'special', '가라르 스타 토너먼트', '슛시티 슛스타디움', '10번도로', '엔딩 후 · 마스터드와 피오니를 이긴 뒤 · 원작: 두 사람이 짝을 지어 겨루는 토너먼트'), 'star-tournament', '단델이 연 가라르 스타 토너먼트에서 우승했다! 가라르의 모든 사람이 두 사람의 이름을 외쳤다.', { cond: { quest: ['mustard-2', 'peony-2'] } }),
  duel(c('event', 'special', '챔피언컵 (강자들의 첫째 날)', '슛시티 슛스타디움', '10번도로', '엔딩 후 · 더 강해진 관장들'), 'cup-3', '더 강해진 관장들과의 첫째 날 시합을 모두 이겼다!', { cond: { quest: ['star-tournament', 'cup-2'] } }),
  duel(c('event', 'special', '챔피언컵 (강자들의 둘째 날)', '슛시티 슛스타디움', '10번도로', '엔딩 후 · 더 강해진 관장들'), 'cup-4', '더 강해진 관장들을 모두 이기고 챔피언의 자리를 지켰다!', { cond: { quest: ['cup-3'] } }),
  duel(c('event', 'special', '호브 (챔피언컵)', '슛시티 슛스타디움', '10번도로', '엔딩 후 · 연구 틈틈이 찾아온 특별 참가자'), 'cup-hop', '호브는 역시 최고의 라이벌이라며 시원하게 웃었다.', { cond: { quest: ['cup-4', 'hop-9'] } }),
  duel(c('event', 'special', '배틀타워의 단델 (재대결)', '슛시티 배틀타워', '10번도로', '엔딩 후 · 가장 강한 단델'), 'leon-3', '모든 힘을 쏟아부은 단델을 이겼다! 단델은 최고의 승부에 감사한다며 모자를 고쳐 썼다.', { cond: { quest: ['leon-2', 'star-tournament'] } }),

  from(c('item', 'visit', '추천장 · 다이맥스 밴드', '매그놀리아박사의 집', '2번도로', '다이맥스를 쓰게 해 줌'), 'hop-2'),
  from(c('item', 'gimmick', '녹슨검 · 녹슨방패', '너클시티 너클스타디움 꼭대기', '7번도로', '엔딩 후 · 자시안·자마젠타에게 지니게 하면 검왕·방패왕의 모습이 되고, 아이언헤드가 거수참·거수탄이 됨'), 'siblings-3'),
  from(c('item', 'gimmick', '다이버섯', '연습의 동굴', '연습의 동굴', '엔딩 후 · 다이수프의 재료 · 특수 기능 상점에서도 팖'), 'trial-2'),
  from(c('item', 'gimmick', '악의 족자', '악의 탑', '챌린지로드', '엔딩 후 · 치고마를 일격의 태세 우라오스로 진화시킴'), 'tower-darkness'),
  from(c('item', 'gimmick', '물의 족자', '물의 탑', '챌린지비치', '엔딩 후 · 치고마를 연격의 태세 우라오스로 진화시킴'), 'tower-waters'),
  from(c('item', 'gimmick', '유대의고삐', '프리즈마을', '정상으로 가는 눈길', '엔딩 후 · 원작: 버드렉스를 블리자포스·레이스포스와 합체시킴'), 'calyrex-2'),
  quest(c('item', 'special', '마스터볼', '매그놀리아박사의 집', '2번도로', '엔딩 후'), 'master-ball', '새 챔피언이 된 것을 축하하며 매그놀리아박사가 마스터볼을 주었다.', { reward: [['master-ball', 1]], cond: { league: true } }),

  get(c('gift', 'visit', '스타팅 포켓몬', '펄롱마을', '꾸벅졸음숲', '단델이 데려온 세 마리 중 하나'), 'starters', 'gift', { grookey: 5, scorbunny: 5, sobble: 5 }, { pick: true }),
  get(c('gift', 'visit', '거다이맥스 피카츄 / 이브이', '와일드에리어 역', '화창한 초원', '원작: 레츠고 피카츄·레츠고 이브이의 저장 기록이 있으면 받음'), 'gmax-partners', 'gift', [
    { p: 'pikachu', lv: 10, gmax: true },
    { p: 'eevee', lv: 10, gmax: true },
  ]),
  get(c('gift', 'visit', '일레즌', '5번도로 포켓몬맡기미집', '5번도로'), 'toxel', 'gift', { toxel: 1 }),
  get(c('gift', 'gimmick', '타입:널', '슛시티 배틀타워', '10번도로', '엔딩 후 · 에테르재단에서 맡은 포켓몬'), 'type-null', 'gift', { 'type-null': 50 }, { cond: { league: true } }),
  get(c('gift', 'gimmick', '단델의 파이리', '펄롱마을', '꾸벅졸음숲', '엔딩 후 · 단델의 방에 놓인 몬스터볼'), 'charmander', 'gift', [{ p: 'charmander', lv: 5, gmax: true }], { cond: { league: true } }),
  get(c('gift', 'gimmick', '이상해씨 / 꼬부기', '마스터 도장', '청량한 습지초원', '엔딩 후 · 첫 번째 수행을 통과한 뒤 둘 중 하나'), 'dojo-starters', 'gift', [
    { p: 'bulbasaur', lv: 5, gmax: true },
    { p: 'squirtle', lv: 5, gmax: true },
  ], { cond: { quest: ['trial-1'] } }),
  get(c('gift', 'gimmick', '폴리곤', '마스터 도장 (하이드)', '청량한 습지초원', '엔딩 후 · 수행을 마친 뒤'), 'porygon', 'gift', { porygon: 25 }, { cond: { quest: ['trial-3'] } }),
  get(c('gift', 'gimmick', '알로라 디그다 찾기', '갑옷섬역', '인사의 들판', '엔딩 후 · 원작: 갑옷섬에 숨은 디그다 151마리를 찾은 수에 따라 하나씩 받음'), 'alolan-diglett', 'gift', {
    'meowth-alola': 5,
    slowpoke: 10,
    'vulpix-alola': 5,
    'sandshrew-alola': 5,
    'raichu-alola': 30,
    'marowak-alola': 30,
    'exeggutor-alola': 30,
    rowlet: 5,
    litten: 5,
    popplio: 5,
    'diglett-alola': 20,
  }, { cond: { league: true } }),
  get(c('gift', 'visit', '교환 (엔진시티)', '엔진시티', '엔진시티', '파르빗을 건네주고 교환'), 'trade-motostoke', 'trade', trades({ skwovet: 'bunnelby' })),
  get(c('gift', 'visit', '교환 (터프마을)', '터프 체육관', '4번도로', '관동에서 온 트레이너'), 'trade-turffield', 'trade', trades({ meowth: 'meowth-galar' })),
  get(c('gift', 'visit', '교환 (바우마을)', '바우마을 시장', '5번도로'), 'trade-hulbury', 'trade', trades({ cottonee: 'minccino' })),
  get(c('gift', 'visit', '교환 (너클시티)', '너클시티', '스톤즈들판'), 'trade-hammerlocke', 'trade', trades({ togepi: 'toxel' })),
  get(c('gift', 'visit', '교환 (래터럴마을)', '래터럴마을', '6번도로', '소드는 몸지브림, 실드는 메롱꿍'), 'trade-stow', 'trade', trades({ hatenna: 'maractus', impidimp: 'maractus' })),
  get(c('gift', 'visit', '교환 (아라베스크마을)', '아라베스크 체육관', '루미너스메이즈숲'), 'trade-ballonlea', 'trade', trades({ yamask: 'yamask-galar' })),
  get(c('gift', 'visit', '교환 (키르쿠스마을)', '키르쿠스마을', '8번도로', '소드는 던지미, 실드는 타격귀'), 'trade-circhester', 'trade', trades({ throh: 'vanillish', sawk: 'vanillish' })),
  get(c('gift', 'visit', '교환 (스파이크마을)', '스파이크마을', '9번도로 (스파이크마을 앞)', '옐단'), 'trade-spikemuth', 'trade', trades({ 'mr-mime': 'obstagoon' })),
  get(c('gift', 'visit', '교환 (슛시티)', '슛시티', '10번도로'), 'trade-wyndon', 'trade', trades({ duraludon: 'frosmoth' })),
  get(c('gift', 'gimmick', '교환 (갑옷섬)', '갑옷섬 곳곳 (지민)', '인사의 들판', '엔딩 후 · 다른 지방의 모습과 교환 · 원작: 찾는 포켓몬과 있는 곳이 날마다 바뀜'), 'trade-armor', 'trade', trades({
    meowth: 'meowth-galar',
    farfetchd: 'farfetchd-galar',
    corsola: 'corsola-galar',
    ponyta: 'ponyta-galar',
    'mr-mime': 'mr-mime-galar',
    darumaka: 'darumaka-galar',
    zigzagoon: 'zigzagoon-galar',
    stunfisk: 'stunfisk-galar',
    weezing: 'weezing-galar',
  }), { cond: { league: true } }),

  get(c('fossil', 'visit', '와일드에리어의 화석', '다리아래 벌판 (구멍파기형제)', '다리아래 벌판', '원작: 와트를 내면 화석을 파 줌'), 'dig-fossil', 'fossil', GALAR_FOSSILS),
  get(c('fossil', 'visit', '화석 복원', '6번도로 (화석 연구가)', '6번도로', '화석 두 개를 합쳐 복원함'), 'restore', 'restore', GALAR_FOSSILS),

  get(c('special', 'visit', '맥스 레이드배틀', '와일드에리어의 포켓몬굴', '화창한 초원', '배지 8개를 모은 뒤 · 원작: 네 명이 함께 싸움'), 'max-raid', 'battle', GALAR_RAIDS.map((p) => ({ p, lv: 55, lvMax: 60, gmax: true as const })), { repeat: true, cond: { badges: 8 } }),
  get(c('special', 'visit', '가라르 야돈', '브래시마을 역', '1번도로', '역에 들어온 낯선 모습의 야돈'), 'slowpoke', 'battle', { 'slowpoke-galar': 12 }),
  get(c('special', 'gimmick', '거대한 고래왕', '워크아웃 바다', '워크아웃 바다', '엔딩 후 · 멀리서도 보이는 커다란 몸'), 'wailord', 'battle', { wailord: 80 }, { cond: { league: true } }),
  get(c('special', 'gimmick', '화강돌', '볼레이크 호반의 묘비', '볼레이크 호반', '엔딩 후 · 원작: 다른 플레이어 32명과 이야기한 뒤'), 'spiritomb', 'battle', { spiritomb: 72 }, { cond: { league: true } }),

  get(c('legend', 'gimmick', '무한다이노', '너클스타디움 에너지플랜트', '10번도로', '엔딩 후 · 챔피언컵에서 블랙나이트를 막아 낸 뒤'), 'eternatus', 'battle', { eternatus: 60 }, { cond: { league: true } }),
  get(c('legend', 'gimmick', '자시안 / 자마젠타', '너클시티 너클스타디움 꼭대기', '7번도로', '엔딩 후 · 소드는 자시안, 실드는 자마젠타 · 녹슨검·녹슨방패를 지니면 모습이 바뀜'), 'heroes', 'battle', { zacian: 70, zamazenta: 70 }, { cond: { quest: ['siblings-3'] } }),
  get(c('legend', 'gimmick', '치고마', '마스터 도장', '청량한 습지초원', '엔딩 후 · 마스터드가 맡긴 비전의 갑옷 · 족자를 보여 주면 우라오스로 진화'), 'kubfu', 'gift', { kubfu: 10 }, { cond: { quest: ['trial-3'] } }),
  get(c('legend', 'gimmick', '블리자포스 / 레이스포스', '왕관신전', '정상으로 가는 눈길', '엔딩 후 · 차가운당근은 블리자포스, 검은당근은 레이스포스 · 원작: 하나만 고름'), 'steeds', 'battle', { glastrier: 75, spectrier: 75 }, { cond: { quest: ['calyrex-2'] } }),
  get(c('legend', 'gimmick', '버드렉스', '왕관신전', '정상으로 가는 눈길', '엔딩 후 · 원작: 유대의고삐로 애마와 합체한 모습으로 싸움'), 'calyrex', 'battle', { calyrex: 80 }, { cond: { quest: ['calyrex-2'] } }),
  get(c('legend', 'gimmick', '코스모그', '프리즈마을', '빙점 설원', '엔딩 후 · 할머니가 몽실몽실이라고 부르던 포켓몬'), 'cosmog', 'gift', { cosmog: 5 }, { cond: { quest: ['calyrex-2'] } }),
  get(c('legend', 'gimmick', '레지락', '바위산의 유적', '거인의 침소', '엔딩 후 · 전설의메모2 · 변함없는돌을 지닌 포켓몬을 선두로'), 'regirock', 'battle', { regirock: 70 }, { cond: { quest: ['peony-1'] } }),
  get(c('legend', 'gimmick', '레지아이스', '빙산의 유적', '설중 계곡', '엔딩 후 · 전설의메모2 · 프리지오를 선두로'), 'regice', 'battle', { regice: 70 }, { cond: { quest: ['peony-1'] } }),
  get(c('legend', 'gimmick', '레지스틸', '쇠철의 유적', '거인의 밑창', '엔딩 후 · 전설의메모2 · 문 앞에서 휘파람을 붊'), 'registeel', 'battle', { registeel: 70 }, { cond: { quest: ['peony-1'] } }),
  get(c('legend', 'gimmick', '레지에레키 / 레지드래고', '결정의 유적', '세갈래 들판', '엔딩 후 · 레지락·레지아이스·레지스틸을 데리고 감 · 원작: 바닥에 그린 무늬에 따라 하나만'), 'new-regis', 'battle', { regieleki: 70, regidrago: 70 }, { cond: { caught: ['regirock', 'regice', 'registeel'] } }),
  get(c('legend', 'gimmick', '레지기가스', '거인의 침소 포켓몬굴', '거인의 침소', '엔딩 후 · 다섯 레지 포켓몬을 데리고 감 · 원작: 맥스 레이드배틀'), 'regigigas', 'battle', { regigigas: 100 }, { cond: { caught: ['regirock', 'regice', 'registeel', 'regieleki', 'regidrago'] } }),
  get(c('legend', 'gimmick', '가라르의 세 새포켓몬', '왕관설원 · 와일드에리어 · 갑옷섬', '다이맥스나무 언덕', '엔딩 후 · 원작: 프리져는 왕관설원, 썬더는 와일드에리어, 파이어는 갑옷섬을 돌아다님'), 'birds', 'roam', { 'articuno-galar': 70, 'zapdos-galar': 70, 'moltres-galar': 70 }, { cond: { quest: ['dyna-tree'] } }),
  get(c('legend', 'gimmick', '코바르온', '얼어붙은 바다', '얼어붙은 바다', '엔딩 후 · 소니아와 발자국을 조사한 뒤'), 'cobalion', 'battle', { cobalion: 70 }, { cond: { quest: ['footprints'] } }),
  get(c('legend', 'gimmick', '테라키온', '호반 동굴', '호반 동굴', '엔딩 후 · 소니아와 발자국을 조사한 뒤'), 'terrakion', 'battle', { terrakion: 70 }, { cond: { quest: ['footprints'] } }),
  get(c('legend', 'gimmick', '비리디온', '거인의 침소', '거인의 침소', '엔딩 후 · 소니아와 발자국을 조사한 뒤'), 'virizion', 'battle', { virizion: 70 }, { cond: { quest: ['footprints'] } }),
  get(c('legend', 'gimmick', '케르디오', '볼레이크 호반의 작은 섬', '볼레이크 호반', '엔딩 후 · 코바르온·테라키온·비리디온과 함께 카레를 만듦'), 'keldeo', 'battle', { 'keldeo-ordinary': 65 }, { cond: { caught: ['cobalion', 'terrakion', 'virizion'] } }),
  adventure('관동', 'adv-1', ['articuno', 'zapdos', 'moltres', 'mewtwo']),
  adventure('성도', 'adv-2', ['raikou', 'entei', 'suicune', 'lugia', 'ho-oh']),
  adventure('호연', 'adv-3', ['latias', 'latios', 'kyogre', 'groudon', 'rayquaza']),
  adventure('신오', 'adv-4', ['uxie', 'mesprit', 'azelf', 'dialga', 'palkia', 'heatran', 'giratina-altered', 'cresselia']),
  adventure('하나', 'adv-5', ['tornadus-incarnate', 'thundurus-incarnate', 'landorus-incarnate', 'reshiram', 'zekrom', 'kyurem']),
  adventure('칼로스', 'adv-6', ['xerneas', 'yveltal', 'zygarde-50']),
  adventure('알로라', 'adv-7', ['tapu-koko', 'tapu-lele', 'tapu-bulu', 'tapu-fini', 'solgaleo', 'lunala', 'necrozma']),
  adventure('울트라비스트', 'adv-ub', ['nihilego', 'buzzwole', 'pheromosa', 'xurkitree', 'celesteela', 'kartana', 'guzzlord', 'stakataka', 'blacephalon'], { quest: ['ultra-beyond'] }, ' · 울트라홀이 열린 뒤'),
  get(c('legend', 'gimmick', '베베놈', '맥스다이맥스굴', '출발의 설원', '엔딩 후 · 원작: 울트라비스트를 다섯 마리 잡은 뒤'), 'poipole', 'gift', { poipole: 20 }, { cond: { quest: ['ultra-beyond'], caught: ['nihilego', 'buzzwole', 'pheromosa', 'xurkitree', 'celesteela'] } }),
  get(c('legend', 'special', '자루도', '이벤트', '집중의 숲', '원작은 배포 이벤트 전용'), 'zarude', 'gift', { zarude: 60 }, MYTH),

  tower(c('facility', 'special', '배틀타워', '슛시티', '10번도로', '엔딩 후 연승')),
  c('facility', 'special', '제한대련', '마스터 도장', '청량한 습지초원', '한 가지 타입의 포켓몬만으로 이어 가는 승부'),
  c('minigame', 'special', '포켓몬 캠프', '가라르 각지', '1번도로', '카레라이스를 만들고 포켓몬과 놀기'),
  c('minigame', 'special', '포켓몬잡', '가라르의 포켓몬센터', '3번도로', '박스의 포켓몬을 일터에 보내 경험치를 얻음'),
  c('minigame', 'special', '로토무 랠리', '와일드에리어', '화창한 초원', '로토무자전거로 풍선을 터뜨리며 달리는 경주'),
  c('minigame', 'special', '윽우지로봇', '마스터 도장', '청량한 습지초원', '도구 네 개를 먹이면 다른 도구로 바꿔 줌'),
]

// ======================= 지방별 =======================
const CONTENTS: Record<string, Content[]> = {
  'kanto-rby': [
    ...KANTO_GYMS,
    ...KANTO_STORY('rby'),
    ...KANTO_ITEMS('rby'),
    ...KANTO_GIFTS('rby'),
    ...KANTO_FOSSILS('rby'),
    ...KANTO_SPECIAL('rby'),
    ...KANTO_LEGENDS('챔피언로드'),
    ...KANTO_MINIGAMES('rby'),
  ],
  'johto-gs': [
    ...JOHTO_GYMS,
    ...JOHTO_STORY('gs'),
    ...JOHTO_ITEMS('gs'),
    ...JOHTO_GIFTS('gs'),
    ...JOHTO_SPECIAL,
    ...JOHTO_LEGENDS('gs'),
    ...JOHTO_MINIGAMES('gs'),
  ],
  'johto-c': [
    ...JOHTO_GYMS,
    ...JOHTO_STORY('c'),
    ...JOHTO_ITEMS('c'),
    ...JOHTO_GIFTS('c'),
    ...JOHTO_SPECIAL,
    ...JOHTO_LEGENDS('c'),
    tower(c('facility', 'special', '배틀타워', '40번도로', '40번도로', '레벨 제한 안에서 7연승')),
    ...JOHTO_MINIGAMES('c'),
  ],
  'hoenn-rs': [
    ...HOENN_GYMS('rs'),
    ...HOENN_STORY('rs'),
    ...HOENN_ITEMS,
    ...HOENN_GIFTS('rs'),
    ...HOENN_FOSSILS('rs'),
    ...HOENN_SPECIAL,
    ...HOENN_LEGENDS('rs'),
    tower(c('facility', 'special', '배틀타워', '배틀타워', '챔피언로드', '엔딩 후 연승')),
    ...HOENN_MINIGAMES('rs'),
  ],
  'hoenn-e': [
    ...HOENN_GYMS('e'),
    ...HOENN_STORY('e'),
    ...HOENN_ITEMS,
    ...HOENN_GIFTS('e'),
    ...HOENN_FOSSILS('e'),
    ...HOENN_SPECIAL,
    ...HOENN_LEGENDS('e'),
    ...FRONTIER_EM,
    ...HOENN_MINIGAMES('e'),
  ],
  'kanto-frlg': [
    ...KANTO_GYMS,
    ...KANTO_STORY('frlg'),
    ...KANTO_ITEMS('frlg'),
    ...KANTO_GIFTS('frlg'),
    ...KANTO_FOSSILS('frlg'),
    ...KANTO_SPECIAL('frlg'),
    ...KANTO_LEGENDS('횃불산'),
    ...SEVII,
    ...KANTO_MINIGAMES('frlg'),
  ],
  'sinnoh-dp': [
    ...SINNOH_GYMS('dp'),
    ...SINNOH_STORY('dp'),
    ...SINNOH_ITEMS,
    ...SINNOH_GIFTS('dp'),
    ...SINNOH_FOSSILS,
    ...SINNOH_SPECIAL('dp'),
    ...SINNOH_LEGENDS('dp'),
    tower(c('facility', 'special', '배틀타워', '파이트에리어', '225번도로', '엔딩 후 연승')),
    ...SINNOH_MINIGAMES,
  ],
  'sinnoh-pt': [
    ...SINNOH_GYMS('pt'),
    ...SINNOH_STORY('pt'),
    ...SINNOH_ITEMS,
    ...SINNOH_GIFTS('pt'),
    ...SINNOH_FOSSILS,
    ...SINNOH_SPECIAL('pt'),
    ...SINNOH_LEGENDS('pt'),
    ...FRONTIER_GEN4('225번도로'),
    ...SINNOH_MINIGAMES,
  ],
  'johto-hgss': [
    ...JOHTO_GYMS,
    ...JOHTO_STORY('hgss'),
    ...JOHTO_ITEMS('hgss'),
    ...JOHTO_GIFTS('hgss'),
    ...JOHTO_SPECIAL,
    ...JOHTO_LEGENDS('hgss'),
    ...FRONTIER_GEN4('40번도로'),
    ...JOHTO_MINIGAMES('hgss'),
  ],
  'unova-bw': UNOVA_BW,
  'unova-b2w2': UNOVA_B2W2,
  'kalos-xy': KALOS_XY,
  'hoenn-oras': HOENN_ORAS,
  'alola-sm': ALOLA_SM,
  'alola-usum': ALOLA_USUM,
  'kanto-lgpe': KANTO_LGPE,
  'galar-swsh': GALAR_SWSH,
  // ---- 출현 데이터가 아직 없는 지방: 큰 줄기만 (체육관 등은 출현 데이터를 넣을 때 나눔) ----
  'sinnoh-bdsp': bdspGates([
    ...SINNOH_GYMS('bdsp'),
    ...SINNOH_STORY('bdsp'),
    ...SINNOH_ITEMS,
    ...SINNOH_GIFTS('bdsp'),
    ...SINNOH_FOSSILS,
    ...SINNOH_SPECIAL('bdsp'),
    ...SINNOH_LEGENDS('bdsp'),
    tower(c('facility', 'special', '배틀타워', '파이트에리어', '225번도로')),
    ...SINNOH_MINIGAMES,
  ]),
  'paldea-sv': [
    c('gym', 'special', '챔피언 로드 (체육관 8곳)', '팔데아 각지', '남부 에리어 1'), // 확인필요
    c('event', 'special', '레전드 루트', '팔데아 각지', '남부 에리어 1'), // 확인필요
    c('event', 'special', '스타단 대작전', '팔데아 각지', '남부 에리어 1'), // 확인필요
    c('event', 'special', '에리어 제로', '에리어 제로', '에리어 제로'),
    c('minigame', 'special', '테라레이드배틀', '팔데아 각지', '남부 에리어 1'),
    c('minigame', 'special', '피크닉', '팔데아 각지', '남부 에리어 1'),
    c('legend', 'gimmick', '코라이돈 / 미라이돈', '에리어 제로', '에리어 제로'),
    c('legend', 'gimmick', '재앙의 네 보물', '팔데아 각지의 사당', '북부 에리어 1', '말뚝 뽑기'), // 확인필요
  ],
  hisui: [
    c('event', 'special', '시공의 균열', '히스이 각지', '흑요 들판'),
    c('event', 'special', '우두머리 포켓몬 진정시키기', '히스이 각지', '흑요 들판'),
    c('event', 'special', '대량발생 · 대대량발생', '히스이 각지', '흑요 들판'),
    c('event', 'special', '의뢰', '히스이 각지', '흑요 들판'), // 확인필요
    c('legend', 'gimmick', '호수의 세 마리', '히스이 각지의 호수', '홍련 습지'),
    c('legend', 'gimmick', '디아루가·펄기아', '창기둥', '천관산 기슭'),
    c('legend', 'special', '아르세우스', '시작의 장소', '순백 동토'), // 확인필요
  ],
}

const cache = new Map<string, Content[]>()

/** 지방의 콘텐츠 (CONTENT_KINDS 순) */
export function contentsOf(regionKey: string): Content[] {
  let list = cache.get(regionKey)
  if (!list) cache.set(regionKey, (list = buildContents(regionKey)))
  return list
}

/** 포켓몬을 얻는 콘텐츠 찾기 (id = ContentGet.id) */
export const contentGet = (regionKey: string, id: string): Content | undefined => contentsOf(regionKey).find((ct) => ct.get?.id === id)

/** 이벤트·중요한 도구 찾기 (id = ContentQuest.id) */
export const contentQuest = (regionKey: string, id: string): (Content & { quest: ContentQuest }) | undefined =>
  contentsOf(regionKey).find((ct): ct is Content & { quest: ContentQuest } => ct.quest?.id === id)

/**
 * 마을에서 할 수 있는 이벤트·도구·포켓몬 콘텐츠 (장소가 그 마을이거나 "마을 이름 + 건물"인 것).
 * 체육관·낚싯대·비전머신은 마을 화면에 건물이 따로 있어 뺌
 */
export function contentsInTown(regionKey: string, town: string): Content[] {
  if (!town) return []
  const names = [town, town.replace(/(시티|도시|마을|타운)$/, '')]
  return contentsOf(regionKey).filter((ct) => ct.ready && (ct.quest || ct.get) && names.some((n) => ct.place === n || ct.place.startsWith(`${n} `)))
}

/** 해결한 기록의 key (난이도별 진행도 obtained 에 저장. 'q' 는 ContentGet.id 로 쓰지 말 것) */
export const questKey = (regionKey: string, id: string) => `${regionKey}:q:${id}`

/** 얻은 기록의 key (난이도별 진행도 obtained 에 저장) */
export const obtainKey = (regionKey: string, id: string, mon: string) => `${regionKey}:${id}:${mon}`

function buildContents(regionKey: string): Content[] {
  // 출현 데이터가 있어 플레이할 수 있는 지방에서만 포켓몬·이벤트·배틀타워·지하통로를 이용할 수 있음
  const playable = !!REGIONS.find((r) => r.key === regionKey)?.stages.some((s) => !!s.encounters)
  const base = (CONTENTS[regionKey] ?? []).map((ct) => (playable && (ct.get || ct.quest || ct.from || ct.wild || ct.tower || ct.dig) ? { ...ct, ready: true } : ct))
  const tutors: Content[] = tutorPlacesOf(regionKey).map((t) => ({
    kind: 'tutor',
    need: 'visit',
    name: '기술 가르침',
    place: t.place,
    gate: t.gate,
    desc: `파티 포켓몬의 기술칸을 누른 뒤 기술가르침 탭에서 배웁니다 (${t.costs.map(tutorCostText).join(' / ')})`,
    ready: true,
  }))
  const gifts: Content[] = keyItemGiftsOf(regionKey).map((g) => ({
    kind: 'item',
    need: 'visit',
    name: giftName(g),
    place: giftPlace(g),
    gate: g.gate,
    desc: [
      `${g.town ? `${g.town}에 가면` : `${g.stage}에 있을 때`} 말을 걸어 받을 수 있습니다`,
      ...(g.item === 'bicycle' ? ['스테이지 이동 시간이 짧아집니다 (모든 지방 공용)'] : []),
      ...(g.note ? [g.note] : []),
    ].join(' · '),
    ready: true,
    gift: g,
  }))
  return [...base, ...gifts, ...tutors].sort((a, b) => CONTENT_KINDS.indexOf(a.kind) - CONTENT_KINDS.indexOf(b.kind))
}

/** 데이터가 있는 지방 key (테스트용) */
export const CONTENT_REGIONS = Object.keys(CONTENTS)
