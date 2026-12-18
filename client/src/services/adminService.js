import { api } from './api';

export const adminService = {
  async getStats() {
    const { data } = await api.get('/admin/stats');
    return data;
  },

  async listUsers(params = {}) {
    const { data } = await api.get('/admin/users', { params });
    return data;
  },

  async createUser(payload) {
    const { data } = await api.post('/admin/users', payload);
    return data;
  },

  async updateUser(id, payload) {
    const { data } = await api.patch(`/admin/users/${id}`, payload);
    return data;
  },

  async deleteUser(id) {
    const { data } = await api.delete(`/admin/users/${id}`);
    return data;
  },

  async approveDriver(id, status) {
    const { data } = await api.patch(`/admin/users/${id}/approve-driver`, { status });
    return data;
  },

  async getDelayLogs(params = {}) {
    const { data } = await api.get('/admin/delay-logs', { params });
    return data;
  },

  async exportDelayLogsCsv(params = {}) {
    const response = await api.get('/admin/delay-logs/export.csv', {
      params,
      responseType: 'blob',
    });
    return response.data;
  },

  // Stops CRUD
  async createStop(payload) {
    const { data } = await api.post('/stops', payload);
    return data;
  },

  async updateStop(id, payload) {
    const { data } = await api.patch(`/stops/${id}`, payload);
    return data;
  },

  async deleteStop(id) {
    const { data } = await api.delete(`/stops/${id}`);
    return data;
  },

  // Routes CRUD
  async createRoute(payload) {
    const { data } = await api.post('/routes', payload);
    return data;
  },

  async updateRoute(id, payload) {
    const { data } = await api.patch(`/routes/${id}`, payload);
    return data;
  },

  async deleteRoute(id) {
    const { data } = await api.delete(`/routes/${id}`);
    return data;
  },

  // Shuttles CRUD
  async createShuttle(payload) {
    const { data } = await api.post('/shuttles', payload);
    return data;
  },

  async updateShuttle(id, payload) {
    const { data } = await api.patch(`/shuttles/${id}`, payload);
    return data;
  },

  async deleteShuttle(id) {
    const { data } = await api.delete(`/shuttles/${id}`);
    return data;
  },

  // Schedules CRUD
  async createSchedule(payload) {
    const { data } = await api.post('/schedules', payload);
    return data;
  },

  async updateSchedule(id, payload) {
    const { data } = await api.patch(`/schedules/${id}`, payload);
    return data;
  },

  async deleteSchedule(id) {
    const { data } = await api.delete(`/schedules/${id}`);
    return data;
  },

  // Alerts delete
  async deleteAlert(id) {
    const { data } = await api.delete(`/alerts/${id}`);
    return data;
  },

  // Server-side Demo Simulation Engine
  async getSimulationStatus() {
    const { data } = await api.get('/admin/simulation/status');
    return data;
  },

  async startSimulation(payload) {
    const { data } = await api.post('/admin/simulation/start', payload);
    return data;
  },

  async pauseSimulation(tripId) {
    const { data } = await api.post(`/admin/simulation/${tripId}/pause`);
    return data;
  },

  async resumeSimulation(tripId) {
    const { data } = await api.post(`/admin/simulation/${tripId}/resume`);
    return data;
  },

  async resetSimulation(tripId) {
    const { data } = await api.post(`/admin/simulation/${tripId}/reset`);
    return data;
  },

  async stopSimulation(tripId) {
    const { data } = await api.post(`/admin/simulation/${tripId}/stop`);
    return data;
  },

  async setSimulationSpeed(tripId, speedMultiplier) {
    const { data } = await api.patch(`/admin/simulation/${tripId}/speed`, { speedMultiplier });
    return data;
  },
};
