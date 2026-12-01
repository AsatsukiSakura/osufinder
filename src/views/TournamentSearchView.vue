<template>
  <div class="search-view">
    <header class="view-hero">
      <div class="view-hero__text">
        <h2 class="view-hero__title">
          <span>赛事记录</span>
          <span class="view-hero__badge">{{ totalCount }} 场</span>
        </h2>
        <p class="view-hero__sub">管理赛事届次、赛制规模、名次区间与参赛队伍</p>
      </div>
      <router-link to="/tournaments/add" class="btn btn-primary">
        <AppIcon name="plus" :size="16" />
        <span>创建赛事</span>
      </router-link>
    </header>

    <div class="search-header">
      <div class="search-bar">
        <AppIcon name="search" :size="18" class="search-icon" />
        <input
          ref="searchInputRef"
          v-model="keyword"
          class="search-input"
          placeholder="搜索赛事名称 / 届次 / 队伍 / 队员..."
          @input="onSearchInput"
          @keydown.esc="clearSearch"
        />
        <kbd v-if="!keyword" class="search-kbd" title="按 / 快速聚焦搜索">/</kbd>
        <button v-if="keyword" class="icon-btn search-clear" aria-label="清空搜索" @click="clearSearch">
          <AppIcon name="close" :size="16" />
        </button>
      </div>
      <select v-model="sortBy" class="sort-select" @change="onSortChange" aria-label="排序方式">
        <option value="updatedDesc">最近更新</option>
        <option value="idAsc">ID ↑</option>
        <option value="idDesc">ID ↓</option>
        <option value="nameAsc">名称 ↑</option>
        <option value="nameDesc">名称 ↓</option>
      </select>
    </div>

    <div class="player-grid">
      <template v-if="loading">
        <div v-for="n in 6" :key="n" class="skeleton-card"></div>
      </template>
      <div v-else-if="!tournaments.length" class="empty-state">
        <span class="empty-state__icon"><AppIcon :name="keyword ? 'search' : 'trophy'" :size="24" /></span>
        <span class="empty-state__title">{{ keyword ? '没有找到匹配的赛事' : '还没有任何赛事记录' }}</span>
        <span>{{ keyword ? '换个关键词再试试' : '点击右上角「创建赛事」记录第一场比赛' }}</span>
      </div>
      <template v-else>
        <router-link
          v-for="t in tournaments"
          :key="t.id"
          :to="'/tournaments/' + t.id"
          class="tournament-card"
        >
          <div class="card-top">
            <div class="card-top-info">
              <div class="card-title-wrap">
                <span class="card-title">{{ t.name }}</span>
                <span v-if="t.edition" class="card-edition">{{ t.edition }}</span>
              </div>
              <div class="card-meta-row">
                <span v-if="t.ts || t.ms" class="card-meta-pill">{{ t.ts }}v{{ t.ms }}</span>
                <span class="card-format">{{ t.teams?.length || 0 }} 支队伍</span>
              </div>
            </div>
            <span class="card-go"><AppIcon name="chevron-right" :size="18" /></span>
          </div>

          <div v-if="t.teams && t.teams.length" class="card-teams">
            <div v-for="team in topTeams(t)" :key="team._id || team.name" class="card-team-row">
              <span class="card-team-rank" :class="getPodiumBgClass(team.rank)">
                {{ team.rank || '-' }}
              </span>
              <span class="card-team-name">{{ team.name }}</span>
              <span v-if="team.members?.length" class="card-team-members">{{ team.members.length }} 人</span>
            </div>
            <div v-if="t.teams.length > 3" class="card-more">+{{ t.teams.length - 3 }} 支队伍</div>
          </div>
        </router-link>
      </template>
    </div>

    <PaginationBar v-model:page="currentPage" :total-pages="totalPages" @update:page="load" />
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { tournamentRepo } from '../db'
import { useSearchList } from '../composables/useSearchList'
import { getPodiumBgClass, parseRankOrder } from '../utils/rank'
import AppIcon from '../components/AppIcon.vue'
import PaginationBar from '../components/PaginationBar.vue'
import type { Tournament, Team } from '../types'

const route = useRoute()
const router = useRouter()

function sortTournaments(list: Tournament[], sortMode: string): Tournament[] {
  const sorted = [...list]
  if (sortMode === 'updatedDesc') {
    return sorted.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
  }
  sorted.sort((a, b) => {
    let cmp = 0
    if (sortMode === 'idAsc' || sortMode === 'idDesc') {
      const va = Number(a.id) || 0
      const vb = Number(b.id) || 0
      cmp = va - vb
    } else {
      const na = (a.name || '').toLowerCase()
      const nb = (b.name || '').toLowerCase()
      cmp = na.localeCompare(nb, 'zh')
    }
    return sortMode.endsWith('Desc') ? -cmp : cmp
  })
  return sorted
}

const {
  keyword,
  sortBy,
  searchInputRef,
  items: tournaments,
  loading,
  currentPage,
  totalCount,
  totalPages,
  load,
  onSearchInput,
  onSortChange,
  clearSearch
} = useSearchList<Tournament>({
  defaultSort: 'updatedDesc',
  fetcher: (kw) => tournamentRepo.search(kw),
  sort: sortTournaments,
  querySync: {
    route,
    router,
    validSorts: ['updatedDesc', 'idAsc', 'idDesc', 'nameAsc', 'nameDesc']
  },
  onError: (err) => {
    console.error('加载赛事列表失败:', err)
  }
})

function topTeams(t: Tournament): Team[] {
  if (!t.teams?.length) return []
  return [...t.teams]
    .sort((a, b) => parseRankOrder(a.rank) - parseRankOrder(b.rank))
    .slice(0, 3)
}
</script>

<style scoped>
.search-kbd {
  flex-shrink: 0;
  padding: 1px 7px;
  font-family: var(--font-family-mono);
  font-size: 11px;
  line-height: 1.6;
  color: var(--text-faint);
  background: var(--bg-item);
  border: 1px solid var(--border-default);
  border-radius: 5px;
}

.search-clear {
  display: inline-flex;
  padding: 3px;
  color: var(--text-muted);
  border-radius: 50%;
  transition: color 0.15s, background 0.15s;
}

.search-clear:hover {
  color: var(--text-primary);
  background: var(--bg-item-hover);
}

.tournament-card {
  position: relative;
  overflow: hidden;
  text-decoration: none;
  color: inherit;
  cursor: pointer;
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 18px;
  box-shadow: var(--shadow-card), var(--surface-highlight);
  border: 1px solid var(--border-default);
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}

.tournament-card::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background: var(--gradient-primary);
  opacity: 0;
  transition: opacity 0.18s ease;
}

.tournament-card:hover {
  transform: translateY(-2px);
  border-color: color-mix(in srgb, var(--brand-pink) 45%, var(--border-default));
  box-shadow: var(--shadow-pop), var(--surface-highlight);
}

.tournament-card:hover::before {
  opacity: 1;
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.card-top-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.card-go {
  display: inline-flex;
  color: var(--text-faint);
  transition: transform 0.18s ease, color 0.18s ease;
}

.tournament-card:hover .card-go {
  color: var(--brand-pink);
  transform: translateX(3px);
}

.card-meta-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-meta-pill {
  padding: 1px 7px;
  border-radius: 5px;
  background: var(--bg-chip);
  font-family: var(--font-family-mono);
  font-size: var(--font-size-tiny);
  font-weight: 600;
  color: var(--text-secondary);
}

.card-format {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

.card-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.card-title {
  font-size: var(--font-size-lg);
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.01em;
}

.card-edition {
  font-size: var(--font-size-xs);
  color: var(--brand-pink);
  padding: 2px 9px;
  background: var(--brand-pink-soft);
  border-radius: 999px;
  font-weight: 600;
}

.card-teams {
  display: flex;
  flex-direction: column;
  gap: 6px;
  border-top: 1px solid var(--border-divider);
  padding-top: 12px;
}

.card-team-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
}

.card-team-rank {
  flex-shrink: 0;
  min-width: 34px;
  padding: 2px 6px;
  background: var(--bg-chip);
  border-radius: 6px;
  text-align: center;
  font-weight: 700;
  font-family: var(--font-family-mono);
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

.card-team-name {
  font-weight: 600;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.card-team-members {
  font-size: var(--font-size-tiny);
  color: var(--text-faint);
  font-variant-numeric: tabular-nums;
}

.card-more {
  font-size: var(--font-size-xs);
  color: var(--text-faint);
  text-align: center;
  padding-top: 2px;
}
</style>
