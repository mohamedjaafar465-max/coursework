<script setup>
import { onMounted, reactive, ref, watch } from 'vue';
import { UserRound, Mail, MailCheck, IdCard, Building2, Phone, KeyRound, Save, ShieldCheck, Star } from 'lucide-vue-next';
import { useAuthStore } from '../stores/auth.js';
import { useUiStore } from '../stores/ui.js';
import { getErrorMessage } from '../api/client.js';
import { formatDate, initials } from '../utils/format.js';

const auth = useAuthStore();
const ui = useUiStore();
const tab = ref('profile');
const saving = ref(false);

const form = reactive({ name: '', email: '', phone: '', department: '', studentId: '' });
const passwordForm = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' });

watch(() => auth.user, (user) => {
  if (!user) return;
  Object.assign(form, {
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
    department: user.department || '',
    studentId: user.studentId || ''
  });
}, { immediate: true });

async function saveProfile() {
  if (form.name.trim().length < 2) return ui.notify('Please enter your full name.', 'error');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return ui.notify('Please enter a valid email address.', 'error');

  saving.value = true;
  try {
    await auth.updateProfile({ ...form });
    ui.notify('Your profile has been updated.');
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  } finally {
    saving.value = false;
  }
}

async function savePassword() {
  if (passwordForm.newPassword.length < 6) return ui.notify('New password must be at least 6 characters.', 'error');
  if (passwordForm.newPassword !== passwordForm.confirmPassword) return ui.notify('The two passwords do not match.', 'error');

  saving.value = true;
  try {
    await auth.changePassword({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword
    });
    Object.assign(passwordForm, { currentPassword: '', newPassword: '', confirmPassword: '' });
    ui.notify('Your password has been changed.');
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  } finally {
    saving.value = false;
  }
}

const resending = ref(false);

async function resendVerification() {
  resending.value = true;
  try {
    await auth.resendVerification();
    ui.notify('A new verification email has been sent.');
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  } finally {
    resending.value = false;
  }
}

onMounted(() => auth.fetchMe());
</script>

<template>
  <div>
    <div class="page-heading">
      <div>
        <h1>Personal Profile</h1>
        <p>Keep your contact details current and protect your account.</p>
      </div>
    </div>

    <div class="profile-layout">
      <aside class="card profile-card">
        <div class="avatar large">{{ initials(auth.user?.name) }}</div>
        <h2>{{ auth.user?.name }}</h2>
        <p>{{ auth.user?.department || 'University student' }}</p>
        <div style="display: flex; justify-content: center; gap: 8px; margin-bottom: 16px">
          <span class="badge blue">{{ auth.isAdmin ? 'Administrator' : 'Student' }}</span>
          <span class="badge orange"><Star :size="12" /> {{ auth.user?.points || 0 }} points</span>
        </div>
        <div class="profile-meta">
          <div class="profile-meta-row"><span>Student ID</span><strong>{{ auth.user?.studentId || '—' }}</strong></div>
          <div class="profile-meta-row"><span>Email</span><strong>{{ auth.user?.email }}</strong></div>
          <div class="profile-meta-row">
            <span>Verification</span>
            <strong :style="{ color: auth.user?.emailVerified ? '#059669' : '#d97706' }">
              {{ auth.user?.emailVerified ? 'Verified' : 'Not verified' }}
            </strong>
          </div>
          <div v-if="!auth.user?.emailVerified" class="profile-meta-row">
            <button type="button" class="btn btn-secondary btn-block" :disabled="resending" @click="resendVerification">
              <MailCheck :size="14" /> {{ resending ? 'Sending…' : 'Resend verification email' }}
            </button>
          </div>
          <div class="profile-meta-row"><span>Phone</span><strong>{{ auth.user?.phone || '—' }}</strong></div>
          <div class="profile-meta-row"><span>Member since</span><strong>{{ formatDate(auth.user?.createdAt) }}</strong></div>
          <div class="profile-meta-row"><span>Status</span><strong>{{ auth.user?.status }}</strong></div>
        </div>
      </aside>

      <section class="card card-padding">
        <div class="profile-tabs">
          <button type="button" class="profile-tab" :class="{ active: tab === 'profile' }" @click="tab = 'profile'">
            Edit information
          </button>
          <button type="button" class="profile-tab" :class="{ active: tab === 'password' }" @click="tab = 'password'">
            Change password
          </button>
        </div>

        <form v-if="tab === 'profile'" @submit.prevent="saveProfile">
          <div class="form-grid">
            <div class="field full">
              <label for="profile-name">Full name</label>
              <div style="position: relative">
                <UserRound :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
                <input id="profile-name" v-model="form.name" type="text" style="padding-left: 38px" />
              </div>
            </div>
            <div class="field full">
              <label for="profile-email">Email address</label>
              <div style="position: relative">
                <Mail :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
                <input id="profile-email" v-model="form.email" type="email" style="padding-left: 38px" />
              </div>
            </div>
            <div class="field">
              <label for="profile-id">Student ID</label>
              <div style="position: relative">
                <IdCard :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
                <input id="profile-id" v-model="form.studentId" type="text" style="padding-left: 38px" />
              </div>
            </div>
            <div class="field">
              <label for="profile-dept">Department</label>
              <div style="position: relative">
                <Building2 :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
                <input id="profile-dept" v-model="form.department" type="text" style="padding-left: 38px" />
              </div>
            </div>
            <div class="field full">
              <label for="profile-phone">Phone number</label>
              <div style="position: relative">
                <Phone :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
                <input id="profile-phone" v-model="form.phone" type="tel" style="padding-left: 38px" />
              </div>
            </div>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 10px; border-top: 1px solid var(--border); padding-top: 18px">
            <button type="button" class="btn btn-secondary" @click="auth.fetchMe()">Discard</button>
            <button type="submit" class="btn btn-primary" :disabled="saving">
              <Save :size="16" /> {{ saving ? 'Saving…' : 'Save changes' }}
            </button>
          </div>
        </form>

        <form v-else @submit.prevent="savePassword" style="max-width: 480px">
          <div style="display: flex; align-items: flex-start; gap: 12px; padding: 14px; border-radius: 12px; background: var(--blue-50); margin-bottom: 20px">
            <ShieldCheck :size="20" color="#2563eb" />
            <p style="margin: 0; font-size: 12.5px; color: #1e40af; line-height: 1.55">
              Use a password you do not use elsewhere. Passwords are stored as bcrypt hashes, never as plain text.
            </p>
          </div>
          <div class="field">
            <label for="current-password">Current password</label>
            <div style="position: relative">
              <KeyRound :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
              <input id="current-password" v-model="passwordForm.currentPassword" type="password" style="padding-left: 38px" />
            </div>
          </div>
          <div class="field">
            <label for="new-password">New password</label>
            <div style="position: relative">
              <KeyRound :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
              <input id="new-password" v-model="passwordForm.newPassword" type="password" placeholder="At least 6 characters" style="padding-left: 38px" />
            </div>
          </div>
          <div class="field">
            <label for="confirm-new-password">Confirm new password</label>
            <div style="position: relative">
              <KeyRound :size="16" style="position: absolute; left: 12px; top: 13px; color: var(--muted-light)" />
              <input id="confirm-new-password" v-model="passwordForm.confirmPassword" type="password" style="padding-left: 38px" />
            </div>
          </div>
          <div style="display: flex; justify-content: flex-end; border-top: 1px solid var(--border); padding-top: 18px">
            <button type="submit" class="btn btn-primary" :disabled="saving">
              <KeyRound :size="16" /> {{ saving ? 'Updating…' : 'Change password' }}
            </button>
          </div>
        </form>
      </section>
    </div>
  </div>
</template>
