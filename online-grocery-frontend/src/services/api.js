
// src/services/api.js

import axios from 'axios';
import {
  getToken,
  handleUnauthorizedInterceptor
} from '../utils/authUtils';

// ========== BACKEND URL ==========
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

if (!BACKEND_URL) {
  console.error('❌ VITE_BACKEND_URL missing');
}

// ========== EXCLUDED AUTH ENDPOINTS ==========
const AUTH_ENDPOINTS = [
  '/login',
  '/auth/login',
  '/register',
  '/auth/register',
  '/refresh-token',
  '/auth/refresh-token',
];

// ========== ROBUST URL MATCHING ==========
const isAuthEndpoint = (url) => {
  if (!url) return false;

  let pathname = url;

  try {
    if (
      url.startsWith('http://') ||
      url.startsWith('https://')
    ) {
      const parsed = new URL(url);
      pathname = parsed.pathname;
    } else if (url.startsWith('/')) {
      const parsed = new URL(url, 'http://dummy.com');
      pathname = parsed.pathname;
    }
  } catch {
    pathname = url;
  }

  return AUTH_ENDPOINTS.some(
    (endpoint) =>
      pathname === endpoint ||
      pathname.startsWith(endpoint + '/')
  );
};

// ========== AXIOS INSTANCE ==========
const api = axios.create({
  baseURL: BACKEND_URL
    ? `${BACKEND_URL.replace(/\/+$/, '')}/api`
    : '/api',

  timeout: 15000,

  headers: {
    'Content-Type': 'application/json',
  },
});

// ========== REQUEST INTERCEPTOR ==========
api.interceptors.request.use(
  (config) => {
    config.headers ??= {};

    const token = getToken();

    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ========== RESPONSE INTERCEPTOR ==========
api.interceptors.response.use(
  (response) => response,

  (error) => {

    // Ignore canceled requests
    if (
      error.code === 'ERR_CANCELED' ||
      error.name === 'CanceledError' ||
      error.code === 'ECONNABORTED'
    ) {
      return Promise.reject(error);
    }

    const url = error.config?.url ?? '';

    // Handle unauthorized requests
    if (
      error.response?.status === 401 &&
      !isAuthEndpoint(url)
    ) {
      handleUnauthorizedInterceptor();
    }

    // Handle forbidden requests
    if (error.response?.status === 403) {
      console.error('❌ Access Forbidden (403)');
    }

    return Promise.reject(error);
  }
);

export default api;
