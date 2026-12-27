<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { FIELD_ENCOUNTER_KO, findStage, REGIONS, stageWeather, stageWeathers, type Region, type Stage } from '../data/stages'
import { townsOf, type Town } from '../data/towns'
import { FIELD_MOVE_KO } from '../data/fieldGates'
import { needMoveText, rideFor, RIDES } from '../data/rides'
import { DIFFICULTIES, WEATHER_LABELS, type Difficulty } from '../core/battle'
import { runLabel, TOWN_TRIP_MS, useGameStore } from '../stores/game'
import { useStageViewStore } from '../stores/stageView'
import StageDetail from './StageDetail.vue'
import LeagueDialog from './LeagueDialog.vue'
import GymDialog from './GymDialog.vue'
import ContentDialog from './ContentDialog.vue'
import TowerDialog from './TowerDialog.vue'
import StoryDialog from './StoryDialog.vue'
import { GET_LABEL } from '../data/special'
import { dexData } from '../data/dex'
import { toast } from './toast'
import { badgeId, badgeWord, gymIndexOfContent, gymsOf, gymWord, requiredGyms } from '../data/gyms'
import PokeSprite from './PokeSprite.vue'
import { CONTENT_KIND_LABEL, CONTENT_KINDS, CONTENT_NEED_LABEL, contentQuest, contentsOf, type Content } from '../data/contents'

const view = useStageViewStore()
const game = useGameStore()

/** 지방의 콘텐츠 (필드가 아닌 곳: 기술 가르침·배틀시설·전설 퀘스트 등) */
const contents = computed(() => contentsOf(view.region.key))
/** 종류별로 묶음 (CONTENT_KINDS 순) */
const contentGroups = computed(() =>
  CONTENT_KINDS.map((kind) => {
    const items = contents.value.filter((ct) => ct.kind === kind)
    // 완료 기록이 남는 항목만 셈 (경품·복원·몇 번이든 나오는 것, 안내용 제외)
    const marks = items.map(contentMark).filter((m) => m != null)
    return { kind, items, done: marks.filter(Boolean).length, all: marks.length }
  }).filter((g) => g.items.length),
)
/** 콘텐츠를 끝냈는지 (끝이 없거나 아직 준비 중인 항목은 null) */
function contentMark(ct: Content): boolean | null {
  const region = view.region
  const gym = gymIdx(region, ct)
  if (gym >= 0) return hasGymBadge(region, gym)
  if (ct.gift) return game.hasKeyItem(ct.gift.item)
  if (!ct.ready) return null
  if (ct.quest || ct.from) return game.contentDone(region.key, ct)
  if (!ct.get || ct.get.repeat || ct.get.how === 'prize' || ct.get.how === 'restore') return null
  return game.contentDone(region.key, ct)
}
/** 이동에 필요한데 없는 것 (비전 기술 이름, 알로라지방·레츠고는 포켓라이드·비술 이름) */
const missingLabel = (stageId: string): string =>
  game
    .fieldMissing(stageId)
    .map((mv) => {
      const ride = rideFor(view.region.key, mv)
      return ride ? RIDES[ride].ko : FIELD_MOVE_KO[mv]
    })
    .join('·')
/** 날씨 표시 설명 (낮·밤이 다르면 나눠서) */
const weatherTitle = (stageId: string): string => {
  const [day, night] = [stageWeather(stageId, 'day'), stageWeather(stageId, 'night')]
  if (day === night) return '이곳에서는 항상 이 날씨로 전투합니다'
  return `이곳의 날씨 — 낮: ${day ? WEATHER_LABELS[day] : '맑음'} / 밤: ${night ? WEATHER_LABELS[night] : '맑음'}`
}
const contentOpen = (ct: Content) => game.stageVisited(view.region.key, ct.gate)
const showStages = ref(false)

/** 스테이지 목록 + 사이사이의 마을 */
type Row = { type: 'stage'; stage: Stage } | { type: 'town'; town: Town }
const rows = computed<Row[]>(() => {
  const region = view.region
  const towns = townsOf(region)
  const out: Row[] = []
  region.stages.forEach((stage, i) => {
    for (const town of towns) if (town.at === i) out.push({ type: 'town', town })
    out.push({ type: 'stage', stage })
  })
  for (const town of towns) if (town.at >= region.stages.length) out.push({ type: 'town', town })
  return out
})
/** 펼친 마을 */
const openTown = ref<string | null>(null)
watch(
  () => view.regionId,
  () => (openTown.value = null),
)
/** 이 마을에 가는 중 (남은 초) */
const now = ref(Date.now())
const clock = setInterval(() => (now.value = Date.now()), 250)
onUnmounted(() => clearInterval(clock))
const goingTo = (town: Town) =>
  game.townVisit?.region === view.region.id && game.townVisit.town === town.name && !game.townVisit.arrived
const townLeft = computed(() => (game.townVisit ? Math.max(0, Math.ceil((game.townVisit.arriveAt - now.value) / 1000)) : 0))
const inTown = (town: Town) =>
  game.townVisit?.region === view.region.id && game.townVisit.town === town.name && game.townVisit.arrived
function goTown(town: Town) {
  if (game.league && !confirm(`${runLabel(game.league)} 도전 중입니다. 마을에 가면 도전 기록이 초기화됩니다. 갈까요?`)) return
  game.goTown(view.region.id, town.name)
}

/** 정복한 스테이지 수: 클리어 + 도감 완성 (출현 정보가 없는 스테이지는 클리어만) */
function conquered(region: Region) {
  return region.stages.filter((st) => game.stageDone(st, region) && game.stageDexDone(st) !== false).length
}

/** 난이도 탭: 난이도마다 진행도가 따로 (도감·파티·가방은 공용) */
const diffInfo = computed(() => DIFFICULTIES.find((d) => d.id === game.difficulty)!)
function pickDifficulty(d: Difficulty) {
  if (d === game.difficulty || game.faint) return
  if (game.league && !confirm(`${runLabel(game.league)} 도전 중입니다. 난이도를 바꾸면 도전 기록이 초기화됩니다. 바꿀까요?`)) return
  if (!game.setDifficulty(d)) return
  showStages.value = false
  view.selectRegion(findStage(game.currentStageId)?.region.id ?? 1)
}

/** 지방 카드에 보여줄 스타팅 포켓몬 (작품별) */
const KANTO_STARTERS = ['bulbasaur', 'charmander', 'squirtle']
const JOHTO_STARTERS = ['chikorita', 'cyndaquil', 'totodile']
const HOENN_STARTERS = ['treecko', 'torchic', 'mudkip']
const SINNOH_STARTERS = ['turtwig', 'chimchar', 'piplup']
const UNOVA_STARTERS = ['snivy', 'tepig', 'oshawott']
const ALOLA_STARTERS = ['rowlet', 'litten', 'popplio']
const STARTERS: Record<string, string[]> = {
  'kanto-rby': KANTO_STARTERS,
  'johto-gs': JOHTO_STARTERS,
  'johto-c': JOHTO_STARTERS,
  'hoenn-rs': HOENN_STARTERS,
  'hoenn-e': HOENN_STARTERS,
  'kanto-frlg': KANTO_STARTERS,
  'sinnoh-dp': SINNOH_STARTERS,
  'sinnoh-pt': SINNOH_STARTERS,
  'johto-hgss': JOHTO_STARTERS,
  'unova-bw': UNOVA_STARTERS,
  'unova-b2w2': UNOVA_STARTERS,
  'kalos-xy': ['chespin', 'fennekin', 'froakie'],
  'hoenn-oras': HOENN_STARTERS,
  'alola-sm': ALOLA_STARTERS,
  'alola-usum': ALOLA_STARTERS,
  'kanto-lgpe': ['pikachu-starter', 'eevee-starter'],
  'galar-swsh': ['grookey', 'scorbunny', 'sobble'],
  'sinnoh-bdsp': SINNOH_STARTERS,
  'paldea-sv': ['sprigatito', 'fuecoco', 'quaxly'],
  hisui: ['rowlet', 'cyndaquil', 'oshawott'],
}
const conqueredPct = (region: Region) => (region.stages.length ? (conquered(region) / region.stages.length) * 100 : 0)

/** 지금 진행 중인 스테이지가 있는 지방 */
const currentRegionId = computed(() => findStage(game.currentStageId)?.region.id ?? null)

/** 리그 도전 창을 띄운 (잠긴) 지방 */
const leagueFor = ref<Region | null>(null)
/** 체육관 도전 창 */
const gymFor = ref<{ region: Region; index: number } | null>(null)
/** 콘텐츠의 포켓몬(전설·선물 등) 창 / 배틀타워 창 */
const monsFor = ref<{ region: Region; id: string } | null>(null)
const towerFor = ref<Region | null>(null)
/** 스토리 이벤트·중요한 도구 창 */
const storyFor = ref<{ region: Region; id: string } | null>(null)
/** 이벤트·도구 항목의 상태 (해결했는지, 할 수 없는 이유) */
function questState(ct: Content): { done: boolean; lock: string; act: string } {
  const key = view.region.key
  const q = ct.quest!
  const done = game.questDone(key, q.id)
  return {
    done,
    lock: done ? '' : (now.value, game.questLockReason(key, q.id)),
    act: q.battle ? (done ? '재도전' : '도전') : done ? '보기' : ct.kind === 'item' ? '받기' : '진행',
  }
}
/** 콘텐츠 항목의 상태 (얻는 포켓몬이 있는 것). honey = 꿀나무에 포켓몬이 모이기까지 남은 시간 표시 */
function getState(ct: Content): { done: boolean; lock: string; roaming: boolean; honey?: string } {
  const key = view.region.key
  const done = game.contentDone(key, ct)
  const lock = done ? '' : (now.value, game.contentLockReason(key, ct.get!.id))
  const left = ct.get!.how === 'honey' && !lock ? game.honeyLeft(key) : null
  return {
    done,
    lock,
    roaming: !done && !lock && ct.get!.how === 'roam',
    ...(left != null && { honey: left ? `⏳ ${Math.ceil(left / 60_000)}분` : '흔들림!' }),
  }
}
const digLock = computed(() => (now.value, game.digLockReason(view.region.key)))
function dig() {
  const got = game.dig(view.region.key)
  if (got.length) toast(`${got.map(([id, n]) => `${dexData.value?.items[id]?.ko ?? id}${n > 1 ? ` ${n}개` : ''}`).join(', ')} 획득`)
}
/** 콘텐츠 목록의 체육관 항목 → 체육관 번호 (관장 데이터가 없으면 -1) */
const gymIdx = (region: Region, ct: Content) => gymIndexOfContent(region, ct)
const hasGymBadge = (region: Region, index: number) => {
  const g = gymsOf(region)[index]
  return !!g && game.badges.includes(badgeId(region, g))
}
/** 리그 도전에 필요한 배지 중 받은 수 / 전체 (관장 데이터가 없으면 null) */
const badgeCount = (region: Region) => {
  const list = requiredGyms(region)
  return list.length ? { have: list.filter((g) => game.badges.includes(badgeId(region, g))).length, all: list.length } : null
}

function openRegion(region: Region) {
  // 앞 지방의 리그를 제패하지 않은 지방: 리그 도전 창
  if (game.regionLocked(region)) {
    leagueFor.value = region
    return
  }
  view.selectRegion(region.id)
  showStages.value = true
}

// 지도에서 장소를 고르면 목록을 열고 해당 항목으로 스크롤
const listEl = ref<HTMLElement>()
watch(
  () => view.stageId,
  async (id) => {
    if (!id) return
    showStages.value = true
    await nextTick()
    listEl.value
      ?.querySelector<HTMLElement>(`[data-id="${id}"]`)
      ?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  },
)
</script>

<template>
  <!-- 난이도 탭 -->
  <nav class="diff-tabs" aria-label="난이도">
    <button
      v-for="d in DIFFICULTIES"
      :key="d.id"
      type="button"
      :class="['diff', d.id, { active: game.difficulty === d.id }]"
      :disabled="!!game.faint && game.difficulty !== d.id"
      :title="game.faint ? '회복 중에는 난이도를 바꿀 수 없습니다' : d.desc"
      @click="pickDifficulty(d.id)"
    >
      {{ d.label }}
    </button>
  </nav>
  <p class="diff-desc">{{ diffInfo.desc }}</p>

  <!-- 세부 스테이지 목록 -->
  <div v-if="showStages">
    <header class="header">
      <button type="button" class="back" @click="showStages = false">‹ 지방 목록</button>
      <h2 class="title">{{ view.region.id }}. {{ view.region.title }}</h2>
    </header>
    <ul ref="listEl" class="list">
      <template v-for="row in rows" :key="row.type === 'stage' ? row.stage.id : `town:${row.town.name}`">
        <!-- 마을 -->
        <li v-if="row.type === 'town'" class="stage">
          <button
            type="button"
            class="item clickable town-row"
            :class="{ selected: openTown === row.town.name, current: inTown(row.town) }"
            @click="openTown = openTown === row.town.name ? null : row.town.name"
          >
            <span class="stage-id town-icon">🏘</span>
            <span class="name">{{ row.town.name }}</span>
            <span v-if="row.town.home" class="tag fac" title="집에서 쉬면 포켓몬이 회복됩니다">집</span>
            <span v-if="row.town.center" class="tag fac center" title="포켓몬센터에서 포켓몬을 회복할 수 있습니다">센터</span>
            <span v-if="row.town.mart" class="tag fac mart" title="프렌들리숍에서 도구를 사고팔 수 있습니다">상점</span>
            <span v-if="inTown(row.town)" class="tag here">현재</span>
            <span v-if="!game.townOpen(view.region, row.town)" class="tag lock" title="앞 스테이지를 지나면 갈 수 있습니다">🔒</span>
            <span class="chevron">{{ openTown === row.town.name ? '▴' : '▾' }}</span>
          </button>
          <div v-if="openTown === row.town.name" class="town-detail">
            <p class="town-desc">
              <template v-if="row.town.home">주인공의 집이 있는 마을입니다. 집에서 쉬면 포켓몬이 회복됩니다.</template>
              <template v-else-if="row.town.center">포켓몬센터에서 회복하고, 프렌들리숍에서 도구를 사고팔 수 있습니다.</template>
              <template v-else>포켓몬센터가 없는 마을입니다.</template>
              마을에 있는 동안은 전투를 쉽니다.
            </p>
            <div v-if="goingTo(row.town)" class="town-actions">
            <button type="button" class="move" disabled>이동 중… {{ townLeft }}초</button>
            <button type="button" class="cancel" @click="game.leaveTown()">취소</button>
          </div>
          <button v-else-if="inTown(row.town)" type="button" class="move" @click="game.leaveTown()">마을을 나와 돌아가기</button>
            <button v-else-if="!game.townOpen(view.region, row.town)" type="button" class="move" disabled>🔒 앞 스테이지를 지나면 갈 수 있음</button>
            <button v-else-if="game.faint" type="button" class="move" disabled>포켓몬 회복 중…</button>
            <button v-else type="button" class="move" @click="goTown(row.town)">
              {{ game.canFly ? '공중날기로 가기' : `마을로 가기 (${TOWN_TRIP_MS / 1000}초)` }}
            </button>
          </div>
        </li>
        <li v-else :data-id="row.stage.id" class="stage">
          <button
            type="button"
            class="item clickable"
            :class="{ selected: view.stageId === row.stage.id, current: game.currentStageId === row.stage.id && !game.townVisit }"
            @click="view.toggleStage(row.stage.id)"
          >
            <span class="stage-id">{{ row.stage.id }}</span>
            <span class="name">{{ row.stage.name }}</span>
            <span v-if="row.stage.kind === 'water'" class="tag water">수상</span>
            <span v-if="stageWeathers(row.stage.id).length" class="tag weather" :title="weatherTitle(row.stage.id)">{{ stageWeathers(row.stage.id).map((w) => WEATHER_LABELS[w]).join('·') }}</span>
            <span v-if="game.currentStageId === row.stage.id && !game.townVisit" class="tag here">현재</span>
            <span v-if="game.stageDexDone(row.stage)" class="tag dex" title="출현 포켓몬을 모두 잡았습니다">도감 완성</span>
            <span v-if="game.clearedStages.includes(row.stage.id)" class="tag cleared">클리어</span>
            <span
              v-else-if="game.stageDone(row.stage, view.region)"
              class="tag cleared"
              title="출현 포켓몬이 같은 다른 버전 스테이지를 클리어해서 건너뛸 수 있습니다"
              >통과</span
            >
            <span v-if="game.postgameLocked(row.stage.id)" class="tag lock" title="이 지방의 포켓몬 리그를 제패하면 갈 수 있습니다">🔒 엔딩 후</span>
            <span v-else-if="game.waterLocked(row.stage.id)" class="tag lock" title="파도타기 포켓몬이나 이곳에서 쓸 수 있는 낚싯대 필요">🔒</span>
            <span
              v-else-if="game.methodLocked(row.stage.id)"
              class="tag lock"
              :title="`${FIELD_ENCOUNTER_KO[row.stage.method!]}를 쓸 수 있는 포켓몬을 도감에 등록하면 이동 가능`"
              >🔒 {{ FIELD_ENCOUNTER_KO[row.stage.method!] }}</span
            >
            <span
              v-else-if="game.fieldMissing(row.stage.id).length"
              class="tag lock"
              :title="needMoveText(view.region.key, game.fieldMissing(row.stage.id))"
              >🔒 {{ missingLabel(row.stage.id) }}</span
            >
            <span v-else-if="!game.clearedStages.includes(row.stage.id) && !game.stageUnlocked(row.stage.id)" class="tag lock">🔒</span>
            <span class="chevron">{{ view.stageId === row.stage.id ? '▴' : '▾' }}</span>
          </button>
          <StageDetail v-if="view.stageId === row.stage.id" :stage="row.stage" />
        </li>
      </template>
    </ul>

    <!-- 콘텐츠: 필드는 아니지만 가야 하는 곳·특별한 콘텐츠 -->
    <template v-if="contents.length">
      <h3 class="content-title">콘텐츠 <small class="muted">{{ contents.length }}</small></h3>
      <template v-for="g in contentGroups" :key="g.kind">
        <h4 class="content-kind">
          <span class="tag" :class="`kind-${g.kind}`">{{ g.kind === 'gym' ? gymWord(view.region) : CONTENT_KIND_LABEL[g.kind] }}</span>
          <small class="muted" :title="g.all ? '완료한 것 / 완료할 수 있는 것 (경품·안내·준비 중 제외)' : undefined">{{ g.all ? `완료 ${g.done}/${g.all}` : g.items.length }}</small>
        </h4>
        <ul class="list">
          <li v-for="(ct, i) in g.items" :key="i" class="item content" :class="{ locked: !contentOpen(ct) }">
            <div class="chead">
              <span class="name">{{ ct.name }}</span>
              <span class="tag" :class="`need-${ct.need}`" title="방문: 가기만 하면 됨 · 기믹: 도구·조건·퍼즐 필요 · 특수: 별도 콘텐츠">{{
                CONTENT_NEED_LABEL[ct.need]
              }}</span>
              <span v-if="!contentOpen(ct)" class="tag lock" :title="`${ct.gate}에 도착하면 열립니다`">🔒</span>
              <span v-else-if="!ct.ready && gymIdx(view.region, ct) < 0" class="tag soon">준비 중</span>
              <template v-if="gymIdx(view.region, ct) >= 0 && contentOpen(ct)">
                <span v-if="hasGymBadge(view.region, gymIdx(view.region, ct))" class="tag owned">{{ badgeWord(view.region) }}</span>
                <button type="button" class="get" @click="gymFor = { region: view.region, index: gymIdx(view.region, ct) }">도전</button>
              </template>
              <template v-if="ct.ready && ct.quest && contentOpen(ct)">
                <span v-if="questState(ct).done" class="tag owned">{{ ct.kind === 'item' ? '받음' : '완료' }}</span>
                <span v-else-if="questState(ct).lock" class="tag lock" :title="questState(ct).lock">🔒</span>
                <button type="button" class="get" :class="{ dim: !!questState(ct).lock || questState(ct).done }" @click="storyFor = { region: view.region, id: ct.quest.id }">{{ questState(ct).act }}</button>
              </template>
              <template v-if="ct.ready && ct.from && contentOpen(ct)">
                <span v-if="game.contentDone(view.region.key, ct)" class="tag owned">받음</span>
                <span v-else class="tag lock" :title="`「${contentQuest(view.region.key, ct.from)?.name}」에서 받습니다`">🔒 이벤트</span>
              </template>
              <span v-if="ct.ready && ct.wild && contentOpen(ct)" class="tag wild" title="스테이지에서 야생 포켓몬으로 나타납니다">야생</span>
              <template v-if="ct.ready && ct.get && contentOpen(ct)">
                <span v-if="getState(ct).done" class="tag owned">{{ GET_LABEL[ct.get.how].done }}</span>
                <template v-else>
                  <span v-if="getState(ct).lock" class="tag lock" :title="getState(ct).lock">🔒</span>
                  <span v-else-if="getState(ct).roaming" class="tag roam">배회 중</span>
                  <span v-else-if="getState(ct).honey" class="tag roam" title="꿀을 바른 꿀나무">{{ getState(ct).honey }}</span>
                  <button type="button" class="get" :class="{ dim: !!getState(ct).lock }" @click="monsFor = { region: view.region, id: ct.get.id }">{{ GET_LABEL[ct.get.how].act }}</button>
                </template>
              </template>
              <template v-if="ct.ready && ct.tower && contentOpen(ct)">
                <span v-if="game.towerRecord(view.region.key).best" class="tag owned" title="지금 난이도의 최고 연승 기록">최고 {{ game.towerRecord(view.region.key).best }}연승</span>
                <button type="button" class="get" @click="towerFor = view.region">도전</button>
              </template>
              <button v-if="ct.ready && ct.dig && contentOpen(ct)" type="button" class="get" :disabled="!!digLock" :title="digLock" @click="dig">캐기</button>
              <template v-if="ct.gift && contentOpen(ct)">
                <span v-if="game.hasKeyItem(ct.gift.item)" class="tag owned">받음</span>
                <button
                  v-else
                  type="button"
                  class="get"
                  :disabled="!game.canReceive(view.region.key, ct.gift)"
                  :title="game.canReceive(view.region.key, ct.gift) ? '' : `${ct.gift.town ?? ct.gift.stage}에 있어야 받을 수 있습니다`"
                  @click="game.receiveGift(view.region.key, ct.gift)"
                >
                  받기
                </button>
              </template>
            </div>
            <small class="cplace">📍 {{ ct.place }}</small>
            <small v-if="ct.desc" class="cdesc">{{ ct.desc }}</small>
            <small v-if="ct.ready && ct.dig && contentOpen(ct) && digLock" class="cdesc">⏳ {{ digLock }}</small>
          </li>
        </ul>
      </template>
    </template>
  </div>

  <!-- 지방 목록: 스타팅 포켓몬이 있는 큰 카드 -->
  <ul v-else class="list">
    <li v-for="region in REGIONS" :key="region.id">
      <!-- 조건을 만족하지 못한 히든 지방은 이름을 가림 -->
      <div v-if="!game.canEnter(region)" class="item region locked">
        <div class="starters unknown">?</div>
        <div class="rinfo">
          <div class="rhead">
            <span class="num">{{ region.id }}</span>
            <span class="rtitle">???</span>
          </div>
          <div class="tags"><span class="tag hidden">🔒 히든</span></div>
        </div>
      </div>
      <button
        v-else
        type="button"
        class="item region clickable"
        :class="{ selected: view.regionId === region.id, current: currentRegionId === region.id, sealed: game.regionLocked(region) }"
        @click="openRegion(region)"
      >
        <div class="starters">
          <PokeSprite v-for="sp in STARTERS[region.key] ?? []" :key="sp" class="starter" :species="sp" :size="52" lazy />
        </div>
        <div class="rinfo">
          <div class="rhead">
            <span class="num">{{ region.id }}</span>
            <span class="rtitle">{{ region.name }}</span>
          </div>
          <small class="ver">{{ region.version }}</small>
          <div class="tags">
            <span v-if="region.hidden" class="tag hidden">히든</span>
            <span v-if="game.regionLocked(region)" class="tag league" title="앞 지방의 포켓몬 리그를 제패해야 갈 수 있습니다">🔒 리그</span>
            <span v-if="game.leagueCleared.includes(region.key)" class="tag champ" title="이 지방의 포켓몬 리그를 제패했습니다">리그 제패</span>
            <span v-else-if="badgeCount(region)" class="tag badge" :title="`리그 도전에 필요한 ${badgeWord(region)}`">{{ badgeWord(region) }} {{ badgeCount(region)!.have }}/{{ badgeCount(region)!.all }}</span>
            <span v-if="game.regionDexDone(region)" class="tag dex" title="모든 스테이지의 출현 포켓몬을 잡았습니다">도감 완성</span>
            <span v-if="game.regionCleared(region)" class="tag cleared" title="모든 스테이지를 클리어했습니다">전부 클리어</span>
          </div>
          <div class="progress" title="정복한 스테이지 (클리어 + 도감 완성) / 전체 스테이지">
            <div class="bar"><div class="fill" :style="{ width: `${conqueredPct(region)}%` }" /></div>
            <span class="count">정복 {{ conquered(region) }}/{{ region.stages.length }}</span>
          </div>
        </div>
      </button>
    </li>
  </ul>
  <LeagueDialog v-if="leagueFor" :region="leagueFor" @close="leagueFor = null" />
  <ContentDialog v-if="monsFor" :region="monsFor.region" :id="monsFor.id" @close="monsFor = null" />
  <TowerDialog v-if="towerFor" :region="towerFor" @close="towerFor = null" />
  <StoryDialog v-if="storyFor" :region="storyFor.region" :id="storyFor.id" @close="storyFor = null" />
  <GymDialog v-if="gymFor" :region="gymFor.region" :index="gymFor.index" @close="gymFor = null" />
</template>

<style scoped>
.diff-tabs {
  display: flex;
  gap: 6px;
  margin-bottom: 6px;
}
.diff {
  flex: 1;
  padding: 8px 0;
  border: none;
  border-radius: 8px;
  background: #2a2a33;
  color: #9a9aa6;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}
.diff:disabled {
  opacity: 0.5;
  cursor: default;
}
.diff.active.easy {
  background: #2f6b3f;
  color: #fff;
}
.diff.active.normal {
  background: #8a6d00;
  color: #fff;
}
.diff.active.hard {
  background: #7a2f2f;
  color: #fff;
}
.diff-desc {
  margin: 0 0 10px;
  color: #8a8a96;
  font-size: 12px;
  line-height: 1.4;
}

.tag.here {
  background: #4a3f12;
  color: #ffcb05;
}

.tag.cleared {
  background: #2f6b3f;
  color: #fff;
}

.tag.dex {
  background: #7a2f2f;
  color: #fff;
}

.tag.league {
  background: #3a3a44;
  color: #ffcb05;
}

.tag.champ {
  background: #8a6d00;
  color: #fff;
}

.tag.badge {
  background: #4a3d6e;
  color: #fff;
}

.tag.weather {
  background: #3a4a5e;
  color: #cfe6ff;
}

.tag.lock {
  background: transparent;
}

.tag.fac {
  background: #3a3a44;
  color: #d8d8e0;
}

.tag.fac.center {
  background: #6b2a3a;
  color: #ffd0dc;
}

.tag.fac.mart {
  background: #22406b;
  color: #cfe6ff;
}

.town-row {
  background: #262b26;
}

.town-icon {
  font-size: 16px;
}

.town-detail {
  margin-top: 4px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #24242b;
}

.town-desc {
  margin: 0 0 8px;
  color: #b8b8c4;
  font-size: 12px;
  line-height: 1.5;
}

.town-detail .move {
  width: 100%;
  padding: 8px;
  border: none;
  border-radius: 6px;
  background: #ffcb05;
  color: #1e1e24;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.town-actions {
  display: flex;
  gap: 6px;
}

.town-detail .cancel {
  flex: none;
  padding: 8px 14px;
  border: none;
  border-radius: 6px;
  background: #3a3a44;
  color: #eee;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.town-detail .move:disabled {
  background: #3a3a44;
  color: #8a8a96;
  cursor: default;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stage {
  scroll-margin-top: 48px;
}

.item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: none;
  border-radius: 8px;
  background: #2a2a33;
  color: inherit;
  font: inherit;
  text-align: left;
}

.clickable {
  cursor: pointer;
}

.clickable:active {
  background: #34343f;
}

.item.selected {
  box-shadow: inset 0 0 0 2px #ffcb05;
}

/* 지금 진행 중인 지방·스테이지: 테두리 점멸 */
.item.current {
  animation: current-blink 1.2s ease-in-out infinite;
}
@keyframes current-blink {
  0%,
  100% {
    box-shadow: inset 0 0 0 2px #ffcb05;
  }
  50% {
    box-shadow: inset 0 0 0 2px rgba(255, 203, 5, 0.1);
  }
}
@media (prefers-reduced-motion: reduce) {
  .item.current {
    animation: none;
    box-shadow: inset 0 0 0 2px #ffcb05;
  }
}

.num {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #ffcb05;
  color: #1e1e24;
  font-weight: 700;
  font-size: 14px;
}

.stage-id {
  min-width: 40px;
  color: #ffcb05;
  font-weight: 700;
  font-size: 14px;
}

.ver {
  margin-left: 4px;
  font-size: 0.8em;
  opacity: 0.7;
}
.name {
  flex: 1;
  font-size: 16px;
}
/* 지방 카드: 왼쪽 스타팅 포켓몬, 오른쪽 이름·버전·태그·정복 진행도 */
.item.region {
  gap: 10px;
  padding: 10px 14px 10px 8px;
  background: linear-gradient(135deg, #30303c, #24242c);
}
.starters {
  flex: none;
  width: 116px;
  height: 64px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  border-radius: 8px;
  background: radial-gradient(ellipse at 50% 85%, rgba(255, 203, 5, 0.14), transparent 70%);
}
.starter + .starter {
  margin-left: -16px;
}
.starters.unknown {
  align-items: center;
  font-size: 28px;
  font-weight: 700;
  color: #4a4a56;
  background: #26262e;
}
.item.region.sealed .starters {
  filter: grayscale(1) brightness(0.7);
}
.rinfo {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.rhead {
  display: flex;
  align-items: center;
  gap: 8px;
}
.rhead .num {
  width: 22px;
  height: 22px;
  font-size: 12px;
}
.rtitle {
  font-size: 18px;
  font-weight: 700;
}
.rinfo .ver {
  margin-left: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.tags:empty {
  display: none;
}
.progress {
  display: flex;
  align-items: center;
  gap: 8px;
}
.bar {
  flex: 1;
  height: 5px;
  border-radius: 3px;
  background: #1a1a20;
  overflow: hidden;
}
.fill {
  height: 100%;
  background: #ffcb05;
}
.progress .count {
  font-size: 12px;
  white-space: nowrap;
}

.count,
.chevron {
  color: #8a8a96;
  font-size: 13px;
}

.tag {
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 11px;
}

.item.locked {
  color: #6a6a76;
}

.item.locked .num {
  background: #3a3a44;
  color: #8a8a96;
}

.tag.hidden {
  background: #3d2a5c;
  color: #c9a0ff;
}

.tag.water {
  background: #234a73;
  color: #a8d0ff;
}

.content-title {
  margin: 18px 0 8px;
  font-size: 15px;
}
.content-kind {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 12px 0 6px;
  font-size: 13px;
}
.muted {
  color: #8a8a96;
  font-weight: normal;
}
.tag.need-visit {
  background: #2a3a2f;
  color: #a8e0b8;
}
.tag.need-gimmick {
  background: #4a3a1e;
  color: #ffd890;
}
.tag.need-special {
  background: #3d2a5c;
  color: #d8b8ff;
}
.tag.kind-gym {
  background: #6b2f2f;
  color: #ffd0d0;
}
.tag.kind-item,
.tag.kind-gift,
.tag.kind-fossil,
.tag.kind-special,
.tag.kind-minigame {
  background: #34404c;
  color: #d0e0f0;
}
.item.content {
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
}
.chead {
  display: flex;
  align-items: center;
  gap: 8px;
}
.chead .name {
  flex: 1;
}
.cplace,
.cdesc {
  color: #8a8a96;
  font-size: 12px;
  line-height: 1.4;
}
.tag.kind-tutor {
  background: #2f4f6b;
  color: #cfe6ff;
}
.tag.kind-facility {
  background: #5c3a1e;
  color: #ffd8a8;
}
.tag.kind-event {
  background: #2f5a4a;
  color: #b8f0d8;
}
.tag.kind-legend {
  background: #4a2f6b;
  color: #e0c8ff;
}
.tag.wild {
  background: #3a4a2a;
  color: #d8ecb0;
}
.tag.soon {
  background: #3a3a44;
  color: #a0a0aa;
}
.tag.owned {
  background: #2f5a3a;
  color: #b8f0c8;
}
.chead .get {
  padding: 2px 10px;
  border: 1px solid #4a8a5a;
  border-radius: 6px;
  background: #2f5a3a;
  color: #e8fff0;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.chead .get.dim {
  border-color: #4a4a56;
  background: #2f2f38;
  color: #c8c8d0;
}
.tag.roam {
  background: #4a2f6b;
  color: #e0c8ff;
}
.chead .get:disabled {
  border-color: #3a3a44;
  background: transparent;
  color: #6a6a76;
  cursor: default;
}

/* 패널(.panel)의 padding 12px를 상쇄해 상단에 붙는 고정 헤더 */
.header {
  position: sticky;
  top: -12px;
  z-index: 1;
  margin: -12px -12px 8px;
  padding: 12px;
  background: #1e1e24;
  display: flex;
  align-items: center;
  gap: 8px;
}

.back {
  border: none;
  background: transparent;
  color: #9a9aa6;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
  padding: 4px 0;
}

.title {
  margin: 0;
  font-size: 16px;
}
</style>
