<template>
  <div class="detail-view">
    <div v-if="viewState === 'loading'" class="empty-state">加载中...</div>

    <div v-else-if="viewState === 'notfound'" class="empty-state">
      <span class="empty-state__icon"><AppIcon name="alert" :size="26" /></span>
      <span class="empty-state__title">该赛事不存在或已被删除</span>
      <router-link to="/tournaments/search" class="btn btn-primary btn-sm">
        <AppIcon name="arrow-left" :size="15" />
        <span>返回列表</span>
      </router-link>
    </div>

    <template v-else-if="viewState === 'viewing'">
      <div class="detail-header">
        <button type="button" class="link-back" @click="goBack">
          <AppIcon name="arrow-left" :size="15" />
          <span>返回列表</span>
        </button>
        <button type="button" class="btn btn-primary btn-sm" @click="startEdit">
          <AppIcon name="edit" :size="15" />
          <span>编辑赛事</span>
        </button>
      </div>

      <div class="tournament-card-detail">
        <div class="tournament-head">
          <div class="head-main">
            <h2 class="tournament-name">{{ tournament?.name }}</h2>
            <span v-if="tournament?.edition" class="tournament-edition">{{ tournament?.edition }}</span>
          </div>
          <div class="tournament-meta">
            <span v-if="tournament?.ts || tournament?.ms" class="meta-chip">
              {{ tournament?.ts }}v{{ tournament?.ms }} 赛制
            </span>
            <span class="meta-chip">{{ tournament?.teams?.length || 0 }} 支队伍</span>
          </div>
        </div>

        <div v-if="tournament?.rankSet?.length" class="rank-set">
          <span class="rank-set-label">名次区间</span>
          <span v-for="(item, i) in tournament.rankSet" :key="i" class="rank-set-chip">
            {{ formatRankRange(item) }}
          </span>
        </div>

        <div v-if="tournament?.teams?.length" class="teams-display">
          <h3 class="section-title">参赛队伍（{{ tournament?.teams?.length }}）</h3>
          <div class="teams-grid">
            <div
              v-for="(team, i) in sortedTeams"
              :key="team._id || i"
              class="team-detail-card"
              :class="getPodiumBorderClass(team.rank)"
            >
              <div class="team-detail-rank" :class="getPodiumBgClass(team.rank)">
                {{ team.rank || '-' }}
              </div>
              <div class="team-detail-info">
                <span class="team-detail-name">{{ team.name }}</span>
                <div v-if="team.members && team.members.length" class="team-detail-members">
                  <router-link
                    v-for="(uid, mi) in team.members"
                    :key="mi"
                    :to="'/players/' + uid"
                    class="member-chip"
                  >{{ playerName(uid) }}</router-link>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="empty-section">暂无参赛队伍</div>
      </div>
    </template>

    <template v-else-if="viewState === 'editing'">
      <div class="detail-header editor-container">
        <button type="button" class="link-back" @click="goBack">
          <AppIcon name="arrow-left" :size="15" />
          <span>返回列表</span>
        </button>
        <button type="button" class="btn btn-secondary btn-sm" @click="cancelEdit">取消</button>
      </div>

      <div class="editor-container">
        <TournamentEditor
          :tournament="tournament"
          @saved="onSaved"
          @deleted="onDeleted"
        />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { tournamentRepo } from '../db'
import TournamentEditor from '../components/TournamentEditor.vue'
import AppIcon from '../components/AppIcon.vue'
import { usePlayerNames } from '../composables/usePlayerNames'
import { formatRankRange, getPodiumBgClass, getPodiumBorderClass, parseRankOrder } from '../utils/rank'
import type { Tournament } from '../types'

const route = useRoute()
const router = useRouter()

const tournament = ref<Tournament | null>(null)
const loading = ref(true)
const isEditing = ref(false)
const { playerName, loadPlayerNames } = usePlayerNames()

let loadSeq = 0

const viewState = computed(() => {
  if (loading.value) return 'loading'
  if (!tournament.value) return 'notfound'
  return isEditing.value ? 'editing' : 'viewing'
})

const sortedTeams = computed(() => {
  if (!tournament.value?.teams) return []
  return [...tournament.value.teams]
    .map((t) => ({ ...t, _sortKey: parseRankOrder(t.rank) }))
    .sort((a, b) => a._sortKey - b._sortKey)
})

function goBack() {
  const back = window.history.state?.back
  if (typeof back === 'string' && back.startsWith('/tournaments/search')) {
    router.back()
  } else {
    router.push('/tournaments/search')
  }
}

async function loadTournament() {
  const seq = ++loadSeq
  loading.value = true
  try {
    const id = Number(route.params.id)
    if (!id) {
      if (seq === loadSeq) tournament.value = null
      return
    }
    const [t] = await Promise.all([
      tournamentRepo.getById(id),
      loadPlayerNames()
    ])
    if (seq !== loadSeq) return
    tournament.value = t ?? null
  } catch (err) {
    if (seq !== loadSeq) return
    console.error('加载赛事详情失败:', err)
    tournament.value = null
  } finally {
    if (seq === loadSeq) {
      loading.value = false
    }
  }
}

function startEdit() {
  isEditing.value = true
}

function cancelEdit() {
  isEditing.value = false
}

function onSaved() {
  isEditing.value = false
  loadTournament()
}

function onDeleted() {
  setTimeout(() => {
    router.push('/tournaments/search')
  }, 500)
}

onMounted(() => {
  loadTournament()
})

watch(
  () => route.params.id,
  () => {
    isEditing.value = false
    loadTournament()
  }
)
</script>

<style scoped>
.detail-view {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.tournament-card-detail {
  position: relative;
  overflow: hidden;
  background: var(--bg-card);
  border-radius: var(--radius-xl);
  border: 1px solid var(--border-default);
  padding: 28px;
  box-shadow: var(--shadow-card), var(--surface-highlight);
  animation: rise-in 0.28s ease both;
}

.tournament-card-detail::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background: var(--gradient-primary);
}

.tournament-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--border-divider);
}

.head-main {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  min-width: 0;
}

.tournament-name {
  font-size: var(--font-size-3xl);
  font-weight: 800;
  letter-spacing: -0.025em;
  color: var(--text-primary);
  margin: 0;
}

.tournament-edition {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--brand-pink);
  padding: 3px 12px;
  background: var(--brand-pink-soft);
  border-radius: 999px;
  white-space: nowrap;
}

.tournament-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.meta-chip {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--text-secondary);
  background: var(--bg-item);
  border: 1px solid var(--border-default);
  border-radius: 999px;
  white-space: nowrap;
}

.rank-set {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 14px 0;
  border-bottom: 1px solid var(--border-divider);
  margin-bottom: 18px;
}

.rank-set-label {
  font-size: var(--font-size-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
  margin-right: 4px;
}

.rank-set-chip {
  padding: 3px 11px;
  font-size: var(--font-size-xs);
  font-weight: 700;
  font-family: var(--font-family-mono);
  color: var(--brand-purple);
  background: color-mix(in srgb, var(--brand-purple) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--brand-purple) 26%, transparent);
  border-radius: 999px;
}

.teams-display {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-title {
  font-size: var(--font-size-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
  margin: 0;
}

.teams-grid {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.team-detail-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  background: var(--bg-item);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-divider);
  border-left: 4px solid var(--border-default);
  transition: border-color 0.15s ease, background 0.15s ease, transform 0.15s ease;
}

.team-detail-card:hover {
  background: var(--bg-card);
  border-color: var(--border-default);
  transform: translateX(2px);
  box-shadow: var(--shadow-card);
}

.team-detail-rank {
  flex-shrink: 0;
  min-width: 48px;
  padding: 5px 10px;
  background: var(--bg-chip);
  border-radius: var(--radius-sm);
  text-align: center;
  font-weight: 700;
  font-family: var(--font-family-mono);
  font-size: var(--font-size-sm);
  color: var(--text-muted);
}

.team-detail-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.team-detail-name {
  font-weight: 700;
  font-size: var(--font-size-md);
  color: var(--text-primary);
}

.team-detail-members {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.member-chip {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--bg-card);
  border: 1px solid var(--border-divider);
  color: var(--text-secondary);
  text-decoration: none;
  font-size: var(--font-size-xs);
  font-weight: 500;
  transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
}

.member-chip:hover {
  border-color: var(--brand-pink);
  color: var(--brand-pink);
  background: var(--brand-pink-soft);
}

.empty-section {
  padding: 40px 0;
  text-align: center;
  color: var(--text-muted);
  font-size: var(--font-size-base);
}

@media (max-width: 640px) {
  .tournament-card-detail {
    padding: 20px 18px;
  }
  .tournament-name {
    font-size: var(--font-size-2xl);
  }
}
</style>
