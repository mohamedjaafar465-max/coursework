import { defineStore } from 'pinia';

export const useUiStore = defineStore('ui', {
  state: () => ({
    toasts: [],
    confirmation: null
  }),

  actions: {
    notify(message, type = 'success', duration = 3800) {
      const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      this.toasts.push({ id, message, type });
      if (duration > 0) {
        window.setTimeout(() => this.dismiss(id), duration);
      }
      return id;
    },

    dismiss(id) {
      this.toasts = this.toasts.filter((toast) => toast.id !== id);
    },

    /**
     * Ask the user to confirm a destructive action.
     * Resolves true or false when the dialog is answered.
     */
    ask({ title = 'Are you sure?', message = '', confirmText = 'Confirm', cancelText = 'Cancel', danger = false } = {}) {
      return new Promise((resolve) => {
        this.confirmation = { title, message, confirmText, cancelText, danger, resolve };
      });
    },

    answer(result) {
      const current = this.confirmation;
      if (!current) return;
      this.confirmation = null;
      current.resolve(result);
    }
  }
});
