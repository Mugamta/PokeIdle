<script setup lang="ts">
// 배틀타워 도전 창: 연승 기록, BP, 도전 방식
import { computed, ref } from 'vue'
import { DIFFICULTIES } from '../core/battle'
import type { Region } from '../data/stages'
import { TOWER_MIN_LEVEL, TOWER_MONS, TOWER_TRAINERS, towerBp } from '../data/tower'
import { TOWER_BP_MULT, useGameStore } from '../stores/game'

const props = defineProps<{ region: Region }>()
const emit = defineEmits<{ close: [] }>()
const game = useGameStore()

const record = computed(() => game.towerRecord(props.region.key))
const set = computed(() => Math.floor(record.value.streak / TOWER_TRAINERS) + 1)
const bp = computed(() => towerBp(set.value) * TOWER_BP_MULT[game.difficulty])
/** 지금 이 지방 배틀타워에 도전 중 */
const running = computed(() => (game.league?.tower && game.league.region === props.region.key ? game.league.tower : null))
const auto = ref(game.auto)
const repeat = ref(false)
const reason = computed(() => {
  const lock = game.towerLockReason(props.region.key)
  if (lock) return lock
  if (game.league) return '이미 다른 도전 중입니다.'
  if (game.faint) return '회복 중에는 도전할 수 없습니다.'
  if (!game.party.length) return '파티에 포켓몬이 없습니다.'
  return ''
})
function start() {
  if (game.startTower(props.region.key, game.autoUnlocked ? auto.value : undefined, repeat.value)) emit('close')
}
</script>

<template>
  <div class="overlay" @click.self="emit('close')">
    <div class="dialog" role="dialog" aria-modal="true" aria-label="배틀타워">
      <strong class="title">배틀타워</strong>
      <p class="muted">
        트레이너 {{ TOWER_TRAINERS }}명(포켓몬 {{ TOWER_MONS }}마리씩)을 연달아 이기면 BP를 받습니다. 한 명을 이길 때마다 파티가 모두 회복되고, 지거나 떠나면 연승 기록이 끊깁니다.
        상대 레벨은 내 파티에서 가장 높은 레벨에 맞춰집니다 (최소 {{ TOWER_MIN_LEVEL }}). 연승할수록 강한 포켓몬이 나옵니다.
      </p>
      <dl class="stats">
        <div><dt>지금 연승</dt><dd>{{ record.streak }}</dd></div>
        <div><dt>최고 기록</dt><dd>{{ record.best }}</dd></div>
        <div><dt>다음 보상</dt><dd>{{ bp }}BP</dd></div>
        <div><dt>가진 BP</dt><dd>{{ game.bp }}</dd></div>
      </dl>
      <p class="muted">연승 기록은 난이도마다 따로입니다 (지금 {{ DIFFICULTIES.find((d) => d.id === game.difficulty)?.label }}). 보통은 BP 2배, 어려움은 3배를 받습니다.</p>

      <template v-if="running">
        <label class="check">
          <input type="checkbox" :checked="running.repeat" @change="game.setTowerRepeat(($event.target as HTMLInputElement).checked)" />
          이기면 다음 세트에 이어서 도전
        </label>
      </template>
      <template v-else>
        <label v-if="game.autoUnlocked" class="check"><input v-model="auto" type="checkbox" /> 자동 전투로 도전</label>
        <label class="check"><input v-model="repeat" type="checkbox" /> 이기면 다음 세트에 이어서 도전</label>
        <p v-if="reason" class="note">{{ reason }}</p>
      </template>

      <div class="actions">
        <button v-if="!running" type="button" class="go" :disabled="!!reason" @click="start">도전</button>
        <button type="button" class="later" @click="emit('close')">닫기</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(10, 10, 14, 0.7);
}
.dialog {
  width: 100%;
  max-width: 420px;
  max-height: 85vh;
  overflow-y: auto;
  padding: 14px;
  border: 1px solid #3a3a44;
  border-radius: 12px;
  background: #1e1e24;
  color: #eee;
}
.title {
  font-size: 16px;
}
.muted {
  margin: 8px 0;
  color: #9a9aa6;
  font-size: 12px;
  line-height: 1.5;
}
.note {
  margin: 8px 0 0;
  color: #ffcb05;
  font-size: 12px;
}
.stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  margin: 10px 0;
}
.stats div {
  padding: 8px 4px;
  border-radius: 8px;
  background: #2a2a33;
  text-align: center;
}
.stats dt {
  color: #9a9aa6;
  font-size: 11px;
}
.stats dd {
  margin: 2px 0 0;
  font-weight: 700;
}
.check {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  font-size: 13px;
  cursor: pointer;
}
.actions {
  display: flex;
  gap: 8px;
  margin-top: 14px;
}
.actions button {
  flex: 1;
  height: 36px;
  border-radius: 6px;
  font: inherit;
  cursor: pointer;
}
.go {
  border: none;
  background: #ffcb05;
  color: #1e1e24;
  font-weight: 700;
}
.go:disabled {
  opacity: 0.4;
  cursor: default;
}
.later {
  border: 1px solid #3a3a44;
  background: transparent;
  color: #c8c8d0;
}
</style>
