// src/ProductComponent/ProductDetails.jsx

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
    Star, ShoppingBag, Minus, Plus, Store,
    Sparkles, Edit, Eye, Share2, Heart,
    MapPin, CheckCircle, AlertCircle, ZoomIn,
    ArrowLeft
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';
import ProductReviews from '../ReviewComponent/ProductReviews';

const ProductDetails = () => {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8085';

    // ✅ Get actual product ID from URL params or query params
    const productIdFromUrl = id || searchParams.get('productId');
    const actualProductId = productIdFromUrl ? Number(productIdFromUrl) : null;

    let user = {};
    try {
        user = JSON.parse(localStorage.getItem('user') || '{}');
    } catch (e) {
        user = {};
    }

    // ✅ Debug: Log user role for troubleshooting
    console.log('🔍 ProductDetails - User from localStorage:', user);
    console.log('🔍 ProductDetails - User role:', user?.role);

    const userRole = user?.role?.toUpperCase() || '';
    const isShopOwner = userRole === 'SHOP';
    const isCustomer = userRole === 'CUSTOMER';
    const isAdmin = userRole === 'ADMIN';
    const userShopId = user?.shopId || user?.groceryShopId || null;

    // State
    const [product, setProduct] = useState(null);
    const [store, setStore] = useState(null);
    const [loading, setLoading] = useState(true);
    const [quantity, setQuantity] = useState(1);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [relatedProducts, setRelatedProducts] = useState([]);
    const [latestOrderId, setLatestOrderId] = useState(null);
    const [deliveryPersonId, setDeliveryPersonId] = useState(null);
    const [addingToCart, setAddingToCart] = useState(false);
    const [isZoomed, setIsZoomed] = useState(false);
    const [zoomPosition, setZoomPosition] = useState({ x: 50, y: 50 });
    const [isWishlisted, setIsWishlisted] = useState(false);

    // Variant States
    const [variants, setVariants] = useState([]);
    const [selectedVariant, setSelectedVariant] = useState(null);

    // ✅ Dynamic Rating States
    const [averageRating, setAverageRating] = useState(0);
    const [reviewCount, setReviewCount] = useState(0);

    const imageContainerRef = useRef(null);

    const FALLBACK_IMAGE = 'https://cdn-icons-png.flaticon.com/512/1323/1323985.png';

    // ✅ Price/stock extraction
    const selectedPrice = selectedVariant?.price ?? product?.price ?? 0;
    const selectedStock = selectedVariant?.stock ?? product?.quantity ?? 0;
    const selectedVariantName = selectedVariant?.variantName || '';

    // ✅ Correct original price calculation
    const discount = product?.discount || 0;
    const originalPrice = discount > 0
        ? selectedPrice / (1 - discount / 100)
        : null;

    // ✅ Safe isOwnProduct check
    const isOwnProduct = isShopOwner &&
        product &&
        Number(userShopId) === Number(product?.groceryShopId);

    // ✅ Helper for related product display – now uses minVariantPrice if available
    const getDisplayPrice = (p) => {
        if (p.minVariantPrice) return p.minVariantPrice;
        return p.price || 0;
    };

    useEffect(() => {
        if (!actualProductId || isNaN(actualProductId)) {
            toast.error('Invalid product ID');
            navigate('/stores');
            return;
        }
        fetchProduct(actualProductId);
        if (isCustomer) {
            fetchUserOrders(actualProductId);
        }
        window.scrollTo({ top: 0, behavior: 'instant' });
    }, [actualProductId]);

    const fetchProduct = async (productId) => {
        try {
            setLoading(true);
            const response = await api.get('/product/fetch', {
                params: { productId: Number(productId) }
            });
            if (response.data && response.data.id) {
                const productData = response.data;
                setProduct(productData);
                await fetchVariants(productData.id);
                await fetchRatingSummary(productData.id);
                if (productData.groceryShopId) {
                    fetchStoreDetails(productData.groceryShopId);
                    fetchRelatedProducts(productData.categoryId, productData.groceryShopId, productData.id);
                }
            } else {
                toast.error('Product not found');
                navigate('/stores');
            }
        } catch (error) {
            toast.error('Failed to load product');
            navigate('/stores');
        } finally {
            setLoading(false);
        }
    };

    // ✅ fetch variants
    const fetchVariants = async (productId) => {
        try {
            const response = await api.get(`/product/variant/product/${productId}`);
            if (response.data?.success && response.data.data?.length > 0) {
                const rawVariants = response.data.data;
                const variantList = rawVariants.map(v => ({
                    id: v.id,
                    variantName: v.variantName || 'Variant',
                    price: Number(v.price) || 0,
                    stock: Number(v.stock || 0),
                    quantityValue: v.quantityValue || '',
                    unit: v.unit || '',
                    isDefault: v.isDefault || false,
                }));
                setVariants(variantList);

                // Select cheapest variant as default
                const cheapestVariant = variantList.reduce(
                    (min, v) => v.price < min.price ? v : min,
                    variantList[0]
                );
                setSelectedVariant(cheapestVariant);
                setQuantity(1);
            } else {
                setVariants([]);
                setSelectedVariant(null);
                setQuantity(1);
            }
        } catch (error) {
            console.error('Variant fetch error:', error);
            setVariants([]);
            setSelectedVariant(null);
            setQuantity(1);
        }
    };

    // ✅ Fetch rating summary
    const fetchRatingSummary = async (productId) => {
        try {
            const response = await api.get(`/reviews/product/${productId}/rating`);
            if (response.data?.success) {
                const data = response.data.data;
                setAverageRating(data.averageRating || 0);
                setReviewCount(data.count || 0);
            }
        } catch (error) {
            console.warn('Failed to fetch rating summary:', error);
            setAverageRating(0);
            setReviewCount(0);
        }
    };

    const fetchStoreDetails = async (storeId) => {
        try {
            const response = await api.get('/shops/approved');
            if (response.data?.success) {
                const foundStore = response.data.data.find(shop => Number(shop.id) === Number(storeId));
                setStore(foundStore || null);
            }
        } catch (error) {
            console.error('Error fetching store:', error);
        }
    };

    // ✅ fetch related products with min variant price
    const fetchRelatedProducts = async (categoryId, shopId, currentProductId) => {
        try {
            const response = await api.get('/product/fetch/category-wise', {
                params: { categoryId: categoryId }
            });
            if (response.data?.success && response.data.data) {
                let filtered = response.data.data.filter(
                    p => p.id !== currentProductId && Number(p.groceryShopId) === Number(shopId)
                );
                filtered = filtered.slice(0, 4);

                const productsWithMinPrice = await Promise.all(
                    filtered.map(async (p) => {
                        try {
                            const variantRes = await api.get(`/product/variant/product/${p.id}`);
                            let minPrice = Number(p.price) || 0;
                            if (variantRes.data?.success && variantRes.data.data?.length > 0) {
                                const prices = variantRes.data.data.map(v => Number(v.price));
                                minPrice = Math.min(...prices);
                            }
                            return { ...p, minVariantPrice: minPrice };
                        } catch {
                            return { ...p, minVariantPrice: Number(p.price) || 0 };
                        }
                    })
                );
                setRelatedProducts(productsWithMinPrice);
            }
        } catch (error) {
            console.error('Error fetching related products:', error);
        }
    };

    // ✅ fetchUserOrders with proper productId
    const fetchUserOrders = async (productId) => {
        const token = localStorage.getItem('token');
        const userData = JSON.parse(localStorage.getItem('user') || '{}');
        if (!token || !userData.id || userData.role?.toUpperCase() !== 'CUSTOMER') return;
        try {
            const response = await api.get(`/orders/user/${userData.id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (response.data?.success && response.data.data?.length > 0) {
                const productOrders = response.data.data.filter(
                    order => {
                        const orderProductId = order.productId || order.items?.[0]?.product?.id;
                        return Number(orderProductId) === Number(productId) && order.status === 'DELIVERED';
                    }
                );
                if (productOrders.length > 0) {
                    const latestOrder = productOrders[0];
                    setLatestOrderId(latestOrder.id);
                    setDeliveryPersonId(latestOrder.deliveryPerson?.id || null);
                }
            }
        } catch (error) {
            console.warn('Orders fetch failed:', error.message);
        }
    };

    const getImageUrl = (image) => {
        if (!image) return null;
        if (image.startsWith('http')) return image;
        return `${BASE_URL}/api/product/image/${image}`;
    };

    const getProductImages = () => {
        const images = [];
        const uniqueImages = new Set();
        if (product?.image1 && product.image1 !== 'null' && product.image1 !== '') uniqueImages.add(product.image1);
        if (product?.image2 && product.image2 !== 'null' && product.image2 !== '') uniqueImages.add(product.image2);
        if (product?.image3 && product.image3 !== 'null' && product.image3 !== '') uniqueImages.add(product.image3);
        uniqueImages.forEach(img => images.push(getImageUrl(img)));
        if (images.length === 0) images.push(FALLBACK_IMAGE);
        return images;
    };

    const nextImage = () => {
        const images = getProductImages();
        setCurrentImageIndex((prev) => (prev + 1) % images.length);
    };

    const prevImage = () => {
        const images = getProductImages();
        setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
    };

    const selectImage = (index) => {
        setCurrentImageIndex(index);
    };

    const handleMouseMove = (e) => {
        if (!imageContainerRef.current) return;
        const rect = imageContainerRef.current.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        setZoomPosition({ x, y });
    };

    // ✅ addToCart
    const addToCart = async () => {
        if (!isCustomer) {
            toast.error('Only customers can add products to cart!');
            return;
        }

        const token = localStorage.getItem('token');
        const userData = JSON.parse(localStorage.getItem('user') || '{}');

        if (!token || !userData.id) {
            toast.error('Please login to buy the products!!!');
            navigate('/login');
            return;
        }

        if (!product || !product.id) {
            toast.error('Product not found');
            return;
        }

        if (selectedStock <= 0) {
            toast.error('Selected variant is out of stock!');
            return;
        }

        setAddingToCart(true);

        try {
            const response = await api.post('/cart/add', {
                userId: userData.id,
                productId: product.id,
                quantity: Number(quantity),
                variantId: selectedVariant ? selectedVariant.id : null
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.data?.success) {
                const variantText = selectedVariant?.variantName ? ` (${selectedVariant.variantName})` : '';
                toast.success(`${quantity} x ${product?.name}${variantText} added to cart!`);
            } else {
                toast.error(response.data?.message || 'Failed to add to cart');
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to add to cart');
        } finally {
            setAddingToCart(false);
        }
    };

    const handleWishlist = () => {
        setIsWishlisted(!isWishlisted);
        toast.success(isWishlisted ? 'Removed from wishlist' : 'Added to wishlist! ❤️');
    };

    const handleShare = async () => {
        try {
            await navigator.share({
                title: product?.name || 'Check out this product!',
                text: product?.description || 'Amazing product at Grocery-Mart!',
                url: window.location.href,
            });
        } catch (error) {
            if (error.name !== 'AbortError') {
                navigator.clipboard.writeText(window.location.href);
                toast.success('Link copied to clipboard!');
            }
        }
    };

    const goToProduct = (productId) => {
        const currentShopId = product?.groceryShopId;
        navigate(`/product/${productId}${currentShopId ? `?shopId=${currentShopId}` : ''}`);
        window.scrollTo({ top: 0, behavior: 'instant' });
    };

    // ✅ Professional Back Handler with Admin support
    const handleBack = () => {
        if (isAdmin) {
            navigate('/admin/products');
        } else if (isShopOwner) {
            navigate('/shop/products');
        } else {
            navigate(-1);
        }
    };

    const handleQuantityChange = (e) => {
        let value = parseInt(e.target.value);
        if (isNaN(value) || value < 1) value = 1;
        if (value > selectedStock) value = selectedStock;
        setQuantity(value);
    };

    const getStockBadge = () => {
        if (selectedStock <= 0) {
            return <span className="flex items-center gap-1 px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium"><AlertCircle className="w-4 h-4" /> Out of Stock</span>;
        } else if (selectedStock <= 5) {
            return <span className="flex items-center gap-1 px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-sm font-medium">⚠️ Only {selectedStock} left</span>;
        } else {
            return <span className="flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium"><CheckCircle className="w-4 h-4" /> In Stock</span>;
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Navbar />
                <div className="flex justify-center items-center h-96">
                    <div className="relative">
                        <div className="animate-spin rounded-full h-16 w-16 border-4 border-emerald-200 border-t-emerald-600"></div>
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="h-8 w-8 bg-emerald-100 rounded-full animate-pulse"></div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!product) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Navbar />
                <div className="max-w-2xl mx-auto px-4 py-20 text-center">
                    <div className="bg-white rounded-2xl shadow-xl p-12">
                        <span className="text-6xl">📦</span>
                        <h2 className="text-2xl font-bold mt-4 text-gray-800">Product Not Found</h2>
                        <button
                            onClick={() => navigate('/stores')}
                            className="mt-6 bg-gradient-to-r from-emerald-500 to-green-600 text-white px-6 py-2 rounded-lg"
                        >
                            Back to Stores
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const productImages = getProductImages();
    const hasMultipleImages = productImages.length > 1;
    const hasVariants = variants.length > 0;

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
            <Navbar />

            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">

                {/* Preview Mode Badge - Only for Shop Owner */}
                {isShopOwner && (
                    <div className="mb-4 p-3 rounded-xl bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 flex items-center gap-2 shadow-sm">
                        <Eye className="w-5 h-5 text-blue-600" />
                        <span className="text-sm font-medium text-blue-700">
                            Preview Mode - You are viewing this product as a customer would see it
                        </span>
                        {!isOwnProduct && (
                            <span className="ml-auto text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded-full">
                                Other Shop's Product
                            </span>
                        )}
                        {isOwnProduct && (
                            <span className="ml-auto text-xs bg-emerald-200 text-emerald-700 px-2 py-1 rounded-full">
                                Your Product
                            </span>
                        )}
                    </div>
                )}

                {/* Sold By */}
                <div className="mb-4 flex flex-wrap items-center gap-2 bg-white rounded-xl px-4 py-2.5 shadow-sm border border-gray-100">
                    <Store className="w-5 h-5 text-emerald-600" />
                    <span className="text-sm text-gray-600">Sold by</span>
                    <span className="font-bold text-emerald-700 text-base">
                        {store?.storeName || product.groceryShopName || 'Grocery Store'}
                    </span>
                    {store?.city && (
                        <span className="text-xs text-gray-400 flex items-center gap-1 ml-1">
                            <MapPin className="w-3 h-3" /> {store.city}
                        </span>
                    )}
                    <span className="ml-auto text-xs text-gray-400 flex items-center gap-1">
                        <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                        {averageRating > 0 ? averageRating.toFixed(1) : '—'}
                        {averageRating > 0 ? ` (${reviewCount} reviews)` : 'No reviews yet'}
                    </span>
                </div>

                {/* Breadcrumb */}
                <div className="mb-6">
                    <nav className="flex text-sm flex-wrap items-center">
                        <button onClick={() => navigate('/')} className="text-gray-500 hover:text-emerald-600 transition-colors duration-200">Home</button>
                        <span className="mx-2 text-gray-400">/</span>
                        <button onClick={() => navigate('/stores')} className="text-gray-500 hover:text-emerald-600 transition-colors duration-200">Stores</button>
                        <span className="mx-2 text-gray-400">/</span>
                        {store && (
                            <>
                                <button onClick={() => navigate(`/store/${store.id}`)} className="text-gray-500 hover:text-emerald-600 transition-colors duration-200">
                                    {store.storeName}
                                </button>
                                <span className="mx-2 text-gray-400">/</span>
                            </>
                        )}
                        <span className="text-emerald-700 font-semibold truncate max-w-[200px]">{product.name}</span>
                    </nav>
                </div>

                {/* Main Product Card */}
                <div className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-300 overflow-hidden border border-gray-100">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">

                        {/* LEFT - Image Slider */}
                        <div className="bg-gradient-to-br from-emerald-50 to-green-50 p-6 flex flex-col items-center justify-center">
                            <div className="relative w-full max-w-md mx-auto">
                                <div
                                    ref={imageContainerRef}
                                    className="relative w-full aspect-square rounded-2xl overflow-hidden bg-white shadow-md cursor-zoom-in group"
                                    onMouseEnter={() => setIsZoomed(true)}
                                    onMouseLeave={() => setIsZoomed(false)}
                                    onMouseMove={handleMouseMove}
                                >
                                    <img
                                        src={productImages[currentImageIndex]}
                                        alt={product.name}
                                        className="w-full h-full object-contain p-4 transition-transform duration-300 group-hover:scale-105"
                                        onError={(e) => { e.target.src = FALLBACK_IMAGE; }}
                                        loading="lazy"
                                    />
                                    {isZoomed && (
                                        <div
                                            className="absolute inset-0 pointer-events-none"
                                            style={{
                                                backgroundImage: `url(${productImages[currentImageIndex]})`,
                                                backgroundSize: '200%',
                                                backgroundPosition: `${zoomPosition.x}% ${zoomPosition.y}%`,
                                                opacity: 0.85
                                            }}
                                        />
                                    )}
                                    <div className="absolute bottom-2 right-2 bg-black/50 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                        <ZoomIn className="w-4 h-4" />
                                    </div>
                                </div>
                                {hasMultipleImages && (
                                    <>
                                        <button onClick={prevImage} className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white rounded-full p-2 shadow-md transition-all duration-200 hover:scale-110 z-10">
                                            <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                            </svg>
                                        </button>
                                        <button onClick={nextImage} className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white rounded-full p-2 shadow-md transition-all duration-200 hover:scale-110 z-10">
                                            <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                        </button>
                                        <div className="absolute bottom-3 right-3 bg-black/60 text-white text-xs px-2 py-1 rounded-full">
                                            {currentImageIndex + 1} / {productImages.length}
                                        </div>
                                    </>
                                )}
                            </div>
                            {hasMultipleImages && (
                                <div className="flex justify-center gap-2 mt-4 flex-wrap">
                                    {productImages.map((img, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => selectImage(idx)}
                                            className={`w-16 h-16 rounded-lg border-2 cursor-pointer transition-all duration-200 overflow-hidden ${currentImageIndex === idx ? 'border-emerald-500 shadow-md scale-105' : 'border-gray-200 opacity-70 hover:opacity-100 hover:border-emerald-300'
                                                }`}
                                        >
                                            <img src={img} alt="Thumb" className="w-full h-full object-cover" loading="lazy" />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* RIGHT - Product Info */}
                        <div className="p-6 lg:p-8">
                            <div className="flex justify-between items-start mb-3">
                                <h1 className="text-2xl font-bold text-gray-800">{product.name}</h1>
                                <div className="flex gap-1">
                                    <button
                                        onClick={handleShare}
                                        className="p-2 hover:bg-gray-100 rounded-full transition-colors duration-200"
                                        title="Share"
                                    >
                                        <Share2 className="w-5 h-5 text-gray-500 hover:text-emerald-600 transition-colors" />
                                    </button>
                                    {isCustomer && (
                                        <button
                                            onClick={handleWishlist}
                                            className="p-2 hover:bg-gray-100 rounded-full transition-colors duration-200"
                                            title="Wishlist"
                                        >
                                            <Heart className={`w-5 h-5 transition-colors ${isWishlisted ? 'fill-red-500 text-red-500' : 'text-gray-400 hover:text-red-500'}`} />
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Rating */}
                            <div className="flex items-center gap-2 mb-4">
                                <div className="flex items-center gap-1">
                                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                    <span className="font-medium text-gray-700">
                                        {averageRating > 0 ? averageRating.toFixed(1) : '—'}
                                    </span>
                                    <span className="text-gray-400 text-sm">
                                        {averageRating > 0 ? `(${reviewCount} reviews)` : 'No reviews yet'}
                                    </span>
                                </div>
                            </div>

                            <div className="mb-5">
                                <div className="flex items-center gap-2 mb-2">
                                    <Sparkles className="w-4 h-4 text-emerald-600" />
                                    <h3 className="text-sm font-semibold text-emerald-700 uppercase tracking-wide">Description</h3>
                                </div>
                                <p className="text-gray-600 text-sm leading-relaxed bg-gray-50 p-3 rounded-lg border border-gray-100">
                                    {product.description || 'Fresh organic product from local farms. Quality assured, delivered fresh to your doorstep.'}
                                </p>
                            </div>

                            {hasVariants && (
                                <div className="mt-4 mb-5">
                                    <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">
                                        Choose Variant
                                    </h3>
                                    <div className="flex flex-wrap gap-3">
                                        {variants.map((variant) => (
                                            <button
                                                key={variant.id}
                                                onClick={() => {
                                                    setSelectedVariant(variant);
                                                    setQuantity(1);
                                                }}
                                                className={`px-4 py-2 rounded-lg border-2 transition-all duration-200 ${selectedVariant?.id === variant.id
                                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md scale-105'
                                                    : 'bg-white border-gray-300 hover:border-emerald-400 text-gray-700 hover:shadow-sm'
                                                    }`}
                                            >
                                                <span className="font-medium text-sm">{variant.variantName}</span>
                                                <span className={`text-xs ml-1 ${selectedVariant?.id === variant.id ? 'text-white' : 'text-emerald-600'}`}>
                                                    ₹{variant.price}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* ✅ PRICE SECTION with correct original price */}
                            <div className="mb-5">
                                <div className="flex items-center gap-2 mb-2">
                                    <span className="text-lg font-bold text-emerald-600">₹</span>
                                    <h3 className="text-sm font-semibold text-emerald-700 uppercase tracking-wide">Price</h3>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="flex items-center gap-2">
                                        <p className="text-3xl font-bold text-emerald-600">
                                            ₹{selectedPrice.toFixed(2)}
                                        </p>
                                    </div>
                                    {originalPrice && originalPrice > selectedPrice && (
                                        <>
                                            <span className="text-sm text-gray-400 line-through">
                                                ₹{originalPrice.toFixed(2)}
                                            </span>
                                            <span className="px-2 py-1 bg-red-100 text-red-600 text-xs font-semibold rounded-lg">
                                                {Math.round(((originalPrice - selectedPrice) / originalPrice) * 100)}% OFF
                                            </span>
                                        </>
                                    )}
                                    {selectedVariantName && (
                                        <span className="text-xs text-gray-400">
                                            ({selectedVariantName})
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="mb-6">
                                <div className="flex items-center gap-2 mb-2">
                                    <span className="text-lg">📦</span>
                                    <h3 className="text-sm font-semibold text-emerald-700 uppercase tracking-wide">Stock</h3>
                                </div>
                                <div>
                                    {getStockBadge()}
                                </div>
                            </div>

                            {/* Quantity - Only for Customers */}
                            {isCustomer && (
                                <div className="mb-6">
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="text-lg">📦</span>
                                        <h3 className="text-sm font-semibold text-emerald-700 uppercase tracking-wide">Quantity</h3>
                                    </div>
                                    <div className="flex items-center gap-4 flex-wrap">
                                        <div className="flex items-center border-2 border-gray-200 rounded-lg overflow-hidden hover:border-emerald-400 transition-colors duration-200">
                                            <button
                                                onClick={() => quantity > 1 && setQuantity(quantity - 1)}
                                                className="px-3 py-2 bg-gray-50 hover:bg-gray-100 transition-colors duration-200"
                                                disabled={quantity <= 1}
                                            >
                                                <Minus className="w-4 h-4" />
                                            </button>
                                            <input
                                                type="number"
                                                value={quantity}
                                                min="1"
                                                max={selectedStock || 999}
                                                onChange={handleQuantityChange}
                                                className="w-16 text-center py-2 focus:outline-none"
                                            />
                                            <button
                                                onClick={() => quantity < selectedStock && setQuantity(quantity + 1)}
                                                className="px-3 py-2 bg-gray-50 hover:bg-gray-100 transition-colors duration-200"
                                                disabled={quantity >= (selectedStock || 999)}
                                            >
                                                <Plus className="w-4 h-4" />
                                            </button>
                                        </div>
                                        <span className="text-sm text-gray-500">
                                            {selectedStock > 0 ? `${selectedStock} units available` : 'Out of Stock'}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* ===== ACTION BUTTONS - ROLE BASED ===== */}
                            {isShopOwner && isOwnProduct ? (
                                /* ✅ SHOP OWNER - OWN PRODUCT */
                                <button
                                    onClick={() => navigate(`/shop/products/edit/${product.id}`)}
                                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
                                >
                                    <Edit className="w-5 h-5" />
                                    Edit Product
                                </button>

                            ) : isShopOwner ? (
                                /* ✅ SHOP OWNER - OTHER SHOP PRODUCT */
                                <button
                                    disabled
                                    className="w-full py-3 bg-gray-400 text-white font-bold rounded-lg cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    <Eye className="w-5 h-5" />
                                    Preview Only
                                </button>

                            ) : isCustomer ? (
                                /* ✅ CUSTOMER */
                                <button
                                    onClick={addToCart}
                                    disabled={addingToCart || selectedStock <= 0}
                                    className={`w-full py-3 bg-gradient-to-r from-emerald-500 to-green-600 text-white font-bold rounded-lg transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center gap-2 ${addingToCart || selectedStock <= 0
                                            ? 'opacity-60 cursor-not-allowed'
                                            : 'hover:from-emerald-600 hover:to-green-700 hover:scale-[1.02] active:scale-[0.98]'
                                        }`}
                                >
                                    {addingToCart ? (
                                        <>
                                            <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                                            Adding...
                                        </>
                                    ) : selectedStock > 0 ? (
                                        <>
                                            <ShoppingBag className="w-5 h-5" />
                                            Add to Cart
                                        </>
                                    ) : (
                                        'Out of Stock'
                                    )}
                                </button>

                            ) : isAdmin ? (
                                /* ✅ ADMIN - VIEW ONLY */
                                <button
                                    disabled
                                    className="w-full py-3 bg-gray-400 text-white font-bold rounded-lg cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    <Eye className="w-5 h-5" />
                                    View Only
                                </button>

                            ) : (
                                /* ✅ GUEST - NOT LOGGED IN */
                                <button
                                    onClick={() => {
                                        toast.error('Please login first to buy this product!', {
                                            duration: 2000,
                                        });

                                        setTimeout(() => {
                                            navigate('/login');
                                        }, 2000);
                                    }}
                                    className="w-full py-3 bg-gray-400 hover:bg-gray-500 text-white font-bold rounded-lg transition-colors duration-300 flex items-center justify-center gap-2"
                                >
                                    Login to Add to Cart
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Related Products */}
                <div className="mt-12">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="h-8 w-1 bg-emerald-600 rounded-full"></div>
                        <h2 className="text-2xl font-bold text-gray-800">More from this Store</h2>
                        {store?.storeName && (
                            <span className="text-sm text-gray-400 ml-2">
                                ({store.storeName})
                            </span>
                        )}
                    </div>
                    {relatedProducts.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                            {relatedProducts.map((relatedProduct) => (
                                <div
                                    key={relatedProduct.id}
                                    onClick={() => goToProduct(relatedProduct.id)}
                                    className="bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer overflow-hidden border border-gray-100 group hover:border-emerald-200"
                                >
                                    <div className="h-48 overflow-hidden bg-gray-100">
                                        <img
                                            src={getImageUrl(relatedProduct.image1) || FALLBACK_IMAGE}
                                            alt={relatedProduct.name}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                            onError={(e) => { e.target.src = FALLBACK_IMAGE; }}
                                            loading="lazy"
                                        />
                                    </div>
                                    <div className="p-4">
                                        <h3 className="font-bold text-gray-800 truncate">{relatedProduct.name}</h3>
                                        <p className="text-gray-500 text-xs mt-1 line-clamp-2">
                                            {relatedProduct.description || 'Fresh organic product from local farms.'}
                                        </p>
                                        <div className="flex items-center justify-between mt-2">
                                            <p className="text-emerald-600 font-bold">
                                                ₹{getDisplayPrice(relatedProduct)}
                                            </p>
                                            <span className="text-xs text-emerald-600 font-medium group-hover:translate-x-1 transition-transform duration-200">
                                                View Product →
                                            </span>
                                        </div>
                                        {isCustomer && (
                                            <button
                                                onClick={async (e) => {
                                                    e.stopPropagation();
                                                    const userData = JSON.parse(localStorage.getItem('user') || '{}');
                                                    if (!userData.id) {
                                                        toast.error('Please login first');
                                                        navigate('/login');
                                                        return;
                                                    }
                                                    if (userData.role?.toUpperCase() !== 'CUSTOMER') {
                                                        toast.error('Only customers can add to cart');
                                                        return;
                                                    }
                                                    try {
                                                        const token = localStorage.getItem('token');

                                                        // ✅ Fetch variant for related product
                                                        let variantId = null;
                                                        try {
                                                            const variantRes = await api.get(`/product/variant/product/${relatedProduct.id}`);
                                                            if (variantRes.data?.success && variantRes.data.data?.length > 0) {
                                                                const cheapest = variantRes.data.data.reduce(
                                                                    (min, v) => Number(v.price) < Number(min.price) ? v : min,
                                                                    variantRes.data.data[0]
                                                                );
                                                                variantId = cheapest.id;
                                                            }
                                                        } catch (err) {
                                                            console.warn('Could not fetch variant for related product:', err);
                                                        }

                                                        await api.post('/cart/add', {
                                                            userId: userData.id,
                                                            productId: relatedProduct.id,
                                                            quantity: 1,
                                                            variantId: variantId
                                                        }, {
                                                            headers: { Authorization: `Bearer ${token}` }
                                                        });
                                                        toast.success(`1 x ${relatedProduct.name} added to cart!`);
                                                    } catch (error) {
                                                        toast.error('Failed to add to cart');
                                                    }
                                                }}
                                                className="mt-3 w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg transition-colors duration-200"
                                            >
                                                Add to Cart
                                            </button>
                                        )}
                                        {!isCustomer && !isShopOwner && !isAdmin && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    toast.error('Please login first to buy this product!');
                                                    navigate('/login');
                                                }}
                                                className="mt-3 w-full py-2 bg-gray-400 hover:bg-gray-500 text-white text-sm font-medium rounded-lg transition-colors duration-200"
                                            >
                                                Login to Buy
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 bg-white rounded-xl border border-gray-100">
                            <p className="text-gray-400 text-sm">No related products available</p>
                        </div>
                    )}
                </div>

                {/* Product Reviews */}
                <div className="mt-12">
                    <ProductReviews
                        productId={product.id}
                        productName={product.name}
                        orderId={latestOrderId}
                        deliveryPersonId={deliveryPersonId}
                    />
                </div>

                {/* Back Button - Professional with Admin support */}
                <div className="mt-8 text-center">
                    <button
                        onClick={handleBack}
                        className="inline-flex items-center gap-2 text-gray-500 hover:text-emerald-600 transition-all duration-200 group"
                    >
                        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform duration-200" />
                        <span>
                            {isAdmin ? 'Back to Products' :
                                isShopOwner ? 'Back to Products' :
                                    'Back'}
                        </span>
                    </button>
                </div>

            </div>
        </div>
    );
};

export default ProductDetails;