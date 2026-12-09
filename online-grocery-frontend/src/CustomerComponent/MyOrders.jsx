// src/CustomerComponent/MyOrders.jsx


import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Star, Truck, Send, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';


// ---- Constants ----
const BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8085').replace(/\/$/, '');
const PLACEHOLDER_IMAGE =
  'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"%3E%3Crect width="48" height="48" fill="%23e5e7eb"/%3E%3Ctext x="24" y="26" font-family="sans-serif" font-size="10" text-anchor="middle" fill="%236b7280"%3ENo img%3C/text%3E%3C/svg%3E';

const FILTERS = ['all', 'pending', 'delivered', 'cancelled'];

const STATUS_MAP = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  ASSIGNED: 'bg-blue-100 text-blue-800',
  CONFIRMED: 'bg-indigo-100 text-indigo-800',
  OUT_FOR_DELIVERY: 'bg-purple-100 text-purple-800',
  DELIVERED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-800',
};
const PAYMENT_BADGE_MAP = {
  SUCCESS: 'bg-green-100 text-green-800',
  SUCCESSFUL: 'bg-green-100 text-green-800',
  PENDING: 'bg-yellow-100 text-yellow-800',
  FAILED: 'bg-red-100 text-red-800',
  REFUNDED: 'bg-gray-100 text-gray-800',
};
const PAYMENT_TEXT_MAP = {
  SUCCESS: 'Payment Successful',
  SUCCESSFUL: 'Payment Successful',
  PENDING: 'Pending',
  FAILED: 'Payment Failed',
  REFUNDED: 'Refunded',
};

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// ---- Helpers (outside component) ----
const getStatusBadge = (status) => STATUS_MAP[status] || 'bg-gray-100 text-gray-800';
const getPaymentBadge = (status) => PAYMENT_BADGE_MAP[status] || 'bg-gray-100 text-gray-800';
const getPaymentText = (status) => PAYMENT_TEXT_MAP[status] || status || '—';
const formatStatus = (status) => status?.replace(/_/g, ' ') || '—';

// ✅ Professional quantity display
const getQuantityDisplay = (qty) => `Qty: ${qty}`;

// ✅ formatDate with invalid date guard
const formatDate = (dateString) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
};

const getFullAddress = (order) => {
  const parts = [order.addressLine1, order.city, order.state, order.pincode].filter(Boolean);
  return parts.join(', ') || '—';
};

const getProductDisplayName = (product) => {
  let name = product.productName || '—';
  if (product.unit) name += ` (${product.unit})`;
  return name;
};

const getProductImage = (product) => {
  if (!product.image1) return PLACEHOLDER_IMAGE;
  if (product.image1.startsWith('http')) return product.image1;
  const cleanPath = product.image1.replace(/^\/uploads\//, '');
  return `${BASE_URL}/uploads/${cleanPath}`;
};

// ---- React.memo for RatingStars with aria-label ----
const RatingStars = React.memo(({ rating, onRatingChange, readonly = false, size = 'md' }) => {
  const sizes = { sm: 'w-4 h-4', md: 'w-5 h-5', lg: 'w-6 h-6' };
  const starSize = sizes[size] || sizes.md;

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => !readonly && onRatingChange?.(star)}
          disabled={readonly}
          className={`focus:outline-none transition ${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110'
            }`}
          aria-label={`Rate ${star} stars`}
        >
          <Star
            className={`${starSize} ${star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300 fill-none'
              }`}
          />
        </button>
      ))}
    </div>
  );
});
RatingStars.displayName = 'RatingStars';

// ---- Main Component ----
const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [ratingStates, setRatingStates] = useState({});
  const [submitting, setSubmitting] = useState({});
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const navigate = useNavigate();

  // ---- Mounted ref ----
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ---- Derived selectedOrder ----
  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  // ---- Temp rating state ----
  const [tempRating, setTempRating] = useState(0);
  const [tempComment, setTempComment] = useState('');

  // ---- Ref for textarea focus ----
  const textareaRef = useRef(null);

  // ---- AbortController ref ----
  const abortControllerRef = useRef(null);

  // ---- checkExistingRatings ----
  const checkExistingRatings = useCallback(async (ordersList) => {
    const token = localStorage.getItem('token');
    if (!token) return;

    const deliveredOrders = ordersList.filter((o) => o.orderStatus === 'DELIVERED');
    if (deliveredOrders.length === 0) return;

    const ratingResults = {};
    const promises = deliveredOrders.map(async (order) => {
      try {
        const res = await api.get(`/delivery-rating/check/${order.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data?.rated) {
          ratingResults[order.id] = res.data.rating;
        }
      } catch {
        // ignore
      }
    });

    await Promise.allSettled(promises);
    if (Object.keys(ratingResults).length > 0 && mountedRef.current) {
      setRatingStates((prev) => ({ ...prev, ...ratingResults }));
    }
  }, []);

  // ---- Fetch orders ----
  const fetchOrders = useCallback(async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        if (mountedRef.current) setLoading(false);
        toast.error('Please login');
        navigate('/login');
        return;
      }

      const response = await api.get('/orders/my-orders', {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });

      if (!mountedRef.current) return;

      if (response.data?.success) {
        const ordersData = response.data.data || [];
        setOrders(ordersData);
        await checkExistingRatings(ordersData);
      }
    } catch (error) {
      if (!axios.isCancel(error) && mountedRef.current) {
        console.error('Error fetching orders:', error);
        toast.error(error.response?.data?.message || 'Failed to load orders');
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [navigate, checkExistingRatings]);

  useEffect(() => {
    fetchOrders();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchOrders]);

  // ---- Filtered orders with processed data ----
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (filter === 'all') return true;
      if (filter === 'pending') {
        return ['PENDING', 'ASSIGNED', 'CONFIRMED', 'OUT_FOR_DELIVERY'].includes(order.orderStatus);
      }
      if (filter === 'delivered') return order.orderStatus === 'DELIVERED';
      if (filter === 'cancelled') return order.orderStatus === 'CANCELLED';
      return true;
    });
  }, [orders, filter]);

  const processedOrders = useMemo(() => {
    return filteredOrders.map((order) => ({
      ...order,
      fullAddress: getFullAddress(order),
    }));
  }, [filteredOrders]);

  // ---- Rating Modal handlers ----
  const openRatingModal = (order) => {
    setSelectedOrderId(order.id);
    setTempRating(ratingStates[order.id] || 0);
    setTempComment('');
  };

  const closeRatingModal = () => {
    setSelectedOrderId(null);
    setTempRating(0);
    setTempComment('');
  };

  // ---- Focus on textarea when modal opens (accessibility) ----
  useEffect(() => {
    if (selectedOrderId) {
      const timer = setTimeout(() => {
        textareaRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [selectedOrderId]);

  // ---- ESC key handler ----
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && selectedOrderId) {
        closeRatingModal();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [selectedOrderId]);

  const handleTempRatingChange = (rating) => setTempRating(rating);
  const handleTempCommentChange = (e) => setTempComment(e.target.value);

  // ---- Submit rating ----
  const submitDeliveryRating = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      toast.error('Please login');
      return;
    }
    if (!selectedOrder) return;

    const rating = tempRating;
    if (!rating || rating === 0) {
      toast.error('Please select a rating (1-5 stars)');
      return;
    }

    const deliveryPersonId = selectedOrder.deliveryPersonId
      ? Number(selectedOrder.deliveryPersonId)
      : null;

    if (!deliveryPersonId) {
      toast.error('No delivery person assigned to this order');
      return;
    }

    setSubmitting((prev) => ({ ...prev, [selectedOrder.id]: true }));

    try {
      const response = await api.post(
        '/delivery-rating/add',
        {
          orderId: Number(selectedOrder.id),
          deliveryPersonId,
          rating,
          comment: tempComment,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.data?.success) {
        setRatingStates((prev) => ({ ...prev, [selectedOrder.id]: rating }));
        toast.success('Thank you for rating the delivery! ⭐');
        closeRatingModal();
      } else {
        toast.error(response.data?.message || 'Failed to submit rating');
      }
    } catch (error) {
      console.error('Error submitting rating:', error);
      toast.error(error.response?.data?.message || 'Failed to submit rating');
    } finally {
      setSubmitting((prev) => ({ ...prev, [selectedOrder.id]: false }));
    }
  };

  // ---- Loading state ----
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin h-12 w-12 border-4 border-emerald-600 border-t-transparent rounded-full"></div>
        </div>
      
      </div>
    );
  }

  // ---- Render ----
  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-green-600 rounded-2xl p-6 text-white mb-8">
          <h1 className="text-2xl font-bold">My Orders 📦</h1>
          <p className="text-sm opacity-90 mt-1">Track and manage your orders</p>
        </div>

        {/* Filter Buttons */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg transition ${filter === f ? 'bg-emerald-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
            >
              {f === 'all' ? 'All Orders' : f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* Orders Table */}
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <div className="overflow-x-auto max-h-[650px]">
            <table className="w-full">
              <thead className="bg-emerald-600 text-white sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Order ID</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Product</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Product Name</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Category</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Shop</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Price</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Qty</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Order Time</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Total</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Payment</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Pay Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Address</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Delivery Person</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Delivery Contact</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Delivery Time</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Rating</th>
                </tr>
              </thead>
              <tbody>
                {processedOrders.length === 0 ? (
                  <tr>
                    <td colSpan="17" className="text-center py-12">
                      <div className="flex flex-col items-center">
                        <ShoppingBag className="w-16 h-16 text-gray-300 mb-4" />
                        <h3 className="text-lg font-medium text-gray-700">No Orders Yet</h3>
                        <p className="text-gray-400 text-sm mt-1">Start shopping now.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  processedOrders.map((order) => {
                    const items = order.products || [];
                    const isDelivered = order.orderStatus === 'DELIVERED';
                    const alreadyRated = ratingStates[order.id] && ratingStates[order.id] > 0;
                    const fullAddress = order.fullAddress;

                    if (items.length === 0) {
                      return (
                        <tr key={order.id} className="border-b hover:bg-gray-50">
                          <td className="px-4 py-3 font-mono text-sm">#{order.orderNumber}</td>
                          <td className="px-4 py-3">—</td>
                          <td className="px-4 py-3">—</td>
                          <td className="px-4 py-3">—</td>
                          <td className="px-4 py-3">{order.storeName || '—'}</td>
                          <td className="px-4 py-3">—</td>
                          <td className="px-4 py-3">—</td>
                          <td className="px-4 py-3 text-sm">{formatDate(order.createdAt)}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(order.orderStatus)}`}>
                              {formatStatus(order.orderStatus)}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-bold text-emerald-600">
                            {currencyFormatter.format(order.finalAmount || 0)}
                          </td>
                          <td className="px-4 py-3">{order.paymentMethod || '—'}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPaymentBadge(order.paymentStatus)}`}>
                              {getPaymentText(order.paymentStatus)}
                            </span>
                          </td>
                          {/* ✅ Full address with wrap */}
                          <td className="px-4 py-3 max-w-[250px] whitespace-normal break-words" title={fullAddress}>
                            {fullAddress}
                          </td>
                          <td className="px-4 py-3">{order.deliveryPersonName || '—'}</td>
                          <td className="px-4 py-3">{order.deliveryPersonPhone || '—'}</td>
                          <td className="px-4 py-3 text-sm">{order.deliveredAt ? formatDate(order.deliveredAt) : '—'}</td>
                          <td className="px-4 py-3">
                            {isDelivered &&
                              (alreadyRated ? (
                                <div className="flex items-center gap-1">
                                  <RatingStars rating={ratingStates[order.id]} readonly size="sm" />
                                  <span className="text-xs text-green-600 ml-1">✓</span>
                                </div>
                              ) : (
                                <button
                                  onClick={() => openRatingModal(order)}
                                  className="flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-600 rounded-lg text-xs hover:bg-blue-100 transition"
                                >
                                  <Truck className="w-3 h-3" />
                                  Rate
                                </button>
                              ))}
                          </td>
                        </tr>
                      );
                    }

                    return items.map((item, idx) => {
                      const product = item;
                      return (
                        <tr key={`${order.id}-${idx}`} className="border-b hover:bg-gray-50">
                          {idx === 0 && (
                            <td className="px-4 py-3 font-mono text-sm" rowSpan={items.length}>
                              #{order.orderNumber}
                            </td>
                          )}
                          <td className="px-4 py-3">
                            <img
                              src={getProductImage(product)}
                              alt={product.productName || 'Product image'}
                              className="h-12 w-12 rounded object-cover"
                              loading="lazy"
                              decoding="async"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = PLACEHOLDER_IMAGE;
                              }}
                            />
                          </td>
                          <td className="px-4 py-3 font-medium">{getProductDisplayName(product)}</td>
                          <td className="px-4 py-3 text-gray-600">{product.categoryName || '—'}</td>
                          <td className="px-4 py-3">{order.storeName || '—'}</td>
                          <td className="px-4 py-3 font-semibold text-emerald-600">
                            {currencyFormatter.format(product.price || 0)}
                          </td>
                          <td className="px-4 py-3">
                            {getQuantityDisplay(product.quantity || 1)}
                          </td>
                          {idx === 0 && (
                            <>
                              <td className="px-4 py-3 text-sm" rowSpan={items.length}>
                                {formatDate(order.createdAt)}
                              </td>
                              <td className="px-4 py-3" rowSpan={items.length}>
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(order.orderStatus)}`}>
                                  {formatStatus(order.orderStatus)}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-bold text-emerald-600" rowSpan={items.length}>
                                {currencyFormatter.format(order.finalAmount || 0)}
                              </td>
                              <td className="px-4 py-3" rowSpan={items.length}>
                                {order.paymentMethod || '—'}
                              </td>
                              <td className="px-4 py-3" rowSpan={items.length}>
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPaymentBadge(order.paymentStatus)}`}>
                                  {getPaymentText(order.paymentStatus)}
                                </span>
                              </td>
                              {/* ✅ Full address with wrap (rowSpan) */}
                              <td className="px-4 py-3 max-w-[250px] whitespace-normal break-words" rowSpan={items.length} title={fullAddress}>
                                {fullAddress}
                              </td>
                              <td className="px-4 py-3" rowSpan={items.length}>
                                {order.deliveryPersonName || '—'}
                              </td>
                              <td className="px-4 py-3" rowSpan={items.length}>
                                {order.deliveryPersonPhone || '—'}
                              </td>
                              <td className="px-4 py-3 text-sm" rowSpan={items.length}>
                                {order.deliveredAt ? formatDate(order.deliveredAt) : '—'}
                              </td>
                              <td className="px-4 py-3" rowSpan={items.length}>
                                {isDelivered &&
                                  (alreadyRated ? (
                                    <div className="flex items-center gap-1">
                                      <RatingStars rating={ratingStates[order.id]} readonly size="sm" />
                                      <span className="text-xs text-green-600 ml-1">✓</span>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => openRatingModal(order)}
                                      className="flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-600 rounded-lg text-xs hover:bg-blue-100 transition"
                                    >
                                      <Truck className="w-3 h-3" />
                                      Rate
                                    </button>
                                  ))}
                              </td>
                            </>
                          )}
                        </tr>
                      );
                    });
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ===== Single Rating Modal ===== */}
        {selectedOrder && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
            onClick={closeRatingModal}
          >
            <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
              <div className="text-center mb-4">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Truck className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="text-xl font-bold">Rate Your Delivery</h3>
                <p className="text-sm text-gray-500 mt-1">
                  Order #{selectedOrder.orderNumber} | {selectedOrder.deliveryPersonName || '—'}
                </p>
              </div>
              <div className="text-center mb-4">
                <p className="text-sm text-gray-600 mb-2">How was your delivery experience?</p>
                <RatingStars rating={tempRating} onRatingChange={handleTempRatingChange} size="lg" />
              </div>
              <textarea
                ref={textareaRef}
                value={tempComment}
                onChange={handleTempCommentChange}
                placeholder="Share your delivery experience (optional)..."
                rows="3"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none mb-4"
              />
              <div className="flex gap-3">
                <button
                  onClick={closeRatingModal}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={submitDeliveryRating}
                  disabled={submitting[selectedOrder.id] || !tempRating}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {submitting[selectedOrder.id] ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Submit Rating
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

    
    </div>
  );
};

export default MyOrders;