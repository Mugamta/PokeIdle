<script setup lang="ts">
// 세대 변화 안내: 한 세대의 리그를 모두 제패해 진행 세대가 바뀌면, 그 세대에서 달라진 규칙·기술·포켓몬을 보여 줌
import { computed, ref } from 'vue'
import { eraChanges, type EraChangeReport } from '../core/era'
import { battleData } from '../data/battle'
import { dexData } from '../data/dex'
import { useGameStore } from '../stores/game'

const game = useGameStore()

/** 보여 줄 세대들 (안내를 본 세대 다음부터 지금 세대까지) */
const reports = computed<EraChangeReport[]>(() => {
  const dex = dexData.value
  if (!dex || game.eraSeen >= game.eraGen) return []
  const moves: Parameters<typeof eraChanges>[1]['moves'] = {}
  for (const [num, m] of Object.entries(dex.moves)) {
    const ex = battleData.value?.moves[Number(num)]
    moves[m.id] = {
      power: m.power ?? undefined,
      pp: m.pp ?? undefined,
      acc: m.acc ?? undefined,
      type: m.type,
      pri: ex?.pri ?? 0,
      chance: ex?.ailChance ?? ex?.chance,
    }
  }
  const species: Parameters<typeof eraChanges>[1]['species'] = {}
  for (const p of dex.index) species[p.id] = { types: p.types, stats: p.stats }
  const out: EraChangeReport[] = []
  for (let g = game.eraSeen + 1; g <= game.eraGen; g++) out.push(eraChanges(g, { moves, species }))
  return out
})
const page = ref(0)
const report = computed(() => reports.value[Math.min(page.value, reports.value.length - 1)])
const last = computed(() => page.value >= reports.value.length - 1)
function next() {
  if (last.value) {
    game.ackEra()
    page.value = 0
  } else page.value++
}

const moveKo = (id: string) => dexData.value?.movesById[id]?.ko ?? id
const speciesKo = (id: string) => dexData.value?.index.find((p) => p.id === id)?.ko ?? id
const typeKo = (t: string | undefined) => (t ? (dexData.value?.types[t] ?? t) : '-')
const STAT_KO = ['HP', '공격', '방어', '특공', '특방', '스피드']
const VAL_KO = { power: '위력', acc: '명중', pp: 'PP', type: '타입', pri: '우선도', chance: '추가효과 확률' } as const
const valText = (k: keyof typeof VAL_KO, v: unknown) => (k === 'type' ? typeKo(v as string) : v == null ? '-' : k === 'acc' || k === 'chance' ? `${v}%` : String(v))
const showAllMoves = ref(false)
const shownMoves = computed(() => (showAllMoves.value ? report.value!.moves : report.value!.moves.slice(0, 30)))
</script>

<template>
  <div v-if="report" class="overlay">
    <div class="dialog">
      <h3 class="title">🕰 {{ report.gen }}세대로 넘어갑니다</h3>
      <p class="sub">
        {{ report.gen - 1 }}세대의 포켓몬 리그를 모두 제패했습니다. 이제부터 전투는 {{ report.gen }}세대 규칙으로 진행됩니다.
        <template v-if="reports.length > 1"> ({{ page + 1 }}/{{ reports.length }})</template>
      </p>

      <section v-if="report.rules.length">
        <h4>규칙</h4>
        <ul>
          <li v-for="r in report.rules" :key="r">{{ r }}</li>
        </ul>
      </section>

      <section v-if="report.species.length">
        <h4>포켓몬 <small>{{ report.species.length }}</small></h4>
        <ul class="rows">
          <li v-for="s in report.species" :key="s.id">
            <strong>{{ speciesKo(s.id) }}</strong>
            <span v-if="s.types"> 타입 {{ s.types[0].map(typeKo).join('·') }} → {{ s.types[1].map(typeKo).join('·') }}</span>
            <template v-if="s.stats">
              <span v-for="(v, i) in s.stats[1]" :key="i">
                <template v-if="v !== s.stats[0][i]"> {{ STAT_KO[i] }} {{ s.stats[0][i] }} → {{ v }}</template>
              </span>
            </template>
          </li>
        </ul>
      </section>

      <section v-if="report.moves.length">
        <h4>기술 <small>{{ report.moves.length }}</small></h4>
        <ul class="rows">
          <li v-for="m in shownMoves" :key="m.id">
            <strong>{{ moveKo(m.id) }}</strong>
            <span v-for="k in Object.keys(m.after) as (keyof typeof VAL_KO)[]" :key="k">
              {{ VAL_KO[k] }} {{ valText(k, m.before[k]) }} → {{ valText(k, m.after[k]) }}
            </span>
          </li>
        </ul>
        <button v-if="report.moves.length > 30 && !showAllMoves" type="button" class="more" @click="showAllMoves = true">
          나머지 {{ report.moves.length - 30 }}개 더 보기
        </button>
      </section>

      <div class="actions">
        <button type="button" class="btn primary" @click="next">{{ last ? '확인' : '다음 세대' }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(10, 10, 14, 0.75);
}
.dialog {
  width: 100%;
  max-width: 440px;
  max-height: 85vh;
  overflow-y: auto;
  padding: 16px;
  border-radius: 12px;
  background: #24242c;
  color: #e8e8ee;
}
.title {
  margin: 0 0 6px;
  font-size: 18px;
}
.sub {
  margin: 0 0 12px;
  color: #a0a0aa;
  font-size: 13px;
  line-height: 1.5;
}
h4 {
  margin: 12px 0 6px;
  font-size: 14px;
}
h4 small {
  color: #8a8a96;
  font-weight: normal;
}
ul {
  margin: 0;
  padding-left: 18px;
  font-size: 13px;
  line-height: 1.6;
}
.rows {
  padding-left: 0;
  list-style: none;
}
.rows li {
  padding: 3px 0;
  border-bottom: 1px solid #30303a;
}
.rows strong {
  margin-right: 6px;
}
.rows span {
  color: #c8c8d2;
  margin-right: 6px;
}
.more {
  margin-top: 6px;
  border: none;
  background: transparent;
  color: #8ab4ff;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
}
.btn {
  padding: 8px 18px;
  border: none;
  border-radius: 8px;
  font: inherit;
  cursor: pointer;
}
.btn.primary {
  background: #3f7fd8;
  color: #fff;
}
</style>
