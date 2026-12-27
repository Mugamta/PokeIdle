<script setup lang="ts">
// 체육관 도전 창: 관장 엔트리, 배지, 도전 조건, 내 파티 확인
import { computed, ref } from 'vue'
import { speciesOf } from '../core/battle'
import { badgeId, badgeWord, gymListOptions, gymName, gymsOf, leaderName, TOTEM } from '../data/gyms'
import { stagesText } from '../data/moveText'
import type { Region } from '../data/stages'
import { useGameStore } from '../stores/game'
import HpBar from './HpBar.vue'
import PokeSprite from './PokeSprite.vue'

const props = defineProps<{ region: Region; index: number }>()
const emit = defineEmits<{ close: [] }>()
const game = useGameStore()

/** 버전마다 관장 엔트리가 다른 지방: 고른 버전 (기본: 지금 있는 스테이지의 버전) */
const options = computed(() => gymListOptions(props.region))
const picked = ref<string | null>(null)
const listId = computed(() => (picked.value && options.value.some((o) => o.id === picked.value) ? picked.value : game.gymListHere(props.region)))
const gym = computed(() => gymsOf(props.region, listId.value)[props.index])
/** 주인 포켓몬의 오라 (승부를 시작할 때 오르는 능력) */
const aura = computed(() => gym.value?.variants[0]?.at(-1)?.boost)
/** 스타팅에 따라 관장이 바뀌는 체육관(성신)의 엔트리 번호 */
const variant = computed(() => game.starterVariant(props.region.key, gym.value))
const owned = computed(() => !!gym.value && game.badges.includes(badgeId(props.region, gym.value)))
const lock = computed(() => game.gymLockReason(props.region.key, props.index, listId.value))
const reason = computed(() => {
  if (lock.value) return lock.value
  if (game.league) return '이미 다른 도전 중입니다.'
  if (game.faint) return '회복 중에는 도전할 수 없습니다.'
  if (!game.party.length) return '파티에 포켓몬이 없습니다.'
  return ''
})

function challenge() {
  if (game.startGym(props.region.key, props.index, listId.value)) emit('close')
}
const hpOf = (i: number) => {
  const m = game.party[i]!
  const max = game.memberMaxHp(m)
  return { hp: m.hp ?? max, max }
}
</script>

<template>
  <div class="overlay" @click.self="emit('close')">
    <div v-if="gym" class="dialog" role="dialog" aria-modal="true">
      <strong class="title">{{ gymName(gym) }}</strong>
      <p class="desc">
        {{ gym.title }} <b>{{ leaderName(gym, variant) }}</b> · {{ gym.badge }}
        <span v-if="owned" class="owned">받음</span>
      </p>
      <p class="muted">
        <template v-if="gym.title === TOTEM">
          주인 포켓몬이 부른 동료를 먼저, 주인 포켓몬을 마지막에 상대합니다.
          <template v-if="aura">주인 포켓몬은 오라를 둘러 {{ stagesText(aura) }}인 채로 나옵니다.</template>
        </template>
        <template v-else>{{ gym.trial ? gym.title : '관장' }}의 포켓몬을 차례로 상대합니다.</template>
        도전 중에는 회복하지 않으며(가방 아이템은 쓸 수 있음), 지거나 포기하면 포켓몬센터로 갑니다.
        <template v-if="!gym.postgame">{{ region.title }}의 포켓몬 리그에 도전하려면 이 지방의 {{ badgeWord(region) }}{{ gym.trial ? '을' : '를' }} 모두 모아야 합니다.</template>
      </p>

      <div v-if="options.length > 1" class="versions" role="group" aria-label="버전">
        <button v-for="o in options" :key="o.id" type="button" :class="{ on: listId === o.id }" @click="picked = o.id">{{ o.label }}</button>
      </div>

      <h3>상대</h3>
      <ul class="team">
        <li v-for="(m, j) in gym.variants[variant]" :key="j" :title="speciesOf(m.species)?.ko ?? m.species">
          <PokeSprite :species="m.species" :size="36" lazy />
          <small>Lv.{{ m.level }}</small>
        </li>
      </ul>

      <h3>내 파티</h3>
      <ul class="party">
        <li v-for="(m, i) in game.party" :key="i" :class="{ fainted: m.hp === 0 }">
          <PokeSprite :species="m.species" :size="36" />
          <div class="pinfo">
            <span>{{ speciesOf(m.species)?.ko ?? m.species }} <small class="muted">Lv.{{ m.level }}</small></span>
            <HpBar :hp="hpOf(i).hp" :max="hpOf(i).max" :display="1" />
          </div>
        </li>
      </ul>
      <p v-if="reason" class="note">{{ reason }}</p>

      <div class="actions">
        <button type="button" class="go" :disabled="!!reason" @click="challenge">{{ owned ? '재도전' : '도전' }}</button>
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
.desc {
  margin: 8px 0 4px;
  font-size: 14px;
}
.owned {
  margin-left: 4px;
  padding: 1px 6px;
  border-radius: 4px;
  background: #2e7d32;
  font-size: 11px;
}
h3 {
  margin: 14px 0 4px;
  font-size: 14px;
  color: #ffcb05;
}
.muted {
  margin: 0 0 6px;
  color: #9a9aa6;
  font-size: 12px;
}
.note {
  margin: 8px 0 0;
  color: #ffcb05;
  font-size: 12px;
}
.versions {
  display: flex;
  gap: 6px;
  margin: 8px 0 0;
}
.versions button {
  flex: 1;
  padding: 6px 8px;
  border: 1px solid #3a3a44;
  border-radius: 6px;
  background: #2a2a33;
  color: #c8c8d0;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.versions button.on {
  border-color: #ffcb05;
  color: #ffcb05;
  font-weight: 700;
}
.team {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.team li {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 44px;
}
.team small {
  color: #c8c8d0;
  font-size: 10px;
}
.party {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.party li {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
.party li.fainted {
  opacity: 0.5;
}
.pinfo {
  flex: 1;
  min-width: 0;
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
