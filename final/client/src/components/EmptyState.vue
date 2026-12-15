<script setup>
import { Inbox } from 'lucide-vue-next';

defineProps({
  title: { type: String, default: 'Nothing here yet' },
  description: { type: String, default: '' }
});
</script>

<template>
  <div class="empty-state">
    <div class="empty-icon"><Inbox :size="28" /></div>
    <h3>{{ title }}</h3>
    <p v-if="description">{{ description }}</p>
    <slot />
  </div>
</template>
