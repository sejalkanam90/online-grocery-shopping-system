// src/CustomerComponent/GrocerMartPaymentModal.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';


const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_RZkwDvdhsBTUfQ';

const loadRazorpayScript = () => {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error('Failed to load Razorpay SDK'));
    document.body.appendChild(script);
  });
};

const GrocerMartPaymentModal = ({
  isOpen,
  onClose,
  totalAmount,    
  userId,
  addressId,
  onPaymentSuccess,
}) => {
  const [loading, setLoading] = useState(false);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (isOpen) {
      loadRazorpayScript()
        .then(() => setScriptLoaded(true))
        .catch((err) => {
          console.error('Razorpay load error:', err);
          toast.error('Payment service unavailable. Please try again.');
        });
    }
  }, [isOpen]);

  // 1. Place order – backend creates Order + Razorpay Order
  const placeOrder = async () => {
    try {
      const response = await api.post(
        `/orders/${userId}/place`,
        {
          addressId: addressId,
          paymentMethod: 'RAZORPAY',
          deliveryNotes: '',
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      console.log('🟢 placeOrder response:', response.data);

      if (response.data?.success) {
        return response.data.data; // OrderResponse (id, razorpayOrderId, finalAmount, ...)
      } else {
        throw new Error(response.data?.message || 'Failed to place order');
      }
    } catch (error) {
      console.error('❌ Place order error:', error);
      throw new Error(error.response?.data?.message || 'Failed to create order');
    }
  };

  // 2. Confirm payment after Razorpay success
  const confirmPayment = async (orderId, razorpayPaymentId, razorpayOrderId, signature) => {
    try {
      const response = await api.post(
        `/orders/${orderId}/confirm-payment`,
        {
          razorpayPaymentId,
          razorpayOrderId,
          signature,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      console.log('🟢 confirmPayment response:', response.data);

      if (response.data?.success) {
        return response.data.data;
      } else {
        throw new Error(response.data?.message || 'Payment verification failed');
      }
    } catch (error) {
      console.error('❌ Confirm payment error:', error);
      throw new Error(error.response?.data?.message || 'Payment verification failed');
    }
  };

  // Main payment handler
  const handleRazorpayPayment = async () => {
    if (!scriptLoaded) {
      toast.error('Payment service is loading. Please wait.');
      return;
    }
    if (!addressId) {
      toast.error('Please select a delivery address');
      return;
    }

    setLoading(true);
    try {
      // 1. Place order & get backend data
      const orderData = await placeOrder();
      
      console.log('📦 Order Data:', orderData);

      const orderId = orderData.id;
      const razorpayOrderId = orderData.razorpayOrderId;
      
     
      const razorpayAmount = Math.round(orderData.finalAmount * 100);

      if (!razorpayOrderId) {
        throw new Error('Razorpay order ID not received from backend');
      }

      console.log('✅ Razorpay Order ID:', razorpayOrderId);
      console.log('✅ Amount (paise):', razorpayAmount);

      const user = JSON.parse(localStorage.getItem('user') || '{}');

      // 2. Razorpay options
      const options = {
        key: RAZORPAY_KEY_ID,
        amount: razorpayAmount,                 
        currency: 'INR',
        name: 'Grocery Mart',
        description: `Order #${orderId}`,
        order_id: razorpayOrderId,
        handler: async (response) => {
          console.log('✅ Razorpay Response:', response);

          const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = response;

          try {
            // 3. Verify & confirm on backend
            await confirmPayment(orderId, razorpay_payment_id, razorpay_order_id, razorpay_signature);

            toast.success('✅ Payment & Order confirmed successfully!');
            if (onPaymentSuccess) {
              onPaymentSuccess(orderData);
            }
            onClose();
            navigate('/customer/orders');
          } catch (err) {
            console.error('❌ Post-payment error:', err);
            toast.error(err.message || 'Payment succeeded but order confirmation failed. Contact support.');
            setLoading(false);
          }
        },
        prefill: {
          name: user?.name || 'Customer',
          email: user?.email || 'customer@example.com',
          contact: user?.phone || '9999999999',
        },
        theme: { color: '#16a34a' },
        modal: {
          ondismiss: () => {
            console.log('⚠️ Razorpay modal dismissed');
            setLoading(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (response) => {
        console.error('❌ Razorpay payment failed:', response.error);
        toast.error(response.error?.description || 'Payment failed');
        setLoading(false);
      });
      rzp.open();

      
    } catch (error) {
      console.error('❌ Payment initiation error:', error);
      toast.error(error.message || 'Unable to start payment. Please try again.');
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={loading ? undefined : onClose}
    >
      <div
        className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center mb-4">
          <h2 className="text-2xl font-bold text-emerald-600">GrocerMart PAY</h2>
          <p className="text-4xl font-bold text-gray-800 my-3">₹{totalAmount}</p>
          <p className="text-sm text-gray-500">Pay securely via Razorpay</p>
        </div>

        <div className="bg-gray-50 rounded-xl p-4 mb-4 text-sm text-gray-600 text-center">
          <p>🔒 You will be redirected to Razorpay secure checkout.</p>
          <p className="text-xs text-gray-400 mt-1">Test Mode: Use test card/UPI</p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 px-4 py-3 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 transition disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleRazorpayPayment}
            disabled={loading || !addressId}
            className="flex-1 px-4 py-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                Processing...
              </>
            ) : (
              `Pay ₹${totalAmount}`
            )}
          </button>
        </div>

        {!addressId && (
          <p className="text-amber-600 text-xs text-center mt-2">
            ⚠️ Please select a delivery address before paying.
          </p>
        )}

        <div className="mt-3 text-center text-xs text-gray-400">
          🔒 Secured by Razorpay
        </div>
      </div>
    </div>
  );
};

export default GrocerMartPaymentModal;