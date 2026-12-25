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
//   보상은 원작에서 그때 받는 것 중 이 게임에 있는 아이템 (출처: Bulbapedia)
// - wild: 스테이지의 야생 출현으로 만나는 것 (안내용)
// - 기술 가르침은 tutors.ts, 낚싯대·자전거·비전머신은 keyItemGifts.ts 에서 자동으로 만듦
// 공식 한국어 표기·장소를 확인하지 못한 것에는 `// 확인필요`
import { giftName, giftPlace, keyItemGiftsOf, type KeyItemGift } from './keyItemGifts'
import { tutorCostText, tutorPlacesOf } from './tutors'
import type { FieldMove } from './fieldGates'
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
 */
export type GetHow = 'battle' | 'roam' | 'gift' | 'prize' | 'trade' | 'fossil' | 'restore'
export interface ContentMon {
  p: string
  /** 레벨 (교환은 건네준 포켓몬의 레벨을 따르므로 0) */
  lv: number
  /** 경품 코인 */
  coin?: number
  /** 교환: 건네줄 포켓몬 */
  give?: string
  /** 화석: 도구 id */
  item?: string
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
  /** 몇 번이든 다시 나타남 */
  repeat?: true
  cond?: ContentCond
  /** 가격 (원) */
  money?: number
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
const rival = (name: string, at: string, gate: string, id: string, text: string, cond?: ContentCond): Content =>
  duel(c('event', 'special', `라이벌 ${name} (${at})`, at, gate), id, text, cond ? { cond } : {})
/** 화석: { 포켓몬: 도구 } */
const fossils = (lv: number, items: Record<string, string>): ContentMon[] => Object.entries(items).map(([p, item]) => ({ p, lv, item }))
/** 게임 내 교환: { 받는 포켓몬: 주는 포켓몬 } */
const trades = (list: Record<string, string>): ContentMon[] => Object.entries(list).map(([p, give]) => ({ p, lv: 0, give }))
/** 게임코너 경품: { 포켓몬: [레벨, 코인] } */
const prizes = (list: Record<string, [number, number]>): ContentMon[] => Object.entries(list).map(([p, [lv, coin]]) => ({ p, lv, coin }))
/** 배틀타워: 7연승 세트마다 BP */
const tower = (ct: Content): Content => ({ ...ct, tower: true })
/** 환상의 포켓몬: 원작은 배포 이벤트 전용이라, 대신 리그 제패 + 지방도감 완성 */
const MYTH = { cond: { league: true, dex: true } } satisfies Partial<ContentGet>

// ======================= 관동 =======================
type KantoVer = 'rby' | 'frlg' | 'lgpe'
const KANTO_GYMS = (v: KantoVer): Content[] => [
  c('gym', 'special', '회색 체육관 (웅)', '회색시티', '상록숲', '바위 타입'),
  c('gym', 'special', '블루 체육관 (이슬)', '블루시티', '4번도로', '물 타입'),
  c('gym', 'special', '갈색 체육관 (마티스)', '갈색시티', '6번도로', '전기 타입 · 쓰레기통 스위치 퍼즐'),
  c('gym', 'special', '무지개 체육관 (민화)', '무지개시티', '7번도로', '풀 타입'),
  c('gym', 'special', '연분홍 체육관 (독수)', '연분홍시티', '15번도로', '독 타입 · 보이지 않는 벽'),
  c('gym', 'special', '노랑 체육관 (초련)', '노랑시티', '8번도로', '에스퍼 타입 · 워프 패널'),
  c('gym', 'special', '홍련 체육관 (강연)', '홍련섬', '포켓몬저택', v === 'lgpe' ? '불꽃 타입 · 퀴즈' : '불꽃 타입 · 퀴즈 · 포켓몬저택의 비밀열쇠 필요'),
  c('gym', 'special', '상록 체육관 (비주기)', '상록시티', '1번도로', '땅 타입 · 배지 7개 필요'),
]
const KANTO_STORY = (v: KantoVer): Content[] => {
  // 레츠고는 라이벌이 다름 (출현 데이터를 넣을 때 채울 것)
  const green = (...a: [string, string, string, string, ContentCond?]) => (v === 'lgpe' ? [] : [rival('그린', ...a)])
  return [
    ...green('태초마을', '1번도로', 'rival-1', '첫 승부에서 이겼다! 그린은 더 강해지겠다며 먼저 길을 떠났다.'),
    quest(c('event', 'visit', '오박사의 소포 배달', '상록시티 프렌들리숍', '1번도로', '소포를 전하면 도감과 몬스터볼을 받음'), 'parcel', '소포를 받은 오박사가 포켓몬도감과 몬스터볼을 건네주었다.', {
      reward: [['poke-ball', 5]],
    }),
    ...green('22번도로', '22번도로', 'rival-2', '그린은 상록 체육관이 잠겨 있다고 투덜대며 떠났다.'),
    duel(c('event', 'visit', '로켓단 (달맞이산)', '달맞이산', '달맞이산', '화석을 노리는 로켓단'), 'mt-moon', '화석을 캐던 로켓단이 달맞이산에서 달아났다.'),
    ...green('블루시티', '4번도로', 'rival-3', '그린은 이수재의 이야기를 들려주고 떠났다.'),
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
    v === 'lgpe'
      ? c('event', 'gimmick', 'S.S.안느호', '갈색시티 항구', '6번도로', '티켓 필요 · 선장에게 비전머신 풀베기')
      : duel(c('event', 'gimmick', 'S.S.안느호 (라이벌 그린)', '갈색시티 항구', '6번도로', '승선티켓 필요 · 배 안에서 그린과 승부'), 'ss-anne', '그린을 이기고 뱃멀미를 하던 선장의 등을 문질러 주었다.', {
          cond: { quest: ['bill'] },
        }),
    duel(c('event', 'gimmick', '로켓단 아지트', '무지개시티 게임코너 지하', '7번도로', '포스터 뒤 스위치 · 엘리베이터열쇠'), 'rocket-hideout', '비주기는 다음을 기약하며 사라졌다. 남겨진 실프스코프를 손에 넣었다.'),
    ...green('포켓몬타워', '포켓몬타워', 'rival-5', '그린은 포켓몬도감을 채우러 간다며 떠났다.'),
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
    ...green('실프주식회사', '8번도로', 'rival-6', '그린은 상록 체육관과 포켓몬리그로 가겠다며 떠났다.', { quest: ['pokemon-tower', 'saffron-guard'] }),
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
    ...green('포켓몬리그 앞', '23번도로', 'rival-7', '그린은 먼저 포켓몬리그에서 기다리겠다고 했다.', { badges: 8 }),
    ...(v === 'lgpe'
      ? [
          c('event', 'special', '코치 트레이너·마스터 트레이너', '관동 각지', '챔피언로드', '포켓몬별 최강 트레이너'),
          c('event', 'special', '멜탄 (이상한 상자)', 'GO파크', '15번도로'), // 확인필요
        ]
      : []),
  ]
}
const KANTO_ITEMS = (v: KantoVer): Content[] =>
  v === 'lgpe'
    ? [
        c('item', 'visit', '비밀 기술: 풀베기', 'S.S.안느호', '6번도로'), // 확인필요 (레츠고 비밀 기술 이름)
        c('item', 'visit', '비밀 기술: 바다건너기 (파도타기)', '사파리존', '사파리존'), // 확인필요
        c('item', 'visit', '비밀 기술: 하늘날기', '홍련섬 근처', '포켓몬저택'), // 확인필요
        c('item', 'gimmick', '실프스코프', '로켓단 아지트', '7번도로'),
        c('item', 'gimmick', '포켓몬피리', '포켓몬타워 후지노인', '포켓몬타워'),
      ]
    : [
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
  ...(v !== 'lgpe' ? [c('minigame', 'special', '게임코너 (슬롯)', '무지개시티', '7번도로')] : []),
  ...(v === 'rby' ? [c('minigame', 'special', '피카츄 서핑 비치 (피카츄판)', '19번도로 바닷가의 집', '19번도로')] : []),
  ...(v === 'lgpe' ? [c('minigame', 'special', 'GO파크', '연분홍시티', '15번도로')] : []),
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
    c('legend', 'special', '루기아 / 칠색조 / 데옥시스', '배꼽 바위 · 탄생의 섬', '챔피언로드', '원작은 배포 이벤트 전용'),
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
  c('gym', 'special', '무로 체육관 (철구)', '무로마을', '106번수로', '격투 타입 · 어두운 체육관'),
  c('gym', 'special', '보라 체육관 (암페어)', '보라시티', '110번도로', '전기 타입 · 스위치 퍼즐'),
  c('gym', 'special', '용암 체육관 (민지)', '용암마을', '울퉁불퉁산길', '불꽃 타입'),
  c('gym', 'special', '등화 체육관 (종길)', '등화도시', '102번도로', '노말 타입 · 아버지'),
  c('gym', 'special', '검방울 체육관 (은송)', '검방울시티', '119번도로', '비행 타입'),
  c('gym', 'special', '이끼 체육관 (풍&란)', '이끼시티', '124번수로', '에스퍼 타입 · 더블배틀'),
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
          duel(c('event', 'gimmick', '이끼 우주센터 습격', '이끼 우주센터', '124번수로', '성호와 함께 마그마단을 막음 · 배지 7개 필요'), 'space-center', '로켓 연료를 노리던 마그마단을 성호와 함께 물리쳤다. 1층의 선원이 태양의돌을 주었다.', {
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
          quest(c('event', 'visit', '이끼 우주센터', '이끼 우주센터', '124번수로'), 'space-center', '우주선이 무사히 발사되었다. 1층의 선원이 태양의돌을 주었다.', { reward: [['sun-stone', 1]] }),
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
  wild(c('special', 'gimmick', '빈티나', '119번도로 물가의 정해진 칸', '119번도로', '119번도로 (수상)에서 낮은 확률로 나타남')),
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
  get(c('legend', 'special', '데옥시스', '탄생의 섬', '챔피언로드', '원작은 배포 이벤트 전용'), 'deoxys', 'battle', { 'deoxys-normal': 30 }, MYTH),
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
  wild(c('special', 'gimmick', '꿀나무 포켓몬', '신오 각지의 꿀나무', '205번도로', '원작: 달콤한꿀을 바르고 기다림 · 꿀나무가 있는 도로의 풀숲에서 낮은 확률로 나타남')),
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

// ======================= 지방별 =======================
const CONTENTS: Record<string, Content[]> = {
  'kanto-rby': [
    ...KANTO_GYMS('rby'),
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
    ...KANTO_GYMS('frlg'),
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
  // ---- 출현 데이터가 아직 없는 지방: 큰 줄기만 (체육관 등은 출현 데이터를 넣을 때 나눔) ----
  'unova-bw': [
    c('gym', 'special', '하나지방 체육관 8곳', '하나 각지', '1번도로'), // 확인필요 (체육관별로 나눌 것)
    c('event', 'gimmick', '플라스마단 스토리', '하나 각지', '3번도로'),
    c('event', 'gimmick', 'N의 성', '포켓몬리그', '챔피언로드'),
    c('facility', 'special', '배틀서브웨이', '뇌문시티', '5번도로', '열차 칸마다 트레이너와 연승'),
    c('minigame', 'special', '뮤지컬', '뇌문시티', '5번도로'), // 확인필요
    c('legend', 'gimmick', '레시라무 / 제크로무', 'N의 성', '챔피언로드', '블랙은 레시라무, 화이트는 제크로무'),
    c('legend', 'gimmick', '큐레무', '자이언트홀', '자이언트홀', '엔딩 후'),
    c('legend', 'gimmick', '코바르온·테라키온·비리디온', '하나 각지', '전기돌동굴'), // 확인필요 (장소)
    c('legend', 'special', '토네로스 / 볼트로스', '하나 각지 (배회)', '7번도로'),
    c('legend', 'gimmick', '랜드로스', '풍요의 사당', '14번도로', '토네로스·볼트로스 필요'), // 확인필요
    c('legend', 'special', '빅티니', '리버티 가든', '6번도로', '배포 이벤트 전용'), // 확인필요
  ],
  'unova-b2w2': [
    c('gym', 'special', '하나지방 체육관 8곳', '하나 각지', '1번도로'), // 확인필요 (체육관별로 나눌 것)
    c('event', 'gimmick', '새 플라스마단 스토리', '하나 각지', '4번도로'),
    c('facility', 'special', '배틀서브웨이', '뇌문시티', '5번도로'),
    c('facility', 'special', 'PWT (포켓몬 월드 토너먼트)', '물풍경시티', '6번도로'),
    c('minigame', 'special', '포켓우드', '하나 각지', '5번도로'), // 확인필요
    c('minigame', 'special', '조인 애비뉴', '하나 각지', '4번도로'), // 확인필요
    c('legend', 'gimmick', '큐레무', '자이언트홀', '자이언트홀'),
    c('legend', 'special', '레지 세 마리 · 레지기가스', '하나 각지', '챔피언로드', '열쇠 시스템'), // 확인필요
  ],
  'kalos-xy': [
    c('gym', 'special', '칼로스지방 체육관 8곳', '칼로스 각지', '2번도로'), // 확인필요
    c('event', 'gimmick', '플레어단 스토리', '칼로스 각지', '13번도로'),
    c('event', 'special', '메가진화 (메가링)', '칼로스 각지', '10번도로'), // 확인필요
    c('facility', 'special', '배틀하우스', '키로드시티', '19번도로'), // 확인필요
    c('minigame', 'special', '포켓파를레', '칼로스 각지', '2번도로'), // 확인필요
    c('minigame', 'special', '슈퍼트레이닝', '칼로스 각지', '2번도로'),
    c('legend', 'gimmick', '제르네아스 / 이벨타르', '플레어단 비밀기지', '13번도로'),
    c('legend', 'gimmick', '지가르데', '끝의 동굴', '끝의 동굴'),
    c('legend', 'special', '전설의 새 세 마리 (배회)', '칼로스 각지', '챔피언로드'),
    c('legend', 'special', '뮤츠', '미지의 던전', '챔피언로드'), // 확인필요
  ],
  'hoenn-oras': [
    c('gym', 'special', '호연지방 체육관 8곳', '호연 각지', '104번도로'), // 확인필요
    c('event', 'gimmick', '아쿠아단·마그마단 스토리', '호연 각지', '104번도로'),
    c('event', 'special', '델타 에피소드', '호연 각지', '챔피언로드'),
    c('event', 'special', '비밀기지', '호연 각지', '111번도로'),
    c('facility', 'special', '배틀하우스', '배틀리조트', '챔피언로드'), // 확인필요
    c('minigame', 'special', '포켓몬 콘테스트 라이브', '호연 각지', '117번도로'),
    c('legend', 'gimmick', '그란돈 / 가이오가', '각성의 사당', '해저 동굴'),
    c('legend', 'gimmick', '레쿠쟈', '하늘기둥', '하늘기둥'),
    c('legend', 'special', '환상의 비행', '호연 하늘', '하늘기둥'), // 확인필요
    c('legend', 'gimmick', '레지 세 마리', '호연 각지', '134번도로'),
  ],
  'alola-sm': [
    c('gym', 'special', '섬 순례 시련 · 대시련', '알로라 각지', '2번도로'),
    c('event', 'gimmick', '스컬단·에테르재단 스토리', '알로라 각지', '2번도로'),
    c('facility', 'special', '배틀트리', '배틀트리', '포니험로'),
    c('minigame', 'special', '포켓리조트', '-', '1번도로'),
    c('minigame', 'special', '페스서클', '-', '1번도로'),
    c('legend', 'special', '카푸 수호신', '각 섬의 유적', '텐캐럿힐'),
    c('legend', 'gimmick', '솔가레오 / 루나아라', '일륜·월륜의 제단', '라나키라마운틴'),
    c('legend', 'special', '울트라비스트', '알로라 각지', '라나키라마운틴', '엔딩 후 국제경찰'),
    c('legend', 'special', '지가르데 셀 모으기', '알로라 각지', '2번도로'),
    c('legend', 'special', '타입:널 · 코스모그', '에테르파라다이스', '라나키라마운틴'),
  ],
  'alola-usum': [
    c('gym', 'special', '섬 순례 시련 · 대시련', '알로라 각지', '2번도로'),
    c('event', 'gimmick', '레인보우로켓단', '에테르파라다이스', '라나키라마운틴', '엔딩 후'),
    c('event', 'special', '울트라워프라이드', '울트라 스페이스', '라나키라마운틴'),
    c('facility', 'special', '배틀트리', '배틀트리', '포니험로'),
    c('minigame', 'special', '맨타인서핑', '알로라 각지', '2번도로'),
    c('minigame', 'special', '알로라 포토클럽', '알로라 각지', '2번도로'),
    c('legend', 'gimmick', '네크로즈마', '울트라 메갈로폴리스', '라나키라마운틴'),
    c('legend', 'special', '카푸 수호신', '각 섬의 유적', '텐캐럿힐'),
    c('legend', 'special', '지가르데 셀 모으기', '알로라 각지', '2번도로'),
  ],
  'kanto-lgpe': [
    ...KANTO_GYMS('lgpe'),
    ...KANTO_STORY('lgpe'),
    ...KANTO_ITEMS('lgpe'),
    ...KANTO_GIFTS('lgpe'),
    ...KANTO_FOSSILS('lgpe'),
    ...KANTO_SPECIAL('lgpe'),
    ...KANTO_LEGENDS('챔피언로드'),
    ...KANTO_MINIGAMES('lgpe'),
  ],
  'galar-swsh': [
    c('gym', 'special', '짐 챌린지 8곳', '가라르 각지', '1번도로'), // 확인필요
    c('event', 'gimmick', '블랙나이트 스토리', '가라르 각지', '10번도로'),
    c('event', 'special', '갑옷의 외딴섬', '갑옷의 외딴섬', '10번도로'),
    c('event', 'special', '왕관의 설원', '왕관의 설원', '10번도로'),
    tower(c('facility', 'special', '배틀타워', '슛시티', '10번도로')), // 확인필요
    c('minigame', 'special', '맥스레이드배틀', '와일드에리어', '화창한 초원'),
    c('minigame', 'special', '포켓몬 캠프', '가라르 각지', '1번도로'),
    c('legend', 'gimmick', '자시안 / 자마젠타', '마력이 짙은 숲', '10번도로'), // 확인필요
    c('legend', 'gimmick', '무한다이노', '슛스타디움', '10번도로'), // 확인필요
    c('legend', 'special', '다이맥스 어드벤처', '왕관의 설원', '10번도로'),
  ],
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
