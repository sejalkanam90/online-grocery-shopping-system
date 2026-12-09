// src/AdminComponent/AllOrders.jsx

import React, { useState, useEffect } from 'react';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';
import toast from 'react-hot-toast';

const AllOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [deliveryPersons, setDeliveryPersons] = useState([]);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedDeliveryPerson, setSelectedDeliveryPerson] = useState('');
  const [shopId, setShopId] = useState(null);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const id = user.shopId || user.groceryShopId;
    setShopId(id);

    fetchOrders();
    if (id) {
      fetchDeliveryPersons();
    }
  }, []);

  // ✅ FIXED: Extract orders array from paginated response
  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await api.get('/orders/all', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.data?.success) {
        const data = response.data.data;
        // data is an object with 'orders' array, or directly an array
        const ordersArray = data?.orders || (Array.isArray(data) ? data : []);
        setOrders(ordersArray);
      }
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDeliveryPersons = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await api.get(`/delivery/shop/${shopId}/approved-persons`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const persons = response.data?.data || response.data || [];
      setDeliveryPersons(persons);
    } catch (err) {
      console.error('Error fetching delivery persons:', err);
    }
  };

  // ===== HELPER FUNCTIONS =====
  const getOrderProducts = (order) => {
    return order.products || order.items || order.orderItems || [];
  };

  const getProductName = (product) => {
    return product?.productName || product?.name || '—';
  };

  const getProductImage = (product) => {
    return product?.image1 || product?.image2 || product?.image3 || null;
  };

  const getCategory = (product) => {
    return product?.categoryName || product?.category || '—';
  };

  const getProductPrice = (product) => {
    return product?.price || 0;
  };

  const getProductQuantity = (product) => {
    return product?.quantity || 1;
  };

  const getTotalQuantity = (order) => {
    const products = getOrderProducts(order);
    return products.reduce((sum, p) => sum + getProductQuantity(p), 0);
  };

  const getProductNames = (order) => {
    const products = getOrderProducts(order);
    return products.map(p => getProductName(p)).join(', ') || '—';
  };

  // ===== STATUS BADGE =====
  const getStatusBadge = (status) => {
    const map = {
      DELIVERED: { label: '✅ Delivered', cls: 'bg-green-100 text-green-700' },
      PENDING: { label: '⏳ Pending', cls: 'bg-yellow-100 text-yellow-700' },
      PROCESSING: { label: '🔄 Processing', cls: 'bg-blue-100 text-blue-700' },
      CONFIRMED: { label: '✓ Confirmed', cls: 'bg-indigo-100 text-indigo-700' },
      CANCELLED: { label: '❌ Cancelled', cls: 'bg-red-100 text-red-700' },
      ASSIGNED: { label: '🚚 Assigned', cls: 'bg-purple-100 text-purple-700' },
    };
    const s = status?.toUpperCase();
    const style = map[s] || { label: status || '—', cls: 'bg-gray-100 text-gray-700' };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-bold ${style.cls}`}>
        {style.label}
      </span>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    try {
      return new Date(dateString).toLocaleString('en-IN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateString;
    }
  };

  const getDeliveryStatus = (person) => person.deliveryStatus || person.status;

  const handleAssignDelivery = async () => {
    if (!selectedDeliveryPerson) {
      toast.error('Please select a delivery person');
      return;
    }
    try {
      const token = localStorage.getItem('token');
      const response = await api.put(
        `/orders/${selectedOrder.id}/assign-delivery`,
        { deliveryPersonId: selectedDeliveryPerson },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data?.success) {
        toast.success('✅ Delivery person assigned successfully');
        setShowAssignModal(false);
        setSelectedDeliveryPerson('');
        fetchOrders();
        if (shopId) fetchDeliveryPersons();
      } else {
        toast.error(response.data?.message || 'Failed to assign');
      }
    } catch (error) {
      console.error('Error assigning delivery:', error);
      toast.error('Failed to assign delivery person');
    }
  };

  // ===== RECEIPT =====
  const handlePrintReceipt = (order) => {
    const products = getOrderProducts(order);

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>GroceryMart Receipt</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; color: #333; }
            .header { text-align: center; color: #059669; font-size: 32px; font-weight: bold; }
            .receipt-box { border: 1px solid #ddd; padding: 20px; margin-top: 20px; border-radius: 10px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background: #059669; color: white; padding: 10px; text-align: left; }
            td { border: 1px solid #ddd; padding: 10px; }
            .total { text-align: right; font-size: 20px; font-weight: bold; margin-top: 20px; }
            .footer { text-align: center; margin-top: 40px; color: #666; }
          </style>
        </head>
        <body>
          <div class="header">🛒 GroceryMart</div>
          <div class="receipt-box">
            <h2>Order Receipt</h2>
            <p><b>Order ID:</b> ${order.orderNumber}</p>
            <p><b>Customer:</b> ${order.userName || order.customerName || '—'}</p>
            <p><b>Date:</b> ${formatDate(order.createdAt)}</p>
            <p><b>Status:</b> ${order.orderStatus}</p>
            <table>
              <tr>
                <th>Product</th>
                <th>Quantity</th>
                <th>Price</th>
                <th>Total</th>
              </tr>
              ${products.length > 0 ? products.map(item => `
                <tr>
                  <td>${getProductName(item)}</td>
                  <td>${getProductQuantity(item)}</td>
                  <td>₹${getProductPrice(item)}</td>
                  <td>₹${getProductPrice(item) * getProductQuantity(item)}</td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="4">No product details found</td>
                </tr>
              `}
            </table>
            <div class="total">Grand Total : ₹${order.finalAmount}</div>
          </div>
          <div class="footer">Thank you for shopping with GroceryMart ❤️</div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  // ✅ Now orders is always an array
  const filteredOrders = orders.filter(order =>
    order.orderNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (order.userName || order.customerName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    order.orderStatus?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          <span className="ml-3 text-gray-600 text-sm">Loading orders...</span>
        </div>
       
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <div className="max-w-full mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 bg-indigo-700 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-gray-900">All Orders</h1>
          </div>
          <p className="text-gray-600 text-sm ml-14">Manage all customer orders across your shop</p>
        </div>

        {/* Search */}
        <div className="mb-5">
          <div className="relative w-80">
            <input
              type="text"
              placeholder="Search by Order ID or Customer name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
            />
            <svg className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200">
          {filteredOrders.length === 0 ? (
            <div className="text-center py-16">
              <div className="text-5xl mb-3">📋</div>
              <h3 className="text-lg font-medium text-gray-900">No Orders Found</h3>
              <p className="text-gray-500 text-sm mt-1">No orders placed yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-indigo-700">
                    <th className="px-4 py-3 text-left text-xs font-bold text-white uppercase">Order ID</th>
                    <th className="px-4 py-3 text-center text-xs font-bold text-white uppercase">Product</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-white uppercase">Product Name</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-white uppercase">Category</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-white uppercase">Shop</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-white uppercase">Price</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-white uppercase">Qty</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-white uppercase">Customer</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-white uppercase">Order Time</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-white uppercase">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-white uppercase">Delivery Person</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-white uppercase">Delivery Contact</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-white uppercase">Delivered At</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-white uppercase">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order, idx) => {
                    const products = getOrderProducts(order);
                    const firstProduct = products[0];
                    const productImage = firstProduct ? getProductImage(firstProduct) : null;
                    const imgSrc = productImage
                      ? productImage.startsWith('http') ? productImage : `http://localhost:8085/uploads/${productImage}`
                      : null;

                    return (
                      <tr key={order.id} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-indigo-50 transition`}>
                        <td className="px-4 py-3 text-xs font-bold text-gray-700 break-all max-w-[180px]">
                          {order.orderNumber}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {imgSrc ? (
                            <img src={imgSrc} alt={getProductName(firstProduct)} className="h-12 w-12 object-cover rounded-lg mx-auto border" />
                          ) : (
                            <div className="h-12 w-12 rounded-lg bg-gray-100 flex items-center justify-center mx-auto">
                              <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm font-bold text-gray-800">
                          {getProductNames(order)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {firstProduct ? getCategory(firstProduct) : '—'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">
                          {order.storeName || '—'}
                        </td>
                        <td className="px-4 py-3 text-sm font-bold text-green-600">
                          ₹{order.finalAmount}
                        </td>
                        <td className="px-4 py-3 text-sm font-bold text-center">
                          {getTotalQuantity(order)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">
                          {order.userName || order.customerName || '—'}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                          {formatDate(order.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          {getStatusBadge(order.orderStatus)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">
                          {order.deliveryPersonName || '—'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">
                          {order.deliveryPersonPhone || '—'}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                          {order.deliveredAt ? formatDate(order.deliveredAt) : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2 flex-wrap">
                            {shopId && order.orderStatus !== 'DELIVERED' && (
                              <button
                                onClick={() => {
                                  setSelectedOrder(order);
                                  setShowAssignModal(true);
                                  setSelectedDeliveryPerson('');
                                }}
                                className="px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                              >
                                Assign Delivery
                              </button>
                            )}
                            <button
                              onClick={() => handlePrintReceipt(order)}
                              className="px-2 py-1 bg-gray-600 text-white text-xs rounded hover:bg-gray-700"
                            >
                              Print Receipt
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

        {filteredOrders.length > 0 && (
          <div className="mt-4 text-right text-sm font-semibold text-gray-500">
            Showing {filteredOrders.length} of {orders.length} orders
          </div>
        )}
      </div>

      {/* Assign Modal */}
      {showAssignModal && selectedOrder && shopId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-indigo-600 text-white px-6 py-4 rounded-t-2xl">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-lg font-bold">🚚 Assign Delivery Person</h2>
                  <p className="text-sm text-indigo-100">Order: {selectedOrder.orderNumber}</p>
                </div>
                <button
                  onClick={() => {
                    setShowAssignModal(false);
                    setSelectedDeliveryPerson('');
                  }}
                  className="text-white hover:text-indigo-200 text-2xl"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="p-5">
              <p className="text-sm text-gray-500 mb-3">
                Select an available delivery person to assign this order.
              </p>
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {deliveryPersons
                  .filter(dp => getDeliveryStatus(dp)?.toUpperCase() === 'AVAILABLE')
                  .map(dp => (
                    <label
                      key={dp.id}
                      className={`flex items-center justify-between p-4 border rounded-xl cursor-pointer transition ${
                        selectedDeliveryPerson === String(dp.id)
                          ? 'border-indigo-600 bg-indigo-50'
                          : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center">
                          <span className="text-indigo-700 font-bold">
                            {dp.name?.charAt(0).toUpperCase() || '?'}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900">{dp.name}</p>
                          <p className="text-sm text-gray-500">📞 {dp.phone}</p>
                          <div className="flex flex-wrap gap-2 mt-1">
                            <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-700">🟢 Available</span>
                            {dp.vehicleType && (
                              <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-700">🚚 {dp.vehicleType}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <input
                        type="radio"
                        name="deliveryPerson"
                        value={dp.id}
                        checked={selectedDeliveryPerson === String(dp.id)}
                        onChange={() => setSelectedDeliveryPerson(String(dp.id))}
                        className="h-5 w-5 text-indigo-600 ml-2 flex-shrink-0"
                      />
                    </label>
                  ))}
                {deliveryPersons.filter(dp => getDeliveryStatus(dp)?.toUpperCase() === 'AVAILABLE').length === 0 && (
                  <div className="text-center py-8">
                    <div className="text-4xl mb-2">🚚</div>
                    <p className="text-gray-500">No available delivery person</p>
                    <p className="text-xs text-gray-400 mt-1">Please wait or refresh</p>
                  </div>
                )}
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowAssignModal(false);
                    setSelectedDeliveryPerson('');
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAssignDelivery}
                  disabled={!selectedDeliveryPerson}
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Assign
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    
    </div>
  );
};

export default AllOrders;