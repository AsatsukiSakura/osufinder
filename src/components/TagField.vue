<template>
  <div class="field-group">
    <label class="field-label field-label--icon">
      <AppIcon v-if="icon" :name="icon" :size="15" />
      <span>{{ label }}</span>
      <span v-if="hint" class="hint muted">{{ hint }}</span>
    </label>
    <div class="tag-wrapper">
      <span v-for="(item, i) in items" :key="i" class="tag-chip">
        {{ item }}
        <button type="button" class="icon-btn tag-remove" @click="remove(i)">×</button>
      </span>
      <input
        v-model="inputText"
        class="tag-input"
        :class="{ 'tag-input--error': dupFlash }"
        :placeholder="placeholder"
        @keydown.enter.prevent="add"
        @blur="add"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import AppIcon from './AppIcon.vue'

const props = withDefaults(defineProps<{
  modelValue?: string[]
  label: string
  icon?: string
  placeholder?: string
  hint?: string
}>(), {
  modelValue: () => [],
  icon: '',
  placeholder: '回车或失焦添加',
  hint: ''
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void
}>()

const inputText = ref('')
const items = computed(() => props.modelValue)
const dupFlash = ref(false)

function add() {
  const val = inputText.value.trim()
  if (!val) {
    inputText.value = ''
    return
  }
  const current = items.value
  if (current.includes(val)) {
    inputText.value = ''
    dupFlash.value = true
    setTimeout(() => { dupFlash.value = false }, 600)
    return
  }
  emit('update:modelValue', [...current, val])
  inputText.value = ''
}

function remove(index: number) {
  const current = items.value
  const arr = [...current]
  arr.splice(index, 1)
  emit('update:modelValue', arr)
}
</script>

<style scoped>
.field-label--icon {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
</style>
