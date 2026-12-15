<script setup>
import { ref } from 'vue';
import AppSidebar from '../components/AppSidebar.vue';
import AppHeader from '../components/AppHeader.vue';

const sidebarOpen = ref(false);
</script>

<template>
  <div class="app-shell">
    <AppSidebar :open="sidebarOpen" @close="sidebarOpen = false" />
    <div v-if="sidebarOpen" class="sidebar-backdrop" @click="sidebarOpen = false"></div>

    <div class="main-area">
      <AppHeader @toggle-menu="sidebarOpen = !sidebarOpen" />
      <main class="page-content">
        <slot />
      </main>
    </div>
  </div>
</template>
