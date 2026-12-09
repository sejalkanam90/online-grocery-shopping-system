// src/CustomerComponent/ViewAddress.jsx
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  MapPinOff,
  Trash2,
  Edit3,
  Star,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';


// ============================================================
// CONSTANTS
// ============================================================
const ADDRESS_TYPES = {
  HOME: { label: 'Home', icon: '🏠', color: 'bg-blue-100 text-blue-700' },
  WORK: { label: 'Office', icon: '🏢', color: 'bg-purple-100 text-purple-700' },
  FAMILY: { label: 'Family', icon: '👨‍👩‍👧', color: 'bg-pink-100 text-pink-700' },
  OTHER: { label: 'Other', icon: '📍', color: 'bg-gray-100 text-gray-700' },
};

const PAGE_SIZE = 10;

// ============================================================
// HELPERS
// ============================================================
const getAuth = () => {
  if (typeof window === 'undefined') return { token: null, user: {} };
  return {
    token: localStorage.getItem('token'),
    user: JSON.parse(localStorage.getItem('user') || '{}'),
  };
};

const handleUnauthorized = (error, navigate) => {
  if (error.response?.status === 401 || error.response?.status === 403) {
    toast.error('Session expired. Please login again.');
    navigate('/login');
    return true;
  }
  return false;
};

const isCancelError = (error) => {
  return (
    error?.code === 'ERR_CANCELED' ||
    error?.name === 'CanceledError' ||
    error?.name === 'AbortError' ||
    error?.message?.includes('canceled')
  );
};

const validateLat = (value) => {
  if (value == null || value === '') return null;
  const num = Number(value);
  if (isNaN(num) || num < -90 || num > 90) return null;
  return num;
};

const validateLng = (value) => {
  if (value == null || value === '') return null;
  const num = Number(value);
  if (isNaN(num) || num < -180 || num > 180) return null;
  return num;
};

const openGoogleMaps = (lat, lng) => {
  if (lat == null || lng == null) return;
  if (typeof window !== 'undefined') {
    const url = `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }
};

// ============================================================
// SUBCOMPONENTS
// ============================================================
const AddressStatus = React.memo(({ isDefault }) => (
  isDefault ? (
    <span className="px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-semibold">
      Default
    </span>
  ) : (
    <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">
      Active
    </span>
  )
));
AddressStatus.displayName = 'AddressStatus';

const AddressTypeBadge = React.memo(({ type }) => {
  const key = type?.toUpperCase() || 'OTHER';
  const info = ADDRESS_TYPES[key] || ADDRESS_TYPES.OTHER;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${info.color}`}>
      {info.icon} {info.label}
    </span>
  );
});
AddressTypeBadge.displayName = 'AddressTypeBadge';

const AddressCoordinates = React.memo(({ lat, lng, onClick }) => {
  if (lat === null || lng === null) {
    return <span className="text-gray-400 italic text-sm">Not set</span>;
  }
  return (
    <button
      onClick={() => onClick(lat, lng)}
      className="text-emerald-600 hover:underline flex items-center gap-1 text-sm font-mono"
      aria-label="View on map"
    >
      <MapPin className="w-3 h-3" />
      {lat.toFixed(6)},{lng.toFixed(6)}
    </button>
  );
});
AddressCoordinates.displayName = 'AddressCoordinates';

// ----- Table Row (Action column: Edit + Delete) ✅ UPDATED -----
const AddressTableRow = React.memo(({
  address,
  isDeleting,
  onDeleteClick,
  onEditClick,
  isAnyLoading,
  lat,
  lng,
}) => {
  const addrLine1 = address?.addressLine1 || address?.address_line1 || '—';
  const addrLine2 = address?.addressLine2 || address?.address_line2 || '';
  const landmark = address?.landmark || address?.addressLine2 || '—';
  const city = address?.city || '—';
  const receiver = address?.receiverName || address?.receiver_name || '—';
  const phone = address?.phoneNumber || address?.phone_number || '—';
  const type = address?.addressType || address?.address_type || 'OTHER';
  const isDefault = address?.isDefault || address?.is_default || false;

  return (
    <tr className="hover:bg-gray-50 transition">
      <td className="px-4 py-3 text-sm text-gray-700">
        {addrLine1}
        {addrLine2 && <div className="text-xs text-gray-500 mt-0.5">{addrLine2}</div>}
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">{landmark}</td>
      <td className="px-4 py-3 text-sm text-gray-600">{city}</td>
      <td className="px-4 py-3 text-sm text-gray-700 font-medium">{receiver}</td>
      <td className="px-4 py-3 text-sm text-gray-600">{phone}</td>
      <td className="px-4 py-3"><AddressTypeBadge type={type} /></td>
      <td className="px-4 py-3">
        <AddressCoordinates lat={lat} lng={lng} onClick={openGoogleMaps} />
      </td>
      <td className="px-4 py-3"><AddressStatus isDefault={isDefault} /></td>
     
      <td className="px-4 py-3">
        <div className="flex items-center gap-2 justify-center">
          {/* ✅ Edit Button */}
          <button
            onClick={() => onEditClick(address)}
            disabled={isAnyLoading}
            className="text-blue-500 hover:text-blue-700 transition disabled:opacity-50"
            title="Edit Address"
          >
            <Edit3 size={18} />
          </button>
          
          {/* Delete Button */}
          <button
            onClick={() => onDeleteClick(address)}
            disabled={isAnyLoading}
            className="text-red-500 hover:text-red-600 transition disabled:opacity-50"
            title="Delete Address"
          >
            {isDeleting ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
          </button>
        </div>
      </td>
    </tr>
  );
});
AddressTableRow.displayName = 'AddressTableRow';

// ============================================================
// DELETE MODAL
// ============================================================
const ConfirmDeleteModal = React.memo(({ open, onConfirm, onCancel, address, isLoading }) => {
  const cancelRef = useRef(null);
  const modalRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement;
      setTimeout(() => cancelRef.current?.focus(), 50);
    } else if (previousFocusRef.current) {
      previousFocusRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleTab = (e) => {
      if (e.key !== 'Tab') return;
      const focusable = modalRef.current?.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleTab);
    return () => document.removeEventListener('keydown', handleTab);
  }, [open]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && open && !isLoading) {
        onCancel();
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, isLoading, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={isLoading ? undefined : onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        ref={modalRef}
        className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center mb-4">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <Trash2 className="w-8 h-8 text-red-600" />
          </div>
          <h3 id="modal-title" className="text-xl font-bold text-gray-800">
            {isLoading ? 'Deleting...' : 'Delete Address?'}
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            {isLoading
              ? 'Please wait while the address is being deleted.'
              : `Are you sure you want to delete "${address?.addressLine1 || 'this address'}"? This action cannot be undone.`}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            ref={cancelRef}
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            {isLoading ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
});
ConfirmDeleteModal.displayName = 'ConfirmDeleteModal';

// ============================================================
// MAIN COMPONENT
// ============================================================
const ViewAddress = () => {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [addressToDelete, setAddressToDelete] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const navigate = useNavigate();

  // ---- Sort: default first, then newest ----
  const sortedAddresses = useMemo(() => {
    return [...addresses].sort((a, b) => {
      const aDefault = a.isDefault || false;
      const bDefault = b.isDefault || false;
      if (aDefault !== bDefault) return Number(bDefault) - Number(aDefault);
      return (b.id || 0) - (a.id || 0);
    });
  }, [addresses]);

  // ---- Process coordinates ----
  const processedAddresses = useMemo(() => {
    return sortedAddresses.map((a) => ({
      ...a,
      lat: validateLat(a.latitude),
      lng: validateLng(a.longitude),
    }));
  }, [sortedAddresses]);

  // ---- Pagination ----
  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(processedAddresses.length / PAGE_SIZE)),
    [processedAddresses.length]
  );

  const paginatedAddresses = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    const end = start + PAGE_SIZE;
    return processedAddresses.slice(start, end);
  }, [processedAddresses, currentPage]);

  const pageNumbers = useMemo(() => {
    const pages = [];
    const total = totalPages;
    const current = currentPage;
    const maxVisible = 5;
    if (total <= maxVisible + 2) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      if (current > 3) pages.push('…');
      const start = Math.max(2, current - 1);
      const end = Math.min(total - 1, current + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (current < total - 2) pages.push('…');
      pages.push(total);
    }
    return pages;
  }, [totalPages, currentPage]);

  const goToPage = useCallback((page) => {
    if (page >= 1 && page <= totalPages) setCurrentPage(page);
  }, [totalPages]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  // ---- fetchAddresses ----
  const fetchAddresses = useCallback(async () => {
    const { token, user } = getAuth();
    if (!user?.id || !token) {
      toast.error('Please login to view addresses');
      navigate('/login');
      return;
    }
    try {
      const response = await api.get(`/addresses/${user.id}`);
      let addressesData = [];
      if (response.data?.success && Array.isArray(response.data.data)) {
        addressesData = response.data.data;
      } else if (Array.isArray(response.data)) {
        addressesData = response.data;
      } else if (response.data?.addresses && Array.isArray(response.data.addresses)) {
        addressesData = response.data.addresses;
      } else if (response.data?.data && Array.isArray(response.data.data)) {
        addressesData = response.data.data;
      }
      setAddresses(addressesData);
    } catch (error) {
      if (isCancelError(error)) return;
      if (handleUnauthorized(error, navigate)) return;
      toast.error('Failed to load addresses');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  // ---- Delete handlers ----
  const handleDeleteClick = useCallback((address) => {
    setAddressToDelete(address);
    setShowDeleteModal(true);
  }, []);

  const handleDeleteCancel = useCallback(() => {
    if (!deletingId) {
      setShowDeleteModal(false);
      setAddressToDelete(null);
    }
  }, [deletingId]);

  const handleDeleteConfirm = useCallback(async () => {
    if (!addressToDelete || deletingId) return;
    const { token, user } = getAuth();
    if (!user?.id || !token) {
      toast.error('Please login again');
      navigate('/login');
      return;
    }
    const addressId = addressToDelete.id;
    setDeletingId(addressId);
    const previousAddresses = [...addresses];
    setAddresses((prev) => prev.filter((a) => a.id !== addressId));
    try {
      const response = await api.delete(`/addresses/${user.id}/${addressId}`);
      if (response.data?.success) {
        toast.success('Address deleted successfully!');
        setShowDeleteModal(false);
        setAddressToDelete(null);
        const remaining = previousAddresses.length - 1;
        const newTotalPages = Math.max(1, Math.ceil(remaining / PAGE_SIZE));
        if (currentPage > newTotalPages) setCurrentPage(newTotalPages);
      } else {
        throw new Error(response.data?.message || 'Delete failed');
      }
    } catch (error) {
      if (isCancelError(error)) return;
      if (handleUnauthorized(error, navigate)) {
        setAddresses(previousAddresses);
        setDeletingId(null);
        return;
      }
      toast.error('Failed to delete. Changes reverted.');
    } finally {
      setDeletingId(null);
    }
  }, [addressToDelete, deletingId, addresses, currentPage, navigate]);

  // ✅ Edit handler
  const handleEditClick = useCallback((address) => {
    navigate(`/address/edit/${address.id}`);
  }, [navigate]);

  // ---- Add handler ----
  const handleAddAddress = useCallback(() => {
    navigate('/address/add');
  }, [navigate]);

  // ---- Loading ----
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-600 border-t-transparent" />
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
        <div className="mb-8">
          <div className="bg-gradient-to-r from-emerald-600 to-green-600 rounded-2xl p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold">All Delivery Addresses 📍</h1>
                <p className="text-emerald-100 mt-1">Manage your saved addresses</p>
              </div>
              <div className="bg-white/20 rounded-full p-3">
                <MapPin className="w-8 h-8 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Add Address Button */}
        <div className="flex justify-end mb-6">
          <button
            onClick={handleAddAddress}
            className="bg-emerald-600 text-white px-5 py-2.5 rounded-lg hover:bg-emerald-700 transition flex items-center gap-2 shadow-sm"
          >
            <span className="text-lg">➕</span>
            Add New Address
          </button>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <colgroup>
                <col className="w-[16%]" />
                <col className="w-[10%]" />
                <col className="w-[10%]" />
                <col className="w-[12%]" />
                <col className="w-[12%]" />
                <col className="w-[10%]" />
                <col className="w-[14%]" />
                <col className="w-[10%]" />
                <col className="w-[6%]" />
              </colgroup>
              <thead className="bg-emerald-600 text-white">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Address</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Landmark</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">City</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Receiver</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Phone</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Type</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Coordinates</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {paginatedAddresses.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="px-4 py-12 text-center">
                      <div className="flex flex-col items-center">
                        <MapPinOff className="w-20 h-20 text-gray-300 mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">No addresses found</h3>
                        <p className="text-gray-500 mb-4">You haven't added any delivery addresses yet.</p>
                        <button
                          onClick={handleAddAddress}
                          className="bg-emerald-600 text-white px-6 py-2 rounded-lg hover:bg-emerald-700 transition"
                        >
                          Add Your First Address
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedAddresses.map((address) => {
                    const isDeleting = deletingId === address.id;
                    const isAnyLoading = isDeleting;
                    return (
                      <AddressTableRow
                        key={address.id}
                        address={address}
                        isDeleting={isDeleting}
                        onDeleteClick={handleDeleteClick}
                        onEditClick={handleEditClick} // ✅ Pass edit handler
                        isAnyLoading={isAnyLoading}
                        lat={address.lat}
                        lng={address.lng}
                      />
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {processedAddresses.length > PAGE_SIZE && (
            <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-t border-gray-200 flex-wrap gap-2">
              <div className="text-sm text-gray-600">
                Showing {(currentPage - 1) * PAGE_SIZE + 1} – {Math.min(currentPage * PAGE_SIZE, processedAddresses.length)} of {processedAddresses.length}
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-1 border border-gray-300 rounded-lg text-sm hover:bg-gray-100 disabled:opacity-50"
                >
                  Previous
                </button>
                {pageNumbers.map((page, index) => (
                  typeof page === 'number' ? (
                    <button
                      key={page}
                      onClick={() => goToPage(page)}
                      className={`px-3 py-1 rounded-lg text-sm transition ${
                        page === currentPage
                          ? 'bg-emerald-600 text-white'
                          : 'border border-gray-300 hover:bg-gray-100'
                      }`}
                    >
                      {page}
                    </button>
                  ) : (
                    <span key={`ellipsis-${index}`} className="px-2 text-gray-500">
                      …
                    </span>
                  )
                ))}
                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 border border-gray-300 rounded-lg text-sm hover:bg-gray-100 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Modal */}
      <ConfirmDeleteModal
        open={showDeleteModal}
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
        address={addressToDelete}
        isLoading={!!deletingId}
      />
    </div>
  );
};

export default ViewAddress;