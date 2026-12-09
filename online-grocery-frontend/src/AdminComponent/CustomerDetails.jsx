import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin, User, Shield, CheckCircle, XCircle } from 'lucide-react';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';
import Footer from '../PageComponent/Footer';
import toast from 'react-hot-toast';

// ===== Helper =====
const formatAddress = (customer) => {
  return [
    customer.address,
    customer.city,
    customer.state,
    customer.pincode,
  ]
    .filter(Boolean)
    .map(value => value.trim())
    .join(', ') || 'Not provided';
};

const CustomerDetails = () => {
  const { id } = useParams();
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const abortControllerRef = useRef(null);

  const fetchCustomerDetails = useCallback(async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    try {
      const response = await api.get(`/users/${id}`, { signal: controller.signal });

      if (response.data.success) {
        setCustomer(response.data.data);
      } else {
        toast.error('Failed to load customer details');
      }
    } catch (error) {
      if (error.name === 'AbortError' || error.code === 'ERR_CANCELED') return;
      console.error('Error fetching customer:', error);
      toast.error('Failed to load customer details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchCustomerDetails();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchCustomerDetails]);

  // ===== Loading Skeleton =====
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-6 w-32 bg-slate-200 rounded mb-6"></div>
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="bg-slate-200 h-28"></div>
              <div className="p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[...Array(8)].map((_, i) => (
                    <div key={i}>
                      <div className="h-4 w-20 bg-slate-200 rounded mb-2"></div>
                      <div className="h-6 w-40 bg-slate-200 rounded"></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-8 text-center">
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-12">
            <User className="w-16 h-16 text-slate-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-slate-700">Customer not found</h2>
            <p className="text-slate-500 mt-2">The customer you're looking for doesn't exist.</p>
            <Link
              to="/admin/customers"
              className="inline-flex items-center gap-2 mt-6 text-blue-700 hover:text-blue-800 font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Customers
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const fullAddress = formatAddress(customer);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 py-8">

        {/* ===== Back Button – Blue ===== */}
        <Link
          to="/admin/customers"
          className="inline-flex items-center gap-2 text-blue-700 hover:text-blue-800 font-medium mb-6 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Customers
        </Link>

        {/* ===== Customer Card ===== */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">

          {/* Header – Dark Blue (matching ViewCustomers table) */}
          <div className="bg-blue-800 px-8 py-6">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-white/20 flex items-center justify-center text-white text-2xl font-bold">
                {customer.name?.charAt(0).toUpperCase() || '?'}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">{customer.name || 'Unknown'}</h1>
                <p className="text-blue-200 text-sm mt-0.5">Customer ID: #{customer.id}</p>
              </div>
            </div>
          </div>

          {/* Body – Details Grid */}
          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              {/* Email */}
              <div>
                <label className="text-sm text-slate-500 flex items-center gap-1.5">
                  <Mail className="w-4 h-4" />
                  Email
                </label>
                <p className="text-base font-medium text-slate-800 mt-1">
                  {customer.email || '—'}
                </p>
              </div>

              {/* Phone */}
              <div>
                <label className="text-sm text-slate-500 flex items-center gap-1.5">
                  <Phone className="w-4 h-4" />
                  Phone
                </label>
                <p className="text-base font-medium text-slate-800 mt-1">
                  {customer.phone || '—'}
                </p>
              </div>

              {/* Full Address */}
              <div className="md:col-span-2">
                <label className="text-sm text-slate-500 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  Address
                </label>
                <p className="text-base text-slate-800 mt-1">
                  {fullAddress}
                </p>
              </div>

              {/* Role */}
              <div>
                <label className="text-sm text-slate-500 flex items-center gap-1.5">
                  <Shield className="w-4 h-4" />
                  Role
                </label>
                <p className="text-base font-medium text-slate-800 mt-1">
                  {customer.role || 'CUSTOMER'}
                </p>
              </div>

              {/* Status – Active/Inactive (green/red) */}
              <div>
                <label className="text-sm text-slate-500 flex items-center gap-1.5">
                  <User className="w-4 h-4" />
                  Status
                </label>
                <p className={`text-base font-medium mt-1 flex items-center gap-2 ${
                  customer.active ? 'text-emerald-600' : 'text-red-600'
                }`}>
                  {customer.active ? (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      <span>Active</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-5 h-5" />
                      <span>Inactive</span>
                    </>
                  )}
                </p>
              </div>

            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default CustomerDetails;