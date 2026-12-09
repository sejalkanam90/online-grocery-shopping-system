// src/AdminComponent/AllCategories.jsx

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';
import { Search, X, RefreshCw } from 'lucide-react';
import { handleUnauthorized } from '../utils/authUtils';
import { getCurrentUser } from '../utils/storageUtils';

// ===== Category Badge Color Helper =====
const getCategoryBadgeClass = (name = '') => {
  const lower = name.toLowerCase().trim();
  switch (lower) {
    case 'fruits':
    case 'fruit':
      return 'bg-orange-100 text-orange-700';
    case 'vegetables':
    case 'vegetable':
    case 'veggies':
      return 'bg-green-100 text-green-700';
    case 'dairy':
    case 'milk':
    case 'cheese':
      return 'bg-blue-100 text-blue-700';
    case 'bakery':
    case 'bread':
    case 'baked':
      return 'bg-amber-100 text-amber-700';
    case 'beverages':
    case 'drinks':
      return 'bg-purple-100 text-purple-700';
    case 'meat':
    case 'chicken':
    case 'fish':
      return 'bg-red-100 text-red-700';
    case 'spices':
    case 'masala':
      return 'bg-yellow-100 text-yellow-700';
    default:
      return 'bg-gray-100 text-gray-700';
  }
};

const AllCategories = () => {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // ===== Fetch Categories =====
  const fetchCategories = useCallback(async (showFullLoader = true) => {
    try {
      if (showFullLoader) setLoading(true);
      else setRefreshing(true);

      const user = getCurrentUser();

      if (!user?.role) {
        handleUnauthorized(navigate);
        return;
      }

      if (user.role === 'SHOP' && !user.shopId) {
        toast.error('Shop not found. Please contact admin.');
        return;
      }

      const endpoint = user.role === 'ADMIN'
        ? '/categories'
        : `/categories/store/${user.shopId}`;

      const response = await api.get(endpoint);

      let categoriesData = [];
      if (response.data?.success && Array.isArray(response.data.data)) {
        categoriesData = response.data.data;
      } else if (Array.isArray(response.data)) {
        categoriesData = response.data;
      }

      setCategories(categoriesData);
    } catch (err) {
      if (err.response?.status === 401) {
        handleUnauthorized(navigate);
        return;
      } else if (err.response?.status === 403) {
        toast.error('You don\'t have permission to view categories');
      } else {
        toast.error(err.response?.data?.message || 'Failed to fetch categories');
      }
    } finally {
      if (showFullLoader) setLoading(false);
      else setRefreshing(false);
    }
  }, [navigate]);

  // ✅ FIXED: Only run once on mount (not on every fetchCategories change)
  useEffect(() => {
    fetchCategories(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ===== Get shop name =====
  const getShopName = useCallback((category) => {
    if (category.groceryShop?.storeName) return category.groceryShop.storeName;
    if (category.groceryShop?.name) return category.groceryShop.name;
    if (category.shopName) return category.shopName;
    return '—';
  }, []);

  // ===== Filtered categories =====
  const filteredCategories = useMemo(() => {
    if (!searchTerm.trim()) return categories;
    const lower = searchTerm.toLowerCase();
    return categories.filter(cat => {
      const nameMatch = String(cat.name || '').toLowerCase().includes(lower);
      const descMatch = String(cat.description || '').toLowerCase().includes(lower);
      const shopMatch = String(getShopName(cat)).toLowerCase().includes(lower);
      return nameMatch || descMatch || shopMatch;
    });
  }, [categories, searchTerm, getShopName]);

  // ===== Clear search =====
  const clearSearch = useCallback(() => setSearchTerm(''), []);

  // ===== Refresh =====
  const handleRefresh = useCallback(() => {
    fetchCategories(false);
  }, [fetchCategories]);

  // ===== Loading =====
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-emerald-600 border-t-transparent"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* ===== Header ===== */}
        <div className="mb-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 bg-emerald-600 rounded-lg flex items-center justify-center">
                <svg
                  className="w-5 h-5 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 11H5m14-6H5m14 12H5m14 6H5"
                  />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">All Categories</h1>
                <p className="text-sm text-gray-500">Manage product categories</p>
              </div>
            </div>

            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700 disabled:opacity-50 transition"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        {/* ===== Search Card ===== */}
        <div className="bg-white rounded-lg shadow border border-gray-200 p-4 mb-5">
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by category, description or shop..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {searchTerm && (
                <button
                  onClick={clearSearch}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ===== Table Card ===== */}
        <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden relative">
          {refreshing && (
            <div className="absolute inset-0 bg-white/60 flex items-center justify-center z-10 pointer-events-auto">
              <div className="animate-spin rounded-full h-8 w-8 border-4 border-emerald-600 border-t-transparent"></div>
            </div>
          )}

          {filteredCategories.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-5xl mb-3">📂</div>
              <h3 className="text-lg font-medium text-gray-700">No Categories Found</h3>
              <p className="text-gray-400 text-sm mt-1">
                {searchTerm
                  ? `No categories match "${searchTerm}"`
                  : 'No categories added yet'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full table-fixed">
                <colgroup>
                  <col className="w-24" />
                  <col className="w-56" />
                  <col className="w-[520px]" />
                  <col className="w-64" />
                </colgroup>

                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                      Category ID
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                      Category Name
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">
                      Grocery Shop
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCategories.map((cat, index) => (
                    <tr
                      key={cat.id}
                      className={`border-b border-gray-100 hover:bg-gray-50 transition ${
                        index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'
                      }`}
                    >
                      <td className="px-4 py-3 text-gray-700 align-top">
                        {cat.id}
                      </td>

                      <td className="px-4 py-3 align-top">
                        <span
                          className={`inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold shadow-sm border border-white ${getCategoryBadgeClass(cat.name)}`}
                        >
                          {cat.name}
                        </span>
                      </td>

                      <td className="px-5 py-3 align-top">
                        <span className="text-sm font-semibold text-gray-800 whitespace-normal break-words">
                          {cat.description || '—'}
                        </span>
                      </td>

                      <td className="px-5 py-3 align-top">
                        <span
                          className="inline-flex max-w-full items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200"
                          title={getShopName(cat)}
                        >
                          {getShopName(cat)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ===== Footer ===== */}
        {categories.length > 0 && (
          <div className="mt-4 text-right">
            <p className="text-xs text-gray-400">
              Showing <span className="font-bold text-gray-600">{filteredCategories.length}</span> of{' '}
              <span className="font-bold text-gray-600">{categories.length}</span> Categories
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AllCategories;