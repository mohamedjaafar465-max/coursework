import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth.js';
import DashboardView from '../views/DashboardView.vue';
import EventsView from '../views/EventsView.vue';
import BookingsView from '../views/BookingsView.vue';
import ProfileView from '../views/ProfileView.vue';
import LoginView from '../views/LoginView.vue';
import RegisterView from '../views/RegisterView.vue';
import ForgotPasswordView from '../views/ForgotPasswordView.vue';
import ResetPasswordView from '../views/ResetPasswordView.vue';
import VerifyEmailView from '../views/VerifyEmailView.vue';
import AdminDashboardView from '../views/AdminDashboardView.vue';
import AdminEventsView from '../views/AdminEventsView.vue';
import AdminStudentsView from '../views/AdminStudentsView.vue';
import NotFoundView from '../views/NotFoundView.vue';

const routes = [
  { path: '/', name: 'dashboard', component: DashboardView, meta: { requiresAuth: true, title: 'Dashboard' } },
  { path: '/events', name: 'events', component: EventsView, meta: { requiresAuth: true, title: 'Events' } },
  { path: '/bookings', name: 'bookings', component: BookingsView, meta: { requiresAuth: true, title: 'My Bookings' } },
  { path: '/profile', name: 'profile', component: ProfileView, meta: { requiresAuth: true, title: 'Profile' } },
  { path: '/admin', name: 'admin-dashboard', component: AdminDashboardView, meta: { requiresAuth: true, requiresAdmin: true, title: 'Admin Panel' } },
  { path: '/admin/events', name: 'admin-events', component: AdminEventsView, meta: { requiresAuth: true, requiresAdmin: true, title: 'Manage Events' } },
  { path: '/admin/students', name: 'admin-students', component: AdminStudentsView, meta: { requiresAuth: true, requiresAdmin: true, title: 'Manage Students' } },
  { path: '/login', name: 'login', component: LoginView, meta: { guest: true, title: 'Login' } },
  { path: '/register', name: 'register', component: RegisterView, meta: { guest: true, title: 'Register' } },
  { path: '/forgot-password', name: 'forgot-password', component: ForgotPasswordView, meta: { title: 'Forgot Password' } },
  { path: '/reset-password', name: 'reset-password', component: ResetPasswordView, meta: { title: 'Reset Password' } },
  { path: '/verify-email', name: 'verify-email', component: VerifyEmailView, meta: { title: 'Verify Email' } },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView, meta: { title: 'Page Not Found' } }
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 })
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  if (auth.token && !auth.user) await auth.fetchMe();

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }
  if (to.meta.guest && auth.isAuthenticated) {
    return { name: 'dashboard' };
  }
  if (to.meta.requiresAdmin && !auth.isAdmin) {
    return { name: 'dashboard' };
  }
  document.title = `${to.meta.title || 'CampusHub'} | CampusHub`;
  return true;
});

export default router;
