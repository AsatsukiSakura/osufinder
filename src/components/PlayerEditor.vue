<template>
  <EditorShell
    :is-edit="isEdit"
    edit-label="编辑玩家档案"
    add-label="添加玩家档案"
    :last-updated="lastUpdated"
    @save="handleSave"
    @delete="() => remove(form.osuUid)"
  >
    <template #actions>
      <slot name="actions" />
    </template>

    <section class="editor-section">
      <div class="editor-section__title">基础身份</div>

      <!-- osu UID -->
      <div class="field-group">
        <label class="field-label">osu UID <span class="required">*</span></label>
        <div class="uid-row">
          <input
            :value="form.osuUidInput"
            @input="onOsuUidInput"
            class="input uid-input"
            placeholder="请输入 osu 用户 ID"
            :disabled="isEdit"
          />
          <button
            v-if="!isEdit"
            type="button"
            class="btn btn-secondary btn-sm"
            :disabled="fetchingOsu || !form.osuUidInput"
            @click="fetchOsuPlayer"
          >
            {{ fetchingOsu ? '获取中...' : '从 osu! 获取' }}
          </button>
        </div>
        <p v-if="isEdit" class="hint muted">UID 为主键标识，创建后不可修改</p>
      </div>

      <!-- 反向搜索：通过用户名查 UID -->
      <div v-if="!isEdit" class="field-group">
        <label class="field-label">通过 osu! 用户名反查 UID</label>
        <div class="uid-row">
          <input
            v-model="usernameSearch"
            class="input uid-input"
            placeholder="输入 osu! 用户名，如 peppy"
            @keydown.enter.prevent="searchByUsername"
          />
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            :disabled="searchingUsername || !usernameSearch.trim()"
            @click="searchByUsername"
          >
            {{ searchingUsername ? '搜索中...' : '搜索' }}
          </button>
        </div>
      </div>

      <!-- 个人称呼 -->
      <div class="field-group">
        <label class="field-label">个人称呼 <span class="hint muted">(点击标签设为主显示名)</span></label>
        <div class="tag-wrapper">
          <span
            v-for="(n, i) in form.nicknames"
            :key="'n' + i"
            class="tag-chip"
            :class="{ 'tag-chip--primary': form.primaryNickIndex === i }"
            @click="togglePrimary(i)"
            :title="form.primaryNickIndex === i ? '当前主显示名，点击取消' : '点击设为主显示名'"
          >
            {{ n }}<button type="button" class="icon-btn tag-remove" @click.stop="removeNickname(i)">×</button>
          </span>
          <input
            v-model="nickInput"
            class="tag-input"
            placeholder="回车或失焦添加"
            @keydown.enter.prevent="addNickname"
            @blur="addNickname"
          />
        </div>
      </div>
    </section>

    <section class="editor-section">
      <div class="editor-section__title">联系方式</div>
      <div class="contacts-form-grid">
        <TagField
          v-for="field in CONTACT_FIELDS"
          :key="field.type"
          v-model="form.contacts[field.type]"
          :label="field.editorLabel"
          :icon="field.icon"
        />
      </div>
    </section>

    <section class="editor-section">
      <div class="records-label-row">
        <label class="field-label field-label--icon">
          <AppIcon name="clipboard" :size="15" />
          <span>事迹记录</span>
        </label>
        <button type="button" class="btn-add-record" @click="addRecord">+ 添加记录</button>
      </div>

      <div v-if="form.records.length" class="records-list">
        <div v-for="(r, i) in form.records" :key="r.id" class="record-item">
          <div class="record-header">
            <LevelPicker v-model="r.level" />
            <button type="button" class="icon-btn record-remove" @click="removeRecord(i)">×</button>
          </div>
          <textarea v-model="r.text" class="textarea" rows="2" placeholder="输入记录内容..."></textarea>
        </div>
      </div>

      <div v-if="showNewRecord" class="record-item record-item--new">
        <div class="record-header">
          <LevelPicker v-model="newRecordLevel" />
          <div class="new-record-actions">
            <button type="button" class="btn btn-sm btn-secondary" @click="cancelNewRecord">取消</button>
            <button type="button" class="btn btn-sm btn-primary" @click="confirmNewRecord">确认</button>
          </div>
        </div>
        <textarea
          v-model="newRecordText" class="textarea" rows="2"
          placeholder="输入记录内容，回车或点击确认添加..."
          @keydown.enter.prevent="confirmNewRecord"
        ></textarea>
      </div>
    </section>
  </EditorShell>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { playersRepo, tournamentRepo, type PlayerCreateInput, type PlayerUpdateInput } from '../db'
import { useEditor } from '../composables/useEditor'
import { useEntityCrud } from '../composables/useEntityCrud'
import { showToast } from '../composables/useToast'
import { fetchOsuUser, fetchOsuUserByName } from '../api/osu'
import { CONTACT_FIELDS } from '../utils/player'
import AppIcon from './AppIcon.vue'
import EditorShell from './EditorShell.vue'
import TagField from './TagField.vue'
import LevelPicker from './LevelPicker.vue'
import type { Player, PlayerContacts, PlayerRecord, Level } from '../types'

const props = defineProps<{ player?: Player | null }>()
const emit = defineEmits<{
  (e: 'saved'): void
  (e: 'deleted'): void
}>()

const { isEdit, lastUpdated, refreshLastUpdated } = useEditor(() => props.player)

async function buildDeleteMessage(uid: number): Promise<string> {
  const referenced = await tournamentRepo.findByPlayerOsuUid(uid)
  if (referenced.length === 0) {
    return '确定要删除这位玩家吗？此操作不可撤销。'
  }
  const sample = referenced.slice(0, 2).map((t) => `「${t.name}」`).join('、')
  return `该玩家仍在 ${referenced.length} 场赛事（如${sample}）中被引用，删除后对应队员将仅显示 UID。确定要删除吗？`
}

const { save, remove } = useEntityCrud<PlayerCreateInput, PlayerUpdateInput, number>(playersRepo, {
  isEdit,
  emit,
  label: '这位玩家',
  refreshLastUpdated,
  getDeleteMessage: buildDeleteMessage
})

const form = reactive<{
  osuUid: number | null
  osuUidInput: string
  nicknames: string[]
  primaryNickIndex: number
  contacts: PlayerContacts
  records: PlayerRecord[]
}>({
  osuUid: null,
  osuUidInput: '',
  nicknames: [],
  primaryNickIndex: 0,
  contacts: { qq: [], bili: [], discord: [], twitter: [] },
  records: []
})

const nickInput = ref('')
const showNewRecord = ref(false)
const newRecordText = ref('')
const newRecordLevel = ref<Level>('green')

function syncFromProps(player: Player | null | undefined) {
  form.osuUid = player?.osuUid ?? null
  form.osuUidInput = player ? String(player.osuUid) : ''
  form.nicknames = [...(player?.nicknames || [])]
  form.primaryNickIndex = player?.primaryNickIndex ?? 0
  form.contacts = {
    qq: [...(player?.contacts?.qq || [])],
    bili: [...(player?.contacts?.bili || [])],
    discord: [...(player?.contacts?.discord || [])],
    twitter: [...(player?.contacts?.twitter || [])]
  }
  form.records = (player?.records || []).map((r) => ({ ...r }))
  nickInput.value = ''
  showNewRecord.value = false
  newRecordText.value = ''
  newRecordLevel.value = 'green'
}

watch(() => props.player, syncFromProps, { immediate: true })

// ---- 昵称 ----
function addNickname() {
  const val = nickInput.value.trim()
  if (!val) {
    nickInput.value = ''
    return
  }
  if (!form.nicknames.includes(val)) {
    form.nicknames.push(val)
  }
  nickInput.value = ''
}
function removeNickname(index: number) {
  form.nicknames.splice(index, 1)
  if (form.primaryNickIndex >= form.nicknames.length) {
    form.primaryNickIndex = Math.max(0, form.nicknames.length - 1)
  } else if (index < form.primaryNickIndex) {
    form.primaryNickIndex--
  }
}
function togglePrimary(idx: number) {
  form.primaryNickIndex = form.primaryNickIndex === idx ? 0 : idx
}

// ---- UID ----
const fetchingOsu = ref(false)

function onOsuUidInput(e: Event) {
  const el = e.target as HTMLInputElement
  const filtered = el.value.replace(/\D/g, '')
  form.osuUidInput = filtered
  el.value = filtered
}

async function fetchOsuPlayer() {
  const uid = Number(form.osuUidInput)
  if (!uid || uid < 1) return
  fetchingOsu.value = true
  try {
    const user = await fetchOsuUser(uid)
    if (!user) {
      showToast('未找到该 UID 对应的 osu! 玩家', 'error')
      return
    }
    if (form.nicknames.length === 0 && user.username) {
      form.nicknames.push(user.username)
    }
    showToast(`已获取 osu! 玩家: ${user.username}`, 'success')
  } catch (err) {
    showToast(err instanceof Error ? err.message : '获取失败', 'error')
  } finally {
    fetchingOsu.value = false
  }
}

// ---- 反向搜索：用户名 → UID ----
const usernameSearch = ref('')
const searchingUsername = ref(false)

async function searchByUsername() {
  const name = usernameSearch.value.trim()
  if (!name) return
  searchingUsername.value = true
  try {
    const user = await fetchOsuUserByName(name)
    if (!user) {
      showToast(`未找到 osu! 玩家: ${name}`, 'error')
      return
    }
    form.osuUidInput = String(user.id)
    if (form.nicknames.length === 0 && user.username) {
      form.nicknames.push(user.username)
    }
    showToast(`已找到 osu! 玩家: ${user.username} (UID: ${user.id})`, 'success')
  } catch (err) {
    showToast(err instanceof Error ? err.message : '搜索失败', 'error')
  } finally {
    searchingUsername.value = false
  }
}

// ---- 记录 ----
function addRecord() { showNewRecord.value = true; newRecordText.value = ''; newRecordLevel.value = 'green' }
function cancelNewRecord() { showNewRecord.value = false; newRecordText.value = '' }
function confirmNewRecord() {
  const text = newRecordText.value.trim()
  if (!text) return
  form.records.push({ id: Date.now(), text, level: newRecordLevel.value })
  showNewRecord.value = false; newRecordText.value = ''
}
function removeRecord(index: number) { form.records.splice(index, 1) }

// ---- 保存 / 删除 ----
function buildData(): PlayerUpdateInput {
  addNickname()
  return {
    nicknames: JSON.parse(JSON.stringify(form.nicknames)),
    primaryNickIndex: form.primaryNickIndex,
    contacts: JSON.parse(JSON.stringify(form.contacts)),
    records: JSON.parse(JSON.stringify(form.records))
  }
}

function buildCreateData(): PlayerCreateInput {
  return {
    osuUid: Number(form.osuUidInput),
    ...buildData()
  }
}

async function handleSave() {
  await save({
    buildData,
    buildCreateData,
    validate() {
      if (!form.osuUidInput) return '请填写 osu UID'
      const uid = Number(form.osuUidInput)
      if (!uid || uid < 1) return 'osu UID 必须是正整数'
    },
    id: form.osuUid,
    onError(err) {
      const e = err as { message?: string; name?: string }
      const msg = String(e.message || err)
      if (msg.includes('Key already exists') || e.name === 'ConstraintError')
        showToast('该 osu UID 已存在', 'error')
      else
        showToast('保存失败', 'error')
      console.error(err)
    }
  })
}
</script>

<style scoped>
.editor-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 18px;
  border-top: 1px solid var(--border-divider);
}

.editor-section:first-of-type {
  padding-top: 0;
  border-top: none;
}

.editor-section__title {
  font-size: var(--font-size-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
}

.contacts-form-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

@media (min-width: 640px) {
  .contacts-form-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.field-label--icon {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
</style>
