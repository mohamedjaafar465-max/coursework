<script setup>
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { GraduationCap, Mail, Lock, Eye, EyeOff, ArrowRight, CalendarDays, TicketCheck, ShieldCheck } from 'lucide-vue-next';
import { useAuthStore } from '../stores/auth.js';
import { useUiStore } from '../stores/ui.js';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const form = reactive({ email: '', password: '' });
const showPassword = ref(false);
const error = ref('');

function fillDemo(type) {
  form.email = type === 'admin' ? 'admin@campushub.edu' : 'student@campushub.edu';
  form.password = type === 'admin' ? 'Admin@123' : 'Student@123';
  error.value = '';
}

async function submit() {
  error.value = '';
  if (!form.email || !form.password) {
    error.value = 'Please enter both your email address and password.';
    return;
  }
  try {
    const user = await auth.login({ ...form });
    ui.notify(`Welcome back, ${user.name.split(' ')[0]}!`);
    const redirect = route.query.redirect;
    router.push(typeof redirect === 'string' ? redirect : user.role === 'admin' ? '/admin' : '/');
  } catch (err) {
    error.value = err.message;
    ui.notify(err.message, 'error');
  }
}
</script>

<template>
  <div class="auth-shell">
    <section class="auth-art">
      <div class="brand">
        <div class="brand-mark"><GraduationCap :size="21" /></div>
        CampusHub
      </div>
      <div>
        <h1>University life,<br />all in one place.</h1>
        <p>Discover what is happening on campus, register in seconds and keep every booking organised from one clean dashboard.</p>
      </div>
      <div class="auth-features">
        <div class="auth-feature"><CalendarDays :size="18" /> Browse events by category and date</div>
        <div class="auth-feature"><TicketCheck :size="18" /> Manage registrations and available seats</div>
        <div class="auth-feature"><ShieldCheck :size="18" /> Secure role-based administrator tools</div>
      </div>
    </section>

    <section class="auth-panel">
      <div class="auth-form-wrap">
        <h2>Welcome back</h2>
        <p>Sign in to continue to your CampusHub dashboard.</p>

        <form @submit.prevent="submit">
          <div class="field">
            <label for="email">Email address</label>
            <div style="position: relative">
              <Mail :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
              <input id="email" v-model="form.email" type="email" placeholder="you@university.edu" style="padding-left: 38px" :class="{ invalid: error }" />
            </div>
          </div>

          <div class="field">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 6px">
              <label for="password" style="margin-bottom: 0">Password</label>
              <RouterLink to="/forgot-password" style="font-size: 11.5px; color: var(--blue-600); font-weight: 700">Forgot password?</RouterLink>
            </div>
            <div style="position: relative">
              <Lock :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
              <input
                id="password"
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="Enter your password"
                style="padding-left: 38px; padding-right: 40px"
                :class="{ invalid: error }"
              />
              <button type="button" aria-label="Show password" style="position: absolute; right: 8px; top: 8px; border: 0; background: none; color: var(--muted-light); padding: 5px" @click="showPassword = !showPassword">
                <EyeOff v-if="showPassword" :size="16" />
                <Eye v-else :size="16" />
              </button>
            </div>
          </div>

          <p v-if="error" class="error-text">{{ error }}</p>

          <button type="submit" class="btn btn-primary btn-block" style="margin-top: 8px" :disabled="auth.loading">
            <span v-if="auth.loading" class="spinner" style="width: 16px; height: 16px; border-width: 2px"></span>
            {{ auth.loading ? 'Signing in…' : 'Sign in' }}
            <ArrowRight v-if="!auth.loading" :size="16" />
          </button>
        </form>

        <div class="demo-credentials">
          <p>Demo accounts</p>
          <div class="demo-row">
            <button type="button" @click="fillDemo('student')">Student demo</button>
            <button type="button" @click="fillDemo('admin')">Admin demo</button>
          </div>
        </div>

        <p style="text-align: center; color: var(--muted); font-size: 12.5px; margin-top: 22px">
          New to CampusHub?
          <RouterLink to="/register" style="color: var(--blue-600); font-weight: 700">Create an account</RouterLink>
        </p>
      </div>
    </section>
  </div>
</template>
