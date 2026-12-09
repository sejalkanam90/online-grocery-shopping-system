// src/AdminComponent/AdminApprovedShops.jsx
// ✅ Updated: endpoints fixed to /admin/stores/approved and /admin/stores/{id} (DELETE)
// ✅ Footer removed – globally rendered from App.jsx
// ✅ View Modal with coordinates (no map link)

import React, { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';
// ❌ import Footer removed

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8085';

const AdminApprovedShops = () => {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  // View Modal State
  const [viewModal, setViewModal] = useState({ isOpen: false, shop: null });

  // Delete Modal State
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: null, name: null });

  useEffect(() => {
    fetchApprovedShops();
  }, []);

  // ✅ Fixed: GET /admin/stores/approved instead of /admin/approved-shops
  const fetchApprovedShops = async () => {
    setLoading(true);
    try {
      const response = await api.get('/admin/stores/approved');

      if (response.data && response.data.success) {
        setShops(response.data.data);
      } else {
        toast.error(response?.data?.message || 'Failed to fetch shops');
      }
    } catch (error) {
      console.error('Error fetching shops:', error);
      toast.error('Failed to load shops');
    } finally {
      setLoading(false);
    }
  };

  // Delete handlers
  const handleDelete = async () => {
    const { id } = deleteModal;
    setProcessingId(id);
    try {
      // ✅ Fixed: DELETE /admin/stores/{id} instead of /admin/shop/{id}
      const response = await api.delete(`/admin/stores/${id}`);

      if (response.data && response.data.success) {
        toast.success('Shop deleted successfully!');
        fetchApprovedShops();
      } else {
        toast.error(response?.data?.message || 'Failed to delete shop');
      }
    } catch (error) {
      console.error('Error deleting shop:', error);
      toast.error('Failed to delete shop');
    } finally {
      setProcessingId(null);
      setDeleteModal({ isOpen: false, id: null, name: null });
    }
  };

  const openDeleteModal = (id, name) => {
    setDeleteModal({ isOpen: true, id, name });
  };

  const closeDeleteModal = () => {
    setDeleteModal({ isOpen: false, id: null, name: null });
  };

  // View Modal handlers
  const openViewModal = (shop) => {
    setViewModal({ isOpen: true, shop });
    document.body.style.overflow = 'hidden';
  };

  const closeViewModal = () => {
    setViewModal({ isOpen: false, shop: null });
    document.body.style.overflow = 'auto';
  };

  // Image helpers
  const getShopImage = (shop) => {
    return shop.shopImage || shop.imageUrl || shop.image || shop.imagePath || null;
  };

  const getImageUrl = (image) => {
    if (!image) return null;
    if (image.startsWith('http')) return image;
    const cleanPath = image.replace(/^\/+/, '');
    const baseUrl = BASE_URL.replace(/\/$/, '');
    return `${baseUrl}/${cleanPath}`;
  };

  // Address and owner helpers
  const getFullAddress = (shop) => {
    if (shop.address) return shop.address;
    const parts = [];
    if (shop.area) parts.push(shop.area);
    if (shop.city) parts.push(shop.city);
    if (shop.pincode) parts.push(shop.pincode);
    return parts.length ? parts.join(', ') : '—';
  };

  const getOwnerName = (shop) => {
    return shop.ownerName || shop.user?.name || '—';
  };

  const getPhone = (shop) => {
    return shop.phone || shop.user?.phone || '—';
  };

  const getEmail = (shop) => {
    return shop.email || shop.user?.email || '—';
  };

  // Stats (based on total shops, not filtered)
  const totalShops = shops.length;
  const totalCities = new Set(
    shops
      .map(shop => shop.city?.trim())
      .filter(Boolean)
  ).size;
  const totalOwners = new Set(shops.map(s => getOwnerName(s)).filter(name => name !== '—')).size;

  // Filtered shops (useMemo)
  const filteredShops = useMemo(() => {
    if (!searchTerm.trim()) return shops;
    const term = searchTerm.toLowerCase();
    return shops.filter(shop =>
      shop.storeName?.toLowerCase().includes(term) ||
      getOwnerName(shop).toLowerCase().includes(term) ||
      shop.city?.toLowerCase().includes(term)
    );
  }, [shops, searchTerm]);

  // ===== Skeleton =====
  const SkeletonRow = () => (
    <tr className="animate-pulse">
      <td className="px-4 py-3"><div className="w-14 h-14 bg-gray-200 rounded-xl"></div></td>
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-28"></div></td>
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-20"></div></td>
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-24"></div></td>
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-32"></div></td>
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-36"></div></td>
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-16"></div></td>
      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-20"></div></td>
      <td className="px-4 py-3"><div className="flex gap-2 justify-center"><div className="w-8 h-8 bg-gray-200 rounded-lg"></div><div className="w-8 h-8 bg-gray-200 rounded-lg"></div></div></td>
    </tr>
  );

  const SkeletonCard = () => (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4 animate-pulse">
      <div className="flex items-start gap-4">
        <div className="w-16 h-16 bg-gray-200 rounded-xl"></div>
        <div className="flex-1">
          <div className="h-5 bg-gray-200 rounded w-32 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-24 mb-1"></div>
          <div className="h-4 bg-gray-200 rounded w-28 mb-1"></div>
          <div className="h-4 bg-gray-200 rounded w-36 mb-1"></div>
          <div className="h-4 bg-gray-200 rounded w-20"></div>
        </div>
      </div>
      <div className="mt-3 flex gap-3 justify-end">
        <div className="h-8 bg-gray-200 rounded w-16"></div>
        <div className="h-8 bg-gray-200 rounded w-16"></div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-gray-100">
      <Navbar />

      <div className="py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-full mx-auto">

          {/* ===== Header ===== */}
          <div className="mb-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
                  ✅ Approved Grocery Shops
                </h1>
                <p className="text-gray-500 text-sm mt-1">
                  Manage all approved shops
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={fetchApprovedShops}
                  disabled={loading}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition text-sm flex items-center gap-2"
                >
                  <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  {loading ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>
            </div>
          </div>

          {/* ===== Stats Cards ===== */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-emerald-500">
              <p className="text-sm text-gray-500">Total Shops</p>
              <p className="text-2xl font-bold text-gray-900">{totalShops}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-blue-500">
              <p className="text-sm text-gray-500">Active Cities</p>
              <p className="text-2xl font-bold text-gray-900">{totalCities}</p>
            </div>
            <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-purple-500">
              <p className="text-sm text-gray-500">Total Owners</p>
              <p className="text-2xl font-bold text-gray-900">{totalOwners}</p>
            </div>
          </div>

          {/* ===== Search Bar ===== */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <input
                type="text"
                placeholder="🔍 Search by shop name, owner or city..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm bg-white shadow-sm"
              />
              <svg className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {searchTerm && (
                <button onClick={() => setSearchTerm('')} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-700">✕</button>
              )}
            </div>
            <span className="text-sm text-gray-500">
              Showing {filteredShops.length} of {totalShops} shops
            </span>
          </div>

          {/* ===== Desktop Table ===== */}
          <div className="hidden md:block bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
            {loading ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-gradient-to-r from-emerald-600 to-green-700">
                    <tr>
                      <th className="px-4 py-3 text-left text-white font-semibold">Image</th>
                      <th className="px-4 py-3 text-left text-white font-semibold">Shop Name</th>
                      <th className="px-4 py-3 text-left text-white font-semibold">Owner</th>
                      <th className="px-4 py-3 text-left text-white font-semibold">Contact</th>
                      <th className="px-4 py-3 text-left text-white font-semibold">Email</th>
                      <th className="px-4 py-3 text-left text-white font-semibold">Address</th>
                      <th className="px-4 py-3 text-left text-white font-semibold">Location</th>
                      <th className="px-4 py-3 text-left text-white font-semibold">Status</th>
                      <th className="px-4 py-3 text-center text-white font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...Array(5)].map((_, i) => <SkeletonRow key={i} />)}
                  </tbody>
                </table>
              </div>
            ) : filteredShops.length === 0 ? (
              <div className="text-center py-16">
                <span className="text-5xl">📦</span>
                <p className="text-gray-500 mt-2 font-medium">
                  {searchTerm ? 'No shops match your search' : 'No approved shops found'}
                </p>
                <p className="text-gray-400 text-sm">
                  {searchTerm ? 'Try adjusting your search term' : 'Approved shops will appear here'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-gradient-to-r from-emerald-600 to-green-700">
                    <tr>
                      <th className="px-4 py-3 text-left text-white font-semibold">Image</th>
                      <th className="px-4 py-3 text-left text-white font-semibold">Shop Name</th>
                      <th className="px-4 py-3 text-left text-white font-semibold">Owner</th>
                      <th className="px-4 py-3 text-left text-white font-semibold">Contact</th>
                      <th className="px-4 py-3 text-left text-white font-semibold">Email</th>
                      <th className="px-4 py-3 text-left text-white font-semibold">Address</th>
                      <th className="px-4 py-3 text-left text-white font-semibold">Location</th>
                      <th className="px-4 py-3 text-left text-white font-semibold">Status</th>
                      <th className="px-4 py-3 text-center text-white font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredShops.map((shop, idx) => {
                      const image = getShopImage(shop);
                      const imageUrl = getImageUrl(image);
                      const isEven = idx % 2 === 0;

                      return (
                        <tr
                          key={shop.id}
                          className={`${isEven ? 'bg-white' : 'bg-gray-50'} hover:bg-green-50 transition-all duration-200`}
                        >
                          <td className="px-4 py-3">
                            <img
                              src={imageUrl || 'https://cdn-icons-png.flaticon.com/512/1046/1046751.png'}
                              alt={shop.storeName}
                              className="w-14 h-14 object-cover rounded-xl shadow border border-gray-200"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = 'https://cdn-icons-png.flaticon.com/512/1046/1046751.png';
                              }}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-semibold text-gray-800">{shop.storeName || '—'}</span>
                          </td>
                          <td className="px-4 py-3 text-gray-700">{getOwnerName(shop)}</td>
                          <td className="px-4 py-3 text-gray-700">{getPhone(shop)}</td>
                          <td className="px-4 py-3 text-gray-700 max-w-[150px] truncate" title={getEmail(shop)}>
                            {getEmail(shop)}
                          </td>
                          <td className="px-4 py-3 text-gray-600 max-w-[200px]">
                            <span className="truncate block" title={getFullAddress(shop)}>
                              {getFullAddress(shop)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col">
                              <span className="text-gray-700 font-medium">{shop.city || '—'}</span>
                              {shop.latitude && shop.longitude && (
                                <span className="text-xs text-gray-400">
                                  {Number(shop.latitude).toFixed(4)}, {Number(shop.longitude).toFixed(4)}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1.5 bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-semibold">
                              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                              Approved
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => openViewModal(shop)}
                                className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition"
                                title="View Details"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                              </button>
                              <button
                                onClick={() => openDeleteModal(shop.id, shop.storeName)}
                                className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition"
                                title="Delete Shop"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ===== Mobile Cards ===== */}
          <div className="md:hidden space-y-4">
            {loading ? (
              [...Array(3)].map((_, i) => <SkeletonCard key={i} />)
            ) : filteredShops.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-xl shadow border border-gray-200">
                <span className="text-5xl">📦</span>
                <p className="text-gray-500 mt-2 font-medium">
                  {searchTerm ? 'No shops match your search' : 'No approved shops found'}
                </p>
                <p className="text-gray-400 text-sm">
                  {searchTerm ? 'Try adjusting your search term' : 'Approved shops will appear here'}
                </p>
              </div>
            ) : (
              filteredShops.map((shop) => {
                const image = getShopImage(shop);
                const imageUrl = getImageUrl(image);
                return (
                  <div key={shop.id} className="bg-white rounded-xl shadow-lg border border-gray-200 p-4">
                    <div className="flex items-start gap-4">
                      <img
                        src={imageUrl || 'https://cdn-icons-png.flaticon.com/512/1046/1046751.png'}
                        alt={shop.storeName}
                        className="w-16 h-16 object-cover rounded-xl shadow border border-gray-200"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://cdn-icons-png.flaticon.com/512/1046/1046751.png';
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-gray-900 text-lg truncate">{shop.storeName}</h3>
                        <p className="text-sm text-gray-600">👤 {getOwnerName(shop)}</p>
                        <div className="flex items-center gap-1 text-sm text-gray-500">
                          <span>📞</span>
                          <span className="truncate">{getPhone(shop)}</span>
                        </div>
                        <div className="flex items-center gap-1 text-sm text-gray-500">
                          <span>📧</span>
                          <span className="truncate">{getEmail(shop)}</span>
                        </div>
                        <div className="flex items-center gap-1 text-sm text-gray-500">
                          <span>📍</span>
                          <span className="truncate">{getFullAddress(shop)}</span>
                        </div>
                        <span className="inline-flex items-center gap-1.5 bg-green-100 text-green-700 px-2.5 py-1 rounded-full text-xs font-semibold mt-1">
                          <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                          Approved
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-3 justify-end border-t border-gray-100 pt-3">
                      <button
                        onClick={() => openViewModal(shop)}
                        className="px-3 py-1.5 text-blue-600 hover:bg-blue-50 rounded-lg text-sm font-medium transition"
                      >
                        👁 View
                      </button>
                      <button
                        onClick={() => openDeleteModal(shop.id, shop.storeName)}
                        className="px-3 py-1.5 text-red-600 hover:bg-red-50 rounded-lg text-sm font-medium transition"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* ===== VIEW MODAL ===== */}
      {viewModal.isOpen && viewModal.shop && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={closeViewModal}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-gradient-to-r from-emerald-600 to-green-700 px-6 py-4 rounded-t-2xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={getImageUrl(getShopImage(viewModal.shop)) || 'https://cdn-icons-png.flaticon.com/512/1046/1046751.png'}
                  alt={viewModal.shop.storeName}
                  className="w-12 h-12 object-cover rounded-full border-2 border-white"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'https://cdn-icons-png.flaticon.com/512/1046/1046751.png';
                  }}
                />
                <div>
                  <h2 className="text-xl font-bold text-white">{viewModal.shop.storeName}</h2>
                  <p className="text-emerald-100 text-sm">Shop Details</p>
                </div>
              </div>
              <button
                onClick={closeViewModal}
                className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">Shop Name</p>
                  <p className="text-gray-900 font-medium">{viewModal.shop.storeName || '—'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">Owner</p>
                  <p className="text-gray-900 font-medium">{getOwnerName(viewModal.shop)}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">Contact</p>
                  <p className="text-gray-900 font-medium">{getPhone(viewModal.shop)}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">Email</p>
                  <p className="text-gray-900 font-medium">{getEmail(viewModal.shop)}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">GST Number</p>
                  <p className="text-gray-900 font-medium">{viewModal.shop.gstNumber || '—'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">Status</p>
                  <span className="inline-flex items-center gap-1.5 bg-green-100 text-green-700 px-2.5 py-1 rounded-full text-xs font-semibold">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                    Approved
                  </span>
                </div>
                <div className="md:col-span-2">
                  <p className="text-xs font-semibold text-gray-500 uppercase">Address</p>
                  <p className="text-gray-900 font-medium">{getFullAddress(viewModal.shop)}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">City</p>
                  <p className="text-gray-900 font-medium">{viewModal.shop.city || '—'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">Pincode</p>
                  <p className="text-gray-900 font-medium">{viewModal.shop.pincode || '—'}</p>
                </div>
                {viewModal.shop.latitude && viewModal.shop.longitude && (
                  <div className="md:col-span-2">
                    <p className="text-xs font-semibold text-gray-500 uppercase">
                      Location Coordinates
                    </p>
                    <p className="text-gray-900 font-medium">
                      {Number(viewModal.shop.latitude).toFixed(6)}, {Number(viewModal.shop.longitude).toFixed(6)}
                    </p>
                  </div>
                )}
              </div>
              <div className="pt-4 border-t border-gray-200 flex justify-end">
                <button
                  onClick={closeViewModal}
                  className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== DELETE MODAL ===== */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="text-center">
              <div className="mx-auto w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mb-4">
                <svg className="w-7 h-7 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Delete Shop</h3>
              <p className="text-gray-500 text-sm mb-4">
                Are you sure you want to delete <span className="font-semibold text-gray-800">{deleteModal.name}</span>?
                <br />
                <span className="text-red-500 text-xs">This action cannot be undone.</span>
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={closeDeleteModal}
                  className="px-5 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={processingId === deleteModal.id}
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition disabled:opacity-50 flex items-center gap-2"
                >
                  {processingId === deleteModal.id ? (
                    <>
                      <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
                      Deleting...
                    </>
                  ) : (
                    'Delete Shop'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

     
    </div>
  );
};

export default AdminApprovedShops;