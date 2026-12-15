<script setup>
import { AlertTriangle } from 'lucide-vue-next';
import { useUiStore } from '../stores/ui.js';

const ui = useUiStore();
</script>

<template>
  <Transition name="fade">
    <div v-if="ui.confirmation" class="modal-backdrop" @click.self="ui.answer(false)">
      <div class="modal" style="max-width: 430px">
        <div class="modal-body" style="padding-bottom: 12px">
          <div style="display: flex; gap: 14px; align-items: flex-start">
            <div :class="['activity-icon', ui.confirmation.danger ? 'red' : 'blue']" style="width: 40px; height: 40px">
              <AlertTriangle :size="20" />
            </div>
            <div>
              <h3 style="margin-bottom: 6px; font-size: 17px">{{ ui.confirmation.title }}</h3>
              <p style="color: var(--muted); font-size: 13px; line-height: 1.55; margin: 0">
                {{ ui.confirmation.message }}
              </p>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" @click="ui.answer(false)">
            {{ ui.confirmation.cancelText }}
          </button>
          <button
            type="button"
            :class="['btn', ui.confirmation.danger ? 'btn-danger' : 'btn-primary']"
            @click="ui.answer(true)"
          >
            {{ ui.confirmation.confirmText }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>
