<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ArrowLeft, CheckCircle2, MailCheck, RefreshCw } from 'lucide-vue-next';
import AuthShell from '../components/AuthShell.vue';
import { useAuthStore } from '../stores/auth.js';
import { useUiStore } from '../stores/ui.js';
import { getErrorMessage } from '../api/client.js';

const route = useRoute();
const auth = useAuthStore();
const ui = useUiStore();
const token = computed(() => (typeof route.query.token === 'string' ? route.query.token : ''));
const state = ref('loading');
const message = ref('Verifying your email address…');

async function verify() {
  if (!token.value) {
    state.value = 'error';
    message.value = 'This link does not contain a verification token.';
    return;
  }

  state.value = 'loading';
  message.value = 'Verifying your email address…';
  try {
    await auth.verifyEmail(token.value);
    state.value = 'success';
    message.value = 'Your email address is verified. You can continue using CampusHub.';
    ui.notify('Your email address has been verified.');
  } catch (error) {
    state.value = 'error';
    message.value = getErrorMessage(error);
    ui.notify(message.value, 'error');
  }
}

onMounted(verify);
</script>

<template>
  <AuthShell heading="One last step.\nConfirm your email." description="Verifying your address helps us keep your university account secure and ensures you receive important booking updates.">
    <h2>Email verification</h2>
    <p>We are checking your secure verification link.</p>

    <div class="demo-credentials">
      <p>Verification status</p>
      <div style="display: flex; align-items: flex-start; gap: 10px">
        <span v-if="state === 'loading'" class="spinner" style="width: 18px; height: 18px; margin-top: 2px"></span>
        <CheckCircle2 v-else-if="state === 'success'" :size="19" color="#059669" style="margin-top: 1px" />
        <MailCheck v-else :size="19" color="#dc2626" style="margin-top: 1px" />
        <p style="margin: 0; font-size: 12.5px; line-height: 1.6; color: var(--navy-700)">{{ message }}</p>
      </div>
      <button v-if="state === 'error'" type="button" class="btn btn-secondary btn-block" style="margin-top: 14px" @click="verify">
        <RefreshCw :size="15" /> Try again
      </button>
    </div>

    <RouterLink :to="auth.isAuthenticated ? '/' : '/login'" class="btn btn-primary btn-block" style="margin-top: 20px">
      Continue to CampusHub
    </RouterLink>
    <RouterLink to="/login" class="link-button" style="display: inline-flex; margin-top: 16px">
      <ArrowLeft :size="14" /> Back to sign in
    </RouterLink>
  </AuthShell>
</template>
