// src/AdminComponent/AdminShopDetails.jsx

import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';


const AdminShopDetails = () => {
  const { id } = useParams();
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchShopDetails();
  }, [id]);

  const fetchShopDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await api.get(`/admin/shop/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setShop(response.data.data);
      } else {
        setError(response.data.message || 'Failed to fetch shop details');
        toast.error(response.data.message || 'Failed to fetch shop details');
      }
    } catch (error) {
      console.error('Error fetching shop details:', error);
      setError(error.response?.data?.message || 'Failed to load shop details');
      toast.error(error.response?.data?.message || 'Failed to load shop details');
    } finally {
      setLoading(false);
    }
  };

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
        {labels[status] || status || 'Unknown'}
      </span>
    );
  };

  // Format time helper
  const formatTime = (time) => {
    if (!time) return '—';
    try {
      if (time.includes(':')) {
        const parts = time.split(':');
        return `${parts[0]}:${parts[1]}`;
      }
      return time;
    } catch {
      return time;
    }
  };

  // Loading State
  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="min-h-screen flex flex-col justify-center items-center bg-gray-50">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-500">Loading shop details...</p>
        </div>
        {/* ❌ Footer removed – it's global */}
      </div>
    );
  }

  // Error State
  if (error) {
    return (
      <div>
        <Navbar />
        <div className="min-h-screen flex justify-center items-center bg-gray-50">
          <div className="text-center bg-white p-8 rounded-2xl shadow-lg max-w-md">
            <div className="text-5xl mb-4">⚠️</div>
            <h2 className="text-2xl font-bold text-gray-700">Error Loading Shop</h2>
            <p className="text-gray-500 mt-2">{error}</p>
            <Link to="/admin/shops" className="inline-block mt-4 text-blue-600 hover:underline">
              ← Back to Shops
            </Link>
          </div>
        </div>
        {/* ❌ Footer removed – it's global */}
      </div>
    );
  }

  // No Shop Found
  if (!shop) {
    return (
      <div>
        <Navbar />
        <div className="min-h-screen flex justify-center items-center bg-gray-50">
          <div className="text-center bg-white p-8 rounded-2xl shadow-lg max-w-md">
            <div className="text-5xl mb-4">🔍</div>
            <h2 className="text-2xl font-bold text-gray-700">Shop Not Found</h2>
            <p className="text-gray-500 mt-2">The shop you're looking for doesn't exist or has been removed.</p>
            <Link to="/admin/shops" className="inline-block mt-4 text-blue-600 hover:underline">
              ← Back to Shops
            </Link>
          </div>
        </div>
        {/* ❌ Footer removed – it's global */}
      </div>
    );
  }

  // ✅ Main Content
  return (
    <div>
      <Navbar />

      <div className="min-h-screen bg-gray-50 py-10 px-6">
        <div className="max-w-5xl mx-auto">

          {/* Back Button */}
          <Link
            to="/admin/shops"
            className="inline-flex items-center text-blue-600 hover:underline mb-6 transition"
          >
            <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Shops
          </Link>

          {/* Main Card */}
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-8">
              <div className="flex items-start justify-between flex-wrap gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-white">🏪 {shop.storeName || 'Unnamed Shop'}</h1>
                  <p className="text-blue-100 mt-1 flex items-center gap-2">
                    <span>ID: #{shop.id}</span>
                    <span className="text-blue-300">•</span>
                    <span>{shop.city || 'City not set'}</span>
                  </p>
                </div>
                <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
                  {getStatusBadge(shop.approvalStatus)}
                </div>
              </div>
            </div>

            {/* Details Grid */}
            <div className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">

                {/* Shop Name */}
                <div className="col-span-1 md:col-span-2 border-b border-gray-100 pb-4">
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-1">Basic Information</h3>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-500">Shop Name</label>
                  <p className="mt-1 text-lg font-semibold text-gray-900">{shop.storeName || '—'}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-500">Owner Name</label>
                  <p className="mt-1 text-lg font-semibold text-gray-900">{shop.ownerName || '—'}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-500">Email</label>
                  <p className="mt-1 text-gray-800">{shop.email || '—'}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-500">Phone</label>
                  <p className="mt-1 text-gray-800">{shop.phone || '—'}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-500">GST Number</label>
                  <p className="mt-1 text-gray-800">{shop.gstNumber || '—'}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-500">Location Request</label>
                  <p className="mt-1">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${shop.locationRequest ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'}`}>
                      {shop.locationRequest ? '📌 Requested' : '✅ Approved'}
                    </span>
                  </p>
                </div>

                {/* Address Section */}
                <div className="col-span-1 md:col-span-2 border-b border-gray-100 pt-4 pb-4">
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-1">Address & Location</h3>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-500">Address</label>
                  <p className="mt-1 text-gray-800">{shop.address || '—'}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-500">Area</label>
                  <p className="mt-1 text-gray-800">{shop.area || '—'}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-500">City</label>
                  <p className="mt-1 text-gray-800">{shop.city || '—'}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-500">Pincode</label>
                  <p className="mt-1 text-gray-800">{shop.pincode || '—'}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-500">Coordinates</label>
                  <p className="mt-1 text-gray-800">
                    {shop.latitude && shop.longitude ? (
                      `${shop.latitude}, ${shop.longitude}`
                    ) : (
                      '—'
                    )}
                  </p>
                </div>

                {/* Timing Section */}
                <div className="col-span-1 md:col-span-2 border-b border-gray-100 pt-4 pb-4">
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-1">Business Hours</h3>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-500">Opening Time</label>
                  <p className="mt-1 text-gray-800">{formatTime(shop.openingTime)}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-500">Closing Time</label>
                  <p className="mt-1 text-gray-800">{formatTime(shop.closingTime)}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-500">Currently Open</label>
                  <p className="mt-1">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${shop.isOpen ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {shop.isOpen ? '🟢 Open' : '🔴 Closed'}
                    </span>
                  </p>
                </div>

                {/* Stats Section */}
                <div className="col-span-1 md:col-span-2 border-b border-gray-100 pt-4 pb-4">
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-1">Performance</h3>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-500">Rating</label>
                  <p className="mt-1 text-gray-800 text-lg">
                    {shop.rating ? `${shop.rating} ⭐` : 'No ratings yet'}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-500">Total Orders</label>
                  <p className="mt-1 text-gray-800 text-lg">{shop.totalOrders || 0}</p>
                </div>

                {/* Description Section */}
                <div className="col-span-1 md:col-span-2 border-b border-gray-100 pt-4 pb-4">
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-1">Description</h3>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-500">Shop Description</label>
                  <p className="mt-1 text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {shop.description || 'No description provided'}
                  </p>
                </div>

                {/* Timestamps */}
                <div className="col-span-1 md:col-span-2 pt-4 mt-4 border-t border-gray-100">
                  <div className="grid grid-cols-2 gap-4 text-sm text-gray-400">
                    <div>
                      <label className="block text-xs font-medium text-gray-400 uppercase tracking-wider">Created At</label>
                      <p className="mt-1 text-gray-600">{shop.createdAt ? new Date(shop.createdAt).toLocaleString() : '—'}</p>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-400 uppercase tracking-wider">Last Updated</label>
                      <p className="mt-1 text-gray-600">{shop.updatedAt ? new Date(shop.updatedAt).toLocaleString() : '—'}</p>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* Footer Actions */}
            <div className="bg-gray-50 px-8 py-4 border-t border-gray-100 flex justify-between items-center flex-wrap gap-4">
              <Link
                to="/admin/shops"
                className="text-gray-600 hover:text-gray-800 transition"
              >
                ← Back to All Shops
              </Link>
              <div className="flex gap-3">
                {shop.approvalStatus === 'PENDING' && (
                  <>
                    <button
                      onClick={() => {
                        toast.success('Approve functionality coming soon!');
                      }}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                    >
                      ✅ Approve
                    </button>
                    <button
                      onClick={() => {
                        toast.error('Reject functionality coming soon!');
                      }}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                    >
                      ❌ Reject
                    </button>
                  </>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>

     
    </div>
  );
};

export default AdminShopDetails;