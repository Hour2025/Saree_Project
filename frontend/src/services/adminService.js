import api from './api';

export const adminService = {
  dashboard: (signal) => api.get('/api/admin/dashboard', { signal }),
  reports: (signal) => api.get('/api/admin/reports', { signal }),
  users: (signal) => api.get('/api/admin/users', { signal }),
  vehicles: (signal) => api.get('/api/admin/vehicles', { signal }),
  createVehicle: (vehicle) => api.post('/api/admin/vehicles', vehicle),
  updateVehicle: (id, vehicle) => api.put(`/api/admin/vehicles/${id}`, vehicle),
  deleteVehicle: (id) => api.delete(`/api/admin/vehicles/${id}`),
  transactions: (params, signal) => api.get('/api/admin/transactions', { params, signal }),
  reviews: (signal) => api.get('/api/admin/reviews', { signal }),
  approve: (id, corrected_plate, notes) => api.post(`/api/admin/reviews/${id}/approve`, { corrected_plate, notes }),
  reject: (id, notes) => api.post(`/api/admin/reviews/${id}/reject`, { notes }),
};
