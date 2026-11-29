import axios from 'axios';

const resolveApiBaseUrl = () => {
  const envUrl = import.meta.env.VITE_API_URL?.trim();
  if (envUrl) {
    const normalized = envUrl.replace(/\/+$/, '');
    const withProtocol = /^https?:\/\//i.test(normalized) || normalized.startsWith('/')
      ? normalized
      : `https://${normalized}`;
    return withProtocol.endsWith('/api') ? withProtocol : `${withProtocol}/api`;
  }
  return import.meta.env.PROD ? '/api' : 'http://127.0.0.1:8000/api';
};

const API_BASE_URL = resolveApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auto-inject JWT token into requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('spendsmart_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Global response interceptor for handling auth expirations
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token and redirect to login if session expires
      localStorage.removeItem('spendsmart_token');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
