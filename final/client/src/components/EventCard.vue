<script setup>
import { computed } from 'vue';
import { MapPin, Clock3, Users, ArrowUpRight } from 'lucide-vue-next';
import CategoryBadge from './CategoryBadge.vue';
import StatusBadge from './StatusBadge.vue';
import { dateParts, formatTime } from '../utils/format.js';

const props = defineProps({
  event: { type: Object, required: true },
  registered: { type: Boolean, default: false }
});

defineEmits(['view', 'register']);

const date = computed(() => dateParts(props.event.startAt));
const bookedPercent = computed(() => {
  if (!props.event.capacity) return 0;
  return Math.min(100, Math.round((props.event.bookedCount / props.event.capacity) * 100));
});
const canRegister = computed(() =>
  props.event.status === 'upcoming' && !props.event.isFull && !props.event.isPast && !props.registered
);
</script>

<template>
  <article class="event-card">
    <div class="event-image-wrap" @click="$emit('view', event)">
      <img :src="event.imageUrl" :alt="event.title" loading="lazy" />
      <div class="event-date-badge">
        <strong>{{ date.day }}</strong>
        <span>{{ date.month }}</span>
      </div>
    </div>

    <div class="event-card-body">
      <div class="event-card-meta">
        <CategoryBadge :name="event.categoryName" />
        <StatusBadge v-if="event.status !== 'upcoming'" :status="event.status" />
      </div>

      <h3 @click="$emit('view', event)" style="cursor: pointer">{{ event.title }}</h3>
      <p class="event-description">{{ event.description }}</p>

      <div class="event-info-row">
        <Clock3 :size="14" />
        <span>{{ formatTime(event.startAt) }} – {{ formatTime(event.endAt) }}</span>
      </div>
      <div class="event-info-row">
        <MapPin :size="14" />
        <span>{{ event.location }}</span>
      </div>

      <div>
        <div class="seat-bar">
          <div class="seat-bar-fill" :class="{ full: event.isFull }" :style="{ width: `${bookedPercent}%` }"></div>
        </div>
        <div class="seat-text" style="margin-top: 6px">
          <strong>{{ event.seatsAvailable }}</strong> of {{ event.capacity }} seats available
        </div>
      </div>
    </div>

    <div class="event-card-footer">
      <button type="button" class="btn btn-secondary btn-sm" @click="$emit('view', event)">
        Details <ArrowUpRight :size="14" />
      </button>
      <button
        type="button"
        :class="['btn', registered ? 'btn-secondary' : 'btn-primary', 'btn-sm']"
        :disabled="!canRegister"
        @click="$emit('register', event)"
      >
        {{ registered ? 'Registered' : event.isFull ? 'Full' : event.isPast ? 'Ended' : 'Register' }}
      </button>
    </div>
  </article>
</template>
