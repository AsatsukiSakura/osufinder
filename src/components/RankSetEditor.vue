<template>
  <div class="field-group">
    <label class="field-label">名次设置</label>

    <div class="rank-tags-container">
      <div
        v-for="(item, i) in items"
        :key="i"
        class="rank-tag"
        :class="podiumClass(item)"
      >
        <span class="rank-tag-text">{{ formatRankRange(item) }}</span>
        <button type="button" class="rank-tag-remove" @click="remove(i)">×</button>
      </div>

      <!-- 添加弹窗 -->
      <div v-if="showAdd" class="rank-add-popup">
        <input
          v-model="newL"
          type="number"
          class="rank-add-input"
          placeholder="起始"
          min="1"
          @keydown.enter.prevent="handleAdd"
        />
        <span class="rank-add-sep">~</span>
        <input
          v-model="newR"
          type="number"
          class="rank-add-input"
          placeholder="结束"
          :min="newL"
          @keydown.enter.prevent="handleAdd"
        />
        <button type="button" class="rank-add-confirm" @click="handleAdd">✓</button>
        <button type="button" class="rank-add-cancel" @click="cancelAdd">×</button>
      </div>

      <button v-else type="button" class="rank-add-btn" @click="showAdd = true">
        <span class="add-icon">+</span>
        <span>添加名次区间</span>
      </button>
    </div>

    <p v-if="addError" class="hint rank-add-error">{{ addError }}</p>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import type { RankSetItem } from '../types'
import { formatRankRange, getPodiumTierForRange } from '../utils/rank'

const props = withDefaults(defineProps<{
  modelValue?: RankSetItem[]
}>(), {
  modelValue: () => []
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: RankSetItem[]): void
}>()

const items = computed(() => props.modelValue)

const showAdd = ref(false)
const newL = ref('')
const newR = ref('')
const addError = ref('')

function podiumClass(item: RankSetItem) {
  const tier = getPodiumTierForRange(item)
  return tier ? ['rank-tag--podium', `podium-bg--${tier}`] : ''
}

function validate(l: number, r: number): string | null {
  if (!l || l < 1) return '起始名次必须 ≥ 1'
  if (!r || r < l) return '结束名次必须 ≥ 起始名次'
  const s = [...items.value].sort((a, b) => a.l - b.l)
  for (const item of s) {
    if (!(r < item.l || l > item.r)) {
      return `与「${formatRankRange(item)}」区间重叠`
    }
  }
  return null
}

function handleAdd() {
  const l = parseInt(newL.value, 10)
  const r = parseInt(newR.value, 10)
  const err = validate(l, r)
  if (err) {
    addError.value = err
    return
  }
  emit('update:modelValue', [...items.value, { l, r }])
  cancelAdd()
}

function cancelAdd() {
  showAdd.value = false
  newL.value = ''
  newR.value = ''
  addError.value = ''
}

function remove(i: number) {
  emit('update:modelValue', items.value.filter((_, idx) => idx !== i))
}
</script>

<style scoped>
.rank-tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
}

.rank-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: var(--bg-chip);
  border: 1px solid var(--border-divider);
  border-radius: 999px;
  font-size: var(--font-size-sm);
  font-weight: 700;
  font-family: var(--font-family-mono);
  color: var(--text-secondary);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.rank-tag:hover {
  transform: translateY(-1px);
  box-shadow: var(--shadow-card);
}

.rank-tag--podium {
  border-color: transparent;
}

.rank-tag-text {
  letter-spacing: 0.02em;
}

.rank-tag-remove {
  width: 18px;
  height: 18px;
  border: none;
  background: rgba(0, 0, 0, 0.12);
  border-radius: 50%;
  color: inherit;
  font-size: var(--font-size-sm);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s ease, color 0.15s ease;
}

.rank-tag:hover .rank-tag-remove {
  background: rgba(0, 0, 0, 0.22);
}

.rank-tag-remove:hover {
  background: var(--color-level-red);
  color: #ffffff;
}

.rank-add-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 13px;
  background: var(--bg-item);
  border: 1px dashed var(--border-default);
  border-radius: 999px;
  font-size: var(--font-size-xs);
  font-weight: 500;
  font-family: inherit;
  color: var(--text-muted);
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.rank-add-btn:hover {
  border-color: var(--border-focus);
  color: var(--text-primary);
}

.add-icon {
  font-size: var(--font-size-md);
  font-weight: 600;
  line-height: 1;
}

.rank-add-popup {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 6px;
  background: var(--bg-item);
  border: 1px solid var(--border-focus);
  border-radius: var(--radius-md);
}

.rank-add-input {
  width: 60px;
  padding: 5px 6px;
  font-size: var(--font-size-xs);
  font-family: var(--font-family-mono);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  background: var(--bg-input);
  color: var(--text-primary);
  text-align: center;
}

.rank-add-input:focus {
  outline: none;
  border-color: var(--border-focus);
}

.rank-add-sep {
  color: var(--text-muted);
  font-weight: 600;
}

.rank-add-confirm,
.rank-add-cancel {
  width: 26px;
  height: 26px;
  border: none;
  border-radius: var(--radius-sm);
  font-size: var(--font-size-sm);
  cursor: pointer;
  transition: opacity 0.15s ease, background 0.15s ease, color 0.15s ease;
}

.rank-add-confirm {
  background: var(--color-level-green);
  color: #ffffff;
}

.rank-add-confirm:hover {
  opacity: 0.88;
}

.rank-add-cancel {
  background: var(--bg-chip);
  color: var(--text-muted);
}

.rank-add-cancel:hover {
  background: var(--color-level-red);
  color: #ffffff;
}

.rank-add-error {
  color: var(--color-level-red);
}
</style>
