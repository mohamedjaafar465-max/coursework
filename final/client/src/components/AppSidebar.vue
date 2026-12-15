<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import {
  GraduationCap,
  LayoutDashboard,
  CalendarDays,
  Ticket,
  UserRound,
  ShieldCheck,
  LogOut,
  X
} from 'lucide-vue-next';
import { useAuthStore } from '../stores/auth.js';
import { useUiStore } from '../stores/ui.js';
import { initials } from '../utils/format.js';

defineProps({ open: { type: Boolean, default: false } });
defineEmits(['close']);

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const mainNav = computed(() => [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'Events', to: '/events', icon: CalendarDays },
  { label: 'My Bookings', to: '/bookings', icon: Ticket },
  { label: 'Profile', to: '/profile', icon: UserRound },
  ...(auth.isAdmin ? [{ label: 'Admin Panel', to: '/admin', icon: ShieldCheck }] : [])
]);

async function logout() {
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
</script>

<template>
  <aside class="sidebar" :class="{ open }">
    <div class="sidebar-brand">
      <div class="brand-mark"><GraduationCap :size="21" /></div>
      <span>CampusHub</span>
      <button type="button" class="sidebar-close" aria-label="Close menu" @click="$emit('close')">
        <X :size="18" />
      </button>
    </div>

    <div class="sidebar-label">Main menu</div>
    <nav class="sidebar-nav">
      <RouterLink
        v-for="item in mainNav"
        :key="item.to"
        :to="item.to"
        class="nav-item"
        @click="$emit('close')"
      >
        <component :is="item.icon" :size="18" class="nav-icon" />
        {{ item.label }}
      </RouterLink>
    </nav>

    <div class="nav-spacer"></div>

    <div class="sidebar-footer">
      <div class="sidebar-user">
        <div class="avatar small">{{ initials(auth.user?.name) }}</div>
        <div>
          <strong>{{ auth.user?.name || 'Student' }}</strong>
          <span>{{ auth.isAdmin ? 'Administrator' : auth.user?.studentId || 'Student account' }}</span>
        </div>
      </div>
      <button type="button" class="nav-item" @click="logout">
        <LogOut :size="18" class="nav-icon" />
        Logout
      </button>
    </div>
  </aside>
</template>
