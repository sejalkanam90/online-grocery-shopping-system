// src/utils/authUtils.js


import toast from 'react-hot-toast';

// ========== CONSTANTS ==========
const REDIRECT_RESET_DELAY = 1500;
const AUTH_KEYS = ['token', 'user', 'refreshToken', 'rememberMe'];

// ========== STATE ==========
let isRedirecting = false;
let redirectTimeout = null;

// ========== GET TOKEN ==========
export const getToken = () => localStorage.getItem('token');

// ========== CLEAR AUTH STORAGE ==========
export const clearAuthStorage = () => {
  AUTH_KEYS.forEach((key) => localStorage.removeItem(key));

  // ✅ For future extensibility – if sessionStorage is used, uncomment:
  // sessionStorage.removeItem('token');
  // sessionStorage.removeItem('user');
};

// ========== RESET REDIRECT FLAG ==========
export const resetRedirectFlag = () => {
  isRedirecting = false;
  if (redirectTimeout) {
    clearTimeout(redirectTimeout);
    redirectTimeout = null;
  }
};

// ========== REDIRECT TO LOGIN ==========
export const redirectToLogin = (navigate) => {
  clearAuthStorage();

  if (typeof navigate === 'function') {
    navigate('/login', { replace: true });
  } else {
    window.location.replace('/login');
  }

  // Flag is NOT reset here – must remain true to prevent duplicate redirects
};

// ========== HANDLE UNAUTHORIZED (for components – SPA friendly) ==========
export const handleUnauthorized = (navigate) => {
  if (isRedirecting) return;

  isRedirecting = true;
  toast.error('Session expired. Please login again.');
  redirectToLogin(navigate);

  redirectTimeout = setTimeout(() => {
    isRedirecting = false;
    redirectTimeout = null;
  }, REDIRECT_RESET_DELAY);
};

// ========== HANDLE UNAUTHORIZED (for axios interceptors) ==========
export const handleUnauthorizedInterceptor = () => {
  if (isRedirecting) return;

  isRedirecting = true;
  toast.error('Session expired. Please login again.');
  clearAuthStorage();
  window.location.replace('/login');

  redirectTimeout = setTimeout(() => {
    isRedirecting = false;
    redirectTimeout = null;
  }, REDIRECT_RESET_DELAY);
};