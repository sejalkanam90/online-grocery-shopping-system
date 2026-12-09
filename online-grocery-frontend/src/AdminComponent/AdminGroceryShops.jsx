// src/AdminComponent/AdminGroceryShops.jsx
// ✅ API endpoints fixed: /admin/stores, /admin/stores/{id}/approve, /admin/stores/{id}/reject
// ✅ Footer removed – globally rendered from App.jsx

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';
// ❌ import Footer removed

const AdminGroceryShops = () => {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    fetchShops();
  }, []);

  // ===== Fetch all shops (fixed endpoint) =====
  const fetchShops = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      // ✅ Changed from /admin/shops to /admin/stores
      const response = await api.get('/admin/stores', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setShops(response.data.data || []);
      } else {
        toast.error(response.data.message || 'Failed to fetch shops');
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to fetch shops');
    } finally {
      setLoading(false);
    }
  };

  // ===== Approve / Reject Shop (fixed endpoints) =====
  const updateShopStatus = async (shopId, status) => {
    setProcessingId(shopId);

    try {
      const token = localStorage.getItem('token');
      // ✅ Changed endpoints
      const endpoint =
        status === 'APPROVED'
          ? `/admin/stores/${shopId}/approve`
          : `/admin/stores/${shopId}/reject`;

      const response = await api.put(endpoint, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        toast.success(`Shop ${status.toLowerCase()} successfully`);

        // ✅ Optimized update
        setShops(prev =>
          prev.map(shop =>
            shop.id === shopId
              ? { ...shop, approvalStatus: status }
              : shop
          )
        );
      } else {
        toast.error(response.data.message || 'Action failed');
      }
    } catch (error) {
      console.error(error);
      toast.error('Request failed');
    } finally {
      setProcessingId(null);
    }
  };

  // ===== Filter shops =====
  const getFilteredShops = () => {
    if (activeTab === 'approved')
      return shops.filter(s => s.approvalStatus === 'APPROVED');
    if (activeTab === 'pending')
      return shops.filter(s => s.approvalStatus === 'PENDING');
    if (activeTab === 'rejected')
      return shops.filter(s => s.approvalStatus === 'REJECTED');
    return shops;
  };

  // ===== Status Badge =====
  const getStatusBadge = (status) => {
    const styles = {
      APPROVED: 'bg-green-100 text-green-700',
      PENDING: 'bg-yellow-100 text-yellow-700',
      REJECTED: 'bg-red-100 text-red-700',
    };
    const labels = {
      APPROVED: '✅ Approved',
      PENDING: '⏳ Pending',
      REJECTED: '❌ Rejected',
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${styles[status] || 'bg-gray-100 text-gray-700'}`}>
        {labels[status] || status}
      </span>
    );
  };

  const filteredShops = getFilteredShops();

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="py-10 px-6">
        <div className="max-w-7xl mx-auto">

          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-800">🏪 Grocery Shops</h1>
            <p className="text-gray-500 mt-1">Manage all registered shops and their approval status</p>
          </div>

          {/* Tabs */}
          <div className="flex gap-4 mb-6 flex-wrap">
            {['all', 'pending', 'approved', 'rejected'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-5 py-2 rounded-lg font-medium transition ${
                  activeTab === tab
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                {tab !== 'all' && (
                  <span className="ml-2 bg-white/20 px-2 py-0.5 rounded-full text-xs">
                    {
                      shops.filter(
                        s => s.approvalStatus?.toLowerCase() === tab
                      ).length
                    }
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Table Card */}
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">

            {loading ? (
              <div className="p-12 text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-500">Loading shops...</p>
              </div>
            ) : filteredShops.length === 0 ? (
              <div className="p-12 text-center">
                <div className="text-5xl mb-4">🛒</div>
                <h3 className="text-xl font-semibold text-gray-700">No shops found</h3>
                <p className="text-gray-500 mt-2">There are no shops matching the current filter.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gradient-to-r from-blue-600 to-indigo-600">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">
                        Shop
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">
                        Owner
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">
                        Email
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">
                        Phone
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">
                        City
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-4 text-center text-xs font-semibold text-white uppercase tracking-wider">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {filteredShops.map(shop => (
                      <tr key={shop.id} className="hover:bg-gray-50 transition duration-150">
                        {/* Shop Name */}
                        <td className="px-6 py-4 font-semibold text-gray-800">
                          {shop.storeName || '—'}
                        </td>

                        {/* Owner Name */}
                        <td className="px-6 py-4 text-gray-700">
                          {shop.ownerName || '—'}
                        </td>

                        {/* Email */}
                        <td className="px-6 py-4 text-sm text-gray-700">
                          {shop.email || '—'}
                        </td>

                        {/* Phone */}
                        <td className="px-6 py-4 text-sm text-gray-700">
                          {shop.phone || '—'}
                        </td>

                        {/* City */}
                        <td className="px-6 py-4 text-gray-700">
                          {shop.city || '—'}
                        </td>

                        {/* Status */}
                        <td className="px-6 py-4">
                          {getStatusBadge(shop.approvalStatus)}
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 text-center">
                          {shop.approvalStatus === 'PENDING' && (
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => updateShopStatus(shop.id, 'APPROVED')}
                                disabled={processingId === shop.id}
                                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                              >
                                {processingId === shop.id ? '...' : '✅ Approve'}
                              </button>
                              <button
                                onClick={() => updateShopStatus(shop.id, 'REJECTED')}
                                disabled={processingId === shop.id}
                                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                              >
                                {processingId === shop.id ? '...' : '❌ Reject'}
                              </button>
                            </div>
                          )}

                          {shop.approvalStatus === 'APPROVED' && (
                            <Link
                              to={`/admin/shops/${shop.id}`}
                              className="text-blue-600 hover:underline font-medium"
                            >
                              View Details →
                            </Link>
                          )}

                          {shop.approvalStatus === 'REJECTED' && (
                            <span className="text-gray-400 text-sm">No actions</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Footer stats */}
          <div className="mt-6 text-sm text-gray-500 flex justify-between flex-wrap gap-2">
            <span>Total shops: {shops.length}</span>
            <span>Pending: {shops.filter(s => s.approvalStatus === 'PENDING').length}</span>
            <span>Approved: {shops.filter(s => s.approvalStatus === 'APPROVED').length}</span>
            <span>Rejected: {shops.filter(s => s.approvalStatus === 'REJECTED').length}</span>
          </div>

        </div>
      </div>

    
    </div>
  );
};

export default AdminGroceryShops;