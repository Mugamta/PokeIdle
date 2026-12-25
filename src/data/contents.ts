// 지방별 콘텐츠: 야생 포켓몬 필드(스테이지)는 아니지만 가야 하는 곳·퀘스트라인·특별한 콘텐츠 목록
// (체육관, 스토리 이벤트, 중요한 도구, 선물·교환 포켓몬, 화석, 특별 포켓몬, 전설·환상, 기술 가르침, 배틀시설, 미니게임)
// 지금은 목록만 정리해 둔 것. 내용(실제 진행)은 나중에 채움
// - need: 진행 방식. visit = 가기만 하면 됨, gimmick = 도구·조건·퍼즐이 필요, special = 별도 콘텐츠(시설·미니게임·배틀 등)
// - gate: "그곳에 도착했다"고 볼 스테이지 이름 (stages.ts 의 이름 또는 나누기 전 이름). 가 본 적 있으면 열림
// - ready: 게임에서 이용할 수 있음. 없으면 "준비 중"
// - get: 이 콘텐츠에서 얻는 포켓몬 (전설·선물·화석·경품·교환). 출현 데이터가 있어 플레이할 수 있는 지방에서만 이용 가능
//   레벨은 원작 기준 (PokeAPI 조우 데이터의 static·gift, 없는 것은 원작 공략 기준)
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
const KANTO_STORY = (v: KantoVer): Content[] => [
  c('event', 'visit', '오박사의 소포 배달', '상록시티 프렌들리숍', '1번도로', '소포를 전하면 도감과 몬스터볼을 받음'),
  c('event', 'visit', '로켓단 (달맞이산)', '달맞이산', '달맞이산', '화석을 노리는 로켓단'),
  c('event', 'visit', '블루시티 도둑맞은 집', '블루시티', '4번도로', '로켓단이 훔친 기술머신'),
  c('event', 'visit', '이수재 돕기', '25번도로 바닷가의 집', '25번도로', '포켓몬과 합체한 이수재를 도와주면 S.S.안느호 티켓'),
  c('event', 'gimmick', 'S.S.안느호', '갈색시티 항구', '6번도로', '티켓 필요 · 선장에게 비전머신 풀베기'),
  c('event', 'gimmick', '로켓단 아지트', '무지개시티 게임코너 지하', '7번도로', '포스터 뒤 스위치 · 엘리베이터 열쇠 · 실프스코프'),
  c('event', 'gimmick', '포켓몬타워 유령', '보라타운 포켓몬타워', '포켓몬타워', '실프스코프 필요 · 후지노인 구출'),
  c('event', 'gimmick', '노랑시티 경비원', '노랑시티 관문', '7번도로', v === 'frlg' ? '무지개맨션 할머니의 차 필요' : '무지개백화점 옥상 음료 필요'),
  c('event', 'gimmick', '실프주식회사 해방', '노랑시티 실프주식회사', '8번도로', '카드키 필요 · 워프 패널'),
  c('event', 'gimmick', '포켓몬저택 비밀열쇠', '홍련섬 포켓몬저택', '포켓몬저택', '석상 스위치로 문을 여닫음'),
  c('event', 'gimmick', '챔피언로드 바위 퍼즐', '챔피언로드', '챔피언로드', '괴력으로 바위를 스위치 위로'),
  ...(v === 'lgpe'
    ? [
        c('event', 'special', '코치 트레이너·마스터 트레이너', '관동 각지', '챔피언로드', '포켓몬별 최강 트레이너'),
        c('event', 'special', '멜탄 (이상한 상자)', 'GO파크', '15번도로'), // 확인필요
      ]
    : []),
]
const KANTO_ITEMS = (v: KantoVer): Content[] =>
  v === 'lgpe'
    ? [
        c('item', 'visit', '비밀 기술: 풀베기', 'S.S.안느호', '6번도로'), // 확인필요 (레츠고 비밀 기술 이름)
        c('item', 'visit', '비밀 기술: 바다건너기 (파도타기)', '사파리존', '사파리존'), // 확인필요
        c('item', 'visit', '비밀 기술: 하늘날기', '홍련섬 근처', '포켓몬저택'), // 확인필요
        c('item', 'gimmick', '실프스코프', '로켓단 아지트', '7번도로'),
        c('item', 'gimmick', '포켓몬 피리', '포켓몬타워 후지노인', '포켓몬타워'),
      ]
    : [
        c('item', 'gimmick', '비전머신 플래시', '2번도로 관문 (오박사 조수)', '2번도로', '포켓몬 10종 이상 잡기'),
        c('item', 'gimmick', '실프스코프', '로켓단 아지트', '7번도로'),
        c('item', 'gimmick', '포켓몬 피리', '포켓몬타워 후지노인', '포켓몬타워'),
        c('item', 'gimmick', '카드키', '실프주식회사', '8번도로'),
        c('item', 'gimmick', '비밀열쇠', '포켓몬저택', '포켓몬저택'),
        ...(v === 'frlg'
          ? [
              c('item', 'visit', '달리기 신발', '상록시티 (오박사 조수)', '1번도로'),
              c('item', 'visit', '차', '무지개맨션 할머니', '7번도로'),
              c('item', 'gimmick', '비전머신 바위깨기', '2섬 곶 언저리', '곶 언저리'),
              c('item', 'gimmick', '비전머신 폭포오르기', '4섬 얼음폭포 동굴', '얼음폭포 동굴'),
              c('item', 'visit', '레인보우패스 / 트라이패스', '1섬', '저녁 노을 길'),
            ]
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
  get(c('gift', 'gimmick', '라프라스', '실프주식회사', '8번도로', '로켓단을 몰아낸 뒤'), 'lapras', 'gift', { lapras: v === 'frlg' ? 25 : 15 }),
  get(
    c('gift', 'gimmick', '홍수몬 / 시라소몬', '노랑시티 격투도장', '8번도로', '도장 사범을 이기면 둘 중 하나'),
    'dojo',
    'gift',
    v === 'frlg' ? { hitmonchan: 25, hitmonlee: 25 } : { hitmonchan: 30, hitmonlee: 30 },
    { pick: true },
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
  get(c('special', 'gimmick', '잠만보 (12번도로)', '12번도로', '12번도로', '포켓몬 피리로 깨움'), 'snorlax-12', 'battle', { snorlax: 30 }),
  get(c('special', 'gimmick', '잠만보 (16번도로)', '16번도로', '16번도로', '포켓몬 피리로 깨움'), 'snorlax-16', 'battle', { snorlax: 30 }),
  get(
    c('special', 'visit', '찌리리공·붐볼 함정', '무인발전소', '무인발전소', '아이템인 척하는 포켓몬'),
    'voltorb-trap',
    'battle',
    v === 'frlg' ? { voltorb: 34, electrode: 34 } : { voltorb: 40, electrode: 43 },
  ),
  c('special', 'gimmick', '포켓몬타워 유령 (텅구리 어미)', '포켓몬타워', '포켓몬타워', '실프스코프 필요'),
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
const SEVII: Content[] = [
  c('event', 'visit', '1섬 네트워크 기계', '1섬', '저녁 노을 길', '빌과 함께 일곱섬으로'),
  c('event', 'gimmick', '루비 찾기', '횃불산', '횃불산', '로켓단 두 명 · 점자'),
  c('event', 'gimmick', '사파이어 찾기 (로켓단 창고)', '5섬', '5섬 공터', '암호'),
  c('event', 'gimmick', '로렐라이와 로켓단', '4섬 얼음폭포 동굴', '얼음폭포 동굴'),
  c('event', 'gimmick', '옥포그리 석실', '옥포그리 유적', '옥포그리 유적', '안농'),
  c('event', 'visit', '잃어버린 소녀', '돌아올 수 없는 동굴', '돌아올 수 없는 동굴'),
  c('event', 'visit', '열매숲 소녀', '열매숲', '열매숲'),
  get(c('special', 'visit', '슬리퍼', '열매숲', '열매숲', '소녀를 데려간 포켓몬'), 'hypno', 'battle', { hypno: 30 }),
  get(c('gift', 'visit', '토게피 알', '5섬 물의 미로', '물의 미로'), 'togepi-egg', 'gift', { togepi: 5 }),
  get(
    c('legend', 'special', '루기아 / 칠색조 / 데옥시스', '배꼽 바위 · 탄생의 섬', '챔피언로드', '원작은 배포 이벤트 전용'),
    'event-islands',
    'battle',
    { lugia: 70, 'ho-oh': 70, 'deoxys-normal': 30 },
    MYTH,
  ),
  c('facility', 'special', '트레이너타워', '7섬', '계곡입구', '타임어택'),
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
  c('event', 'visit', '포켓몬 할아버지의 알', '30번도로 포켓몬 할아버지의 집', '30번도로', '알을 공박사에게 전달'),
  c('event', 'gimmick', '모다피의탑 수련', '도라지시티 모다피의탑', '모다피의탑', '꼭대기의 장로'),
  c('event', 'gimmick', '야돈의우물 로켓단', '고동마을 야돈의우물', '야돈의우물', '야돈 꼬리를 자르는 로켓단'),
  c('event', 'gimmick', '너도밤나무숲 파오리 찾기', '너도밤나무숲', '너도밤나무숲', '도망친 파오리를 숯장수에게'),
  c('event', 'visit', '금빛시티 지하통로', '금빛시티 지하', '34번도로'),
  c('event', 'visit', '불탄탑 전설의 개', '인주시티 불탄탑', '불탄탑', '지하에서 세 마리가 깨어나 달아남'),
  c('event', 'gimmick', '담청 등대 아리 치료', '담청시티 등대 → 진청시티 약국', '39번도로', '비전약 받아 오기'),
  c('event', 'gimmick', '분노의호수 빨간 갸라도스', '분노의호수', '분노의호수', '로켓단의 전파 실험'),
  c('event', 'gimmick', '로켓단 아지트 (황토마을)', '황토마을 기념품 가게 지하', '42번도로', '찌리리공 함정·암호'),
  c('event', 'gimmick', '라디오탑 점거', '금빛시티 라디오탑', '42번도로', '지하창고 열쇠·카드키'),
  c('event', 'gimmick', '용의 굴 시험', '용의 굴', '용의 굴', '장로의 질문'),
  c('event', 'gimmick', '무인발전소 부품 찾기', '관동 무인발전소', '9번도로', '엔딩 후 · 도둑맞은 부품'),
  c('event', 'gimmick', '자석열차', '금빛시티 ↔ 노랑시티', '5번도로', '패스 필요'),
  c('event', 'gimmick', '은빛산 (레드)', '은빛산 꼭대기', '은빛산', '배지 16개'),
  ...(v !== 'gs' ? [c('event', 'gimmick', '알프의 유적 안농 퍼즐', '알프의 유적', '알프의 유적', '석판 퍼즐')] : []),
  ...(v === 'c' ? [c('event', 'visit', '스이쿤 추적', '성도 각지', '불탄탑', '미나키와 함께 스이쿤을 쫓음')] : []),
  ...(v === 'hgss' ? [c('event', 'gimmick', '숨겨진 탑', '47번도로 근처', '47번도로', '쪽빛구슬·주홍구슬')] : []), // 확인필요 (Embedded Tower)
]
const JOHTO_ITEMS = (v: JohtoVer): Content[] => [
  c('item', 'visit', '포켓기어', '연두마을 (엄마)', '29번도로'),
  c('item', 'visit', '비전머신 플래시', '모다피의탑 꼭대기', '모다피의탑'),
  c('item', 'visit', '물뿌리개', '금빛시티 꽃집', '35번도로', '꼭두를 이긴 뒤'),
  c('item', 'visit', '라디오 카드', '금빛시티 라디오탑 퀴즈', '35번도로'),
  c('item', 'visit', '비전약', '진청시티 약국', '41번도로'),
  c('item', 'gimmick', '은빛날개', v === 'hgss' ? '버전마다 다름' : '버전마다 다름', '6번도로'), // 확인필요 (장소)
  c('item', 'gimmick', '무지개날개', '버전마다 다름', '42번도로'), // 확인필요 (장소)
  c('item', 'gimmick', '자석열차 패스', '노랑시티 (삐삐 인형 전달)', '5번도로'),
  c('item', 'gimmick', 'GS볼', '이벤트', '너도밤나무숲', '세레비 이벤트'),
]
const JOHTO_GIFTS = (v: JohtoVer): Content[] => [
  get(c('gift', 'visit', '치코리타 / 브케인 / 리아코', '연두마을 공박사', '29번도로'), 'starters', 'gift', { chikorita: 5, cyndaquil: 5, totodile: 5 }, { pick: true }),
  get(c('gift', 'visit', '토게피 알', '도라지시티 포켓몬센터 (공박사 조수)', '31번도로'), 'togepi-egg', 'gift', { togepi: v === 'hgss' ? 1 : 5 }),
  get(c('gift', 'visit', '이브이', '금빛시티 빌', '34번도로'), 'eevee', 'gift', { eevee: v === 'hgss' ? 5 : 20 }),
  get(c('gift', 'gimmick', '배루키', '절구산 가라테왕', '절구산', '가라테왕을 이기면'), 'tyrogue', 'gift', { tyrogue: 10 }),
  get(c('gift', 'visit', '단단지', '진청시티 마니아', '41번도로', '맡겼다가 돌려받는 포켓몬'), 'shuckle', 'gift', { shuckle: v === 'hgss' ? 20 : 15 }), // 확인필요
  ...(v !== 'gs' ? [get(c('gift', 'gimmick', '미뇽', '용의 굴 장로', '용의 굴', '장로의 질문에 답한 뒤'), 'dratini', 'gift', { dratini: 15 })] : []),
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
    : []), // 확인필요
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
          c('gift', 'gimmick', '호연 스타팅 포켓몬', '노랑시티 (성호)', '5번도로', '엔딩 후'),
          'hoenn-starters',
          'gift',
          { treecko: 5, torchic: 5, mudkip: 5 },
          { pick: true, cond: { league: true } },
        ), // 확인필요
        c('gift', 'special', '포켓워커 포켓몬', '포켓워커 코스', '29번도로'),
      ]
    : []),
]
const JOHTO_SPECIAL: Content[] = [
  get(c('special', 'gimmick', '꼬지모', '36번도로', '36번도로', '물뿌리개 필요'), 'sudowoodo', 'battle', { sudowoodo: 20 }),
  get(c('special', 'gimmick', '빨간 갸라도스', '분노의호수', '분노의호수'), 'red-gyarados', 'battle', { gyarados: 30 }),
  get(c('special', 'visit', '라프라스 (금요일)', '연결동굴 B2F', '연결동굴 B2F', '금요일에만'), 'lapras', 'battle', { lapras: 20 }, { cond: { weekday: 5 } }),
  get(c('special', 'gimmick', '잠만보', '11번도로 디그다의 굴 앞', '11번도로', '라디오 포켓몬 피리 채널'), 'snorlax', 'battle', { snorlax: 50 }),
  get(c('special', 'visit', '찌리리공 함정', '로켓단 아지트', '42번도로'), 'voltorb-trap', 'battle', { voltorb: 23 }),
]
const JOHTO_LEGENDS = (v: JohtoVer): Content[] => [
  get(c('legend', 'special', '라이코·앤테이', '성도 각지 (배회)', '불탄탑', '불탄탑에서 깨어난 뒤 떠돌아다님'), 'beasts', 'roam', { raikou: 40, entei: 40 }),
  get(
    c(
      'legend',
      v === 'gs' ? 'special' : 'gimmick',
      '스이쿤',
      v === 'gs' ? '성도 각지 (배회)' : v === 'c' ? '방울탑' : '25번도로',
      v === 'gs' ? '불탄탑' : v === 'c' ? '방울탑' : '25번도로',
      v === 'c' ? '스이쿤 추적 끝에 방울탑' : v === 'hgss' ? '엔딩 후 미나키와 함께' : '불탄탑에서 깨어난 뒤 떠돌아다님',
    ),
    'suicune',
    v === 'gs' ? 'roam' : 'battle',
    { suicune: 40 },
  ),
  get(c('legend', 'gimmick', '루기아', '소용돌이섬 가장 깊은 곳', '소용돌이섬', '은빛날개 필요'), 'lugia', 'battle', { lugia: v === 'gs' ? 40 : v === 'c' ? 60 : 45 }),
  get(c('legend', 'gimmick', '칠색조', '방울탑 꼭대기', '방울탑', '무지개날개 필요'), 'ho-oh', 'battle', { 'ho-oh': v === 'gs' ? 40 : v === 'c' ? 60 : 45 }),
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
          c('legend', 'gimmick', '그란돈 / 가이오가', '숨겨진 탑', '47번도로', '하트골드는 쪽빛구슬로 가이오가, 소울실버는 주홍구슬로 그란돈'),
          'weather-duo',
          'battle',
          { groudon: 50, kyogre: 50 },
          { cond: { badges: 16 } },
        ), // 확인필요
        get(c('legend', 'gimmick', '레쿠쟈', '숨겨진 탑', '47번도로', '그란돈·가이오가를 데려가면'), 'rayquaza', 'battle', { rayquaza: 50 }, { cond: { caught: ['groudon', 'kyogre'] } }), // 확인필요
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
  c('minigame', 'special', '벌레잡기대회', '자연공원', '자연공원', '화·목·토요일'),
  ...(v !== 'hgss' ? [c('minigame', 'special', '게임코너 (슬롯·카드)', '금빛시티', '35번도로')] : []),
  ...(v === 'hgss'
    ? [
        c('minigame', 'special', '포켓슬론', '포켓슬론 돔', '35번도로'),
        c('minigame', 'special', '볼 장식 (볼실)', '금빛시티', '34번도로'), // 확인필요
      ]
    : []),
]

// ======================= 호연 =======================
type HoennVer = 'rs' | 'e'
const HOENN_GYMS = (v: HoennVer): Content[] => [
  c('gym', 'special', '1번째 체육관', '금탄시티', '104번도로', '바위 타입'), // 확인필요 (도시 이름·관장 이름)
  c('gym', 'special', '2번째 체육관', '무로마을', '106번수로', '격투 타입 · 어두운 체육관'), // 확인필요
  c('gym', 'special', '3번째 체육관', '보라시티', '110번도로', '전기 타입 · 스위치 퍼즐'), // 확인필요
  c('gym', 'special', '4번째 체육관', '용암마을', '울퉁불퉁산길', '불꽃 타입'), // 확인필요
  c('gym', 'special', '5번째 체육관', '등화시티', '102번도로', '노말 타입 · 아버지'), // 확인필요
  c('gym', 'special', '6번째 체육관', '검방울시티', '119번도로', '비행 타입'), // 확인필요
  c('gym', 'special', '7번째 체육관', '이끼시티', '124번수로', '에스퍼 타입 · 더블배틀'), // 확인필요
  c('gym', 'special', '8번째 체육관', '루네시티', '126번수로', v === 'e' ? '물 타입 · 미끄러지는 얼음 바닥' : '물 타입'), // 확인필요
]
const HOENN_STORY = (v: HoennVer): Content[] => [
  c('event', 'visit', '오다마키 박사 구출', '101번도로', '101번도로', '스타팅 포켓몬'),
  c('event', 'visit', '등화숲 데봉 직원', '등화숲', '등화숲'),
  c('event', 'gimmick', '금잔터널 데봉 부품', '금잔터널', '금잔터널', '도둑맞은 부품 되찾기'),
  c('event', 'visit', '바위 동굴 성호에게 편지', '바위 동굴', '바위 동굴'),
  c('event', 'visit', '바다의 과학박물관', '잿빛시티', '109번수로'),
  c('event', 'gimmick', '굴뚝산 정상', '굴뚝산', '112번도로', '로프웨이 · 운석'), // 확인필요
  c('event', 'gimmick', '송화산 구슬', '송화산 정상', '송화산'),
  c('event', 'gimmick', '아쿠아단·마그마단 아지트', '해송시티 근처', '121번도로'), // 확인필요
  c('event', 'gimmick', '이끼 우주 센터 습격', '이끼 우주 센터', '124번수로'),
  c('event', 'gimmick', '해저 동굴', '해저 동굴', '해저 동굴', '다이빙 · 바위 퍼즐'),
  c('event', 'gimmick', '하늘기둥 레쿠쟈 깨우기', '하늘기둥', '하늘기둥'),
  c('event', 'gimmick', '버려진배 열쇠', '버려진배', '버려진배', '다이빙 · 방 열쇠 찾기'),
  c('event', 'gimmick', '뉴보라 발전기', '뉴보라', '뉴보라', '열쇠 필요'),
  c('event', 'gimmick', '점자 수수께끼 (고시의 석실)', '134번수로 해저', '134번수로', '레지 세 마리의 봉인'),
  c('event', 'special', '비밀기지', '호연 각지', '111번도로', '비밀의힘으로 기지 만들기'),
  ...(v === 'e'
    ? [
        c('event', 'gimmick', '환영탑', '111번도로 사막', '환영탑'),
        c('event', 'visit', '사막의 지하도', '114번도로 근처', '사막의 지하도'),
        c('event', 'visit', '아틀리에의 구멍', '배틀프런티어', '아틀리에의 구멍'),
        c('event', 'special', '남쪽의 외딴섬 · 배꼽 바위 · 탄생의 섬 · 머나먼고도', '이벤트', '챔피언로드', '배포 이벤트 전용'),
      ]
    : []),
]
const HOENN_ITEMS: Content[] = [
  c('item', 'visit', '달리기 신발', '미로마을 근처', '102번도로'), // 확인필요
  c('item', 'visit', '비전머신 플래시', '바위 동굴 입구', '바위 동굴'),
  c('item', 'visit', '데봉스코프', '120번도로', '120번도로'),
  c('item', 'visit', '고글', '111번도로 사막 입구', '111번도로'), // 확인필요
  c('item', 'visit', '포켓내비', '금탄시티 데봉', '104번도로'), // 확인필요
]
const HOENN_GIFTS = (v: HoennVer): Content[] => [
  get(c('gift', 'visit', '나무지기 / 아차모 / 물짱이', '101번도로', '101번도로'), 'starters', 'gift', { treecko: 5, torchic: 5, mudkip: 5 }, { pick: true }),
  get(c('gift', 'visit', '마자 알', '용암마을 할머니', '울퉁불퉁산길'), 'wynaut-egg', 'gift', { wynaut: 5 }),
  get(c('gift', 'visit', '캐스퐁', '119번도로 날씨연구소', '119번도로', '연구소를 구한 뒤'), 'castform', 'gift', { castform: 25 }),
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
          c('gift', 'gimmick', '성도 스타팅 포켓몬', '오다마키 박사 연구소', '101번도로', '엔딩 후 호연도감 완성'),
          'johto-starters',
          'gift',
          { chikorita: 5, cyndaquil: 5, totodile: 5 },
          { pick: true, ...MYTH },
        ),
      ]
    : []),
]
const HOENN_FOSSILS: Content[] = [
  get(c('fossil', 'gimmick', '뿌리화석 / 발톱화석', '111번도로 사막', '111번도로', '고글 필요 · 둘 중 하나'), 'desert-fossil', 'fossil', fossils(20, { lileep: 'root-fossil', anorith: 'claw-fossil' }), { pick: true }),
  get(c('fossil', 'visit', '화석 복원', '금탄시티 데봉', '104번도로'), 'restore', 'restore', fossils(20, { lileep: 'root-fossil', anorith: 'claw-fossil' })), // 확인필요
]
const HOENN_SPECIAL: Content[] = [
  get(c('special', 'gimmick', '켈리몬', '119·120번도로', '120번도로', '데봉스코프 필요'), 'kecleon', 'battle', { kecleon: 30 }),
  c('special', 'gimmick', '빈티나', '119번도로 물가의 정해진 칸', '119번도로', '119번도로 (수상)에서 낮은 확률로 나타남'),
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
    v === 'rs' ? {} : { cond: { league: true } },
  ),
  get(c('legend', 'gimmick', '레쿠쟈', '하늘기둥 꼭대기', '하늘기둥', '마하자전거로 금 간 바닥 통과'), 'rayquaza', 'battle', { rayquaza: 70 }),
  get(c('legend', 'gimmick', '레지락', '사막유적', '111번도로', '점자 수수께끼'), 'regirock', 'battle', { regirock: 40 }, { cond: { caught: ['relicanth', 'wailord'] } }),
  get(c('legend', 'gimmick', '레지아이스', '작은 섬 옆굴', '105번수로', '점자 수수께끼'), 'regice', 'battle', { regice: 40 }, { cond: { caught: ['relicanth', 'wailord'] } }),
  get(c('legend', 'gimmick', '레지스틸', '고대의 무덤', '120번도로', '점자 수수께끼'), 'registeel', 'battle', { registeel: 40 }, { cond: { caught: ['relicanth', 'wailord'] } }),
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
  c('minigame', 'special', '포켓몬 콘테스트', '호연 각지의 콘테스트 회장', '117번도로'), // 확인필요
  c('minigame', 'special', '게임코너', '보라시티', '110번도로'), // 확인필요
  c('minigame', 'special', '나무열매 블렌더 (포록)', '호연 각지', '117번도로'), // 확인필요
  ...(v === 'e' ? [c('minigame', 'special', '트레이너 힐', '호연 각지', '챔피언로드')] : []), // 확인필요
]
const FRONTIER_EM: Content[] = [
  tower(c('facility', 'special', '배틀타워', '배틀프런티어', '챔피언로드')),
  c('facility', 'special', '배틀돔', '배틀프런티어', '챔피언로드', '토너먼트'), // 확인필요
  c('facility', 'special', '배틀팰리스', '배틀프런티어', '챔피언로드', '포켓몬이 성격대로 스스로 싸움'), // 확인필요
  c('facility', 'special', '배틀아레나', '배틀프런티어', '챔피언로드', '3턴 판정승부'), // 확인필요
  c('facility', 'special', '배틀팩토리', '배틀프런티어', '챔피언로드', '빌린 포켓몬으로 싸우고 교환'),
  c('facility', 'special', '배틀튜브', '배틀프런티어', '챔피언로드', '세 갈래 길'), // 확인필요 (Battle Pike)
  c('facility', 'special', '배틀피라미드', '배틀프런티어', '챔피언로드', '도구 없이 층 탐험'), // 확인필요
  c('facility', 'special', '배틀텐트', '호연 각지 3곳', '110번도로', '배틀프런티어 축소판'), // 확인필요
]

// ======================= 신오 =======================
type SinnohVer = 'dp' | 'pt' | 'bdsp'
const SINNOH_GYMS: Content[] = [
  c('gym', 'special', '1번째 체육관', '무쇠시티', '무쇠게이트', '바위 타입'),
  c('gym', 'special', '2번째 체육관', '영원시티', '영원의숲', '풀 타입'),
  c('gym', 'special', '3번째 체육관', '장막시티', '215번도로', '격투 타입'), // 확인필요 (도시 이름)
  c('gym', 'special', '4번째 체육관', '들판시티', '212번도로', '물 타입'), // 확인필요
  c('gym', 'special', '5번째 체육관', '연고시티', '208번도로', '고스트 타입'), // 확인필요
  c('gym', 'special', '6번째 체육관', '미오시티', '218번도로', '강철 타입'), // 확인필요
  c('gym', 'special', '7번째 체육관', '선단시티', '217번도로', '얼음 타입'), // 확인필요
  c('gym', 'special', '8번째 체육관', '물가시티', '222번도로', '전기 타입'), // 확인필요
]
const SINNOH_STORY = (v: SinnohVer): Content[] => [
  c('event', 'visit', '진실호수 가방', '201번도로', '201번도로', '스타팅 포켓몬'),
  c('event', 'gimmick', '골짜기 발전소 갤럭시단', '골짜기 발전소', '골짜기 발전소', '작업실 열쇠'),
  c('event', 'visit', '영원의숲 동행', '영원의숲', '영원의숲'),
  c('event', 'gimmick', '갤럭시단 영원시티 빌딩', '영원시티', '영원의숲'),
  c('event', 'gimmick', '갤럭시단 창고', '213번도로 근처', '213번도로'), // 확인필요
  c('event', 'gimmick', '호수 습격', '입지호수 · 예지호수 · 진실호수', '입지호수'),
  c('event', 'gimmick', '갤럭시단 아지트', '장막시티', '215번도로', '워프 패널'), // 확인필요
  c('event', 'gimmick', '창기둥', '천관산 정상', '천관산'),
  c('event', 'visit', '강철섬 동행', '강철섬', '강철섬', '겐과 동행'),
  c('event', 'gimmick', '숲의 양옥집', '숲의 양옥집', '숲의 양옥집', '밤의 텔레비전'),
  { ...c('event', 'special', v === 'bdsp' ? '그랜드 지하통로' : '지하통로', '신오 지하', '203번도로', '광석 캐기 (조각·진화의돌·화석) · 비밀기지는 준비 중'), dig: true },
  ...(v === 'pt' ? [c('event', 'gimmick', '깨어진 세계', '천관산 아래', '천관산', '중력이 뒤틀린 퍼즐')] : []),
]
const SINNOH_ITEMS: Content[] = [
  c('item', 'visit', '포켓치', '축복시티', '203번도로'), // 확인필요 (도시 이름)
  c('item', 'visit', '비전머신 안개제거', '210번도로 근처', '210번도로'), // 확인필요
  c('item', 'visit', '시크릿포션', '들판시티 근처', '210번도로', '고라파덕 무리 통과'), // 확인필요
  c('item', 'visit', '비전머신 바위오르기', '217번도로', '217번도로'), // 확인필요
]
const SINNOH_GIFTS = (v: SinnohVer): Content[] => [
  get(c('gift', 'visit', '모부기 / 불꽃숭이 / 팽도리', '201번도로', '201번도로'), 'starters', 'gift', { turtwig: 5, chimchar: 5, piplup: 5 }, { pick: true }),
  get(c('gift', 'visit', '토게피 알', '영원시티 (시로나)', '영원의숲'), 'togepi-egg', 'gift', { togepi: 1 }), // 확인필요
  get(c('gift', 'visit', '이브이', '연고시티', '208번도로'), 'eevee', 'gift', { eevee: v === 'pt' ? 20 : 5 }), // 확인필요
  get(c('gift', 'visit', '리오르 알', '강철섬 (겐)', '강철섬'), 'riolu-egg', 'gift', { riolu: 1 }),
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
  c('special', 'gimmick', '꿀나무 포켓몬', '신오 각지의 꿀나무', '205번도로', '달콤한꿀을 바르고 기다림'),
  c('special', 'gimmick', '대습초원 매일 바뀌는 포켓몬', '대습초원', '대습초원'),
  c('special', 'visit', '안농', '신수유적', '신수유적'),
  ...(v !== 'bdsp'
    ? [
        c('special', 'gimmick', '포켓몬 레이더 연쇄', '신오 각지', '201번도로', '전국도감 이후'),
        c('special', 'gimmick', 'GBA 카트리지 포켓몬 (듀얼 슬롯)', '신오 각지', '201번도로'),
      ]
    : []),
]
const SINNOH_LEGENDS = (v: SinnohVer): Content[] => [
  v === 'pt'
    ? get(c('legend', 'gimmick', '기라티나', '깨어진 세계', '천관산'), 'giratina', 'battle', { 'giratina-altered': 47 })
    : get(c('legend', 'gimmick', '디아루가 / 펄기아', '창기둥', '천관산'), 'time-space', 'battle', { dialga: 47, palkia: 47 }),
  ...(v === 'pt'
    ? [get(c('legend', 'gimmick', '디아루가·펄기아', '창기둥', '천관산', '엔딩 후'), 'time-space', 'battle', { dialga: 70, palkia: 70 }, { cond: { league: true } })]
    : []),
  get(c('legend', 'visit', '유크시', '예지호수 동굴', '예지호수'), 'uxie', 'battle', { uxie: 50 }),
  get(c('legend', 'special', '엠라이트', '신오 각지 (배회)', '진실호수'), 'mesprit', 'roam', { mesprit: 50 }),
  get(c('legend', 'visit', '아그놈', '입지호수 동굴', '입지호수'), 'azelf', 'battle', { azelf: 50 }),
  get(c('legend', 'gimmick', '히드런', '하드마운틴 깊은 곳', '하드마운틴', '엔딩 후'), 'heatran', 'battle', { heatran: v === 'pt' ? 50 : 70 }, { cond: { league: true } }),
  get(
    c('legend', 'gimmick', '레지기가스', '선단신전', '선단신전', '레지락·레지아이스·레지스틸 필요'),
    'regigigas',
    'battle',
    { regigigas: v === 'pt' ? 1 : 70 },
    { cond: { caught: ['regirock', 'regice', 'registeel'] } },
  ),
  get(c('legend', 'special', '크레세리아', '만월섬 → 배회', '218번도로', '엔딩 후'), 'cresselia', 'roam', { cresselia: 50 }, { cond: { league: true } }), // 확인필요 (섬 이름)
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
        ), // 확인필요
        get(
          c('legend', 'special', '전설의 새 세 마리 (배회)', '신오 각지', '챔피언로드', '엔딩 후 오박사'),
          'birds',
          'roam',
          { articuno: 60, zapdos: 60, moltres: 60 },
          { cond: { league: true } },
        ),
        c('legend', 'gimmick', '라이코·앤테이·스이쿤', '신오 각지', '챔피언로드', '엔딩 후 미나키'), // 확인필요 (원작 플라티나에 있는지)
      ]
    : []),
  ...(v === 'bdsp' ? [c('legend', 'special', '전설 포켓몬 공원 (Ramanas Park)', '그랜드 지하통로', '챔피언로드', '엔딩 후 · 판으로 소환')] : []), // 확인필요 (공원 이름)
]
const SINNOH_MINIGAMES: Content[] = [
  c('minigame', 'special', '포켓몬 콘테스트', '연고시티 콘테스트 회장', '208번도로'), // 확인필요
  c('minigame', 'special', '대습초원 사파리', '대습초원', '대습초원'),
  c('minigame', 'special', '게임코너', '장막시티', '215번도로'), // 확인필요
  c('minigame', 'special', '포핀 만들기', '연고시티', '208번도로'), // 확인필요
  c('minigame', 'special', '포켓몬 친구 광장', '연고시티 근처', '209번도로'), // 확인필요
]

// 하트골드·소울실버 / 플라티나 배틀프런티어
const FRONTIER_GEN4 = (gate: string): Content[] => [
  tower(c('facility', 'special', '배틀타워', '배틀프런티어', gate)),
  c('facility', 'special', '배틀팩토리', '배틀프런티어', gate, '빌린 포켓몬으로 싸우고 교환'),
  c('facility', 'special', '배틀아케이드', '배틀프런티어', gate, '룰렛 효과 속 배틀'),
  c('facility', 'special', '배틀캐슬', '배틀프런티어', gate, '캐슬포인트로 회복·정보'),
  c('facility', 'special', '배틀스테이지', '배틀프런티어', gate, '포켓몬 한 마리로 타입별 연승'), // 확인필요 (Battle Hall)
]

// 브릴리언트 다이아몬드·샤이닝 펄 스테이지 목록(stages.ts SINNOH)은 이름이 조금 다르고 없는 장소가 있음 → 가까운 스테이지로
const BDSP_GATE: Record<string, string> = {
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
    ...HOENN_FOSSILS,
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
    ...HOENN_FOSSILS,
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
    ...SINNOH_GYMS,
    ...SINNOH_STORY('dp'),
    ...SINNOH_ITEMS,
    ...SINNOH_GIFTS('dp'),
    ...SINNOH_FOSSILS,
    ...SINNOH_SPECIAL('dp'),
    ...SINNOH_LEGENDS('dp'),
    tower(c('facility', 'special', '배틀타워', '배틀에리어', '225번도로', '엔딩 후 연승')), // 확인필요 (Fight Area)
    ...SINNOH_MINIGAMES,
  ],
  'sinnoh-pt': [
    ...SINNOH_GYMS,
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
    c('facility', 'special', 'PWT (포켓몬 월드 토너먼트)', '물풍경시티', '6번도로'), // 확인필요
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
    ...SINNOH_GYMS,
    ...SINNOH_STORY('bdsp'),
    ...SINNOH_ITEMS,
    ...SINNOH_GIFTS('bdsp'),
    ...SINNOH_FOSSILS,
    ...SINNOH_SPECIAL('bdsp'),
    ...SINNOH_LEGENDS('bdsp'),
    tower(c('facility', 'special', '배틀타워', '배틀에리어', '225번도로')), // 확인필요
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

/** 얻은 기록의 key (난이도별 진행도 obtained 에 저장) */
export const obtainKey = (regionKey: string, id: string, mon: string) => `${regionKey}:${id}:${mon}`

function buildContents(regionKey: string): Content[] {
  // 출현 데이터가 있어 플레이할 수 있는 지방에서만 포켓몬·배틀타워·지하통로를 이용할 수 있음
  const playable = !!REGIONS.find((r) => r.key === regionKey)?.stages.some((s) => !!s.encounters)
  const base = (CONTENTS[regionKey] ?? []).map((ct) => (playable && (ct.get || ct.tower || ct.dig) ? { ...ct, ready: true } : ct))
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
