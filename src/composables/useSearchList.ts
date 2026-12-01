import { computed, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import type { LocationQuery, RouteLocationNormalizedLoaded, Router } from 'vue-router'

export interface SearchQuerySync {
  route: RouteLocationNormalizedLoaded
  router: Router
  validSorts?: string[]
  extra?: () => Record<string, string>
  restoreExtra?: (query: LocationQuery) => void
}

export interface UseSearchListOptions<T> {
  pageSize?: number
  defaultSort: string
  fetcher: (keyword: string) => Promise<T[]>
  filter?: (items: T[]) => T[]
  sort: (items: T[], sortBy: string) => T[]
  canFocusShortcut?: () => boolean
  onBeforeLoad?: () => void
  onError?: (err: unknown) => void
  querySync?: SearchQuerySync
}

function queriesEqual(a: LocationQuery, b: Record<string, string>): boolean {
  const keysA = Object.keys(a).filter((k) => a[k] !== undefined && a[k] !== '')
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false
  return keysB.every((k) => String(a[k]) === b[k])
}

export function useSearchList<T>(options: UseSearchListOptions<T>) {
  const pageSize = options.pageSize ?? 18
  const keyword = ref('')
  const sortBy = ref(options.defaultSort)
  const searchInputRef = ref<HTMLInputElement | null>(null)
  const items = ref<T[]>([]) as Ref<T[]>
  const loading = ref(false)
  const currentPage = ref(1)
  const totalCount = ref(0)

  if (options.querySync) {
    const q = options.querySync.route.query
    if (typeof q.q === 'string') keyword.value = q.q
    if (typeof q.sort === 'string' && (!options.querySync.validSorts || options.querySync.validSorts.includes(q.sort))) {
      sortBy.value = q.sort
    }
    const pageNum = Number(q.page)
    if (Number.isInteger(pageNum) && pageNum >= 1) {
      currentPage.value = pageNum
    }
    options.querySync.restoreExtra?.(q)
  }

  const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / pageSize)))

  let requestSeq = 0
  let searchTimer: ReturnType<typeof setTimeout> | null = null

  function syncUrlQuery() {
    if (!options.querySync) return
    const next: Record<string, string> = {}
    const kw = keyword.value.trim()
    if (kw) next.q = kw
    if (sortBy.value !== options.defaultSort) next.sort = sortBy.value
    if (currentPage.value > 1) next.page = String(currentPage.value)
    if (options.querySync.extra) {
      for (const [k, v] of Object.entries(options.querySync.extra())) {
        if (v) next[k] = v
      }
    }
    if (!queriesEqual(options.querySync.route.query, next)) {
      options.querySync.router.replace({ query: next }).catch(() => {})
    }
  }

  async function load() {
    const seq = ++requestSeq
    loading.value = true
    options.onBeforeLoad?.()
    try {
      const fetched = await options.fetcher(keyword.value)
      if (seq !== requestSeq) return
      const filtered = options.filter ? options.filter(fetched) : fetched
      const sorted = options.sort(filtered, sortBy.value)
      totalCount.value = sorted.length
      if (currentPage.value > totalPages.value) {
        currentPage.value = totalPages.value
      }
      const start = (currentPage.value - 1) * pageSize
      items.value = sorted.slice(start, start + pageSize)
      syncUrlQuery()
    } catch (err) {
      if (seq !== requestSeq) return
      options.onError?.(err)
      items.value = []
      totalCount.value = 0
    } finally {
      if (seq === requestSeq) {
        loading.value = false
      }
    }
  }

  function resetAndLoad() {
    currentPage.value = 1
    return load()
  }

  function onSearchInput() {
    if (searchTimer) clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
      searchTimer = null
      resetAndLoad()
    }, 280)
  }

  function onSortChange() {
    resetAndLoad()
  }

  function clearSearch() {
    if (searchTimer) {
      clearTimeout(searchTimer)
      searchTimer = null
    }
    keyword.value = ''
    resetAndLoad()
  }

  function onGlobalKeydown(e: KeyboardEvent) {
    const target = e.target as HTMLElement | null
    const typing = !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
    const allowed = options.canFocusShortcut ? options.canFocusShortcut() : true
    if (e.key === '/' && !typing && allowed) {
      e.preventDefault()
      searchInputRef.value?.focus()
    }
  }

  onMounted(() => {
    load()
    window.addEventListener('keydown', onGlobalKeydown)
  })

  onBeforeUnmount(() => {
    if (searchTimer) {
      clearTimeout(searchTimer)
      searchTimer = null
    }
    window.removeEventListener('keydown', onGlobalKeydown)
  })

  return {
    keyword,
    sortBy,
    searchInputRef,
    items,
    loading,
    currentPage,
    totalCount,
    totalPages,
    load,
    resetAndLoad,
    onSearchInput,
    onSortChange,
    clearSearch
  }
}
