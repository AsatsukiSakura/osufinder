<template>
  <div class="add-view">
    <div class="add-header">
      <h2 class="add-title">
        <AppIcon name="user-plus" :size="22" />
        <span>添加新玩家</span>
      </h2>
      <router-link to="/players/search" class="btn-back">
        <AppIcon name="arrow-left" :size="15" />
        <span>返回列表</span>
      </router-link>
    </div>
    <div class="add-body">
      <PlayerEditor @saved="onSaved" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import AppIcon from '../components/AppIcon.vue'
import PlayerEditor from '../components/PlayerEditor.vue'

const router = useRouter()

function onSaved() {
  router.push('/players/search')
}
</script>
