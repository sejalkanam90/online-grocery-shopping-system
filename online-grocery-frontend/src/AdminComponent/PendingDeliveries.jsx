// src/AdminComponent/PendingDeliveries.jsx
// ✅ Navbar added, Footer removed (global from App.jsx)
// ✅ Teal Table Header – Professional & Fresh
// ✅ Optimized column widths – proper spacing
// ✅ Columns always visible – even in empty state

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';
// ❌ import Footer removed
import {
  Search,
  Eye,
  CheckCircle,
  XCircle,
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Loader,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  UserPlus,
} from 'lucide-react';

// ===== Memoized Confirmation Modal =====
const ConfirmationModal = React.memo(({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
  cancelText,
  loading,
  confirmColor = 'red',
}) => {
  if (!isOpen) return null;
  const colorClasses =
    confirmColor === 'emerald'
      ? 'bg-emerald-600 hover:bg-emerald-700'
      : 'bg-red-600 hover:bg-red-700';

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-2">{title}</h3>
        <p className="text-gray-600 mb-6">{message}</p>
        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition disabled:opacity-50"
            disabled={loading}
          >
            {cancelText || 'Cancel'}
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 text-white rounded-lg transition disabled:opacity-50 ${colorClasses}`}
            disabled={loading}
          >
            {loading ? 'Please wait...' : confirmText || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
});
ConfirmationModal.displayName = 'ConfirmationModal';

// ===== Main Component =====
const PendingDeliveries = () => {
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedDelivery, setSelectedDelivery] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Action loading states
  const [approvingId, setApprovingId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);

  // Confirmation modal state
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    deliveryId: null,
    action: null,
    name: '',
  });

  // Debounce timer ref
  const debounceTimerRef = useRef(null);

  // ===== Helpers =====
  const formatDate = useCallback((dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }, []);

  const getFullAddress = useCallback((delivery) => {
    const parts = [];
    if (delivery.address) parts.push(delivery.address);
    if (delivery.city) parts.push(delivery.city);
    if (delivery.state) parts.push(delivery.state);
    if (delivery.pincode) parts.push(delivery.pincode);
    return parts.length ? parts.join(', ') : 'Not provided';
  }, []);

  // ===== Fetch pending deliveries =====
  const fetchPendingDeliveries = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/deliveries/pending');
      if (response.data?.success) {
        const data = (response.data.data || [])
          .slice()
          .sort((a, b) => b.id - a.id);
        setDeliveries(data);
        setCurrentPage(1);
      } else {
        toast.error('Failed to load pending deliveries');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error loading data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPendingDeliveries();
  }, [fetchPendingDeliveries]);

  // ===== Debounced Search =====
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 300);
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchTerm]);

  // ===== Derived: filtered deliveries =====
  const filtered = useMemo(() => {
    if (!debouncedSearch.trim()) return deliveries;
    const lower = debouncedSearch.toLowerCase();
    return deliveries.filter((d) => {
      const address = getFullAddress(d).toLowerCase();
      return (
        d.name?.toLowerCase().includes(lower) ||
        d.email?.toLowerCase().includes(lower) ||
        d.phone?.includes(debouncedSearch) ||
        address.includes(lower)
      );
    });
  }, [deliveries, debouncedSearch, getFullAddress]);

  // ===== Pagination derived values =====
  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(filtered.length / itemsPerPage)),
    [filtered.length, itemsPerPage]
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [filtered.length, totalPages, currentPage]);

  const currentItems = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filtered.slice(startIndex, startIndex + itemsPerPage);
  }, [filtered, currentPage, itemsPerPage]);

  // ===== Smart pagination =====
  const pageNumbers = useMemo(() => {
    const total = totalPages;
    const current = currentPage;
    const delta = 1;
    const pages = [];

    if (total <= 7) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      if (current > 3) pages.push('...');
      const start = Math.max(2, current - delta);
      const end = Math.min(total - 1, current + delta);
      for (let i = start; i <= end; i++) {
        if (i === 1 || i === total) continue;
        pages.push(i);
      }
      if (current < total - 2) pages.push('...');
      if (total > 1) pages.push(total);
    }
    return pages;
  }, [currentPage, totalPages]);

  const goToPage = useCallback((page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  }, [totalPages]);

  // ===== Remove delivery & adjust page =====
  const removeDeliveryAndAdjustPage = useCallback((deliveryId) => {
    setDeliveries((prev) => {
      const newList = prev.filter((d) => d.id !== deliveryId);
      const newTotalPages = Math.max(1, Math.ceil(newList.length / itemsPerPage));
      if (currentPage > newTotalPages) {
        setCurrentPage(newTotalPages);
      }
      return newList;
    });
  }, [currentPage, itemsPerPage]);

  // ===== Approve action =====
  const handleApprove = useCallback(async (deliveryId) => {
    setApprovingId(deliveryId);
    try {
      const response = await api.patch(`/admin/deliveries/${deliveryId}/approve`);
      if (response.data?.success) {
        toast.success('Delivery boy approved successfully!');
        removeDeliveryAndAdjustPage(deliveryId);
      } else {
        toast.error(response.data?.message || 'Approval failed');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error approving');
    } finally {
      setApprovingId(null);
      closeConfirmModal();
    }
  }, [removeDeliveryAndAdjustPage]);

  // ===== Reject action =====
  const handleReject = useCallback(async (deliveryId) => {
    setRejectingId(deliveryId);
    try {
      const response = await api.patch(`/admin/deliveries/${deliveryId}/reject`);
      if (response.data?.success) {
        toast.success('Delivery boy rejected.');
        removeDeliveryAndAdjustPage(deliveryId);
      } else {
        toast.error(response.data?.message || 'Rejection failed');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error rejecting');
    } finally {
      setRejectingId(null);
      closeConfirmModal();
    }
  }, [removeDeliveryAndAdjustPage]);

  // ===== Confirmation modal handlers =====
  const openConfirmModal = useCallback((deliveryId, action, name) => {
    setConfirmModal({ isOpen: true, deliveryId, action, name });
  }, []);

  const closeConfirmModal = useCallback(() => {
    setConfirmModal({ isOpen: false, deliveryId: null, action: null, name: '' });
  }, []);

  const confirmAction = useCallback(() => {
    const { deliveryId, action } = confirmModal;
    if (action === 'approve') handleApprove(deliveryId);
    else if (action === 'reject') handleReject(deliveryId);
  }, [confirmModal, handleApprove, handleReject]);

  // ===== Detail modal handlers =====
  const openModal = useCallback((delivery) => {
    setSelectedDelivery(delivery);
    setIsModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedDelivery(null);
  }, []);

  // ===== ESC key handler =====
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        if (isModalOpen) closeModal();
        if (confirmModal.isOpen) closeConfirmModal();
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isModalOpen, confirmModal.isOpen, closeModal, closeConfirmModal]);

  // ===== Action in progress =====
  const isActionInProgress = useMemo(() => {
    return approvingId !== null || rejectingId !== null;
  }, [approvingId, rejectingId]);

  const isItemActionInProgress = useCallback((id) => {
    return approvingId === id || rejectingId === id;
  }, [approvingId, rejectingId]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ✅ Navbar added */}
      <Navbar />

      <div className="p-4 md:p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <UserPlus className="w-6 h-6 text-emerald-600" />
            Pending Registrations
            <span className="text-sm font-medium text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full ml-2">
              {filtered.length}
            </span>
          </h1>
          <button
            onClick={fetchPendingDeliveries}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={loading || isActionInProgress}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, email, phone or address..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            disabled={isActionInProgress}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none disabled:opacity-60 disabled:cursor-not-allowed"
          />
        </div>

        {/* ✅ Table – Teal Header with Optimized Widths */}
        <div className="overflow-x-auto bg-white rounded-xl shadow border border-gray-200">
          <table className="w-full min-w-[850px] divide-y divide-gray-200">
            <thead className="bg-teal-700">
              <tr>
                <th className="px-4 py-3.5 text-left text-xs font-semibold text-white uppercase tracking-wider whitespace-nowrap w-[14%]">
                  Name
                </th>
                <th className="px-4 py-3.5 text-left text-xs font-semibold text-white uppercase tracking-wider whitespace-nowrap w-[16%]">
                  Email
                </th>
                <th className="px-4 py-3.5 text-left text-xs font-semibold text-white uppercase tracking-wider whitespace-nowrap w-[10%]">
                  Phone
                </th>
                <th className="px-4 py-3.5 text-left text-xs font-semibold text-white uppercase tracking-wider hidden md:table-cell w-[22%]">
                  Address
                </th>
                <th className="px-4 py-3.5 text-left text-xs font-semibold text-white uppercase tracking-wider hidden lg:table-cell w-[10%]">
                  Registered
                </th>
                <th className="px-4 py-3.5 text-left text-xs font-semibold text-white uppercase tracking-wider whitespace-nowrap w-[8%]">
                  Status
                </th>
                <th className="px-4 py-3.5 text-center text-xs font-semibold text-white uppercase tracking-wider whitespace-nowrap w-[14%]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-4 py-12 text-center">
                    <Loader className="w-8 h-8 animate-spin text-emerald-600 mx-auto" />
                    <p className="mt-2 text-gray-500 text-sm">Loading...</p>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <UserPlus className="w-12 h-12 text-gray-300 mb-3" />
                      <p className="text-lg font-medium text-gray-700">
                        {debouncedSearch ? 'No matching delivery registrations found.' : 'All delivery partners have been reviewed.'}
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        {debouncedSearch ? 'Try adjusting your search terms.' : 'There are no pending deliveries to approve.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentItems.map((delivery) => {
                  const itemActionInProgress = isItemActionInProgress(delivery.id);
                  const fullAddress = getFullAddress(delivery);
                  return (
                    <tr key={delivery.id} className="hover:bg-teal-50 transition">
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                        {delivery.name}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 truncate max-w-[120px]" title={delivery.email}>
                        {delivery.email}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                        {delivery.phone}
                      </td>
                      <td
                        className="px-4 py-3 text-sm text-gray-600 hidden md:table-cell break-words max-w-[200px]"
                        title={fullAddress}
                      >
                        {fullAddress}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600 hidden lg:table-cell">
                        {formatDate(delivery.createdAt)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                          Pending
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openModal(delivery)}
                            disabled={itemActionInProgress || isActionInProgress}
                            className="p-1.5 rounded-full text-blue-600 hover:bg-blue-50 transition disabled:opacity-40 disabled:cursor-not-allowed"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openConfirmModal(delivery.id, 'approve', delivery.name)}
                            disabled={itemActionInProgress || isActionInProgress}
                            className="p-1.5 rounded-full text-emerald-600 hover:bg-emerald-50 transition disabled:opacity-40 disabled:cursor-not-allowed"
                            title="Approve"
                          >
                            {approvingId === delivery.id ? (
                              <Loader className="w-4 h-4 animate-spin" />
                            ) : (
                              <CheckCircle className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            onClick={() => openConfirmModal(delivery.id, 'reject', delivery.name)}
                            disabled={itemActionInProgress || isActionInProgress}
                            className="p-1.5 rounded-full text-red-600 hover:bg-red-50 transition disabled:opacity-40 disabled:cursor-not-allowed"
                            title="Reject"
                          >
                            {rejectingId === delivery.id ? (
                              <Loader className="w-4 h-4 animate-spin" />
                            ) : (
                              <XCircle className="w-4 h-4" />
                            )}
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

        {/* Pagination – only when data exists */}
        {!loading && filtered.length > 0 && totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <div className="text-sm text-gray-600">
              Showing {Math.min((currentPage - 1) * itemsPerPage + 1, filtered.length)} -{' '}
              {Math.min(currentPage * itemsPerPage, filtered.length)} of {filtered.length}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1 || isActionInProgress}
                className="p-2 rounded border border-gray-300 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {pageNumbers.map((page, index) =>
                page === '...' ? (
                  <span key={`ellipsis-${index}`} className="px-3 py-1">…</span>
                ) : (
                  <button
                    key={page}
                    onClick={() => goToPage(page)}
                    disabled={isActionInProgress}
                    className={`px-3 py-1 rounded border ${
                      page === currentPage
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'border-gray-300 hover:bg-gray-50'
                    } disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    {page}
                  </button>
                )
              )}
              <button
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages || isActionInProgress}
                className="p-2 rounded border border-gray-300 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ===== Detail Modal ===== */}
      {isModalOpen && selectedDelivery && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && closeModal()}
        >
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-xl font-bold text-gray-800">Delivery Boy Details</h2>
                <button onClick={closeModal} className="p-1 rounded-full hover:bg-gray-100 transition">
                  <XCircle className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <User className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">ID</p>
                    <p className="font-medium">{selectedDelivery.id}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <User className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">Name</p>
                    <p className="font-medium">{selectedDelivery.name}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <User className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">Role</p>
                    <p className="font-medium">{selectedDelivery.role || 'DELIVERY'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">Email</p>
                    <p className="font-medium">{selectedDelivery.email}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">Phone</p>
                    <p className="font-medium">{selectedDelivery.phone}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">Address</p>
                    <p className="font-medium">{getFullAddress(selectedDelivery)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">Registered On</p>
                    <p className="font-medium">{formatDate(selectedDelivery.createdAt)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5" />
                  <div>
                    <p className="text-sm text-gray-500">Status</p>
                    <span className="px-2 py-1 inline-flex text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">Pending</span>
                  </div>
                </div>
              </div>
              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => {
                    openConfirmModal(selectedDelivery.id, 'approve', selectedDelivery.name);
                    closeModal();
                  }}
                  disabled={isActionInProgress}
                  className="flex-1 bg-emerald-600 text-white py-2 rounded-lg hover:bg-emerald-700 transition disabled:opacity-50"
                >
                  Approve
                </button>
                <button
                  onClick={() => {
                    openConfirmModal(selectedDelivery.id, 'reject', selectedDelivery.name);
                    closeModal();
                  }}
                  disabled={isActionInProgress}
                  className="flex-1 bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 transition disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== Confirmation Modal ===== */}
      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        onClose={confirmModal.isOpen && !(approvingId || rejectingId) ? closeConfirmModal : () => {}}
        onConfirm={confirmAction}
        title={`${confirmModal.action === 'approve' ? 'Approve' : 'Reject'} ${confirmModal.name}?`}
        message={`Are you sure you want to ${confirmModal.action === 'approve' ? 'approve' : 'reject'} this delivery boy?`}
        confirmText={confirmModal.action === 'approve' ? 'Approve' : 'Reject'}
        cancelText="Cancel"
        loading={approvingId === confirmModal.deliveryId || rejectingId === confirmModal.deliveryId}
        confirmColor={confirmModal.action === 'approve' ? 'emerald' : 'red'}
      />

      
    </div>
  );
};

export default PendingDeliveries;