<script setup>
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { Users, CalendarDays, Ticket, Activity, ArrowRight, ShieldCheck, CalendarRange, UserCog } from 'lucide-vue-next';
import StatCard from '../components/StatCard.vue';
import ActivityTimeline from '../components/ActivityTimeline.vue';
import ChartBars from '../components/ChartBars.vue';
import CategoryDonut from '../components/CategoryDonut.vue';
import LoadingState from '../components/LoadingState.vue';
import { useDashboardStore } from '../stores/dashboard.js';
import { useUiStore } from '../stores/ui.js';
import { getErrorMessage } from '../api/client.js';

const router = useRouter();
const dashboard = useDashboardStore();
const ui = useUiStore();

const data = computed(() => dashboard.admin);
const stats = computed(() => data.value?.stats || {});

async function load() {
  try {
    await dashboard.fetchAdmin();
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  }
}

onMounted(load);
</script>

<template>
  <LoadingState v-if="dashboard.loading && !data" message="Loading administration overview…" />

  <div v-else>
    <section class="hero-banner">
      <div class="hero-content">
        <div class="hero-kicker"><ShieldCheck :size="14" /> Administrator workspace</div>
        <h1>University activity overview</h1>
        <p>Monitor students, events and registrations in real time. Every number below comes directly from the SQLite database.</p>
        <button type="button" class="btn btn-primary" @click="router.push('/admin/events')">
          Manage events <ArrowRight :size="16" />
        </button>
      </div>
    </section>

    <div class="grid stats-grid" style="margin-bottom: 22px">
      <StatCard label="Total Students" :value="stats.totalStudents || 0" :icon="Users" tone="blue" />
      <StatCard label="Total Events" :value="stats.totalEvents || 0" :icon="CalendarDays" tone="purple" />
      <StatCard label="Total Registrations" :value="stats.totalRegistrations || 0" :icon="Ticket" tone="green" />
      <StatCard label="Active Events" :value="stats.activeEvents || 0" :icon="Activity" tone="orange" />
    </div>

    <div class="grid admin-grid">
      <div style="display: flex; flex-direction: column; gap: 18px">
        <section class="card chart-card">
          <div class="section-heading">
            <h2>Registrations by month</h2>
            <span class="badge blue">Last 6 months</span>
          </div>
          <ChartBars :data="data?.registrationsByMonth || []" />
        </section>

        <section class="card card-padding">
          <div class="section-heading"><h2>Event categories</h2></div>
          <CategoryDonut :data="data?.eventsByCategory || []" />
        </section>
      </div>

      <div style="display: flex; flex-direction: column; gap: 18px">
        <section class="card card-padding">
          <div class="section-heading"><h2>Recent activities</h2></div>
          <ActivityTimeline :activities="data?.recentActivities || []" />
        </section>

        <section class="card card-padding">
          <div class="section-heading"><h2>Administration</h2></div>
          <div style="display: flex; flex-direction: column; gap: 10px">
            <button type="button" class="quick-action" @click="router.push('/admin/events')">
              <CalendarRange :size="18" color="#2563eb" /> Event management
            </button>
            <button type="button" class="quick-action" @click="router.push('/admin/students')">
              <UserCog :size="18" color="#8b5cf6" /> Student accounts
            </button>
            <button type="button" class="quick-action" @click="router.push('/events')">
              <CalendarDays :size="18" color="#10b981" /> Public event catalogue
            </button>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>
