<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Bell, ChevronDown, LogOut, Menu, Search, ShieldCheck, UserRound } from 'lucide-vue-next';
import { useAuthStore } from '../stores/auth.js';
import { useUiStore } from '../stores/ui.js';
import { useDashboardStore } from '../stores/dashboard.js';
import ActivityTimeline from './ActivityTimeline.vue';
import { initials } from '../utils/format.js';

defineEmits(['toggle-menu']);

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();
const dashboard = useDashboardStore();

const searchQuery = ref(route.query.search || '');
const openDropdown = ref(null);

const activities = computed(() =>
  auth.isAdmin ? (dashboard.admin?.recentActivities || []) : (dashboard.student?.recentActivities || [])
);

watch(() => route.query.search, (value) => {
  searchQuery.value = value || '';
});

function toggleDropdown(name) {
  openDropdown.value = openDropdown.value === name ? null : name;
}

function searchEvents() {
  openDropdown.value = null;
  router.push({ name: 'events', query: { search: searchQuery.value } });
}

async function logout() {
  openDropdown.value = null;
  const confirmed = await ui.ask({
    title: 'Log out of CampusHub?',
    message: 'You will need to sign in again to access your dashboard and bookings.',
    confirmText: 'Log out',
    danger: true
  });
  if (!confirmed) return;
  auth.logout();
  router.push({ name: 'login' });
}

onMounted(async () => {
  if (!auth.isAuthenticated || activities.value.length) return;
  try {
    if (auth.isAdmin) await dashboard.fetchAdmin();
    else await dashboard.fetchStudent();
  } catch {
    // The page view will show its own error if the dashboard cannot load.
  }
});
</script>

<template>
  <header class="topbar">
    <button type="button" class="icon-button mobile-menu-button" aria-label="Open menu" @click="$emit('toggle-menu')">
      <Menu :size="19" />
    </button>
    <div class="mobile-brand">CampusHub</div>

    <form class="topbar-search" @submit.prevent="searchEvents">
      <Search :size="17" class="search-icon" />
      <input v-model="searchQuery" type="search" placeholder="Search events..." aria-label="Search events" />
    </form>

    <div class="topbar-actions">
      <div class="dropdown-anchor">
        <button type="button" class="icon-button" aria-label="Notifications" @click="toggleDropdown('notifications')">
          <Bell :size="18" />
          <span v-if="activities.length" class="notification-dot">{{ Math.min(activities.length, 9) }}</span>
        </button>
        <Transition name="fade">
          <div v-if="openDropdown === 'notifications'" class="dropdown" style="width: 330px">
            <div class="dropdown-header" style="display: flex; justify-content: space-between; align-items: center">
              <span>Recent activity</span>
              <span class="badge blue">{{ activities.length }}</span>
            </div>
            <div style="padding: 4px 16px 10px">
              <ActivityTimeline :activities="activities.slice(0, 4)" />
            </div>
            <button type="button" class="dropdown-item" @click="openDropdown = null; router.push('/')">
              Go to dashboard →
            </button>
          </div>
        </Transition>
      </div>

      <div class="user-menu-wrap">
        <button type="button" class="user-chip" @click="toggleDropdown('user')">
          <span class="avatar small">{{ initials(auth.user?.name) }}</span>
          <span>
            <strong>{{ auth.user?.name?.split(' ')[0] || 'Student' }}</strong>
            <small>{{ auth.isAdmin ? 'Administrator' : 'Student' }}</small>
          </span>
          <ChevronDown :size="15" color="#64748b" />
        </button>
        <Transition name="fade">
          <div v-if="openDropdown === 'user'" class="dropdown" style="width: 230px">
            <div class="dropdown-header">
              {{ auth.user?.name }}<br />
              <small style="color: var(--muted); font-weight: 500">{{ auth.user?.email }}</small>
            </div>
            <button type="button" class="dropdown-item" @click="openDropdown = null; router.push('/profile')">
              <UserRound :size="16" /> My profile
            </button>
            <button v-if="auth.isAdmin" type="button" class="dropdown-item" @click="openDropdown = null; router.push('/admin')">
              <ShieldCheck :size="16" /> Admin panel
            </button>
            <button type="button" class="dropdown-item danger" @click="logout">
              <LogOut :size="16" /> Logout
            </button>
          </div>
        </Transition>
      </div>
    </div>
  </header>

  <div v-if="openDropdown" class="menu-backdrop" @click="openDropdown = null"></div>
</template>
