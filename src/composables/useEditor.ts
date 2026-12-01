import { computed, ref, toValue, watch, type MaybeRefOrGetter } from 'vue'
import { formatDateTime } from '../utils/format'
import type { Player, Tournament } from '../types'

export function useEditor(entitySource: MaybeRefOrGetter<Player | Tournament | null | undefined>) {
  const isEdit = computed(() => !!toValue(entitySource))
  const lastUpdated = ref('')

  function refreshLastUpdated(entity?: { updatedAt?: number } | null) {
    if (entity?.updatedAt) {
      lastUpdated.value = '最后更新: ' + formatDateTime(entity.updatedAt)
    } else {
      lastUpdated.value = ''
    }
  }

  watch(
    () => toValue(entitySource),
    (entity) => {
      refreshLastUpdated(entity)
    },
    { immediate: true }
  )

  return { isEdit, lastUpdated, refreshLastUpdated }
}
