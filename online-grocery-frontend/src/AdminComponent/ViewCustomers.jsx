// src/AdminComponent/ViewCustomers.jsx

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useDeferredValue,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Phone, Users, Search, Eye } from 'lucide-react';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';
import toast from 'react-hot-toast';

const getFullNameParts = (fullName) => {
  if (!fullName) return { firstName: '—', lastName: '' };
  const parts = fullName.trim().split(' ');
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
};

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

const normalizePhone = (phone) => String(phone ?? '').replace(/\D/g, '');

const ViewCustomers = () => {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const deferredSearch = useDeferredValue(searchTerm);
  const abortControllerRef = useRef(null);

  const fetchCustomers = useCallback(async () => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await api.get('/users', { signal: controller.signal });

      const users = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
          ? res.data
          : [];

      const filtered = users.filter(u => u.role?.toUpperCase() === 'CUSTOMER');

      const customersWithAddress = filtered
        .map(customer => ({
          ...customer,
          displayAddress: formatAddress(customer),
        }))
        .sort((a, b) => a.name?.localeCompare(b.name) ?? 0);

      setCustomers(customersWithAddress);
    } catch (err) {
      if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') return;
      console.error('Error fetching customers:', err);
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
    return () => {
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, [fetchCustomers]);

  const filteredCustomers = useMemo(() => {
    const search = deferredSearch.trim().toLowerCase();
    const searchPhone = normalizePhone(search);
    return customers.filter(customer => {
      const name = (customer.name ?? '').toLowerCase();
      const email = (customer.email ?? '').toLowerCase();
      const phone = normalizePhone(customer.phone);
      return name.includes(search) || email.includes(search) || phone.includes(searchPhone);
    });
  }, [customers, deferredSearch]);

  const stats = useMemo(() => ({
    total: customers.length,
    showing: filteredCustomers.length,
  }), [customers, filteredCustomers]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-8 w-48 bg-slate-200 rounded mb-2"></div>
            <div className="h-4 w-64 bg-slate-200 rounded mb-6"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
              <div className="h-24 bg-slate-200 rounded-xl"></div>
              <div className="h-24 bg-slate-200 rounded-xl"></div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center space-x-4">
                    <div className="h-10 w-10 bg-slate-200 rounded-full"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-3/4 bg-slate-200 rounded"></div>
                      <div className="h-3 w-1/2 bg-slate-200 rounded"></div>
                    </div>
                    <div className="h-8 w-16 bg-slate-200 rounded"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* ===== HEADER ===== */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">Customers</h1>
            <p className="text-slate-500 text-sm mt-1">View and manage registered customers.</p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, email or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-700 focus:border-blue-700 outline-none transition"
            />
          </div>
        </div>

        {/* ===== STATS CARDS ===== */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 font-medium">Total Customers</p>
                <h2 className="text-4xl font-bold text-slate-800 mt-2">{stats.total}</h2>
              </div>
              <div className="h-12 w-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-700" />
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 font-medium">Showing Results</p>
                <h2 className="text-4xl font-bold text-slate-800 mt-2">{stats.showing}</h2>
              </div>
              <div className="h-12 w-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <Search className="w-6 h-6 text-blue-700" />
              </div>
            </div>
          </div>
        </div>

        {/* ===== TABLE ===== */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          {customers.length === 0 ? (
            <div className="text-center py-20">
              <Users className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-slate-700">No Customers Found</h3>
              <p className="text-slate-500 text-sm mt-1">There are no registered customers available.</p>
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="text-center py-20">
              <Search className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-slate-700">No Matching Customers</h3>
              <p className="text-slate-500 text-sm mt-1">Try adjusting your search.</p>
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <table className="min-w-full divide-y divide-slate-200">
                {/* Dark Blue Header */}
                <thead className="sticky top-0 z-10 bg-blue-800 border-b border-blue-900">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-white">Customer</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-white">Email</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-white">Phone</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-white">Address</th>
                    <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider text-white">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCustomers.map((customer) => {
                    const { firstName } = getFullNameParts(customer.name);
                    const fullName = customer.name || '—';

                    return (
                      <tr key={customer.id ?? customer.email} className="hover:bg-blue-50 transition-colors duration-150">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-semibold text-sm">
                              {firstName?.[0]?.toUpperCase() || '?'}
                            </div>
                            <div>
                              <p className="font-medium text-slate-800">{fullName}</p>
                              <p className="text-xs text-slate-500">ID #{customer.id}</p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-slate-700 text-sm">
                            <Mail className="w-4 h-4 text-slate-400" />
                            {customer.email || 'Not Provided'}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-slate-700 text-sm">
                            <Phone className="w-4 h-4 text-slate-400" />
                            {customer.phone || 'Not Provided'}
                          </div>
                        </td>

                        <td className="px-6 py-4 text-sm text-slate-700">
                          {customer.displayAddress === 'Not provided' ? (
                            <span className="text-slate-400 italic">Not provided</span>
                          ) : (
                            customer.displayAddress
                          )}
                        </td>

                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() => navigate(`/admin/customers/${customer.id}`)}
                            aria-label={`View ${fullName}`}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 text-white hover:bg-blue-800 hover:shadow-md active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200 text-sm font-medium"
                          >
                            <Eye className="w-4 h-4" />
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ===== FOOTER ===== */}
        {customers.length > 0 && (
          <div className="mt-5 text-sm text-slate-500 text-center sm:text-left">
            Displaying <strong className="text-slate-700">{stats.showing}</strong> of{' '}
            <strong className="text-slate-700">{stats.total}</strong> customers
          </div>
        )}
      </div>

      
    </div>
  );
};

export default ViewCustomers;