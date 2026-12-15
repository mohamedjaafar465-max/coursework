<script setup>
import { computed } from 'vue';

const props = defineProps({
  data: { type: Array, default: () => [] }
});

const items = computed(() => {
  const max = Math.max(1, ...props.data.map((item) => Number(item.count) || 0));
  return props.data.map((item) => {
    const date = new Date(`${item.month}-01T00:00:00`);
    const label = Number.isNaN(date.getTime()) ? item.month : new Intl.DateTimeFormat('en-GB', { month: 'short' }).format(date);
    return {
      ...item,
      label,
      height: Math.max(4, Math.round(((Number(item.count) || 0) / max) * 100))
    };
  });
});
</script>

<template>
  <div v-if="items.length" class="bar-chart">
    <div v-for="(item, index) in items" :key="`${item.month}-${index}`" class="bar-column">
      <strong>{{ item.count }}</strong>
      <div class="bar" :style="{ height: `${item.height}%` }"></div>
      <small>{{ item.label }}</small>
    </div>
  </div>
  <p v-else style="color: var(--muted); font-size: 13px; padding: 40px 0; text-align: center">No registration data yet.</p>
</template>
