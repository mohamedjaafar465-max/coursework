<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { Search, SlidersHorizontal, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-vue-next';
import EventCard from '../components/EventCard.vue';
import EventModal from '../components/EventModal.vue';
import EmptyState from '../components/EmptyState.vue';
import LoadingState from '../components/LoadingState.vue';
import { useEventsStore } from '../stores/events.js';
import { useBookingsStore } from '../stores/bookings.js';
import { useUiStore } from '../stores/ui.js';
import { getErrorMessage } from '../api/client.js';

const route = useRoute();
const eventsStore = useEventsStore();
const bookings = useBookingsStore();
const ui = useUiStore();

const filters = reactive({
  search: route.query.search || '',
  category: '',
  status: '',
  date: '',
  sort: 'upcoming',
  page: 1
});
const selectedEvent = ref(null);
const registeredIds = ref(new Set());
let debounceTimer;

const pageNumbers = computed(() => {
  const pages = eventsStore.pages;
  const current = eventsStore.page;
  const start = Math.max(1, Math.min(current - 2, pages - 4));
  return Array.from({ length: Math.min(5, pages) }, (_, index) => start + index).filter((page) => page <= pages);
});

async function load() {
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '' && value !== null && value !== undefined));
  params.limit = 9;
  try {
    await eventsStore.fetchEvents(params);
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  }
}

async function refreshRegistrations() {
  try {
    await bookings.fetchBookings({ limit: 50 });
    registeredIds.value = new Set(
      bookings.bookings.filter((booking) => booking.status === 'confirmed').map((booking) => booking.eventId)
    );
  } catch {
    registeredIds.value = new Set();
  }
}

function scheduleLoad() {
  filters.page = 1;
  window.clearTimeout(debounceTimer);
  debounceTimer = window.setTimeout(load, 280);
}

function goToPage(page) {
  if (page < 1 || page > eventsStore.pages) return;
  filters.page = page;
  load();
}

function resetFilters() {
  Object.assign(filters, { search: '', category: '', status: '', date: '', sort: 'upcoming', page: 1 });
  load();
}

async function register(event) {
  try {
    await bookings.register(event.id);
    ui.notify(`You are registered for ${event.title}. 10 points added!`);
    selectedEvent.value = null;
    await Promise.all([load(), refreshRegistrations()]);
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  }
}

watch(() => route.query.search, (value) => {
  filters.search = value || '';
  filters.page = 1;
  load();
});

watch(() => [filters.search, filters.category, filters.status, filters.date, filters.sort], scheduleLoad);

onMounted(async () => {
  await Promise.all([eventsStore.fetchCategories(), refreshRegistrations(), load()]);
});
</script>

<template>
  <div>
    <div class="page-heading">
      <div>
        <h1>Discover Events</h1>
        <p>Find workshops, competitions and activities happening across your campus.</p>
      </div>
      <span class="badge blue">{{ eventsStore.total }} event{{ eventsStore.total === 1 ? '' : 's' }} found</span>
    </div>

    <div class="toolbar">
      <div class="search-box">
        <Search :size="16" />
        <input v-model="filters.search" type="search" placeholder="Search by name, description or location..." aria-label="Search events" />
      </div>
      <select v-model="filters.category" aria-label="Filter by category">
        <option value="">All categories</option>
        <option v-for="category in eventsStore.categories" :key="category.id" :value="category.id">{{ category.name }}</option>
      </select>
      <select v-model="filters.status" aria-label="Filter by status">
        <option value="">All statuses</option>
        <option value="upcoming">Upcoming</option>
        <option value="ongoing">Ongoing</option>
        <option value="completed">Completed</option>
        <option value="cancelled">Cancelled</option>
      </select>
      <select v-model="filters.date" aria-label="Filter by date">
        <option value="">Any date</option>
        <option value="today">Today</option>
        <option value="week">Next 7 days</option>
        <option value="month">Next 30 days</option>
        <option value="past">Past events</option>
      </select>
      <select v-model="filters.sort" aria-label="Sort events">
        <option value="upcoming">Soonest first</option>
        <option value="newest">Newest first</option>
        <option value="title">Title A–Z</option>
        <option value="seats">Most seats</option>
      </select>
      <button type="button" class="btn btn-secondary btn-sm" title="Reset filters" @click="resetFilters">
        <RotateCcw :size="15" /> Reset
      </button>
    </div>

    <div style="display: flex; align-items: center; gap: 7px; color: var(--muted); font-size: 12px; margin-bottom: 16px">
      <SlidersHorizontal :size="14" />
      Showing {{ eventsStore.events.length }} of {{ eventsStore.total }} events
    </div>

    <LoadingState v-if="eventsStore.loading && !eventsStore.events.length" message="Loading events…" />

    <div v-else-if="eventsStore.events.length" class="grid events-grid">
      <EventCard
        v-for="event in eventsStore.events"
        :key="event.id"
        :event="event"
        :registered="registeredIds.has(event.id)"
        @view="selectedEvent = $event"
        @register="register"
      />
    </div>

    <div v-else class="card">
      <EmptyState
        title="No events match your filters"
        description="Try a different search term or clear the filters to see every university event."
      >
        <button type="button" class="btn btn-primary" @click="resetFilters">Clear filters</button>
      </EmptyState>
    </div>

    <div v-if="eventsStore.pages > 1" class="pagination">
      <button type="button" :disabled="eventsStore.page === 1" aria-label="Previous page" @click="goToPage(eventsStore.page - 1)">
        <ChevronLeft :size="15" />
      </button>
      <button
        v-for="page in pageNumbers"
        :key="page"
        type="button"
        :class="{ active: page === eventsStore.page }"
        @click="goToPage(page)"
      >
        {{ page }}
      </button>
      <button type="button" :disabled="eventsStore.page === eventsStore.pages" aria-label="Next page" @click="goToPage(eventsStore.page + 1)">
        <ChevronRight :size="15" />
      </button>
    </div>

    <EventModal
      v-if="selectedEvent"
      :event="selectedEvent"
      :registered="registeredIds.has(selectedEvent.id)"
      @close="selectedEvent = null"
      @register="register"
      @view-bookings="selectedEvent = null; $router.push('/bookings')"
    />
  </div>
</template>
