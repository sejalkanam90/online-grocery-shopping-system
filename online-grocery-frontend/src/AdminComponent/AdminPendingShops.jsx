// src/AdminComponent/AdminPendingShops.jsx
// ✅ Updated: Shop column split into Image + Shop Name
// ✅ API endpoints fixed: /admin/stores/pending, /admin/stores/{id}/approve, /admin/stores/{id}/reject
// ✅ Footer removed – globally rendered from App.jsx

import React, { useState, useEffect, memo } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';
// ❌ import Footer removed

// ===== Environment Variables =====
const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8085';

// ===== ShopAvatar Component (Memoized) =====
const ShopAvatar = memo(({ shop, image, size = 'md' }) => {
  const [imageError, setImageError] = useState(false);

  const sizeClasses = {
    sm: 'w-8 h-8 text-base',
    md: 'w-10 h-10 text-xl',
    lg: 'w-12 h-12 text-2xl',
  };

  const containerClass = sizeClasses[size] || sizeClasses.md;

  const getImageSrc = () => {
    if (!image) return null;
    if (image.startsWith('http')) return image;
    const cleanPath = image.replace(/\\/g, '/').replace(/^\/+/, '');
    return `${BASE_URL}/${cleanPath}`;
  };

  const imageSrc = getImageSrc();

  if (imageSrc && !imageError) {
    return (
      <img
        src={imageSrc}
        alt={shop?.storeName || 'Shop'}
        onError={() => setImageError(true)}
        className={`${containerClass} rounded-full object-cover border-2 border-yellow-200 flex-shrink-0`}
        loading="lazy"
      />
    );
  }

  return (
    <div className={`${containerClass} bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0`}>
      🏪
    </div>
  );
});

ShopAvatar.displayName = 'ShopAvatar';

// ===== Main Component =====
const AdminPendingShops = () => {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingAction, setProcessingAction] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchPendingShops();
  }, []);

  const fetchPendingShops = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const token = localStorage.getItem('token');
      // ✅ Changed from /admin/pending-shops to /admin/stores/pending
      const response = await api.get('/admin/stores/pending', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        console.log('📦 Pending Shops Data:', response.data.data);
        setShops(response.data.data);
      } else {
        toast.error(response.data.message || 'Failed to fetch pending shops');
      }
    } catch (error) {
      console.error('Error fetching pending shops:', error);
      toast.error('Failed to load pending shops');
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  const approveShop = async (shopId) => {
    setProcessingAction({ id: shopId, action: 'approve' });
    try {
      const token = localStorage.getItem('token');
      // ✅ Changed from /admin/approve-shop/${shopId} to /admin/stores/${shopId}/approve
      const response = await api.put(`/admin/stores/${shopId}/approve`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        toast.success('Shop approved successfully!');
        await fetchPendingShops(false);
      } else {
        toast.error(response.data.message || 'Failed to approve shop');
      }
    } catch (error) {
      console.error('Error approving shop:', error);
      toast.error('Failed to approve shop');
    } finally {
      setProcessingAction(null);
    }
  };

  const rejectShop = async (shopId) => {
    const confirmReject = window.confirm(
      'Are you sure you want to reject this shop? This action cannot be undone.'
    );
    if (!confirmReject) return;

    setProcessingAction({ id: shopId, action: 'reject' });
    try {
      const token = localStorage.getItem('token');
      // ✅ Changed from /admin/reject-shop/${shopId} to /admin/stores/${shopId}/reject
      const response = await api.put(`/admin/stores/${shopId}/reject`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        toast.success('Shop rejected!');
        await fetchPendingShops(false);
      } else {
        toast.error(response.data.message || 'Failed to reject shop');
      }
    } catch (error) {
      console.error('Error rejecting shop:', error);
      toast.error('Failed to reject shop');
    } finally {
      setProcessingAction(null);
    }
  };

  const filteredShops = shops.filter(shop =>
    shop.storeName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    shop.ownerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    shop.city?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getOwnerName = (shop) => shop.ownerName || '—';
  const getPhone = (shop) => shop.phone || '—';
  const getEmail = (shop) => shop.email || '—';

  const getShopImage = (shop) =>
    shop.shopImage ||
    shop.imageUrl ||
    shop.image ||
    shop.imagePath ||
    null;

  const getRowColor = (index) =>
    index % 2 === 0
      ? 'bg-white hover:bg-yellow-50 transition'
      : 'bg-gray-50 hover:bg-yellow-50 transition';

  const isProcessing = (shopId) => processingAction?.id === shopId;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">

        {/* ===== Header ===== */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              🏪 Pending Grocery Shops
            </h1>
            <p className="text-gray-500 mt-2">
              Review and manage new grocery shop registrations
            </p>
          </div>
          <div className="mt-4 md:mt-0 bg-yellow-100 px-6 py-4 rounded-xl shadow-sm">
            <p className="text-sm text-gray-600">Pending Requests</p>
            <h2 className="text-3xl font-bold text-yellow-700">
              {filteredShops.length}
            </h2>
          </div>
        </div>

        {/* ===== Search Bar ===== */}
        <div className="mb-6">
          <input
            type="text"
            placeholder="🔍 Search shop name, owner name or city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="
              w-full md:w-96
              px-5 py-3
              rounded-xl
              border border-gray-300
              shadow-sm
              focus:outline-none
              focus:ring-2
              focus:ring-yellow-500
              focus:border-yellow-500
              transition
              bg-white
            "
          />
        </div>

        {/* ===== Desktop Table ===== */}
        <div className="hidden md:block bg-white rounded-2xl shadow-xl overflow-hidden">
          {loading ? (
            <div className="py-20 text-center text-gray-500">Loading...</div>
          ) : filteredShops.length === 0 ? (
            <div className="py-20 text-center">
              <div className="text-6xl">✅</div>
              <h2 className="text-xl font-semibold mt-4 text-gray-700">
                {searchTerm ? 'No matching shops found' : 'No Pending Shops'}
              </h2>
              <p className="text-gray-500">
                {searchTerm ? 'Try a different search term' : 'All grocery shops are reviewed.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white">
                  <tr>
                    {/* ✅ Split: Image + Shop Name columns */}
                    <th className="px-6 py-4 text-left text-sm font-semibold">Image</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold w-64">Shop Name</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Owner</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Contact</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Email</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Address</th>
                    <th className="px-6 py-4 text-center text-sm font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredShops.map((shop, index) => {
                    const processing = isProcessing(shop.id);
                    const isApproving = processing && processingAction?.action === 'approve';
                    const isRejecting = processing && processingAction?.action === 'reject';

                    return (
                      <tr key={shop.id} className={getRowColor(index)}>
                        {/* ✅ Image Column */}
                        <td className="px-6 py-4">
                          <ShopAvatar
                            shop={shop}
                            image={getShopImage(shop)}
                            size="md"
                          />
                        </td>

                        {/* ✅ Shop Name Column */}
                        <td className="px-6 py-4 w-64">
                          <div>
                            <p className="font-semibold text-gray-800 whitespace-nowrap">
                              {shop.storeName || '—'}
                            </p>
                            <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                              Pending
                            </span>
                          </div>
                        </td>

                        {/* Owner */}
                        <td className="px-6 py-4 text-gray-700">{getOwnerName(shop)}</td>

                        {/* Contact */}
                        <td className="px-6 py-4 text-gray-700">
                          <span className="flex items-center gap-1">📞 {getPhone(shop)}</span>
                        </td>

                        {/* Email */}
                        <td className="px-6 py-4 text-gray-700 max-w-xs truncate" title={getEmail(shop)}>
                          {getEmail(shop)}
                        </td>

                        {/* Address */}
                        <td className="px-6 py-4 text-gray-700">
                          <div>
                            <p>{shop.address || '—'}</p>
                            {shop.area && shop.city && (
                              <p className="text-xs text-gray-500">{shop.area}, {shop.city}</p>
                            )}
                            {shop.pincode && <p className="text-xs text-gray-500">PIN: {shop.pincode}</p>}
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 text-center">
                          <div className="flex flex-wrap gap-2 justify-center">
                            <button
                              onClick={() => approveShop(shop.id)}
                              disabled={processing}
                              className="
                                bg-green-600 hover:bg-green-700 text-white
                                px-4 py-2 rounded-lg shadow transition
                                disabled:opacity-50 disabled:cursor-not-allowed
                                text-sm font-medium flex items-center gap-1
                              "
                            >
                              {isApproving ? (
                                <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                              ) : '✅'}
                              {isApproving ? 'Approving...' : 'Approve'}
                            </button>
                            <button
                              onClick={() => rejectShop(shop.id)}
                              disabled={processing}
                              className="
                                bg-red-600 hover:bg-red-700 text-white
                                px-4 py-2 rounded-lg shadow transition
                                disabled:opacity-50 disabled:cursor-not-allowed
                                text-sm font-medium flex items-center gap-1
                              "
                            >
                              {isRejecting ? (
                                <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                              ) : '❌'}
                              {isRejecting ? 'Rejecting...' : 'Reject'}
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

        {/* ===== Mobile Card Layout ===== */}
        <div className="md:hidden space-y-4">
          {loading ? (
            <div className="py-20 text-center text-gray-500">Loading...</div>
          ) : filteredShops.length === 0 ? (
            <div className="py-20 text-center">
              <div className="text-6xl">✅</div>
              <h2 className="text-xl font-semibold mt-4 text-gray-700">
                {searchTerm ? 'No matching shops found' : 'No Pending Shops'}
              </h2>
              <p className="text-gray-500">
                {searchTerm ? 'Try a different search term' : 'All grocery shops are reviewed.'}
              </p>
            </div>
          ) : (
            filteredShops.map((shop) => {
              const processing = isProcessing(shop.id);
              const isApproving = processing && processingAction?.action === 'approve';
              const isRejecting = processing && processingAction?.action === 'reject';

              return (
                <div key={shop.id} className="bg-white rounded-2xl shadow-lg p-5 border border-gray-100">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <ShopAvatar shop={shop} image={getShopImage(shop)} size="lg" />
                      <div>
                        <h3 className="font-bold text-gray-900 text-lg whitespace-nowrap">
                          {shop.storeName}
                        </h3>
                        <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                          Pending
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-1 text-sm">
                    <span className="text-gray-500">Owner</span>
                    <span className="text-gray-800 font-medium">{getOwnerName(shop)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-sm">
                    <span className="text-gray-500">📞 Contact</span>
                    <span className="text-gray-800">{getPhone(shop)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-sm">
                    <span className="text-gray-500">📧 Email</span>
                    <span className="text-gray-800 truncate" title={getEmail(shop)}>{getEmail(shop)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-sm">
                    <span className="text-gray-500">📍 Address</span>
                    <div className="text-gray-800">
                      <p>{shop.address || '—'}</p>
                      {shop.area && shop.city && (
                        <p className="text-xs text-gray-500">{shop.area}, {shop.city}</p>
                      )}
                      {shop.pincode && <p className="text-xs text-gray-500">PIN: {shop.pincode}</p>}
                    </div>
                  </div>
                  <div className="mt-4 flex gap-3">
                    <button
                      onClick={() => approveShop(shop.id)}
                      disabled={processing}
                      className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white px-4 py-2.5 rounded-lg text-sm font-medium flex items-center justify-center gap-1 transition"
                    >
                      {isApproving ? (
                        <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      ) : '✅'}
                      {isApproving ? 'Approving...' : 'Approve'}
                    </button>
                    <button
                      onClick={() => rejectShop(shop.id)}
                      disabled={processing}
                      className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white px-4 py-2.5 rounded-lg text-sm font-medium flex items-center justify-center gap-1 transition"
                    >
                      {isRejecting ? (
                        <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                      ) : '❌'}
                      {isRejecting ? 'Rejecting...' : 'Reject'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

      </div>

      
    </div>
  );
};

export default AdminPendingShops;