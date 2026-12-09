// src/CategoryComponent/CategoryProducts.jsx

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';

const CategoryProducts = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [category, setCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // ---------- SAFE USER DATA ----------
  const getCurrentUser = () => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  };

  // ---------- FETCH CATEGORY + PRODUCTS ----------
  const fetchCategoryProducts = async () => {
    try {
      const [categoryRes, productsRes] = await Promise.all([
        api.get(`/categories/${id}`),
        api.get(`/products/category/${id}`),
      ]);

      setCategory(categoryRes.data.data);
      setProducts(productsRes.data.data || []);
    } catch (error) {
      console.error('Error:', error);

      // Demo data
      setCategory({
        id: id,
        name: 'Vegetables',
        icon: '🥬',
      });

      setProducts([
        {
          id: 1,
          name: 'Fresh Tomato',
          price: 40,
          unit: 'kg',
          image: '🍅',
          rating: 4.5,
          description: 'Fresh organic tomatoes',
        },
        {
          id: 2,
          name: 'Onion',
          price: 35,
          unit: 'kg',
          image: '🧅',
          rating: 4.2,
          description: 'Fresh red onions',
        },
        {
          id: 3,
          name: 'Potato',
          price: 30,
          unit: 'kg',
          image: '🥔',
          rating: 4.3,
          description: 'Farm fresh potatoes',
        },
        {
          id: 4,
          name: 'Cabbage',
          price: 25,
          unit: 'pc',
          image: '🥬',
          rating: 4.0,
          description: 'Fresh cabbage',
        },
        {
          id: 5,
          name: 'Cauliflower',
          price: 30,
          unit: 'pc',
          image: '🥦',
          rating: 4.1,
          description: 'Fresh cauliflower',
        },
        {
          id: 6,
          name: 'Capsicum',
          price: 60,
          unit: 'kg',
          image: '🫑',
          rating: 4.4,
          description: 'Fresh capsicum',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategoryProducts();
  }, [id]);

  // ---------- ADD TO CART ----------
  const handleAddToCart = async (product) => {
    const token = localStorage.getItem('token');
    const user = getCurrentUser();

    // Guest user
    if (!token || !user) {
      toast.error('Please login to add items to cart!');
      setTimeout(() => navigate('/login'), 1200);
      return;
    }

    // Only CUSTOMER can purchase
    if (user.role !== 'CUSTOMER') {
      toast.error('Only customers can add items to cart!');
      return;
    }

    try {
      await api.post(`/cart/${user.id}/add`, {
        productId: product.id,
        quantity: 1,
      });

      toast.success('Added to cart!');
    } catch (error) {
      console.error('Add to cart error:', error);

      toast.error(
        error.response?.data?.message || 'Failed to add to cart'
      );
    }
  };

  // ---------- LOADING ----------
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />

        <div className="text-center py-20">
          <div className="text-4xl mb-3">🛒</div>
          <p className="text-gray-500">Loading products...</p>
        </div>
      </div>
    );
  }

  // ---------- CURRENT USER ----------
  const currentUser = getCurrentUser();
  const isLoggedIn = !!localStorage.getItem('token') && !!currentUser;
  const isCustomer = currentUser?.role === 'CUSTOMER';
  const isAdmin = currentUser?.role === 'ADMIN';

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="py-8">
        <div className="container mx-auto px-4">

          {/* ---------- CATEGORY BANNER ---------- */}
          <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-2xl p-6 mb-8 text-white">
            <div className="flex items-center gap-4">
              <span className="text-5xl">
                {category?.icon || '📂'}
              </span>

              <div>
                <h1 className="text-2xl font-bold">
                  {category?.name}
                </h1>

                <p className="opacity-90 mt-1">
                  Explore fresh {category?.name?.toLowerCase()}
                </p>
              </div>
            </div>
          </div>

          {/* ---------- PRODUCTS ---------- */}
          {products.length === 0 ? (
            <div className="bg-white rounded-lg shadow p-12 text-center">
              <div className="text-5xl mb-3">📦</div>

              <p className="text-gray-500">
                No products found in this category
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">

              {products.map((product) => (
                <div
                  key={product.id}
                  className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition hover:-translate-y-1"
                >

                  {/* ---------- PRODUCT IMAGE ---------- */}
                  <div className="h-40 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center text-6xl">
                    {product.image || '🥬'}
                  </div>

                  {/* ---------- PRODUCT DETAILS ---------- */}
                  <div className="p-4">

                    <h3 className="font-semibold text-lg text-gray-800">
                      {product.name}
                    </h3>

                    <p className="text-gray-500 text-sm mt-1 line-clamp-2">
                      {product.description}
                    </p>

                    {/* Price */}
                    <div className="mt-3">
                      <span className="text-xl font-bold text-green-600">
                        ₹{product.price}
                      </span>

                      <span className="text-gray-400 text-sm ml-1">
                        /{product.unit || 'kg'}
                      </span>
                    </div>

                    {/* ---------- ROLE BASED BUTTON ---------- */}
                    <div className="mt-4">

                      {/* CUSTOMER */}
                      {isLoggedIn && isCustomer && (
                        <button
                          onClick={() => handleAddToCart(product)}
                          className="w-full px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium"
                        >
                          🛒 Add to Cart
                        </button>
                      )}

                      {/* GUEST */}
                      {!isLoggedIn && (
                        <button
                          onClick={() => handleAddToCart(product)}
                          className="w-full px-4 py-2.5 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition font-medium"
                        >
                          🔐 Login to Add to Cart
                        </button>
                      )}

                      {/* ADMIN */}
                      {isLoggedIn && isAdmin && (
                        <button
                          disabled
                          className="w-full px-4 py-2.5 bg-gray-200 text-gray-500 rounded-lg font-medium cursor-not-allowed"
                          title="Admin accounts cannot place orders"
                        >
                          🔒 Admin — Shopping Unavailable
                        </button>
                      )}

                      {/* OTHER ROLES */}
                      {isLoggedIn &&
                        !isCustomer &&
                        !isAdmin && (
                          <button
                            disabled
                            className="w-full px-4 py-2.5 bg-gray-200 text-gray-500 rounded-lg font-medium cursor-not-allowed"
                          >
                            Shopping Unavailable
                          </button>
                        )}

                    </div>
                  </div>
                </div>
              ))}

            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CategoryProducts;