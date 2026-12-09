// src/utils/storageUtils.js


export const getAuthToken = () => localStorage.getItem('token');

export const getCurrentUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}');
  } catch {
    return {};
  }
};

export const setCurrentUser = (user) => {
  localStorage.setItem('user', JSON.stringify(user));
};

export const setAuthToken = (token) => {
  localStorage.setItem('token', token);
};