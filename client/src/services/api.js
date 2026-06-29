import axios from 'axios';

const API = axios.create({
    baseURL: 'http://localhost:5000/api',
    headers: { 'Content-Type': 'application/json' }
});

export const authAPI = {
    signup: (userData) => API.post('/auth/signup', userData),
    login: (credentials) => API.post('/auth/login', credentials)
};

export const healthAPI = {
    logDailyMetrics: (metricsData) => API.post('/health/log', metricsData),
    getHistory: (userId) => API.get(`/health/history/${userId}`)
};

export default API;