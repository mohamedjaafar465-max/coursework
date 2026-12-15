import { defineStore } from 'pinia';
import api, { getErrorMessage } from '../api/client.js';

export const useDashboardStore = defineStore('dashboard', {
  state: () => ({
    student: null,
    admin: null,
    loading: false,
    error: null
  }),

  actions: {
    async fetchStudent() {
      this.loading = true;
      this.error = null;
      try {
        const { data } = await api.get('/dashboard/student');
        this.student = data;
        return data;
      } catch (error) {
        this.error = getErrorMessage(error);
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async fetchAdmin() {
      this.loading = true;
      this.error = null;
      try {
        const { data } = await api.get('/dashboard/admin');
        this.admin = data;
        return data;
      } catch (error) {
        this.error = getErrorMessage(error);
        throw error;
      } finally {
        this.loading = false;
      }
    }
  }
});
