<script setup>
import { computed, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ArrowLeft, KeyRound, Lock, CheckCircle2 } from 'lucide-vue-next';
import AuthShell from '../components/AuthShell.vue';
import { useAuthStore } from '../stores/auth.js';
import { useUiStore } from '../stores/ui.js';
import { getErrorMessage } from '../api/client.js';

const route = useRoute();
const auth = useAuthStore();
const ui = useUiStore();
const token = computed(() => (typeof route.query.token === 'string' ? route.query.token : ''));
const form = reactive({ password: '', confirmPassword: '' });
const busy = ref(false);
const done = ref(false);

async function submit() {
  if (!token.value) {
    ui.notify('This reset link is missing its token. Please request a new one.', 'error');
    return;
  }
  if (form.password.length < 6) {
    ui.notify('Password must be at least 6 characters.', 'error');
    return;
  }
  if (form.password !== form.confirmPassword) {
    ui.notify('The two passwords do not match.', 'error');
    return;
  }

  busy.value = true;
  try {
    await auth.resetPassword(token.value, form.password);
    done.value = true;
    ui.notify('Your password has been reset. Please sign in.');
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AuthShell heading="Choose a new password.\nThen get back to campus." description="Use a strong password you do not use on other websites. Reset links work once and expire after 30 minutes.">
    <h2>Set a new password</h2>
    <p>Your new password must be at least 6 characters.</p>

    <div v-if="done" class="demo-credentials">
      <p>Password updated</p>
      <p style="margin: 0 0 14px; font-size: 12.5px; line-height: 1.6; color: var(--navy-700)">
        You can now sign in with your new password.
      </p>
      <RouterLink to="/login" class="btn btn-primary btn-block">
        <CheckCircle2 :size="16" /> Go to sign in
      </RouterLink>
    </div>

    <div v-else-if="!token" class="demo-credentials">
      <p>Invalid link</p>
      <p style="margin: 0 0 14px; font-size: 12.5px; color: var(--navy-700)">This link does not contain a reset token.</p>
      <RouterLink to="/forgot-password" class="btn btn-primary btn-block">Request a new link</RouterLink>
    </div>

    <form v-else @submit.prevent="submit">
      <div class="field">
        <label for="reset-password">New password</label>
        <div style="position: relative">
          <Lock :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
          <input id="reset-password" v-model="form.password" type="password" placeholder="At least 6 characters" style="padding-left: 38px" />
        </div>
      </div>
      <div class="field">
        <label for="reset-confirm">Confirm new password</label>
        <div style="position: relative">
          <KeyRound :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
          <input id="reset-confirm" v-model="form.confirmPassword" type="password" placeholder="Repeat your new password" style="padding-left: 38px" />
        </div>
      </div>
      <button type="submit" class="btn btn-primary btn-block" style="margin-top: 8px" :disabled="busy">
        <span v-if="busy" class="spinner" style="width: 16px; height: 16px; border-width: 2px"></span>
        {{ busy ? 'Updating…' : 'Update password' }}
      </button>
    </form>

    <RouterLink to="/login" class="link-button" style="display: inline-flex; margin-top: 22px">
      <ArrowLeft :size="14" /> Back to sign in
    </RouterLink>
  </AuthShell>
</template>
