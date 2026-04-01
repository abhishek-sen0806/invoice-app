import axios from 'axios';
import { getBaseUrl } from './config';
import { clearSession, getToken } from '../utils/authStorage';

export const http = axios.create({
  baseURL: getBaseUrl() || undefined,
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      clearSession();
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign('/login');
      }
    }
    return Promise.reject(err);
  }
);

export function apiErrorMessage(err, fallback) {
  const d = err.response?.data;
  if (typeof d === 'string' && d.trim()) return d.trim();
  if (d?.title && typeof d.title === 'string') return d.title;
  if (d?.errors && typeof d.errors === 'object') {
    const first = Object.values(d.errors).flat()[0];
    if (first) return String(first);
  }
  return fallback;
}
