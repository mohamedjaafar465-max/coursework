<script setup>
defineProps({
  message: { type: String, default: 'Loading data…' }
});
</script>

<template>
  <div class="loading-state">
    <span class="spinner" aria-hidden="true"></span>
    <span>{{ message }}</span>
  </div>
</template>
