<template>
  <div class="add-view">
    <div class="add-header">
      <h2 class="add-title">
        <AppIcon name="trophy" :size="22" />
        <span>创建赛事</span>
      </h2>
      <router-link to="/tournaments/search" class="btn-back">
        <AppIcon name="arrow-left" :size="15" />
        <span>返回列表</span>
      </router-link>
    </div>
    <div class="add-body">
      <TournamentEditor @saved="onSaved" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
import TournamentEditor from '../components/TournamentEditor.vue'

const router = useRouter()

function onSaved() {
  router.push('/tournaments/search')
}
</script>
