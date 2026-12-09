// src/AdminComponent/AllDeliveries.jsx

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';


const AllDeliveries = () => {
  const [deliveryPersons, setDeliveryPersons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState(null);

  // ===== Pagination State =====
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // ===== Modal State =====
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const closeButtonRef = useRef(null);

  // ===== Helper: Get Avatar Letter =====
  const getAvatarLetter = (name = '') => {
    if (name === '—') return '?';
    return name?.trim()?.[0]?.toUpperCase() || '?';
  };

  // ===== Fetch Data =====
  const fetchDeliveryPersons = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Please login to continue');
        setLoading(false);
        return;
      }
      const res = await api.get('/users', {
        headers: { Authorization: `Bearer ${token}` }
      });

      const users = res.data?.data || res.data || [];
      const filtered = users.filter(
        u => u.role?.toUpperCase() === 'DELIVERY'
      );

      const sorted = [...filtered].sort(
        (a, b) => (b.id || 0) - (a.id || 0)
      );

      setDeliveryPersons(sorted);
      
      setCurrentPage(1);
    } catch (err) {
      
      if (err.response?.status === 403) {
        setError('Access denied. You need admin privileges.');
      } else {
        setError('Failed to load delivery persons. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // ===== useEffect to load data on mount =====
  useEffect(() => {
    fetchDeliveryPersons();
  }, [fetchDeliveryPersons]);

  // ===== Cleanup body overflow on unmount =====
  useEffect(() => {
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, []);

  // ===== ESC key to close modal =====
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    };

    if (isModalOpen) {
      window.addEventListener('keydown', handleEsc);
      if (closeButtonRef.current) {
        closeButtonRef.current.focus();
      }
    }

    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isModalOpen]);

  // ===== Filter Logic =====
  const filteredPersons = useMemo(() => {
    if (!searchTerm.trim()) return deliveryPersons;

    const searchLower = searchTerm.trim().toLowerCase();
    const searchPhone = searchTerm.trim();

    return deliveryPersons.filter(person => {
      const shopName =
        person.groceryShop ||
        person.shopName ||
        person.storeName ||
        '';
      return (
        (person.name || '').toLowerCase().includes(searchLower) ||
        (person.email || '').toLowerCase().includes(searchLower) ||
        String(person.phone || '').includes(searchPhone) ||
        shopName.toLowerCase().includes(searchLower)
      );
    });
  }, [deliveryPersons, searchTerm]);

  // ===== Pagination Logic =====
  const totalItems = filteredPersons.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / Math.max(1, itemsPerPage)));

  // ✅ Reset page if currentPage > totalPages
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedData = filteredPersons.slice(startIndex, startIndex + itemsPerPage);

  // ✅ useMemo for pagination range (performance)
  const paginationRange = useMemo(() => {
    const range = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible + 2) {
      for (let i = 1; i <= totalPages; i++) {
        range.push(i);
      }
    } else {
      range.push(1);
      if (currentPage > 3) {
        range.push('...');
      }
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      for (let i = start; i <= end; i++) {
        range.push(i);
      }
      if (currentPage < totalPages - 2) {
        range.push('...');
      }
      range.push(totalPages);
    }
    return range;
  }, [currentPage, totalPages]);

  const getFirstLastName = (fullName) => {
    if (!fullName) return { firstName: '—', lastName: '—' };
    const parts = fullName.trim().split(' ');
    if (parts.length === 1) return { firstName: parts[0], lastName: '—' };
    return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
  };

  const getFullAddress = (user) => {
    let address = '';
    if (
      user.address &&
      user.address !== 'null' &&
      user.address.trim() !== ''
    ) {
      address = user.address.trim();
    }
    if (user.city) address += address ? `, ${user.city}` : user.city;
    if (user.state) address += address ? `, ${user.state}` : user.state;
    if (user.pincode) address += address ? ` - ${user.pincode}` : `Pincode: ${user.pincode}`;
    return address || '—';
  };

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    try {
      return new Date(dateString).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateString;
    }
  };

  // ===== Modal Handlers =====
  const openModal = (person) => {
    setSelectedPerson(person);
    setIsModalOpen(true);
    document.body.style.overflow = 'hidden';
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedPerson(null);
    document.body.style.overflow = 'auto';
  };

  // ===== Robust Active Status Check =====
  const isPersonActive = ({ active }) => {
    return (
      active === true ||
      active === 'true' ||
      active === '1' ||
      active === 'yes' ||
      active === 1 ||
      String(active).toUpperCase() === 'ACTIVE'
    );
  };

  // ===== Handlers =====
  const goToPage = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(Number(e.target.value));
    setCurrentPage(1);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  // ===== Get shop name with fallback =====
  const getShopName = (person) => {
    return person.groceryShop || person.shopName || person.storeName || 'Not Assigned';
  };

  // ===== Get registration date with fallback =====
  const getRegistrationDate = (person) => {
    return person.createdAt || person.createdDate || person.created_on || person.registrationDate || null;
  };

  // ===== Skeleton Loader for Table =====
  const SkeletonRow = () => (
    <tr className="animate-pulse">
      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-24"></div></td>
      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-16"></div></td>
      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-32"></div></td>
      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-24"></div></td>
      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-40"></div></td>
      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-20"></div></td>
      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-16"></div></td>
      <td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-12"></div></td>
    </tr>
  );

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">

        {/* ===== Header ===== */}
        <div className="mb-8">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 bg-orange-600 rounded-xl flex items-center justify-center shadow-md">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
              </svg>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">🚚 Delivery Management</h1>
              <p className="text-gray-600 text-sm">View all registered delivery partners</p>
            </div>
          </div>
        </div>

        {/* ===== Search & Controls ===== */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="relative w-full sm:w-96">
            <input
              type="text"
              placeholder="🔍 Search by name, email, phone, or shop..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="w-full px-4 py-2.5 pl-10 pr-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition bg-white"
            />
            <svg className="absolute left-3 top-3 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span>{filteredPersons.length} delivery person{filteredPersons.length !== 1 ? 's' : ''}</span>
            <select
              value={itemsPerPage}
              onChange={handleItemsPerPageChange}
              className="px-2 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none text-sm"
            >
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </div>
        </div>

        {/* ===== Error State with Retry Button ===== */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 mb-4 flex flex-wrap items-center justify-between gap-3">
            <span><strong>⚠️</strong> {error}</span>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={fetchDeliveryPersons}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition"
              >
                🔄 Retry
              </button>
              <button
                onClick={() => { localStorage.removeItem('token'); window.location.href = '/login'; }}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm transition"
              >
                Go to Login
              </button>
            </div>
          </div>
        )}

        {/* ===== Loading / Empty States ===== */}
        {loading ? (
          <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1200px]">
                <thead>
                  <tr className="bg-orange-700">
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase">First Name</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase">Last Name</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase">Email</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase">Phone</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase">Address</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase">Shop</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase">Status</th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase">View</th>
                  </tr>
                </thead>
                <tbody>
                  {[...Array(itemsPerPage)].map((_, i) => (
                    <SkeletonRow key={i} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : error ? null : filteredPersons.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-lg shadow-md border border-gray-200">
            <div className="text-5xl mb-3">🚚</div>
            <h3 className="text-lg font-medium text-gray-900">No Delivery Persons Found</h3>
            <p className="text-gray-500 text-sm mt-1">
              {searchTerm ? 'Try a different search term' : 'No delivery persons registered yet'}
            </p>
            <p className="text-gray-400 text-xs mt-2">
              Total Registered: {deliveryPersons.length}
            </p>
          </div>
        ) : (
          <>
            {/* ===== Desktop Table ===== */}
            <div className="hidden md:block bg-white rounded-lg shadow-md overflow-hidden border border-gray-200">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1200px]">
                  <thead>
                    <tr className="bg-orange-700">
                      <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase">First Name</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase">Last Name</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase">Email</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase">Phone</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase">Address</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase">Shop</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase">Status</th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-white uppercase">View</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedData.map((person, i) => {
                      const { firstName, lastName } = getFirstLastName(person.name);
                      const isActive = isPersonActive(person);
                      const shopName = getShopName(person);

                      return (
                        <tr key={person.id || i} className={`
                          ${i % 2 === 0 ? 'bg-white' : 'bg-gray-100'}
                          hover:bg-orange-50 transition-colors duration-200
                        `}>
                          {/* First Name with Avatar */}
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-3">
                              <div className="h-9 w-9 rounded-full bg-orange-600 flex items-center justify-center text-white text-sm font-bold">
                                {getAvatarLetter(firstName)}
                              </div>
                              <span className="text-sm font-semibold text-gray-800">{firstName}</span>
                            </div>
                          </td>
                          {/* Last Name */}
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 font-medium">{lastName}</td>
                          {/* Email - Clickable */}
                          <td className="px-6 py-4 text-sm text-gray-700">
                            <div className="flex items-center gap-2">
                              <svg className="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                              </svg>
                              {person.email ? (
                                <a
                                  href={`mailto:${person.email}`}
                                  className="text-blue-600 hover:underline truncate max-w-[200px]"
                                  title={person.email}
                                >
                                  {person.email}
                                </a>
                              ) : (
                                '—'
                              )}
                            </div>
                          </td>
                          {/* Phone - Clickable */}
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                            <div className="flex items-center gap-2">
                              <svg className="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                              </svg>
                              {person.phone ? (
                                <a
                                  href={`tel:${person.phone}`}
                                  className="text-blue-600 hover:underline"
                                >
                                  {person.phone}
                                </a>
                              ) : (
                                '—'
                              )}
                            </div>
                          </td>
                          {/* Address - Full display */}
                          <td className="px-6 py-4 text-sm text-gray-700 min-w-[280px]">
                            <div className="flex items-start gap-2">
                              <svg className="w-4 h-4 text-gray-500 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                              </svg>
                              <span className="font-medium whitespace-normal break-words">{getFullAddress(person)}</span>
                            </div>
                          </td>
                          {/* Grocery Shop */}
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                            <div className="flex items-center gap-2">
                              <svg className="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                              </svg>
                              {shopName === 'Not Assigned' ? (
                                <span className="bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full text-xs font-medium">Not Assigned</span>
                              ) : (
                                <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded-full text-xs font-medium">🏪 {shopName}</span>
                              )}
                            </div>
                          </td>
                          {/* Status */}
                          <td className="px-6 py-4 whitespace-nowrap">
                            {isActive ? (
                              <span className="flex items-center gap-1.5 text-green-700 bg-green-100 px-3 py-1 rounded-full text-xs font-semibold">
                                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                                Active
                              </span>
                            ) : (
                              <span className="flex items-center gap-1.5 text-yellow-700 bg-yellow-100 px-3 py-1 rounded-full text-xs font-semibold">
                                <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
                                Pending
                              </span>
                            )}
                          </td>
                          {/* View Button */}
                          <td className="px-6 py-4 whitespace-nowrap">
                            <button
                              onClick={() => openModal(person)}
                              className="text-blue-600 hover:text-blue-800 transition flex items-center gap-1 text-sm font-medium"
                              title="View Details"
                              aria-label={`View details of ${person.name}`}
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                              View Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ===== Mobile Card Layout ===== */}
            <div className="md:hidden space-y-4">
              {paginatedData.map((person, i) => {
                const { firstName, lastName } = getFirstLastName(person.name);
                const isActive = isPersonActive(person);
                const shopName = getShopName(person);

                return (
                  <div key={person.id || i} className="bg-white rounded-lg shadow-md border border-gray-200 p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-orange-600 flex items-center justify-center text-white text-sm font-bold">
                          {getAvatarLetter(firstName)}
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900">{firstName} {lastName}</h3>
                          <span className="text-sm text-gray-500">{person.email}</span>
                        </div>
                      </div>
                      <div>
                        {isActive ? (
                          <span className="flex items-center gap-1.5 text-green-700 bg-green-100 px-2.5 py-1 rounded-full text-xs font-semibold">
                            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                            Active
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-yellow-700 bg-yellow-100 px-2.5 py-1 rounded-full text-xs font-semibold">
                            <span className="w-1.5 h-1.5 bg-yellow-500 rounded-full"></span>
                            Pending
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        {person.email ? (
                          <a
                            href={`mailto:${person.email}`}
                            className="text-blue-600 hover:underline"
                          >
                            {person.email}
                          </a>
                        ) : (
                          '—'
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                        {person.phone ? (
                          <a
                            href={`tel:${person.phone}`}
                            className="text-blue-600 hover:underline"
                          >
                            {person.phone}
                          </a>
                        ) : (
                          '—'
                        )}
                      </div>
                      <div className="flex items-start gap-2">
                        <svg className="w-4 h-4 text-gray-500 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span className="whitespace-normal break-words">{getFullAddress(person)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                        {shopName === 'Not Assigned' ? (
                          <span className="bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full text-xs font-medium">Not Assigned</span>
                        ) : (
                          <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded-full text-xs font-medium">🏪 {shopName}</span>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex justify-end border-t border-gray-100 pt-3">
                      <button
                        onClick={() => openModal(person)}
                        className="text-blue-600 hover:text-blue-800 transition text-sm font-medium flex items-center gap-1"
                        aria-label={`View details of ${person.name}`}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        View Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ===== Smart Pagination with Ellipsis ===== */}
            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 transition"
                >
                  ← Previous
                </button>
                {paginationRange.map((page, index) => (
                  <button
                    key={index}
                    onClick={() => typeof page === 'number' && goToPage(page)}
                    disabled={page === '...'}
                    className={`
                      px-3.5 py-1.5 border rounded-lg text-sm transition
                      ${page === '...' ? 'border-transparent cursor-default' : ''}
                      ${currentPage === page
                        ? 'bg-orange-600 text-white border-orange-600'
                        : 'border-gray-300 hover:bg-gray-100'
                      }
                    `}
                  >
                    {page}
                  </button>
                ))}
                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 transition"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* ===== DETAILED VIEW MODAL with Scale Animation ===== */}
      {isModalOpen && selectedPerson && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="sticky top-0 bg-gradient-to-r from-orange-600 to-orange-500 px-6 py-5 rounded-t-2xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-xl font-bold">
                    {getAvatarLetter(selectedPerson?.name)}
                  </span>
                </div>
                <div>
                  <h2 id="modal-title" className="text-xl font-bold text-white">
                    {selectedPerson?.name || "Delivery Person"}
                  </h2>
                  <p className="text-orange-100 text-sm">Complete profile information</p>
                </div>
              </div>
              <button
                ref={closeButtonRef}
                onClick={closeModal}
                className="text-white/80 hover:text-white transition p-1 rounded-lg hover:bg-white/10"
                title="Close (ESC)"
                aria-label="Close modal"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5">
              {/* Profile Summary */}
              <div className="flex items-center gap-4 pb-4 border-b border-gray-100">
                <div className="h-16 w-16 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-2xl font-bold text-orange-600">
                    {getAvatarLetter(selectedPerson?.name)}
                  </span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{selectedPerson?.name || '—'}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-0.5 rounded-full font-medium">
                      {selectedPerson?.role || 'Delivery'}
                    </span>
                    <span className="text-xs text-gray-400">•</span>
                    <span className="text-xs text-gray-500">ID: #{selectedPerson?.id || 'N/A'}</span>
                  </div>
                </div>
                <div className="ml-auto">
                  {isPersonActive(selectedPerson) ? (
                    <span className="flex items-center gap-1.5 text-green-700 bg-green-100 px-3 py-1.5 rounded-full text-sm font-semibold">
                      <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                      Active
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-yellow-700 bg-yellow-100 px-3 py-1.5 rounded-full text-sm font-semibold">
                      <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
                      Pending
                    </span>
                  )}
                </div>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Left Column */}
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">👤 Full Name</label>
                    <p className="text-gray-800 font-medium mt-0.5">{selectedPerson?.name || '—'}</p>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">📧 Email</label>
                    <p className="text-gray-800 font-medium mt-0.5">
                      {selectedPerson?.email ? (
                        <a href={`mailto:${selectedPerson.email}`} className="text-blue-600 hover:underline">
                          {selectedPerson.email}
                        </a>
                      ) : (
                        '—'
                      )}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">📱 Phone</label>
                    <p className="text-gray-800 font-medium mt-0.5">
                      {selectedPerson?.phone ? (
                        <a href={`tel:${selectedPerson.phone}`} className="text-blue-600 hover:underline">
                          {selectedPerson.phone}
                        </a>
                      ) : (
                        '—'
                      )}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">🆔 User ID</label>
                    <p className="text-gray-800 font-medium mt-0.5">#{selectedPerson?.id || 'N/A'}</p>
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">🏪 Assigned Shop</label>
                    <p className="text-gray-800 font-medium mt-0.5">
                      {getShopName(selectedPerson) === 'Not Assigned' ? (
                        <span className="text-gray-400 italic">Not Assigned</span>
                      ) : (
                        <span className="flex items-center gap-1">🏪 {getShopName(selectedPerson)}</span>
                      )}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">👤 Role</label>
                    <p className="text-gray-800 font-medium mt-0.5">
                      <span className="bg-orange-100 text-orange-700 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                        {selectedPerson?.role || 'Delivery'}
                      </span>
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">📅 Registration Date</label>
                    <p className="text-gray-800 font-medium mt-0.5">
                      {formatDate(getRegistrationDate(selectedPerson))}
                    </p>
                  </div>
                </div>
              </div>

              {/* Address Section - Full Width */}
              <div className="pt-3 border-t border-gray-100">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">🏠 Complete Address</label>
                <div className="mt-1.5 bg-gray-50 rounded-xl p-4 border border-gray-100">
                  <p className="text-gray-800 font-medium whitespace-pre-line break-words">
                    {getFullAddress(selectedPerson)}
                  </p>
                </div>
              </div>

              {/* Close Button */}
              <div className="pt-4 flex justify-end border-t border-gray-100">
                <button
                  onClick={closeModal}
                  className="px-6 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium transition flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

     
    </div>
  );
};

export default AllDeliveries;