<script setup>
import { computed } from 'vue';

const props = defineProps({
  status: { type: String, required: true }
});

const map = {
  upcoming: { label: 'Upcoming', tone: 'blue' },
  ongoing: { label: 'Ongoing', tone: 'cyan' },
  completed: { label: 'Completed', tone: 'gray' },
  cancelled: { label: 'Cancelled', tone: 'red' },
  confirmed: { label: 'Confirmed', tone: 'green' },
  active: { label: 'Active', tone: 'green' },
  inactive: { label: 'Inactive', tone: 'gray' }
};

const current = computed(() => map[props.status] || { label: props.status, tone: 'gray' });
</script>

<template>
  <span class="badge" :class="current.tone">{{ current.label }}</span>
</template>
