<template>
  <EditorShell
    :is-edit="isEdit"
    edit-label="编辑赛事"
    add-label="创建赛事"
    :last-updated="lastUpdated"
    @save="handleSave"
    @delete="() => remove(props.tournament?.id)"
  >
    <template #actions>
      <slot name="actions" />
    </template>

    <div class="meta-grid">
      <div class="field-group">
        <label class="field-label">赛事名称 <span class="required">*</span></label>
        <input v-model="form.name" class="input" placeholder="请输入赛事名称" />
      </div>

      <div class="field-group">
        <label class="field-label">届次</label>
        <input v-model="form.edition" class="input" placeholder="如：第3届、2024夏季赛 等" />
      </div>
    </div>

    <!-- 规模/赛制模块 -->
    <div class="field-group">
      <label class="field-label">规模设置</label>
      <div class="size-row">
        <div class="size-field">
          <span class="size-label">队伍人数 (ts)</span>
          <input v-model.number="form.ts" type="number" class="input size-input" min="1" />
        </div>
        <div class="size-field">
          <span class="size-label">上场人数 (ms)</span>
          <input v-model.number="form.ms" type="number" class="input size-input" min="1" :max="form.ts" />
        </div>
      </div>
      <p v-if="form.ts > 0 && form.ms > form.ts" class="hint size-error">上场人数不能超过队伍人数</p>
      <p v-else-if="form.ts > 0 && form.ms > 0" class="hint muted">{{ form.ts }}v{{ form.ms }} 赛制</p>
    </div>

    <!-- 名次设置 -->
    <RankSetEditor v-model="form.rankSet" />

    <!-- 队伍管理 -->
    <div class="field-group">
      <div class="records-label-row">
        <label class="field-label field-label--icon">
          <AppIcon name="trophy" :size="15" />
          <span>参赛队伍</span>
        </label>
        <button type="button" class="btn-add-record" @click="addTeam">+ 添加队伍</button>
      </div>

      <div v-if="form.teams.length" class="teams-list">
        <template v-for="(team, i) in form.teams" :key="team._id">
          <!-- 编辑模式 -->
          <TeamEditor
            v-if="editingIndex === i"
            :team="team"
            :index="i"
            :all-players="allPlayers"
            @save="(data) => updateTeam(i, data)"
            @cancel="editingIndex = -1"
          />
          <!-- 紧凑展示卡片 -->
          <div v-else class="team-card-compact">
            <span class="team-index">#{{ i + 1 }}</span>
            <div class="team-compact-info">
              <span class="team-compact-name">{{ team.name }}</span>
              <span class="team-compact-meta">{{ team.members.length }} 名队员</span>
            </div>
            <div class="rank-picker">
              <button
                type="button"
                class="rank-picker-btn"
                :class="getPodiumBgClass(team.rank)"
                @click="toggleRankPicker(i)"
              >
                <span>{{ team.rank || '未设置' }}</span>
                <span class="rank-picker-arrow">▾</span>
              </button>
              <div v-if="openRankPicker === i" class="rank-picker-drop">
                <button
                  type="button"
                  class="rank-picker-opt rank-picker-opt--none"
                  @click="setRank(i, '')"
                >未设置</button>
                <button
                  v-for="opt in rankOptions"
                  :key="opt.value"
                  type="button"
                  class="rank-picker-opt"
                  :class="opt.class"
                  @click="setRank(i, opt.value)"
                >{{ opt.label }}</button>
              </div>
            </div>
            <div class="team-compact-actions">
              <button type="button" class="btn btn-sm btn-secondary" @click="editingIndex = i">编辑</button>
              <button type="button" class="icon-btn record-remove" @click="removeTeam(i)">×</button>
            </div>
          </div>
        </template>
      </div>

      <!-- 新建队伍 -->
      <TeamEditor
        v-if="showNewTeam"
        :index="form.teams.length"
        :all-players="allPlayers"
        @save="confirmNewTeam"
        @cancel="showNewTeam = false"
      />
    </div>
  </EditorShell>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { playersRepo, tournamentRepo, type TournamentInput } from '../db'
import { useEditor } from '../composables/useEditor'
import { useEntityCrud } from '../composables/useEntityCrud'
import { showToast } from '../composables/useToast'
import { DEFAULT_RANK_SET, formatRankRange, getPodiumBgClass, getPodiumTierForRange } from '../utils/rank'
import AppIcon from './AppIcon.vue'
import EditorShell from './EditorShell.vue'
import TeamEditor from './TeamEditor.vue'
import RankSetEditor from './RankSetEditor.vue'
import type { Player, RankSetItem, Tournament } from '../types'

interface FormTeam {
  _id: string
  name: string
  members: number[]
  rank: string
}

const props = defineProps<{ tournament?: Tournament | null }>()
const emit = defineEmits<{
  (e: 'saved'): void
  (e: 'deleted'): void
}>()

const { isEdit, lastUpdated, refreshLastUpdated } = useEditor(() => props.tournament)
const allPlayers = ref<Player[]>([])

const { save, remove } = useEntityCrud<TournamentInput, TournamentInput, number>(tournamentRepo, {
  isEdit,
  emit,
  label: '这场赛事',
  refreshLastUpdated
})

const rankOptions = computed(() => {
  const sorted = [...form.rankSet].sort((a, b) => a.l - b.l)
  return sorted.map((item) => {
    const value = formatRankRange(item)
    const tier = getPodiumTierForRange(item)
    return {
      value,
      label: value,
      class: tier ? `rank-picker-opt--${tier}` : 'rank-picker-opt--range'
    }
  })
})

function normalizeRank(raw: string | undefined, rankSet: RankSetItem[]): string {
  if (!raw) return ''
  const sorted = [...rankSet].sort((a, b) => a.l - b.l)
  const match = sorted.find((opt) => formatRankRange(opt) === raw)
  return match ? raw : ''
}

let teamIdCounter = Date.now()
const form = reactive<{
  name: string
  edition: string
  ts: number
  ms: number
  rankSet: RankSetItem[]
  teams: FormTeam[]
}>({
  name: '',
  edition: '',
  ts: 0,
  ms: 0,
  rankSet: [],
  teams: []
})

const editingIndex = ref(-1)
const showNewTeam = ref(false)
const openRankPicker = ref(-1)

function syncFromProps(tournament: Tournament | null | undefined) {
  const initialRankSet = (tournament?.rankSet?.length ? tournament.rankSet : DEFAULT_RANK_SET).map((s) => ({ ...s }))
  form.name = tournament?.name || ''
  form.edition = tournament?.edition || ''
  form.ts = tournament?.ts || 0
  form.ms = tournament?.ms || 0
  form.rankSet = initialRankSet
  form.teams = (tournament?.teams || []).map((t) => ({
    _id: t._id || 't' + (teamIdCounter++),
    name: t.name || '',
    members: ((t.members || []) as (number | { osuUid: number })[]).map((m) =>
      typeof m === 'object' ? Number(m.osuUid) : Number(m)
    ).filter((uid) => uid > 0),
    rank: normalizeRank(t.rank, initialRankSet)
  }))
  editingIndex.value = -1
  showNewTeam.value = false
  openRankPicker.value = -1
}

watch(() => props.tournament, syncFromProps, { immediate: true })

watch(
  () => form.rankSet,
  (nextSet) => {
    const valid = new Set(nextSet.map(formatRankRange))
    let cleared = 0
    for (const team of form.teams) {
      if (team.rank && !valid.has(team.rank)) {
        team.rank = ''
        cleared++
      }
    }
    if (cleared > 0) {
      showToast(`已同步清除 ${cleared} 支队伍失效的名次`, 'info')
    }
  },
  { deep: true }
)

function toggleRankPicker(i: number) {
  openRankPicker.value = openRankPicker.value === i ? -1 : i
}

function setRank(i: number, value: string) {
  form.teams[i].rank = value
  openRankPicker.value = -1
}

function addTeam() { showNewTeam.value = true }
function confirmNewTeam(data: { name: string; members: number[] }) {
  form.teams.push({ _id: 't' + (teamIdCounter++), rank: '', ...data })
  showNewTeam.value = false
}
function updateTeam(i: number, data: { name: string; members: number[] }) {
  Object.assign(form.teams[i], data)
  editingIndex.value = -1
}
function removeTeam(i: number) { form.teams.splice(i, 1) }

function buildData(): TournamentInput {
  return {
    name: form.name,
    edition: form.edition,
    ts: form.ts || 0,
    ms: form.ms || 0,
    rankSet: form.rankSet.map((s) => ({ l: s.l, r: s.r })),
    teams: form.teams.map((t) => ({
      _id: t._id,
      name: t.name.trim(),
      members: [...t.members],
      rank: t.rank
    }))
  }
}

function validateForm(): string | undefined {
  if (!form.name.trim()) return '请填写赛事名称'
  if (form.ts > 0 && form.ms > form.ts) return '上场人数不能超过队伍人数'

  const teamNames = new Set<string>()
  for (const team of form.teams) {
    const name = team.name.trim()
    if (!name) return '存在未命名的队伍，请补全或删除'
    if (teamNames.has(name)) return `队伍名称「${name}」重复`
    teamNames.add(name)
  }

  const sorted = [...form.rankSet].sort((a, b) => a.l - b.l)
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].l <= sorted[i - 1].r) {
      return `名次区间「${formatRankRange(sorted[i - 1])}」与「${formatRankRange(sorted[i])}」重叠`
    }
  }
}

async function handleSave() {
  await save({
    buildData,
    validate: validateForm,
    id: props.tournament?.id
  })
}

function onDocClick(e: MouseEvent) {
  const target = e.target as HTMLElement | null
  if (!target?.closest('.rank-picker')) {
    openRankPicker.value = -1
  }
}

onMounted(async () => {
  document.addEventListener('click', onDocClick)
  allPlayers.value = await playersRepo.getAll()
})
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))
</script>

<style scoped>
.meta-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

@media (min-width: 640px) {
  .meta-grid {
    grid-template-columns: 1.4fr 1fr;
  }
}

.field-label--icon {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.size-row {
  display: flex;
  align-items: flex-end;
  gap: 12px;
}

.size-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  max-width: 140px;
}

.size-label {
  font-size: var(--font-size-xs);
  font-weight: 500;
  color: var(--text-muted);
}

.size-input {
  width: 100%;
  padding: 10px 12px;
  font-size: var(--font-size-base);
  text-align: center;
}

.size-error {
  color: var(--color-level-red);
}

.teams-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.team-card-compact {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding: 12px 14px;
  background: var(--bg-item);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-default);
}

.team-compact-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 120px;
}

.team-compact-name {
  font-weight: 600;
  font-size: var(--font-size-base);
  color: var(--text-primary);
}

.team-compact-meta {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

.team-compact-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

/* 名次选择器 */
.rank-picker {
  position: relative;
  flex-shrink: 0;
}

.rank-picker-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 92px;
  padding: 6px 11px;
  font-size: var(--font-size-xs);
  font-weight: 700;
  font-family: var(--font-family-mono);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  background: var(--bg-card);
  color: var(--text-primary);
  cursor: pointer;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.rank-picker-btn:hover {
  border-color: var(--border-focus);
}

.rank-picker-arrow {
  font-size: var(--font-size-xs);
  color: currentColor;
  opacity: 0.7;
  margin-left: auto;
}

.rank-picker-drop {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 100;
  min-width: 146px;
  background: var(--bg-elevated);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-pop);
  padding: 5px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.rank-picker-opt {
  display: flex;
  align-items: center;
  width: 100%;
  padding: 7px 10px;
  font-size: var(--font-size-xs);
  font-weight: 600;
  font-family: var(--font-family-mono);
  text-align: left;
  border: none;
  border-left: 3px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}

.rank-picker-opt:hover {
  background: var(--bg-item-hover);
  color: var(--text-primary);
}

.rank-picker-opt--none {
  color: var(--text-muted);
  font-weight: 400;
  font-family: var(--font-family-base);
}

.rank-picker-opt--gold {
  border-left-color: var(--podium-gold-end);
}
.rank-picker-opt--gold:hover {
  background: rgba(245, 158, 11, 0.14);
}

.rank-picker-opt--silver {
  border-left-color: var(--podium-silver-end);
}
.rank-picker-opt--silver:hover {
  background: rgba(148, 163, 184, 0.16);
}

.rank-picker-opt--bronze {
  border-left-color: var(--podium-bronze-end);
}
.rank-picker-opt--bronze:hover {
  background: rgba(217, 119, 6, 0.16);
}
</style>
