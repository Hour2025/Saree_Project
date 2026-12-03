import axios from 'axios';

export const TOKEN_KEY = 'saree.access_token';
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token && !config.skipAuth) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (error.response?.status === 401 && token &&
        error.config?.headers.Authorization === `Bearer ${token}`) {
      localStorage.removeItem(TOKEN_KEY);
      window.location.replace('/login');
    }
    return Promise.reject(error);
  },
);

export default api;
