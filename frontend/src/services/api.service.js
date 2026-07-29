/**
 * API Service - Centralized Axios configuration
 * All API calls go through this service
 */
import axios from 'axios';
import toast from 'react-hot-toast';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Request Interceptor ──────────────────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('ecoflow_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response Interceptor ─────────────────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Auto-refresh token on 401
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = localStorage.getItem('ecoflow_refresh');
        if (!refreshToken) throw new Error('No refresh token');

        const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
        localStorage.setItem('ecoflow_token', data.token);
        localStorage.setItem('ecoflow_refresh', data.refreshToken);
        originalRequest.headers.Authorization = `Bearer ${data.token}`;
        return api(originalRequest);
      } catch {
        localStorage.removeItem('ecoflow_token');
        localStorage.removeItem('ecoflow_refresh');
        localStorage.removeItem('ecoflow_user');
        window.location.href = '/login';
      }
    }

    const message = error.response?.data?.message || 'Something went wrong';
    if (error.response?.status !== 401 && !originalRequest.silentError) {
      toast.error(message);
    }

    return Promise.reject(error);
  }
);

// ─── Auth API ─────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

// ─── Complaint API ────────────────────────────────────────────────────────────
export const complaintAPI = {
  create: (formData) => api.post('/complaints', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getAll: (params) => api.get('/complaints', { params }),
  getById: (id) => api.get(`/complaints/${id}`),
  updateStatus: (id, data, files) => {
    if (files?.length > 0) {
      const fd = new FormData();
      Object.entries(data).forEach(([k, v]) => fd.append(k, v));
      files.forEach((f) => fd.append('completionImages', f));
      return api.patch(`/complaints/${id}/status`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    }
    return api.patch(`/complaints/${id}/status`, data);
  },
  assign: (id, data) => api.patch(`/complaints/${id}/assign`, data),
  submitFeedback: (id, data) => api.post(`/complaints/${id}/feedback`, data),
  getStats: (params) => api.get('/complaints/stats/overview', { params }),
};

// ─── Dustbin API ──────────────────────────────────────────────────────────────
export const dustbinAPI = {
  getAll: (params) => api.get('/dustbins', { params }),
  getNearby: (params) => api.get('/dustbins/nearby', { params }),
  create: (data) => api.post('/dustbins', data),
  update: (id, data) => api.patch(`/dustbins/${id}`, data),
  updateFillLevel: (id, data) => api.patch(`/dustbins/${id}/fill-level`, data),
};

// ─── Vehicle API ──────────────────────────────────────────────────────────────
export const vehicleAPI = {
  getAll: (params) => api.get('/vehicles', { params }),
  getLiveLocations: () => api.get('/vehicles/live-locations'),
  create: (data) => api.post('/vehicles', data),
  update: (id, data) => api.patch(`/vehicles/${id}`, data),
  updateLocation: (id, data) => api.patch(`/vehicles/${id}/location`, data),
  getRoute: (id) => api.get(`/vehicles/${id}/route`),
};

// ─── Analytics API ────────────────────────────────────────────────────────────
export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getWardAnalytics: (params) => api.get('/analytics/ward', { params }),
  getCollectionEfficiency: (params) => api.get('/analytics/collection-efficiency', { params }),
  getLiveData: () => api.get('/analytics/live'),
  getCarbon: () => api.get('/analytics/carbon'),
};

// ─── AI API ───────────────────────────────────────────────────────────────────
export const aiAPI = {
  chat: (data) => api.post('/ai/chat', data),
  classifyWaste: (formData) => api.post('/ai/classify-waste', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  segregationAdvice: (data) => api.post('/ai/segregation-advice', data),
  analyzeComplaint: (data) => api.post('/ai/analyze-complaint', data),
  wardPredictions: (data) => api.post('/ai/ward-predictions', data),
  detectIllegalDumping: (formData) => api.post('/ai/detect-illegal-dumping', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  carbonCalculator: (data) => api.post('/ai/carbon-calculator', data),
  getMunicipalSummary: () => api.get('/ai/municipal-summary'),
};

// ─── Reward API ───────────────────────────────────────────────────────────────
export const rewardAPI = {
  getAll: () => api.get('/rewards'),
  getLeaderboard: () => api.get('/rewards/leaderboard'),
};

// ─── Driver API ───────────────────────────────────────────────────────────────
export const driverAPI = {
  getDashboard: () => api.get('/drivers/dashboard'),
  optimizeRoute: (data) => api.post('/drivers/route/optimize', data),
  updateStop: (routeId, stopId, data) => api.patch(`/drivers/route/${routeId}/stop/${stopId}`, data),
};

// ─── Worker API ───────────────────────────────────────────────────────────────
export const workerAPI = {
  getDashboard: () => api.get('/workers/dashboard'),
  getNearby: (params) => api.get('/workers/nearby', { params }),
};

// ─── User API ─────────────────────────────────────────────────────────────────
export const userAPI = {
  getAll: (params) => api.get('/users', { params }),
  updateProfile: (data) => api.patch('/users/profile', data),
  toggleActive: (id) => api.patch(`/users/${id}/toggle-active`),
};

export default api;
