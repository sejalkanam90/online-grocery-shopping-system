// src/ShopComponent/EditShopDetails.jsx


import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';

import { GoogleMap, Marker, useJsApiLoader } from '@react-google-maps/api';

// ========== CONSTANTS ==========
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;
if (!BACKEND_URL) console.error('❌ VITE_BACKEND_URL missing');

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

// Zoom levels
const DEFAULT_ZOOM = 14;
const SELECTED_ZOOM = 17;

// ========== CONFIRMATION MODAL ==========
const ConfirmDialog = ({ isOpen, onConfirm, onCancel, message }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Unsaved Changes</h3>
        <p className="text-gray-600 text-sm mb-6">{message || 'You have unsaved changes. Are you sure you want to leave?'}</p>
        <div className="flex gap-3 justify-end">
          <button onClick={onCancel} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition">Stay</button>
          <button onClick={onConfirm} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition">Leave</button>
        </div>
      </div>
    </div>
  );
};

// ========== COMPONENT ==========
const EditShopDetails = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const isMounted = useRef(true);
  const initialData = useRef(null);
  const selectedImageRef = useRef(null);
  const mapRef = useRef(null);

  // ---- ALL STATE DECLARATIONS FIRST ----
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingLocations, setLoadingLocations] = useState(false);

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [initialMarkerPosition, setInitialMarkerPosition] = useState(defaultCenter);

  // ✅ CRITICAL FIX: selectedImage declared BEFORE any useEffect using it
  const [selectedImage, setSelectedImage] = useState(null);

  // ---- Google Maps ----
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
  });

  // ---- More state ----
  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [markerPosition, setMarkerPosition] = useState(defaultCenter);
  const [mapZoom, setMapZoom] = useState(DEFAULT_ZOOM);

  // ---- Validation states ----
  const [storeNameValid, setStoreNameValid] = useState(true);
  const [storeNameError, setStoreNameError] = useState('');
  const [ownerNameValid, setOwnerNameValid] = useState(true);
  const [ownerNameError, setOwnerNameError] = useState('');
  const [phoneValid, setPhoneValid] = useState(true);
  const [phoneError, setPhoneError] = useState('');
  const [emailValid, setEmailValid] = useState(true);
  const [emailError, setEmailError] = useState('');
  const [gstValid, setGstValid] = useState(true);
  const [gstError, setGstError] = useState('');

  // ---- Form data ----
  const [formData, setFormData] = useState({
    id: '',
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
    openingTime: '09:00:00',
    closingTime: '21:00:00',
    imageUrl: '',
  });

  // ---- Memoized map center ----
  const mapCenter = useMemo(
    () => ({ lat: markerPosition.lat, lng: markerPosition.lng }),
    [markerPosition.lat, markerPosition.lng]
  );

  // ---- getImageUrl (dependency added) ----
  const getImageUrl = useCallback((image) => {
    if (!image?.trim()) return null;
    if (image.startsWith('http://') || image.startsWith('https://')) return image;
    if (!BACKEND_URL) return FALLBACK_IMAGE;
    if (image.startsWith('/')) return `${BACKEND_URL}${encodeURI(image)}`;
    return `${BACKEND_URL}/uploads/${encodeURIComponent(image)}`;
  }, [BACKEND_URL]);

  
  useEffect(() => {
    selectedImageRef.current = selectedImage;
  }, [selectedImage]);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // ---- Validations ----
  const validateStoreName = (name) => {
    const trimmed = name.trim();
    if (trimmed.length < 3) return 'Shop name must be at least 3 characters';
    if (!/^[\p{L}\p{N}\s\-.,']+$/u.test(trimmed)) return 'Letters, numbers, spaces, . , - allowed';
    return null;
  };
  const validateOwnerName = (name) => {
    const trimmed = name.trim();
    if (trimmed.length < 2) return 'Owner name must be at least 2 characters';
    if (!/^[\p{L}\s\-.,']+$/u.test(trimmed)) return 'Only letters, spaces, . , - allowed';
    return null;
  };
  const validatePhone = (phone) => {
    const cleaned = phone.replace(/\s/g, '');
    if (!/^[6-9]\d{9}$/.test(cleaned)) return 'Phone must be 10 digits starting with 6, 7, 8, or 9';
    return null;
  };
  const validateEmail = (email) => {
    if (!email.trim()) return null;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email address';
    return null;
  };
  const validateAddress = (address) => {
    const trimmed = address.trim();
    if (trimmed.length < 10) return 'Address must be at least 10 characters';
    return null;
  };
  const validateDescription = (desc) => {
    const trimmed = desc.trim();
    if (trimmed.length > 0 && trimmed.length < 10) return 'Description must be at least 10 characters if provided';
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
  const validatePincode = (pin) => {
    if (!pin) return null;
    if (!/^[1-9][0-9]{5}$/.test(pin)) return 'Invalid pincode (must be 6 digits, start with 1-9)';
    return null;
  };

  // ---- Live validations ----
  useEffect(() => {
    const name = formData.storeName.trim();
    if (name.length === 0) { setStoreNameValid(true); setStoreNameError(''); }
    else { const err = validateStoreName(name); setStoreNameValid(!err); setStoreNameError(err || '✅ Valid shop name'); }
  }, [formData.storeName]);

  useEffect(() => {
    const name = formData.ownerName.trim();
    if (name.length === 0) { setOwnerNameValid(true); setOwnerNameError(''); }
    else { const err = validateOwnerName(name); setOwnerNameValid(!err); setOwnerNameError(err || '✅ Valid owner name'); }
  }, [formData.ownerName]);

  useEffect(() => {
    const phone = formData.phone.trim();
    if (phone.length === 0) { setPhoneValid(true); setPhoneError(''); }
    else { const err = validatePhone(phone); setPhoneValid(!err); setPhoneError(err || '✅ Valid phone'); }
  }, [formData.phone]);

  useEffect(() => {
    const email = formData.businessEmail.trim();
    if (email.length === 0) { setEmailValid(true); setEmailError(''); }
    else { const err = validateEmail(email); setEmailValid(!err); setEmailError(err || '✅ Valid email'); }
  }, [formData.businessEmail]);

  useEffect(() => {
    const gst = formData.gstNumber.trim();
    if (gst.length === 0) { setGstValid(true); setGstError(''); }
    else { const err = validateGST(gst); setGstValid(!err); setGstError(err || '✅ Valid GST'); }
  }, [formData.gstNumber]);

  // ---- Check for changes ----
  const checkForChanges = useCallback(
    (newData) => {
      if (!initialData.current) {
        setHasUnsavedChanges(false);
        return;
      }

      const current = initialData.current;
      const importantKeys = ['storeName', 'ownerName', 'phone', 'businessEmail', 'description',
        'address', 'gstNumber', 'area', 'city', 'pincode', 'openingTime', 'closingTime', 'imageUrl'];
      let formChanged = false;
      for (const key of importantKeys) {
        if ((current[key] || '') !== (newData[key] || '')) {
          formChanged = true;
          break;
        }
      }

      const initLat = Number(initialMarkerPosition.lat.toFixed(6));
      const initLng = Number(initialMarkerPosition.lng.toFixed(6));
      const curLat = Number(markerPosition.lat.toFixed(6));
      const curLng = Number(markerPosition.lng.toFixed(6));
      const markerChanged = initLat !== curLat || initLng !== curLng;

      const changed = formChanged || markerChanged || selectedImageRef.current !== null;
      setHasUnsavedChanges(changed);
    },
    [initialMarkerPosition, markerPosition]
  );

  useEffect(() => {
    checkForChanges(formData);
  }, [formData, markerPosition, checkForChanges]);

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

  // ---- Data fetching ----
  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  const fetchLocations = useCallback(async () => {
    setLoadingLocations(true);
    try {
      const response = await api.get('/locations/active');
      if (response.data?.success && response.data.data) {
        if (isMounted.current) setLocations(response.data.data);
        return response.data.data;
      }
      if (isMounted.current) setLocations([]);
      return [];
    } catch (error) {
      console.error('Error fetching locations:', error);
      if (isMounted.current) setLocations([]);
      return [];
    } finally {
      if (isMounted.current) setLoadingLocations(false);
    }
  }, []);

  const fetchShopDetails = useCallback(
    async (loadedLocations) => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          toast.error('Please login first');
          navigate('/login');
          return;
        }

        const response = await api.get('/shops/my-shop');
        if (response.data.success && response.data.data) {
          const shop = response.data.data;
          const newData = {
            id: shop.id || '',
            storeName: shop.storeName || '',
            ownerName: shop.ownerName || '',
            businessEmail: shop.businessEmail || shop.email || '',
            description: shop.description || '',
            address: shop.address || '',
            gstNumber: shop.gstNumber || '',
            area: shop.area || '',
            city: shop.city || '',
            pincode: shop.pincode || '',
            openingTime: shop.openingTime || '09:00:00',
            closingTime: shop.closingTime || '21:00:00',
            phone: shop.phone || '',
            imageUrl: shop.imageUrl || '',
          };

          setFormData(newData);
          initialData.current = { ...newData };
          selectedImageRef.current = null;
          setHasUnsavedChanges(false);

          if (shop.imageUrl) setPreviewUrl(getImageUrl(shop.imageUrl));

          const hasCoordinates =
            shop.latitude !== null &&
            shop.longitude !== null &&
            Number.isFinite(Number(shop.latitude)) &&
            Number.isFinite(Number(shop.longitude));

          if (hasCoordinates) {
            const pos = {
              lat: Number(shop.latitude),
              lng: Number(shop.longitude),
            };
            setMarkerPosition(pos);
            setInitialMarkerPosition(pos);
            setMapZoom(SELECTED_ZOOM);
          } else {
            setMarkerPosition(defaultCenter);
            setInitialMarkerPosition(defaultCenter);
            setMapZoom(DEFAULT_ZOOM);
          }

          const normalize = (v) => v?.toLowerCase().replace(/\s+/g, '').trim();
          if (shop.area && shop.city && loadedLocations?.length) {
            const matched = loadedLocations.find((loc) => {
              const locNameNorm = normalize(loc.name);
              const shopAreaNorm = normalize(shop.area);
              const locCityNorm = normalize(loc.city);
              const shopCityNorm = normalize(shop.city);
              return (
                locCityNorm === shopCityNorm &&
                (locNameNorm.includes(shopAreaNorm) || shopAreaNorm.includes(locNameNorm))
              );
            });
            if (matched) setSelectedLocation(matched);
          }
        } else {
          toast.error('No shop found');
          navigate('/shop/add');
        }
      } catch (error) {
        console.error('Error fetching shop:', error);
        if (error.response?.status === 404) {
          toast.error('No shop found. Please create a shop first.');
          navigate('/shop/add');
        } else if (error.response?.status === 403) {
          toast.error('Permission denied. Please login again.');
          navigate('/login');
        } else {
          toast.error('Failed to load shop details');
        }
      } finally {
        if (isMounted.current) setLoading(false);
      }
    },
    [navigate, getImageUrl]
  );

  useEffect(() => {
    let cancelled = false;
    const loadData = async () => {
      try {
        const loadedLocations = await fetchLocations();
        if (!cancelled && isMounted.current) {
          await fetchShopDetails(loadedLocations);
        }
      } catch (error) {
        if (!cancelled && isMounted.current) {
          console.error('Error loading data:', error);
        }
      }
    };
    loadData();
    return () => { cancelled = true; };
  }, [fetchLocations, fetchShopDetails]);

  // ---- handleChange with sanitization ----
  const handleChange = (e) => {
    const { name, value } = e.target;
    let newValue = value;

    if (name === 'phone') {
      newValue = value.replace(/\D/g, '');
      if (newValue.length > 10) return;
    }

    if (name === 'pincode') {
      newValue = value.replace(/\D/g, '');
      if (newValue.length > 6) return;
    }

    if (name === 'gstNumber') {
      newValue = value.replace(/\s/g, '').toUpperCase();
      if (newValue.length > 15) return;
    }

    if (name === 'businessEmail') {
      newValue = value.trim().toLowerCase();
    }

    setFormData((prev) => ({ ...prev, [name]: newValue }));
    if (name === 'area' || name === 'city') setSelectedLocation(null);
  };

  // ---- Google Map handlers ----
  const onMapLoad = useCallback((map) => {
    mapRef.current = map;
  }, []);

  const onMapClick = useCallback((e) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    const pos = { lat, lng };
    setMarkerPosition(pos);
    setMapZoom(SELECTED_ZOOM);
    toast.dismiss();
    toast.success('📍 Location updated');
  }, []);

  // Toast removed to avoid spam
  const onMarkerDragEnd = useCallback((e) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    const pos = { lat, lng };
    setMarkerPosition(pos);
    setMapZoom(SELECTED_ZOOM);
  }, []);

  // ---- Location dropdown ----
  const locationMap = useMemo(() => {
    const map = new Map();
    locations.forEach((l) => map.set(l.id, l));
    return map;
  }, [locations]);

  const handleLocationSelect = (locationId) => {
    if (!locationId) {
      setSelectedLocation(null);
      const pos = { ...defaultCenter };
      setMarkerPosition(pos);
      setMapZoom(DEFAULT_ZOOM);
      setFormData((prev) => ({ ...prev, area: '', city: '', pincode: '' }));
      return;
    }
    const loc = locationMap.get(Number(locationId));
    if (loc) {
      setSelectedLocation(loc);
      const lat = Number(loc.latitude);
      const lng = Number(loc.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        const pos = { lat, lng };
        setMarkerPosition(pos);
        setMapZoom(SELECTED_ZOOM);
        setFormData((prev) => ({
          ...prev,
          area: loc.name || loc.area || '',
          city: loc.city || '',
          pincode: loc.pincode || '',
        }));
      } else {
        toast.error('Location has no valid coordinates');
        setMarkerPosition(defaultCenter);
        setMapZoom(DEFAULT_ZOOM);
      }
    }
  };

  const clearLocation = () => {
    setSelectedLocation(null);
    const pos = { ...defaultCenter };
    setMarkerPosition(pos);
    setMapZoom(DEFAULT_ZOOM);
    setFormData((prev) => ({ ...prev, area: '', city: '', pincode: '' }));
    toast.info('Location cleared');
  };

  // ---- Copy coordinates ----
  const copyToClipboard = (text, label) => {
    const num = Number(text);
    if (!Number.isFinite(num)) {
      toast.error('Invalid coordinate');
      return;
    }
    const formattedText = num.toFixed(6);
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

  // ---- Image handling ----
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

  const handleImageChange = (e) => {
    if (e.target.files?.[0]) validateAndSetImage(e.target.files[0]);
  };

  const handleRemoveImage = () => {
    setSelectedImage(null);
    setPreviewUrl(null);
    setFormData((prev) => ({ ...prev, imageUrl: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
    toast.info('Image removed');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files?.[0]) validateAndSetImage(e.dataTransfer.files[0]);
  };

  const handleDragEnter = (e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); };
  const handleDragLeave = (e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
  const handleDragOver = (e) => { e.preventDefault(); e.stopPropagation(); };

  const uploadImage = async (shopId) => {
    if (!selectedImage) return formData.imageUrl;
    setUploadingImage(true);
    const fd = new FormData();
    fd.append('file', selectedImage);
    try {
      const response = await api.post(`/shops/${shopId}/upload-image`, fd);
      if (response.data.success) {
        toast.success('✅ Image uploaded successfully!');
        return response.data.data.imageUrl;
      }
      throw new Error(response.data.message || 'Image upload failed');
    } catch (error) {
      console.error('Image upload error:', error);
      toast.error('❌ Image upload failed');
      throw error;
    } finally {
      if (isMounted.current) setUploadingImage(false);
    }
  };

  // ---- Scroll to error ----
  const scrollToError = () => {
    const firstError = document.querySelector('[aria-invalid="true"]');
    if (firstError) {
      firstError.focus();
      firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // ---- Handle cancel with modal ----
  const handleCancel = () => {
    if (hasUnsavedChanges) setShowConfirmDialog(true);
    else navigate('/shop');
  };

  const handleConfirmLeave = () => {
    setShowConfirmDialog(false);
    navigate('/shop');
  };
  const handleCancelLeave = () => setShowConfirmDialog(false);

  // ---- Submit ----
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    // Validations
    const nameError = validateStoreName(formData.storeName);
    if (nameError) { toast.error(nameError); scrollToError(); return; }

    const ownerError = validateOwnerName(formData.ownerName);
    if (ownerError) { toast.error(ownerError); scrollToError(); return; }

    const phoneError = validatePhone(formData.phone);
    if (phoneError) { toast.error(phoneError); scrollToError(); return; }

    const emailError = validateEmail(formData.businessEmail);
    if (emailError) { toast.error(emailError); scrollToError(); return; }

    const addressError = validateAddress(formData.address);
    if (addressError) { toast.error(addressError); scrollToError(); return; }

    if (
      !Number.isFinite(markerPosition.lat) ||
      !Number.isFinite(markerPosition.lng) ||
      (markerPosition.lat === 0 && markerPosition.lng === 0)
    ) {
      toast.error('Please select shop location on the map.');
      scrollToError();
      return;
    }

    const finalArea = formData.area.trim() || selectedLocation?.name || '';
    const finalCity = formData.city.trim() || selectedLocation?.city || '';
    const finalPincode = formData.pincode.trim() || selectedLocation?.pincode || '';

    if (!finalArea || !finalCity) {
      toast.error('Please enter area and city for your shop.');
      scrollToError();
      return;
    }

    const pinError = validatePincode(finalPincode);
    if (pinError) { toast.error(pinError); scrollToError(); return; }

    const descError = validateDescription(formData.description);
    if (descError) { toast.error(descError); scrollToError(); return; }

    const gstError = validateGST(formData.gstNumber);
    if (gstError) { toast.error(gstError); scrollToError(); return; }

    const timeError = validateTime(formData.openingTime, formData.closingTime);
    if (timeError) { toast.error(timeError); scrollToError(); return; }

    setSaving(true);
    try {
      // Step 1: Update shop without new image
      let payload = {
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
        latitude: markerPosition.lat,
        longitude: markerPosition.lng,
        imageUrl: formData.imageUrl,
      };

      let response = await api.put(`/shops/update-details/${formData.id}`, payload);
      if (!response.data.success) {
        toast.error(response.data.message || 'Failed to update shop');
        setSaving(false);
        return;
      }

      const shopName = response.data.data?.storeName || formData.storeName;

      // Step 2: Upload new image if any
      let newImageUrl = formData.imageUrl;
      if (selectedImage && formData.id) {
        try {
          const uploadedUrl = await uploadImage(formData.id);
          newImageUrl = uploadedUrl;
          // Update shop again with new imageUrl
          payload.imageUrl = newImageUrl;
          response = await api.put(`/shops/update-details/${formData.id}`, payload);
          if (response.data.success) {
            setPreviewUrl(getImageUrl(newImageUrl));
          } else {
            toast.warning('Shop updated but image could not be saved.');
          }
        } catch (uploadError) {
          toast.warning('Shop updated but image upload failed.');
        }
      }

      // Update local state
      const updatedData = { ...formData, imageUrl: newImageUrl };
      setFormData(updatedData);
      initialData.current = { ...updatedData };
      selectedImageRef.current = null;
      setSelectedImage(null);
      setInitialMarkerPosition(markerPosition);
      setHasUnsavedChanges(false);

      toast.success(`✅ ${shopName} updated successfully!`);
      navigate('/shop');
    } catch (error) {
      console.error('Error updating shop:', error);
      toast.error(error.response?.data?.message || 'Failed to update shop details');
    } finally {
      if (isMounted.current) setSaving(false);
    }
  };

  // ---- Conditional renders ----
  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="bg-white p-8 rounded-xl shadow-lg text-center max-w-md">
            <span className="text-5xl block mb-4">⚠️</span>
            <h2 className="text-xl font-bold text-red-600 mb-2">Google Maps API Key Missing</h2>
            <p className="text-gray-600 text-sm">
              Please add <code className="bg-gray-100 px-2 py-1 rounded">VITE_GOOGLE_MAPS_API_KEY</code> to your .env file.
            </p>
          </div>
        </div>
      
      </>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center h-[calc(100vh-200px)]">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-green-600 border-t-transparent"></div>
            <p className="mt-4 text-gray-700 font-medium">Loading shop details...</p>
          </div>
        </div>
      
      </div>
    );
  }

  // ---- Render ----
  return (
    <div className="min-h-screen bg-gray-50">
      <ConfirmDialog
        isOpen={showConfirmDialog}
        onConfirm={handleConfirmLeave}
        onCancel={handleCancelLeave}
        message="You have unsaved changes. Are you sure you want to leave?"
      />
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Edit Shop Details</h1>
          <p className="text-sm text-gray-500">Update your grocery store information</p>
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
                    type="text" name="storeName" value={formData.storeName} onChange={handleChange}
                    placeholder="Enter shop name (min 3 chars)"
                    aria-label="Store name" aria-required="true"
                    aria-invalid={formData.storeName.trim().length > 0 && !storeNameValid}
                    aria-describedby="storeNameError"
                    className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition ${
                      formData.storeName.trim().length > 0 && !storeNameValid ? 'border-red-500' :
                      formData.storeName.trim().length > 0 && storeNameValid ? 'border-green-500' : 'border-gray-300'
                    }`}
                  />
                  {formData.storeName.trim().length > 0 && (
                    <p id="storeNameError" className={`text-xs mt-1 ${storeNameValid ? 'text-green-600' : 'text-red-500'}`}>
                      {storeNameError}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Owner Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text" name="ownerName" value={formData.ownerName} onChange={handleChange}
                    placeholder="Owner name (min 2 chars)"
                    aria-label="Owner name" aria-required="true"
                    aria-invalid={formData.ownerName.trim().length > 0 && !ownerNameValid}
                    aria-describedby="ownerNameError"
                    className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition ${
                      formData.ownerName.trim().length > 0 && !ownerNameValid ? 'border-red-500' :
                      formData.ownerName.trim().length > 0 && ownerNameValid ? 'border-green-500' : 'border-gray-300'
                    }`}
                  />
                  {formData.ownerName.trim().length > 0 && (
                    <p id="ownerNameError" className={`text-xs mt-1 ${ownerNameValid ? 'text-green-600' : 'text-red-500'}`}>
                      {ownerNameError}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Shop Contact Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel" name="phone" value={formData.phone} onChange={handleChange}
                    placeholder="Enter 10-digit phone number" maxLength={10}
                    aria-label="Phone number" aria-required="true"
                    aria-invalid={formData.phone.trim().length > 0 && !phoneValid}
                    className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition ${
                      formData.phone.trim().length > 0 && !phoneValid ? 'border-red-500' :
                      formData.phone.trim().length > 0 && phoneValid ? 'border-green-500' : 'border-gray-300'
                    }`}
                  />
                  {formData.phone.trim().length > 0 && (
                    <p className={`text-xs mt-1 ${phoneValid ? 'text-green-600' : 'text-red-500'}`}>{phoneError}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Business Email <span className="text-gray-400 text-xs">(Optional)</span>
                  </label>
                  <input
                    type="email" name="businessEmail" value={formData.businessEmail} onChange={handleChange}
                    placeholder="business@shop.com"
                    aria-label="Business email"
                    aria-invalid={formData.businessEmail.trim().length > 0 && !emailValid}
                    className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition ${
                      formData.businessEmail.trim().length > 0 && !emailValid ? 'border-red-500' :
                      formData.businessEmail.trim().length > 0 && emailValid ? 'border-green-500' : 'border-gray-300'
                    }`}
                  />
                  {formData.businessEmail.trim().length > 0 && (
                    <p className={`text-xs mt-1 ${emailValid ? 'text-green-600' : 'text-red-500'}`}>{emailError}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Shop Description</label>
                  <textarea
                    name="description" value={formData.description} onChange={handleChange}
                    rows="4" maxLength="500"
                    placeholder="Tell customers about your shop (min 10 chars if provided)"
                    aria-label="Shop description"
                    aria-invalid={formData.description.trim().length > 0 && formData.description.trim().length < 10}
                    className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition resize-none ${
                      formData.description.trim().length > 0 && formData.description.trim().length < 10 ? 'border-yellow-500' : 'border-gray-300'
                    }`}
                  />
                  <div className="flex justify-between text-xs text-gray-400 mt-1">
                    <span>
                      {formData.description.trim().length > 0 && formData.description.trim().length < 10 && (
                        <span className="text-yellow-600">⚠️ Minimum 10 characters</span>
                      )}
                    </span>
                    <span>{formData.description.length} / 500 characters</span>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN – 55% */}
              <div className="lg:col-span-7 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Shop Address <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="address" value={formData.address} onChange={handleChange}
                    rows="3" placeholder="Shop No., Street, Landmark (min 10 chars)"
                    aria-label="Shop address" aria-required="true"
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
                    aria-label="Location dropdown" aria-required="true"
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

                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <input
                      type="text" name="area" value={formData.area} onChange={handleChange}
                      placeholder="Or enter area" aria-label="Area name"
                      className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 outline-none transition"
                    />
                    <input
                      type="text" name="city" value={formData.city} onChange={handleChange}
                      placeholder="Or enter city" aria-label="City name"
                      className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Pincode <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text" name="pincode" value={formData.pincode} onChange={handleChange}
                    placeholder="Enter pincode (6 digits)" maxLength={6}
                    aria-label="Pincode" aria-required="true"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition"
                  />
                </div>

                {selectedLocation && (
                  <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-xl">
                    <h3 className="font-semibold text-green-700 mb-3">📍 Selected Location</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-500">Area</label>
                        <input type="text" value={selectedLocation?.name || ''} readOnly className="w-full px-3 py-2 border rounded-lg bg-gray-100 text-gray-700 text-sm cursor-default font-mono" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500">City</label>
                        <input type="text" value={selectedLocation?.city || ''} readOnly className="w-full px-3 py-2 border rounded-lg bg-gray-100 text-gray-700 text-sm cursor-default font-mono" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500">Pincode</label>
                        <input type="text" value={selectedLocation?.pincode || ''} readOnly className="w-full px-3 py-2 border rounded-lg bg-gray-100 text-gray-700 text-sm cursor-default font-mono" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500">Latitude</label>
                        <input type="text" value={markerPosition.lat != null ? Number(markerPosition.lat).toFixed(6) : ''} readOnly className="w-full px-3 py-2 border rounded-lg bg-gray-100 text-gray-700 text-sm cursor-default font-mono" />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-medium text-gray-500">Longitude</label>
                        <input type="text" value={markerPosition.lng != null ? Number(markerPosition.lng).toFixed(6) : ''} readOnly className="w-full px-3 py-2 border rounded-lg bg-gray-100 text-gray-700 text-sm cursor-default font-mono" />
                      </div>
                    </div>
                    <button
                      type="button" onClick={clearLocation}
                      className="mt-3 text-sm text-red-500 hover:underline"
                    >
                      Change Location
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">GST Number</label>
                    <input
                      type="text" name="gstNumber" value={formData.gstNumber} onChange={handleChange}
                      placeholder="22ABCDE1234F1Z5" maxLength={15}
                      aria-label="GST number"
                      aria-invalid={formData.gstNumber.trim().length > 0 && !gstValid}
                      className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition uppercase ${
                        formData.gstNumber.trim().length > 0 && !gstValid ? 'border-red-500' :
                        formData.gstNumber.trim().length > 0 && gstValid ? 'border-green-500' : 'border-gray-300'
                      }`}
                    />
                    {formData.gstNumber.trim().length > 0 && (
                      <p className={`text-xs mt-1 ${gstValid ? 'text-green-600' : 'text-red-500'}`}>{gstError}</p>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">🕒 Open</label>
                      <input
                        type="time" name="openingTime"
                        value={formData.openingTime ? formData.openingTime.slice(0, 5) : ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormData((prev) => ({ ...prev, openingTime: val ? `${val}:00` : '' }));
                        }}
                        aria-label="Opening time"
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">🕒 Close</label>
                      <input
                        type="time" name="closingTime"
                        value={formData.closingTime ? formData.closingTime.slice(0, 5) : ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormData((prev) => ({ ...prev, closingTime: val ? `${val}:00` : '' }));
                        }}
                        aria-label="Closing time"
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition"
                      />
                    </div>
                  </div>
                </div>

                {/* ====== UPDATED IMAGE SECTION (Compact & Modern) ====== */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Shop Image
                  </label>
                  <div
                    className={`inline-block border-2 border-dashed rounded-xl p-3 transition ${
                      isDragging ? "border-green-500 bg-green-50" : "border-gray-300"
                    }`}
                    onDragEnter={handleDragEnter}
                    onDragLeave={handleDragLeave}
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                  >
                    <div className="flex flex-col items-center gap-3">
                      {/* Image Preview */}
                      {(previewUrl || formData.imageUrl) && (
                        <div className="w-36 h-36 rounded-xl overflow-hidden border-2 border-gray-200 shadow-sm">
                          <img
                            src={previewUrl || getImageUrl(formData.imageUrl) || FALLBACK_IMAGE}
                            alt="Shop preview"
                            className="w-full h-full object-cover"
                            onError={(e) => (e.target.src = FALLBACK_IMAGE)}
                          />
                        </div>
                      )}

                      <div className="flex flex-col items-center gap-2">
                        {/* Browse & Remove Buttons */}
                        <div className="flex items-center gap-2">
                          <label
                            htmlFor={uploadingImage ? undefined : "shopImage"}
                            className={`px-4 py-1.5 rounded-lg cursor-pointer transition text-sm font-medium ${
                              uploadingImage
                                ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                                : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                            }`}
                          >
                            {selectedImage ? "Change Image" : "Browse Image"}
                          </label>
                          {(previewUrl || formData.imageUrl) && (
                            <button
                              type="button"
                              onClick={handleRemoveImage}
                              className="px-4 py-1.5 bg-red-100 border border-red-300 rounded-lg hover:bg-red-200 transition text-sm font-medium text-red-700"
                            >
                              Remove
                            </button>
                          )}
                        </div>

                        {/* Info text */}
                        <span className="text-xs text-gray-400">
                          {selectedImage ? selectedImage.name : "Max 5MB · JPEG, PNG, WEBP"}
                        </span>
                        {uploadingImage && (
                          <span className="text-xs text-blue-600">Uploading…</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Hidden file input */}
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handleImageChange}
                    className="hidden"
                    id="shopImage"
                    ref={fileInputRef}
                    disabled={uploadingImage}
                  />
                </div>
                {/* ====== END UPDATED IMAGE SECTION ====== */}
              </div>
            </div>

            {/* FULL WIDTH MAP */}
            <div className="lg:col-span-12 mt-8">
              <div className="border border-gray-200 rounded-xl overflow-hidden shadow-sm bg-white">
                <div className="p-3 bg-gray-50 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">📍 Select Exact Shop Location</span>
                    {markerPosition.lat != null && markerPosition.lng != null && (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">Location Set</span>
                    )}
                  </div>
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
                      <div className="animate-pulse flex space-x-4 w-full p-4">
                        <div className="flex-1 space-y-4 py-1">
                          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                          <div className="space-y-2">
                            <div className="h-4 bg-gray-200 rounded"></div>
                            <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <GoogleMap
                      mapContainerStyle={mapContainerStyle}
                      center={mapCenter}
                      zoom={mapZoom}
                      options={defaultOptions}
                      onClick={onMapClick}
                      onLoad={onMapLoad}
                      aria-label="Shop location map - click or drag marker to set exact location"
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
                          value={markerPosition.lat != null ? Number(markerPosition.lat).toFixed(6) : ''}
                          readOnly
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-700 cursor-default text-sm font-mono"
                          placeholder="—"
                          aria-label="Latitude"
                        />
                        {markerPosition.lat != null && (
                          <button
                            type="button"
                            onClick={() => copyToClipboard(markerPosition.lat, 'Latitude')}
                            className="px-3 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg text-xs font-medium transition whitespace-nowrap"
                            aria-label="Copy latitude"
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
                          value={markerPosition.lng != null ? Number(markerPosition.lng).toFixed(6) : ''}
                          readOnly
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-700 cursor-default text-sm font-mono"
                          placeholder="—"
                          aria-label="Longitude"
                        />
                        {markerPosition.lng != null && (
                          <button
                            type="button"
                            onClick={() => copyToClipboard(markerPosition.lng, 'Longitude')}
                            className="px-3 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg text-xs font-medium transition whitespace-nowrap"
                            aria-label="Copy longitude"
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
                disabled={saving || uploadingImage}
                className={`flex-1 py-3 rounded-lg font-semibold transition ${
                  saving || uploadingImage
                    ? 'bg-gray-400 text-white cursor-not-allowed'
                    : 'bg-green-600 hover:bg-green-700 text-white'
                }`}
              >
                {saving || uploadingImage ? 'Updating...' : 'Update Shop'}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving || uploadingImage}
                className={`px-8 py-3 rounded-lg font-semibold transition ${
                  saving || uploadingImage
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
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

export default EditShopDetails;