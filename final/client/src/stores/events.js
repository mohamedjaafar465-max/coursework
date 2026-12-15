import { defineStore } from 'pinia';
import api, { getErrorMessage } from '../api/client.js';

export const useEventsStore = defineStore('events', {
  state: () => ({
    events: [],
    currentEvent: null,
    categories: [],
    participants: [],
    total: 0,
    page: 1,
    pages: 1,
    loading: false,
    saving: false,
    error: null
  }),

  actions: {
    async fetchEvents(query = {}) {
      this.loading = true;
      this.error = null;
      try {
        const { data } = await api.get('/events', { params: query });
        this.events = data.events;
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

    async fetchEvent(id) {
      this.loading = true;
      try {
        const { data } = await api.get(`/events/${id}`);
        this.currentEvent = data.event;
        return data.event;
      } finally {
        this.loading = false;
      }
    },

    async fetchCategories() {
      try {
        const { data } = await api.get('/events/categories');
        this.categories = data.categories;
        return data.categories;
      } catch {
        return [];
      }
    },

    async fetchParticipants(id) {
      const { data } = await api.get(`/events/${id}/participants`);
      this.participants = data.participants;
      return data.participants;
    },

    async createEvent(payload) {
      this.saving = true;
      try {
        const { data } = await api.post('/events', payload);
        return data.event;
      } finally {
        this.saving = false;
      }
    },

    async updateEvent(id, payload) {
      this.saving = true;
      try {
        const { data } = await api.put(`/events/${id}`, payload);
        return data.event;
      } finally {
        this.saving = false;
      }
    },

    async deleteEvent(id) {
      await api.delete(`/events/${id}`);
    }
  }
});
