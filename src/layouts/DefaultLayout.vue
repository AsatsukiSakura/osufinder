<template>
  <div class="layout">
    <header class="mobile-bar">
      <button type="button" class="icon-btn mobile-bar__btn" aria-label="打开菜单" @click="drawerOpen = true">
        <AppIcon name="menu" :size="20" />
      </button>
      <router-link class="mobile-brand" to="/players/search">
        <span class="logo-badge logo-badge--sm">
          <img class="logo-icon" src="/favicon.ico" alt="osu!" />
        </span>
        <span>osu!Finder</span>
      </router-link>
      <button type="button" class="icon-btn mobile-bar__btn" aria-label="切换主题" @click="toggleTheme">
        <AppIcon :name="isDark ? 'sun' : 'moon'" :size="18" />
      </button>
    </header>

    <Transition name="backdrop">
      <div v-if="drawerOpen" class="drawer-backdrop" @click="drawerOpen = false"></div>
    </Transition>

    <aside class="sidebar" :class="{ 'sidebar--open': drawerOpen }">
      <div class="sidebar-header">
        <router-link class="logo-row" to="/players/search">
          <span class="logo-badge">
            <img class="logo-icon" src="/favicon.ico" alt="osu!" />
          </span>
          <div class="logo-text">
            <div class="logo-title-row">
              <h1 class="logo">osu!Finder</h1>
            </div>
            <span class="tagline">Local-First · 玩家与赛事</span>
          </div>
        </router-link>
        <button type="button" class="icon-btn sidebar-close" aria-label="关闭菜单" @click="drawerOpen = false">
          <AppIcon name="close" :size="18" />
        </button>
      </div>

      <nav class="nav" aria-label="主导航">
        <div v-for="group in menuGroups" :key="group.title" class="nav-group">
          <span class="nav-group-title">{{ group.title }}</span>
          <router-link
            v-for="item in group.items"
            :key="item.name"
            :to="item.path"
            class="nav-item"
            :class="{ 'nav-item--active': isNavActive(item) }"
          >
            <span class="nav-icon"><AppIcon :name="item.icon" :size="18" /></span>
            <span class="nav-label">{{ item.title }}</span>
          </router-link>
        </div>
      </nav>

      <div class="sidebar-footer">
        <div class="theme-segmented" role="group" aria-label="界面主题">
          <button
            v-for="opt in themeOptions"
            :key="opt.value"
            type="button"
            class="theme-seg-btn"
            :class="{ 'theme-seg-btn--active': mode === opt.value }"
            :title="opt.title"
            @click="setTheme(opt.value)"
          >
            <AppIcon :name="opt.icon" :size="14" />
            <span>{{ opt.label }}</span>
          </button>
        </div>
      </div>
    </aside>

    <main class="content">
      <div class="content-inner">
        <RouterView v-slot="{ Component }">
          <Transition name="page" mode="out-in">
            <component :is="Component" />
          </Transition>
        </RouterView>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
import { useTheme, type ThemeMode } from '../composables/useTheme'

const route = useRoute()
const router = useRouter()
const { mode, isDark, setTheme, toggleTheme } = useTheme()

const drawerOpen = ref(false)

const themeOptions: { value: ThemeMode; label: string; title: string; icon: string }[] = [
  { value: 'light', label: '浅色', title: '浅色主题', icon: 'sun' },
  { value: 'dark', label: '深色', title: '深色主题', icon: 'moon' },
  { value: 'system', label: '自动', title: '跟随系统主题', icon: 'monitor' }
]

interface MenuItem {
  name: string | symbol | undefined
  path: string
  title: string
  icon: string
}

const menuGroups = computed(() => {
  const layoutRoute = router.options.routes.find((r) => r.path === '/')
  const children = (layoutRoute?.children || []).filter(
    (child) => child.component && child.meta?.title && child.meta?.icon
  )

  const groups: { title: string; items: MenuItem[] }[] = []
  for (const child of children) {
    const groupTitle = (child.meta?.group as string) || '导航'
    let group = groups.find((g) => g.title === groupTitle)
    if (!group) {
      group = { title: groupTitle, items: [] }
      groups.push(group)
    }
    group.items.push({
      name: child.name,
      path: '/' + child.path,
      title: child.meta?.title as string,
      icon: child.meta?.icon as string
    })
  }
  return groups
})

function isNavActive(item: MenuItem): boolean {
  if (route.path === item.path) return true
  if (item.path === '/players/search' && route.name === 'players-detail') return true
  if (item.path === '/tournaments/search' && (route.name === 'tournaments-detail' || route.name === 'tournaments-add')) return true
  return false
}

watch(
  () => route.path,
  () => {
    drawerOpen.value = false
    window.scrollTo({ top: 0 })
  }
)
</script>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: 252px minmax(0, 1fr);
  min-height: 100dvh;
}

.mobile-bar {
  display: none;
}

.drawer-backdrop {
  display: none;
}

.sidebar {
  position: sticky;
  top: 0;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 22px 14px 16px;
  overflow-y: auto;
  background: var(--bg-glass);
  backdrop-filter: blur(18px);
  border-right: 1px solid var(--border-default);
}

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 6px;
}

.logo-row {
  display: flex;
  align-items: center;
  gap: 11px;
  text-decoration: none;
}

.logo-badge {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 11px;
  padding: 2px;
  background: var(--gradient-primary);
  box-shadow: var(--shadow-primary);
}

.logo-badge--sm {
  width: 30px;
  height: 30px;
  border-radius: 9px;
}

.logo-icon {
  width: 100%;
  height: 100%;
  border-radius: 9px;
  display: block;
  object-fit: cover;
}

.logo-badge--sm .logo-icon {
  border-radius: 7px;
}

.logo-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.logo {
  font-size: var(--font-size-xl);
  font-weight: 800;
  letter-spacing: -0.025em;
  color: var(--text-primary);
  line-height: 1.1;
}

.tagline {
  font-size: var(--font-size-tiny);
  color: var(--text-muted);
  letter-spacing: 0.02em;
}

.sidebar-close {
  display: none;
  color: var(--text-muted);
  padding: 6px;
  border-radius: var(--radius-sm);
}

.sidebar-close:hover {
  background: var(--bg-item-hover);
  color: var(--text-primary);
}

.nav {
  display: flex;
  flex-direction: column;
  gap: 20px;
  flex: 1;
}

.nav-group {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.nav-group-title {
  font-size: var(--font-size-tiny);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-faint);
  padding: 0 12px 6px;
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  color: var(--text-muted);
  text-decoration: none;
  font-size: var(--font-size-base);
  font-weight: 500;
  transition: background 0.16s ease, color 0.16s ease, transform 0.16s ease;
}

.nav-item:hover {
  background: var(--bg-item-hover);
  color: var(--text-primary);
}

.nav-item--active {
  background: var(--gradient-primary-soft);
  color: var(--text-primary);
  font-weight: 600;
}

.nav-item--active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 18px;
  border-radius: 0 3px 3px 0;
  background: var(--gradient-primary);
}

.nav-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  color: currentColor;
}

.nav-item--active .nav-icon {
  color: var(--brand-pink);
}

.nav-label {
  line-height: 1;
}

.sidebar-footer {
  padding: 14px 2px 0;
  border-top: 1px solid var(--border-divider);
}

.theme-segmented {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 3px;
  padding: 3px;
  background: var(--bg-input);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-md);
}

.theme-seg-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 7px 6px;
  border: none;
  border-radius: 9px;
  background: transparent;
  color: var(--text-muted);
  font-size: var(--font-size-xs);
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.theme-seg-btn:hover:not(.theme-seg-btn--active) {
  color: var(--text-primary);
}

.theme-seg-btn--active {
  background: var(--bg-card);
  color: var(--text-primary);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
}

.content {
  min-width: 0;
}

.content-inner {
  max-width: 1180px;
  margin: 0 auto;
  padding: 30px 36px 64px;
}

/* 页面切换动画 */
.page-enter-active,
.page-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: 1fr;
  }

  .mobile-bar {
    position: sticky;
    top: 0;
    z-index: 40;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 14px;
    background: var(--bg-glass);
    backdrop-filter: blur(16px);
    border-bottom: 1px solid var(--border-default);
  }

  .mobile-bar__btn {
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border-radius: var(--radius-md);
    background: var(--bg-item);
    border: 1px solid var(--border-default);
    color: var(--text-secondary);
  }

  .mobile-brand {
    display: flex;
    align-items: center;
    gap: 9px;
    font-size: var(--font-size-lg);
    font-weight: 800;
    letter-spacing: -0.02em;
    color: var(--text-primary);
    text-decoration: none;
  }

  .drawer-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 45;
    background: var(--bg-overlay);
    backdrop-filter: blur(2px);
  }

  .backdrop-enter-active,
  .backdrop-leave-active {
    transition: opacity 0.2s ease;
  }

  .backdrop-enter-from,
  .backdrop-leave-to {
    opacity: 0;
  }

  .sidebar {
    position: fixed;
    top: 0;
    left: 0;
    z-index: 50;
    width: 268px;
    max-width: 84vw;
    height: 100dvh;
    transform: translateX(-102%);
    transition: transform 0.24s cubic-bezier(0.4, 0, 0.2, 1);
    box-shadow: var(--shadow-pop);
  }

  .sidebar--open {
    transform: translateX(0);
  }

  .sidebar-close {
    display: inline-flex;
  }

  .content-inner {
    padding: 20px 16px 48px;
  }
}
</style>
