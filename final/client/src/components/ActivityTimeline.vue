<script setup>
import {
  TicketCheck,
  CalendarPlus,
  CalendarDays,
  CalendarX,
  Star,
  UserPlus,
  UserCog,
  KeyRound,
  Activity
} from 'lucide-vue-next';
import { relativeTime } from '../utils/format.js';

defineProps({
  activities: { type: Array, default: () => [] }
});

const icons = {
  booking_created: TicketCheck,
  booking_cancelled: CalendarX,
  event_created: CalendarPlus,
  event_updated: CalendarDays,
  event_deleted: CalendarX,
  points_awarded: Star,
  account_created: UserPlus,
  profile_updated: UserCog,
  student_updated: UserCog,
  password_changed: KeyRound
};

const tones = {
  booking_created: 'green',
  booking_cancelled: 'red',
  event_created: 'blue',
  event_updated: 'blue',
  event_deleted: 'red',
  points_awarded: 'purple',
  account_created: 'green',
  profile_updated: 'blue',
  student_updated: 'orange',
  password_changed: 'orange'
};
</script>

<template>
  <div v-if="activities.length" class="activity-list">
    <div v-for="activity in activities" :key="activity.id" class="activity-item">
      <div class="activity-icon" :class="tones[activity.action] || 'blue'">
        <component :is="icons[activity.action] || Activity" :size="15" />
      </div>
      <div>
        <p>{{ activity.description }}</p>
        <small>{{ relativeTime(activity.created_at) }}</small>
      </div>
    </div>
  </div>
  <p v-else style="color: var(--muted); font-size: 13px; padding: 20px 0">No recent activity yet.</p>
</template>
