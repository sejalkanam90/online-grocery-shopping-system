// src/PageComponent/Home.jsx

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ShoppingBag,
  Truck,
  Wallet,
  Star,
  Store,
  Award,
  Sparkles,
  ChevronDown,
  Search,
  CreditCard,
  Loader2,
  Shield,
  Leaf,
  Clock,
  ShoppingCart,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';
import groceryBanner from '../assets/store.jpg';

// ✅ Local Category Images
import vegetablesImg from '../assets/Vegetables.jpg';
import fruitsImg from '../assets/Fruits.jpg';
import dairyImg from '../assets/Dairy.jpg';
import bakeryImg from '../assets/Bakery.jpg';
import beveragesImg from '../assets/Beverages.jpg';
import snacksImg from '../assets/Snacks.jpg';
import noodlesImg from '../assets/NoodlesInstantFood.jpg';

// ===== Environment & Images =====
const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8085';
const DEFAULT_IMAGE = groceryBanner;
const DEFAULT_CATEGORY_IMAGE = vegetablesImg;
const DEFAULT_STORE_IMAGE =
  'https://cdn-icons-png.flaticon.com/512/1046/1046751.png';

// ===== Category Images (Local Assets) =====
const CATEGORY_IMAGES = {
  Vegetables: vegetablesImg,
  Fruits: fruitsImg,
  Dairy: dairyImg,
  Bakery: bakeryImg,
  Beverages: beveragesImg,
  Snacks: snacksImg,
  'Noodles, Pasta & Instant Food': noodlesImg,
};

// ===== Static Data =====
const features = [
  { icon: <ShoppingBag className="w-8 h-8" />, title: 'Wide Selection', desc: '1000+ grocery products', color: 'from-green-500 to-green-600' },
  { icon: <Truck className="w-8 h-8" />, title: 'Fast Delivery', desc: '30 min delivery', color: 'from-blue-500 to-blue-600' },
  { icon: <Wallet className="w-8 h-8" />, title: 'Digital Wallet', desc: 'Secure payments', color: 'from-purple-500 to-purple-600' },
  { icon: <Star className="w-8 h-8" />, title: 'Quality Assured', desc: '100% fresh products', color: 'from-orange-500 to-orange-600' },
];

const trustBadges = [
  { icon: <Shield className="w-6 h-6" />, title: 'Secure Payment', desc: '100% safe transactions' },
  { icon: <Award className="w-6 h-6" />, title: 'Verified Shops', desc: 'Trusted local partners' },
  { icon: <Truck className="w-6 h-6" />, title: 'Fast Delivery', desc: '30 min average' },
  { icon: <Leaf className="w-6 h-6" />, title: 'Fresh Quality', desc: '100% fresh guarantee' },
];

const howItWorks = [
  { icon: <Store className="w-8 h-8" />, title: 'Choose Store', desc: 'Pick your favourite grocery store' },
  { icon: <Search className="w-8 h-8" />, title: 'Browse Products', desc: 'Add items to your cart' },
  { icon: <CreditCard className="w-8 h-8" />, title: 'Secure Payment', desc: 'Pay online safely' },
  { icon: <Truck className="w-8 h-8" />, title: 'Fast Delivery', desc: 'Get fresh groceries at your door' },
];

const smartFeatures = [
  { icon: <Sparkles className="w-6 h-6" />, title: 'AI Budget Planner', desc: 'Smart shopping suggestions based on your budget', color: 'from-purple-500 to-indigo-500', link: '/ai-budget-planner' },
  { icon: <MapPin className="w-6 h-6" />, title: 'Nearby Store Discovery', desc: 'Find stores closest to your location', color: 'from-blue-500 to-cyan-500', link: '/stores' },
  { icon: <CreditCard className="w-6 h-6" />, title: 'Secure Razorpay Payment', desc: 'Safe & encrypted payment gateway', color: 'from-rose-500 to-pink-500', link: '/checkout' },
  { icon: <Truck className="w-6 h-6" />, title: 'Live Delivery Tracking', desc: 'Real-time order tracking with map', color: 'from-green-500 to-emerald-500', link: '/orders' },
];

const faqs = [
  { q: 'What is GroceryMart?', a: 'GroceryMart is an online grocery delivery platform connecting you with local stores for fresh groceries delivered in minutes.' },
  { q: 'How fast is delivery?', a: 'We deliver within 30 minutes on average, ensuring your groceries stay fresh.' },
  { q: 'Can I pay online?', a: 'Yes, we accept all major credit cards, UPI, and digital wallets for secure payments.' },
  { q: 'How do I track my order?', a: 'You can track your order in real-time from the "My Orders" section of your account.' },
  { q: 'Can I cancel my order?', a: 'Orders can be cancelled within 5 minutes of placing them. Contact support for assistance.' },
  { q: 'Is AI Budget Planner free?', a: 'Yes, the AI Budget Planner is completely free to help you plan your shopping smartly.' },
];

const Home = () => {
  const navigate = useNavigate();

  const [stores, setStores] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loadingStores, setLoadingStores] = useState(true);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [openFaq, setOpenFaq] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cartCount, setCartCount] = useState(0);
  const [selectedLocation, setSelectedLocation] = useState('Select Location');
  const [stats, setStats] = useState({
    totalShops: 0,
    avgDelivery: '30 min',
    rating: 'New',
  });

  // ===== Load location from localStorage =====
  useEffect(() => {
    const location = localStorage.getItem('selectedLocation');
    if (location) {
      setSelectedLocation(location);
    }
  }, []);

  // ===== Role & Cart with Event Listener =====
  useEffect(() => {
    const updateRole = () => {
      try {
        const user = JSON.parse(localStorage.getItem('user'));
        setUserRole(user?.role || null);
      } catch {
        setUserRole(null);
      }
    };

    updateRole();
    window.addEventListener('storage', updateRole);
    window.addEventListener('userChanged', updateRole);

    const updateCartCount = () => {
      try {
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        const totalQty = cart.reduce(
          (sum, item) => sum + (item.quantity || item.qty || 1),
          0
        );
        setCartCount(totalQty);
      } catch {
        setCartCount(0);
      }
    };

    updateCartCount();
    window.addEventListener('cartUpdated', updateCartCount);

    return () => {
      window.removeEventListener('storage', updateRole);
      window.removeEventListener('userChanged', updateRole);
      window.removeEventListener('cartUpdated', updateCartCount);
    };
  }, []);

  // ============================================================
  // ✅ FIXED: Fetch Stores & Categories Separately (Parallel)
  // ============================================================
  useEffect(() => {
    // ---------------- STORES ----------------
    const fetchStores = async () => {
      try {
        setLoadingStores(true);

        let url = '/shops/approved';

        if (selectedLocation && selectedLocation !== 'Select Location') {
          const parts = selectedLocation.split(',').map(s => s.trim());
          const city = parts[0] || '';

          if (city) {
            url = `/shops/approved?city=${encodeURIComponent(city)}`;
          }
        }

        const storesRes = await api.get(url);

        if (storesRes.data?.success) {
          const storeData = storesRes.data.data || [];
          setStores(storeData);
          setStats(prev => ({
            ...prev,
            totalShops: storeData.length
          }));
        } else if (Array.isArray(storesRes.data)) {
          setStores(storesRes.data);
          setStats(prev => ({
            ...prev,
            totalShops: storesRes.data.length
          }));
        } else {
          setStores([]);
        }
      } catch (err) {
        console.warn('Stores fetch failed:', err);
        setStores([]);
      } finally {
        setLoadingStores(false);
      }
    };

    // ---------------- CATEGORIES ----------------
    const fetchCategories = async () => {
      try {
        setLoadingCategories(true);

        const token = localStorage.getItem('token');
        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        const catRes = await api.get('/categories', { headers });

        let categoryData = [];

        if (catRes.data?.success) {
          categoryData = catRes.data.data || [];
        } else if (Array.isArray(catRes.data)) {
          categoryData = catRes.data;
        }

        // Remove duplicate categories
        const uniqueMap = new Map();
        categoryData.forEach(item => {
          if (item?.name) {
            const key = item.name.trim().toLowerCase();
            if (!uniqueMap.has(key)) {
              uniqueMap.set(key, item);
            }
          }
        });

        const uniqueCategories = Array.from(uniqueMap.values());
        setCategories(uniqueCategories);
      } catch (err) {
        console.warn('Categories fetch failed:', err);
        // Fallback categories
        setCategories([
          { name: 'Vegetables', icon: '🥬' },
          { name: 'Fruits', icon: '🍎' },
          { name: 'Dairy', icon: '🥛' },
          { name: 'Bakery', icon: '🍞' },
          { name: 'Snacks', icon: '🍪' },
          { name: 'Beverages', icon: '🥤' },
          { name: 'Noodles, Pasta & Instant Food', icon: '🍜' }
        ]);
      } finally {
        setLoadingCategories(false);
      }
    };

    // Run both independently (PARALLEL)
    fetchStores();
    fetchCategories();
  }, [selectedLocation]);

  // ===== Dynamic button text =====
  const getButtonText = () => {
    switch (userRole) {
      case 'ADMIN':
        return 'Go to Admin Dashboard →';
      case 'SHOP':
        return 'Manage My Shop →';
      case 'DELIVERY':
        return 'Delivery Dashboard →';
      default:
        return 'Start Shopping →';
    }
  };

  // ===== Navigation =====
  const handleStartShopping = () => {
    setIsNavigating(true);
    if (userRole === 'SHOP') {
      navigate('/shop');
    } else if (userRole === 'ADMIN') {
      navigate('/admin');
    } else if (userRole === 'DELIVERY') {
      navigate('/delivery/dashboard');
    } else {
      navigate('/stores');
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/stores?search=${encodeURIComponent(searchQuery)}`);
    } else {
      navigate('/stores');
    }
  };

  const goToStore = (id) => navigate(`/store/${id}`);
  const toggleFaq = (idx) => setOpenFaq(openFaq === idx ? null : idx);

  // ===== Image URL =====
  const getStoreImage = (store) => {
    const image = store.imageUrl || store.shopImage || store.image || null;
    if (!image) return DEFAULT_STORE_IMAGE;
    if (image.startsWith('http')) return image;
    const cleanImage = image.replace(/^\/+/, '');
    return `${API_URL}/${cleanImage}`;
  };

  // ===== Store open status =====
  const isStoreOpen = (store) => {
    if (store.isOpen !== undefined) return store.isOpen;
    if (store.open !== undefined) return store.open;
    if (store.status) return store.status === 'OPEN' || store.status === 'open';
    return true;
  };

  // ===== Format rating =====
  const formatRating = (rating) => {
    if (rating === undefined || rating === null || rating === 'New') return 'New';
    const num = Number(rating);
    if (isNaN(num)) return 'New';
    return num.toFixed(1);
  };

  // ===== Shimmer Loading Skeleton =====
  const ShimmerCard = () => (
    <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-200">
      <div className="h-40 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-[shimmer_2s_infinite] bg-[length:200%_100%]"></div>
      <div className="p-4 space-y-3">
        <div className="h-5 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-[shimmer_2s_infinite] bg-[length:200%_100%] rounded w-3/4"></div>
        <div className="h-4 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-[shimmer_2s_infinite] bg-[length:200%_100%] rounded w-1/2"></div>
        <div className="h-4 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-[shimmer_2s_infinite] bg-[length:200%_100%] rounded w-2/3"></div>
        <div className="h-10 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-[shimmer_2s_infinite] bg-[length:200%_100%] rounded w-full mt-3"></div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <Navbar />

      {/* ===== Location Banner ===== */}
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-100 py-3 px-4">
        <div className="container mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <MapPin className="w-5 h-5 text-green-600" />
            <span className="text-sm font-medium text-gray-700">
              📍 Delivering to{' '}
              <span className="text-green-700 font-semibold">
                {selectedLocation}
              </span>
            </span>
            <button
              onClick={() => navigate('/select-location')}
              className="text-xs text-green-600 hover:underline font-medium"
            >
              Change Location
            </button>
          </div>
          <span className="text-xs text-gray-500 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Get groceries delivered from nearby stores
          </span>
        </div>
      </div>

      {/* Floating Cart Button */}
      {cartCount > 0 && (
        <motion.button
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="md:hidden fixed bottom-6 right-6 z-50 bg-green-600 text-white rounded-full shadow-2xl p-4 hover:bg-green-700 transition-all relative"
          onClick={() => navigate('/customer/cart')}
          aria-label="Shopping Cart"
        >
          <ShoppingCart className="w-6 h-6" />
          <span className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full text-xs font-bold px-2 py-0.5">
            {cartCount}
          </span>
        </motion.button>
      )}

      {/* ===== HERO SECTION ===== */}
      <section className="relative min-h-screen flex items-center overflow-hidden pt-20">
        <div className="absolute inset-0">
          <div className="absolute top-20 left-10 w-96 h-96 bg-green-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse"></div>
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse delay-1000"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse delay-500"></div>
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 rounded-full mb-6">
                <span className="w-2 h-2 bg-green-600 rounded-full animate-pulse"></span>
                <span className="text-green-700 text-sm font-semibold">Fresh & Fast Delivery</span>
              </div>

              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold leading-tight mb-6">
                <span className="text-gray-800">Grocery-Mart</span>
                <br />
                <span className="bg-gradient-to-r from-green-600 to-emerald-400 bg-clip-text text-transparent">
                  Shop for Groceries Online
                </span>
              </h1>

              <p className="text-gray-600 text-lg mb-8 max-w-lg">
                Explore a wide range of products from multiple stores, all in one convenient place.
              </p>

              <form onSubmit={handleSearch} className="mb-8">
                <div className="relative max-w-lg">
                  <input
                    type="text"
                    placeholder="Search groceries, stores..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-6 py-4 pl-14 pr-16 bg-white border-2 border-gray-200 rounded-full focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition shadow-lg"
                    aria-label="Search groceries and stores"
                  />
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <button
                    type="submit"
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-full text-sm font-medium transition"
                    aria-label="Submit search"
                  >
                    Search
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap gap-4 mb-12">
                <button
                  onClick={handleStartShopping}
                  disabled={isNavigating}
                  className={`px-8 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-full font-semibold transition-all hover:shadow-lg hover:-translate-y-1 ${
                    isNavigating ? 'opacity-70 cursor-not-allowed' : 'hover:from-green-600 hover:to-green-700'
                  }`}
                  aria-label="Start shopping"
                >
                  {isNavigating ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Loading...
                    </span>
                  ) : (
                    getButtonText()
                  )}
                </button>
                <button
                  onClick={() => navigate('/stores')}
                  className="px-6 py-3 bg-white text-green-600 rounded-full font-semibold border-2 border-green-200 hover:bg-green-50 transition-all hover:shadow-lg"
                  aria-label="Explore stores"
                >
                  Explore Stores →
                </button>
                <button
                  onClick={() => navigate('/ai-budget-planner')}
                  className="px-6 py-3 bg-white text-purple-600 rounded-full font-semibold border-2 border-purple-200 hover:bg-purple-50 transition-all hover:shadow-lg flex items-center gap-2"
                  aria-label="AI Budget Planner"
                >
                  <Sparkles className="w-4 h-4" />
                  AI Planner
                </button>
              </div>

              <div className="flex flex-wrap gap-8">
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="flex items-center gap-3 bg-white/80 backdrop-blur-sm rounded-xl px-4 py-3 shadow-lg border border-gray-100"
                >
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-xl">🛒</div>
                  <div>
                    <p className="text-xl font-bold text-gray-800">{stats.totalShops}+</p>
                    <p className="text-xs text-gray-500">Local Shops</p>
                  </div>
                </motion.div>
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="flex items-center gap-3 bg-white/80 backdrop-blur-sm rounded-xl px-4 py-3 shadow-lg border border-gray-100"
                >
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-xl">🚚</div>
                  <div>
                    <p className="text-xl font-bold text-gray-800">30 min</p>
                    <p className="text-xs text-gray-500">Avg Delivery</p>
                  </div>
                </motion.div>
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  className="flex items-center gap-3 bg-white/80 backdrop-blur-sm rounded-xl px-4 py-3 shadow-lg border border-gray-100"
                >
                  <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center text-xl">⭐</div>
                  <div>
                    <p className="text-xl font-bold text-gray-800">New</p>
                    <p className="text-xs text-gray-500">Verified Platform</p>
                  </div>
                </motion.div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative -translate-y-8 lg:-translate-y-12"
            >
              <div className="relative group">
                <img
                  src={DEFAULT_IMAGE}
                  alt="Grocery Shopping - Fresh vegetables and fruits"
                  loading="eager"
                  className="rounded-3xl shadow-2xl w-full object-cover group-hover:scale-105 transition-transform duration-700"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&h=600&fit=crop';
                  }}
                />
                
                <motion.div
                  initial={{ x: 50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="absolute -top-6 -right-6 bg-white/90 backdrop-blur-md rounded-xl shadow-2xl p-4 flex items-center gap-3 border border-white/30"
                >
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-2xl">⏱️</div>
                  <div>
                    <p className="font-semibold text-gray-800">30 Min Delivery</p>
                    <p className="text-sm text-gray-500">Fast & Reliable</p>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ x: -50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.7 }}
                  className="absolute -bottom-6 -left-6 bg-white/95 backdrop-blur-md rounded-xl shadow-2xl p-4 flex items-center gap-3 border border-white/30"
                >
                  <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center text-2xl">✅</div>
                  <div>
                    <p className="font-semibold text-gray-800">100% Fresh</p>
                    <p className="text-sm text-gray-500">Quality Guaranteed</p>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ y: 50, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.9 }}
                  className="absolute top-1/2 -right-8 transform -translate-y-1/2 bg-white/95 backdrop-blur-md rounded-xl shadow-2xl p-4 border border-white/30 hidden lg:block"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center text-xl">⭐</div>
                    <div>
                      <p className="font-bold text-gray-800">4.8 Rating</p>
                      <p className="text-xs text-gray-500">Verified Platform</p>
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ===== TRUST & SAFETY ===== */}
      <section className="py-16 bg-white border-t border-gray-100">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-800">Trusted by Thousands</h2>
            <p className="text-gray-500">We ensure quality and safety at every step</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {trustBadges.map((badge, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="text-center p-4 rounded-xl hover:bg-gray-50 transition"
              >
                <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3 text-green-600">
                  {badge.icon}
                </div>
                <h3 className="font-semibold text-gray-800">{badge.title}</h3>
                <p className="text-sm text-gray-500">{badge.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FEATURES ===== */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <span className="inline-block px-4 py-1 bg-green-100 text-green-600 rounded-full text-sm font-semibold mb-4">Why Choose Us</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">What Makes Us <span className="text-green-600">Different?</span></h2>
            <p className="text-gray-600 max-w-2xl mx-auto">We make grocery shopping easy, fast, and convenient for you</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -8 }}
                className="group text-center p-6 rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all"
              >
                <div className={`w-16 h-16 bg-gradient-to-br ${feature.color} rounded-2xl flex items-center justify-center mx-auto mb-4 text-white shadow-lg group-hover:scale-110 transition-transform`}>
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-gray-500">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CATEGORIES with Local Images (Icon Removed) ===== */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <span className="inline-block px-4 py-1 bg-green-100 text-green-600 rounded-full text-sm font-semibold mb-4">Shop by Category</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Browse by <span className="text-green-600">Categories</span></h2>
            <p className="text-gray-600">Find exactly what you're looking for</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {loadingCategories ? (
              [...Array(6)].map((_, i) => (
                <div key={i} className="h-44 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-[shimmer_2s_infinite] bg-[length:200%_100%] rounded-xl"></div>
              ))
            ) : (
              categories.map((category, index) => {
                const normalizedName = category.name
                  .trim()
                  .replace(/^./, (c) => c.toUpperCase());
                const imageUrl = CATEGORY_IMAGES[normalizedName] || DEFAULT_CATEGORY_IMAGE;

                return (
                  <motion.div
                    key={category.id || category.name}
                    initial={{ opacity: 0, scale: 0.9 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05 }}
                    whileHover={{ scale: 1.05, y: -5 }}
                    onClick={() => navigate(`/stores?category=${category.name}`)}
                    className="group relative rounded-xl overflow-hidden cursor-pointer shadow-lg hover:shadow-2xl transition-all duration-300 bg-white"
                  >
                    <div className="relative h-40 overflow-hidden">
                      <img
                        src={imageUrl}
                        alt={category.name}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = DEFAULT_CATEGORY_IMAGE;
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    
                      <span className="absolute bottom-2 left-3 text-white font-bold text-sm drop-shadow-lg">
                        {category.name}
                      </span>
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <span className="bg-white/90 backdrop-blur-sm text-green-600 px-4 py-1.5 rounded-full text-sm font-semibold shadow-lg">
                        Explore →
                      </span>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* ===== SMART FEATURES ===== */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <span className="inline-block px-4 py-1 bg-gradient-to-r from-purple-100 to-indigo-100 text-purple-700 rounded-full text-sm font-semibold mb-4">
              🚀 Smart Grocery Features
            </span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Everything You Need <span className="text-green-600">in One Place</span>
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              AI-powered recommendations, nearby stores, secure payments, and live tracking
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {smartFeatures.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -6 }}
                onClick={() => navigate(feature.link)}
                className="group relative bg-gradient-to-br from-white to-gray-50 rounded-2xl p-6 shadow-md hover:shadow-2xl transition-all cursor-pointer border border-gray-100 overflow-hidden"
              >
                <div className={`absolute top-0 left-0 w-1 h-full bg-gradient-to-b ${feature.color}`} />
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feature.color} flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform mb-4`}>
                  {feature.icon}
                </div>
                <h3 className="text-lg font-bold text-gray-800 mb-1">{feature.title}</h3>
                <p className="text-sm text-gray-500">{feature.desc}</p>
                <div className="mt-3 flex items-center text-xs font-medium text-green-600 opacity-0 group-hover:opacity-100 transition-opacity">
                  Explore →
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== AI BUDGET PLANNER ===== */}
      <section className="py-20 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 relative overflow-hidden">
        <div className="absolute inset-0 bg-white/5 backdrop-blur-sm pointer-events-none" />
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-96 h-96 bg-purple-400/20 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl"></div>
        </div>
        <div className="container mx-auto px-4 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-4xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full mb-4 text-white">
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 3, repeat: Infinity }}
              >
                🤖
              </motion.div>
              <span className="text-sm font-medium">AI Powered</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Smart Shopping with AI
            </h2>
            <p className="text-white/90 text-lg mb-8 max-w-2xl mx-auto">
              Get personalized shopping lists based on your budget and family size.
              <br />
              <span className="text-purple-200">✓ Budget Planning</span>
              <span className="mx-3 text-white/30">|</span>
              <span className="text-blue-200">✓ Smart Suggestions</span>
              <span className="mx-3 text-white/30">|</span>
              <span className="text-green-200">✓ Save Money</span>
            </p>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate('/ai-budget-planner')}
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-white text-purple-600 rounded-full font-bold shadow-2xl hover:shadow-3xl transition-all"
            >
              <Sparkles className="w-5 h-5" /> Try AI Budget Planner
            </motion.button>
          </motion.div>
        </div>
      </section>

      {/* ===== FEATURED STORES ===== */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <span className="inline-block px-4 py-1 bg-green-100 text-green-600 rounded-full text-sm font-semibold mb-4">Popular Stores</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Featured <span className="text-green-600">Stores</span></h2>
            <p className="text-gray-600 max-w-2xl mx-auto">Shop from the best grocery stores near you</p>
          </div>

          {loadingStores ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(6)].map((_, i) => (
                <ShimmerCard key={i} />
              ))}
            </div>
          ) : stores.length === 0 ? (
            <p className="text-center text-gray-500">No stores available right now.</p>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {stores.slice(0, 6).map((store) => {
                const imageSrc = getStoreImage(store);
                const open = isStoreOpen(store);
                const rating = formatRating(store.rating);
                return (
                  <motion.div
                    key={store.id}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    whileHover={{ y: -8 }}
                    onClick={() => goToStore(store.id)}
                    className="group bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all cursor-pointer overflow-hidden border border-gray-100"
                  >
                    <div className="relative h-44 bg-gradient-to-r from-green-500 to-green-600 overflow-hidden">
                      <img
                        src={imageSrc}
                        alt={store.storeName}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = DEFAULT_STORE_IMAGE;
                        }}
                      />
                      <div className="absolute top-3 right-3 bg-green-600 text-white px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-md">
                        <Award className="w-3 h-3" /> Verified
                      </div>
                      <div className={`absolute bottom-3 left-3 px-3 py-1 rounded-full text-xs font-medium ${open ? 'bg-green-500/90' : 'bg-red-500/90'} backdrop-blur-sm text-white`}>
                        {open ? '🟢 Open' : '🔴 Closed'}
                      </div>
                      <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-full text-xs font-medium text-green-700 shadow-md flex items-center gap-1">
                        🚚 Free Delivery
                      </div>
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between">
                        <h3 className="font-bold text-gray-800 text-lg truncate">{store.storeName}</h3>
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                          {rating}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                        <MapPin className="w-3 h-3 text-green-500" />
                        <span className="truncate">{store.city || 'Location not available'}</span>
                      </div>
                      <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> 20-30 min</span>
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); goToStore(store.id); }}
                        className="mt-3 w-full py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-semibold transition shadow-md group-hover:shadow-lg"
                        aria-label={`View ${store.storeName}`}
                      >
                        View Store →
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
          <div className="text-center mt-8">
            <button
              onClick={() => navigate('/stores')}
              className="text-green-600 font-medium hover:underline inline-flex items-center gap-1"
              aria-label="View all stores"
            >
              View All Stores <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <span className="inline-block px-4 py-1 bg-green-100 text-green-600 rounded-full text-sm font-semibold mb-4">How It Works</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Simple <span className="text-green-600">4-Step</span> Process</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">Ordering groceries has never been easier.</p>
          </div>
          <div className="grid md:grid-cols-4 gap-8">
            {howItWorks.map((step, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="text-center"
              >
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 text-green-600 shadow-md">
                  {step.icon}
                </div>
                <h3 className="text-xl font-bold text-gray-800">{step.title}</h3>
                <p className="text-gray-500">{step.desc}</p>
                {idx < 3 && <div className="hidden md:block text-2xl text-gray-300 mt-4">↓</div>}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FAQ ===== */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="text-center mb-12">
            <span className="inline-block px-4 py-1 bg-green-100 text-green-600 rounded-full text-sm font-semibold mb-4">FAQ</span>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Frequently Asked <span className="text-green-600">Questions</span></h2>
          </div>
          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div key={idx} className="border border-gray-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition">
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full px-6 py-4 flex items-center justify-between bg-white hover:bg-gray-50 transition text-left"
                  aria-label={`Toggle ${faq.q}`}
                >
                  <span className="font-semibold text-gray-800">{faq.q}</span>
                  <ChevronDown className={`w-5 h-5 text-gray-500 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {openFaq === idx && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="px-6 pb-4 text-gray-600"
                    >
                      {faq.a}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CTA ===== */}
      <section className="py-20 bg-gradient-to-r from-green-600 to-green-700">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Ready to Start Shopping?</h2>
            <p className="text-white/90 mb-8 max-w-2xl mx-auto">Join thousands of happy customers who shop with us daily</p>
            <button
              onClick={handleStartShopping}
              disabled={isNavigating}
              className={`inline-flex items-center gap-2 px-8 py-3 bg-white text-green-600 rounded-full font-semibold transition-all hover:shadow-lg hover:-translate-y-1 ${isNavigating ? 'opacity-70 cursor-not-allowed' : ''}`}
              aria-label="Start shopping now"
            >
              {isNavigating ? <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading...</span> : getButtonText()}
            </button>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default Home;