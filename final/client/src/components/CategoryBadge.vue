<script setup>
import { computed } from 'vue';

const props = defineProps({
  name: { type: String, required: true }
});

const tones = {
  technology: 'blue',
  career: 'purple',
  sports: 'green',
  culture: 'orange',
  workshop: 'cyan',
  wellness: 'pink'
};

const tone = computed(() => tones[props.name?.toLowerCase()] || 'gray');
</script>

<template>
  <span class="badge" :class="tone">{{ name }}</span>
</template>
