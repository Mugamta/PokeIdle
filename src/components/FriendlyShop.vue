<script setup lang="ts">
// 마을 상점 방문 화면: 상점 그림 + 가는 중(남은 시간) / 도착(도구상점 열기 · 돌아가기)
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { ro } from '../core/battle'
import { findStage } from '../data/stages'
import { useGameStore, type ShopVisit } from '../stores/game'
import { activeTab } from './tabs'

const props = defineProps<{ visit: ShopVisit }>()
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
const progress = computed(() => (props.visit.arrived ? 1 : 1 - left.value / props.visit.total))
const returnStage = computed(() => findStage(props.visit.returnTo)?.stage)
const place = computed(() => (props.visit.town ? `${props.visit.town} 프렌들리숍` : '프렌들리숍'))
</script>

<template>
  <div class="mart">
    <svg class="art" viewBox="0 0 160 110" aria-hidden="true">
      <!-- 땅 -->
      <rect x="0" y="96" width="160" height="14" fill="#7cbf68" />
      <!-- 프렌들리숍 -->
      <rect x="26" y="44" width="108" height="54" fill="#f4f1ea" stroke="#3a3a44" stroke-width="2" />
      <polygon points="20,46 80,20 140,46" fill="#3f7fd8" stroke="#3a3a44" stroke-width="2" />
      <rect x="20" y="44" width="120" height="8" fill="#2f63b0" stroke="#3a3a44" stroke-width="2" />
      <rect x="58" y="26" width="44" height="12" rx="2" fill="#fff" stroke="#3a3a44" stroke-width="2" />
      <text x="80" y="35.5" text-anchor="middle" font-size="9" font-weight="900" fill="#3f7fd8">MART</text>
      <!-- 진열창 -->
      <rect x="36" y="60" width="26" height="18" fill="#9fd4f0" stroke="#3a3a44" stroke-width="2" />
      <circle cx="44" cy="72" r="3.5" fill="#e04848" stroke="#3a3a44" stroke-width="1" />
      <circle cx="54" cy="72" r="3.5" fill="#5a7fd1" stroke="#3a3a44" stroke-width="1" />
      <rect x="98" y="60" width="26" height="18" fill="#9fd4f0" stroke="#3a3a44" stroke-width="2" />
      <rect x="104" y="68" width="5" height="9" fill="#b085e0" stroke="#3a3a44" stroke-width="1" />
      <rect x="113" y="68" width="5" height="9" fill="#7ccf7c" stroke="#3a3a44" stroke-width="1" />
      <rect x="68" y="64" width="24" height="34" fill="#6fb6e0" stroke="#3a3a44" stroke-width="2" />
      <line x1="80" y1="64" x2="80" y2="98" stroke="#3a3a44" stroke-width="2" />
    </svg>

    <template v-if="!visit.arrived">
      <p class="title">{{ visit.auto ? '떨어진 아이템을 사러 가는 중' : '상점에 가는 중' }}</p>
      <p class="desc">{{ ro(place) }} 가는 중…</p>
      <div class="bar"><span :style="{ width: `${progress * 100}%` }" /></div>
      <p class="desc small">{{ Math.ceil(left / 1000) }}초 후 도착</p>
    </template>
    <template v-else>
      <p class="title">{{ place }}</p>
      <p class="desc">어서 오세요! 도구상점 탭에서 사고팔 수 있습니다.</p>
      <div class="actions">
        <button v-if="activeTab !== 'shop'" type="button" class="btn primary" @click="activeTab = 'shop'">🛒 도구상점 열기</button>
        <button type="button" class="btn" @click="game.leaveShop()">
          돌아가기<template v-if="returnStage"> ({{ visit.fly ? '공중날기 · ' : '' }}{{ returnStage.id }} {{ returnStage.name }})</template>
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.mart {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 16px;
  background: rgba(20, 20, 26, 0.92);
  color: #eee;
  text-align: center;
}

.art {
  width: 180px;
  height: auto;
}

.title {
  margin: 4px 0 0;
  font-size: 16px;
  font-weight: 700;
}

.desc {
  margin: 0;
  color: #c8c8d0;
  font-size: 13px;
}

.desc.small {
  color: #9a9aa6;
  font-size: 12px;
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
  background: #6fb6e0;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 6px;
}

.btn {
  padding: 6px 12px;
  border: 2px solid #3a3a44;
  border-radius: 6px;
  background: #d8d8e0;
  color: #2a2a33;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}

.btn.primary {
  border-color: #1f3f6e;
  background: #6fb6e0;
  color: #0e2440;
}

.btn:active {
  transform: translateY(1px);
}
</style>
