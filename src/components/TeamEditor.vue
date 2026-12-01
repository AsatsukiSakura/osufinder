<template>
  <div class="team-card card--bordered">
    <div class="team-header">
      <span class="team-index">{{ isNew ? '新队伍' : '#' + (index + 1) }}</span>
      <div class="new-record-actions">
        <button type="button" class="btn btn-sm btn-secondary" @click="$emit('cancel')">取消</button>
        <button type="button" class="btn btn-sm btn-primary" @click="confirm">确认</button>
      </div>
    </div>

    <div class="team-fields">
      <div class="team-field">
        <label class="field-label-sm">队伍名称</label>
        <input
          v-model="form.name"
          class="input"
          placeholder="队伍名称"
          @keydown.enter.prevent="confirm"
        />
      </div>

      <div class="team-field">
        <label class="field-label-sm">队员</label>
        <div class="tag-wrapper">
          <span v-for="(uid, mi) in form.members" :key="'m' + mi" class="tag-chip tag-chip--linked">
            {{ playerName(uid) }}
            <button type="button" class="icon-btn tag-remove" @click="removeMember(mi)">×</button>
          </span>
          <div class="member-search-wrap">
            <input
              v-model="memberInput"
              class="tag-input"
              placeholder="搜索玩家名称或UID，↑↓选择后回车添加..."
              @input="onSearch"
              @keydown.down.prevent="moveActive(1)"
              @keydown.up.prevent="moveActive(-1)"
              @keydown.enter.prevent="addActiveResult"
              @keydown.esc.prevent="closeDropdown"
              @focus="onSearch"
              @blur="onBlur"
            />
            <div v-if="searchResults?.length" class="member-dropdown" role="listbox">
              <div
                v-for="(p, idx) in searchResults"
                :key="p.osuUid"
                class="member-dropdown-item"
                :class="{ 'member-dropdown-item--active': idx === activeIndex }"
                role="option"
                :aria-selected="idx === activeIndex"
                @mouseenter="activeIndex = idx"
                @mousedown.prevent="selectMember(p)"
              >
                <span class="member-dd-name">{{ getPrimaryNickname(p) }}</span>
                <span class="member-dd-uid">#{{ p.osuUid }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { playersRepo } from '../db'
import { getPrimaryNickname } from '../utils/player'
import { useToast } from '../composables/useToast'
import type { Player, Team } from '../types'

const props = withDefaults(defineProps<{
  team?: Team | null
  index?: number
  allPlayers?: Player[]
}>(), {
  team: null,
  index: 0,
  allPlayers: undefined
})

const emit = defineEmits<{
  (e: 'save', data: { name: string; members: number[] }): void
  (e: 'cancel'): void
}>()

const isNew = computed(() => !props.team)
const localPlayers = ref<Player[]>([])
const playerPool = computed(() => props.allPlayers ?? localPlayers.value)
const playerNameMap = computed(() => {
  const map = new Map<number, string>()
  for (const p of playerPool.value) {
    map.set(p.osuUid, getPrimaryNickname(p))
  }
  return map
})

function playerName(uid: number | string): string {
  return playerNameMap.value.get(Number(uid)) || '#' + uid
}

const form = reactive({
  name: props.team?.name || '',
  members: [...(props.team?.members || [])]
})

watch(
  () => props.team,
  (next) => {
    form.name = next?.name || ''
    form.members = [...(next?.members || [])]
  }
)

const memberInput = ref('')
const searchResults = ref<Player[] | null>(null)
const activeIndex = ref(0)

let searchTimer: ReturnType<typeof setTimeout> | null = null
let blurTimer: ReturnType<typeof setTimeout> | null = null

function onSearch() {
  const kw = memberInput.value.trim()
  if (!kw) {
    searchResults.value = null
    activeIndex.value = 0
    return
  }
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(async () => {
    searchTimer = null
    const pool = playerPool.value.length > 0 ? playerPool.value : await playersRepo.getAll()
    if (!props.allPlayers && localPlayers.value.length === 0) {
      localPlayers.value = pool
    }
    const q = kw.toLowerCase()
    searchResults.value = pool
      .filter((p) => String(p.osuUid).includes(q) || (p.nicknames || []).some((n) => n.toLowerCase().includes(q)))
      .slice(0, 8)
    activeIndex.value = 0
  }, 180)
}

function moveActive(delta: number) {
  const list = searchResults.value
  if (!list?.length) return
  activeIndex.value = (activeIndex.value + delta + list.length) % list.length
}

function addActiveResult() {
  const list = searchResults.value
  if (list?.length) {
    selectMember(list[activeIndex.value] ?? list[0])
  }
}

function closeDropdown() {
  searchResults.value = null
  activeIndex.value = 0
}

function selectMember(player: Player) {
  const uid = Number(player.osuUid)
  if (uid && !form.members.includes(uid)) {
    form.members.push(uid)
  }
  memberInput.value = ''
  closeDropdown()
}

function onBlur() {
  if (blurTimer) clearTimeout(blurTimer)
  blurTimer = setTimeout(() => {
    blurTimer = null
    closeDropdown()
  }, 150)
}

function removeMember(i: number) {
  form.members.splice(i, 1)
}

const { showToast } = useToast()

function confirm() {
  if (!form.name.trim()) {
    showToast('队伍名称不能为空', 'error')
    return
  }
  emit('save', {
    name: form.name.trim(),
    members: [...form.members]
  })
}

onMounted(async () => {
  if (!props.allPlayers) {
    localPlayers.value = await playersRepo.getAll()
  }
})

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
  if (blurTimer) clearTimeout(blurTimer)
})
</script>

<style scoped>
.team-card {
  background: var(--bg-item);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.team-fields {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.team-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.field-label-sm {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--text-muted);
}

.tag-chip--linked {
  background: var(--gradient-primary);
  border-color: transparent;
  color: var(--text-on-primary);
  cursor: default;
}

.tag-chip--linked .tag-remove {
  color: rgba(255, 255, 255, 0.8);
}

.tag-chip--linked .tag-remove:hover {
  color: #ffffff;
}

.member-search-wrap {
  position: relative;
  flex: 1;
  min-width: 140px;
}

.member-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  background: var(--bg-elevated);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-pop);
  z-index: 60;
  max-height: 240px;
  overflow-y: auto;
  padding: 4px;
}

.member-dropdown-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background 0.12s ease;
}

.member-dropdown-item:hover,
.member-dropdown-item--active {
  background: var(--gradient-primary-soft);
}

.member-dd-name {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--text-primary);
}

.member-dd-uid {
  font-size: var(--font-size-xs);
  font-family: var(--font-family-mono);
  color: var(--text-muted);
}
</style>
