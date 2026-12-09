// src/ShopComponent/ShopOrders.jsx

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';

// ---------- Constants ----------
const ORDER_STATUS = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  ASSIGNED: 'ASSIGNED',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
};

const UNASSIGNED_VALUES = new Set(['', 'Pending', 'Not Assigned', 'NOT_ASSIGNED', '—']);

const STATUS_DISPLAY = {
  [ORDER_STATUS.PENDING]: 'Pending',
  [ORDER_STATUS.PROCESSING]: 'Processing',
  [ORDER_STATUS.ASSIGNED]: 'Assigned',
  [ORDER_STATUS.DELIVERED]: 'Delivered',
  [ORDER_STATUS.CANCELLED]: 'Cancelled',
};

const STATUS_COLOR = {
  [ORDER_STATUS.DELIVERED]: 'text-green-600',
  [ORDER_STATUS.PENDING]: 'text-yellow-600',
  [ORDER_STATUS.PROCESSING]: 'text-blue-600',
  [ORDER_STATUS.CANCELLED]: 'text-gray-500',
  [ORDER_STATUS.ASSIGNED]: 'text-purple-600',
  default: 'text-gray-600',
};

// ---------- Logger ----------
const logger = {
  error: (...args) => {
    if (import.meta.env.DEV) console.error(...args);
  },
};

// ---------- Helpers ----------
const isDeliveryAssigned = (deliveryPerson) =>
  deliveryPerson && !UNASSIGNED_VALUES.has(deliveryPerson);

const getStatusDisplay = (status) =>
  STATUS_DISPLAY[status?.toUpperCase()] || status || 'Pending';

const getStatusColor = (status) =>
  STATUS_COLOR[status?.toUpperCase()] || STATUS_COLOR.default;

const getDeliveryPersonDisplay = (deliveryPerson) =>
  UNASSIGNED_VALUES.has(deliveryPerson) ? 'Pending' : deliveryPerson;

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
      hour12: true,
    });
  } catch {
    return '—';
  }
};

const escapeHtml = (str) => {
  if (!str) return '';
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  return String(str).replace(/[&<>"']/g, (m) => map[m]);
};

const normalizeOrder = (order, index, shopStoreName) => ({
  ...order,
  numericId: order.id || index + 1,
  orderId: order.orderId || order.orderNumber || `ORD-${index + 1}`,
  orderNumber: order.orderNumber || order.orderId || `ORD-${index + 1}`,
  productName: order.productName || order.items?.[0]?.productName || 'Product',
  category: order.category || order.items?.[0]?.category || '—',
  customer: order.customer || order.customerName || 'Customer',
  price: order.price || order.finalAmount || 0,
  quantity: order.quantity || 1,
  groceryShop: order.groceryShop || shopStoreName || 'GroceryShop',
  orderStatus: order.orderStatus || 'PENDING',
  deliveryPerson: order.deliveryPerson || order.deliveryPersonName || 'Pending',
  deliveryPersonPhone: order.deliveryPersonPhone || order.deliveryContact || null,
  deliveredAt: order.deliveredAt || null,
  createdAt: order.createdAt || order.orderTime || new Date().toISOString(),
  orderTime: order.orderTime || order.createdAt || new Date().toISOString(),
  productPic: order.productPic || order.items?.[0]?.productImage || null,
  groceryShopId: order.groceryShopId || order.storeId,
});

// ---------- Memoized StatusBadge ----------
const StatusBadge = React.memo(({ status }) => {
  const display = getStatusDisplay(status);
  const color = getStatusColor(status);
  return <span className={`text-sm font-bold whitespace-nowrap ${color}`}>{display}</span>;
});
StatusBadge.displayName = 'StatusBadge';

// ---------- Main Component ----------
const ShopOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedDeliveryPersonId, setSelectedDeliveryPersonId] = useState('');
  const [deliveryPersons, setDeliveryPersons] = useState([]);
  const [assigning, setAssigning] = useState(false);
  const [shop, setShop] = useState(null);
  const navigate = useNavigate();

  const timeoutRef = useRef(null);
  const modalCloseButtonRef = useRef(null);
  const triggerButtonRef = useRef(null);

  // ---- Extract shopId for stable dependency ----
  const shopId = shop?.id;

  // ---------- Data Fetching ----------
  const fetchDeliveryPersons = useCallback(async (shopId, signal) => {
    if (!shopId) return;
    try {
      const response = await api.get('/delivery/available', { signal });
      if (response.data?.success) {
        setDeliveryPersons(response.data.data || []);
      } else {
        setDeliveryPersons([]);
      }
    } catch (err) {
      if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') return;
      logger.error('Error fetching delivery persons:', err);
      setDeliveryPersons([]);
    }
  }, []);

  const fetchOrders = useCallback(
    async (storeId, signal) => {
      if (!storeId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const response = await api.get(`/orders/store/${storeId}`, { signal });
        if (response.data?.success) {
          const ordersData = response.data.data || [];
          const normalizedOrders = ordersData.map((order, index) =>
            normalizeOrder(order, index, shop?.storeName)
          );
          setOrders(normalizedOrders);
        } else {
          setOrders([]);
        }
      } catch (err) {
        if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') return;
        logger.error('Error fetching orders:', err);
        if (err.response?.status === 404) {
          setOrders([]);
        } else {
          toast.error('Failed to load orders');
          setOrders([]);
        }
      } finally {
        setLoading(false);
      }
    },
    [shop?.storeName]
  );

  const fetchShopData = useCallback(
    async (signal) => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          toast.error('Please login first');
          navigate('/login');
          return;
        }

        const shopResponse = await api.get('/shops/my-shop', { signal });
        let shopData;
        if (shopResponse.data?.success) {
          shopData = shopResponse.data.data;
          setShop(shopData);
        } else {
          const user = JSON.parse(localStorage.getItem('user') || '{}');
          const userShopId = user.shopId || user.groceryShopId;
          if (userShopId) {
            const shopRes = await api.get(`/shops/${userShopId}`, { signal });
            if (shopRes.data?.success) {
              shopData = shopRes.data.data;
              setShop(shopData);
            }
          }
        }
      } catch (err) {
        if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') return;
        logger.error('Error fetching shop:', err);
        toast.error('Failed to load shop details');
      }
    },
    [navigate]
  );

  // ---------- Effects ----------
  useEffect(() => {
    const controller = new AbortController();
    fetchShopData(controller.signal);
    return () => {
      controller.abort();
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [fetchShopData]);

  useEffect(() => {
    if (!shopId) return;
    const ordersController = new AbortController();
    const deliveryController = new AbortController();

    fetchOrders(shopId, ordersController.signal);
    fetchDeliveryPersons(shopId, deliveryController.signal);

    return () => {
      ordersController.abort();
      deliveryController.abort();
    };
  }, [shopId, fetchOrders, fetchDeliveryPersons]);

  // ---------- Search Filter ----------
  const filteredOrders = useMemo(() => {
    const searchLower = searchTerm.trim().toLowerCase();
    if (!searchLower) return orders;
    return orders.filter((order) => {
      const orderId = order.orderId || order.id || '';
      const orderNumber = order.orderNumber || '';
      return (
        orderId.toString().toLowerCase().includes(searchLower) ||
        orderNumber.toString().toLowerCase().includes(searchLower)
      );
    });
  }, [orders, searchTerm]);

  // ---------- Handlers ----------
  const canAssignDelivery = useCallback((order) => {
    const status = order.orderStatus?.toUpperCase();
    if (status === ORDER_STATUS.DELIVERED || status === ORDER_STATUS.CANCELLED) return false;
    return !isDeliveryAssigned(order.deliveryPerson);
  }, []);

  const handleAssignDelivery = useCallback(
    (order) => {
      if (!canAssignDelivery(order)) {
        toast.error('Cannot assign to this order');
        return;
      }
      setSelectedOrder(order);
      setSelectedDeliveryPersonId('');
      setShowAssignModal(true);
      triggerButtonRef.current = document.activeElement;
    },
    [canAssignDelivery]
  );

  // ✅ confirmAssignDelivery – shopId used for stable dependency
  const confirmAssignDelivery = useCallback(async () => {
    if (!selectedDeliveryPersonId) {
      toast.error('Please select a delivery person');
      return;
    }

    setAssigning(true);
    try {
      const orderId = selectedOrder.id || selectedOrder.numericId;
      const response = await api.put(`/orders/${orderId}/assign-delivery`, null, {
        params: { deliveryPersonId: selectedDeliveryPersonId },
      });

      if (response.data?.success) {
        toast.success('Delivery person assigned successfully!');
        const assignedPerson = deliveryPersons.find(
          (p) => p.id === parseInt(selectedDeliveryPersonId)
        );
        const personName = assignedPerson?.name || 'Assigned';
        const personPhone = assignedPerson?.phone || '—';

        setOrders((prevOrders) =>
          prevOrders.map((order) =>
            order.id === selectedOrder.id || order.orderId === selectedOrder.orderId
              ? { ...order, deliveryPerson: personName, deliveryPersonPhone: personPhone }
              : order
          )
        );

        setShowAssignModal(false);
        setSelectedDeliveryPersonId('');
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => {
          if (shopId) {
            const ordersController = new AbortController();
            const deliveryController = new AbortController();
            fetchOrders(shopId, ordersController.signal);
            fetchDeliveryPersons(shopId, deliveryController.signal);
          }
          timeoutRef.current = null;
        }, 1000);
      } else {
        toast.error(response.data?.message || 'Failed to assign delivery person');
      }
    } catch (err) {
      logger.error('Error assigning delivery:', err);
      toast.error(err.response?.data?.message || 'Failed to assign delivery person');
    } finally {
      setAssigning(false);
    }
  }, [
    selectedOrder,
    selectedDeliveryPersonId,
    deliveryPersons,
    shopId,        // ✅ stable shopId
    fetchOrders,
    fetchDeliveryPersons,
  ]);

  const handlePrintReceipt = useCallback(
    (order) => {
      const shopEmail = escapeHtml(order.shopEmail || shop?.email || 'shop@example.com');
      const shopName = escapeHtml(order.groceryShop || shop?.storeName || 'GroceryShop');
      const orderId = escapeHtml(order.orderId);
      const customer = escapeHtml(order.customer || '—');
      const productName = escapeHtml(order.productName || '—');
      const price = order.price || 0;
      const quantity = order.quantity || 1;
      const totalAmount = price * quantity;

      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error('Popup blocked. Please allow popups for this site.');
        return;
      }
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head><title>Order Receipt - ${orderId}</title>
            <style>
              * { margin:0; padding:0; box-sizing:border-box; }
              body { font-family:'Segoe UI',Arial,sans-serif; padding:20px; background:#f5f5f5; }
              .receipt { max-width:400px; margin:0 auto; background:white; border-radius:12px; padding:20px; box-shadow:0 2px 8px rgba(0,0,0,0.1); }
              .header { text-align:center; border-bottom:2px solid #2e7d32; padding-bottom:10px; margin-bottom:15px; }
              .header h2 { color:#2e7d32; margin:0; }
              .header p { color:#666; font-size:12px; margin-top:5px; }
              .row { display:flex; justify-content:space-between; margin:8px 0; padding:5px 0; border-bottom:1px dotted #eee; }
              .total { font-weight:bold; border-top:2px solid #333; border-bottom:none; padding-top:10px; margin-top:5px; }
              .total span { color:#2e7d32; }
              .footer { text-align:center; margin-top:15px; padding-top:10px; border-top:1px solid #ddd; font-size:11px; color:#888; }
            </style>
          </head>
          <body>
            <div class="receipt">
              <div class="header"><h2>${shopName}</h2><p>Order Receipt</p></div>
              <div class="row"><strong>Order ID:</strong><span>${orderId}</span></div>
              <div class="row"><strong>Customer:</strong><span>${customer}</span></div>
              <div class="row"><strong>Product:</strong><span>${productName}</span></div>
              <div class="row"><strong>Quantity:</strong><span>${quantity}</span></div>
              <div class="row"><strong>Price:</strong><span>₹${price}</span></div>
              <div class="row total"><strong>Total:</strong><span>₹${totalAmount}</span></div>
              <div class="footer"><p>Thank you for shopping!</p><p>${shopEmail}</p></div>
            </div>
            <script>window.print(); window.onafterprint=function(){window.close();};</script>
          </body>
        </html>
      `);
      printWindow.document.close();
    },
    [shop]
  );

  const handleSearchChange = useCallback((e) => setSearchTerm(e.target.value), []);

  const handleModalClose = useCallback(() => {
    setShowAssignModal(false);
    setSelectedDeliveryPersonId('');
    if (triggerButtonRef.current && triggerButtonRef.current.focus) {
      triggerButtonRef.current.focus();
    }
  }, []);

  // ---------- Keyboard & Focus ----------
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && showAssignModal) handleModalClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showAssignModal, handleModalClose]);

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    if (showAssignModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = originalOverflow || 'auto';
    }
    return () => {
      document.body.style.overflow = originalOverflow || 'auto';
    };
  }, [showAssignModal]);

  useEffect(() => {
    if (showAssignModal && modalCloseButtonRef.current) {
      modalCloseButtonRef.current.focus();
    }
  }, [showAssignModal]);

  // ---------- Render ----------
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-600 border-t-transparent" />
        </div>
        {/* Footer is global – not here */}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <div className="max-w-full mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">GroceryShop Orders</h1>
          <p className="text-gray-600 text-sm mt-1">Manage your shop orders</p>
        </div>

        <div className="mb-6">
          <input
            type="text"
            placeholder="Search by Order ID..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="w-full max-w-md px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-gray-700"
          />
        </div>

        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-3 py-3 text-left text-xs font-bold text-gray-700 uppercase">ORDER ID</th>
                  <th className="px-3 py-3 text-left text-xs font-bold text-gray-700 uppercase">PRODUCT</th>
                  <th className="px-3 py-3 text-left text-xs font-bold text-gray-700 uppercase">NAME</th>
                  <th className="px-3 py-3 text-left text-xs font-bold text-gray-700 uppercase">CATEGORY</th>
                  <th className="px-3 py-3 text-left text-xs font-bold text-gray-700 uppercase">GROCERY SHOP</th>
                  <th className="px-3 py-3 text-left text-xs font-bold text-gray-700 uppercase">PRICE</th>
                  <th className="px-3 py-3 text-left text-xs font-bold text-gray-700 uppercase">QTY</th>
                  <th className="px-3 py-3 text-left text-xs font-bold text-gray-700 uppercase">CUSTOMER</th>
                  <th className="px-3 py-3 text-left text-xs font-bold text-gray-700 uppercase">ORDER TIME</th>
                  <th className="px-3 py-3 text-left text-xs font-bold text-gray-700 uppercase">ORDER STATUS</th>
                  <th className="px-3 py-3 text-left text-xs font-bold text-gray-700 uppercase">DELIVERY PERSON</th>
                  <th className="px-3 py-3 text-left text-xs font-bold text-gray-700 uppercase">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan="12" className="text-center py-12 text-gray-500">
                      <span className="text-4xl">📦</span>
                      <p className="mt-2 font-medium">No orders found for your shop</p>
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => {
                    const deliveryPerson = getDeliveryPersonDisplay(order.deliveryPerson);
                    const isAssigned = isDeliveryAssigned(order.deliveryPerson);
                    const canAssign = canAssignDelivery(order);
                    const orderStatus = order.orderStatus;
                    return (
                      <tr key={order.id || order.orderId} className="hover:bg-gray-50 transition">
                        <td className="px-3 py-3 font-mono text-sm font-bold text-blue-700">
                          {order.orderId || order.orderNumber || '—'}
                        </td>
                        <td className="px-3 py-3">
                          {order.productPic ? (
                            <img
                              src={order.productPic}
                              className="w-10 h-10 object-cover rounded-lg border border-gray-200"
                              alt="product"
                              onError={(e) => { e.target.src = '/images/no-image.png'; }}
                            />
                          ) : (
                            <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center border border-gray-200">
                              <span className="text-xs text-gray-400">No img</span>
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-sm font-bold text-gray-800 max-w-[200px] break-words">
                          {order.productName || '—'}
                        </td>
                        <td className="px-3 py-3 text-sm font-bold text-gray-700">
                          {order.category || '—'}
                        </td>
                        <td className="px-3 py-3 text-sm font-bold text-gray-800">
                          {order.groceryShop || shop?.storeName || '—'}
                        </td>
                        <td className="px-3 py-3 text-sm font-bold text-green-700">
                          ₹{order.price || 0}
                        </td>
                        <td className="px-3 py-3 text-sm font-bold text-center text-gray-800">
                          {order.quantity || 1}
                        </td>
                        <td className="px-3 py-3 text-sm font-bold text-gray-800">
                          {order.customer || '—'}
                        </td>
                        <td className="px-3 py-3 text-sm font-bold text-gray-600 whitespace-nowrap">
                          {formatDate(order.createdAt || order.orderTime)}
                        </td>
                        <td className="px-3 py-3 text-sm font-bold whitespace-nowrap text-center">
                          <StatusBadge status={orderStatus} />
                        </td>
                        <td className={`px-3 py-3 text-sm font-bold whitespace-nowrap ${!isAssigned ? 'text-red-600' : 'text-gray-800'}`}>
                          {deliveryPerson}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleAssignDelivery(order)}
                              disabled={!canAssign || assigning}
                              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                                canAssign && !assigning
                                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                              }`}
                            >
                              Assign Delivery
                            </button>
                            <button
                              onClick={() => handlePrintReceipt(order)}
                              className="px-3 py-1.5 bg-gray-600 hover:bg-gray-700 text-white text-xs font-semibold rounded-lg transition"
                            >
                              Print Receipt
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Assign Modal */}
      {showAssignModal && selectedOrder && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={handleModalClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <div
            className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="modal-title" className="text-2xl font-bold text-gray-800 mb-5 text-center">
              Assign To Delivery Person
            </h2>

            <div className="mb-5">
              <label className="block text-sm font-bold text-gray-700 mb-2">Order Id</label>
              <div className="border-b border-gray-200 pb-2">
                <p className="text-md font-mono font-bold text-blue-600 break-all">
                  {selectedOrder.orderId || selectedOrder.orderNumber || selectedOrder.id}
                </p>
              </div>
            </div>

            <div className="mb-5">
              <p className="text-md font-bold text-gray-800">{selectedOrder.productName || 'Product Name'}</p>
              <p className="text-sm text-gray-500 mt-1">{selectedOrder.category || 'Category'}</p>
            </div>

            <div className="mb-5">
              <label className="block text-sm font-bold text-gray-700 mb-2">Delivery Person</label>
              <select
                value={selectedDeliveryPersonId}
                onChange={(e) => setSelectedDeliveryPersonId(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-gray-700 font-medium bg-white"
              >
                <option value="">Select Delivery Person</option>
                {deliveryPersons.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name} - {person.phone}
                  </option>
                ))}
              </select>
              {deliveryPersons.length === 0 && (
                <p className="text-xs text-amber-600 mt-2 font-medium">
                  ⚠️ No approved delivery persons available.
                </p>
              )}
            </div>

            <button
              onClick={confirmAssignDelivery}
              disabled={assigning || deliveryPersons.length === 0 || !selectedDeliveryPersonId}
              className="w-full py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed shadow-md mb-4"
            >
              {assigning ? 'Assigning...' : 'Assign'}
            </button>

            <button
              ref={modalCloseButtonRef}
              onClick={handleModalClose}
              className="w-full py-2 bg-transparent border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShopOrders;