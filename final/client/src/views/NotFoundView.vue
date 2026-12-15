<script setup>
import { useRouter } from 'vue-router';
import { Compass } from 'lucide-vue-next';

const router = useRouter();
</script>

<template>
  <div class="card">
    <div class="empty-state" style="padding: 90px 20px">
      <div class="empty-icon"><Compass :size="30" /></div>
      <h1 style="font-size: 34px; margin-bottom: 8px">404</h1>
      <h3>We could not find that page</h3>
      <p>The link may be outdated, or the page may have moved. Head back to your dashboard to keep exploring CampusHub.</p>
      <button type="button" class="btn btn-primary" @click="router.push('/')">Back to dashboard</button>
    </div>
  </div>
</template>
