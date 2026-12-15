import { defineStore } from 'pinia';
import api, { getErrorMessage } from '../api/client.js';

export const useAdminStore = defineStore('admin', {
  state: () => ({
    students: [],
    selectedStudent: null,
    total: 0,
    page: 1,
    pages: 1,
    loading: false,
    saving: false,
    error: null
  }),

  actions: {
    async fetchStudents(query = {}) {
      this.loading = true;
      this.error = null;
      try {
        const { data } = await api.get('/admin/students', { params: query });
        this.students = data.students;
        this.total = data.total;
        this.page = data.page;
        this.pages = data.pages;
        return data;
      } catch (error) {
        this.error = getErrorMessage(error);
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async fetchStudent(id) {
      const { data } = await api.get(`/admin/students/${id}`);
      this.selectedStudent = data;
      return data;
    },

    async updateStudent(id, payload) {
      this.saving = true;
      try {
        const { data } = await api.patch(`/admin/students/${id}`, payload);
        this.selectedStudent = data;
        return data;
      } finally {
        this.saving = false;
      }
    }
  }
});
