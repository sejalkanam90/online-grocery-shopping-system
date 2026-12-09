// src/ProductComponent/AddProductForm.jsx


import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Trash2, Upload, X, ShoppingBag, Store, AlertCircle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';


const AddProductForm = () => {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [shop, setShop] = useState(null);
    const [isShopApproved, setIsShopApproved] = useState(false);
    const [checkingShop, setCheckingShop] = useState(true);
    
    // Product Details (Without Price & Quantity)
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        categoryId: '',
        groceryShopId: '',
        image1: null,
        image2: null,
        image3: null
    });
    
    // Variants State
    const [variants, setVariants] = useState([
        { variantName: '250 g', price: '', stock: '' }
    ]);
    
    const [imagePreviews, setImagePreviews] = useState({
        image1: null,
        image2: null,
        image3: null
    });
    
    const navigate = useNavigate();
    const hasChecked = useRef(false);

    useEffect(() => {
        if (!hasChecked.current) {
            hasChecked.current = true;
            checkShopAndFetch();
        }
    }, []);

    
    const checkShopAndFetch = async () => {
        setCheckingShop(true);
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                toast.error('Please login first');
                navigate('/login');
                return;
            }

          
            const response = await api.get('/shops/my-shop', {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.data?.success) {
                const shopData = response.data.data;
                setShop(shopData);
                setFormData(prev => ({ ...prev, groceryShopId: shopData.id }));

                
                const user = JSON.parse(localStorage.getItem('user') || '{}');
                user.shopId = shopData.id;
                localStorage.setItem('user', JSON.stringify(user));

                if (shopData.approvalStatus === 'APPROVED') {
                    setIsShopApproved(true);
                    await fetchCategories(shopData.id);
                } else if (shopData.approvalStatus === 'PENDING') {
                    toast.error('Your shop is pending admin approval');
                    navigate('/shop');
                } else if (shopData.approvalStatus === 'REJECTED') {
                    toast.error('Your shop has been rejected');
                    navigate('/shop');
                } else {
                    toast.error('Shop not found');
                    navigate('/shop/add');
                }
            } else {
                toast.error('No shop found');
                navigate('/shop/add');
            }
        } catch (error) {
            console.error('Error checking shop:', error);
            if (error.response?.status === 404) {
                toast.error('No shop found. Please register your shop first.');
                navigate('/shop/add');
            } else if (error.response?.status === 401) {
                localStorage.clear();
                navigate('/login');
            } else {
                toast.error('Failed to load shop details');
                navigate('/shop');
            }
        } finally {
            setCheckingShop(false);
        }
    };

    const fetchCategories = async (shopId) => {
        try {
            const token = localStorage.getItem('token');
            const response = await api.get(`/categories/store/${shopId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (response.data?.success) {
                setCategories(response.data.data || []);
            }
        } catch (error) {
            console.error('Error fetching categories:', error);
        }
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleImageChange = (e, key) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                toast.error('Image size should be less than 2MB');
                return;
            }
            if (!file.type.startsWith('image/')) {
                toast.error('Please select an image file');
                return;
            }
            
            setFormData({ ...formData, [key]: file });
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreviews(prev => ({ ...prev, [key]: reader.result }));
            };
            reader.readAsDataURL(file);
        }
    };

    // Variant Functions
    const addVariantRow = () => {
        setVariants([...variants, { variantName: '', price: '', stock: '' }]);
    };

    const removeVariantRow = (index) => {
        if (variants.length > 1) {
            setVariants(variants.filter((_, i) => i !== index));
        } else {
            toast.error('At least one variant is required');
        }
    };

    const updateVariant = (index, field, value) => {
        const updated = [...variants];
        updated[index][field] = value;
        setVariants(updated);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (loading) return;
        
        // Validate Product Name
        if (!formData.name.trim()) {
            toast.error('Product name is required');
            return;
        }
        
        // Validate Category
        if (!formData.categoryId) {
            toast.error('Please select a category');
            return;
        }
        
        // Validate Variants
        for (let i = 0; i < variants.length; i++) {
            const v = variants[i];
            if (!v.variantName.trim()) {
                toast.error(`Variant ${i + 1}: Please enter variant name`);
                return;
            }
            if (!v.price || parseFloat(v.price) <= 0) {
                toast.error(`Variant ${i + 1}: Please enter valid price`);
                return;
            }
            if (!v.stock || parseInt(v.stock) < 0) {
                toast.error(`Variant ${i + 1}: Please enter valid stock`);
                return;
            }
        }
        
        setLoading(true);
        
        try {
            const token = localStorage.getItem('token');
            
            const submitData = new FormData();
            submitData.append('name', formData.name);
            submitData.append('description', formData.description || '');
            submitData.append('categoryId', Number(formData.categoryId));
            submitData.append('groceryShopId', Number(formData.groceryShopId));
            
            // Send variants as JSON
            submitData.append('variants', JSON.stringify(variants));
            
            if (formData.image1) submitData.append('image1', formData.image1);
            if (formData.image2) submitData.append('image2', formData.image2);
            if (formData.image3) submitData.append('image3', formData.image3);
            
            const response = await api.post('/product/add', submitData, {
                headers: { 
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            
            if (response.data?.success) {
                toast.success('Product added with variants successfully!');
                // Clear form
                setFormData({
                    name: '',
                    description: '',
                    categoryId: '',
                    groceryShopId: shop?.id || '',
                    image1: null,
                    image2: null,
                    image3: null
                });
                setImagePreviews({
                    image1: null,
                    image2: null,
                    image3: null
                });
                setVariants([
                    { variantName: '250 g', price: '', stock: '' }
                ]);
            } else {
                toast.error(response.data?.message || 'Failed to add product');
            }
        } catch (error) {
            console.error('Error adding product:', error);
            toast.error(error.response?.data?.message || 'Failed to add product');
        } finally {
            setLoading(false);
        }
    };

    if (checkingShop) {
        return (
            <div className="min-h-screen bg-gray-100">
                <Navbar />
                <div className="flex justify-center items-center h-64">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-10 w-10 border-4 border-emerald-600 border-t-transparent"></div>
                        <p className="mt-4 text-gray-700 font-medium">Checking shop status...</p>
                    </div>
                </div>
               
            </div>
        );
    }

    if (!isShopApproved) {
        return (
            <div className="min-h-screen bg-gray-100">
                <Navbar />
                <div className="max-w-2xl mx-auto px-4 py-20">
                    <div className="bg-white rounded-xl shadow-lg p-8 text-center border border-gray-200">
                        <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-5">
                            <span className="text-4xl">⏳</span>
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Shop Not Approved</h2>
                        <p className="text-gray-600 mb-4">
                            Your shop is <span className="font-semibold text-yellow-600">PENDING</span> for admin approval.
                        </p>
                        <p className="text-gray-500 text-sm mb-6">
                            You can add products only after approval.
                        </p>
                        <button
                            onClick={() => navigate('/shop')}
                            className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                        >
                            Go to Dashboard
                        </button>
                    </div>
                </div>
            
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-100">
            <Navbar />
            <div className="max-w-3xl mx-auto p-6">
                <div className="bg-white rounded-lg shadow p-6">
                    <h2 className="text-2xl font-bold mb-2">Add New Product</h2>
                    <p className="text-sm text-green-600 mb-6">✓ Shop: {shop?.storeName} (Approved)</p>
                    
                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Product Name */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Product Name <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Enter product name"
                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                                required
                            />
                        </div>
                        
                        {/* Description */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Product description..."
                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                                rows="3"
                            />
                        </div>
                        
                        {/* Category */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Category <span className="text-red-500">*</span>
                            </label>
                            <select
                                name="categoryId"
                                value={formData.categoryId}
                                onChange={handleChange}
                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                                required
                            >
                                <option value="">-- Select Category --</option>
                                {categories.length === 0 ? (
                                    <option value="" disabled>No categories found. Please add a category first.</option>
                                ) : (
                                    categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))
                                )}
                            </select>
                        </div>

                        {/* Product Variants Section */}
                        <div className="border-2 border-gray-200 rounded-lg p-4 bg-gray-50">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="font-semibold text-gray-700 flex items-center gap-2">
                                    <ShoppingBag className="w-5 h-5 text-emerald-600" />
                                    Product Variants
                                </h3>
                                <span className="text-xs text-gray-400">
                                    {variants.length} variant{variants.length > 1 ? 's' : ''}
                                </span>
                            </div>
                            
                            {/* Variants Table Header */}
                            <div className="grid grid-cols-5 gap-3 mb-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
                                <span className="col-span-2">Variant</span>
                                <span>Price (₹)</span>
                                <span>Stock</span>
                                <span className="text-center">Action</span>
                            </div>
                            
                            {/* Variants Rows */}
                            {variants.map((variant, index) => (
                                <div key={index} className="grid grid-cols-5 gap-3 mb-2 items-center">
                                    <input
                                        type="text"
                                        placeholder="e.g., 250 g"
                                        value={variant.variantName}
                                        onChange={(e) => updateVariant(index, 'variantName', e.target.value)}
                                        className="col-span-2 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                                        required
                                    />
                                    <input
                                        type="number"
                                        placeholder="Price"
                                        value={variant.price}
                                        onChange={(e) => updateVariant(index, 'price', e.target.value)}
                                        className="p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                                        required
                                    />
                                    <input
                                        type="number"
                                        placeholder="Stock"
                                        value={variant.stock}
                                        onChange={(e) => updateVariant(index, 'stock', e.target.value)}
                                        className="p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => removeVariantRow(index)}
                                        className={`p-2 rounded-lg transition ${
                                            variants.length > 1 
                                                ? 'text-red-500 hover:bg-red-50' 
                                                : 'text-gray-300 cursor-not-allowed'
                                        }`}
                                        disabled={variants.length <= 1}
                                        title={variants.length <= 1 ? 'At least one variant required' : 'Delete variant'}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                            
                            {/* Add Variant Button */}
                            <button
                                type="button"
                                onClick={addVariantRow}
                                className="mt-3 text-emerald-600 hover:text-emerald-700 flex items-center gap-1 text-sm font-medium"
                            >
                                <Plus className="w-4 h-4" /> Add Variant
                            </button>
                        </div>
                        
                        {/* Product Images */}
                        <div className="space-y-3">
                            <h3 className="font-medium text-gray-800">Product Images</h3>
                            
                            <div>
                                <label className="block text-sm text-gray-600 mb-1">Image 1 (Main) *</label>
                                <input
                                    type="file"
                                    onChange={(e) => handleImageChange(e, 'image1')}
                                    accept="image/*"
                                    className="w-full p-1 border border-gray-300 rounded-lg"
                                />
                                {imagePreviews.image1 && (
                                    <img src={imagePreviews.image1} alt="Preview" className="mt-2 h-20 w-20 object-cover rounded border" />
                                )}
                            </div>
                            
                            <div>
                                <label className="block text-sm text-gray-600 mb-1">Image 2 (Optional)</label>
                                <input
                                    type="file"
                                    onChange={(e) => handleImageChange(e, 'image2')}
                                    accept="image/*"
                                    className="w-full p-1 border border-gray-300 rounded-lg"
                                />
                                {imagePreviews.image2 && (
                                    <img src={imagePreviews.image2} alt="Preview" className="mt-2 h-20 w-20 object-cover rounded border" />
                                )}
                            </div>
                            
                            <div>
                                <label className="block text-sm text-gray-600 mb-1">Image 3 (Optional)</label>
                                <input
                                    type="file"
                                    onChange={(e) => handleImageChange(e, 'image3')}
                                    accept="image/*"
                                    className="w-full p-1 border border-gray-300 rounded-lg"
                                />
                                {imagePreviews.image3 && (
                                    <img src={imagePreviews.image3} alt="Preview" className="mt-2 h-20 w-20 object-cover rounded border" />
                                )}
                            </div>
                        </div>
                        
                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full py-2.5 rounded-lg font-medium transition ${
                                loading 
                                    ? 'bg-gray-400 cursor-not-allowed' 
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            }`}
                        >
                            {loading ? 'Adding Product...' : 'Add Product'}
                        </button>
                    </form>
                </div>
            </div>
            
        </div>
    );
};

export default AddProductForm;