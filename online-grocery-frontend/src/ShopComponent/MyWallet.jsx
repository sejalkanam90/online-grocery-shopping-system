// src/ShopComponent/MyWallet.jsx


import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';


// ========== HELPERS ==========
const formatCurrency = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
};

const formatDate = (dateString) => {
  if (!dateString) return '—';
  try {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
};

const getTransactionTypeColor = (type) => {
  const upper = type?.toUpperCase();
  switch (upper) {
    case 'CREDIT':
      return 'bg-green-100 text-green-800';
    case 'DEBIT':
      return 'bg-red-100 text-red-800';
    case 'WITHDRAWAL':
      return 'bg-orange-100 text-orange-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

// Optional: helper for clearing auth tokens (if more keys exist)
const clearAuth = () => {
  const authKeys = ['token', 'user', 'refreshToken', 'isAuthenticated'];
  authKeys.forEach((key) => localStorage.removeItem(key));
};

// ========== COMPONENT ==========
const MyWallet = () => {
  const [walletBalance, setWalletBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [shop, setShop] = useState(null);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // ---- Data fetching ----
  const fetchWalletBalance = useCallback(async (shopId, signal) => {
    try {
      const response = await api.get(`/shop-wallet/${shopId}/balance`, { signal });
      if (response.data?.success) {
        setWalletBalance(response.data.data || 0);
      } else {
        setWalletBalance(0);
      }
    } catch (err) {
      if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') return;
      // Silent fail – balance defaults to 0
      setWalletBalance(0);
      
    }
  }, []);

  const fetchTransactions = useCallback(async (shopId, signal) => {
    try {
      const response = await api.get(`/shop-wallet/${shopId}/transactions`, { signal });
      if (response.data?.success) {
        setTransactions(response.data.data || []);
      } else {
        setTransactions([]);
      }
    } catch (err) {
      if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') return;
      setTransactions([]);
    
    }
  }, []);

  const fetchShopAndWallet = useCallback(
    async (signal) => {
      setLoading(true);
      setError(null);

      try {
        const token = localStorage.getItem('token');
        if (!token) {
          toast.error('Please login first');
          navigate('/login');
          return;
        }

        const shopResponse = await api.get('/shops/my-shop', { signal });

        if (shopResponse.data?.success) {
          const shopData = shopResponse.data.data;
          setShop(shopData);

          // Parallel fetch for performance
          await Promise.all([
            fetchWalletBalance(shopData.id, signal),
            fetchTransactions(shopData.id, signal),
          ]);
        } else {
          toast.error('No shop found. Please register your shop first.');
          navigate('/shop/add');
        }
      } catch (err) {
        if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') return;

        // ✅ 401 and 403 handled separately
        if (err.response?.status === 401) {
          clearAuth(); // Remove all auth-related keys
          navigate('/login', { replace: true });
        } else if (err.response?.status === 403) {
          setError('Wallet access not configured. Please contact admin.');
          toast.error('Wallet access denied');
        } else {
          // Generic error – log only in development
          if (import.meta.env.DEV) {
            console.error('Wallet fetch error:', err);
          }
          toast.error('Failed to load wallet details');
        }
      } finally {
        setLoading(false);
      }
    },
    [navigate, fetchWalletBalance, fetchTransactions]
  );

  // ---- Effect with AbortController ----
  useEffect(() => {
    const controller = new AbortController();
    fetchShopAndWallet(controller.signal);
    return () => {
      controller.abort();
    };
  }, [fetchShopAndWallet]);

  // ---- Skeleton Loading ----
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="mb-8">
            <div className="h-9 w-48 bg-gray-200 rounded-lg animate-pulse" />
            <div className="h-4 w-64 bg-gray-200 rounded-lg animate-pulse mt-2" />
          </div>
          <div className="bg-gradient-to-r from-emerald-500 to-green-600 rounded-2xl shadow-lg p-8 mb-8">
            <div className="flex items-center justify-between">
              <div>
                <div className="h-5 w-32 bg-white/30 rounded-lg animate-pulse" />
                <div className="h-12 w-56 bg-white/30 rounded-lg animate-pulse mt-3" />
                <div className="h-4 w-40 bg-white/30 rounded-lg animate-pulse mt-3" />
              </div>
              <div className="bg-white/20 rounded-full p-3">
                <span className="text-3xl">💰</span>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="h-6 w-40 bg-gray-200 rounded-lg animate-pulse" />
              <div className="h-4 w-48 bg-gray-200 rounded-lg animate-pulse mt-1" />
            </div>
            <div className="p-6 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />
                  <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
                  <div className="h-4 w-32 bg-gray-200 rounded animate-pulse flex-1" />
                  <div className="h-4 w-16 bg-gray-200 rounded animate-pulse" />
                  <div className="h-6 w-20 bg-gray-200 rounded-full animate-pulse" />
                </div>
              ))}
            </div>
          </div>
        </div>
        
      </div>
    );
  }

  // ---- Error State ----
  if (error) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-20">
          <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
            <div className="text-red-500 text-5xl mb-4">⚠️</div>
            <h2 className="text-xl font-bold text-red-700 mb-2">Wallet Error</h2>
            <p className="text-red-600">{error}</p>
            <button
              onClick={() => navigate('/shop')}
              className="mt-6 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
        
      </div>
    );
  }

  // ---- Main Render ----
  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">My Wallet</h1>
          <p className="text-gray-500 text-sm mt-1">
            {shop?.storeName || 'Shop'} earnings from customer orders
          </p>
        </div>

        {/* Balance Card */}
        <div className="bg-gradient-to-r from-emerald-500 to-green-600 rounded-2xl shadow-lg p-8 mb-8 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-lg font-medium opacity-90 mb-2">Total Balance</p>
              <p className="text-5xl font-bold">
                {formatCurrency(walletBalance)}
              </p>
              <p className="text-sm opacity-75 mt-2">
                Earnings from all customer orders
              </p>
            </div>
            <div className="bg-white/20 rounded-full p-3">
              <span className="text-3xl">💰</span>
            </div>
          </div>
        </div>

        {/* Transactions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-800">Transaction History</h2>
            <p className="text-sm text-gray-500">Payment received from customer orders</p>
          </div>

          {transactions.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <div className="flex flex-col items-center gap-3">
                <span className="text-6xl">💰</span>
                <h3 className="text-lg font-semibold text-gray-800">No transactions yet</h3>
                <p className="text-sm text-gray-500 max-w-sm">
                  When customers place orders and complete payment, the amount will be automatically credited to your wallet.
                </p>
                <button
                  onClick={() => navigate('/shop')}
                  className="mt-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-medium transition"
                >
                  Go to Dashboard
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Order ID</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Description</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Type</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {transactions.map((transaction, index) => {
                  
                    const key =
                      transaction.id ??
                      transaction.orderId ??
                      (transaction.createdAt && transaction.amount
                        ? `${transaction.createdAt}-${transaction.amount}`
                        : `fallback-${index}`);

                    return (
                      <tr key={key} className="hover:bg-gray-50 transition">
                        <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                          {formatDate(transaction.createdAt)}
                        </td>
                        <td className="px-6 py-4 text-sm font-mono text-gray-600">
                          {transaction.order?.orderNumber || transaction.orderId || '—'}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-800">
                          {transaction.description || `${transaction.type} transaction`}
                        </td>
                        <td className="px-6 py-4 text-sm font-semibold">
                          <span className={transaction.type?.toUpperCase() === 'CREDIT' ? 'text-green-600' : 'text-red-600'}>
                            {transaction.type?.toUpperCase() === 'CREDIT' ? '+' : '-'}{' '}
                            {formatCurrency(transaction.amount)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${getTransactionTypeColor(transaction.type)}`}>
                            {transaction.type || 'CREDIT'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Info Box */}
        <div className="mt-6 bg-blue-50 rounded-lg p-4 border border-blue-100">
          <div className="flex items-start gap-3">
            <span className="text-blue-500 text-xl">ℹ️</span>
            <div>
              <p className="text-sm font-medium text-blue-800">How it works?</p>
              <p className="text-xs text-blue-600 mt-1">
                When customers place orders and complete payment,
                the amount is automatically credited to your shop wallet.
              </p>
            </div>
          </div>
        </div>
      </div>

     
    </div>
  );
};

export default MyWallet;