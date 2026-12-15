import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 12000
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('campushub_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isLogin = String(error.config?.url || '').includes('/auth/login');

    if (status === 401 && !isLogin) {
      localStorage.removeItem('campushub_token');
      localStorage.removeItem('campushub_user');
      window.dispatchEvent(new CustomEvent('campushub:unauthorized'));
    }

    error.normalized = {
      status,
      code: error.response?.data?.error?.code || 'REQUEST_FAILED',
      message: error.response?.data?.error?.message || error.response?.data?.message || error.message || 'The request could not be completed'
    };
    return Promise.reject(error);
  }
);

export function getErrorMessage(error) {
  return error?.normalized?.message || error?.message || 'Something went wrong. Please try again.';
}

export default api;
