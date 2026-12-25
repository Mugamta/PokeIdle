<script setup lang="ts">
// 스토리 이벤트·중요한 도구 창: 상대 트레이너와 승부(라이벌·악의 조직 등), 심부름, 도구 받기
import { computed, onUnmounted, ref } from 'vue'
import { speciesOf } from '../core/battle'
import { contentQuest, contentsOf } from '../data/contents'
import { dexData } from '../data/dex'
import { trainerLabel } from '../data/league'
import type { Region } from '../data/stages'
import { questRewards, storyTrainers } from '../data/story'
import { runTeam, useGameStore } from '../stores/game'
import HpBar from './HpBar.vue'
import ItemIcon from './ItemIcon.vue'
import PokeSprite from './PokeSprite.vue'
import { activeTab } from './tabs'

const props = defineProps<{ region: Region; id: string }>()
const emit = defineEmits<{ close: [] }>()
const game = useGameStore()

// 요일·밤낮 조건이 바뀌는 것을 반영
const now = ref(Date.now())
const clock = setInterval(() => (now.value = Date.now()), 1000)
onUnmounted(() => clearInterval(clock))

const ct = computed(() => contentQuest(props.region.key, props.id))
const done = computed(() => game.questDone(props.region.key, props.id))
const lock = computed(() => (now.value, done.value ? '' : game.questLockReason(props.region.key, props.id)))
const battle = computed(() => !!ct.value?.quest.battle)
/** 상대 트레이너와 이번에 내보낼 엔트리 (라이벌은 내 스타팅에 따라 바뀜) */
const foes = computed(() => {
  if (!battle.value) return []
  const variant = game.storyVariant(props.region.key, props.id)
  return (storyTrainers(props.region.key, props.id) ?? []).map((t) => ({ t, team: runTeam({ variant, story: props.id }, t) }))
})
const rewards = computed(() => (ct.value ? questRewards(ct.value.quest) : []))
/** 해결하면 함께 얻는 도구 (목록의 중요한 도구 항목) */
const gives = computed(() => contentsOf(props.region.key).filter((x) => x.from === props.id))
const itemKo = (id: string) => {
  const it = dexData.value?.items[id]
  const move = it?.move && dexData.value?.movesById[it.move]?.ko
  return `${it?.ko ?? id}${move ? ` (${move})` : ''}`
}
const reason = computed(() => {
  if (lock.value) return `🔒 ${lock.value}`
  if (!battle.value) return ''
  if (game.league) return '이미 다른 도전 중입니다.'
  if (game.faint) return '회복 중에는 도전할 수 없습니다.'
  if (!game.party.length) return '파티에 포켓몬이 없습니다.'
  return ''
})
const act = computed(() => (battle.value ? (done.value ? '재도전' : '도전') : ct.value?.kind === 'item' ? '받기' : '진행'))

function go() {
  if (!battle.value) {
    game.doQuest(props.region.key, props.id)
    return
  }
  if (!game.startStory(props.region.key, props.id)) return
  activeTab.value = 'battle'
  emit('close')
}
const hpOf = (i: number) => {
  const m = game.party[i]!
  const max = game.memberMaxHp(m)
  return { hp: m.hp ?? max, max }
}
</script>

<template>
  <div class="overlay" @click.self="emit('close')">
    <div v-if="ct" class="dialog" role="dialog" aria-modal="true" :aria-label="ct.name">
      <strong class="title">{{ ct.name }}</strong>
      <span v-if="done" class="owned">{{ ct.kind === 'item' ? '받음' : '완료' }}</span>
      <p class="muted">📍 {{ ct.place }}<br v-if="ct.desc" />{{ ct.desc }}</p>
      <p v-if="done" class="story">{{ ct.quest.text }}</p>
      <p v-if="battle" class="muted">
        상대의 포켓몬을 차례로 상대합니다. 도전 중에는 회복하지 않으며(가방 아이템은 쓸 수 있음), 지거나 포기하면 포켓몬센터로 갑니다. 이기면 원래 있던 곳으로 돌아옵니다.
      </p>

      <template v-if="foes.length">
        <h3>상대 <small v-if="foes.length > 1" class="muted">{{ foes.length }}명</small></h3>
        <ul class="foes">
          <li v-for="f in foes" :key="f.t.id">
            <span class="fname">{{ trainerLabel(f.t) }}</span>
            <span class="team">
              <span v-for="(m, j) in f.team" :key="j" class="mon" :title="speciesOf(m.species)?.ko ?? m.species">
                <PokeSprite :species="m.species" :size="32" lazy />
                <small>{{ m.level }}</small>
              </span>
            </span>
          </li>
        </ul>
      </template>

      <template v-if="rewards.length || gives.length">
        <h3>{{ battle || ct.kind !== 'item' ? '보상' : '받는 것' }} <small v-if="done" class="muted">이미 받음</small></h3>
        <ul class="rewards" :class="{ got: done }">
          <li v-for="[id, n] in rewards" :key="id"><ItemIcon :id="id" :size="20" />{{ itemKo(id) }}{{ n > 1 ? ` ×${n}` : '' }}</li>
          <li v-for="g in gives" :key="g.name">{{ g.name }}</li>
        </ul>
      </template>

      <template v-if="battle && !lock">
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
      </template>
      <p v-if="reason" class="note">{{ reason }}</p>

      <div class="actions">
        <button v-if="battle || !done" type="button" class="go" :disabled="!!reason" @click="go">{{ act }}</button>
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
.owned {
  margin-left: 6px;
  padding: 1px 6px;
  border-radius: 4px;
  background: #2e7d32;
  font-size: 11px;
}
.muted {
  color: #9a9aa6;
  font-size: 12px;
  font-weight: normal;
}
p.muted {
  margin: 6px 0;
  line-height: 1.5;
}
.story {
  margin: 8px 0;
  padding: 8px 10px;
  border-left: 3px solid #4a8a5a;
  border-radius: 4px;
  background: #26262e;
  font-size: 13px;
  line-height: 1.5;
}
h3 {
  margin: 14px 0 4px;
  font-size: 14px;
  color: #ffcb05;
}
.note {
  margin: 8px 0 0;
  color: #ffcb05;
  font-size: 13px;
}
.foes,
.party,
.rewards {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.foes li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  border-radius: 6px;
  background: #26262e;
  font-size: 13px;
}
.fname {
  flex: 1;
  min-width: 0;
}
.team {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  max-width: 222px;
}
.mon {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 36px;
}
.mon small {
  color: #c8c8d0;
  font-size: 10px;
}
.rewards li {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}
.rewards.got {
  opacity: 0.6;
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
