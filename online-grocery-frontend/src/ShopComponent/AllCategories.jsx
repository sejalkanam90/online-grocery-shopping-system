// src/ShopComponent/AllCategories.jsx


import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Search, X, Plus, Package, Edit, Trash2 } from 'lucide-react';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';


// ---------- Helpers ----------
const getAuth = () => ({
  token: localStorage.getItem('token'),
  user: (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  })(),
});

const getStoreId = (user) => {
  const id = Number(user?.shopId ?? user?.groceryShopId ?? user?.storeId);
  return Number.isFinite(id) && id > 0 ? id : null;
};

const extractCategories = (response) => {
  const data = response?.data;
  if (Array.isArray(data)) return data;
  if (data?.data && Array.isArray(data.data)) return data.data;
  if (data?.categories && Array.isArray(data.categories)) return data.categories;
  return [];
};

const isActive = (value) => [true, 1, '1', 'true'].includes(value);

// Pre-computed icon entries for performance
const ICON_MAP = {
  fruit: '🍎',
  vegetable: '🥬',
  dairy: '🥛',
  meat: '🍖',
  bakery: '🍞',
  beverage: '🥤',
  snack: '🍿',
  grocery: '🛒',
  spice: '🌶️',
  oil: '🫒',
  rice: '🍚',
  wheat: '🌾',
};
const DEFAULT_ICON = '📦';
const ICON_ENTRIES = Object.entries(ICON_MAP);

const getCategoryIcon = (name) => {
  if (!name) return DEFAULT_ICON;
  const lower = name.toLowerCase();
  for (const [key, icon] of ICON_ENTRIES) {
    if (lower.includes(key)) return icon;
  }
  return DEFAULT_ICON;
};

// ---------- StatusBadge (memoized) ----------
const StatusBadge = React.memo(({ active }) => {
  const isActiveStatus = isActive(active);
  const styles = isActiveStatus
    ? 'bg-emerald-100 text-emerald-700'
    : 'bg-gray-100 text-gray-600';
  const dot = isActiveStatus ? 'bg-emerald-600' : 'bg-gray-400';
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium ${styles} rounded-full`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {isActiveStatus ? 'Active' : 'Inactive'}
    </span>
  );
});
StatusBadge.displayName = 'StatusBadge';

// ---------- Main Component ----------
const AllCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [deletingIds, setDeletingIds] = useState(new Set()); // ✅ Set for multiple deletes
  const navigate = useNavigate();

  // Fetch categories
  const fetchCategories = useCallback(
    async (signal) => {
      setError(null);
      setLoading(true);

      try {
        const { token, user } = getAuth();
        if (!token) {
          setError('Authentication required. Please login.');
          return;
        }

        const storeId = getStoreId(user);
        if (!storeId) {
          setError('Store ID not found.');
          return;
        }

        const response = await api.get(`/categories/store/${storeId}`, { signal });
        setCategories(extractCategories(response));
      } catch (err) {
        if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') return;
        console.error('Fetch error:', err);
        if (err.response?.status === 401 || err.response?.status === 403) {
          navigate('/login', { replace: true });
          return;
        }
        setError(err.response?.data?.message || 'Failed to load categories.');
        toast.error('Failed to load categories');
      } finally {
        setLoading(false);
      }
    },
    [navigate]
  );

  // Delete with optimistic update – race condition safe
  const handleDelete = useCallback(
    async (id, name) => {
      if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;

      // Add to deleting set
      setDeletingIds((prev) => new Set(prev).add(id));
      // Optimistic remove
      setCategories((prev) => prev.filter((c) => c.id !== id));

      try {
        await api.delete(`/categories/${id}`);
        toast.success(`✅ "${name}" deleted`);
      } catch (err) {
        console.error('Delete error:', err);
        toast.error(err.response?.data?.message || 'Delete failed');
        // Refresh to revert to correct server state
        await fetchCategories();
      } finally {
        // Remove from deleting set
        setDeletingIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    },
    [fetchCategories]
  );

  // AbortController
  useEffect(() => {
    const controller = new AbortController();
    fetchCategories(controller.signal);
    return () => controller.abort();
  }, [fetchCategories]);

  // Search filtering
  const filteredCategories = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return categories;
    return categories.filter(
      (cat) =>
        cat.name?.toLowerCase().includes(term) ||
        cat.description?.toLowerCase().includes(term) ||
        String(cat.id).includes(term)
    );
  }, [categories, searchTerm]);

  // Handlers
  const handleSearchChange = (e) => setSearchTerm(e.target.value);
  const handleClearSearch = () => setSearchTerm('');
  const handleAddCategory = () => navigate('/shop/categories/add');
  const handleEditCategory = (id) => navigate(`/shop/categories/edit/${id}`);
  const handleRetry = useCallback(() => fetchCategories(), [fetchCategories]);

  // Loading skeleton
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 w-48 bg-gray-200 rounded"></div>
            <div className="h-10 w-64 bg-gray-200 rounded"></div>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-4 space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-12 bg-gray-100 rounded"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">All Categories</h1>
            <p className="text-gray-500 text-sm mt-1">Manage your product categories</p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500 bg-white px-3 py-1.5 rounded-full border border-gray-200 shadow-sm">
              {categories.length} {categories.length === 1 ? 'Category' : 'Categories'}
            </span>
            <button
              onClick={handleAddCategory}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition shadow-sm hover:shadow-md flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add Category
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-6 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search categories..."
            value={searchTerm}
            onChange={handleSearchChange}
            aria-label="Search categories"
            className="w-full pl-9 pr-10 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
          />
          {searchTerm && (
            <button
              onClick={handleClearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Error or Empty states */}
        {error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
            <Package className="w-10 h-10 text-red-400 mx-auto mb-2" />
            <p className="text-red-700 font-medium">{error}</p>
            <button
              onClick={handleRetry}
              className="mt-3 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm transition"
            >
              Retry
            </button>
          </div>
        ) : categories.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 text-center py-16">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900">No Categories Yet</h3>
            <p className="text-gray-500 text-sm mt-1">Create your first category</p>
            <button
              onClick={handleAddCategory}
              className="mt-4 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-medium transition"
            >
              <Plus className="w-4 h-4 inline mr-1" /> Create Category
            </button>
          </div>
        ) : filteredCategories.length === 0 && searchTerm ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 text-center py-12">
            <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-gray-900">No matches</h3>
            <p className="text-gray-500 text-sm mt-1">Try a different search term</p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden hover:shadow-lg transition">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gradient-to-r from-emerald-600 to-green-600">
                      <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">ID</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Category</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Description</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredCategories.map((category, idx) => {
                      const isDeleting = deletingIds.has(category.id);
                      return (
                        <tr
                          key={category.id}
                          className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'} hover:bg-emerald-50/60 transition-colors`}
                        >
                          <td className="px-6 py-4 text-sm text-gray-500 font-mono">{category.id}</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <span className="text-2xl leading-none">{getCategoryIcon(category.name)}</span>
                              <span className="text-sm font-medium text-gray-900">{category.name}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600 max-w-xs line-clamp-2">
                            {category.description || '—'}
                          </td>
                          <td className="px-6 py-4">
                            <StatusBadge active={category.isActive ?? category.active} />
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleEditCategory(category.id)}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                aria-label={`Edit ${category.name}`}
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(category.id, category.name)}
                                disabled={isDeleting}
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                                aria-label={`Delete ${category.name}`}
                              >
                                {isDeleting ? (
                                  <span className="inline-block h-4 w-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <Trash2 className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-4">
              {filteredCategories.map((category) => {
                const isDeleting = deletingIds.has(category.id);
                return (
                  <div
                    key={category.id}
                    className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 hover:shadow-md transition"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-3xl leading-none">{getCategoryIcon(category.name)}</span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-400 font-mono">#{category.id}</span>
                            <h3 className="font-semibold text-gray-900">{category.name}</h3>
                          </div>
                          <p className="text-xs text-gray-500 line-clamp-1">
                            {category.description || 'No description'}
                          </p>
                        </div>
                      </div>
                      <StatusBadge active={category.isActive ?? category.active} />
                    </div>
                    <div className="flex justify-end gap-3 mt-3 pt-3 border-t border-gray-100">
                      <button
                        onClick={() => handleEditCategory(category.id)}
                        className="px-3 py-1.5 text-sm bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition flex items-center gap-1"
                      >
                        <Edit className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        onClick={() => handleDelete(category.id, category.name)}
                        disabled={isDeleting}
                        className="px-3 py-1.5 text-sm bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition flex items-center gap-1 disabled:opacity-50"
                      >
                        {isDeleting ? (
                          <span className="inline-block h-4 w-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
     
    </div>
  );
};

export default AllCategories;