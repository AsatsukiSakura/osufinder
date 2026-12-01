<template>
  <Teleport to="body">
    <Transition name="dialog">
      <div v-if="dialogState.open" class="dialog-backdrop" @click.self="closeDialog(false)">
        <div class="dialog-panel" role="dialog" aria-modal="true" :aria-label="dialogState.title">
          <h3 class="dialog-title">{{ dialogState.title }}</h3>
          <p class="dialog-message">{{ dialogState.message }}</p>
          <div class="dialog-actions">
            <button ref="cancelBtnRef" type="button" class="btn btn-secondary" @click="closeDialog(false)">
              {{ dialogState.cancelText }}
            </button>
            <button
              ref="confirmBtnRef"
              type="button"
              class="btn"
              :class="dialogState.danger ? 'btn-danger-solid' : 'btn-primary'"
              @click="closeDialog(true)"
            >
              {{ dialogState.confirmText }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { dialogState, closeDialog } from '../composables/useDialog'

const confirmBtnRef = ref<HTMLButtonElement | null>(null)
const cancelBtnRef = ref<HTMLButtonElement | null>(null)

watch(
  () => dialogState.open,
  async (open) => {
    if (open) {
      await nextTick()
      confirmBtnRef.value?.focus()
    }
  }
)

function onKeydown(e: KeyboardEvent) {
  if (!dialogState.open) return
  if (e.key === 'Escape') {
    e.preventDefault()
    closeDialog(false)
  } else if (e.key === 'Enter' && document.activeElement !== cancelBtnRef.value) {
    e.preventDefault()
    closeDialog(true)
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1300;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: var(--bg-overlay);
  backdrop-filter: blur(6px);
}

.dialog-panel {
  width: min(420px, 100%);
  padding: 26px;
  border-radius: var(--radius-lg);
  background: var(--bg-elevated);
  border: 1px solid var(--border-default);
  box-shadow: var(--shadow-pop), var(--surface-highlight);
}

.dialog-title {
  margin: 0 0 10px;
  font-size: var(--font-size-xl);
  font-weight: 700;
  color: var(--text-primary);
}

.dialog-message {
  margin: 0 0 22px;
  font-size: var(--font-size-base);
  line-height: 1.65;
  color: var(--text-muted);
  word-break: break-word;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.dialog-enter-active,
.dialog-leave-active {
  transition: opacity 0.18s ease;
}

.dialog-enter-active .dialog-panel,
.dialog-leave-active .dialog-panel {
  transition: transform 0.18s ease;
}

.dialog-enter-from,
.dialog-leave-to {
  opacity: 0;
}

.dialog-enter-from .dialog-panel,
.dialog-leave-to .dialog-panel {
  transform: translateY(10px) scale(0.98);
}
</style>
