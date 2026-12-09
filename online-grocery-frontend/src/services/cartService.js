// src/services/cartService.js
import api from './api';

// Helper to get current user from localStorage
const getCurrentUser = () => {
  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    return user;
  } catch {
    return {};
  }
};

// ============================
// ADD TO CART (variantId optional)
// ============================
export const addToCartService = async (productId, quantity = 1, variantId = null) => {
  try {
    const user = getCurrentUser();
    if (!user?.id) throw new Error('User not logged in');

    const token = localStorage.getItem('token');
    const response = await api.post(
      '/cart/add',
      {
        userId: user.id,
        productId,
        quantity,
        variantId,
      },
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.data;
  } catch (error) {
    console.error('Add to cart error:', error);
    throw error;
  }
};

// ============================
// GET CART ITEMS
// ============================
export const getCartItems = async () => {
  try {
    const user = getCurrentUser();
    if (!user?.id) throw new Error('User not logged in');

    const token = localStorage.getItem('token');
    const response = await api.get(`/cart/${user.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  } catch (error) {
    console.error('Get cart error:', error);
    throw error;
  }
};

// ============================
// UPDATE CART ITEM QUANTITY
// ============================
export const updateCartItem = async (cartItemId, quantity) => {
  try {
    const user = getCurrentUser();
    if (!user?.id) throw new Error('User not logged in');

    const token = localStorage.getItem('token');
    const response = await api.put(
      '/cart/update',
      {
        userId: user.id,
        cartItemId,
        quantity,
      },
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.data;
  } catch (error) {
    console.error('Update cart error:', error);
    throw error;
  }
};

// ============================
// REMOVE ITEM FROM CART
// ============================
export const removeFromCart = async (cartItemId) => {
  try {
    const user = getCurrentUser();
    if (!user?.id) throw new Error('User not logged in');

    const token = localStorage.getItem('token');
    const response = await api.delete(`/cart/${user.id}/${cartItemId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  } catch (error) {
    console.error('Remove from cart error:', error);
    throw error;
  }
};

// ============================
// CLEAR CART
// ============================
export const clearCart = async () => {
  try {
    const user = getCurrentUser();
    if (!user?.id) throw new Error('User not logged in');

    const token = localStorage.getItem('token');
    const response = await api.delete(`/cart/clear/${user.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  } catch (error) {
    console.error('Clear cart error:', error);
    throw error;
  }
};