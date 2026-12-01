<template>
  <div class="level-picker">
    <button
      v-for="lvl in levels"
      :key="lvl"
      type="button"
      class="level-btn"
      :class="['level-btn--' + lvl, { 'level-btn--active': modelValue === lvl }]"
      @click="$emit('update:modelValue', lvl)"
      :title="title(lvl)"
    >
      <span class="level-dot"></span>
    </button>
  </div>
</template>

<script setup lang="ts">
import type { Level } from '../types'
import { getLevelFullLabel } from '../utils/level'

withDefaults(defineProps<{
  modelValue?: Level
  levels?: Level[]
}>(), {
  modelValue: 'green',
  levels: () => ['green', 'yellow', 'red']
})

defineEmits<{
  (e: 'update:modelValue', value: Level): void
}>()

function title(lvl: Level) {
  return getLevelFullLabel(lvl)
}
</script>

<style scoped>
.level-picker {
  display: flex;
  gap: 6px;
}

.level-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid transparent;
  background: transparent;
  cursor: pointer;
  transition: transform 0.15s, border-color 0.15s;
}

.level-btn:hover {
  transform: scale(1.15);
}

.level-btn--active {
  border-color: currentColor;
}

.level-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  display: block;
}

.level-btn--green { color: var(--color-level-green); }
.level-btn--green .level-dot { background: var(--color-level-green); }

.level-btn--yellow { color: var(--color-level-yellow); }
.level-btn--yellow .level-dot { background: var(--color-level-yellow); }

.level-btn--red { color: var(--color-level-red); }
.level-btn--red .level-dot { background: var(--color-level-red); }
</style>
