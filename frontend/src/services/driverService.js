import api from './api';

export const driverService = {
  vehicles: (signal) => api.get('/api/vehicles', { signal }),
  createVehicle: (vehicle) => api.post('/api/vehicles', vehicle),
  updateVehicle: (id, vehicle) => api.put(`/api/vehicles/${id}`, vehicle),
  deleteVehicle: (id) => api.delete(`/api/vehicles/${id}`),
  wallet: (signal) => api.get('/api/wallet', { signal }),
  topUp: (amount) => api.post('/api/wallet/top-up', { amount }),
  walletTransactions: (signal) => api.get('/api/wallet/transactions', { signal }),
  transactions: (signal) => api.get('/api/transactions', { signal }),
  notifications: (signal) => api.get('/api/notifications', { signal }),
  markRead: (id) => api.patch(`/api/notifications/${id}/read`),
  tolls: (signal) => api.get('/api/tolls', { signal, skipAuth: true }),
  upload: (form) => api.post('/api/recognition/upload', form),
  history: (signal) => api.get('/api/recognition/history', { signal }),
};
