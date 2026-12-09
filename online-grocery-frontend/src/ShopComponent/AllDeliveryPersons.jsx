// src/ShopComponent/AllDeliveryPersons.jsx

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';


// ========== CONSTANTS ==========
const STATUS_DISPLAY = {
  AVAILABLE: { label: 'Available', color: 'bg-green-100 text-green-700', icon: '🟢' },
  BUSY: { label: 'Busy', color: 'bg-yellow-100 text-yellow-700', icon: '🟡' },
  OFFLINE: { label: 'Offline', color: 'bg-gray-100 text-gray-700', icon: '⚫' },
};

const DEFAULT_STATUS = { label: '—', color: 'bg-gray-100 text-gray-700', icon: '⚪' };

// ========== HELPERS ==========
const getStatusInfo = (status) => {
  if (!status) return DEFAULT_STATUS;
  const key = status.toUpperCase();
  return STATUS_DISPLAY[key] || DEFAULT_STATUS;
};

const formatDate = (dateString) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const getInitials = (name) => {
  if (!name || name.trim() === '') return '?';
  return name.trim().charAt(0).toUpperCase();
};

// ========== COMPONENT ==========
const AllDeliveryPersons = () => {
  const [deliveryPersons, setDeliveryPersons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // ---- Data fetching with signal ----
  const fetchDeliveryPersons = useCallback(async (signal) => {
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Authentication token missing. Please login again.');
        setLoading(false);
        return;
      }

     
      const response = await api.get('/delivery/available', { signal });
      const persons = response.data?.data || response.data || [];
      setDeliveryPersons(persons);
    } catch (err) {
      if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') {
        console.log('Fetch aborted');
        return;
      }
      console.error('❌ API Error:', err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        localStorage.clear();
        window.location.href = '/login';
        return;
      }
      setError(err.response?.data?.message || 'Failed to load delivery persons.');
      toast.error('Failed to load delivery persons');
    } finally {
      setLoading(false);
    }
  }, []);

  // ---- AbortController ----
  useEffect(() => {
    const abortController = new AbortController();

    const load = async () => {
      await fetchDeliveryPersons(abortController.signal);
    };

    load();

    return () => {
      abortController.abort();
    };
  }, [fetchDeliveryPersons]);

  // ---- Derived state ----
  const filteredPersons = useMemo(() => {
    if (!searchTerm.trim()) return deliveryPersons;
    const term = searchTerm.toLowerCase();
    return deliveryPersons.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(term) ||
        (p.email || '').toLowerCase().includes(term) ||
        (p.phone || '').includes(term)
    );
  }, [deliveryPersons, searchTerm]);

  const stats = useMemo(() => {
    const total = deliveryPersons.length;
    const available = deliveryPersons.filter(
      (p) => (p.deliveryStatus || p.status)?.toUpperCase() === 'AVAILABLE'
    ).length;
    const busy = deliveryPersons.filter(
      (p) => (p.deliveryStatus || p.status)?.toUpperCase() === 'BUSY'
    ).length;
    return { total, available, busy };
  }, [deliveryPersons]);

  // ---- Handlers ----
  const handleViewDetails = useCallback((person) => {
    setSelectedPerson(person);
    setShowDetailsModal(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setShowDetailsModal(false);
    setSelectedPerson(null);
  }, []);

  const getFullAddress = useCallback((p) => {
    const parts = [];
    if (p.address && p.address !== '—') parts.push(p.address);
    if (p.district && p.district !== '—') parts.push(p.district);
    if (p.city && p.city !== '—') parts.push(p.city);
    if (p.state && p.state !== '—') parts.push(p.state);
    if (p.pincode && p.pincode !== '—') parts.push(p.pincode);
    return parts.length > 0 ? parts.join(', ') : '—';
  }, []);

  // ---- Render ----
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin h-10 w-10 border-4 border-emerald-600 border-t-transparent rounded-full" />
        </div>
     
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">🚚 Delivery Partners</h1>
            <p className="text-gray-600 text-sm mt-1">
              View approved and available delivery partners
            </p>
          </div>
          {/* No action buttons – pure view */}
        </div>

        {/* Search */}
        <div className="mb-6">
          <input
            type="text"
            placeholder="🔍 Search by name, email or phone..."
            className="w-full max-w-md px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search delivery persons"
          />
        </div>

        {/* Stats */}
        {!error && deliveryPersons.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
            <div className="bg-white p-5 rounded-xl shadow border border-gray-200">
              <p className="text-gray-500 text-sm">Total Delivery Persons</p>
              <h2 className="text-3xl font-bold text-emerald-600 mt-2">{stats.total}</h2>
            </div>
            <div className="bg-white p-5 rounded-xl shadow border border-gray-200">
              <p className="text-gray-500 text-sm">Available</p>
              <h2 className="text-3xl font-bold text-green-600 mt-2">{stats.available}</h2>
            </div>
            <div className="bg-white p-5 rounded-xl shadow border border-gray-200">
              <p className="text-gray-500 text-sm">Busy</p>
              <h2 className="text-3xl font-bold text-yellow-600 mt-2">{stats.busy}</h2>
            </div>
          </div>
        )}

        {/* Error / Empty */}
        {error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
            <div className="text-3xl mb-2">⚠️</div>
            <p className="text-red-700 font-medium">{error}</p>
            <button
              onClick={() => navigate('/shop')}
              className="mt-3 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm transition"
            >
              Go to Dashboard
            </button>
          </div>
        ) : deliveryPersons.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 text-center py-16">
            <div className="text-5xl mb-3">🚚</div>
            <h3 className="text-lg font-semibold text-gray-900">No Delivery Persons Found</h3>
            <p className="text-gray-500 text-sm mt-1">No approved and available delivery persons at the moment</p>
          </div>
        ) : (
          <>
            {/* Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gradient-to-r from-emerald-600 to-green-600">
                      <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase">Name</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase">Email</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase">Phone</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase">Address</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase">Status</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase">Joined</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredPersons.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50 transition">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-full bg-emerald-100 flex items-center justify-center">
                              <span className="text-emerald-700 font-bold text-sm">
                                {getInitials(p.name)}
                              </span>
                            </div>
                            <span className="text-sm font-medium text-gray-900">{p.name || '—'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{p.email || '—'}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{p.phone || '—'}</td>
                        <td className="px-6 py-4 text-sm text-gray-600 max-w-xs">
                          <div className="truncate max-w-[200px]" title={getFullAddress(p)}>
                            {getFullAddress(p)}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {(() => {
                            const status = (p.deliveryStatus || p.status);
                            const info = getStatusInfo(status);
                            return (
                              <span className={`px-2 py-1 text-xs rounded-lg font-medium ${info.color}`}>
                                {info.icon} {info.label}
                              </span>
                            );
                          })()}
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-gray-700">
                          {formatDate(p.approvedAt || p.updatedAt || p.createdAt)}
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => handleViewDetails(p)}
                            className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-sm font-semibold hover:bg-emerald-100 transition"
                          >
                            👁 View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="mt-4 text-sm text-gray-500 text-right" role="status">
              Showing {filteredPersons.length} of {deliveryPersons.length} delivery persons
            </p>
          </>
        )}
      </div>

      {/* Details Modal */}
      {showDetailsModal && selectedPerson && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-900">Delivery Person Details</h2>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="h-16 w-16 rounded-full bg-emerald-100 flex items-center justify-center">
                  <span className="text-emerald-700 font-bold text-2xl">{getInitials(selectedPerson.name)}</span>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{selectedPerson.name || '—'}</h3>
                  <p className="text-sm text-gray-500">ID: {selectedPerson.id}</p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase">Email</label>
                    <p className="text-sm text-gray-900 mt-1">{selectedPerson.email || '—'}</p>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase">Phone</label>
                    <p className="text-sm text-gray-900 mt-1">{selectedPerson.phone || '—'}</p>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase">Address</label>
                  <p className="text-sm text-gray-900 mt-1">{getFullAddress(selectedPerson)}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase">Status</label>
                    <div className="mt-1">
                      {(() => {
                        const status = (selectedPerson.deliveryStatus || selectedPerson.status);
                        const info = getStatusInfo(status);
                        return <span className={`px-2 py-1 text-xs rounded-lg font-medium ${info.color}`}>{info.icon} {info.label}</span>;
                      })()}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase">Joined On</label>
                    <p className="text-sm text-gray-900 mt-1 font-medium">
                      {formatDate(selectedPerson.approvedAt || selectedPerson.updatedAt || selectedPerson.createdAt)}
                    </p>
                  </div>
                </div>
                {selectedPerson.vehicleNumber && (
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase">Vehicle Number</label>
                    <p className="text-sm text-gray-900 mt-1">{selectedPerson.vehicleNumber}</p>
                  </div>
                )}
                {selectedPerson.vehicleType && (
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase">Vehicle Type</label>
                    <p className="text-sm text-gray-900 mt-1">{selectedPerson.vehicleType}</p>
                  </div>
                )}
              </div>
            </div>
            <div className="border-t border-gray-200 px-6 py-4 bg-gray-50 rounded-b-2xl">
              <button onClick={handleCloseModal} className="w-full px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white font-medium rounded-lg transition">Close</button>
            </div>
          </div>
        </div>
      )}

    
    </div>
  );
};

export default AllDeliveryPersons;