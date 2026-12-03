import api from './api';

export const authService = {
  login: (credentials) => api.post('/api/auth/login', credentials, { skipAuth: true }),
  register: (profile) => api.post('/api/auth/register', profile, { skipAuth: true }),
  logout: () => api.post('/api/auth/logout'),
  me: (signal) => api.get('/api/auth/me', { signal }),
};
