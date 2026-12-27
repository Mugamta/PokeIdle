<script setup lang="ts">
// 마을 화면 (마을에 있는 동안 전투 화면 대신 보임)
// 가는 중 → 마을 바깥(건물 배치) → 포켓몬센터(집) 안: 간호순(엄마)에게 말을 걸면 회복 / 프렌들리숍 안: 사고팔기·원격 구매
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { josa, ro } from '../core/battle'
import { contentsInTown, contentsOf, type Content } from '../data/contents'
import { gymIndexAt, gymsOf } from '../data/gyms'
import ContentDialog from './ContentDialog.vue'
import GymDialog from './GymDialog.vue'
import StoryDialog from './StoryDialog.vue'
import { giftName, isRideGift, keyItemGiftsOf, type KeyItemGift } from '../data/keyItemGifts'
import { RIDE_KIND, RIDES } from '../data/rides'
import { REMOTE_SHOP_PERK } from '../data/shop'
import { findStage, REGIONS } from '../data/stages'
import { HEAL_MS, useGameStore, type TownVisit } from '../stores/game'
import { activeTab } from './tabs'
import { toast } from './toast'

const props = defineProps<{ visit: TownVisit }>()
const game = useGameStore()

// 진행 바를 부드럽게 갱신
const now = ref(Date.now())
let raf = 0
const loop = () => {
  now.value = Date.now()
  raf = requestAnimationFrame(loop)
}
onMounted(() => (raf = requestAnimationFrame(loop)))
onUnmounted(() => cancelAnimationFrame(raf))

const left = computed(() => Math.max(0, props.visit.arriveAt - now.value))
const progress = computed(() => (props.visit.arrived || !props.visit.total ? 1 : 1 - left.value / props.visit.total))
const returnStage = computed(() => findStage(props.visit.returnTo)?.stage)
const townName = computed(() => props.visit.town || '마을')
const facilities = computed(() => game.townFacilities(props.visit.region, props.visit.town))
const region = computed(() => REGIONS.find((r) => r.id === props.visit.region))
/** 이 마을의 체육관 번호 (없으면 -1) */
const gymIndex = computed(() => (region.value ? gymIndexAt(region.value, props.visit.town) : -1))
/** 체육관 건물이 있는지 (관장 데이터가 없는 지방은 콘텐츠 목록 기준. 아직 도전할 수 없음) */
const hasGym = computed(
  () => gymIndex.value >= 0 || (!!region.value && contentsOf(region.value.key).some((c) => c.kind === 'gym' && c.place === props.visit.town)),
)
/** 체육관 도전 창을 열었는지 */
const gymOpen = ref(false)
/** 이 마을의 이벤트·도구·포켓몬 (할 수 있는 것 → 잠긴 것 → 끝낸 것) */
const todos = computed(() => {
  const r = region.value
  if (!r) return []
  // 1초마다 다시 봄 (요일·밤낮 조건)
  void second.value
  return contentsInTown(r.key, props.visit.town)
    .map((ct) => {
      const done = game.contentDone(r.key, ct)
      const lock = done ? '' : ct.quest ? game.questLockReason(r.key, ct.quest.id) : game.contentLockReason(r.key, ct.get!.id)
      return { ct, done, lock, order: done ? 2 : lock ? 1 : 0 }
    })
    .sort((a, b) => a.order - b.order)
})
const second = computed(() => Math.floor(now.value / 1000))
const todoOpen = ref<Content | null>(null)
/** 이 마을에서 중요한 도구(낚싯대·자전거)·비전머신을 주는 곳들 (원작 위치) */
const gifts = computed(() => (region.value ? keyItemGiftsOf(region.value.key).filter((g) => g.town === props.visit.town) : []))
/** 이야기 중인 곳 */
const gift = ref<KeyItemGift | null>(null)
const gotGift = ref(false)
const isBike = computed(() => gift.value?.item === 'bicycle')
const isHm = computed(() => !!gift.value?.move)
const isRideNpc = computed(() => !!gift.value && isRideGift(gift.value))
/** 포켓라이드(알로라지방)·비술(레츠고) */
const rideGift = computed(() => (gift.value && isRideGift(gift.value) ? RIDES[gift.value.item] : null))
const isSecret = computed(() => rideGift.value?.area === 'kanto-lgpe')
const owned = computed(() => !!gift.value && game.hasKeyItem(gift.value.item))
/** 선행 스테이지에 아직 도착하지 않아 받을 수 없음 */
const giftLocked = computed(() => !!gift.value && !!region.value && !game.stageVisited(region.value.key, gift.value.gate))
function receiveGift() {
  if (region.value && gift.value && game.receiveGift(region.value.key, gift.value)) gotGift.value = true
}
const giftKind = (g: KeyItemGift): Building => (g.item === 'bicycle' ? 'bikeshop' : isRideGift(g) ? 'ride' : g.move ? 'npc' : 'fisher')

const healing = computed(() => !!props.visit.healUntil)
const healProgress = computed(() =>
  props.visit.healUntil ? Math.min(1, 1 - (props.visit.healUntil - now.value) / HEAL_MS) : 0,
)
/** 회복할 게 있는지 (HP·PP·상태이상) */
const needsHeal = computed(() => game.party.some((m) => m.hp !== null || !!m.status || Object.keys(m.pp ?? {}).length > 0))
const healedOnce = ref(false)
function talkNurse() {
  if (game.healAtCenter()) healedOnce.value = true
}
function enter(room: 'center' | 'mart') {
  healedOnce.value = false
  game.enterRoom(room)
}

// ---------- 마을 바깥: 건물 배치 ----------
type Building = 'center' | 'mart' | 'home' | 'gym' | 'fisher' | 'bikeshop' | 'npc' | 'ride' | 'house'
/** 마을 이름으로 정해지는 난수 (마을마다 배치가 다르지만 항상 같음) */
function seeded(name: string) {
  let h = 2166136261
  for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}
/** 건물 자리 (왼쪽 위 x, y). 가운데 길을 사이에 두고 위·아래 줄 */
const SLOTS: [number, number][] = [
  [14, 22],
  [94, 22],
  [174, 22],
  [254, 22],
  [34, 104],
  [124, 104],
  [214, 104],
]
const layout = computed(() => {
  const rnd = seeded(townName.value)
  const list: { kind: Building; gift?: KeyItemGift }[] = []
  const push = (kind: Building) => list.push({ kind })
  const f = facilities.value
  if (f.home) push('home')
  if (f.center) push('center')
  if (f.mart) push('mart')
  if (hasGym.value) push('gym')
  for (const g of gifts.value) list.push({ kind: giftKind(g), gift: g })
  const houses = Math.min(1 + Math.floor(rnd() * 3), SLOTS.length - list.length)
  for (let i = 0; i < houses; i++) push('house')
  // 자리 섞기
  const slots = SLOTS.slice()
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[slots[i], slots[j]] = [slots[j]!, slots[i]!]
  }
  const trees = Array.from({ length: 6 }, () => [Math.floor(rnd() * 300) + 10, rnd() < 0.5 ? 8 : 170] as const)
  return { buildings: list.map((b, i) => ({ ...b, x: slots[i]![0], y: slots[i]![1] })), trees }
})
const LABEL: Record<Building, string> = { center: '포켓몬센터', mart: '프렌들리숍', home: '우리 집', gym: '체육관', fisher: '낚시꾼', bikeshop: '자전거가게', npc: '비전머신', ride: '포켓라이드', house: '' }
/** 체육관 건물의 이름 (시련 지방은 시련·큰 시련) */
const gymLabel = computed(() => {
  const r = region.value
  const g = r && gymIndex.value >= 0 ? gymsOf(r)[gymIndex.value] : undefined
  return g?.trial ? (g.captain ? '시련' : '큰 시련') : LABEL.gym
})
/** 포켓라이드·비술을 주는 곳의 이름 */
const rideLabel = computed(() => Object.entries(RIDE_KIND).find(([area]) => region.value?.key.startsWith(area))?.[1] ?? LABEL.ride)
const labelOf = (kind: Building) => (kind === 'gym' ? gymLabel.value : kind === 'ride' ? rideLabel.value : LABEL[kind])
function clickBuilding(kind: Building, g?: KeyItemGift) {
  if (kind === 'center' || kind === 'home') enter('center')
  else if (kind === 'mart') enter('mart')
  else if (kind === 'gym') {
    if (gymIndex.value >= 0) gymOpen.value = true
    else toast('이 지방의 체육관 도전은 아직 준비 중입니다')
  }
  else if (g) {
    gotGift.value = false
    gift.value = gift.value === g ? null : g
  }
}
</script>

<template>
  <div class="town">
    <!-- 가는 중 -->
    <template v-if="!visit.arrived">
      <p class="title">{{ visit.auto ? '떨어진 아이템을 사러 가는 중' : `${townName}에 가는 중` }}</p>
      <p class="desc">{{ ro(townName) }} 가는 중…</p>
      <div class="bar"><span :style="{ width: `${progress * 100}%` }" /></div>
      <p class="desc small">{{ Math.ceil(left / 1000) }}초 후 도착</p>
    </template>

    <!-- 마을 바깥 -->
    <template v-else-if="visit.room === 'out'">
      <header class="head">
        <span class="name">🏘 {{ townName }}</span>
        <button type="button" class="btn" @click="game.leaveTown()">
          떠나기<template v-if="returnStage"> → {{ visit.fly ? '공중날기 · ' : '' }}{{ returnStage.id }} {{ returnStage.name }}</template>
        </button>
      </header>
      <svg class="map" viewBox="0 0 320 190" role="img" :aria-label="`${townName} 지도`">
        <rect x="0" y="0" width="320" height="190" fill="#8fd078" />
        <!-- 길 -->
        <rect x="0" y="84" width="320" height="18" fill="#e8d7a8" />
        <rect x="150" y="0" width="18" height="190" fill="#e8d7a8" />
        <!-- 나무 -->
        <g v-for="(t, i) in layout.trees" :key="`t${i}`">
          <rect :x="t[0] - 1.5" :y="t[1] + 4" width="3" height="5" fill="#7a5230" />
          <circle :cx="t[0]" :cy="t[1]" r="6" fill="#3f9a4a" stroke="#2c6b35" stroke-width="1" />
        </g>
        <!-- 건물 -->
        <g
          v-for="(b, i) in layout.buildings"
          :key="`b${i}`"
          :transform="`translate(${b.x} ${b.y})`"
          :class="['bld', b.kind, { click: b.kind !== 'house' }]"
          @click="clickBuilding(b.kind, b.gift)"
        >
          <title v-if="b.gift">{{ b.gift.npc }} ({{ giftName(b.gift) }})</title>
          <title v-else-if="labelOf(b.kind)">{{ labelOf(b.kind) }}</title>
          <template v-if="b.kind === 'center'">
            <rect x="4" y="18" width="56" height="34" fill="#f4f1ea" stroke="#3a3a44" stroke-width="1.5" />
            <polygon points="0,20 32,4 64,20" fill="#e04848" stroke="#3a3a44" stroke-width="1.5" />
            <circle cx="32" cy="13" r="5" fill="#fff" stroke="#3a3a44" stroke-width="1" />
            <text x="32" y="15.8" text-anchor="middle" font-size="7" font-weight="900" fill="#e04848">P</text>
            <rect x="25" y="34" width="14" height="18" fill="#6fb6e0" stroke="#3a3a44" stroke-width="1.2" />
            <rect x="9" y="26" width="11" height="8" fill="#9fd4f0" stroke="#3a3a44" stroke-width="1" />
            <rect x="44" y="26" width="11" height="8" fill="#9fd4f0" stroke="#3a3a44" stroke-width="1" />
          </template>
          <template v-else-if="b.kind === 'mart'">
            <rect x="6" y="18" width="52" height="34" fill="#f4f1ea" stroke="#3a3a44" stroke-width="1.5" />
            <polygon points="2,20 32,6 62,20" fill="#3f7fd8" stroke="#3a3a44" stroke-width="1.5" />
            <rect x="18" y="9" width="28" height="7" rx="1" fill="#fff" stroke="#3a3a44" stroke-width="1" />
            <text x="32" y="14.8" text-anchor="middle" font-size="5.5" font-weight="900" fill="#3f7fd8">MART</text>
            <rect x="25" y="34" width="14" height="18" fill="#6fb6e0" stroke="#3a3a44" stroke-width="1.2" />
            <rect x="10" y="26" width="11" height="8" fill="#9fd4f0" stroke="#3a3a44" stroke-width="1" />
            <rect x="43" y="26" width="11" height="8" fill="#9fd4f0" stroke="#3a3a44" stroke-width="1" />
          </template>
          <template v-else-if="b.kind === 'gym'">
            <rect x="2" y="16" width="60" height="36" fill="#d9c8a0" stroke="#3a3a44" stroke-width="1.5" />
            <polygon points="0,18 32,6 64,18" fill="#8a6a3a" stroke="#3a3a44" stroke-width="1.5" />
            <rect x="24" y="34" width="16" height="18" fill="#5a4a3a" stroke="#3a3a44" stroke-width="1.2" />
            <text x="32" y="28" text-anchor="middle" font-size="7" font-weight="900" fill="#3a3a44">{{ gymLabel === LABEL.gym ? 'GYM' : 'TRIAL' }}</text>
          </template>
          <template v-else>
            <!-- 집 (우리 집은 지붕 색이 다름) -->
            <rect x="12" y="24" width="40" height="28" fill="#f4e7d0" stroke="#3a3a44" stroke-width="1.5" />
            <polygon
              points="8,26 32,10 56,26"
              :fill="b.kind === 'home' ? '#d85a5a' : b.kind === 'fisher' ? '#3fa0a0' : b.kind === 'bikeshop' ? '#e0a030' : b.kind === 'npc' ? '#8a5ad1' : b.kind === 'ride' ? '#e07a3a' : '#5a7fd1'"
              stroke="#3a3a44"
              stroke-width="1.5"
            />
            <rect x="17" y="31" width="10" height="8" fill="#9fd4f0" stroke="#3a3a44" stroke-width="1" />
            <rect x="34" y="36" width="10" height="16" fill="#a0703c" stroke="#3a3a44" stroke-width="1" />
            <!-- 낚시꾼의 집: 기대 세운 낚싯대 -->
            <path v-if="b.kind === 'fisher'" d="M54 52 L62 14 q5 10 1 22" stroke="#6b4a2a" stroke-width="1.6" fill="none" />
            <!-- 자전거가게: 앞에 세운 자전거 -->
            <g v-if="b.kind === 'bikeshop'" stroke="#3a3a44" stroke-width="1.2" fill="none">
              <circle cx="51" cy="48" r="4" />
              <circle cx="62" cy="48" r="4" />
              <path d="M51 48 l4 -7 h5 l2 7 M55 41 l-1 -3" />
            </g>
            <!-- 비전머신을 주는 사람: 지붕 위 디스크 -->
            <g v-if="b.kind === 'npc'">
              <circle cx="32" cy="19" r="4.5" fill="#d8d8e0" stroke="#3a3a44" stroke-width="1" />
              <circle cx="32" cy="19" r="1.3" fill="#3a3a44" />
            </g>
          </template>
          <text v-if="labelOf(b.kind)" x="32" y="62" text-anchor="middle" class="label">{{ labelOf(b.kind) }}</text>
        </g>
      </svg>
      <div v-if="gift" class="gift">
        <p class="talk">
          <template v-if="isBike">
            <template v-if="gotGift">자전거가게 주인: 자전거가 있으면 어디든 금방 갈 수 있지!</template>
            <template v-else-if="owned">자전거가게 주인: 그 자전거, 잘 타고 있나 보구나!</template>
            <template v-else-if="giftLocked">자전거가게 주인: 미안하지만 아직은 줄 수 없단다. ({{ gift.gate }}에 다녀오면 받을 수 있음)</template>
            <template v-else>자전거가게 주인: 어서 와! 이 자전거를 줄게. 타고 다니면 이동이 훨씬 빨라질 거야!</template>
          </template>
          <template v-else-if="isHm">
            <template v-if="gotGift">{{ gift.npc }}: 그 {{ giftName(gift) }}로 포켓몬에게 기술을 가르쳐 주렴. 몇 번이든 쓸 수 있단다.</template>
            <template v-else-if="owned">{{ gift.npc }}: 그 {{ giftName(gift) }}, 잘 쓰고 있니?</template>
            <template v-else-if="giftLocked">{{ gift.npc }}: 아직은 줄 수 없어. ({{ gift.gate }}에 다녀오면 받을 수 있음)</template>
            <template v-else>{{ gift.npc }}: 이걸 가져가렴. {{ giftName(gift) }}이야!</template>
          </template>
          <template v-else-if="isSecret && rideGift">
            <template v-if="gotGift">{{ gift.npc }}: 잘 배웠구나! 관동을 여행하는 동안 파트너가 언제든 도와줄 거야.</template>
            <template v-else-if="owned">{{ gift.npc }}: {{ rideGift.ko }}, 잘 쓰고 있니?</template>
            <template v-else-if="giftLocked">{{ gift.npc }}: 아직은 가르쳐 줄 수 없어. ({{ gift.gate }}에 다녀오면 배울 수 있음)</template>
            <template v-else>{{ gift.npc }}: 네 파트너에게 비술 {{ josa(rideGift.ko, '을', '를') }} 가르쳐 줄게!</template>
          </template>
          <template v-else-if="isRideNpc">
            <template v-if="gotGift">{{ gift.npc }}: 라이드기어로 언제든 불러. 알로라에서는 포켓몬을 타고 어디든 갈 수 있어!</template>
            <template v-else-if="owned">{{ gift.npc }}: 라이드 포켓몬이랑은 잘 지내고 있어?</template>
            <template v-else-if="giftLocked">{{ gift.npc }}: 아직은 등록해 줄 수 없어. ({{ gift.gate }}에 다녀오면 받을 수 있음)</template>
            <template v-else>{{ gift.npc }}: 라이드기어에 {{ giftName(gift).replace('포켓라이드 ', '') }}을 등록해 줄게!</template>
          </template>
          <template v-else>
            <template v-if="gotGift">낚시꾼: 그 {{ giftName(gift) }}로 물가에서 포켓몬을 낚아 보게나!</template>
            <template v-else-if="owned">낚시꾼: 오오, 이미 {{ giftName(gift) }}를 가지고 있구먼. 많이 낚았나?</template>
            <template v-else-if="giftLocked">낚시꾼: 자네는 아직 낚시할 때가 아닌 것 같구먼. ({{ gift.gate }}에 다녀오면 받을 수 있음)</template>
            <template v-else>낚시꾼: 자네도 낚시를 좋아하나? 그럼 이 {{ giftName(gift) }}를 주겠네!</template>
          </template>
        </p>
        <p v-if="gift.note && !owned && !gotGift" class="desc small">{{ gift.note }}</p>
        <div v-if="!gotGift && !owned && !giftLocked" class="actions">
          <button type="button" class="btn primary" @click="receiveGift">{{ isBike ? '🚲' : isHm ? '💿' : isSecret ? '✨' : isRideNpc ? '📟' : '🎣' }} {{ giftName(gift) }} {{ isSecret ? '배우기' : '받기' }}</button>
        </div>
      </div>
      <ul v-if="todos.length" class="todos" aria-label="이 마을에서 할 수 있는 일">
        <li v-for="t in todos" :key="t.ct.name">
          <button type="button" class="todo" :class="{ done: t.done, locked: !!t.lock }" :title="t.lock || t.ct.desc" @click="todoOpen = t.ct">
            {{ t.done ? '✓' : t.lock ? '🔒' : '❗' }} {{ t.ct.name }}
          </button>
        </li>
      </ul>
      <p class="hint">건물을 눌러 들어갈 수 있습니다.</p>
    </template>

    <!-- 포켓몬센터 / 집 안 -->
    <template v-else-if="visit.room === 'center'">
      <header class="head">
        <span class="name">{{ facilities.home ? `🏠 ${townName} 우리 집` : `🏥 ${townName} 포켓몬센터` }}</span>
        <button type="button" class="btn" :disabled="healing" @click="game.enterRoom('out')">나가기</button>
      </header>
      <svg class="room" viewBox="0 0 320 150" aria-hidden="true">
        <rect x="0" y="0" width="320" height="150" :fill="facilities.home ? '#e9dcc0' : '#f3e6ea'" />
        <rect x="0" y="0" width="320" height="56" :fill="facilities.home ? '#d6c49c' : '#f7d2dc'" />
        <template v-if="!facilities.home">
          <!-- 회복 기계 -->
          <rect x="196" y="44" width="56" height="34" rx="4" fill="#d8d8e0" stroke="#3a3a44" stroke-width="1.5" />
          <g v-for="i in 6" :key="i">
            <circle
              :cx="206 + ((i - 1) % 3) * 18"
              :cy="54 + Math.floor((i - 1) / 3) * 14"
              r="5"
              :class="{ blink: healing && i <= game.party.length }"
              :fill="i <= game.party.length ? '#e04848' : '#9a9aa6'"
              stroke="#3a3a44"
              stroke-width="1"
            />
          </g>
        </template>
        <template v-else>
          <!-- 식탁 -->
          <rect x="70" y="92" width="120" height="16" fill="#a0703c" stroke="#3a3a44" stroke-width="1.5" />
          <rect x="230" y="30" width="50" height="40" fill="#5a5a66" stroke="#3a3a44" stroke-width="1.5" />
          <rect x="235" y="35" width="40" height="28" fill="#7cc4e0" />
        </template>
        <!-- 간호순 / 엄마 -->
        <g class="npc" @click="talkNurse">
          <title>{{ facilities.home ? '엄마' : '간호순' }}</title>
          <circle cx="140" cy="50" r="12" fill="#ffd8c0" stroke="#3a3a44" stroke-width="1.5" />
          <template v-if="!facilities.home">
            <path d="M126 46 q14 -22 28 0 q4 14 -2 24 l-4 -16 h-16 l-4 16 q-6 -10 -2 -24z" fill="#ff8fb0" stroke="#3a3a44" stroke-width="1.2" />
            <rect x="133" y="34" width="14" height="7" rx="2" fill="#fff" stroke="#3a3a44" stroke-width="1" />
            <path d="M140 35.5 v4 M138 37.5 h4" stroke="#e04848" stroke-width="1.4" />
          </template>
          <template v-else>
            <path d="M127 48 q13 -20 26 0 l0 -6 q-13 -12 -26 0z" fill="#6b4a2a" stroke="#3a3a44" stroke-width="1.2" />
          </template>
          <rect x="128" y="62" width="24" height="24" rx="4" :fill="facilities.home ? '#e8a858' : '#fff'" stroke="#3a3a44" stroke-width="1.5" />
          <circle cx="136" cy="50" r="1.5" fill="#3a3a44" />
          <circle cx="144" cy="50" r="1.5" fill="#3a3a44" />
        </g>
        <!-- 카운터 (간호순 앞) -->
        <rect v-if="!facilities.home" x="40" y="74" width="240" height="22" fill="#e86a8a" stroke="#3a3a44" stroke-width="1.5" />
        <g v-if="healing" class="heal">
          <circle cx="122" cy="26" r="3" fill="#ff9ec4" />
          <circle cx="140" cy="20" r="3" fill="#ff9ec4" />
          <circle cx="158" cy="26" r="3" fill="#ff9ec4" />
        </g>
      </svg>
      <p class="talk">
        <template v-if="healing">{{ facilities.home ? '엄마: 푹 쉬렴…' : '간호순: 포켓몬을 맡아 회복하고 있어요…' }}</template>
        <template v-else-if="healedOnce">{{ facilities.home ? '엄마: 다들 기운이 넘치는구나! 조심히 다녀오렴.' : '간호순: 맡기신 포켓몬은 모두 건강해졌어요! 또 오세요!' }}</template>
        <template v-else>{{ facilities.home ? '엄마: 어서 오렴. 좀 쉬었다 가겠니?' : '간호순: 포켓몬센터에 어서 오세요! 포켓몬을 회복시켜 드릴까요?' }}</template>
      </p>
      <div v-if="healing" class="bar"><span :style="{ width: `${healProgress * 100}%` }" /></div>
      <div v-else class="actions">
        <button type="button" class="btn primary" @click="talkNurse">
          {{ facilities.home ? '쉬기' : '회복하기' }}<template v-if="!needsHeal"> (모두 건강함)</template>
        </button>
      </div>
    </template>

    <!-- 프렌들리숍 안 -->
    <template v-else>
      <header class="head">
        <span class="name">🏪 {{ townName }} 프렌들리숍</span>
        <button type="button" class="btn" @click="game.enterRoom('out')">나가기</button>
      </header>
      <svg class="room small" viewBox="0 0 320 100" aria-hidden="true">
        <rect x="0" y="0" width="320" height="100" fill="#e6eef6" />
        <rect x="0" y="0" width="320" height="40" fill="#cfe0f0" />
        <!-- 진열대 -->
        <g v-for="i in 3" :key="i">
          <rect :x="190 + (i - 1) * 40" y="20" width="30" height="50" fill="#b88a5a" stroke="#3a3a44" stroke-width="1.2" />
          <circle :cx="198 + (i - 1) * 40" cy="32" r="3" fill="#e04848" />
          <rect :x="206 + (i - 1) * 40" y="29" width="5" height="7" fill="#7ccf7c" />
          <circle :cx="200 + (i - 1) * 40" cy="52" r="3" fill="#5a7fd1" />
          <rect :x="207 + (i - 1) * 40" y="48" width="5" height="7" fill="#b085e0" />
        </g>
        <!-- 점원 -->
        <circle cx="80" cy="36" r="11" fill="#ffd8c0" stroke="#3a3a44" stroke-width="1.5" />
        <path d="M69 34 q11 -16 22 0z" fill="#3a5a8a" stroke="#3a3a44" stroke-width="1.2" />
        <circle cx="76" cy="37" r="1.5" fill="#3a3a44" />
        <circle cx="84" cy="37" r="1.5" fill="#3a3a44" />
        <rect x="40" y="56" width="90" height="22" fill="#3f7fd8" stroke="#3a3a44" stroke-width="1.5" />
      </svg>
      <p class="talk">점원: 어서 오세요! 무엇을 도와 드릴까요?</p>
      <div class="actions">
        <button type="button" class="btn primary" @click="activeTab = 'shop'">🛒 사기 (도구상점)</button>
        <button type="button" class="btn" @click="activeTab = 'items'">💰 팔기 (도구)</button>
      </div>
      <div class="perk">
        <div class="perk-head">
          <strong>📦 {{ REMOTE_SHOP_PERK.label }}</strong>
          <span v-if="game.hasPerk(REMOTE_SHOP_PERK.id)" class="owned">계약함</span>
          <button
            v-else
            type="button"
            class="btn primary"
            :disabled="game.money < REMOTE_SHOP_PERK.price"
            @click="game.buyPerk(REMOTE_SHOP_PERK.id)"
          >
            {{ REMOTE_SHOP_PERK.price.toLocaleString() }}원
          </button>
        </div>
        <p class="perk-desc">{{ REMOTE_SHOP_PERK.desc }}</p>
      </div>
    </template>
    <div class="dialogs">
      <GymDialog v-if="gymOpen && region && gymIndex >= 0" :region="region" :index="gymIndex" @close="gymOpen = false" />
      <StoryDialog v-if="region && todoOpen?.quest" :region="region" :id="todoOpen.quest.id" @close="todoOpen = null" />
      <ContentDialog v-else-if="region && todoOpen?.get" :region="region" :id="todoOpen.get.id" @close="todoOpen = null" />
    </div>
  </div>
</template>

<style scoped>
.town {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: safe center;
  gap: 6px;
  padding: 10px 12px;
  background: rgba(20, 20, 26, 0.95);
  color: #eee;
  text-align: center;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: #4a4a56 transparent;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  max-width: 420px;
}

.name {
  font-size: 15px;
  font-weight: 800;
  text-align: left;
}

.map,
.room {
  width: 100%;
  max-width: 420px;
  height: auto;
  min-height: 0;
  border: 2px solid #3a3a44;
  border-radius: 6px;
  flex: 0 1 auto;
}

.room.small {
  max-width: 340px;
}

.bld.click {
  cursor: pointer;
}

.bld.click:hover {
  filter: brightness(1.12) drop-shadow(0 0 3px #ffcb05);
}

.label {
  font-size: 9px;
  font-weight: 800;
  fill: #1e1e24;
  paint-order: stroke;
  stroke: #fff;
  stroke-width: 2.5px;
}

/* 마을 화면의 가운데 정렬이 창 안까지 이어지지 않게 */
.dialogs {
  display: contents;
  text-align: left;
}

/* 이 마을의 할 일: 많으면 이 안에서 스크롤 */
.todos {
  display: flex;
  flex-wrap: wrap;
  flex: 0 0 auto;
  gap: 4px;
  width: 100%;
  max-width: 420px;
  max-height: 62px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: #4a4a56 transparent;
  list-style: none;
}

.todo {
  padding: 4px 8px;
  border: 1px solid #ffcb05;
  border-radius: 6px;
  background: rgba(255, 203, 5, 0.14);
  color: #ffe58a;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.todo.locked,
.todo.done {
  border-color: #4a4a56;
  background: rgba(255, 255, 255, 0.05);
  color: #a8a8b4;
}

.npc {
  cursor: pointer;
}

.npc:hover {
  filter: drop-shadow(0 0 3px #ffcb05);
}

.blink {
  animation: blink 0.5s steps(2) infinite;
}

@keyframes blink {
  50% {
    fill: #ffe066;
  }
}

.heal {
  animation: heal 1.2s ease-in-out infinite;
}

@keyframes heal {
  0%,
  100% {
    opacity: 0.2;
    transform: translateY(4px);
  }
  50% {
    opacity: 1;
    transform: translateY(0);
  }
}

.title {
  margin: 4px 0 0;
  font-size: 16px;
  font-weight: 700;
}

.desc,
.hint {
  margin: 0;
  color: #c8c8d0;
  font-size: 13px;
}

.hint {
  color: #9a9aa6;
  font-size: 11px;
}

.desc.small {
  color: #9a9aa6;
  font-size: 12px;
}

.talk {
  max-width: 420px;
  margin: 0;
  padding: 6px 10px;
  border: 2px solid #3a3a44;
  border-radius: 6px;
  background: #f4f1ea;
  color: #2a2a33;
  font-size: 12px;
  text-align: left;
  width: 100%;
}

.bar {
  width: 70%;
  max-width: 260px;
  height: 8px;
  border-radius: 4px;
  background: #3a3a44;
  overflow: hidden;
}

.bar span {
  display: block;
  height: 100%;
  background: #ff9ec4;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.btn {
  padding: 5px 10px;
  border: 2px solid #3a3a44;
  border-radius: 6px;
  background: #d8d8e0;
  color: #2a2a33;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

.btn.primary {
  border-color: #1f3f6e;
  background: #6fb6e0;
  color: #0e2440;
}

.btn:disabled {
  opacity: 0.5;
  cursor: default;
}

.btn:active:not(:disabled) {
  transform: translateY(1px);
}

.perk {
  width: 100%;
  max-width: 420px;
  padding: 6px 10px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.06);
  text-align: left;
}

.perk-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
}

.perk-desc {
  margin: 4px 0 0;
  color: #b8b8c4;
  font-size: 11px;
  line-height: 1.5;
}

.owned {
  color: #7ccf7c;
  font-size: 12px;
  font-weight: 700;
}
</style>
