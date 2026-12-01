<template>
  <div class="detail-view">
    <div v-if="loading" class="empty-state">加载中...</div>
    <div v-else-if="!player" class="empty-state">
      <span class="empty-state__icon"><AppIcon name="alert" :size="26" /></span>
      <span class="empty-state__title">该玩家不存在或已被删除</span>
      <router-link to="/players/search" class="btn btn-primary btn-sm">
        <AppIcon name="arrow-left" :size="15" />
        <span>返回列表</span>
      </router-link>
    </div>

    <template v-else>
      <div class="detail-header" :class="{ 'editor-container': isEditing }">
        <button type="button" class="link-back" @click="goBack">
          <AppIcon name="arrow-left" :size="15" />
          <span>返回列表</span>
        </button>
        <div class="detail-actions">
          <button v-if="!isEditing" type="button" class="btn btn-secondary btn-sm" @click="refreshOsuData" :disabled="refreshingOsu">
            <AppIcon name="refresh" :size="15" />
            <span>{{ refreshingOsu ? '刷新中...' : '同步 osu!' }}</span>
          </button>
          <button v-if="!isEditing" type="button" class="btn btn-primary btn-sm" @click="startEdit">
            <AppIcon name="edit" :size="15" />
            <span>编辑档案</span>
          </button>
          <button v-if="isEditing" type="button" class="btn btn-secondary btn-sm" @click="cancelEdit">取消</button>
        </div>
      </div>

      <div v-if="!isEditing" class="profile-card">
        <!-- 档案头图区 -->
        <div class="profile-banner">
          <div class="profile-top">
            <div class="profile-avatar-wrap">
              <img
                v-if="!avatarFailed"
                class="profile-avatar"
                :src="avatarUrl"
                :alt="getPrimaryNickname(player)"
                @error="avatarFailed = true"
              />
              <div v-else class="avatar-fallback">
                <span class="avatar-fallback-icon">{{ avatarInitial(player) }}</span>
              </div>
            </div>
            <div class="profile-headline">
              <h1 class="profile-name">{{ getPrimaryNickname(player) }}</h1>
              <div class="profile-badges">
                <button
                  type="button"
                  class="copy-pill"
                  title="点击复制 UID"
                  @click="copyText(String(player.osuUid), 'UID')"
                >
                  <span>#{{ player.osuUid }}</span>
                  <AppIcon name="copy" :size="12" class="copy-pill__icon" />
                </button>
                <a
                  class="osu-link-pill"
                  :href="'https://osu.ppy.sh/users/' + player.osuUid"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>osu! 主页</span>
                  <AppIcon name="external" :size="12" />
                </a>
              </div>
            </div>
          </div>

          <div class="profile-stats">
            <div class="profile-stat">
              <span class="profile-stat__label">称呼</span>
              <span class="profile-stat__value">{{ player.nicknames?.length || 0 }}</span>
            </div>
            <div class="profile-stat">
              <span class="profile-stat__label">事迹</span>
              <span class="profile-stat__value">{{ player.records?.length || 0 }}</span>
            </div>
            <div class="profile-stat">
              <span class="profile-stat__label">参赛</span>
              <span class="profile-stat__value">{{ tournaments.length }}</span>
            </div>
            <div class="profile-stat">
              <span class="profile-stat__label">最近更新</span>
              <span class="profile-stat__value profile-stat__value--date">{{ formatDate(player.updatedAt) || '-' }}</span>
            </div>
          </div>
        </div>

        <!-- 个人称呼 -->
        <div v-if="player.nicknames && player.nicknames.length" class="profile-section">
          <h3 class="section-title">个人称呼</h3>
          <div class="card-nicks">
            <span
              v-for="(n, i) in player.nicknames"
              :key="n"
              class="nick-tag"
              :class="{ 'nick-tag--primary': i === (player.primaryNickIndex ?? 0) }"
            >{{ n }}</span>
          </div>
        </div>

        <!-- 联系方式（支持点击复制） -->
        <div v-if="hasContacts" class="profile-section">
          <h3 class="section-title">联系方式 <span class="section-hint">点击胶囊可复制</span></h3>
          <div class="contacts-grid">
            <template v-for="item in contactList" :key="item.type">
              <div v-if="item.values.length" class="contact-block">
                <div class="contact-head">
                  <span class="contact-icon"><AppIcon :name="item.icon" :size="15" /></span>
                  <span class="contact-label">{{ item.label }}</span>
                </div>
                <div class="contact-values">
                  <button
                    v-for="v in item.values"
                    :key="v"
                    type="button"
                    class="copy-pill"
                    :title="`点击复制${item.label}`"
                    @click="copyText(v, item.label)"
                  >
                    <span>{{ v }}</span>
                    <AppIcon name="copy" :size="12" class="copy-pill__icon" />
                  </button>
                </div>
              </div>
            </template>
          </div>
        </div>

        <!-- 记录 -->
        <div v-if="player.records && player.records.length" class="profile-section">
          <h3 class="section-title">事迹记录 ({{ player.records.length }})</h3>
          <div class="records-list">
            <div v-for="r in player.records" :key="r.id" class="detail-record" :class="'detail-record--' + r.level">
              <span class="record-level-tag">{{ getLevelLabel(r.level) }}</span>
              <span class="record-text">{{ r.text }}</span>
            </div>
          </div>
        </div>

        <!-- 参赛记录 -->
        <div v-if="tournaments && tournaments.length" class="profile-section">
          <h3 class="section-title">参赛记录 ({{ tournaments.length }})</h3>
          <div class="tournament-history">
            <div v-for="t in tournaments" :key="t.id" class="tournament-history-item">
              <router-link :to="'/tournaments/' + t.id" class="th-tournament">
                <span class="th-name">{{ t.name }}</span>
                <span v-if="t.edition" class="th-edition">{{ t.edition }}</span>
              </router-link>
              <div class="th-teams">
                <span v-for="team in getPlayerTeams(t)" :key="team._id || team.name" class="th-team-tag">
                  {{ team.name }}
                  <span v-if="team.rank" class="th-rank" :class="rankBadgeClass(team.rank)">{{ team.rank }}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="editor-container">
        <PlayerEditor
          :player="player"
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
import { playersRepo, tournamentRepo } from '../db'
import PlayerEditor from '../components/PlayerEditor.vue'
import AppIcon from '../components/AppIcon.vue'
import { showToast } from '../composables/useToast'
import { copyText } from '../utils/clipboard'
import { formatDate } from '../utils/format'
import { getLevelLabel } from '../utils/level'
import { CONTACT_FIELDS, getPrimaryNickname, hasAnyContact } from '../utils/player'
import { getPodiumBgClass } from '../utils/rank'
import { fetchOsuUser } from '../api/osu'
import type { Player, Tournament, Team } from '../types'

const route = useRoute()
const router = useRouter()

const player = ref<Player | null>(null)
const loading = ref(true)
const isEditing = ref(false)
const avatarFailed = ref(false)
const tournaments = ref<Tournament[]>([])
const refreshingOsu = ref(false)

let loadSeq = 0

const avatarUrl = computed(() => {
  if (!player.value?.osuUid) return ''
  return `https://a.ppy.sh/${player.value.osuUid}`
})

const hasContacts = computed(() => hasAnyContact(player.value))

const contactList = computed(() =>
  CONTACT_FIELDS.map((field) => ({
    ...field,
    values: player.value?.contacts?.[field.type] || []
  }))
)

function avatarInitial(p: Player): string {
  const name = getPrimaryNickname(p)
  return name ? name[0].toUpperCase() : p.osuUid ? String(p.osuUid)[0] : '?'
}

function getPlayerTeams(t: Tournament): Team[] {
  const uid = Number(route.params.osuUid)
  return (t.teams || []).filter((team) => (team.members || []).includes(uid))
}

function rankBadgeClass(rank: string): string {
  return getPodiumBgClass(rank) || 'th-rank--default'
}

function goBack() {
  const back = window.history.state?.back
  if (typeof back === 'string' && back.startsWith('/players/search')) {
    router.back()
  } else {
    router.push('/players/search')
  }
}

function startEdit() { isEditing.value = true }
function cancelEdit() { isEditing.value = false }

async function refreshOsuData() {
  const p = player.value
  if (!p?.osuUid) return
  refreshingOsu.value = true
  try {
    const user = await fetchOsuUser(p.osuUid)
    if (!user || !user.username) {
      showToast('未能在 osu! 找到该玩家', 'error')
      return
    }
    const existingNicks = p.nicknames || []
    if (!existingNicks.some((n) => n.toLowerCase() === user.username.toLowerCase())) {
      const nextNicks = [...existingNicks, user.username]
      await playersRepo.update(p.osuUid, {
        nicknames: nextNicks,
        primaryNickIndex: p.primaryNickIndex,
        contacts: p.contacts,
        records: p.records
      })
      player.value = { ...p, nicknames: nextNicks }
      showToast(`已添加 osu! 用户名：${user.username}`, 'success')
    } else {
      showToast(`osu! 用户名「${user.username}」已在称呼列表中`, 'info')
    }
  } catch (err) {
    showToast('刷新失败：' + (err instanceof Error ? err.message : '请检查 API 凭证配置'), 'error')
  } finally {
    refreshingOsu.value = false
  }
}

function onSaved() {
  isEditing.value = false
  loadPlayer()
}

function onDeleted() {
  setTimeout(() => router.push('/players/search'), 500)
}

onMounted(() => { loadPlayer() })

watch(
  () => route.params.osuUid,
  () => {
    isEditing.value = false
    loadPlayer()
  }
)

async function loadPlayer() {
  const seq = ++loadSeq
  loading.value = true
  avatarFailed.value = false
  try {
    const uid = Number(route.params.osuUid)
    if (!uid) {
      if (seq === loadSeq) {
        player.value = null
        tournaments.value = []
      }
      return
    }
    const loadedPlayer = (await playersRepo.getByOsuUid(uid)) ?? null
    if (seq !== loadSeq) return
    player.value = loadedPlayer
    if (loadedPlayer) {
      const history = await tournamentRepo.findByPlayerOsuUid(uid)
      if (seq !== loadSeq) return
      tournaments.value = history
    } else {
      tournaments.value = []
    }
  } catch (err) {
    if (seq !== loadSeq) return
    console.error('加载玩家详情失败:', err)
    player.value = null
    tournaments.value = []
  } finally {
    if (seq === loadSeq) {
      loading.value = false
    }
  }
}
</script>

<style scoped>
.detail-view {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.detail-actions {
  display: flex;
  gap: 8px;
}

/* ---- 档案主体 ---- */
.profile-card {
  position: relative;
  overflow: hidden;
  background: var(--bg-card);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-xl);
  padding: 28px;
  box-shadow: var(--shadow-card), var(--surface-highlight);
  display: flex;
  flex-direction: column;
  gap: 22px;
  animation: rise-in 0.28s ease both;
}

.profile-card::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background: var(--gradient-primary);
}

.profile-banner {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.profile-top {
  display: flex;
  align-items: center;
  gap: 20px;
}

.profile-avatar-wrap {
  position: relative;
  width: 96px;
  height: 96px;
  flex-shrink: 0;
  border-radius: 50%;
  overflow: hidden;
  background: var(--bg-item);
  box-shadow: 0 8px 24px rgba(244, 63, 142, 0.22), 0 0 0 3px var(--bg-card), 0 0 0 4px var(--brand-pink);
}

.profile-avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.avatar-fallback {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--gradient-primary);
  color: #ffffff;
}

.avatar-fallback-icon {
  font-size: var(--font-size-4xl);
  font-weight: 700;
}

.profile-headline {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.profile-name {
  font-size: var(--font-size-3xl);
  font-weight: 800;
  letter-spacing: -0.025em;
  color: var(--text-primary);
  line-height: 1.2;
  word-break: break-word;
  margin: 0;
}

.profile-badges {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.osu-link-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-default);
  background: var(--bg-item);
  color: var(--brand-pink);
  font-size: var(--font-size-xs);
  font-weight: 600;
  text-decoration: none;
  transition: border-color 0.15s ease, background 0.15s ease;
}

.osu-link-pill:hover {
  border-color: var(--brand-pink);
  background: var(--brand-pink-soft);
}

/* ---- 概览指标条 ---- */
.profile-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.profile-stat {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px 14px;
  background: var(--bg-item);
  border: 1px solid var(--border-divider);
  border-radius: var(--radius-md);
}

.profile-stat__label {
  font-size: var(--font-size-tiny);
  font-weight: 600;
  color: var(--text-muted);
}

.profile-stat__value {
  font-size: var(--font-size-lg);
  font-weight: 700;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.profile-stat__value--date {
  font-size: var(--font-size-sm);
  font-family: var(--font-family-mono);
  padding-top: 3px;
}

/* ---- 分区 ---- */
.profile-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 18px;
  border-top: 1px solid var(--border-divider);
}

.section-title {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: var(--font-size-xs);
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin: 0;
}

.section-hint {
  font-size: var(--font-size-tiny);
  font-weight: 500;
  text-transform: none;
  letter-spacing: 0;
  color: var(--text-faint);
}

/* ---- 昵称标签 ---- */
.nick-tag--primary {
  color: var(--text-on-primary);
  background: var(--gradient-primary);
  border-color: transparent;
  font-weight: 600;
}

/* ---- 联系方式 ---- */
.contacts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 10px;
}

.contact-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px;
  background: var(--bg-item);
  border: 1px solid var(--border-divider);
  border-radius: var(--radius-md);
}

.contact-head {
  display: flex;
  align-items: center;
  gap: 6px;
}

.contact-icon {
  display: inline-flex;
  align-items: center;
  color: var(--text-muted);
  flex-shrink: 0;
}

.contact-label {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--text-muted);
}

.contact-values {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

/* ---- 记录 ---- */
.records-list {
  gap: 8px;
}

.detail-record {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 11px 14px;
  background: var(--bg-item);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-divider);
  border-left: 3px solid var(--border-default);
}

.detail-record--green  { border-left-color: var(--color-level-green); background: rgba(22, 163, 74, 0.08); }
.detail-record--yellow { border-left-color: var(--color-level-yellow); background: rgba(217, 119, 6, 0.09); }
.detail-record--red    { border-left-color: var(--color-level-red); background: rgba(220, 38, 38, 0.09); }

.record-level-tag {
  flex-shrink: 0;
  font-size: var(--font-size-xs);
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 6px;
  white-space: nowrap;
}

.detail-record--green  .record-level-tag { background: rgba(22, 163, 74, 0.16); color: var(--color-level-green); }
.detail-record--yellow .record-level-tag { background: rgba(217, 119, 6, 0.16); color: var(--color-level-yellow); }
.detail-record--red    .record-level-tag { background: rgba(220, 38, 38, 0.16); color: var(--color-level-red); }

.record-text {
  font-size: var(--font-size-base);
  color: var(--text-primary);
  line-height: 1.55;
  word-break: break-word;
}

/* ---- 参赛记录 ---- */
.tournament-history {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tournament-history-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px 14px;
  background: var(--bg-item);
  border: 1px solid var(--border-divider);
  border-radius: var(--radius-md);
}

.th-tournament {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  color: var(--text-primary);
}

.th-tournament:hover .th-name {
  color: var(--brand-pink);
  text-decoration: underline;
}

.th-name {
  font-size: var(--font-size-base);
  font-weight: 600;
  transition: color 0.15s;
}

.th-edition {
  font-size: var(--font-size-xs);
  color: var(--brand-pink);
  padding: 2px 8px;
  background: var(--brand-pink-soft);
  border-radius: 999px;
  font-weight: 600;
}

.th-teams {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.th-team-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  background: var(--bg-card);
  border: 1px solid var(--border-divider);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
}

.th-rank {
  font-weight: 700;
  font-family: var(--font-family-mono);
  font-size: var(--font-size-xs);
  padding: 1px 6px;
  border-radius: 6px;
}

.th-rank--default {
  background: var(--bg-chip);
  color: var(--text-muted);
}

@media (max-width: 640px) {
  .profile-card {
    padding: 20px 18px;
  }
  .profile-top {
    gap: 14px;
  }
  .profile-avatar-wrap {
    width: 72px;
    height: 72px;
  }
  .profile-name {
    font-size: var(--font-size-2xl);
  }
  .profile-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
