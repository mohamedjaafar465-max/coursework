<script setup>
import { computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from './stores/auth.js';
import AppLayout from './layouts/AppLayout.vue';
import ToastContainer from './components/ToastContainer.vue';
import ConfirmDialog from './components/ConfirmDialog.vue';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const isAuthPage = computed(() => route.name === 'login' || route.name === 'register');

function handleUnauthorized() {
  auth.logout();
  if (!isAuthPage.value) router.push({ name: 'login' });
}

onMounted(() => window.addEventListener('campushub:unauthorized', handleUnauthorized));
onUnmounted(() => window.removeEventListener('campushub:unauthorized', handleUnauthorized));
</script>

<template>
  <router-view v-if="isAuthPage" />
  <AppLayout v-else>
    <router-view />
  </AppLayout>

  <ToastContainer />
  <ConfirmDialog />
</template>
