// src/ShopComponent/AllProducts.jsx


import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Plus, Search, Edit, Trash2, Eye,
    ChevronDown, ChevronUp, Package,
    TrendingUp, AlertCircle, Layers, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';


const AllProducts = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [shop, setShop] = useState(null);
    const [expandedProduct, setExpandedProduct] = useState(null);
    const [productVariants, setProductVariants] = useState({});
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const navigate = useNavigate();

    const FALLBACK_IMAGE = 'https://cdn-icons-png.flaticon.com/512/1323/1323985.png';

    useEffect(() => {
        fetchShopAndProducts();
    }, []);

    // ✅ Fetch Shop and Products
    const fetchShopAndProducts = async () => {
        try {
            const token = localStorage.getItem('token');

            const shopResponse = await api.get('/shops/my-shop', {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (shopResponse.data?.success) {
                const currentShop = shopResponse.data.data;
                setShop(currentShop);
                await fetchProductsByShop(currentShop.id);
            } else {
                toast.error('No shop found. Please register your shop first.');
                navigate('/shop/add');
                setLoading(false);
            }
        } catch (error) {
            console.error('Error fetching shop:', error);
            if (error.response?.status === 404) {
                toast.error('Please register your grocery shop first');
                navigate('/shop/add');
            } else {
                toast.error('Failed to load shop details');
            }
            setLoading(false);
        }
    };

    // ✅ Fetch Products for specific shop (with parallel variant fetching)
    const fetchProductsByShop = async (shopId) => {
        try {
            const token = localStorage.getItem('token');

            const response = await api.get(`/product/shop/${shopId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            console.log("Shop Products:", response.data);

            if (response.data?.success) {
                const productsData = response.data.data || [];
                setProducts(productsData);

                // ✅ OPTIMIZATION: Fetch all variants in PARALLEL using Promise.all()
                await Promise.all(
                    productsData.map(product =>
                        fetchProductVariants(product.id)
                    )
                );
            } else {
                setProducts([]);
                if (response.data?.message && response.data.message !== 'No products found') {
                    toast.error(response.data.message);
                }
            }
        } catch (error) {
            console.error('Error fetching shop products:', error);
            if (error.response?.status !== 404) {
                toast.error('Failed to load products');
            }
            setProducts([]);
        } finally {
            setLoading(false);
        }
    };

    // ✅ Fetch variants for a specific product
    const fetchProductVariants = async (productId) => {
        try {
            const token = localStorage.getItem('token');
            const response = await api.get(`/product/variant/product/${productId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.data?.success && response.data.data) {
                setProductVariants(prev => ({
                    ...prev,
                    [productId]: response.data.data
                }));
            } else {
                setProductVariants(prev => ({
                    ...prev,
                    [productId]: []
                }));
            }
        } catch (error) {
            console.error('Error fetching variants:', error);
            setProductVariants(prev => ({
                ...prev,
                [productId]: []
            }));
        }
    };

    // ✅ Toggle variant expand
    const toggleExpand = (productId) => {
        if (expandedProduct === productId) {
            setExpandedProduct(null);
        } else {
            setExpandedProduct(productId);
            // ✅ If variants not loaded yet, fetch them
            if (!productVariants[productId]) {
                fetchProductVariants(productId);
            }
        }
    };

    // ✅ Get total stock (product + variants) - Prevent double counting
    const getTotalStock = (product) => {
        const variants = productVariants[product.id] || [];
        if (variants.length > 0) {
            // If variants exist, use variant stock (product.quantity is base)
            return variants.reduce((sum, v) => sum + (v.stock || 0), 0);
        }
        // If no variants, use product quantity
        return product.quantity || 0;
    };

    // ✅ Get price range or single price
    const getPriceDisplay = (product) => {
        const variants = productVariants[product.id] || [];
        if (variants.length > 0) {
            const prices = variants.map(v => v.price).filter(p => p > 0);
            if (prices.length > 0) {
                const min = Math.min(...prices);
                const max = Math.max(...prices);
                if (min === max) return `₹${min}`;
                return `₹${min} - ₹${max}`;
            }
        }
        return product.price ? `₹${product.price}` : '—';
    };

    // ✅ Check if product has variants
    const hasVariants = (productId) => {
        const variants = productVariants[productId] || [];
        return variants.length > 0;
    };

    // ✅ Get Image URL - FIXED
    const getImageUrl = (image) => {
        if (!image) return FALLBACK_IMAGE;
        if (image.startsWith('http')) return image;
        if (image.startsWith('/uploads')) return `http://localhost:8085${image}`;
        if (image.startsWith('uploads')) return `http://localhost:8085/${image}`;
        return `http://localhost:8085/uploads/${image}`;
    };

    const getCategoryName = (product) => {
        if (product.categoryName) return product.categoryName;
        if (product.category?.name) return product.category.name;
        return '—';
    };

    // ✅ Calculate Summary Stats
    const totalProducts = products.length;
    const totalStock = products.reduce((sum, p) => sum + getTotalStock(p), 0);
    const lowStockItems = products.filter(p => getTotalStock(p) <= 5 && getTotalStock(p) > 0).length;
    const outOfStockItems = products.filter(p => getTotalStock(p) === 0).length;
    const categories = new Set(products.map(p => getCategoryName(p))).size;

    const filteredProducts = products.filter(product =>
        (product?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (product?.description || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-100">
                <Navbar />
                <div className="flex justify-center items-center h-64">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-10 w-10 border-4 border-emerald-600 border-t-transparent"></div>
                        <p className="mt-4 text-gray-700 font-medium">Loading products...</p>
                    </div>
                </div>
            
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-100">
            <Navbar />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

                {/* ✅ 1. Header */}
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-gray-900">My Products</h1>
                    <p className="text-gray-500 text-sm mt-1">
                        Manage products from {shop?.storeName || 'your store'}
                    </p>
                </div>

                {/* ✅ 2. Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-emerald-100 rounded-lg">
                                <Package className="w-5 h-5 text-emerald-600" />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-medium">Total Products</p>
                                <p className="text-xl font-bold text-gray-900">{totalProducts}</p>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                                <Layers className="w-5 h-5 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-medium">Total Stock</p>
                                <p className="text-xl font-bold text-gray-900">{totalStock}</p>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-yellow-100 rounded-lg">
                                <AlertCircle className="w-5 h-5 text-yellow-600" />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-medium">Low Stock</p>
                                <p className="text-xl font-bold text-orange-600">{lowStockItems}</p>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-red-100 rounded-lg">
                                <TrendingUp className="w-5 h-5 text-red-600" />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-medium">Out of Stock</p>
                                <p className="text-xl font-bold text-red-600">{outOfStockItems}</p>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-purple-100 rounded-lg">
                                <Package className="w-5 h-5 text-purple-600" />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 font-medium">Categories</p>
                                <p className="text-xl font-bold text-purple-600">{categories}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ✅ 3. Header Actions */}
                <div className="mb-6 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div className="relative w-full sm:max-w-md">
                        <input
                            type="text"
                            placeholder="🔍 Search by product name..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full px-4 py-2.5 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
                        />
                        <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                    </div>

                    <button
                        onClick={() => navigate('/shop/products/add')}
                        className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition flex items-center gap-2 whitespace-nowrap shadow-sm"
                    >
                        <Plus className="w-4 h-4" /> Add Product
                    </button>
                </div>

                {/* ✅ 4. Products Table */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50 border-b border-gray-200">
                                <tr>
                                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-500 uppercase">PRODUCT</th>
                                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-500 uppercase">NAME</th>
                                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-500 uppercase">CATEGORY</th>
                                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-500 uppercase">STOCK</th>
                                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-500 uppercase">PRICE</th>
                                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-500 uppercase">VARIANTS</th>
                                    <th className="px-4 py-4 text-left text-xs font-semibold text-gray-500 uppercase">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {filteredProducts.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="text-center py-12 text-gray-500">
                                            <div className="flex flex-col items-center gap-2">
                                                <span className="text-5xl">📦</span>
                                                <p className="font-medium">No products found in your store</p>
                                                <button
                                                    onClick={() => navigate('/shop/products/add')}
                                                    className="mt-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm hover:bg-emerald-700"
                                                >
                                                    Add Your First Product
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredProducts.map((product) => {
                                        const variants = productVariants[product.id] || [];
                                        const hasVar = variants.length > 0;
                                        const isExpanded = expandedProduct === product.id;
                                        const totalStock = getTotalStock(product);
                                        const priceDisplay = getPriceDisplay(product);
                                        const variantCount = variants.length;

                                        // ✅ Stock Status Badge
                                        const stockStatus = totalStock === 0
                                            ? { label: 'Out of Stock', color: 'bg-red-100 text-red-700' }
                                            : totalStock <= 5
                                                ? { label: 'Low Stock', color: 'bg-yellow-100 text-yellow-700' }
                                                : { label: 'In Stock', color: 'bg-green-100 text-green-700' };

                                        return (
                                            <React.Fragment key={product.id}>
                                                <tr className="hover:bg-gray-50 transition">
                                                    <td className="px-4 py-3">
                                                        <img
                                                            src={getImageUrl(product.image1)}
                                                            alt={product.name}
                                                            className="w-12 h-12 rounded-lg object-cover border border-gray-200"
                                                            onError={(e) => { e.target.src = FALLBACK_IMAGE; }}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span className="font-medium text-gray-800">{product.name}</span>
                                                        {product.description && (
                                                            <p className="text-xs text-gray-400 truncate max-w-[150px]">
                                                                {product.description}
                                                            </p>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                                            {getCategoryName(product)}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex flex-col">
                                                            <span className="font-medium text-gray-700">{totalStock} units</span>
                                                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${stockStatus.color} mt-1 w-fit`}>
                                                                {totalStock === 0 ? '🔴' : totalStock <= 5 ? '🟡' : '🟢'} {stockStatus.label}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span className="font-bold text-emerald-600">{priceDisplay}</span>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-2">
                                                            {variantCount > 0 ? (
                                                                <>
                                                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700">
                                                                        📦 {variantCount} {variantCount > 1 ? 'Variants' : 'Variant'}
                                                                    </span>
                                                                    <button
                                                                        onClick={() => toggleExpand(product.id)}
                                                                        className="p-1 hover:bg-gray-100 rounded transition"
                                                                        title={isExpanded ? "Hide Variants" : "Show Variants"}
                                                                    >
                                                                        {isExpanded ? (
                                                                            <ChevronUp className="w-4 h-4 text-gray-500" />
                                                                        ) : (
                                                                            <ChevronDown className="w-4 h-4 text-gray-500" />
                                                                        )}
                                                                    </button>
                                                                </>
                                                            ) : (
                                                                <span className="text-xs text-gray-400">—</span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex gap-1">
                                                            <button
                                                                onClick={() => {
                                                                    setSelectedProduct(product);
                                                                    setShowDetailsModal(true);
                                                                }}
                                                                className="p-1.5 bg-gray-100 hover:bg-gray-200 rounded transition"
                                                                title="View Details"
                                                            >
                                                                <Eye className="w-4 h-4 text-gray-600" />
                                                            </button>
                                                            <button
                                                                onClick={() => navigate(`/shop/products/edit/${product.id}`)}
                                                                className="p-1.5 bg-blue-100 hover:bg-blue-200 rounded transition"
                                                                title="Edit Product"
                                                            >
                                                                <Edit className="w-4 h-4 text-blue-600" />
                                                            </button>
                                                            <button
                                                                onClick={async () => {
                                                                    if (window.confirm(`Are you sure you want to delete "${product.name}"?`)) {
                                                                        try {
                                                                            const token = localStorage.getItem('token');
                                                                            await api.delete(`/product/${product.id}`, {
                                                                                headers: { Authorization: `Bearer ${token}` }
                                                                            });
                                                                            toast.success('Product deleted successfully');
                                                                            fetchShopAndProducts();
                                                                        } catch (error) {
                                                                            toast.error('Failed to delete product');
                                                                        }
                                                                    }
                                                                }}
                                                                className="p-1.5 bg-red-100 hover:bg-red-200 rounded transition"
                                                                title="Delete Product"
                                                            >
                                                                <Trash2 className="w-4 h-4 text-red-600" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>

                                                {/* ✅ Expandable Variants Row */}
                                                {isExpanded && hasVar && (
                                                    <tr className="bg-gray-50">
                                                        <td colSpan="7" className="px-4 py-3">
                                                            <div className="pl-12 border-l-2 border-blue-200">
                                                                <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
                                                                    📦 Variants
                                                                </div>
                                                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                                                    {variants.map((variant) => (
                                                                        <div key={variant.id} className="bg-white rounded-lg border border-gray-200 p-2 flex justify-between items-center">
                                                                            <div className="flex items-center gap-2">
                                                                                <Package className="w-4 h-4 text-gray-400" />
                                                                                <span className="text-sm font-medium text-gray-700">{variant.variantName}</span>
                                                                            </div>
                                                                            <div className="flex items-center gap-3 text-sm">
                                                                                <span className="font-bold text-emerald-600">₹{variant.price}</span>
                                                                                <span className="text-gray-400">|</span>
                                                                                <span className="text-gray-500">{variant.stock} units</span>
                                                                            </div>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </React.Fragment>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Footer Info */}
                {filteredProducts.length > 0 && (
                    <div className="mt-4 text-center text-sm text-gray-400">
                        Showing {filteredProducts.length} of {products.length} products
                    </div>
                )}

            </div>

            {/* ✅ 5. Product Details Modal */}
            {showDetailsModal && selectedProduct && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-xl">
                        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
                            <h2 className="text-xl font-bold text-gray-900">Product Details</h2>
                            <button
                                onClick={() => setShowDetailsModal(false)}
                                className="text-gray-400 hover:text-gray-600 transition"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6">
                            <div className="flex items-start gap-4 mb-6">
                                <img
                                    src={getImageUrl(selectedProduct.image1)}
                                    alt={selectedProduct.name}
                                    className="w-24 h-24 rounded-xl object-cover border border-gray-200"
                                    onError={(e) => { e.target.src = FALLBACK_IMAGE; }}
                                />
                                <div>
                                    <h3 className="text-lg font-bold text-gray-900">{selectedProduct.name}</h3>
                                    <p className="text-sm text-gray-500">{selectedProduct.description || 'No description'}</p>
                                    <span className="inline-flex items-center px-2.5 py-0.5 mt-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                        {getCategoryName(selectedProduct)}
                                    </span>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-semibold text-gray-500 uppercase">Price</label>
                                    <p className="text-lg font-bold text-emerald-600">{getPriceDisplay(selectedProduct)}</p>
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-gray-500 uppercase">Total Stock</label>
                                    <p className="text-lg font-bold text-gray-900">{getTotalStock(selectedProduct)} units</p>
                                </div>
                            </div>
                            {productVariants[selectedProduct.id]?.length > 0 && (
                                <div className="mt-4">
                                    <label className="text-xs font-semibold text-gray-500 uppercase">Variants</label>
                                    <div className="mt-2 space-y-1">
                                        {productVariants[selectedProduct.id].map(v => (
                                            <div key={v.id} className="flex justify-between items-center bg-gray-50 rounded-lg px-3 py-2">
                                                <span className="text-sm font-medium">{v.variantName}</span>
                                                <span className="text-sm text-emerald-600 font-bold">₹{v.price}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="border-t border-gray-200 px-6 py-4 bg-gray-50 rounded-b-2xl">
                            <button
                                onClick={() => setShowDetailsModal(false)}
                                className="w-full px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white font-medium rounded-lg transition"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}


        </div>
    );
};

export default AllProducts;