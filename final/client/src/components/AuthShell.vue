<script setup>
import { GraduationCap, CalendarDays, TicketCheck, ShieldCheck } from 'lucide-vue-next';

defineProps({
  heading: { type: String, default: 'University life,\nall in one place.' },
  description: {
    type: String,
    default: 'Discover what is happening on campus, register in seconds and keep every booking organised from one clean dashboard.'
  }
});
</script>

<template>
  <div class="auth-shell">
    <section class="auth-art">
      <div class="brand">
        <div class="brand-mark"><GraduationCap :size="21" /></div>
        CampusHub
      </div>
      <div>
        <h1 style="white-space: pre-line">{{ heading }}</h1>
        <p>{{ description }}</p>
      </div>
      <div class="auth-features">
        <div class="auth-feature"><CalendarDays :size="18" /> Browse events by category and date</div>
        <div class="auth-feature"><TicketCheck :size="18" /> Manage registrations and available seats</div>
        <div class="auth-feature"><ShieldCheck :size="18" /> Secure role-based administrator tools</div>
      </div>
    </section>

    <section class="auth-panel">
      <div class="auth-form-wrap">
        <slot />
      </div>
    </section>
  </div>
</template>
