<script setup>
import { computed } from 'vue';

const props = defineProps({
  data: { type: Array, default: () => [] }
});

const radius = 48;
const circumference = 2 * Math.PI * radius;
const total = computed(() => props.data.reduce((sum, item) => sum + (Number(item.count) || 0), 0));

const segments = computed(() => {
  let offset = 0;
  return props.data.map((item) => {
    const count = Number(item.count) || 0;
    const length = total.value ? (count / total.value) * circumference : 0;
    const segment = {
      ...item,
      dash: `${length} ${circumference - length}`,
      offset: -offset,
      percent: total.value ? Math.round((count / total.value) * 100) : 0
    };
    offset += length;
    return segment;
  });
});
</script>

<template>
  <div v-if="total" class="donut-wrap">
    <svg width="126" height="126" viewBox="0 0 126 126" aria-label="Events by category chart">
      <circle cx="63" cy="63" :r="radius" fill="none" stroke="#eef2f7" stroke-width="16" />
      <circle
        v-for="(segment, index) in segments"
        :key="`${segment.name}-${index}`"
        cx="63"
        cy="63"
        :r="radius"
        fill="none"
        :stroke="segment.color"
        stroke-width="16"
        :stroke-dasharray="segment.dash"
        :stroke-dashoffset="segment.offset"
        transform="rotate(-90 63 63)"
      />
      <text x="63" y="59" text-anchor="middle" font-size="20" font-weight="800" fill="#172033">{{ total }}</text>
      <text x="63" y="76" text-anchor="middle" font-size="10" fill="#64748b">events</text>
    </svg>
    <div class="donut-legend">
      <div v-for="(segment, index) in segments" :key="`${segment.name}-legend-${index}`" class="legend-row">
        <span class="legend-dot" :style="{ background: segment.color }"></span>
        <span>{{ segment.name }}</span>
        <strong>{{ segment.count }}</strong>
      </div>
    </div>
  </div>
  <p v-else style="color: var(--muted); font-size: 13px; padding: 30px 0; text-align: center">No events to chart yet.</p>
</template>
