<script setup lang="ts">
// 콘텐츠의 포켓몬 창: 전설·특별 포켓몬 도전, 떠돌이, 선물, 게임코너 경품, 게임 내 교환, 화석, 꿀나무
import { computed, onUnmounted, ref } from 'vue'
import { josa, speciesOf } from '../core/battle'
import { leagueWord } from '../data/league'
import { contentGet, fossilsOf, obtainKey, type ContentMon } from '../data/contents'
import { dexData } from '../data/dex'
import { SHOP_ITEMS } from '../data/shop'
import { COIN_PACKS, GET_LABEL, HONEY_WAIT_MS, ROAM_RATE, SPECIAL_WAIT_MS } from '../data/special'
import type { Region } from '../data/stages'
import { useGameStore } from '../stores/game'
import ItemIcon from './ItemIcon.vue'
import PokeSprite from './PokeSprite.vue'
import { activeTab } from './tabs'
import { toast } from './toast'

const props = defineProps<{ region: Region; id: string }>()
const emit = defineEmits<{ close: [] }>()
const game = useGameStore()

// 다시 나타나는 시간·요일·밤낮 조건이 바뀌는 것을 반영
const now = ref(Date.now())
const clock = setInterval(() => (now.value = Date.now()), 1000)
onUnmounted(() => clearInterval(clock))

const ct = computed(() => contentGet(props.region.key, props.id))
const how = computed(() => ct.value?.get?.how ?? 'gift')
const lock = computed(() => (now.value, game.contentLockReason(props.region.key, props.id)))
const ko = (p: string) => speciesOf(p)?.ko ?? p
const itemKo = (id: string) => dexData.value?.items[id]?.ko ?? id

const rows = computed(() =>
  (now.value, ct.value?.get?.mons ?? []).map((mon) => ({
    mon,
    done: game.monObtained(props.region.key, props.id, mon.p),
    reason: game.monLockReason(props.region.key, props.id, mon.p),
    waiting: game.specialWaitLeft(obtainKey(props.region.key, props.id, mon.p)) > 0,
  })),
)
/** 무엇이 나올지 모르는 알: 한 줄로 */
const random = computed(() => !!ct.value?.get?.random)

/** 자동 전투로 싸우면 볼을 던지기 전에 쓰러뜨릴 수 있음 → 이 전투만 직접 싸움 */
const manual = ref(!(game.perks.includes('autoUse:ball') && game.autoUse.ball))
const balls = computed(() => SHOP_ITEMS.filter((i) => i.category === 'ball' && (game.items[i.id] ?? 0) > 0))
const blocked = computed(() => {
  if (game.league) return '다른 도전 중입니다.'
  if (game.faint) return '회복 중입니다.'
  if (!game.party.length) return '파티에 포켓몬이 없습니다.'
  return ''
})

function act(mon: ContentMon) {
  const key = props.region.key
  if (how.value === 'battle') {
    if (!game.startSpecial(key, props.id, mon.p, manual.value)) return
    activeTab.value = 'battle'
    emit('close')
    return
  }
  const before = new Set(game.caught)
  if (how.value === 'trade' ? !game.tradeMon(key, props.id, mon.p) : !game.receiveMon(key, props.id, mon.p)) return
  const born = game.caught.find((p) => !before.has(p))
  if (how.value === 'fossil') toast(`${josa(fossilsOf(mon).map(itemKo).join(', '), '을', '를')} 손에 넣었습니다`)
  else if (random.value) toast(born ? `알에서 ${josa(ko(born), '이', '가')} 태어났습니다` : '알에서 포켓몬이 태어났습니다')
  else toast(`${josa(ko(mon.p), '을', '를')} 얻었습니다`)
}
/** 꿀나무: 꿀을 발랐는지, 포켓몬이 모였는지 */
const honeyLeft = computed(() => (now.value, game.honeyLeft(props.region.key)))
const honeyLabel = computed(() => {
  const s = Math.ceil((honeyLeft.value ?? 0) / 1000)
  return s ? `${Math.floor(s / 60)}분 ${s % 60}초 뒤에 모여듭니다` : '나무가 흔들립니다!'
})
function honey() {
  if (honeyLeft.value == null) {
    if (game.spreadHoney(props.region.key)) now.value = Date.now()
    return
  }
  if (!game.checkHoney(props.region.key, manual.value)) return
  activeTab.value = 'battle'
  emit('close')
}
function buyCoins(i: number) {
  if (game.buyCoins(props.region.key, props.id, i)) toast(`코인 ${COIN_PACKS[i]![0]}개를 샀습니다`)
}
</script>

<template>
  <div class="overlay" @click.self="emit('close')">
    <div v-if="ct?.get" class="dialog" role="dialog" aria-modal="true" :aria-label="ct.name">
      <strong class="title">{{ ct.name }}</strong>
      <p class="muted">📍 {{ ct.place }}<br v-if="ct.desc" />{{ ct.desc }}</p>
      <p v-if="how === 'battle' && ct.get.mons.some((m) => m.gmax)" class="muted">
        거다이맥스한 채로 나타나 HP가 2배이고 다이맥스 기술을 씁니다. 잡으면 다이수프 없이도 거다이맥스할 수 있는 포켓몬이 됩니다.
        잡거나 쓰러뜨리면 {{ SPECIAL_WAIT_MS / 60_000 }}분 뒤에 다시 도전할 수 있습니다.
      </p>
      <p v-else-if="how === 'battle'" class="muted">
        그곳으로 가서 한 마리와 싸웁니다.
        {{ ct.get.repeat ? '잡거나 쓰러뜨리면' : '잡으면 다시 나타나지 않고, 쓰러뜨리면' }} {{ SPECIAL_WAIT_MS / 60_000 }}분 뒤에 다시 나타납니다. 끝나면 원래 있던 곳으로 돌아옵니다.
      </p>
      <p v-else-if="how === 'honey'" class="muted">
        꿀을 바르고 {{ HONEY_WAIT_MS / 60_000 }}분이 지나면 아래 포켓몬 중 한 마리가 모여듭니다. 싸우고 나면 꿀은 없어지므로 다시 발라야 합니다.
      </p>
      <p v-else-if="how === 'roam'" class="muted">
        이 지방에서 야생 포켓몬을 만날 때마다 {{ ROAM_RATE * 100 }}% 확률로 대신 나타납니다. 잡을 때까지 계속 떠돌아다닙니다.
      </p>
      <p v-else-if="how === 'restore'" class="muted">가지고 있는 화석을 포켓몬으로 되살립니다.</p>
      <p v-else-if="how === 'trade'" class="muted">건네준 포켓몬의 정보는 도감에 남고, 받은 포켓몬이 같은 레벨로 파티에 들어옵니다.{{ ct.get.repeat ? ' 몇 번이든 교환할 수 있습니다.' : '' }}</p>
      <p v-else-if="ct.get.pick" class="muted">하나만 고를 수 있습니다. 나머지는 이 지방의 {{ josa(leagueWord(region), '을', '를') }} 제패한 뒤에 받을 수 있습니다.</p>

      <template v-if="how === 'prize'">
        <p class="coins">코인 <b>{{ game.coins.toLocaleString() }}</b>개 · 소지금 {{ game.money.toLocaleString() }}원</p>
        <div class="packs">
          <button v-for="([n, price], i) in COIN_PACKS" :key="n" type="button" :disabled="!!lock || game.money < price" @click="buyCoins(i)">
            코인 {{ n }}개 <small>{{ price.toLocaleString() }}원</small>
          </button>
        </div>
      </template>

      <p v-if="lock" class="note">🔒 {{ lock }}</p>
      <div v-else-if="how === 'honey'" class="egg honey" :class="{ ready: honeyLeft === 0 }">
        <span class="hstate">{{ honeyLeft == null ? `꿀 ${ct.get.money}원 · 소지금 ${game.money.toLocaleString()}원` : honeyLabel }}</span>
        <button type="button" class="go" :disabled="honeyLeft == null ? game.money < ct.get.money! : honeyLeft > 0 || !!blocked" @click="honey">
          {{ honeyLeft == null ? '꿀 바르기' : '확인하기' }}
        </button>
      </div>

      <div v-if="random" class="egg">
        <span class="mons"><PokeSprite v-for="r in rows" :key="r.mon.p" :species="r.mon.p" :size="36" lazy /></span>
        <span v-if="rows[0]?.done" class="tag">받음</span>
        <button v-else type="button" class="go" :disabled="!!rows[0]?.reason || !!game.faint" @click="act(rows[0]!.mon)">알 받기</button>
      </div>
      <ul v-else class="list">
        <li v-for="r in rows" :key="r.mon.p" :class="{ done: r.done }">
          <PokeSprite :species="r.mon.p" :size="44" lazy />
          <div class="info">
            <span>
              {{ ko(r.mon.p) }} <small v-if="r.mon.lv" class="muted">Lv.{{ r.mon.lv }}<template v-if="r.mon.lvMax">~{{ r.mon.lvMax }}</template></small>
              <span v-if="game.caught.includes(r.mon.p)" class="caught" title="도감에 등록된 포켓몬">●</span>
            </span>
            <small v-if="r.mon.give" class="muted">{{ ko(r.mon.give) }} → {{ ko(r.mon.p) }}</small>
            <small v-else-if="r.mon.coin" class="muted">코인 {{ r.mon.coin.toLocaleString() }}개</small>
            <small v-else-if="r.mon.item" class="muted item">
              <template v-for="f in fossilsOf(r.mon)" :key="f"><ItemIcon :id="f" :size="16" /> {{ itemKo(f) }} ×{{ game.items[f] ?? 0 }} </template>
            </small>
            <small v-else-if="r.mon.gmax" class="muted">거다이맥스할 수 있는 개체</small>
            <small v-else-if="ct.get.money && how !== 'honey'" class="muted">{{ ct.get.money.toLocaleString() }}원</small>
            <small v-if="!lock && !r.done && r.reason && how !== 'honey' && (how !== 'roam' || r.waiting)" class="why">{{ r.reason }}</small>
          </div>
          <span v-if="r.done" class="tag">{{ GET_LABEL[how].done }}</span>
          <span v-else-if="how === 'roam'" class="tag roam">{{ lock ? '🔒' : r.waiting ? '숨음' : '배회 중' }}</span>
          <span v-else-if="how === 'honey'" class="muted">{{ Math.round(r.mon.rate! * 10) / 10 }}%</span>
          <button v-else type="button" class="go" :disabled="!!r.reason || !!blocked" @click="act(r.mon)">{{ GET_LABEL[how].act === '교환소' ? '교환' : GET_LABEL[how].act }}</button>
        </li>
      </ul>

      <template v-if="(how === 'battle' || (how === 'honey' && honeyLeft != null)) && !lock">
        <p class="balls">
          <template v-if="balls.length">가진 볼: <span v-for="b in balls" :key="b.id" class="ball"><ItemIcon :id="b.id" :size="16" />×{{ game.items[b.id] }}</span></template>
          <template v-else>⚠ 가진 몬스터볼이 없습니다. 상점에서 사 오세요.</template>
        </p>
        <label v-if="game.autoUnlocked && game.auto" class="check">
          <input v-model="manual" type="checkbox" />
          직접 싸우기 (이 전투 동안만 자동 전투를 끔)
        </label>
      </template>
      <p v-if="blocked && !lock" class="note">{{ blocked }}</p>

      <div class="actions">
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
  color: #9a9aa6;
  font-size: 12px;
}
p.muted {
  margin: 6px 0;
  line-height: 1.5;
}
.note {
  margin: 8px 0;
  color: #ffcb05;
  font-size: 13px;
}
.coins {
  margin: 10px 0 6px;
  font-size: 13px;
}
.packs {
  display: flex;
  gap: 6px;
  margin-bottom: 8px;
}
.packs button {
  flex: 1;
  padding: 6px;
  border: 1px solid #3a3a44;
  border-radius: 6px;
  background: #2a2a33;
  color: #eee;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.packs button:disabled {
  opacity: 0.45;
  cursor: default;
}
.list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 10px 0 0;
  padding: 0;
  list-style: none;
}
.list li,
.egg {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px 6px 6px;
  border-radius: 8px;
  background: #2a2a33;
}
.egg {
  margin-top: 10px;
}
.honey.ready {
  background: #4a3f1a;
}
.hstate {
  flex: 1;
  font-size: 13px;
}
.mons {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  filter: brightness(0.25);
}
.list li.done {
  opacity: 0.65;
}
.info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  font-size: 14px;
}
.item {
  display: flex;
  align-items: center;
  gap: 4px;
}
.why {
  color: #ffcb05;
  font-size: 11px;
  line-height: 1.4;
}
.caught {
  color: #ff6b6b;
  font-size: 10px;
}
.tag {
  flex: none;
  padding: 2px 8px;
  border-radius: 4px;
  background: #2f5a3a;
  color: #b8f0c8;
  font-size: 11px;
}
.tag.roam {
  background: #4a2f6b;
  color: #e0c8ff;
}
.go {
  flex: none;
  padding: 6px 14px;
  border: none;
  border-radius: 6px;
  background: #ffcb05;
  color: #1e1e24;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.go:disabled {
  opacity: 0.35;
  cursor: default;
}
.balls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin: 10px 0 0;
  color: #c8c8d0;
  font-size: 12px;
}
.ball {
  display: inline-flex;
  align-items: center;
  gap: 2px;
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
  margin-top: 14px;
}
.later {
  flex: 1;
  height: 36px;
  border: 1px solid #3a3a44;
  border-radius: 6px;
  background: transparent;
  color: #c8c8d0;
  font: inherit;
  cursor: pointer;
}
</style>
