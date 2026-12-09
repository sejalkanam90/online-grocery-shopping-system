// src/DeliveryComponent/DeliveryDashboard.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Star,
  Calendar,
  Truck,
  TrendingUp,
  Clock,
  MapPin,
  ChevronRight,
  User,
  IndianRupee,
  RefreshCw
} from 'lucide-react';
import { FaStar, FaStarHalfAlt, FaRegStar } from 'react-icons/fa';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';


const DeliveryDashboard = () => {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [assignedOrders, setAssignedOrders] = useState([]);
  const [completedOrders, setCompletedOrders] = useState([]);
  const [stats, setStats] = useState({
    todayDeliveries: 0,
    weekDeliveries: 0,
    totalDeliveries: 0,
    pendingDeliveries: 0,
    rating: 0,
    totalRatings: 0,
    ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('assigned');
  const [lastRefreshed, setLastRefreshed] = useState(null);

  const fetchDashboardData = useCallback(async (userId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await api.get(`/orders/delivery/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data?.success) {
        const allOrders = response.data.data || [];

        let assigned = allOrders.filter(
          (o) => o.orderStatus !== 'DELIVERED' && o.orderStatus !== 'CANCELLED'
        );
        let completed = allOrders.filter((o) => o.orderStatus === 'DELIVERED');

        assigned.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        completed.sort((a, b) =>
          new Date(b.deliveredAt || b.createdAt) - new Date(a.deliveredAt || a.createdAt)
        );

        setAssignedOrders(assigned);
        setCompletedOrders(completed);

        const today = new Date().toDateString();
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);

        const todayOrders = completed.filter((o) => {
          if (!o.deliveredAt) return false;
          return new Date(o.deliveredAt).toDateString() === today;
        });

        const weekOrders = completed.filter((o) => {
          if (!o.deliveredAt) return false;
          return new Date(o.deliveredAt) >= weekAgo;
        });

        let totalRating = 0;
        let ratedOrdersCount = 0;
        let ratingDist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

        completed.forEach((order) => {
          if (order.deliveryRating && order.deliveryRating > 0) {
            totalRating += order.deliveryRating;
            ratedOrdersCount++;
            const roundedRating = Math.round(order.deliveryRating);
            if (ratingDist[roundedRating]) ratingDist[roundedRating]++;
          }
        });

        const averageRating = ratedOrdersCount > 0 ? (totalRating / ratedOrdersCount) : 0;

        setStats({
          todayDeliveries: todayOrders.length,
          weekDeliveries: weekOrders.length,
          totalDeliveries: completed.length,
          pendingDeliveries: assigned.length,
          rating: averageRating,
          totalRatings: ratedOrdersCount,
          ratingDistribution: ratingDist
        });

        setLastRefreshed(new Date());
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to load dashboard');
      setAssignedOrders([]);
      setCompletedOrders([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    setUser(userData);
    if (userData?.id) {
      fetchDashboardData(userData.id);
    } else {
      setLoading(false);
    }
  }, [fetchDashboardData]);

  // Auto-refresh on window focus
  useEffect(() => {
    const handleFocus = () => {
      if (user?.id && !refreshing) {
        fetchDashboardData(user.id);
      }
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [user, fetchDashboardData, refreshing]);

  // Polling every 60 seconds
  useEffect(() => {
    if (!user?.id) return;

    const interval = setInterval(() => {
      if (!refreshing) {
        fetchDashboardData(user.id);
      }
    }, 60000);

    return () => clearInterval(interval);
  }, [user, fetchDashboardData, refreshing]);

  const getStatusBadge = (status) => {
    const statusMap = {
      'ASSIGNED': { label: 'Assigned', bg: 'bg-yellow-100', text: 'text-yellow-700', icon: '📦' },
      'OUT_FOR_DELIVERY': { label: 'Out for Delivery', bg: 'bg-blue-100', text: 'text-blue-700', icon: '🚚' },
      'DELIVERED': { label: 'Delivered', bg: 'bg-green-100', text: 'text-green-700', icon: '✅' },
    };
    const s = status?.toUpperCase() || '';
    const config = statusMap[s] || { label: status || 'Unknown', bg: 'bg-gray-100', text: 'text-gray-700', icon: '' };
    return (
      <span className={`px-3 py-1 rounded-full ${config.bg} ${config.text} text-xs font-semibold inline-flex items-center gap-1`}>
        {config.icon} {config.label}
      </span>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    const date = new Date(dateString);
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderExactStars = (rating) => {
    const fullStars = Math.floor(rating);
    const hasHalfStar = (rating % 1) >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

    return (
      <span className="flex items-center gap-0.5">
        {[...Array(fullStars)].map((_, i) => (
          <FaStar key={`full-${i}`} className="w-3.5 h-3.5 text-yellow-400" />
        ))}
        {hasHalfStar && <FaStarHalfAlt key="half" className="w-3.5 h-3.5 text-yellow-400" />}
        {[...Array(emptyStars)].map((_, i) => (
          <FaRegStar key={`empty-${i}`} className="w-3.5 h-3.5 text-gray-300" />
        ))}
      </span>
    );
  };

  const handleOrderClick = (orderId) => {
    navigate(`/delivery/orders/${orderId}`);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const isNewOrder = (createdAt) => {
    if (!createdAt) return false;
    const now = new Date();
    const created = new Date(createdAt);
    const diffMinutes = (now - created) / (1000 * 60);
    return diffMinutes <= 30;
  };

  const handleRefresh = async () => {
    if (!user?.id || refreshing) return;
    setRefreshing(true);
    try {
      await fetchDashboardData(user.id);
      toast.success('Dashboard refreshed');
    } catch {
      // error handled inside fetchDashboardData
    } finally {
      setRefreshing(false);
    }
  };

  const getAddress = (order) => {
    return order.address || order.deliveryAddress || order.shippingAddress || '';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="flex flex-col justify-center items-center h-[70vh]">
          <div className="relative">
            <div className="h-16 w-16 rounded-full border-4 border-emerald-600 border-t-transparent animate-spin"></div>
            <Truck className="absolute inset-0 m-auto h-6 w-6 text-emerald-600 animate-pulse" />
          </div>
          <p className="mt-4 text-gray-600 font-medium">Loading dashboard...</p>
        </div>
        {/* ❌ Footer not rendered here – it's global */}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 py-6">

        {/* Hero Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-green-500 rounded-2xl p-6 text-white shadow-xl mb-8">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="text-emerald-100 text-sm font-medium">
                {getGreeting()} 👋
              </p>
              <h1 className="text-3xl font-bold mt-1">
                {user?.name?.split(' ')[0] || 'Delivery Partner'}
              </h1>
              <div className="flex items-center gap-4 mt-2 text-sm text-emerald-100 flex-wrap">
                <span className="flex items-center gap-1">
                  <Calendar size={16} /> {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                </span>
                <span className="flex items-center gap-1">
                  <Truck size={16} /> {assignedOrders.length} Assigned
                </span>
                <span className="bg-white/20 backdrop-blur-md rounded-full px-3 py-1 flex items-center gap-1 text-sm">
                  <Star size={14} className="fill-yellow-300 text-yellow-300" />
                  {stats.totalRatings > 0 ? stats.rating.toFixed(1) : '—'}
                </span>
              </div>
            </div>
            <div className="bg-white/20 p-4 rounded-full">
              <Truck className="w-14 h-14 text-white" />
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl p-4 text-white shadow-md hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
            <p className="text-emerald-100 text-sm flex items-center gap-1"><Calendar size={16} /> Today</p>
            <h2 className="text-3xl font-bold mt-1">{stats.todayDeliveries}</h2>
          </div>

          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-4 text-white shadow-md hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
            <p className="text-blue-100 text-sm flex items-center gap-1"><TrendingUp size={16} /> This Week</p>
            <h2 className="text-3xl font-bold mt-1">{stats.weekDeliveries}</h2>
          </div>

          <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-4 text-white shadow-md hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
            <p className="text-purple-100 text-sm flex items-center gap-1"><Clock size={16} /> Pending</p>
            <h2 className="text-3xl font-bold mt-1">{stats.pendingDeliveries}</h2>
          </div>

          <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl p-4 text-white shadow-md hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
            <p className="text-amber-100 text-sm flex items-center gap-1"><Truck size={16} /> Completed</p>
            <h2 className="text-3xl font-bold mt-1">{stats.totalDeliveries}</h2>
          </div>

          <div className="bg-gradient-to-br from-rose-500 to-rose-600 rounded-xl p-4 text-white shadow-md hover:-translate-y-1 hover:shadow-xl transition-all duration-300">
            <p className="text-rose-100 text-sm flex items-center gap-1"><Star size={16} /> Rating</p>
            <div className="flex items-center gap-2 mt-1">
              {stats.totalRatings > 0 ? (
                <>
                  <span className="text-xl font-bold">{stats.rating.toFixed(1)}</span>
                  <span className="text-xs opacity-80">({stats.totalRatings} ratings)</span>
                </>
              ) : (
                <span className="text-lg">—</span>
              )}
            </div>
          </div>
        </div>

        {/* Orders Section */}
        <div className="bg-white rounded-3xl shadow-md overflow-hidden hover:shadow-xl transition-shadow duration-300">

          <div className="flex border-b bg-gray-50/50 p-2 gap-2">
            <button
              onClick={() => setActiveTab('assigned')}
              className={`flex-1 py-2.5 px-4 rounded-xl font-semibold transition-all duration-200 ${
                activeTab === 'assigned'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-200'
              }`}
            >
              📋 Assigned ({assignedOrders.length})
            </button>
            <button
              onClick={() => setActiveTab('completed')}
              className={`flex-1 py-2.5 px-4 rounded-xl font-semibold transition-all duration-200 ${
                activeTab === 'completed'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-200'
              }`}
            >
              ✅ Completed ({completedOrders.length})
            </button>
          </div>

          <div className="p-5">
            {activeTab === 'assigned' && assignedOrders.length === 0 && (
              <div className="text-center py-16">
                <div className="text-6xl mb-3">📭</div>
                <p className="text-gray-500 text-lg font-medium">You're all caught up!</p>
                <p className="text-gray-400 text-sm mt-1">No deliveries assigned yet.</p>
                <button
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200 transition disabled:opacity-50"
                >
                  <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
                  {refreshing ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>
            )}

            {activeTab === 'completed' && completedOrders.length === 0 && (
              <div className="text-center py-16">
                <div className="text-6xl mb-3">🎯</div>
                <p className="text-gray-500 text-lg font-medium">No deliveries completed</p>
                <p className="text-gray-400 text-sm mt-1">Your completed orders will appear here.</p>
              </div>
            )}

            {activeTab === 'assigned' && (
              <div className="space-y-4">
                {assignedOrders.map((order) => {
                  const isNew = isNewOrder(order.createdAt);
                  const address = getAddress(order);
                  return (
                    <div
                      key={order.id}
                      onClick={() => handleOrderClick(order.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleOrderClick(order.id);
                      }}
                      role="button"
                      tabIndex={0}
                      className="border rounded-2xl p-5 cursor-pointer hover:shadow-xl hover:scale-[1.01] transition-all duration-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
                    >
                      <div className="flex justify-between flex-wrap gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 flex-wrap">
                            <p className="text-sm text-gray-400 font-mono">#{order.orderNumber || order.id}</p>
                            {getStatusBadge(order.orderStatus)}
                            {isNew && (
                              <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-semibold">
                                🆕 New
                              </span>
                            )}
                          </div>
                          <h3 className="font-bold text-lg mt-1">{order.groceryShop || order.shop?.storeName || 'Shop'}</h3>
                          <p className="text-gray-500 text-sm mt-1 flex items-center gap-1">
                            <User size={14} /> {order.customer || order.user?.name || 'Customer'}
                          </p>
                          {address && (
                            <p className="text-gray-400 text-xs mt-1 flex items-center gap-1">
                              <MapPin size={12} />
                              {address.length > 40 ? `${address.substring(0, 40)}...` : address}
                            </p>
                          )}
                          {order.finalAmount != null && (
                            <p className="text-emerald-600 font-bold mt-2 flex items-center gap-1">
                              <IndianRupee size={14} />
                              {order.finalAmount?.toFixed ? order.finalAmount.toFixed(2) : order.finalAmount}
                            </p>
                          )}
                        </div>
                        <div className="text-right flex flex-col items-end justify-between">
                          <p className="text-xs text-gray-500">{formatDate(order.createdAt)}</p>
                          <ChevronRight className="mt-2 text-gray-400" size={20} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'completed' && (
              <div className="space-y-4">
                {completedOrders.map((order) => {
                  const address = getAddress(order);
                  return (
                    <div
                      key={order.id}
                      onClick={() => handleOrderClick(order.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleOrderClick(order.id);
                      }}
                      role="button"
                      tabIndex={0}
                      className="border rounded-2xl p-5 bg-gray-50 hover:shadow-xl hover:scale-[1.01] transition-all duration-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
                    >
                      <div className="flex justify-between flex-wrap gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 flex-wrap">
                            <p className="text-sm text-gray-400 font-mono">#{order.orderNumber || order.id}</p>
                            {getStatusBadge(order.orderStatus)}
                          </div>
                          <h3 className="font-bold text-lg mt-1">{order.groceryShop || order.shop?.storeName || 'Shop'}</h3>
                          <p className="text-gray-500 text-sm mt-1 flex items-center gap-1">
                            <User size={14} /> {order.customer || order.user?.name || 'Customer'}
                          </p>
                          {order.finalAmount != null && (
                            <p className="text-emerald-600 font-bold mt-2 flex items-center gap-1">
                              <IndianRupee size={14} />
                              {order.finalAmount?.toFixed ? order.finalAmount.toFixed(2) : order.finalAmount}
                            </p>
                          )}
                          {order.deliveryRating && order.deliveryRating > 0 && (
                            <div className="flex items-center gap-2 mt-2 flex-wrap">
                              {renderExactStars(order.deliveryRating)}
                              <span className="text-xs font-medium text-amber-600">
                                {order.deliveryRating.toFixed(1)}
                              </span>
                              {order.deliveryComment && (
                                <span className="text-xs text-gray-500 ml-2 flex items-center gap-1">
                                  💬 {order.deliveryComment.length > 30
                                    ? `${order.deliveryComment.slice(0, 30)}...`
                                    : order.deliveryComment}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="text-right flex flex-col items-end justify-between">
                          <p className="text-xs text-gray-500">{formatDate(order.deliveredAt || order.createdAt)}</p>
                          <ChevronRight className="mt-2 text-gray-400" size={20} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {lastRefreshed && (
          <p className="text-xs text-gray-400 text-center mt-4">
            Last updated: {lastRefreshed.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
          </p>
        )}
      </div>

 
    </div>
  );
};

export default DeliveryDashboard;