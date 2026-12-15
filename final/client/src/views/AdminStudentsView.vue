<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { Search, UserCog, X, ChevronLeft, ChevronRight, Ticket, CalendarDays } from 'lucide-vue-next';
import StatusBadge from '../components/StatusBadge.vue';
import EmptyState from '../components/EmptyState.vue';
import LoadingState from '../components/LoadingState.vue';
import { useAdminStore } from '../stores/admin.js';
import { useUiStore } from '../stores/ui.js';
import { getErrorMessage } from '../api/client.js';
import { formatDateTime, initials } from '../utils/format.js';

const adminStore = useAdminStore();
const ui = useUiStore();

const search = ref('');
const statusFilter = ref('');
const page = ref(1);
const detailOpen = ref(false);
const saving = ref(false);

const form = reactive({
  name: '', email: '', studentId: '', phone: '', department: '', role: 'student', status: 'active'
});

const pageNumbers = computed(() => {
  const pages = adminStore.pages;
  const start = Math.max(1, Math.min(page.value - 2, pages - 4));
  return Array.from({ length: Math.min(5, pages) }, (_, index) => start + index).filter((number) => number <= pages);
});

async function load() {
  const params = { page: page.value, limit: 8, role: 'student' };
  if (search.value) params.search = search.value;
  if (statusFilter.value) params.status = statusFilter.value;
  try {
    await adminStore.fetchStudents(params);
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  }
}

async function openStudent(student) {
  try {
    const data = await adminStore.fetchStudent(student.id);
    Object.assign(form, {
      name: data.student.name,
      email: data.student.email,
      studentId: data.student.studentId || '',
      phone: data.student.phone || '',
      department: data.student.department || '',
      role: data.student.role,
      status: data.student.status
    });
    detailOpen.value = true;
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  }
}

async function save() {
  if (!form.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    return ui.notify('Please enter a valid name and email address.', 'error');
  }
  if (form.status === 'inactive') {
    const confirmed = await ui.ask({
      title: 'Deactivate this account?',
      message: `${form.name} will no longer be able to sign in until an administrator reactivates the account.`,
      confirmText: 'Deactivate',
      danger: true
    });
    if (!confirmed) return;
  }

  saving.value = true;
  try {
    await adminStore.updateStudent(adminStore.selectedStudent.student.id, { ...form });
    ui.notify('Student account updated successfully.');
    detailOpen.value = false;
    await load();
  } catch (error) {
    ui.notify(getErrorMessage(error), 'error');
  } finally {
    saving.value = false;
  }
}

function goToPage(next) {
  if (next < 1 || next > adminStore.pages) return;
  page.value = next;
  load();
}

watch([search, statusFilter], () => {
  page.value = 1;
  load();
});

onMounted(load);
</script>

<template>
  <div>
    <div class="page-heading">
      <div>
        <h1>Student Management</h1>
        <p>View student details, manage accounts and review registration history.</p>
      </div>
      <span class="badge purple"><UserCog :size="13" /> {{ adminStore.total }} students</span>
    </div>

    <div class="toolbar">
      <div class="search-box">
        <Search :size="16" />
        <input v-model="search" type="search" placeholder="Search name, email or student ID..." aria-label="Search students" />
      </div>
      <select v-model="statusFilter" aria-label="Filter account status">
        <option value="">All accounts</option>
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
      </select>
    </div>

    <LoadingState v-if="adminStore.loading && !adminStore.students.length" message="Loading students…" />

    <div v-else-if="adminStore.students.length" class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Student</th>
            <th>Student ID</th>
            <th>Department</th>
            <th>Bookings</th>
            <th>Points</th>
            <th>Status</th>
            <th style="text-align: right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="student in adminStore.students" :key="student.id">
            <td>
              <div class="table-person">
                <span class="avatar small">{{ initials(student.name) }}</span>
                <div><strong>{{ student.name }}</strong><small>{{ student.email }}</small></div>
              </div>
            </td>
            <td>{{ student.studentId || '—' }}</td>
            <td>{{ student.department || '—' }}</td>
            <td><span class="badge blue"><Ticket :size="12" /> {{ student.bookingCount }}</span></td>
            <td>{{ student.points }}</td>
            <td><StatusBadge :status="student.status" /></td>
            <td style="text-align: right">
              <button type="button" class="btn btn-secondary btn-sm" @click="openStudent(student)">View & edit</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="card">
      <EmptyState title="No students found" description="Try a different search term or account status." />
    </div>

    <div v-if="adminStore.pages > 1" class="pagination">
      <button type="button" :disabled="page === 1" @click="goToPage(page - 1)"><ChevronLeft :size="15" /></button>
      <button v-for="number in pageNumbers" :key="number" type="button" :class="{ active: number === page }" @click="goToPage(number)">{{ number }}</button>
      <button type="button" :disabled="page === adminStore.pages" @click="goToPage(page + 1)"><ChevronRight :size="15" /></button>
    </div>

    <Transition name="fade">
      <div v-if="detailOpen && adminStore.selectedStudent" class="modal-backdrop" @click.self="detailOpen = false">
        <div class="modal wide">
          <div class="modal-header">
            <div>
              <h3>Student account</h3>
              <p style="color: var(--muted); font-size: 12px; margin: 4px 0 0">
                {{ adminStore.selectedStudent.student.bookingCount }} registrations · {{ adminStore.selectedStudent.student.points }} points
              </p>
            </div>
            <button type="button" class="icon-button" aria-label="Close" @click="detailOpen = false"><X :size="18" /></button>
          </div>
          <form @submit.prevent="save">
            <div class="modal-body">
              <div class="form-grid">
                <div class="field">
                  <label>Full name</label>
                  <input v-model="form.name" type="text" />
                </div>
                <div class="field">
                  <label>Email address</label>
                  <input v-model="form.email" type="email" />
                </div>
                <div class="field">
                  <label>Student ID</label>
                  <input v-model="form.studentId" type="text" />
                </div>
                <div class="field">
                  <label>Department</label>
                  <input v-model="form.department" type="text" />
                </div>
                <div class="field">
                  <label>Phone</label>
                  <input v-model="form.phone" type="tel" />
                </div>
                <div class="field">
                  <label>Role</label>
                  <select v-model="form.role">
                    <option value="student">Student</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
                <div class="field full">
                  <label>Account status</label>
                  <select v-model="form.status">
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div class="section-heading" style="margin-top: 10px">
                <h2>Registration history</h2>
                <span class="badge gray">{{ adminStore.selectedStudent.registrations.length }} records</span>
              </div>
              <div v-if="adminStore.selectedStudent.registrations.length" class="table-wrap" style="max-height: 240px; overflow-y: auto">
                <table class="data-table" style="min-width: 520px">
                  <thead><tr><th>Event</th><th>Category</th><th>Date</th><th>Status</th></tr></thead>
                  <tbody>
                    <tr v-for="registration in adminStore.selectedStudent.registrations" :key="registration.booking_id">
                      <td>
                        <div class="table-person">
                          <img :src="registration.image_url" alt="" style="width: 42px; height: 32px; object-fit: cover; border-radius: 6px" />
                          <div><strong>{{ registration.event_title }}</strong><small>{{ registration.location }}</small></div>
                        </div>
                      </td>
                      <td>{{ registration.category_name }}</td>
                      <td style="font-size: 11.5px"><CalendarDays :size="12" style="display: inline; vertical-align: middle" /> {{ formatDateTime(registration.event_start) }}</td>
                      <td><StatusBadge :status="registration.booking_status" /></td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <EmptyState v-else title="No registrations" description="This student has not registered for any events yet." />
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" @click="detailOpen = false">Cancel</button>
              <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Saving…' : 'Save account' }}</button>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </div>
</template>
