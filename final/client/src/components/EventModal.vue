<script setup>
import { computed } from 'vue';
import { X, CalendarDays, Clock3, MapPin, Users, Ticket, ArrowRight } from 'lucide-vue-next';
import CategoryBadge from './CategoryBadge.vue';
import StatusBadge from './StatusBadge.vue';
import { formatDateTime, formatTime } from '../utils/format.js';

const props = defineProps({
  event: { type: Object, required: true },
  registered: { type: Boolean, default: false }
});

defineEmits(['close', 'register', 'view-bookings']);

const bookedPercent = computed(() =>
  props.event.capacity ? Math.min(100, Math.round((props.event.bookedCount / props.event.capacity) * 100)) : 0
);
const canRegister = computed(() =>
  props.event.status === 'upcoming' && !props.event.isFull && !props.event.isPast && !props.registered
);
</script>

<template>
  <div class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal">
      <div class="modal-header">
        <h3>Event details</h3>
        <button type="button" class="icon-button" aria-label="Close" @click="$emit('close')">
          <X :size="18" />
        </button>
      </div>

      <div class="modal-body">
        <div class="detail-hero">
          <img :src="event.imageUrl" :alt="event.title" />
        </div>

        <div class="event-card-meta" style="margin-bottom: 12px">
          <CategoryBadge :name="event.categoryName" />
          <StatusBadge :status="event.status" />
          <span v-if="registered" class="badge green">You are registered</span>
        </div>

        <h2 style="font-size: 21px; letter-spacing: -0.5px; margin-bottom: 10px">{{ event.title }}</h2>
        <p style="color: var(--muted); font-size: 13px; line-height: 1.65; margin-bottom: 4px">
          {{ event.description }}
        </p>

        <div class="detail-grid">
          <div class="detail-item">
            <CalendarDays :size="17" />
            <div><span>Date</span><strong>{{ formatDateTime(event.startAt) }}</strong></div>
          </div>
          <div class="detail-item">
            <Clock3 :size="17" />
            <div><span>Time</span><strong>{{ formatTime(event.startAt) }} – {{ formatTime(event.endAt) }}</strong></div>
          </div>
          <div class="detail-item">
            <MapPin :size="17" />
            <div><span>Location</span><strong>{{ event.location }}</strong></div>
          </div>
          <div class="detail-item">
            <Users :size="17" />
            <div><span>Attendance</span><strong>{{ event.bookedCount }} / {{ event.capacity }} registered</strong></div>
          </div>
        </div>

        <div class="card" style="padding: 14px; background: var(--surface-alt)">
          <div style="display: flex; justify-content: space-between; font-size: 12px; font-weight: 700; margin-bottom: 8px">
            <span>Available seats</span>
            <span>{{ event.seatsAvailable }} left</span>
          </div>
          <div class="seat-bar">
            <div class="seat-bar-fill" :class="{ full: event.isFull }" :style="{ width: `${bookedPercent}%` }"></div>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" @click="$emit('close')">Close</button>
        <button v-if="registered" type="button" class="btn btn-primary" @click="$emit('view-bookings')">
          My booking <ArrowRight :size="15" />
        </button>
        <button v-else type="button" class="btn btn-primary" :disabled="!canRegister" @click="$emit('register', event)">
          <Ticket :size="16" />
          {{ event.isFull ? 'Event full' : event.isPast ? 'Event ended' : 'Register now' }}
        </button>
      </div>
    </div>
  </div>
</template>
