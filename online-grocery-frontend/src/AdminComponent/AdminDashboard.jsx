// src/AdminComponent/AdminDashboard.jsx

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  memo,
} from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import axios from 'axios';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';

// ===== React Icons =====
import {
  FiHome,
  FiUsers,
  FiUser,
  FiTruck,
  FiPackage,
  FiShoppingCart,
  FiArrowRight,
  FiClock,
} from 'react-icons/fi';

// ================================
// CONSTANTS (outside component)
// ================================

const COLOR_MAP = Object.freeze({
  green: 'from-emerald-500 to-green-600',
  blue: 'from-blue-500 to-cyan-600',
  purple: 'from-purple-500 to-indigo-600',
  orange: 'from-orange-500 to-amber-600',
  emerald: 'from-emerald-600 to-teal-600',
});

const STATUS_COLORS = Object.freeze({
  PENDING: 'bg-yellow-100 text-yellow-800',
  CONFIRMED: 'bg-blue-100 text-blue-800',
  PROCESSING: 'bg-purple-100 text-purple-800',
  OUT_FOR_DELIVERY: 'bg-orange-100 text-orange-800',
  DELIVERED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-800',
  DEFAULT: 'bg-gray-100 text-gray-800',
});

// ================================
// HELPER FUNCTIONS (outside component)
// ================================

const formatDate = (dateString) => {
  if (!dateString) return '—';
  try {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
};

const formatStatus = (status) => {
  if (!status) return 'Pending';
  return status
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const getStatusBadge = (status) => {
  return STATUS_COLORS[status] || STATUS_COLORS.DEFAULT;
};

// ================================
// REUSABLE COMPONENTS (memoized)
// ================================

const DashboardCard = memo(
  ({ title, value, icon, text, color = 'green', onClick }) => {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`${title}: ${value}`}
        className="w-full text-left bg-white rounded-2xl p-6 shadow-md hover:shadow-2xl transition-all duration-300 border border-gray-100 group cursor-pointer hover:-translate-y-2"
      >
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm font-medium text-gray-500">{title}</p>
            <h2 className="text-4xl font-bold mt-2 text-gray-800 group-hover:scale-105 transition-transform duration-200">
              {value ?? 0}
            </h2>
            <p className="text-xs text-gray-400 mt-1">{text}</p>
          </div>
          <div
            className={`w-14 h-14 rounded-xl bg-gradient-to-br ${
              COLOR_MAP[color] || 'from-gray-500 to-gray-600'
            } flex items-center justify-center text-3xl text-white shadow-sm`}
          >
            {icon}
          </div>
        </div>
      </button>
    );
  }
);

const ActionCard = memo(({ icon, title, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={`Manage ${title}`}
    className="bg-white p-6 rounded-2xl shadow-md hover:shadow-2xl transition-all duration-300 border border-gray-100 flex flex-col items-center justify-center group hover:-translate-y-1 w-full"
  >
    <div className="text-4xl mb-2 text-emerald-600 group-hover:scale-110 transition-transform duration-200">
      {icon}
    </div>
    <p className="font-semibold text-gray-700">{title}</p>
    <p className="text-xs text-gray-400 mt-1">Click to manage</p>
  </button>
));

// ================================
// MAIN COMPONENT
// ================================

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    shops: 0,
    users: 0,
    deliveries: 0,
    orders: 0,
    customers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [recentOrders, setRecentOrders] = useState([]);
  const [currentTime, setCurrentTime] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const navigate = useNavigate();

  // ===== Memoized Navigation Callbacks =====
  const goToShops = useCallback(() => navigate('/admin/shops'), [navigate]);
  const goToUsers = useCallback(() => navigate('/admin/customers'), [navigate]);
  const goToOrders = useCallback(() => navigate('/admin/orders/all'), [navigate]);
  const goToDeliveries = useCallback(() => navigate('/admin/deliveries'), [navigate]);

  // ===== Date Formatter (memoized) =====
  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat('en-IN', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }),
    []
  );

  // ===== Clock & Real-time updates =====
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
      );
      setCurrentDate(dateFormatter.format(now));
    };

    updateClock();
    const interval = setInterval(updateClock, 60000);
    return () => clearInterval(interval);
  }, [dateFormatter]);

  // ===== Greeting – simple calculation (no useMemo needed) =====
  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? 'Good Morning'
      : hour < 17
      ? 'Good Afternoon'
      : 'Good Evening';

  // ===== Currency Formatter (memoized) =====
  const currencyFormatter = useMemo(
    () => new Intl.NumberFormat('en-IN'),
    []
  );

  const formatCurrency = useCallback(
    (amount) => currencyFormatter.format(Number(amount || 0)),
    [currencyFormatter]
  );

  // ===== Dashboard Data Fetch – with AbortController =====
  const fetchDashboardStats = useCallback(
    async (signal) => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          setLoading(false);
          navigate('/login', { replace: true });
          return;
        }

        const [shopsRes, usersRes, ordersRes] = await Promise.all([
          api.get('/shops', {
            headers: { Authorization: `Bearer ${token}` },
            signal,
          }),
          api.get('/users', {
            headers: { Authorization: `Bearer ${token}` },
            signal,
          }),
          api.get('/orders/all', {
            headers: { Authorization: `Bearer ${token}` },
            signal,
          }),
        ]);

        if (signal.aborted) {
          if (import.meta.env.DEV) {
            console.log('Request aborted after response');
          }
          return;
        }

        // ===== FIX 1, 2, 3: Correct data extraction =====
        // ✅ Shops: response.data is either array or object with 'data' key
        const shops =
          shopsRes.data?.data ||
          shopsRes.data ||
          [];

        // ✅ Users: same pattern
        const allUsers =
          usersRes.data?.data ||
          usersRes.data ||
          [];

        // ✅ Orders: /orders/all returns { data: { orders: [...], ... } }
        const allOrders =
          ordersRes.data?.data?.orders ||
          ordersRes.data?.orders ||
          [];

        // ===== FIX 4: Safe sorting =====
        const sortedOrders = Array.isArray(allOrders)
          ? [...allOrders].sort(
              (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
            )
          : [];

        setRecentOrders(sortedOrders.slice(0, 5));

        const customers = allUsers.filter(
          (user) => user.role?.toUpperCase() === 'CUSTOMER'
        ).length;

        const deliveries = allUsers.filter(
          (user) => user.role?.toUpperCase() === 'DELIVERY'
        ).length;

        setStats({
          shops: shops.length,
          users: allUsers.length,
          deliveries,
          orders: allOrders.length,
          customers,
        });
      } catch (error) {
        if (axios.isCancel(error) || error.code === 'ERR_CANCELED' || error.name === 'CanceledError') {
          if (import.meta.env.DEV) {
            console.log('Request aborted');
          }
          return;
        }
        console.error('Error fetching dashboard stats:', error);
        toast.error('Failed to load dashboard data');
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    },
    [navigate]
  );

  // ===== useEffect with AbortController =====
  useEffect(() => {
    const controller = new AbortController();
    fetchDashboardStats(controller.signal);
    return () => {
      controller.abort();
    };
  }, [fetchDashboardStats]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-100 via-emerald-50 to-white">
        <Navbar />
        <div className="flex justify-center items-center h-64">
          <div
            role="status"
            aria-live="polite"
            className="animate-spin rounded-full h-14 w-14 border-[5px] border-emerald-500 border-t-transparent shadow-lg"
          >
            <span className="sr-only">Loading dashboard...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-emerald-50 to-white">
      <Navbar />

      <div className="container mx-auto px-6 py-8">
        {/* ===== GRADIENT HEADER with Glass Effect ===== */}
        <div className="mb-8 bg-gradient-to-r from-emerald-600 to-green-500 rounded-2xl p-8 text-white shadow-xl backdrop-blur-xl bg-white/10 border border-white/20">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                {greeting}, Admin 👋
              </h1>
              <p className="mt-1 text-emerald-100 text-sm md:text-base">
                {currentDate}
              </p>
              <p className="mt-2 text-emerald-100/80 text-sm">
                Manage grocery stores, users, orders and delivery operations
              </p>
            </div>
            <div className="mt-4 md:mt-0 flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/20">
              <FiClock className="text-emerald-100" />
              <span className="text-white font-mono text-lg">{currentTime}</span>
            </div>
          </div>
        </div>

        {/* ===== STATS CARDS ===== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 mb-10">
          <DashboardCard
            title="Grocery Shops"
            value={stats.shops}
            icon={<FiHome className="text-3xl" />}
            text="Registered shops"
            color="green"
            onClick={goToShops}
          />
          <DashboardCard
            title="Total Users"
            value={stats.users}
            icon={<FiUsers className="text-3xl" />}
            text="All users"
            color="blue"
            onClick={goToUsers}
          />
          <DashboardCard
            title="Customers"
            value={stats.customers}
            icon={<FiUser className="text-3xl" />}
            text="Active customers"
            color="purple"
            onClick={goToUsers}
          />
          <DashboardCard
            title="Delivery Persons"
            value={stats.deliveries}
            icon={<FiTruck className="text-3xl" />}
            text="Delivery partners"
            color="orange"
            onClick={goToDeliveries}
          />
          <DashboardCard
            title="Total Orders"
            value={stats.orders}
            icon={<FiPackage className="text-3xl" />}
            text="Total orders"
            color="emerald"
            onClick={goToOrders}
          />
        </div>

        {/* ===== RECENT ORDERS TABLE ===== */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden">
          <div className="flex justify-between items-center px-6 py-5 bg-gray-50/80 border-b border-gray-200">
            <h2 className="text-xl font-bold text-gray-800">Recent Orders</h2>
            <button
              type="button"
              onClick={goToOrders}
              className="text-sm text-emerald-600 font-semibold hover:underline flex items-center gap-1"
            >
              View All <FiArrowRight className="inline" />
            </button>
          </div>

          <div className="overflow-x-auto">
            {/* ===== FIX 5: Only render if recentOrders is array and has items ===== */}
            {!Array.isArray(recentOrders) || recentOrders.length === 0 ? (
              <div className="min-h-[300px] flex flex-col items-center justify-center">
                <div className="text-5xl mb-3">📦</div>
                <p className="font-semibold text-gray-600">No Recent Orders</p>
                <p className="text-sm text-gray-400">
                  Orders will appear here after customers place them.
                </p>
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="bg-white border-b">
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      #
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Order ID
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {recentOrders.map((order, index) => (
                    <tr
                      key={order.id ?? order.orderNumber ?? index}
                      className="hover:bg-gray-50 transition duration-150"
                    >
                      <td className="px-6 py-4 text-sm text-gray-400 font-medium">
                        {index + 1}
                      </td>
                      <td className="px-6 py-4 font-semibold text-gray-700 text-sm font-mono">
                        #{order.orderNumber || order.id}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {/* ===== FIX 6: customerName, not userName ===== */}
                        {order.customerName || order.userName || order.user?.name || 'Guest'}
                      </td>
                      <td className="px-6 py-4 font-bold text-emerald-600 text-sm">
                        {/* ===== FIX 7: finalAmount ===== */}
                        ₹{formatCurrency(order.finalAmount || 0)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadge(order.orderStatus)}`}
                        >
                          {formatStatus(order.orderStatus || 'PENDING')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-500 text-sm">
                        {formatDate(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* ===== QUICK ACTIONS ===== */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-10">
          <ActionCard
            icon={<FiHome className="text-3xl" />}
            title="Manage Shops"
            onClick={goToShops}
          />
          <ActionCard
            icon={<FiUsers className="text-3xl" />}
            title="Manage Users"
            onClick={goToUsers}
          />
          <ActionCard
            icon={<FiShoppingCart className="text-3xl" />}
            title="Orders"
            onClick={goToOrders}
          />
          <ActionCard
            icon={<FiTruck className="text-3xl" />}
            title="Deliveries"
            onClick={goToDeliveries}
          />
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;