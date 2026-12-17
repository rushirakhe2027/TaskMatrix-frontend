import axios from 'axios';

const getBaseUrl = () => {
    const envUrl = import.meta.env.VITE_API_URL;
    if (envUrl) {
        return envUrl.endsWith('/api/v1') ? envUrl : `${envUrl}/api/v1`;
    }
    return window.location.hostname === 'localhost' 
        ? 'http://localhost:5000/api/v1' 
        : 'https://task-matrix-backend.vercel.app/api/v1';
};

const BASE_URL = getBaseUrl();

const API = axios.create({
    baseURL: BASE_URL,
    withCredentials: true,
});

API.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

API.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
            originalRequest._retry = true;
            try {
                const refreshToken = localStorage.getItem('refreshToken');
                const response = await axios.post(`${BASE_URL}/auth/refresh-token`, { refreshToken });
                const { token } = response.data;
                localStorage.setItem('token', token);
                API.defaults.headers.common['Authorization'] = `Bearer ${token}`;
                return API(originalRequest);
            } catch (refreshError) {
                localStorage.removeItem('token');
                localStorage.removeItem('refreshToken');
                window.location.href = '/login';
                return Promise.reject(refreshError);
            }
        }
        return Promise.reject(error);
    }
);

export default API;
