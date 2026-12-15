<script setup>
defineProps({
  label: { type: String, required: true },
  value: { type: [Number, String], required: true },
  icon: { type: Function, required: true },
  tone: { type: String, default: 'blue' },
  trend: { type: String, default: '' }
});
</script>

<template>
  <div class="stat-card">
    <div class="stat-icon" :class="tone">
      <component :is="icon" :size="22" />
    </div>
    <div>
      <div class="value">{{ value }}</div>
      <div class="label">{{ label }}</div>
    </div>
    <span v-if="trend" class="trend">{{ trend }}</span>
  </div>
</template>
