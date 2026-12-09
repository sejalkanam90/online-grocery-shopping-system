// src/ShopComponent/ShopDashboard.jsx


import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';


// ========== CONSTANTS ==========
const PENDING_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED'];
const ORDERS_PER_PAGE = 5;

// ========== HELPERS ==========
const formatCurrency = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num)) {
    return '₹0.00';
  }
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const formatDate = (dateString) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const getStatusColor = (status) => {
  switch (status) {
    case 'DELIVERED':
      return 'bg-green-100 text-green-700';
    case 'PENDING':
    case 'CONFIRMED':
    case 'PROCESSING':
    case 'PACKED':
      return 'bg-yellow-100 text-yellow-700';
    case 'CANCELLED':
      return 'bg-red-100 text-red-700';
    default:
      return 'bg-gray-100 text-gray-700';
  }
};

// ========== COMPONENT ==========
const ShopDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [shop, setShop] = useState(null);
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    pendingOrders: 0,
  });
  const [orders, setOrders] = useState([]);

  // ---- Data fetching ----
  const fetchShopData = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Please login to view dashboard');
        setLoading(false);
        return;
      }

      // 1. Get shop details
      const shopResponse = await api.get('/shops/my-shop');
      const shopData = shopResponse.data?.data;
      setShop(shopData);

      if (!shopData?.id) {
        setError('No shop registered. Please create your shop first.');
        setLoading(false);
        return;
      }

      // 2. Parallel API calls for products & orders
      const [productsResponse, ordersResponse] = await Promise.all([
        api.get('/product/fetch/groceryShop-wise', {
          params: { groceryShopId: shopData.id },
        }),
        api.get(`/orders/store/${shopData.id}`),
      ]);

      const productsList = productsResponse.data?.data || [];
      const ordersList = ordersResponse.data?.data || [];

      // Calculate stats
      const totalProducts = productsList.length;
      const totalOrders = ordersList.length;

      // Pending orders (multiple statuses)
      const pendingOrders = ordersList.filter((order) =>
        PENDING_STATUSES.includes(order.orderStatus)
      ).length;

      // Revenue - exclude cancelled orders if needed (business decision)
      const revenueOrders = ordersList.filter(
        (order) => order.orderStatus !== 'CANCELLED'
      );
      const totalRevenue = revenueOrders.reduce(
        (sum, order) => sum + Number(order.finalAmount || 0),
        0
      );

      // Recent orders (sorted by createdAt desc, take latest 5)
      const sortedOrders = [...ordersList]
        .filter((o) => o.createdAt)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, ORDERS_PER_PAGE);

      setOrders(sortedOrders);
      setStats({
        totalProducts,
        totalOrders,
        pendingOrders,
        totalRevenue,
      });
    } catch (err) {
      console.error('Dashboard fetch error:', err);
      // 🔥 401 & 403 both handled
      if (err.response?.status === 401 || err.response?.status === 403) {
        localStorage.clear();
        window.location.href = '/login';
        return;
      }
      setError('Unable to load dashboard. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  // ---- AbortController (cleanup on unmount) ----
  useEffect(() => {
    let isMounted = true;
    const abortController = new AbortController();

    const load = async () => {
      try {
        await fetchShopData();
      } catch (error) {
        if (!abortController.signal.aborted && isMounted) {
          console.error('Load error:', error);
        }
      }
    };

    load();

    return () => {
      isMounted = false;
      abortController.abort();
    };
  }, [fetchShopData]);

  // ---- Memoized stat cards & quick actions ----
  const statCards = useMemo(
    () => [
      {
        title: 'Total Products',
        value: stats.totalProducts,
        icon: '📦',
        color: 'bg-blue-500',
      },
      {
        title: 'Total Orders',
        value: stats.totalOrders,
        icon: '📋',
        color: 'bg-green-500',
      },
      {
        title: 'Pending Orders',
        value: stats.pendingOrders,
        icon: '⏳',
        color: 'bg-yellow-500',
      },
      {
        title: 'Total Revenue',
        value: formatCurrency(stats.totalRevenue),
        icon: '💰',
        color: 'bg-purple-500',
      },
    ],
    [stats]
  );

  const quickActions = useMemo(
    () => [
      { title: 'Add Product', link: '/shop/products/add', icon: '➕', color: 'bg-green-100' },
      { title: 'Manage Products', link: '/shop/products', icon: '📦', color: 'bg-blue-100' },
      { title: 'View Orders', link: '/shop/orders', icon: '📋', color: 'bg-yellow-100' },
      { title: 'Manage Categories', link: '/shop/categories', icon: '📁', color: 'bg-purple-100' },
    ],
    []
  );

  // ---- Loading state ----
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div
          className="flex justify-center items-center h-64"
          role="status"
          aria-label="Loading dashboard"
        >
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-green-600 border-t-transparent"></div>
        </div>
       
      </div>
    );
  }

  // ---- Error / No Shop state ----
  if (error || !shop) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 py-16">
          <div className="bg-white rounded-xl shadow-md p-8 text-center max-w-lg mx-auto">
            {error === 'No shop registered. Please create your shop first.' ? (
              <>
                <span className="text-6xl block mb-4">🏪</span>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">No Shop Found</h2>
                <p className="text-gray-600 mb-6">Register your grocery shop to start selling.</p>
                <Link
                  to="/shop/add"
                  className="inline-block bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 transition"
                >
                  Register Shop
                </Link>
              </>
            ) : (
              <>
                <span className="text-5xl block mb-4">⚠️</span>
                <h2 className="text-xl font-bold text-red-600 mb-2">Something went wrong</h2>
                <p className="text-gray-600 mb-6">{error}</p>
                <button
                  onClick={fetchShopData}
                  disabled={loading}
                  className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  🔄 Retry
                </button>
              </>
            )}
          </div>
        </div>
       
      </div>
    );
  }

  // ---- Main dashboard ----
  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* HEADER with Refresh */}
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 bg-green-600 rounded-xl flex items-center justify-center">
              <span className="text-2xl">🏪</span>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Welcome, {shop?.ownerName || 'Shop Owner'}!
              </h1>
              <p className="text-gray-500 text-sm">
                {shop?.storeName} • {shop?.city || 'Location not set'}
              </p>
            </div>
          </div>
          <button
            onClick={fetchShopData}
            disabled={loading}
            className="bg-white hover:bg-gray-50 px-4 py-2 rounded-lg shadow-sm border border-gray-200 text-sm font-medium transition flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Refresh dashboard"
          >
            🔄 Refresh
          </button>
        </div>

        {/* STAT CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((card) => (
            <div
              key={card.title}
              className="bg-white rounded-xl shadow-md p-5 hover:shadow-lg transition"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{card.title}</p>
                <span className={`h-8 w-8 ${card.color} rounded-full flex items-center justify-center text-white text-sm`}>
                  {card.icon}
                </span>
              </div>
              <p className="text-2xl font-bold mt-2">{card.value}</p>
            </div>
          ))}
        </div>

        {/* QUICK ACTIONS */}
        <div className="mb-8">
          <h2 className="text-xl font-bold mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {quickActions.map((action) => (
              <Link
                key={action.link}
                to={action.link}
                className="bg-white p-4 rounded-xl text-center shadow-sm hover:shadow-md transition"
              >
                <div
                  className={`h-12 w-12 ${action.color} rounded-full flex items-center justify-center mx-auto mb-2`}
                >
                  <span className="text-xl">{action.icon}</span>
                </div>
                <p className="text-sm font-medium">{action.title}</p>
              </Link>
            ))}
          </div>
        </div>

        {/* RECENT ORDERS */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="bg-green-600 text-white px-6 py-3 font-semibold flex items-center justify-between">
            <span>Recent Orders</span>
            <Link to="/shop/orders" className="text-sm font-normal hover:underline">
              View All →
            </Link>
          </div>

          <div className="p-6">
            {orders.length === 0 ? (
              <p role="status" className="text-center text-gray-500 py-4">
                No orders yet
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="p-3 text-left">Order ID</th>
                      <th className="p-3 text-left">Customer</th>
                      <th className="p-3 text-left">Amount</th>
                      <th className="p-3 text-left">Status</th>
                      <th className="p-3 text-left">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id} className="border-b hover:bg-gray-50">
                        <td className="p-3 text-blue-600 font-mono text-xs">
                          #{order.orderNumber || order.id}
                        </td>
                        <td className="p-3">
                          {order.customerName || order.user?.name || 'Customer'}
                        </td>
                        <td className="p-3 font-semibold">
                          {formatCurrency(order.finalAmount)}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                              order.orderStatus
                            )}`}
                          >
                            {order.orderStatus || 'PENDING'}
                          </span>
                        </td>
                        <td className="p-3 text-gray-500">
                          {formatDate(order.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

     
    </div>
  );
};

export default ShopDashboard;