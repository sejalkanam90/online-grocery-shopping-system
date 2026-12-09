// src/ShopComponent/AddGroceryShop.jsx


import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';

import { GoogleMap, Marker, useJsApiLoader } from '@react-google-maps/api';

// ========== CONSTANTS ==========
const BACKEND_URL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:8085';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

const defaultCenter = {
  lat: 18.5204,
  lng: 73.8567,
};

const mapContainerStyle = {
  width: '100%',
  height: '500px',
  borderRadius: '12px',
};

const defaultOptions = {
  disableDefaultUI: false,
  zoomControl: true,
  streetViewControl: false,
  mapTypeControl: false,
};

const VALID_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const FALLBACK_IMAGE = '/images/no-shop.png';

// ========== COMPONENT ==========
const AddGroceryShop = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const isMounted = useRef(true);
  const [isDragging, setIsDragging] = useState(false);

  const [loading, setLoading] = useState(false);
  const [loadingLocations, setLoadingLocations] = useState(false);

  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: GOOGLE_MAPS_API_KEY || '',
  });

  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [existingShop, setExistingShop] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [mapCenter, setMapCenter] = useState(defaultCenter);
  const [markerPosition, setMarkerPosition] = useState(defaultCenter);
  const [mapZoom, setMapZoom] = useState(14);

  const [storeNameValid, setStoreNameValid] = useState(true);
  const [storeNameError, setStoreNameError] = useState('');

  const [formData, setFormData] = useState({
    storeName: '',
    ownerName: '',
    phone: '',
    businessEmail: '',
    description: '',
    address: '',
    gstNumber: '',
    area: '',
    city: '',
    pincode: '',
    latitude: defaultCenter.lat,
    longitude: defaultCenter.lng,
    openingTime: '09:00:00',
    closingTime: '21:00:00',
  });

  // ---- Cleanup ----
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // ---- Live store name validation ----
  useEffect(() => {
    const name = formData.storeName.trim();
    if (name.length === 0) {
      setStoreNameValid(true);
      setStoreNameError('');
      return;
    }
    if (name.length < 3) {
      setStoreNameValid(false);
      setStoreNameError('❌ Minimum 3 characters');
    } else if (!/^[\p{L}\p{N}\s\-.,']+$/u.test(name)) {
      setStoreNameValid(false);
      setStoreNameError('❌ Letters, numbers, spaces, . , - allowed');
    } else {
      setStoreNameValid(true);
      setStoreNameError('✅ Valid shop name');
    }
  }, [formData.storeName]);

  // ---- Image preview ----
  useEffect(() => {
    if (!selectedImage) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedImage);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedImage]);

  // ---- Initial data load ----
  useEffect(() => {
    let user = {};
    try {
      const raw = localStorage.getItem('user');
      if (raw) user = JSON.parse(raw);
    } catch {
      user = {};
    }
    setFormData((prev) => ({
      ...prev,
      ownerName: user.name || '',
      phone: user.phone || '',
    }));

    const loadData = async () => {
      const loadedLocations = await fetchLocations();
      await fetchExistingShop(loadedLocations);
    };
    loadData();
  }, []);

  // ---- Memoized location Map ----
  const locationMap = useMemo(() => {
    const map = new Map();
    locations.forEach(l => map.set(l.id, l));
    return map;
  }, [locations]);

  // ---- Map click ----
  const onMapClick = useCallback((e) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    setMarkerPosition({ lat, lng });
    setMapCenter({ lat, lng });
    setMapZoom(17);
    setFormData((prev) => ({
      ...prev,
      latitude: lat,
      longitude: lng,
    }));
  }, []);

  // ---- Marker drag ----
  const onMarkerDragEnd = useCallback((e) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    setMarkerPosition({ lat, lng });
    setMapCenter({ lat, lng });
    setMapZoom(17);
    setFormData((prev) => ({
      ...prev,
      latitude: lat,
      longitude: lng,
    }));
  }, []);

  // ---- Location dropdown ----
  const handleLocationSelect = (locationId) => {
    if (!locationId) {
      setSelectedLocation(null);
      setMarkerPosition(defaultCenter);
      setMapCenter(defaultCenter);
      setMapZoom(14);
      setFormData((prev) => ({
        ...prev,
        latitude: defaultCenter.lat,
        longitude: defaultCenter.lng,
      }));
      return;
    }
    const loc = locationMap.get(Number(locationId));
    if (loc) {
      setSelectedLocation(loc);
      const lat = Number(loc.latitude);
      const lng = Number(loc.longitude);
      if (!isNaN(lat) && !isNaN(lng)) {
        const center = { lat, lng };
        setMapCenter(center);
        setMarkerPosition(center);
        setMapZoom(17);
        setFormData((prev) => ({
          ...prev,
          area: loc.name || loc.area || '',
          city: loc.city || '',
          pincode: loc.pincode || '',
          latitude: lat,
          longitude: lng,
        }));
      } else {
        toast.error('Location has no valid coordinates');
        setMarkerPosition(defaultCenter);
        setMapCenter(defaultCenter);
        setMapZoom(14);
        setFormData((prev) => ({
          ...prev,
          latitude: defaultCenter.lat,
          longitude: defaultCenter.lng,
        }));
      }
    }
  };

  // ---- Copy coordinates ----
  const copyToClipboard = (text, label) => {
    const formattedText = Number(text).toFixed(6);
    const fallbackCopy = () => {
      const textArea = document.createElement('textarea');
      textArea.value = formattedText;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        toast.success(`📍 ${label} copied!`);
      } catch {
        toast.error('Failed to copy');
      }
      document.body.removeChild(textArea);
    };

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(formattedText)
        .then(() => toast.success(`📍 ${label} copied!`))
        .catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  };

  // ---- Drag & Drop ----
  const handleDragEnter = (e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); };
  const handleDragLeave = (e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
  const handleDragOver = (e) => { e.preventDefault(); e.stopPropagation(); };
  const handleDrop = (e) => {
    e.preventDefault(); e.stopPropagation(); setIsDragging(false);
    if (e.dataTransfer.files?.[0]) validateAndSetImage(e.dataTransfer.files[0]);
  };

  const validateAndSetImage = (file) => {
    if (file.size > MAX_IMAGE_SIZE) {
      toast.error('Image size should be less than 5MB');
      return;
    }
    if (!VALID_IMAGE_TYPES.includes(file.type)) {
      toast.error('Please select a valid image file (JPEG, PNG, WEBP)');
      return;
    }
    setSelectedImage(file);
  };

  // ---- API calls ----
  const fetchLocations = async () => {
    setLoadingLocations(true);
    try {
      const response = await api.get('/locations/active');
      if (response.data?.success && response.data.data) {
        setLocations(response.data.data);
        return response.data.data;
      }
      setLocations([]);
      return [];
    } catch (error) {
      console.error('Error fetching locations:', error);
      setLocations([]);
      return [];
    } finally {
      if (isMounted.current) setLoadingLocations(false);
    }
  };

  const fetchExistingShop = async (loadedLocations) => {
    try {
      const response = await api.get('/shops/my-shop');
      if (response.data.success && response.data.data) {
        const shop = response.data.data;
        if (isMounted.current) {
          setExistingShop(shop);
          setFormData((prev) => ({
            ...prev,
            storeName: shop.storeName || '',
            ownerName: shop.ownerName || prev.ownerName, // ✅ FIX: update ownerName
            businessEmail: shop.businessEmail || shop.email || '',
            description: shop.description || '',
            address: shop.address || '',
            gstNumber: shop.gstNumber || '',
            area: shop.area || '',
            city: shop.city || '',
            pincode: shop.pincode || '',
            latitude: shop.latitude ?? defaultCenter.lat,
            longitude: shop.longitude ?? defaultCenter.lng,
            openingTime: shop.openingTime || '09:00:00',
            closingTime: shop.closingTime || '21:00:00',
            phone: shop.phone || '',
          }));

          if (
            shop.latitude !== null && shop.longitude !== null &&
            !isNaN(Number(shop.latitude)) && !isNaN(Number(shop.longitude))
          ) {
            const lat = Number(shop.latitude);
            const lng = Number(shop.longitude);
            setMapCenter({ lat, lng });
            setMarkerPosition({ lat, lng });
            setMapZoom(17);
          }

          // Fuzzy match for location
          if (shop.area && shop.city && loadedLocations?.length) {
            const matched = loadedLocations.find((loc) => {
              const locNameLower = (loc.name || '').toLowerCase();
              const shopAreaLower = (shop.area || '').toLowerCase();
              const locCityLower = (loc.city || '').toLowerCase();
              const shopCityLower = (shop.city || '').toLowerCase();
              return locCityLower === shopCityLower && locNameLower.includes(shopAreaLower);
            });
            if (matched) setSelectedLocation(matched);
          }
        }
      }
    } catch (error) {
      if (error.response?.status !== 404) console.error('Error fetching shop:', error);
    }
  };

  // ---- Handlers ----
  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleOpeningTimeChange = (e) => {
    const val = e.target.value;
    setFormData((prev) => ({ ...prev, openingTime: val ? `${val}:00` : '' }));
  };

  const handleClosingTimeChange = (e) => {
    const val = e.target.value;
    setFormData((prev) => ({ ...prev, closingTime: val ? `${val}:00` : '' }));
  };

  const handleImageChange = (e) => {
    if (e.target.files?.[0]) validateAndSetImage(e.target.files[0]);
  };

  const uploadImage = async (shopId) => {
    if (!selectedImage) return null;
    const fd = new FormData();
    fd.append('file', selectedImage);
    try {
      const response = await api.post(`/shops/${shopId}/upload-image`, fd);
      if (response.data.success) {
        toast.success('Shop image uploaded successfully!');
        return response.data.data.imageUrl;
      }
      return null;
    } catch (error) {
      console.error('Image upload error:', error);
      toast.error('Failed to upload image');
      return null;
    }
  };

  const getImageUrl = (image) => {
    if (!image?.trim()) return null;
    if (image.startsWith('http://') || image.startsWith('https://')) {
      return image;
    }
    if (image.startsWith('/')) {
      return `${BACKEND_URL}${encodeURI(image)}`;
    }
    return `${BACKEND_URL}/uploads/${encodeURIComponent(image)}`;
  };

  // ---- Validations ----
  const validateStoreName = (name) => {
    const trimmed = name.trim();
    if (trimmed.length < 3) return 'Shop name must be at least 3 characters';
    if (!/^[\p{L}\p{N}\s\-.,']+$/u.test(trimmed)) {
      return 'Letters, numbers, spaces, . , - allowed';
    }
    return null;
  };

  const validatePhone = (phone) => {
    const cleaned = phone.replace(/\s/g, '');
    if (!/^[6-9]\d{9}$/.test(cleaned)) {
      return 'Phone must be 10 digits starting with 6, 7, 8, or 9';
    }
    return null;
  };

  const validateEmail = (email) => {
    if (!email.trim()) return null;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'Please enter a valid email address';
    }
    return null;
  };

  const validateAddress = (address) => {
    const trimmed = address.trim();
    if (trimmed.length < 10) return 'Address must be at least 10 characters';
    return null;
  };

  const validateDescription = (desc) => {
    const trimmed = desc.trim();
    if (trimmed.length > 0 && trimmed.length < 10) {
      return 'Description must be at least 10 characters if provided';
    }
    return null;
  };

  const validateGST = (gst) => {
    if (!gst.trim()) return null;
    if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gst.trim())) {
      return 'Invalid GST format. Example: 22ABCDE1234F1Z5';
    }
    return null;
  };

  const validateTime = (opening, closing) => {
    if (!opening || !closing) return null;
    if (opening === closing) return 'Opening and closing time cannot be identical';
    return null;
  };

  // ---- Submit ----
  const handleSubmit = async (e) => {
    e.preventDefault();

    const nameError = validateStoreName(formData.storeName);
    if (nameError) { toast.error(nameError); return; }

    // ✅ FIXED: Phone validation properly called
    const phoneError = validatePhone(formData.phone);
    if (phoneError) { toast.error(phoneError); return; }

    const emailError = validateEmail(formData.businessEmail);
    if (emailError) { toast.error(emailError); return; }

    const addressError = validateAddress(formData.address);
    if (addressError) { toast.error(addressError); return; }

    // Location validation
    const hasValidLocation = selectedLocation || (formData.area.trim() && formData.city.trim());
    if (!hasValidLocation) {
      toast.error('Please select a shop area from the dropdown or enter area/city.');
      return;
    }

    const finalArea = selectedLocation?.name || formData.area.trim();
    const finalCity = selectedLocation?.city || formData.city.trim();
    const finalPincode = selectedLocation?.pincode || formData.pincode.trim();

    if (!finalArea || !finalCity) {
      toast.error('Please enter area and city for your shop.');
      return;
    }

    if (
      formData.latitude === '' || formData.longitude === '' ||
      formData.latitude == null || formData.longitude == null ||
      isNaN(Number(formData.latitude)) || isNaN(Number(formData.longitude))
    ) {
      toast.error('Please select shop location on map.');
      return;
    }

    const descError = validateDescription(formData.description);
    if (descError) { toast.error(descError); return; }

    const gstError = validateGST(formData.gstNumber);
    if (gstError) { toast.error(gstError); return; }

    const timeError = validateTime(formData.openingTime, formData.closingTime);
    if (timeError) { toast.error(timeError); return; }

    setLoading(true);
    try {
      const payload = {
        storeName: formData.storeName.trim(),
        ownerName: formData.ownerName.trim(),
        phone: formData.phone.trim(),
        businessEmail: formData.businessEmail.trim(),
        address: formData.address.trim(),
        gstNumber: formData.gstNumber.trim(),
        description: formData.description.trim(),
        openingTime: formData.openingTime,
        closingTime: formData.closingTime,
        area: finalArea,
        city: finalCity,
        pincode: finalPincode,
        latitude: Number(formData.latitude),
        longitude: Number(formData.longitude),
      };

      let response;
      if (existingShop) {
        response = await api.put(`/shops/update-details/${existingShop.id}`, payload);
      } else {
        response = await api.post('/shops/register', payload);
      }

      if (response.data.success) {
        const shopId = response.data.data?.id || existingShop?.id;
        if (selectedImage && shopId) {
          await uploadImage(shopId);
          if (isMounted.current) {
            setSelectedImage(null);
            setPreviewUrl(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
          }
        }

        toast.success(existingShop ? '✅ Shop updated successfully!' : '✅ Shop created! Waiting for admin approval.');

        let user = {};
        try {
          const raw = localStorage.getItem('user');
          if (raw) user = JSON.parse(raw);
        } catch {
          user = {};
        }
        user.shopId = shopId;
        localStorage.setItem('user', JSON.stringify(user));
        window.dispatchEvent(new Event('shopUpdated'));
        navigate('/shop');
      } else {
        toast.error(response.data.message || 'Failed to save shop');
      }
    } catch (error) {
      console.error('Error saving shop:', error);
      toast.error(error.response?.data?.message || 'Failed to save shop');
    } finally {
      if (isMounted.current) setLoading(false);
    }
  };

  // ---- Conditional return after hooks ----
  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-xl shadow-lg text-center max-w-md">
          <span className="text-5xl block mb-4">⚠️</span>
          <h2 className="text-xl font-bold text-red-600 mb-2">Google Maps API Key Missing</h2>
          <p className="text-gray-600 text-sm">
            Please add <code className="bg-gray-100 px-2 py-1 rounded">VITE_GOOGLE_MAPS_API_KEY</code> to your .env file.
          </p>
        </div>
      </div>
    );
  }

  // ---- Render ----
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Grocery Shop Details</h1>
          <p className="text-sm text-gray-500">Complete your shop profile</p>
        </div>

        <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* LEFT COLUMN – 45% */}
              <div className="lg:col-span-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Grocery Shop Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="storeName"
                    value={formData.storeName}
                    onChange={handleChange}
                    placeholder="Enter shop name (min 3 chars)"
                    className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition ${
                      existingShop ? 'bg-gray-100 cursor-not-allowed' : ''
                    } ${
                      formData.storeName.trim().length > 0 && !storeNameValid
                        ? 'border-red-500'
                        : formData.storeName.trim().length > 0 && storeNameValid
                        ? 'border-green-500'
                        : 'border-gray-300'
                    }`}
                    readOnly={!!existingShop}
                  />
                  {existingShop && <p className="text-xs text-gray-400 mt-1">Shop name cannot be changed</p>}
                  {!existingShop && formData.storeName.trim().length > 0 && (
                    <p className={`text-xs mt-1 ${storeNameValid ? 'text-green-600' : 'text-red-500'}`}>
                      {storeNameError}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Owner Name</label>
                  <input
                    type="text"
                    name="ownerName"
                    value={formData.ownerName}
                    onChange={handleChange}
                    placeholder="Owner name"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Shop Contact Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Enter 10-digit phone number"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Business Email <span className="text-gray-400 text-xs">(Optional)</span>
                  </label>
                  <input
                    type="email"
                    name="businessEmail"
                    value={formData.businessEmail}
                    onChange={handleChange}
                    placeholder="business@shop.com"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Shop Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows="4"
                    maxLength="500"
                    placeholder="Tell customers about your shop (min 10 chars if provided)"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition resize-none"
                  />
                  <p className="text-xs text-gray-400 mt-1 text-right">
                    {formData.description.length} / 500 characters
                  </p>
                </div>
              </div>

              {/* RIGHT COLUMN – 55% */}
              <div className="lg:col-span-7 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Shop Address <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    rows="3"
                    placeholder="Shop No., Street, Landmark (min 10 chars)"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Location <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedLocation?.id || ''}
                    onChange={(e) => handleLocationSelect(e.target.value)}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition bg-white"
                    disabled={loadingLocations}
                  >
                    <option value="">Select Shop Area</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {`${loc.name} - ${loc.city} (${loc.pincode})`}
                      </option>
                    ))}
                  </select>
                  {locations.length === 0 && !loadingLocations && (
                    <p className="text-sm text-amber-600 mt-1">No locations available. Contact admin.</p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">Select area, then adjust exact location on map</p>

                  {/* Manual fallback inputs */}
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <input
                      type="text"
                      name="area"
                      value={formData.area}
                      onChange={handleChange}
                      placeholder="Or enter area"
                      className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 outline-none transition"
                    />
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="Or enter city"
                      className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 outline-none transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">GST Number</label>
                    <input
                      type="text"
                      name="gstNumber"
                      value={formData.gstNumber}
                      onChange={handleChange}
                      placeholder="22ABCDE1234F1Z5"
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">🕒 Open</label>
                      <input
                        type="time"
                        name="openingTime"
                        value={formData.openingTime ? formData.openingTime.slice(0, 5) : ''}
                        onChange={handleOpeningTimeChange}
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">🕒 Close</label>
                      <input
                        type="time"
                        name="closingTime"
                        value={formData.closingTime ? formData.closingTime.slice(0, 5) : ''}
                        onChange={handleClosingTimeChange}
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Shop Image</label>
                  <div
                    className={`relative border-2 border-dashed rounded-lg p-6 text-center transition ${
                      isDragging ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:border-gray-400'
                    }`}
                    onDragEnter={handleDragEnter}
                    onDragLeave={handleDragLeave}
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                  >
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      onChange={handleImageChange}
                      className="hidden"
                      id="shopImage"
                      ref={fileInputRef}
                    />
                    <div className="flex flex-col items-center gap-3">
                      {(previewUrl || existingShop?.imageUrl) && (
                        <div className="w-36 h-36 rounded-lg overflow-hidden border-2 border-gray-200 flex-shrink-0">
                          <img
                            src={previewUrl || getImageUrl(existingShop?.imageUrl) || FALLBACK_IMAGE}
                            alt="Shop preview"
                            className="w-full h-full object-cover"
                            onError={(e) => { e.target.src = FALLBACK_IMAGE; }}
                          />
                        </div>
                      )}
                      <div className="flex flex-col items-center gap-2">
                        <p className="text-sm text-gray-600">📷 Drag & drop or</p>
                        <label
                          htmlFor="shopImage"
                          className="px-4 py-2 bg-gray-100 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-200 transition text-sm font-medium text-gray-700"
                        >
                          {selectedImage ? 'Change Image' : 'Browse Image'}
                        </label>
                        <span className="text-xs text-gray-400">
                          {selectedImage ? selectedImage.name : 'Max 5MB · JPEG, PNG, WEBP'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* FULL WIDTH MAP */}
            <div className="lg:col-span-12 mt-8">
              <div className="border border-gray-200 rounded-xl overflow-hidden shadow-sm bg-white">
                <div className="p-3 bg-gray-50 border-b border-gray-200">
                  <span className="text-sm font-medium text-gray-700">📍 Select Exact Shop Location</span>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Click anywhere on the map or drag the marker to your shop entrance
                  </p>
                </div>
                <div className="p-3">
                  {loadError ? (
                    <div className="h-[500px] flex items-center justify-center bg-red-50 rounded-lg text-red-600 text-center p-4">
                      <div>
                        <p className="font-semibold">⚠️ Google Maps Error</p>
                        <p className="text-sm mt-1">Please check API key configuration</p>
                        <p className="text-xs mt-2 text-gray-500">Make sure Maps JavaScript API is enabled</p>
                      </div>
                    </div>
                  ) : !isLoaded ? (
                    <div className="h-[500px] flex items-center justify-center bg-gray-100 rounded-lg">
                      <div className="animate-spin rounded-full h-12 w-12 border-4 border-green-600 border-t-transparent"></div>
                    </div>
                  ) : (
                    <GoogleMap
                      mapContainerStyle={mapContainerStyle}
                      center={mapCenter}
                      zoom={mapZoom}
                      options={defaultOptions}
                      onClick={onMapClick}
                    >
                      <Marker
                        position={markerPosition}
                        draggable={true}
                        onDragEnd={onMarkerDragEnd}
                      />
                    </GoogleMap>
                  )}
                </div>
                <div className="p-3 border-t border-gray-200 bg-gray-50">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Latitude</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={formData.latitude != null ? Number(formData.latitude).toFixed(6) : ''}
                          readOnly
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-700 cursor-default text-sm"
                          placeholder="—"
                        />
                        {formData.latitude != null && (
                          <button
                            type="button"
                            onClick={() => copyToClipboard(formData.latitude, 'Latitude')}
                            className="px-3 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg text-xs font-medium transition whitespace-nowrap"
                          >
                            📋 Copy
                          </button>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Longitude</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={formData.longitude != null ? Number(formData.longitude).toFixed(6) : ''}
                          readOnly
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-700 cursor-default text-sm"
                          placeholder="—"
                        />
                        {formData.longitude != null && (
                          <button
                            type="button"
                            onClick={() => copyToClipboard(formData.longitude, 'Longitude')}
                            className="px-3 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg text-xs font-medium transition whitespace-nowrap"
                          >
                            📋 Copy
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">
                    💡 Click on map or drag marker to set exact shop location
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-4 mt-8 pt-6 border-t border-gray-200">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (existingShop ? 'Updating Shop...' : 'Creating Shop...') : (existingShop ? 'Update Shop' : 'Create Shop')}
              </button>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="px-8 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
     
    </div>
  );
};

export default AddGroceryShop;