import { defineStore } from 'pinia';
import api, { getErrorMessage } from '../api/client.js';

export const useBookingsStore = defineStore('bookings', {
  state: () => ({
    bookings: [],
    currentBooking: null,
    total: 0,
    page: 1,
    pages: 1,
    loading: false,
    registering: false,
    error: null
  }),

  actions: {
    async fetchBookings(query = {}) {
      this.loading = true;
      this.error = null;
      try {
        const { data } = await api.get('/bookings', { params: query });
        this.bookings = data.bookings;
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

    async fetchBooking(id) {
      const { data } = await api.get(`/bookings/${id}`);
      this.currentBooking = data.booking;
      return data.booking;
    },

    async register(eventId, notes = '') {
      this.registering = true;
      try {
        const { data } = await api.post('/bookings', { eventId, notes });
        return data.booking;
      } finally {
        this.registering = false;
      }
    },

    async cancel(id) {
      const { data } = await api.patch(`/bookings/${id}/cancel`);
      return data.booking;
    }
  }
});
