import { api } from './api';

export const transitService = {
  async getHealth() {
    const { data } = await api.get('/health');
    return data;
  },
  async getRoutes(params = {}) {
    const { data } = await api.get('/routes', { params });
    return data;
  },
  async getStops(params = {}) {
    const { data } = await api.get('/stops', { params });
    return data;
  },
  async getShuttles(params = {}) {
    const { data } = await api.get('/shuttles', { params });
    return data;
  },
  async getTrips(params = {}) {
    const { data } = await api.get('/trips', { params });
    return data;
  },
  async getActiveTrips(params = {}) {
    const { data } = await api.get('/trips/active', { params });
    return data;
  },
  async startTrip(payload = {}) {
    const { data } = await api.post('/trips/start', payload);
    return data;
  },
  async updateTripLocation(tripId, payload) {
    const { data } = await api.post(`/trips/${tripId}/location`, payload);
    return data;
  },
  async endTrip(tripId) {
    const { data } = await api.post(`/trips/${tripId}/end`);
    return data;
  },
  async updateOfficialOccupancy(shuttleId, payload) {
    const { data } = await api.patch(`/shuttles/${shuttleId}/occupancy`, payload);
    return data;
  },
  async getSchedules(params = {}) {
    const { data } = await api.get('/schedules', { params });
    return data;
  },
  async getAlerts(params = {}) {
    const { data } = await api.get('/alerts', { params });
    return data;
  },
  async createAlert(payload) {
    const { data } = await api.post('/alerts', payload);
    return data;
  },
  async resolveAlert(alertId) {
    const { data } = await api.patch(`/alerts/${alertId}/resolve`);
    return data;
  },
  async getShuttleOccupancyHistory(shuttleId) {
    const { data } = await api.get(`/occupancy/shuttle/${shuttleId}/history`);
    return data;
  },
  async submitOccupancyReport({ shuttleId, occupancy, note }) {
    const { data } = await api.post('/occupancy/report', { shuttleId, occupancy, note });
    return data;
  },
  async getMyCheckIns() {
    const { data } = await api.get('/checkins/my');
    return data;
  },
  async getDriverRouteCheckIns(routeId) {
    const params = routeId ? { routeId } : {};
    const { data } = await api.get('/checkins/driver', { params });
    return data;
  },
  async createCheckIn({ routeId, stopId }) {
    const { data } = await api.post('/checkins', { routeId, stopId });
    return data;
  },
  async cancelCheckIn(checkInId) {
    const { data } = await api.patch(`/checkins/${checkInId}/cancel`);
    return data;
  },
  async getDriverDirectory() {
    const { data } = await api.get('/drivers/directory');
    return data;
  },
  async getNotifications() {
    const { data } = await api.get('/notifications');
    return data;
  },
  async markNotificationRead(id) {
    const { data } = await api.patch(`/notifications/${id}/read`);
    return data;
  },
  async markAllNotificationsRead() {
    const { data } = await api.patch('/notifications/read-all');
    return data;
  },

  // Seat Booking & Invoice APIs
  async getSeatAvailability(shuttleId, travelDate) {
    const { data } = await api.get('/bookings/availability', {
      params: { shuttleId, travelDate },
    });
    return data;
  },

  async getMyBookings() {
    const { data } = await api.get('/bookings/my');
    return data;
  },

  async getAllBookings() {
    const { data } = await api.get('/bookings');
    return data;
  },

  async createBooking(payload) {
    const { data } = await api.post('/bookings', payload);
    return data;
  },

  async payForBooking(id, payload) {
    const { data } = await api.post(`/bookings/${id}/pay`, payload);
    return data;
  },

  async getBookingInvoice(id) {
    const { data } = await api.get(`/bookings/${id}/invoice`);
    return data;
  },

  async cancelBooking(id) {
    const { data } = await api.delete(`/bookings/${id}`);
    return data;
  },
};
