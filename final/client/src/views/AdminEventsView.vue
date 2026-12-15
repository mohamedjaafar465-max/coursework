<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { Search, Plus, Pencil, Trash2, Users, X, ChevronLeft, ChevronRight, CalendarDays } from 'lucide-vue-next';
import StatusBadge from '../components/StatusBadge.vue';
import CategoryBadge from '../components/CategoryBadge.vue';
import EmptyState from '../components/EmptyState.vue';
import LoadingState from '../components/LoadingState.vue';
import { useEventsStore } from '../stores/events.js';
import { useUiStore } from '../stores/ui.js';
import { getErrorMessage } from '../api/client.js';
import { formatDateTime, toInputDateTime, defaultStartDateTime, defaultEndDateTime } from '../utils/format.js';

const eventsStore = useEventsStore();
const ui = useUiStore();

const search = ref('');
const page = ref(1);
const formOpen = ref(false);
const editingId = ref(null);
const selectedEvent = ref(null);
const submitting = ref(false);

const imageOptions = [
  { value: '/images/event-tech.svg', label: 'Technology summit' },
  { value: '/images/event-workshop.svg', label: 'Workshop' },
  { value: '/images/event-career.svg', label: 'Career fair' },
  { value: '/images/event-sports.svg', label: 'Sports' },
  { value: '/images/event-culture.svg', label: 'Culture / music' },
  { value: '/images/event-wellness.svg', label: 'Wellness' }
];

const statuses = ['upcoming', 'ongoing', 'completed', 'cancelled'];

const form = reactive({
  title: '',
  description: '',
  categoryId: '',
  location: '',
  startAt: '',
  endAt: '',
  capacity: 30,
  status: 'upcoming',
  imageUrl: '/images/event-tech.svg'
});

const pageNumbers = computed(() => {
  const pages = eventsStore.pages;
  const start = Math.max(1, Math.min(page.value - 2, pages - 4));
  return Array.from({ length: Math.min(5, pages) }, (_, index) => start + index).filter((number) => number <= pages);
});

function emptyForm() {
  Object.assign(form, {
    title: '',
    description: '',
    categoryId: eventsStore.categories[0]?.id || '',
    location: '',
    startAt: defaultStartDateTime(7),
    endAt: defaultEndDateTime(7),
    capacity: 30,
    status: 'upcoming',
    imageUrl: '/images/event-tech.svg'
  });
}

async function load() {
  const params = { page: page.value, limit: 8, sort: 'newest' };
  if (search.value) params.search = search.value;
  try {
    await eventsStore.fetchEvents(params);
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  }
}

function openCreate() {
  editingId.value = null;
  emptyForm();
  formOpen.value = true;
}

function openEdit(event) {
  editingId.value = event.id;
  Object.assign(form, {
    title: event.title,
    description: event.description,
    categoryId: event.categoryId,
    location: event.location,
    startAt: toInputDateTime(event.startAt),
    endAt: toInputDateTime(event.endAt),
    capacity: event.capacity,
    status: event.status,
    imageUrl: event.imageUrl
  });
  formOpen.value = true;
}

function validateForm() {
  if (form.title.trim().length < 3) return 'Event title must be at least 3 characters.';
  if (form.description.trim().length < 10) return 'Description must be at least 10 characters.';
  if (!form.categoryId) return 'Please choose a category.';
  if (!form.location.trim()) return 'Please enter a location.';
  if (!form.startAt || !form.endAt) return 'Please choose start and end times.';
  if (new Date(form.endAt) <= new Date(form.startAt)) return 'End time must be after the start time.';
  if (Number(form.capacity) < 1) return 'Capacity must be at least 1.';
  return '';
}

async function submitForm() {
  const error = validateForm();
  if (error) return ui.notify(error, 'error');

  submitting.value = true;
  const payload = {
    title: form.title,
    description: form.description,
    categoryId: Number(form.categoryId),
    location: form.location,
    startAt: new Date(form.startAt).toISOString(),
    endAt: new Date(form.endAt).toISOString(),
    capacity: Number(form.capacity),
    status: form.status,
    imageUrl: form.imageUrl
  };

  try {
    if (editingId.value) {
      await eventsStore.updateEvent(editingId.value, payload);
      ui.notify('Event updated successfully.');
    } else {
      await eventsStore.createEvent(payload);
      ui.notify('New event created successfully.');
    }
    formOpen.value = false;
    await load();
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  } finally {
    submitting.value = false;
  }
}

async function removeEvent(event) {
  const confirmed = await ui.ask({
    title: 'Delete this event?',
    message: `“${event.title}” and its ${event.bookedCount} booking record(s) will be permanently removed. This cannot be undone.`,
    confirmText: 'Delete event',
    danger: true
  });
  if (!confirmed) return;
  try {
    await eventsStore.deleteEvent(event.id);
    ui.notify('Event deleted successfully.');
    await load();
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  }
}

async function openParticipants(event) {
  try {
    await eventsStore.fetchParticipants(event.id);
    selectedEvent.value = event;
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  }
}

function goToPage(next) {
  if (next < 1 || next > eventsStore.pages) return;
  page.value = next;
  load();
}

watch(search, () => {
  page.value = 1;
  load();
});

onMounted(async () => {
  await eventsStore.fetchCategories();
  await load();
});
</script>

<template>
  <div>
    <div class="page-heading">
      <div>
        <h1>Event Management</h1>
        <p>Create, update and monitor every university event.</p>
      </div>
      <button type="button" class="btn btn-primary" @click="openCreate"><Plus :size="16" /> Create event</button>
    </div>

    <div class="toolbar">
      <div class="search-box">
        <Search :size="16" />
        <input v-model="search" type="search" placeholder="Search events..." aria-label="Search events" />
      </div>
      <span class="badge blue">{{ eventsStore.total }} total events</span>
    </div>

    <LoadingState v-if="eventsStore.loading && !eventsStore.events.length" message="Loading events…" />

    <div v-else-if="eventsStore.events.length" class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Event</th>
            <th>Category</th>
            <th>Date</th>
            <th>Capacity</th>
            <th>Status</th>
            <th style="text-align: right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="event in eventsStore.events" :key="event.id">
            <td>
              <div class="table-person">
                <img :src="event.imageUrl" :alt="event.title" style="width: 52px; height: 40px; object-fit: cover; border-radius: 8px" />
                <div>
                  <strong>{{ event.title }}</strong>
                  <small>{{ event.location }}</small>
                </div>
              </div>
            </td>
            <td><CategoryBadge :name="event.categoryName" /></td>
            <td style="font-size: 12px">{{ formatDateTime(event.startAt) }}</td>
            <td>
              <strong style="font-size: 12px">{{ event.bookedCount }} / {{ event.capacity }}</strong>
              <div class="seat-bar" style="margin-top: 6px; width: 90px">
                <div class="seat-bar-fill" :class="{ full: event.isFull }" :style="{ width: `${Math.round((event.bookedCount / event.capacity) * 100)}%` }"></div>
              </div>
              <small style="color: var(--muted); font-size: 10px">{{ event.seatsAvailable }} seats left</small>
            </td>
            <td><StatusBadge :status="event.status" /></td>
            <td>
              <div class="table-actions" style="justify-content: flex-end">
                <button type="button" class="btn btn-secondary btn-sm" title="View registered students" @click="openParticipants(event)">
                  <Users :size="14" /> Students
                </button>
                <button type="button" class="btn btn-secondary btn-sm" @click="openEdit(event)"><Pencil :size="14" /> Edit</button>
                <button type="button" class="btn btn-soft-danger btn-sm" @click="removeEvent(event)"><Trash2 :size="14" /></button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="card">
      <EmptyState title="No events found" description="Create your first event or try another search term.">
        <button type="button" class="btn btn-primary" @click="openCreate"><Plus :size="15" /> Create event</button>
      </EmptyState>
    </div>

    <div v-if="eventsStore.pages > 1" class="pagination">
      <button type="button" :disabled="page === 1" @click="goToPage(page - 1)"><ChevronLeft :size="15" /></button>
      <button v-for="number in pageNumbers" :key="number" type="button" :class="{ active: number === page }" @click="goToPage(number)">{{ number }}</button>
      <button type="button" :disabled="page === eventsStore.pages" @click="goToPage(page + 1)"><ChevronRight :size="15" /></button>
    </div>

    <!-- Create / edit event modal -->
    <Transition name="fade">
      <div v-if="formOpen" class="modal-backdrop" @click.self="formOpen = false">
        <div class="modal wide">
          <div class="modal-header">
            <h3>{{ editingId ? 'Edit event' : 'Create new event' }}</h3>
            <button type="button" class="icon-button" aria-label="Close" @click="formOpen = false"><X :size="18" /></button>
          </div>
          <form @submit.prevent="submitForm">
            <div class="modal-body">
              <div class="form-grid">
                <div class="field full">
                  <label for="event-title">Event title</label>
                  <input id="event-title" v-model="form.title" type="text" placeholder="e.g. Tech Innovation Summit" />
                </div>
                <div class="field full">
                  <label for="event-description">Description</label>
                  <textarea id="event-description" v-model="form.description" placeholder="What will students experience at this event?"></textarea>
                </div>
                <div class="field">
                  <label for="event-category">Category</label>
                  <select id="event-category" v-model="form.categoryId">
                    <option v-for="category in eventsStore.categories" :key="category.id" :value="category.id">{{ category.name }}</option>
                  </select>
                </div>
                <div class="field">
                  <label for="event-location">Location</label>
                  <input id="event-location" v-model="form.location" type="text" placeholder="Main Auditorium" />
                </div>
                <div class="field">
                  <label for="event-start">Start date & time</label>
                  <input id="event-start" v-model="form.startAt" type="datetime-local" />
                </div>
                <div class="field">
                  <label for="event-end">End date & time</label>
                  <input id="event-end" v-model="form.endAt" type="datetime-local" />
                </div>
                <div class="field">
                  <label for="event-capacity">Maximum capacity</label>
                  <input id="event-capacity" v-model.number="form.capacity" type="number" min="1" max="10000" />
                  <span class="hint">Available seats are calculated from confirmed bookings.</span>
                </div>
                <div class="field">
                  <label>Event image</label>
                  <select v-model="form.imageUrl">
                    <option v-for="image in imageOptions" :key="image.value" :value="image.value">{{ image.label }}</option>
                  </select>
                  <img :src="form.imageUrl" alt="Event image preview" style="height: 74px; width: 100%; object-fit: cover; border-radius: 8px; margin-top: 6px" />
                </div>
                <div class="field full">
                  <label>Event status</label>
                  <div class="radio-group">
                    <label v-for="status in statuses" :key="status">
                      <input v-model="form.status" type="radio" name="eventStatus" :value="status" />
                      {{ status[0].toUpperCase() + status.slice(1) }}
                    </label>
                  </div>
                  <span class="hint">Only upcoming events accept new registrations.</span>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" @click="formOpen = false">Cancel</button>
              <button type="submit" class="btn btn-primary" :disabled="submitting">
                {{ submitting ? 'Saving…' : editingId ? 'Save changes' : 'Create event' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>

    <!-- Participants modal -->
    <Transition name="fade">
      <div v-if="selectedEvent" class="modal-backdrop" @click.self="selectedEvent = null">
        <div class="modal wide">
          <div class="modal-header">
            <div>
              <h3>Registered students</h3>
              <p style="color: var(--muted); font-size: 12px; margin: 4px 0 0">{{ selectedEvent.title }}</p>
            </div>
            <button type="button" class="icon-button" aria-label="Close" @click="selectedEvent = null"><X :size="18" /></button>
          </div>
          <div class="modal-body">
            <div style="display: flex; gap: 10px; margin-bottom: 16px">
              <span class="badge blue">{{ eventsStore.participants.length }} registered</span>
              <span class="badge green">{{ selectedEvent.seatsAvailable }} seats left</span>
              <span class="badge gray"><CalendarDays :size="12" /> {{ formatDateTime(selectedEvent.startAt) }}</span>
            </div>
            <div v-if="eventsStore.participants.length" class="table-wrap">
              <table class="data-table" style="min-width: 560px">
                <thead><tr><th>Student</th><th>Student ID</th><th>Department</th><th>Booked</th></tr></thead>
                <tbody>
                  <tr v-for="participant in eventsStore.participants" :key="participant.booking_id">
                    <td>
                      <div class="table-person">
                        <span class="avatar small">{{ participant.name.split(' ').map((part) => part[0]).slice(0, 2).join('') }}</span>
                        <div><strong>{{ participant.name }}</strong><small>{{ participant.email }}</small></div>
                      </div>
                    </td>
                    <td>{{ participant.student_id || '—' }}</td>
                    <td>{{ participant.department || '—' }}</td>
                    <td style="font-size: 12px">{{ formatDateTime(participant.booked_at) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <EmptyState v-else title="No registrations yet" description="Students who register for this event will appear here." />
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="selectedEvent = null">Close</button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>
