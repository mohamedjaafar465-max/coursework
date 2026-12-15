<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { Search, Ticket, CalendarDays, MapPin, Clock3, RotateCcw, ChevronLeft, ChevronRight, X } from 'lucide-vue-next';
import StatusBadge from '../components/StatusBadge.vue';
import EmptyState from '../components/EmptyState.vue';
import LoadingState from '../components/LoadingState.vue';
import { useBookingsStore } from '../stores/bookings.js';
import { useUiStore } from '../stores/ui.js';
import { getErrorMessage } from '../api/client.js';
import { formatDateTime, relativeTime } from '../utils/format.js';

const router = useRouter();
const store = useBookingsStore();
const ui = useUiStore();

const filters = reactive({ status: '', search: '', page: 1 });
const selectedBooking = ref(null);

const pageNumbers = computed(() => {
  const pages = store.pages;
  const current = store.page;
  const start = Math.max(1, Math.min(current - 2, pages - 4));
  return Array.from({ length: Math.min(5, pages) }, (_, index) => start + index).filter((page) => page <= pages);
});

async function load() {
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '' && value !== null));
  params.limit = 10;
  try {
    await store.fetchBookings(params);
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  }
}

function scheduleLoad() {
  filters.page = 1;
  load();
}

function resetFilters() {
  Object.assign(filters, { status: '', search: '', page: 1 });
  load();
}

function goToPage(page) {
  if (page < 1 || page > store.pages) return;
  filters.page = page;
  load();
}

async function cancel(booking) {
  const confirmed = await ui.ask({
    title: 'Cancel this booking?',
    message: `Your place at “${booking.eventTitle}” will be released to another student. You can register again later if seats remain.`,
    confirmText: 'Cancel booking',
    danger: true
  });
  if (!confirmed) return;
  try {
    await store.cancel(booking.id);
    ui.notify('Booking cancelled. Your seat has been released.');
    if (selectedBooking.value?.id === booking.id) selectedBooking.value = null;
    await load();
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  }
}

watch(() => [filters.status, filters.search], scheduleLoad);
onMounted(load);
</script>

<template>
  <div>
    <div class="page-heading">
      <div>
        <h1>My Bookings</h1>
        <p>Review your registrations and manage your places from one place.</p>
      </div>
      <button type="button" class="btn btn-primary" @click="router.push('/events')">
        <Ticket :size="16" /> Find events
      </button>
    </div>

    <div class="toolbar">
      <div class="search-box">
        <Search :size="16" />
        <input v-model="filters.search" type="search" placeholder="Search your bookings..." aria-label="Search bookings" />
      </div>
      <select v-model="filters.status" aria-label="Filter booking status">
        <option value="">All bookings</option>
        <option value="confirmed">Confirmed</option>
        <option value="cancelled">Cancelled</option>
      </select>
      <button type="button" class="btn btn-secondary btn-sm" @click="resetFilters"><RotateCcw :size="15" /> Reset</button>
    </div>

    <LoadingState v-if="store.loading && !store.bookings.length" message="Loading your bookings…" />

    <div v-else-if="store.bookings.length" class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Event</th>
            <th>Date & time</th>
            <th>Location</th>
            <th>Booked</th>
            <th>Status</th>
            <th style="text-align: right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="booking in store.bookings" :key="booking.id">
            <td>
              <div class="table-person">
                <img :src="booking.eventImageUrl" :alt="booking.eventTitle" style="width: 52px; height: 40px; object-fit: cover; border-radius: 8px" />
                <div>
                  <strong>{{ booking.eventTitle }}</strong>
                  <small>{{ booking.categoryName }}</small>
                </div>
              </div>
            </td>
            <td>
              <strong style="font-size: 12px">{{ formatDateTime(booking.eventStartAt) }}</strong>
              <small style="color: var(--muted); display: block; font-size: 11px; margin-top: 2px">{{ relativeTime(booking.bookedAt) }}</small>
            </td>
            <td style="color: var(--muted)">{{ booking.eventLocation }}</td>
            <td style="color: var(--muted); font-size: 12px">{{ relativeTime(booking.bookedAt) }}</td>
            <td><StatusBadge :status="booking.status" /></td>
            <td>
              <div class="table-actions" style="justify-content: flex-end">
                <button type="button" class="btn btn-secondary btn-sm" @click="selectedBooking = booking">Details</button>
                <button
                  v-if="booking.status === 'confirmed'"
                  type="button"
                  class="btn btn-soft-danger btn-sm"
                  @click="cancel(booking)"
                >
                  Cancel
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="card">
      <EmptyState
        title="No bookings found"
        description="When you register for an event it will appear here with its status and details."
      >
        <button type="button" class="btn btn-primary" @click="router.push('/events')">Browse events</button>
      </EmptyState>
    </div>

    <div v-if="store.pages > 1" class="pagination">
      <button type="button" :disabled="store.page === 1" @click="goToPage(store.page - 1)"><ChevronLeft :size="15" /></button>
      <button v-for="page in pageNumbers" :key="page" type="button" :class="{ active: page === store.page }" @click="goToPage(page)">{{ page }}</button>
      <button type="button" :disabled="store.page === store.pages" @click="goToPage(store.page + 1)"><ChevronRight :size="15" /></button>
    </div>

    <Transition name="fade">
      <div v-if="selectedBooking" class="modal-backdrop" @click.self="selectedBooking = null">
        <div class="modal">
          <div class="modal-header">
            <h3>Booking details</h3>
            <button type="button" class="icon-button" aria-label="Close" @click="selectedBooking = null"><X :size="18" /></button>
          </div>
          <div class="modal-body">
            <div class="detail-hero"><img :src="selectedBooking.eventImageUrl" :alt="selectedBooking.eventTitle" /></div>
            <div style="display: flex; gap: 8px; align-items: center; margin-bottom: 10px">
              <StatusBadge :status="selectedBooking.status" />
              <span class="badge gray">Booking #{{ selectedBooking.id }}</span>
            </div>
            <h2 style="font-size: 20px; margin-bottom: 14px">{{ selectedBooking.eventTitle }}</h2>
            <div class="detail-grid">
              <div class="detail-item"><CalendarDays :size="17" /><div><span>Event date</span><strong>{{ formatDateTime(selectedBooking.eventStartAt) }}</strong></div></div>
              <div class="detail-item"><Clock3 :size="17" /><div><span>End time</span><strong>{{ formatDateTime(selectedBooking.eventEndAt) }}</strong></div></div>
              <div class="detail-item"><MapPin :size="17" /><div><span>Location</span><strong>{{ selectedBooking.eventLocation }}</strong></div></div>
              <div class="detail-item"><Ticket :size="17" /><div><span>Booked at</span><strong>{{ formatDateTime(selectedBooking.bookedAt) }}</strong></div></div>
            </div>
            <p v-if="selectedBooking.notes" style="font-size: 13px; color: var(--muted)"><strong>Notes:</strong> {{ selectedBooking.notes }}</p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="selectedBooking = null">Close</button>
            <button v-if="selectedBooking.status === 'confirmed'" type="button" class="btn btn-danger" @click="cancel(selectedBooking)">Cancel booking</button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>
