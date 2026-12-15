<script setup>
import { reactive, ref } from 'vue';
import { ArrowLeft, Mail, Send } from 'lucide-vue-next';
import AuthShell from '../components/AuthShell.vue';
import { useAuthStore } from '../stores/auth.js';
import { useUiStore } from '../stores/ui.js';
import { getErrorMessage } from '../api/client.js';

const auth = useAuthStore();
const ui = useUiStore();
const form = reactive({ email: '' });
const busy = ref(false);
const submitted = ref(false);

async function submit() {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    ui.notify('Please enter a valid email address.', 'error');
    return;
  }

  busy.value = true;
  try {
    await auth.requestPasswordReset(form.email);
    submitted.value = true;
    ui.notify('If this account exists, a reset link has been sent.');
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AuthShell heading="Forgot your password?\nWe will help you back in." description="Enter your university email and we will send you a secure, single-use link to choose a new password.">
    <h2>Reset your password</h2>
    <p>We will email a secure link to your registered address.</p>

    <div v-if="submitted" class="demo-credentials">
      <p>Check your inbox</p>
      <p style="margin: 0; font-size: 12.5px; line-height: 1.6; color: var(--navy-700)">
        If an account exists for <strong>{{ form.email }}</strong>, a reset link has been sent. For this assessment project, open the development mailbox with <code>npm run mail:list</code> to view the link.
      </p>
    </div>

    <form v-else @submit.prevent="submit">
      <div class="field">
        <label for="forgot-email">Email address</label>
        <div style="position: relative">
          <Mail :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
          <input id="forgot-email" v-model="form.email" type="email" placeholder="you@university.edu" style="padding-left: 38px" />
        </div>
      </div>
      <button type="submit" class="btn btn-primary btn-block" style="margin-top: 8px" :disabled="busy">
        <span v-if="busy" class="spinner" style="width: 16px; height: 16px; border-width: 2px"></span>
        <Send v-else :size="16" />
        {{ busy ? 'Sending…' : 'Send reset link' }}
      </button>
    </form>

    <RouterLink to="/login" class="link-button" style="display: inline-flex; margin-top: 22px">
      <ArrowLeft :size="14" /> Back to sign in
    </RouterLink>
  </AuthShell>
</template>
