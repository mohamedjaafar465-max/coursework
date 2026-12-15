import { defineStore } from 'pinia';
import api, { getErrorMessage } from '../api/client.js';

const TOKEN_KEY = 'campushub_token';
const USER_KEY = 'campushub_user';

const storedUser = () => {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch {
    return null;
  }
};

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: storedUser(),
    token: localStorage.getItem(TOKEN_KEY),
    loading: false,
    error: null
  }),

  getters: {
    isAuthenticated: (state) => Boolean(state.token),
    isAdmin: (state) => state.user?.role === 'admin',
    firstName: (state) => state.user?.name?.split(' ')[0] || 'Student',
    initials: (state) =>
      (state.user?.name || 'CH')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('')
  },

  actions: {
    setSession(payload) {
      this.token = payload.token;
      this.user = payload.user;
      localStorage.setItem(TOKEN_KEY, payload.token);
      localStorage.setItem(USER_KEY, JSON.stringify(payload.user));
    },

    async login(credentials) {
      this.loading = true;
      this.error = null;
      try {
        const { data } = await api.post('/auth/login', credentials);
        this.setSession(data);
        return data.user;
      } catch (error) {
        this.error = getErrorMessage(error);
        throw new Error(this.error);
      } finally {
        this.loading = false;
      }
    },

    async register(payload) {
      this.loading = true;
      this.error = null;
      try {
        const { data } = await api.post('/auth/register', payload);
        this.setSession(data);
        return data.user;
      } catch (error) {
        this.error = getErrorMessage(error);
        throw new Error(this.error);
      } finally {
        this.loading = false;
      }
    },

    async fetchMe() {
      if (!this.token) return null;
      try {
        const { data } = await api.get('/auth/me');
        this.user = data.user;
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));
        return data.user;
      } catch {
        this.logout();
        return null;
      }
    },

    async updateProfile(payload) {
      const { data } = await api.patch('/auth/profile', payload);
      this.user = data.user;
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      return data.user;
    },

    async changePassword(payload) {
      await api.patch('/auth/password', payload);
    },

    async verifyEmail(token) {
      const { data } = await api.post('/auth/verify-email', { token });
      if (this.token) await this.fetchMe();
      return data.user;
    },

    async resendVerification() {
      const { data } = await api.post('/auth/resend-verification');
      return data.message;
    },

    async requestPasswordReset(email) {
      const { data } = await api.post('/auth/forgot-password', { email });
      return data.message;
    },

    async resetPassword(token, password) {
      const { data } = await api.post('/auth/reset-password', { token, password });
      return data.message;
    },

    async fetchMailbox(limit = 20) {
      const { data } = await api.get('/auth/mailbox', { params: { limit } });
      return data.messages;
    },

    logout() {
      this.user = null;
      this.token = null;
      this.error = null;
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  }
});
