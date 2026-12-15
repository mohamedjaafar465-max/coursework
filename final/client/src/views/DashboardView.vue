<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  CalendarDays,
  Ticket,
  LayoutGrid,
  Star,
  ArrowRight,
  CalendarRange,
  MapPin,
  Clock3,
  UserRound,
  ShieldCheck,
  Sparkles,
  Mail
} from 'lucide-vue-next';
import StatCard from '../components/StatCard.vue';
import EventCard from '../components/EventCard.vue';
import EventModal from '../components/EventModal.vue';
import ActivityTimeline from '../components/ActivityTimeline.vue';
import LoadingState from '../components/LoadingState.vue';
import EmptyState from '../components/EmptyState.vue';
import { useAuthStore } from '../stores/auth.js';
import { useDashboardStore } from '../stores/dashboard.js';
import { useBookingsStore } from '../stores/bookings.js';
import { useUiStore } from '../stores/ui.js';
import { getErrorMessage } from '../api/client.js';
import { formatTime, initials } from '../utils/format.js';

const router = useRouter();
const auth = useAuthStore();
const dashboard = useDashboardStore();
const bookings = useBookingsStore();
const ui = useUiStore();

const selectedEvent = ref(null);
const registeredIds = ref(new Set());

const data = computed(() => dashboard.student);
const stats = computed(() => data.value?.stats || { upcomingEvents: 0, myBookings: 0, totalEvents: 0, points: 0 });

async function refresh() {
  await Promise.all([dashboard.fetchStudent(), bookings.fetchBookings({ limit: 50 })]);
  registeredIds.value = new Set(
    bookings.bookings.filter((booking) => booking.status === 'confirmed').map((booking) => booking.eventId)
  );
}

async function register(event) {
  try {
    await bookings.register(event.id);
    ui.notify(`You are registered for ${event.title}. 10 points added!`);
    selectedEvent.value = null;
    await refresh();
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  }
}

const resending = ref(false);

async function resendVerification() {
  resending.value = true;
  try {
    await auth.resendVerification();
    ui.notify('A new verification email has been sent.');
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  } finally {
    resending.value = false;
  }
}

onMounted(refresh);
</script>

<template>
  <LoadingState v-if="dashboard.loading && !data" message="Preparing your dashboard…" />

  <div v-else>
    <section class="hero-banner">
      <div class="hero-content">
        <div class="hero-kicker"><Sparkles :size="14" /> Your university dashboard</div>
        <h1>Welcome back, {{ auth.firstName }}!</h1>
        <p>Explore upcoming events and make the most of your university life. Your next great experience is only a click away.</p>
        <button type="button" class="btn btn-primary" @click="router.push('/events')">
          Browse events <ArrowRight :size="16" />
        </button>
      </div>
    </section>

    <div v-if="auth.user && !auth.user.emailVerified" class="card card-padding" style="display: flex; align-items: center; gap: 14px; margin-top: 20px; border-color: #bfdbfe; background: var(--blue-50)">
      <Mail :size="22" color="#2563eb" style="flex: none" />
      <div style="flex: 1">
        <strong style="font-size: 13.5px; color: var(--navy-800)">Verify your email address</strong>
        <p style="margin: 3px 0 0; font-size: 12px; color: #1e40af">Open the verification link we sent to {{ auth.user.email }} to secure your account.</p>
      </div>
      <button type="button" class="btn btn-secondary" :disabled="resending" @click="resendVerification">
        {{ resending ? 'Sending…' : 'Resend email' }}
      </button>
    </div>

    <div class="grid stats-grid" style="margin-bottom: 22px">
      <StatCard label="Upcoming Events" :value="stats.upcomingEvents" :icon="CalendarDays" tone="blue" />
      <StatCard label="My Bookings" :value="stats.myBookings" :icon="Ticket" tone="green" />
      <StatCard label="Total Events" :value="stats.totalEvents" :icon="LayoutGrid" tone="purple" />
      <StatCard label="Your Points" :value="stats.points" :icon="Star" tone="orange" trend="+10 / booking" />
    </div>

    <div class="grid dashboard-grid">
      <section class="card card-padding">
        <div class="section-heading">
          <h2>Upcoming Events</h2>
          <button type="button" class="link-button" @click="router.push('/events')">View All <ArrowRight :size="14" /></button>
        </div>

        <div v-if="data?.upcomingEvents?.length" class="grid" style="grid-template-columns: repeat(auto-fit, minmax(240px, 1fr))">
          <EventCard
            v-for="event in data.upcomingEvents"
            :key="event.id"
            :event="event"
            :registered="registeredIds.has(event.id)"
            @view="selectedEvent = $event"
            @register="register"
          />
        </div>
        <EmptyState v-else title="No upcoming events" description="New events will appear here as soon as the university publishes them." />
      </section>

      <div style="display: flex; flex-direction: column; gap: 18px">
        <section class="card card-padding">
          <div class="section-heading">
            <h2>Recent Activities</h2>
            <button type="button" class="link-button" @click="router.push('/bookings')">View All <ArrowRight :size="14" /></button>
          </div>
          <ActivityTimeline :activities="data?.recentActivities || []" />
        </section>

        <section class="card card-padding">
          <div class="section-heading"><h2>Your Profile</h2></div>
          <div style="display: flex; align-items: center; gap: 13px; margin-bottom: 16px">
            <div class="avatar">{{ initials(auth.user?.name) }}</div>
            <div>
              <strong style="font-size: 14px">{{ auth.user?.name }}</strong>
              <p style="color: var(--muted); font-size: 12px; margin: 2px 0 0">{{ auth.user?.department || 'University student' }}</p>
            </div>
          </div>
          <div class="profile-meta" style="border-top: 1px solid var(--border); padding-top: 14px">
            <div class="profile-meta-row"><span>Student ID</span><strong>{{ auth.user?.studentId || '—' }}</strong></div>
            <div class="profile-meta-row"><span>Email</span><strong>{{ auth.user?.email }}</strong></div>
            <div class="profile-meta-row"><span>Points</span><strong>{{ stats.points }}</strong></div>
          </div>
          <button type="button" class="btn btn-secondary btn-block" style="margin-top: 16px" @click="router.push('/profile')">
            <UserRound :size="15" /> Edit profile
          </button>
        </section>
      </div>
    </div>

    <section style="margin-top: 22px">
      <div class="section-heading"><h2>Quick Navigation</h2></div>
      <div class="quick-actions">
        <button type="button" class="quick-action" @click="router.push('/events')">
          <CalendarRange :size="18" color="#2563eb" /> Discover events
        </button>
        <button type="button" class="quick-action" @click="router.push('/bookings')">
          <Ticket :size="18" color="#10b981" /> My bookings
        </button>
        <button type="button" class="quick-action" @click="router.push('/profile')">
          <MapPin :size="18" color="#8b5cf6" /> Personal profile
        </button>
        <button v-if="auth.isAdmin" type="button" class="quick-action" @click="router.push('/admin')">
          <ShieldCheck :size="18" color="#f59e0b" /> Admin panel
        </button>
        <button v-else type="button" class="quick-action" @click="router.push('/profile')">
          <Clock3 :size="18" color="#f59e0b" /> Account settings
        </button>
      </div>
    </section>
  </div>

  <EventModal
    v-if="selectedEvent"
    :event="selectedEvent"
    :registered="registeredIds.has(selectedEvent.id)"
    @close="selectedEvent = null"
    @register="register"
    @view-bookings="selectedEvent = null; router.push('/bookings')"
  />
</template>
