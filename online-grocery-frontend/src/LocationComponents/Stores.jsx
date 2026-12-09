// src/LocationComponents/Stores.jsx

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Star } from 'lucide-react';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';

// ---------- Constants ----------
const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8085';


const defaultStoreImg =
  'https://cdn-icons-png.flaticon.com/512/1046/1046751.png';

// ---------- Logger ----------
const logger = {
  error: (...args) => {
    if (import.meta.env.DEV) console.error(...args);
  },
};

// ---------- Safe localStorage parser ----------
const getSafeUserData = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};

// ---------- Reusable Components ----------
const RatingStars = React.memo(({ rating, reviewCount }) => {
  if (rating <= 0) return null;
  const rounded = Math.round(rating);
  return (
    <div className="flex items-center gap-1 mt-2">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`w-3 h-3 ${star <= rounded ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
            }`}
        />
      ))}
      <span className="text-xs text-gray-400 ml-1">({reviewCount || 0})</span>
    </div>
  );
});
RatingStars.displayName = 'RatingStars';

const DropdownOption = React.memo(({ location, onSelect, isSelected }) => {
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(location);
    }
  };
  return (
    <div
      role="option"
      aria-selected={isSelected}
      tabIndex={0}
      className={`px-4 py-3 cursor-pointer border-b border-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 ${isSelected ? 'bg-emerald-50' : 'hover:bg-gray-100'
        }`}
      onClick={() => onSelect(location)}
      onKeyDown={handleKeyDown}
    >
      {location}
    </div>
  );
});
DropdownOption.displayName = 'DropdownOption';

// ---------- Main Component ----------
const Stores = () => {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [searchedLocation, setSearchedLocation] = useState('');
  const [locationOptions, setLocationOptions] = useState([]);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const navigate = useNavigate();

  // ✅ FIX: Keep the same user object between renders
  const currentUser = useMemo(() => getSafeUserData(), []);

  const dropdownRef = useRef(null);

  // ---------- FETCH DATA ----------
  const fetchData = useCallback(async (options = {}) => {
    const { signal } = options;
    try {
      setLoading(true);
      setError(null);

      const [shopsResponse, locationsResponse] = await Promise.all([
        api.get('/shops/approved', { signal }),
        api.get('/locations', { signal }),
      ]);

      if (!shopsResponse.data?.success) {
        throw new Error(shopsResponse.data?.message || 'Failed to fetch shops');
      }

      let shopsData = shopsResponse.data.data || [];

      // ✅ Alphabetical sorting
      shopsData.sort((a, b) =>
        (a.storeName || '').localeCompare(b.storeName || '')
      );

      setShops(shopsData);

      let locationOptionsData = [];
      if (locationsResponse.data?.success) {
        const adminLocationsData = locationsResponse.data.data || [];
        const adminLocationNames = adminLocationsData
          .filter((loc) => loc.city && loc.name && loc.active === true)
          .map((loc) => `${loc.city} [${loc.name}]`);
        locationOptionsData = [...new Set(adminLocationNames)].sort();
      }
      setLocationOptions(locationOptionsData);
    } catch (err) {
      if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') return;
      logger.error('Fetch error:', err);
      setError(err.message || 'Failed to load stores. Please try again.');
      toast.error('Failed to load stores', { id: 'store-fetch-error' });
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  // ---------- ROLE CHECK & INITIAL LOAD ----------
  useEffect(() => {
    if (currentUser?.role === 'SHOP' || currentUser?.role === 'SHOP_OWNER') {
      toast.error('Shop owners cannot access customer store listing');
      navigate('/shop');
      return;
    }
    if (currentUser?.role === 'DELIVERY') {
      toast.error('Delivery persons should use delivery dashboard');
      navigate('/delivery/dashboard');
      return;
    }

    const controller = new AbortController();
    fetchData({ signal: controller.signal });
    return () => controller.abort();
  }, [currentUser, navigate, fetchData]);

  // ---------- OUTSIDE CLICK ----------
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowLocationDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ---------- HANDLERS ----------
  const handleStoreClick = useCallback(
    (shopId) => {
      if (!currentUser || !currentUser.id) {
        navigate(`/store/${shopId}`);
        return;
      }
      if (currentUser.role === 'SHOP' || currentUser.role === 'SHOP_OWNER') {
        toast.error('Shop owner cannot view customer stores');
        navigate('/shop');
        return;
      }
      navigate(`/store/${shopId}`);
    },
    [currentUser, navigate]
  );

  const handleSearch = useCallback(() => {
    setSearchedLocation(selectedLocation);
  }, [selectedLocation]);

  const handleRetry = useCallback(() => {
    fetchData();
  }, [fetchData]);

  const handleSelectLocation = useCallback((location) => {
    setSelectedLocation(location);
    setShowLocationDropdown(false);
  }, []);

  const handleClearFilters = useCallback(() => {
    setSelectedLocation('');
    setSearchedLocation('');
  }, []);

  const toggleDropdown = useCallback(() => {
    setShowLocationDropdown((prev) => !prev);
  }, []);

  // ---------- HELPERS ----------
  const getImageUrl = useCallback((imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) return imageUrl;
    if (imageUrl.startsWith('/uploads/')) return `${API_URL}${imageUrl}`;
    return `${API_URL}/uploads/${encodeURI(imageUrl)}`;
  }, []);

  const normalizeLocation = useCallback((text) => {
    if (!text) return '';
    return text.toLowerCase().replace(/[\[\]]/g, '').replace(/,/g, '').trim();
  }, []);

  // ---------- IMPROVED FILTER ----------
  const filteredShops = useMemo(() => {
    if (!searchedLocation) return shops;

    const selected = normalizeLocation(searchedLocation);
    if (!selected) return shops;

    return shops.filter((shop) => {
      const shopLocation = normalizeLocation(
        `${shop.city || ''} ${shop.area || ''}`
      );
      return shopLocation.includes(selected);
    });
  }, [shops, searchedLocation, normalizeLocation]);

  // ---------- STORE CARDS ----------
  const storeCards = useMemo(() => {
    if (filteredShops.length === 0) {
      return (
        <div className="col-span-full bg-white rounded-2xl p-12 text-center border border-gray-200 shadow-sm">
          <div className="text-6xl mb-4">🏪</div>
          <h3 className="text-xl font-semibold text-gray-800">No Stores Found</h3>
          <p className="text-gray-500 mt-2">Try another location</p>
          <button
            onClick={handleClearFilters}
            className="mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition text-sm"
          >
            Clear Filters
          </button>
        </div>
      );
    }

    return filteredShops.map((shop) => {
      const rating = shop.rating ?? shop.averageRating ?? 0;

      // ✅ Backward compatible: supports both `open` and `isOpen`
      const isOpen = shop.open ?? shop.isOpen ?? false;

      // ✅ Safe default: show delivery badge if field is missing
      const deliveryAvailable = shop.deliveryAvailable ?? true;

      const imageUrl = getImageUrl(shop.imageUrl);

      return (
        <div
          key={shop.id}
          onClick={() => handleStoreClick(shop.id)}
          className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl border border-gray-100 transition-all duration-300 hover:-translate-y-1 cursor-pointer"
        >
          {/* Image Section */}
          <div className="relative h-48 overflow-hidden bg-gray-100">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={shop.storeName}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = defaultStoreImg;
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-r from-emerald-500 to-green-600 text-white text-6xl">
                🏪
              </div>
            )}

            {rating > 0 && (
              <div className="absolute top-3 left-3 px-2.5 py-1 bg-black/70 backdrop-blur-sm text-white text-xs font-bold rounded-lg flex items-center gap-1">
                <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                {Number(rating).toFixed(1)}
              </div>
            )}

            <div className="absolute top-3 right-3 px-2.5 py-1 bg-black/70 backdrop-blur-sm rounded-lg">
              {isOpen ? (
                <span className="flex items-center gap-1 text-emerald-400 text-xs font-medium">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                  Open
                </span>
              ) : (
                <span className="flex items-center gap-1 text-red-400 text-xs font-medium">
                  <span className="w-1.5 h-1.5 bg-red-400 rounded-full" />
                  Closed
                </span>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="p-5">
            <h2 className="text-lg font-bold text-gray-900 truncate">
              {shop.storeName}
            </h2>

            <p className="text-gray-500 text-sm mt-1 line-clamp-2 min-h-[40px]">
              {shop.description ||
                `${shop.storeName} provides fresh grocery products and daily essentials.`}
            </p>

            <div className="flex flex-wrap items-center gap-3 mt-3 text-sm text-gray-600">
              <span className="flex items-center gap-1">
                <span className="text-emerald-600 text-base">📍</span>
                <span className="truncate max-w-[120px]">
                  {shop.city && shop.area
                    ? `${shop.city} [${shop.area}]`
                    : shop.city || 'Location'}
                </span>
              </span>

              {deliveryAvailable && (
                <span className="flex items-center gap-1 text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">
                  🚚 Delivery
                </span>
              )}
            </div>

            <RatingStars rating={rating} reviewCount={shop.reviewCount} />

            <button
              className="w-full mt-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium transition text-sm"
              onClick={(e) => {
                e.stopPropagation();
                handleStoreClick(shop.id);
              }}
            >
              View Store →
            </button>
          </div>
        </div>
      );
    });
  }, [filteredShops, getImageUrl, handleClearFilters, handleStoreClick]);

  // ---------- RENDER STATES ----------
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="mb-10 text-center animate-pulse">
            <div className="h-10 bg-gray-200 rounded w-48 mx-auto" />
            <div className="h-4 bg-gray-200 rounded w-64 mx-auto mt-2" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-7">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-200 animate-pulse">
                <div className="h-56 bg-gray-200" />
                <div className="p-5 space-y-3">
                  <div className="h-5 bg-gray-200 rounded w-3/4" />
                  <div className="h-10 bg-gray-200 rounded w-full" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                  <div className="h-10 bg-gray-200 rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-20 text-center">
          <div className="bg-white rounded-2xl shadow-xl p-12 border border-gray-200">
            <div className="text-6xl mb-4">⚠️</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Something went wrong</h2>
            <p className="text-gray-500 mb-6">{error}</p>
            <button
              onClick={handleRetry}
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium transition"
            >
              🔄 Try Again
            </button>
          </div>
        </div>
        {/* ❌ Footer is global – not here */}
      </div>
    );
  }

  // ---------- MAIN RENDER ----------
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-extrabold text-gray-900">🛒 Grocery Stores</h1>
          <p className="text-gray-500 mt-2">Find the best grocery stores near you</p>
        </div>

        {/* Search Section */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 mb-10">
          <div className="flex flex-col md:flex-row items-center justify-center gap-4">
            <div className="relative w-full md:w-[420px]" ref={dropdownRef}>
              <button
                type="button"
                aria-expanded={showLocationDropdown}
                aria-haspopup="listbox"
                className="w-full h-12 border border-gray-300 rounded-lg px-4 bg-white flex items-center justify-between cursor-pointer hover:border-emerald-500 transition focus:outline-none focus:ring-2 focus:ring-emerald-500"
                onClick={toggleDropdown}
              >
                <span className={selectedLocation ? 'text-gray-800' : 'text-gray-400'}>
                  {selectedLocation || 'Select Location'}
                </span>
                <svg
                  className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${showLocationDropdown ? 'rotate-180' : ''
                    }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {showLocationDropdown && (
                <div
                  className="absolute z-20 mt-2 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-64 overflow-auto"
                  role="listbox"
                >
                  <div
                    role="option"
                    aria-selected={selectedLocation === ''}
                    tabIndex={0}
                    className={`px-4 py-3 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 ${selectedLocation === '' ? 'bg-emerald-50' : 'hover:bg-gray-100'
                      }`}
                    onClick={() => handleSelectLocation('')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectLocation('');
                      }
                    }}
                  >
                    📍 All Locations
                  </div>
                  {locationOptions.length === 0 ? (
                    <div className="p-4 text-gray-400 text-sm">No locations available</div>
                  ) : (
                    locationOptions.map((loc) => (
                      <DropdownOption
                        key={loc}
                        location={loc}
                        onSelect={handleSelectLocation}
                        isSelected={selectedLocation === loc}
                      />
                    ))
                  )}
                </div>
              )}
            </div>

            <button
              onClick={handleSearch}
              className="h-12 px-10 bg-emerald-900 text-white rounded-lg font-semibold hover:bg-emerald-800 transition-all duration-200 shadow-sm"
            >
              🔍 Search
            </button>
          </div>
        </div>

        {/* Store Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-7">
          {storeCards}
        </div>

        {filteredShops.length > 0 && (
          <div className="mt-6 text-center text-sm text-gray-400">
            Showing {filteredShops.length} of {shops.length} stores
          </div>
        )}
      </div>


    </div>
  );
};

export default Stores;