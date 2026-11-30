import axios from 'axios';
import { getToken } from '../utils/session';

// Public backend URL (from VITE_API_URL at build time). Not a secret.
export const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

// One shared Axios instance for the whole app.
const api = axios.create({
  baseURL: `${API_ORIGIN}/api/v1`,
  timeout: 15000,
});

// REQUEST interceptor: attach "Authorization: Bearer <jwt>" to every request when logged in.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// The AuthProvider registers what to do when the session is no longer valid.
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

// RESPONSE interceptor: a 401 on a protected request means the token is missing, invalid
// or expired -> clear the session and send the user to /login.
// (A 401 from /user/login just means wrong credentials, so it is left to the login form.)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthCall = url.startsWith('/user/');
    if (status === 401 && !isAuthCall) {
      onUnauthorized(error.response?.data?.message || 'Your session has expired. Please log in again.');
    }
    return Promise.reject(error);
  }
);

export default api;
