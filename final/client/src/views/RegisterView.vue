<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { GraduationCap, Mail, Lock, UserRound, IdCard, Building2, ArrowRight } from 'lucide-vue-next';
import { useAuthStore } from '../stores/auth.js';
import { useUiStore } from '../stores/ui.js';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const form = reactive({
  name: '',
  email: '',
  studentId: '',
  department: '',
  phone: '',
  password: '',
  confirmPassword: '',
  agree: false
});
const error = ref('');

function validateForm() {
  if (form.name.trim().length < 2) return 'Please enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return 'Please enter a valid email address.';
  if (form.password.length < 6) return 'Password must be at least 6 characters.';
  if (form.password !== form.confirmPassword) return 'The two passwords do not match.';
  if (!form.agree) return 'Please accept the terms to continue.';
  return '';
}

async function submit() {
  error.value = validateForm();
  if (error.value) {
    ui.notify(error.value, 'error');
    return;
  }
  try {
    const user = await auth.register({
      name: form.name,
      email: form.email,
      studentId: form.studentId,
      department: form.department,
      phone: form.phone,
      password: form.password
    });
    ui.notify(`Welcome to CampusHub, ${user.name.split(' ')[0]}! Check your email to verify your account.`);
    router.push('/');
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
        <h1>Your campus,<br />connected.</h1>
        <p>Create your student account to explore events, save your place and build a personal activity history.</p>
      </div>
      <div class="auth-features">
        <div class="auth-feature"><UserRound :size="18" /> A personal profile you can update anytime</div>
        <div class="auth-feature"><Mail :size="18" /> Event confirmations in your booking list</div>
        <div class="auth-feature"><Lock :size="18" /> Passwords stored as secure hashes</div>
      </div>
    </section>

    <section class="auth-panel">
      <div class="auth-form-wrap" style="max-width: 480px">
        <h2>Create your account</h2>
        <p>Join CampusHub in less than a minute.</p>

        <form @submit.prevent="submit">
          <div class="form-grid">
            <div class="field full">
              <label for="name">Full name</label>
              <div style="position: relative">
                <UserRound :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
                <input id="name" v-model="form.name" type="text" placeholder="John Doe" style="padding-left: 38px" />
              </div>
            </div>

            <div class="field full">
              <label for="reg-email">Email address</label>
              <div style="position: relative">
                <Mail :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
                <input id="reg-email" v-model="form.email" type="email" placeholder="you@university.edu" style="padding-left: 38px" />
              </div>
            </div>

            <div class="field">
              <label for="student-id">Student ID <span style="color: var(--muted-light); font-weight: 500">(optional)</span></label>
              <div style="position: relative">
                <IdCard :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
                <input id="student-id" v-model="form.studentId" type="text" placeholder="STU-2024007" style="padding-left: 38px" />
              </div>
            </div>

            <div class="field">
              <label for="department">Department</label>
              <div style="position: relative">
                <Building2 :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
                <input id="department" v-model="form.department" type="text" placeholder="Computer Science" style="padding-left: 38px" />
              </div>
            </div>

            <div class="field full">
              <label for="reg-password">Password</label>
              <div style="position: relative">
                <Lock :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
                <input id="reg-password" v-model="form.password" type="password" placeholder="At least 6 characters" style="padding-left: 38px" />
              </div>
            </div>

            <div class="field full">
              <label for="confirm-password">Confirm password</label>
              <div style="position: relative">
                <Lock :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
                <input id="confirm-password" v-model="form.confirmPassword" type="password" placeholder="Repeat your password" style="padding-left: 38px" />
              </div>
            </div>
          </div>

          <label class="checkbox-row" style="margin-bottom: 14px">
            <input v-model="form.agree" type="checkbox" />
            <span>I agree to use CampusHub responsibly and understand that bookings can be cancelled from my dashboard.</span>
          </label>

          <p v-if="error" class="error-text" style="margin-bottom: 10px">{{ error }}</p>

          <div style="display: flex; align-items: flex-start; gap: 8px; padding: 10px 12px; border-radius: 10px; background: var(--blue-50); margin-bottom: 14px">
            <Mail :size="15" color="#2563eb" style="margin-top: 2px; flex: none" />
            <p style="margin: 0; font-size: 11.5px; line-height: 1.5; color: #1e40af">
              We will send a verification link to your email after you register.
            </p>
          </div>

          <button type="submit" class="btn btn-primary btn-block" :disabled="auth.loading">
            <span v-if="auth.loading" class="spinner" style="width: 16px; height: 16px; border-width: 2px"></span>
            {{ auth.loading ? 'Creating account…' : 'Create account' }}
            <ArrowRight v-if="!auth.loading" :size="16" />
          </button>
        </form>

        <p style="text-align: center; color: var(--muted); font-size: 12.5px; margin-top: 20px">
          Already registered?
          <RouterLink to="/login" style="color: var(--blue-600); font-weight: 700">Sign in</RouterLink>
        </p>
      </div>
    </section>
  </div>
</template>
