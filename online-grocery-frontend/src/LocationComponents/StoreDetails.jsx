// src/LocationComponent/StoreDetails.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Star,
  MapPin,
  Clock,
  Truck,
  Sparkles,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Search,
  Store,
  ShoppingCart,
  Award,
  Package,
  ChevronDown,
  Filter
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';
import { generateBudgetPlan } from '../services/aiService';
import { addToCartService } from '../services/cartService';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8085';

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08
    }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

const StoreDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [productError, setProductError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categories, setCategories] = useState([]);
  const [sortBy, setSortBy] = useState('');

  const [budget, setBudget] = useState('');
  const [familySize, setFamilySize] = useState('2');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPlan, setAiPlan] = useState(null);
  const [aiError, setAiError] = useState('');
  const [showAiPlanner, setShowAiPlanner] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);

  // ============================================================
  // ROLE-BASED ACCESS CONTROL
  // ============================================================
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    if (user && user.id) {
      if (user.role === 'SHOP' || user.role === 'SHOP_OWNER') {
        toast.error('Shop owners cannot access shopping page. Please go to dashboard.');
        navigate('/shop');
        return;
      }
      if (user.role === 'DELIVERY') {
        toast.error('Delivery person cannot access store details');
        navigate('/delivery/dashboard');
        return;
      }
    }

    if (id) {
      fetchStoreData();
    }
  }, [id, navigate]);

  // ============================================================
  // FETCH STORE DATA
  // ============================================================
  const fetchStoreData = async () => {
    try {
      setLoading(true);
      setProductError('');
      const response = await api.get('/shops/approved');
      
      if (response.data?.success) {
        const foundStore = (response.data.data || []).find(shop => Number(shop.id) === Number(id));
        if (foundStore) {
          setStore(foundStore);
          await Promise.all([
            fetchStoreProducts(foundStore.id),
            fetchStoreCategories(foundStore.id)
          ]);
        } else {
          toast.error('Store not found');
          navigate('/stores');
        }
      }
    } catch (error) {
      console.error('Error fetching store:', error);
      toast.error('Failed to load store');
      navigate('/stores');
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // FETCH VARIANTS
  // ============================================================
  const fetchProductVariants = async (productId) => {
    try {
      const response = await api.get(`/product/variant/product/${productId}`);
      if (response.data?.success) {
        return (response.data.data || []).map(v => ({
          id: v.id,
          variantName: v.variantName || v.variant_name || 'Variant',
          price: Number(v.price ?? 0),
          stock: Number(v.stock ?? v.stock_quantity ?? 0),
          quantityValue: v.quantityValue || v.quantity_value || '',
          unit: v.unit || '',
          isDefault: v.isDefault || v.is_default || false,
        }));
      }
      return [];
    } catch (error) {
      console.warn(`Variant fetch failed for product ${productId}:`, error);
      return [];
    }
  };

  // ============================================================
  // FETCH PRODUCTS WITH VARIANTS
  // ============================================================
  const fetchStoreProducts = async (storeId) => {
    try {
      setProductError('');
      
      const token = localStorage.getItem('token');
      const headers = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await api.get('/product/fetch/groceryShop-wise', {
        params: { groceryShopId: storeId },
        headers: headers
      });

      if (response.data?.success) {
        const productsData = response.data.data || [];

        if (productsData.length === 0) {
          setProductError('This store currently has no products available.');
        }

        const productsWithVariants = await Promise.all(
          productsData.map(async (product) => {
            const variants = await fetchProductVariants(product.id);
            return {
              ...product,
              variants
            };
          })
        );

        setProducts(productsWithVariants);
        setFilteredProducts(productsWithVariants);
      } else {
        setProductError(response.data?.message || 'Unable to load products. Please try again.');
        setProducts([]);
        setFilteredProducts([]);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      if (error.response?.status === 403) {
        setProductError('⚠️ Access denied. Please login to view products, or contact support if you believe this is an error.');
      } else if (error.response?.status === 401) {
        setProductError('Session expired. Please login again.');
      } else if (error.code === 'ERR_NETWORK') {
        setProductError('Network error. Please check your internet connection.');
      } else {
        setProductError('Failed to load products. Please refresh the page.');
      }
      setProducts([]);
      setFilteredProducts([]);
    }
  };

  // ============================================================
  // FETCH CATEGORIES
  // ============================================================
  const fetchStoreCategories = async (storeId) => {
    try {
      const token = localStorage.getItem('token');
      const headers = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await api.get(`/categories/store/${storeId}/active`, {
        headers: headers
      });
      if (response.data?.success) {
        setCategories(response.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      setCategories([]);
    }
  };

  // ============================================================
  // MEMOIZED HELPERS
  // ============================================================
  const getDefaultVariantId = useCallback((product) => {
    if (!product?.variants?.length) return null;

    const availableVariants = product.variants.filter(
      v => Number(v.stock) > 0
    );

    if (!availableVariants.length) return null;

    const cheapest = availableVariants.reduce(
      (min, v) =>
        Number(v.price) < Number(min.price) ? v : min,
      availableVariants[0]
    );

    return cheapest.id;
  }, []);

  const getMinPrice = useCallback((product) => {
    if (!product?.variants?.length) {
      return Number(product.price ?? 0);
    }

    const availableVariants = product.variants.filter(
      v => Number(v.stock) > 0
    );

    if (!availableVariants.length) {
      return Number(product.price ?? 0);
    }

    return Math.min(...availableVariants.map(v => Number(v.price)));
  }, []);

  // ============================================================
  // FILTER PRODUCTS
  // ============================================================
  const filterProducts = () => {
    let filtered = [...products];
    
    if (searchTerm) {
      filtered = filtered.filter(product =>
        product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (selectedCategory) {
      filtered = filtered.filter(product => {
        const productCategoryId = product.category?.id || product.categoryId;
        return Number(productCategoryId) === Number(selectedCategory);
      });
    }

    if (sortBy === 'price-low') {
      filtered.sort((a, b) => getMinPrice(a) - getMinPrice(b));
    } else if (sortBy === 'price-high') {
      filtered.sort((a, b) => getMinPrice(b) - getMinPrice(a));
    } else if (sortBy === 'name') {
      filtered.sort((a, b) => a.name?.localeCompare(b.name));
    }
    
    setFilteredProducts(filtered);
  };

  useEffect(() => {
    filterProducts();
  }, [searchTerm, selectedCategory, sortBy, products]);

  // ============================================================
  // CART HANDLERS
  // ============================================================
  const handleAddAllToCart = async () => {
    if (!aiPlan || !aiPlan.items) {
      toast.error('No items to add!');
      return;
    }
    
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (!token || !user.id) {
      toast.error('Please login first to buy this product!');
      navigate('/login');
      return;
    }

    if (aiPlan.totalEstimatedCost > parseFloat(budget)) {
      toast.error(`⚠️ AI plan (₹${aiPlan.totalEstimatedCost.toFixed(2)}) exceeds your budget (₹${parseFloat(budget).toFixed(2)})`);
      return;
    }

    setAddingToCart(true);
    let addedCount = 0;
    let failedItems = [];

    try {
      for (const item of aiPlan.items) {
        const product = products.find(p => p.id === item.productId);
        if (!product) {
          failedItems.push(item.name);
          continue;
        }
        const variantId = getDefaultVariantId(product);
        if (variantId === null) {
          failedItems.push(item.name);
          continue;
        }
        try {
          await addToCartService(item.productId, item.quantity || 1, variantId);
          addedCount++;
        } catch (err) {
          failedItems.push(item.name);
          console.warn(`Failed to add ${item.name}:`, err);
        }
      }
      
      if (addedCount === aiPlan.items.length) {
        toast.success(`✅ ${addedCount} items added to cart!`);
        setTimeout(() => {
          navigate('/customer/cart');
        }, 800);
      } else if (addedCount > 0) {
        toast.success(`✅ ${addedCount} items added. ${failedItems.length} items failed.`);
      } else {
        toast.error('Failed to add items. Please try again.');
      }
    } catch (error) {
      console.error('Add all to cart error:', error);
      toast.error('Failed to add all items. Some items may already be in cart.');
    } finally {
      setAddingToCart(false);
    }
  };

  const handleAddSingleToCart = async (productId, variantId = null) => {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (!token || !user.id) {
      toast.error('Please login first to buy this product!');
      navigate('/login');
      return;
    }

    if (variantId === null) {
      toast.error('No available variant for this product');
      return;
    }

    try {
      await addToCartService(productId, 1, variantId);
      toast.success('✅ Item added to cart!');
    } catch (error) {
      console.error('Add to cart error:', error);
      toast.error('Failed to add item to cart');
    }
  };

  // ============================================================
  // AI BUDGET PLANNER
  // ============================================================
  const handleGenerateAI = async (e) => {
    e.preventDefault();
    
    if (!budget || parseFloat(budget) < 50) {
      setAiError('Please enter a valid budget (minimum ₹50)');
      return;
    }
    
    setAiLoading(true);
    setAiError('');
    setAiPlan(null);

    try {
      const result = await generateBudgetPlan(
        budget, 
        familySize,
        parseInt(id)
      );
      
      if (result.success) {
        setAiPlan(result);
        toast.success('🎯 AI Plan generated successfully!');
      } else {
        setAiError(result.message || 'Failed to generate plan');
      }
    } catch (err) {
      setAiError(typeof err === 'string' ? err : 'Failed to generate plan');
    } finally {
      setAiLoading(false);
    }
  };

  const handleClear = () => {
    setSearchTerm('');
    setSelectedCategory('');
    setSortBy('');
  };

  // ============================================================
  // IMAGE HELPERS
  // ============================================================
  const FALLBACK_IMAGE = 'https://cdn-icons-png.flaticon.com/512/1323/1323985.png';

  const getImageUrl = (image) => {
    if (!image) return FALLBACK_IMAGE;
    if (image.startsWith('http')) return image;
    return `${API_URL}/uploads/${image}`;
  };

  const getShopImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) return imageUrl;
    if (imageUrl.startsWith('/uploads/')) return `${API_URL}${imageUrl}`;
    return `${API_URL}/uploads/${imageUrl}`;
  };

  // ============================================================
  // LOADING & ERROR STATES
  // ============================================================
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden mb-6 animate-pulse">
            <div className="h-48 md:h-64 bg-gray-200"></div>
            <div className="p-6">
              <div className="h-8 bg-gray-200 rounded w-1/3 mb-3"></div>
              <div className="h-4 bg-gray-200 rounded w-2/3 mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1,2,3,4,5,6,7,8].map(i => (
              <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-pulse">
                <div className="h-48 bg-gray-200"></div>
                <div className="p-4">
                  <div className="h-5 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-full mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3 mb-3"></div>
                  <div className="h-6 bg-gray-200 rounded w-1/3"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
        
      </div>
    );
  }

  if (!store) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-20 text-center">
          <div className="bg-white rounded-2xl shadow-xl p-12">
            <span className="text-6xl">🏪</span>
            <h2 className="text-2xl font-bold mt-4 text-gray-800">Store Not Found</h2>
            <button onClick={() => navigate('/stores')} className="mt-6 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-lg transition">Back to Stores</button>
          </div>
        </div>
        {/* ❌ Footer removed – it's global */}
      </div>
    );
  }

  const totalProducts = products.length;

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">

        {/* HERO BANNER */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative rounded-2xl overflow-hidden mb-8 bg-gradient-to-r from-emerald-600 to-green-700 shadow-xl"
        >
          <div className="absolute inset-0 opacity-20">
            {store.imageUrl ? (
              <motion.img
                src={getShopImageUrl(store.imageUrl)}
                alt=""
                initial={{ scale: 1.1 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1.5, ease: 'easeOut' }}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-emerald-700 to-green-800"></div>
            )}
          </div>

          <div className="relative bg-white/10 backdrop-blur-md border border-white/20">
            <div className="flex flex-col md:flex-row items-center gap-6 p-6 md:p-8">
              <div className="w-24 h-24 md:w-32 md:h-32 rounded-2xl overflow-hidden border-4 border-white/30 shadow-xl flex-shrink-0 bg-white">
                {store.imageUrl ? (
                  <img src={getShopImageUrl(store.imageUrl)} alt={store.storeName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-5xl">🏪</div>
                )}
              </div>

              <div className="flex-1 text-center md:text-left">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-1">
                  <h1 className="text-2xl md:text-3xl font-bold text-white">{store.storeName}</h1>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-400/30 text-white text-xs font-medium rounded-full border border-emerald-300/50">
                    <Award className="w-3 h-3" /> Verified
                  </span>
                </div>
                
                <p className="text-white/80 text-sm mb-3 max-w-2xl">
                  {store.description || `Fresh groceries and daily essentials available at ${store.storeName}.`}
                </p>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-sm text-white/90">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" /> 
                    {store.address || `${store.city || ''}, ${store.area || ''}`}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" /> 
                    <span className={`font-medium ${store.open !== false ? 'text-green-300' : 'text-red-300'}`}>
                      {store.open !== false ? '🟢 Open' : '🔴 Closed'}
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Package className="w-4 h-4" /> {totalProducts} Products
                  </span>
                </div>
              </div>

              <div className="flex gap-4 md:gap-6 flex-shrink-0">
                <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2 text-center border border-white/10">
                  <div className="text-xl font-bold text-white">{totalProducts}</div>
                  <div className="text-xs text-white/70">Products</div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* STATS CARDS */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6"
        >
          <motion.div variants={cardVariants} className="bg-white rounded-xl p-3 shadow-sm border border-gray-100 flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center"><Package className="w-5 h-5 text-emerald-600" /></div>
            <div><div className="text-lg font-bold text-gray-800">{totalProducts}</div><div className="text-xs text-gray-400">Products</div></div>
          </motion.div>
          <motion.div variants={cardVariants} className="bg-white rounded-xl p-3 shadow-sm border border-gray-100 flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center"><CheckCircle2 className="w-5 h-5 text-green-600" /></div>
            <div><div className="text-lg font-bold text-green-600">{store.open !== false ? 'Open' : 'Closed'}</div><div className="text-xs text-gray-400">Status</div></div>
          </motion.div>
          <motion.div variants={cardVariants} className="bg-white rounded-xl p-3 shadow-sm border border-gray-100 flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center"><Truck className="w-5 h-5 text-blue-600" /></div>
            <div><div className="text-lg font-bold text-gray-800">Home Delivery</div><div className="text-xs text-gray-400">Available</div></div>
          </motion.div>
          <motion.div variants={cardVariants} className="bg-white rounded-xl p-3 shadow-sm border border-gray-100 flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center"><Store className="w-5 h-5 text-purple-600" /></div>
            <div><div className="text-lg font-bold text-gray-800">{categories.length}</div><div className="text-xs text-gray-400">Categories</div></div>
          </motion.div>
        </motion.div>

        {/* BREADCRUMB */}
        <div className="mb-4 text-sm text-gray-500 flex items-center gap-2">
          <button onClick={() => navigate('/')} className="hover:text-emerald-600 transition">Home</button>
          <span>/</span>
          <button onClick={() => navigate('/stores')} className="hover:text-emerald-600 transition">Stores</button>
          <span>/</span>
          <span className="text-emerald-700 font-medium truncate max-w-[150px]">{store.storeName}</span>
        </div>

        {/* AI BUDGET PLANNER */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-6"
        >
          <div className="bg-gradient-to-br from-emerald-50 via-white to-teal-50 rounded-2xl shadow-xl border border-emerald-100 overflow-hidden">
            <div 
              className="p-5 cursor-pointer hover:bg-emerald-50/50 transition flex items-center justify-between"
              onClick={() => setShowAiPlanner(!showAiPlanner)}
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-800">🤖 Smart Grocery Assistant</h3>
                  <p className="text-xs text-gray-500">Create your budget-based shopping list</p>
                </div>
              </div>
              <motion.div
                animate={{ rotate: showAiPlanner ? 180 : 0 }}
                transition={{ duration: 0.3 }}
                className="text-gray-400"
              >
                <ChevronDown className="w-5 h-5" />
              </motion.div>
            </div>

            <AnimatePresence>
              {showAiPlanner && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="border-t border-emerald-100 overflow-hidden"
                >
                  <div className="p-5">
                    <div className="bg-emerald-100/50 rounded-xl p-3 mb-4 border border-emerald-200">
                      <p className="text-sm text-emerald-700 flex items-center gap-2">
                        <Store className="w-4 h-4" />
                        AI will generate plan using products from: <strong>{store.storeName}</strong>
                      </p>
                    </div>

                    <form onSubmit={handleGenerateAI} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">💰 Budget (₹)</label>
                          <input
                            type="number"
                            placeholder="e.g., 500"
                            value={budget}
                            onChange={(e) => setBudget(e.target.value)}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition"
                            required
                            min="50"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">👨‍👩‍👦 Family Size</label>
                          <select
                            value={familySize}
                            onChange={(e) => setFamilySize(e.target.value)}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition"
                          >
                            {[...Array(10).keys()].map(n => (
                              <option key={n + 1} value={n + 1}>{n + 1} {n + 1 === 1 ? 'person' : 'people'}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {aiError && (
                        <div className="p-3 bg-red-50 text-red-600 rounded-xl text-sm flex items-start gap-2 border border-red-200">
                          <AlertCircle className="w-5 h-5 flex-shrink-0" />
                          <span>{aiError}</span>
                        </div>
                      )}

                      <motion.button
                        type="submit"
                        disabled={aiLoading}
                        className="relative overflow-hidden w-full py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-bold rounded-xl hover:shadow-xl transition hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0 flex items-center justify-center gap-2"
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <motion.span
                          animate={{
                            x: ['-150%', '150%']
                          }}
                          transition={{
                            duration: 2.5,
                            repeat: Infinity,
                            ease: 'linear'
                          }}
                          className="absolute inset-0 w-1/2 bg-white/20 skew-x-12"
                        />
                        {aiLoading ? (
                          <><Loader2 className="w-5 h-5 animate-spin" /> Generating AI Plan...</>
                        ) : (
                          <><Sparkles className="w-4 h-4" /> Generate AI Plan for {store.storeName}</>
                        )}
                      </motion.button>
                    </form>

                    {aiPlan && aiPlan.success && (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-6"
                      >
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                          <div className="bg-white rounded-xl p-3 shadow-sm border border-gray-200 text-center">
                            <div className="text-xs text-gray-400">💰 Budget</div>
                            <div className="text-lg font-bold text-emerald-600">₹{parseFloat(budget).toFixed(2)}</div>
                          </div>
                          <div className="bg-white rounded-xl p-3 shadow-sm border border-gray-200 text-center">
                            <div className="text-xs text-gray-400">🛒 Total Cost</div>
                            <div className="text-lg font-bold text-gray-800">₹{aiPlan.totalEstimatedCost?.toFixed(2)}</div>
                          </div>
                          <div className="bg-white rounded-xl p-3 shadow-sm border border-gray-200 text-center">
                            <div className="text-xs text-gray-400">💵 Savings</div>
                            <div className="text-lg font-bold text-green-600">₹{Math.max(0, parseFloat(budget) - (aiPlan.totalEstimatedCost || 0)).toFixed(2)}</div>
                          </div>
                          <div className="bg-white rounded-xl p-3 shadow-sm border border-gray-200 text-center">
                            <div className="text-xs text-gray-400">📦 Items</div>
                            <div className="text-lg font-bold text-gray-800">{aiPlan.items?.length || 0}</div>
                          </div>
                        </div>

                        {aiPlan.totalEstimatedCost > parseFloat(budget) && (
                          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl">
                            <p className="text-sm text-red-600 flex items-center gap-2">
                              <AlertCircle className="w-4 h-4" />
                              ⚠️ Plan (₹{aiPlan.totalEstimatedCost.toFixed(2)}) exceeds budget (₹{parseFloat(budget).toFixed(2)})
                            </p>
                          </div>
                        )}

                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                          <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                            <h4 className="font-semibold text-gray-700">AI Shopping List</h4>
                            <span className="text-xs text-gray-400">{aiPlan.items?.length} items</span>
                          </div>

                          <div className="divide-y divide-gray-100">
                            {aiPlan.items?.map((item, idx) => {
                              const product = products.find(p => p.id === item.productId);
                              const variantId = product ? getDefaultVariantId(product) : null;
                              return (
                                <motion.div
                                  key={idx}
                                  initial={{ opacity: 0, x: -10 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ delay: idx * 0.05 }}
                                  className="p-3 hover:bg-gray-50 transition flex flex-wrap items-center gap-3"
                                >
                                  <div className="flex-1 min-w-[120px]">
                                    <div className="font-medium text-gray-800 text-sm">{item.name}</div>
                                    <div className="text-xs text-gray-400">{item.reason}</div>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <span className="text-xs text-gray-500">Qty: {item.quantity}</span>
                                    <span className="font-bold text-emerald-600 text-sm">₹{item.price?.toFixed(2)}</span>
                                    <motion.button
                                      whileTap={{ scale: 0.9 }}
                                      whileHover={{ scale: 1.05 }}
                                      onClick={() => {
                                        if (!product) {
                                          toast.error('Product not found');
                                          return;
                                        }
                                        const vid = getDefaultVariantId(product);
                                        handleAddSingleToCart(item.productId, vid);
                                      }}
                                      disabled={!product || variantId === null}
                                      className={`px-3 py-1 text-white text-xs rounded-lg transition flex items-center gap-1 ${
                                        !product || variantId === null
                                          ? 'bg-gray-400 cursor-not-allowed'
                                          : 'bg-emerald-600 hover:bg-emerald-700'
                                      }`}
                                    >
                                      <ShoppingCart className="w-3 h-3" />
                                      {!product || variantId === null ? 'Unavailable' : 'Add'}
                                    </motion.button>
                                  </div>
                                </motion.div>
                              );
                            })}
                          </div>

                          <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex flex-wrap gap-3">
                            <motion.button
                              whileTap={{ scale: 0.95 }}
                              onClick={handleAddAllToCart}
                              disabled={addingToCart}
                              className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-semibold rounded-lg transition text-sm flex items-center gap-2 shadow-md disabled:opacity-50"
                            >
                              {addingToCart ? (
                                <><Loader2 className="w-4 h-4 animate-spin" /> Adding...</>
                              ) : (
                                <><ShoppingCart className="w-4 h-4" /> Add All & Go to Cart</>
                              )}
                            </motion.button>
                            <button
                              onClick={() => { setAiPlan(null); toast.info('Plan cleared'); }}
                              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium rounded-lg transition text-sm"
                            >
                              ✕ Clear
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* SEARCH + FILTER BAR */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6"
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[200px] relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="🔍 Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none text-sm transition"
              />
            </div>

            {categories.length > 0 && (
              <div className="min-w-[150px] relative">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm bg-white appearance-none pr-8"
                >
                  <option value="">All Categories</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            )}

            <div className="min-w-[140px] relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm bg-white appearance-none pr-8"
              >
                <option value="">Sort by</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name">Name A-Z</option>
              </select>
              <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>

            {(searchTerm || selectedCategory || sortBy) && (
              <button
                onClick={handleClear}
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 text-sm rounded-lg transition font-medium"
              >
                ✕ Clear
              </button>
            )}
          </div>
        </motion.div>

        {/* PRODUCTS GRID */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="h-7 w-1 bg-emerald-600 rounded-full"></div>
              <h2 className="text-xl font-bold text-gray-800">Available Products</h2>
            </div>
            <span className="text-sm text-gray-400 bg-white px-3 py-1 rounded-full border border-gray-200">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}
            </span>
          </div>

          {filteredProducts.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-white rounded-2xl p-12 text-center border border-gray-200"
            >
              <div className="text-6xl mb-4">📦</div>
              {productError ? (
                <>
                  <h3 className="text-xl font-semibold text-red-600">⚠️ {productError}</h3>
                  <p className="text-gray-400 text-sm mt-1">Please try refreshing the page or contact support.</p>
                </>
              ) : (
                <>
                  <h3 className="text-xl font-semibold text-gray-800">No Products Available</h3>
                  <p className="text-gray-400 text-sm mt-1">Try browsing another store</p>
                </>
              )}
              <button onClick={() => navigate('/stores')} className="mt-4 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-lg transition">Browse Stores →</button>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredProducts.map((product, index) => {
                const minPrice = getMinPrice(product);
                const totalStock = product.variants?.length
                  ? product.variants.reduce((sum, v) => sum + (v.stock || 0), 0)
                  : product.quantity || 0;
                const defaultVariantId = getDefaultVariantId(product);
                const canAdd = totalStock > 0 && defaultVariantId !== null;

                return (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    whileHover={{
                      y: -8,
                      scale: 1.02,
                      transition: { duration: 0.2 }
                    }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => navigate(`/product/${product.id}`)}
                    className="group bg-white rounded-xl shadow-sm hover:shadow-xl border border-gray-200 hover:border-emerald-300 overflow-hidden transition-all duration-300 cursor-pointer"
                  >
                    <div className="relative h-48 overflow-hidden bg-gray-100">
                      <img 
                        src={getImageUrl(product.image1)}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        onError={(e) => { e.target.src = FALLBACK_IMAGE; }}
                        loading="lazy"
                      />
                      {totalStock <= 5 && totalStock > 0 && (
                        <span className="absolute top-2 right-2 px-2.5 py-1 bg-orange-500 text-white text-xs font-medium rounded-lg">
                          Only {totalStock} left
                        </span>
                      )}
                      {totalStock <= 0 && (
                        <span className="absolute top-2 right-2 px-2.5 py-1 bg-red-500 text-white text-xs font-medium rounded-lg">
                          Out of Stock
                        </span>
                      )}
                    </div>

                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-gray-800 text-sm line-clamp-1">{product.name}</h3>
                        {product.categoryName && (
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 text-xs rounded-full whitespace-nowrap">
                            {product.categoryName}
                          </span>
                        )}
                      </div>
                      
                      <p className="text-gray-400 text-xs mt-1 line-clamp-2 min-h-[32px]">
                        {product.description?.substring(0, 60) || 'Fresh grocery product'}
                      </p>

                      <div className="flex items-center gap-1 mt-1">
                        <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                        {product.averageRating && product.averageRating > 0 ? (
                          <>
                            <span className="text-xs font-medium text-gray-700">
                              {product.averageRating.toFixed(1)}
                            </span>
                            <span className="text-xs text-gray-400">
                              ({product.reviewCount || 0})
                            </span>
                          </>
                        ) : (
                          <span className="text-xs text-gray-400">No reviews</span>
                        )}
                      </div>

                      <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
                        <div>
                          <span className="text-lg font-bold text-emerald-600">
                            ₹{minPrice.toFixed(2)}
                          </span>
                        </div>
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          whileHover={{ scale: 1.05 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddSingleToCart(product.id, defaultVariantId);
                          }}
                          disabled={!canAdd}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium text-white flex items-center gap-1 ${
                            !canAdd
                              ? 'bg-gray-400 cursor-not-allowed'
                              : 'bg-emerald-600 hover:bg-emerald-700'
                          }`}
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          {!canAdd ? 'Unavailable' : 'Add'}
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* BACK BUTTON */}
        <div className="mt-8 text-center">
          <motion.button
            whileHover={{ x: -4 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate('/stores')}
            className="inline-flex items-center gap-2 text-gray-500 hover:text-emerald-600 transition-all duration-200 group text-sm"
          >
            <ArrowRight className="w-4 h-4 rotate-180 group-hover:-translate-x-1 transition-transform duration-200" />
            Back to Stores
          </motion.button>
        </div>

      </div>

    </div>
  );
};

export default StoreDetails;