<script setup>
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-vue-next';
import { useUiStore } from '../stores/ui.js';

const ui = useUiStore();

const icons = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info
};
</script>

<template>
  <div class="toast-stack" aria-live="polite">
    <TransitionGroup name="fade">
      <div v-for="toast in ui.toasts" :key="toast.id" class="toast" :class="toast.type">
        <component :is="icons[toast.type] || Info" :size="18" />
        <p>{{ toast.message }}</p>
        <button type="button" aria-label="Dismiss notification" @click="ui.dismiss(toast.id)">
          <X :size="16" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
