// src/CustomerComponent/EditAddress.jsx

import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';

const EditAddress = () => {
  const { addressId } = useParams(); // ✅ Get address ID from URL
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [mapSrc, setMapSrc] = useState(
    'https://maps.google.com/maps?q=Pune,Maharashtra&z=13&output=embed'
  );
  
  const [formData, setFormData] = useState({
    addressLine1: '',
    landmark: '',
    city: '',
    state: 'Maharashtra',
    pincode: '',
    isDefault: false,
    addressType: 'HOME',
    receiverName: '',
    phoneNumber: '',
    latitude: '',
    longitude: ''
  });
  
  const navigate = useNavigate();

  // ✅ Fetch address details on load
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const token = localStorage.getItem('token');

    if (!user?.id) {
      toast.error('Please login to edit address');
      navigate('/login');
      return;
    }

    if (!addressId) {
      toast.error('Invalid address');
      navigate('/address/view');
      return;
    }

    fetchAddressDetails(user.id, addressId);
  }, [addressId, navigate]);

  const fetchAddressDetails = async (userId, addressId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await api.get(`/addresses/${userId}/${addressId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data?.success) {
        const address = response.data.data;
        
        setFormData({
          addressLine1: address.addressLine1 || '',
          landmark: address.landmark || '',
          city: address.city || '',
          state: address.state || 'Maharashtra',
          pincode: address.pincode || '',
          isDefault: address.isDefault || false,
          addressType: address.addressType || 'HOME',
          receiverName: address.receiverName || '',
          phoneNumber: address.phoneNumber || '',
          latitude: address.latitude ? address.latitude.toString() : '',
          longitude: address.longitude ? address.longitude.toString() : ''
        });

        // ✅ Update map to show address location
        if (address.latitude && address.longitude) {
          setMapSrc(
            `https://maps.google.com/maps?q=${address.latitude},${address.longitude}&z=15&output=embed`
          );
        } else if (address.city && address.state) {
          setMapSrc(
            `https://maps.google.com/maps?q=${encodeURIComponent(address.city + ', ' + address.state)}&z=13&output=embed`
          );
        }

        toast.success('Address loaded successfully');
      } else {
        toast.error(response.data?.message || 'Failed to load address');
        navigate('/address/view');
      }
    } catch (error) {
      console.error('Error fetching address:', error);
      toast.error(error.response?.data?.message || 'Failed to load address details');
      navigate('/address/view');
    } finally {
      setFetching(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleToggleDefault = () => {
    setFormData(prev => ({ ...prev, isDefault: !prev.isDefault }));
  };

  // ✅ Search with HTTP status check
  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      toast.error('Please enter a location to search');
      return;
    }

    setSearchLoading(true);
    const encodedQuery = encodeURIComponent(searchQuery);
    setMapSrc(`https://maps.google.com/maps?q=${encodedQuery}&z=15&output=embed`);

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodedQuery}&format=json&limit=1&addressdetails=1`
      );

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error('Too many requests. Please wait a moment.');
        } else if (response.status === 500) {
          throw new Error('Location service temporarily unavailable.');
        } else {
          throw new Error(`Location service error (${response.status})`);
        }
      }

      const data = await response.json();

      if (data && data.length > 0) {
        const result = data[0];
        const address = result.address || {};

        const city = address.city || address.town || address.village || address.suburb || '';
        const state = address.state || address.region || '';
        const pincode = address.postcode || '';

        setFormData(prev => ({
          ...prev,
          latitude: result.lat,
          longitude: result.lon,
          city: city,
          state: state || prev.state,
          pincode: pincode || prev.pincode
        }));

        toast.success(`Location found: ${result.display_name.split(',')[0]}`);
      } else {
        toast.error('Location not found. Please try again.');
      }
    } catch (error) {
      console.error('Search error:', error);
      toast.error(error.message || 'Error fetching location details');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearch();
    }
  };

  const handleCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }

    toast.loading('Detecting your location...', { id: 'location' });

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        
        setFormData(prev => ({
          ...prev,
          latitude: lat.toString(),
          longitude: lng.toString()
        }));
        
        setMapSrc(`https://maps.google.com/maps?q=${lat},${lng}&z=15&output=embed`);

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`
          );
          if (!res.ok) {
            throw new Error('Reverse geocoding failed');
          }
          const data = await res.json();
          if (data && data.address) {
            const addr = data.address;
            const city = addr.city || addr.town || addr.village || addr.suburb || '';
            const state = addr.state || addr.region || '';
            const pincode = addr.postcode || '';
            setFormData(prev => ({
              ...prev,
              city: city,
              state: state || prev.state,
              pincode: pincode || prev.pincode
            }));
          }
        } catch (e) {
          console.error('Reverse geocode error:', e);
        }

        toast.success('Current location detected!', { id: 'location' });
      },
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            toast.error('Location permission denied. Please enable GPS.', { id: 'location' });
            break;
          case error.TIMEOUT:
            toast.error('Location request timed out. Please try again.', { id: 'location' });
            break;
          case error.POSITION_UNAVAILABLE:
            toast.error('Location unavailable. Please check your GPS.', { id: 'location' });
            break;
          default:
            toast.error('Unable to detect location. Please try again.', { id: 'location' });
        }
      },
      { enableHighAccuracy: true }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // ✅ Validate coordinates
    const latitude = parseFloat(formData.latitude);
    const longitude = parseFloat(formData.longitude);

    if (
      Number.isNaN(latitude) ||
      Number.isNaN(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      toast.error('Please enter valid latitude (-90 to 90) and longitude (-180 to 180)');
      return;
    }

    const phoneRegex = /^[6-9][0-9]{9}$/;
    if (!phoneRegex.test(formData.phoneNumber)) {
      toast.error('Please enter a valid 10-digit Indian mobile number (starting with 6-9)');
      return;
    }

    const pincodeRegex = /^[0-9]{6}$/;
    if (!pincodeRegex.test(formData.pincode)) {
      toast.error('Please enter a valid 6-digit pincode');
      return;
    }

    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    if (!user?.id) {
      toast.error('Please login to update address');
      navigate('/login');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        addressLine1: formData.addressLine1,
        landmark: formData.landmark,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
        isDefault: formData.isDefault,
        addressType: formData.addressType,
        receiverName: formData.receiverName,
        phoneNumber: formData.phoneNumber,
        latitude: latitude,
        longitude: longitude
      };

      // ✅ PUT request to update address
      const response = await api.put(`/addresses/${user.id}/${addressId}`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data?.success) {
        toast.success('Address updated successfully!');
        navigate('/address/view');
      } else {
        toast.error(response.data?.message || 'Failed to update address');
      }
    } catch (error) {
      console.error('Error updating address:', error);
      toast.error(error.response?.data?.message || 'Failed to update address');
    } finally {
      setLoading(false);
    }
  };

  const addressTypes = [
    { value: 'HOME', label: '🏠 Home' },
    { value: 'WORK', label: '🏢 Office' },
    { value: 'FAMILY', label: '👨‍👩‍👧 Family' },
    { value: 'OTHER', label: '📍 Other' }
  ];

  if (fetching) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin h-10 w-10 border-4 border-emerald-600 border-t-transparent rounded-full"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h1 className="text-2xl font-bold mb-6">✏️ Edit Delivery Address</h1>

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              {/* LEFT SIDE - Form */}
              <div>
                <div className="mb-4">
                  <label className="block mb-2 font-medium">Receiver Name *</label>
                  <input
                    type="text"
                    name="receiverName"
                    value={formData.receiverName}
                    onChange={handleChange}
                    placeholder="Full name of receiver"
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                    required
                    maxLength={50}
                    disabled={loading}
                  />
                </div>

                <div className="mb-4">
                  <label className="block mb-2 font-medium">Phone Number *</label>
                  <input
                    type="tel"
                    name="phoneNumber"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    placeholder="10 digit mobile number"
                    maxLength="10"
                    pattern="[6-9][0-9]{9}"
                    inputMode="numeric"
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                    required
                    disabled={loading}
                  />
                  <p className="text-xs text-gray-500 mt-1">Must be a valid Indian mobile number (starts with 6-9)</p>
                </div>

                <div className="mb-4">
                  <label className="block mb-2 font-medium">Address Line *</label>
                  <input
                    type="text"
                    name="addressLine1"
                    value={formData.addressLine1}
                    onChange={handleChange}
                    placeholder="House No., Building Name, Street, Area"
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                    required
                    minLength={10}
                    maxLength={200}
                    disabled={loading}
                  />
                </div>

                <div className="mb-4">
                  <label className="block mb-2 font-medium">Landmark (Optional)</label>
                  <input
                    type="text"
                    name="landmark"
                    value={formData.landmark}
                    onChange={handleChange}
                    placeholder="Near any famous place"
                    maxLength={100}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                    disabled={loading}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block mb-2 font-medium">City *</label>
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="Mumbai"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                      required
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <label className="block mb-2 font-medium">Pincode *</label>
                    <input
                      type="text"
                      name="pincode"
                      value={formData.pincode}
                      onChange={handleChange}
                      placeholder="400001"
                      maxLength="6"
                      pattern="[0-9]{6}"
                      inputMode="numeric"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                      required
                      disabled={loading}
                    />
                    <p className="text-xs text-gray-500 mt-1">6-digit pincode</p>
                  </div>
                </div>

                <div className="mb-4">
                  <label className="block mb-2 font-medium">State *</label>
                  <select
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                    required
                    disabled={loading}
                  >
                    <option value="Maharashtra">Maharashtra</option>
                    <option value="Delhi">Delhi</option>
                    <option value="Karnataka">Karnataka</option>
                    <option value="Tamil Nadu">Tamil Nadu</option>
                    <option value="Gujarat">Gujarat</option>
                    <option value="Rajasthan">Rajasthan</option>
                    <option value="Uttar Pradesh">Uttar Pradesh</option>
                    <option value="West Bengal">West Bengal</option>
                  </select>
                </div>

                <div className="mb-4">
                  <label className="block mb-2 font-medium">Address Type</label>
                  <select
                    name="addressType"
                    value={formData.addressType}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                    disabled={loading}
                  >
                    {addressTypes.map(type => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* ✅ COORDINATES - Visible and editable */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block mb-2 font-medium">
                      Latitude *
                    </label>
                    <input
                      type="text"
                      name="latitude"
                      value={formData.latitude}
                      onChange={handleChange}
                      placeholder="18.5196"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                      required
                      disabled={loading}
                    />
                    <p className="text-xs text-gray-500 mt-1">e.g. 18.5196</p>
                  </div>
                  <div>
                    <label className="block mb-2 font-medium">
                      Longitude *
                    </label>
                    <input
                      type="text"
                      name="longitude"
                      value={formData.longitude}
                      onChange={handleChange}
                      placeholder="73.8553"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                      required
                      disabled={loading}
                    />
                    <p className="text-xs text-gray-500 mt-1">e.g. 73.8553</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCurrentLocation}
                  disabled={loading}
                  className="w-full bg-emerald-500 text-white py-2 rounded-lg hover:bg-emerald-600 transition mb-4 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  📍 Detect My Location
                </button>

                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <span className="text-sm font-medium text-gray-700">Set as default address</span>
                  <button
                    type="button"
                    onClick={handleToggleDefault}
                    disabled={loading}
                    className={`relative w-12 h-6 rounded-full transition-colors duration-200 ${
                      formData.isDefault ? 'bg-emerald-600' : 'bg-gray-300'
                    } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <span
                      className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform duration-200 ${
                        formData.isDefault ? 'translate-x-6' : ''
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* RIGHT SIDE - Map */}
              <div>
                <div className="mb-3">
                  <label className="block mb-2 font-medium">📍 Search Location</label>
                  <div className="flex">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Search Area / Landmark / Pincode"
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-l-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                      disabled={searchLoading || loading}
                    />
                    <button
                      type="button"
                      onClick={handleSearch}
                      disabled={searchLoading || loading}
                      className="px-4 py-2 bg-emerald-600 text-white rounded-r-lg hover:bg-emerald-700 transition disabled:opacity-50 flex items-center"
                    >
                      {searchLoading ? (
                        <>
                          <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
                          Searching...
                        </>
                      ) : (
                        <>🔍 Search</>
                      )}
                    </button>
                  </div>
                </div>

                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <iframe
                    title="Location Map"
                    src={mapSrc}
                    width="100%"
                    height="450"
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
                <div className="mt-2 text-xs text-gray-500 text-center">
                  <p>📍 Search any location or use "Detect My Location"</p>
                  <p>🗺️ City, state & pincode will auto‑fill on search</p>
                  {(!formData.latitude || !formData.longitude) && (
                    <p className="text-amber-600 font-bold mt-1">
                      ⚠️ Please enter latitude & longitude manually or use search/detect
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 flex gap-4">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition disabled:opacity-50 flex items-center"
              >
                {loading ? (
                  <>
                    <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
                    Updating...
                  </>
                ) : (
                  '✏️ Update Address'
                )}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => navigate('/address/view')}
                className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition disabled:opacity-50 disabled:cursor-not-allowed"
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

export default EditAddress;