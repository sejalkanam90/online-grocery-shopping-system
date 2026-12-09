// src/ShopComponent/AddCategory.jsx


import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Folder,
  FileText,
  CheckCircle,
  AlertCircle,
  X,
  RefreshCw,
  Plus
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';


const AddCategory = () => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    active: true
  });
  const [loading, setLoading] = useState(false);
  const [shop, setShop] = useState(null);
  const [isShopApproved, setIsShopApproved] = useState(false);
  const [checkingShop, setCheckingShop] = useState(true);
  const navigate = useNavigate();
  const hasChecked = useRef(false);
  const nameInputRef = useRef(null);

  // Character limits
  const NAME_MAX = 50;
  const DESC_MAX = 250;

  useEffect(() => {
    if (!hasChecked.current) {
      hasChecked.current = true;
      checkShopStatus();
    }
  }, []);

  const checkShopStatus = async () => {
    setCheckingShop(true);
    try {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || '{}');

      if (!token || !user.id) {
        toast.error('Please login first');
        return;
      }

      const response = await api.get('/shops/my-shop', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data?.success && response.data.data) {
        const shopData = response.data.data;
        setShop(shopData);

        if (shopData.approvalStatus === 'APPROVED') {
          setIsShopApproved(true);
        } else if (shopData.approvalStatus === 'PENDING') {
          toast.error('Your shop is pending admin approval');
        } else if (shopData.approvalStatus === 'REJECTED') {
          toast.error('Your shop has been rejected');
        }
      } else {
        toast.error('No shop found');
      }
    } catch (error) {
      console.error('Error checking shop:', error);
      toast.error('Failed to load shop details');
    } finally {
      setCheckingShop(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const val = type === 'checkbox' ? checked : value;
    setFormData(prev => ({ ...prev, [name]: val }));
  };

  
  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      active: true
    });
    nameInputRef.current?.focus();
    toast('Form reset'); 
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedName = formData.name.trim();
    const trimmedDesc = formData.description.trim();

    if (!trimmedName) {
      toast.error('Category name is required');
      return;
    }

    if (trimmedName.length > NAME_MAX) {
      toast.error(`Category name cannot exceed ${NAME_MAX} characters`);
      return;
    }
    if (trimmedDesc.length > DESC_MAX) {
      toast.error(`Description cannot exceed ${DESC_MAX} characters`);
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || '{}');

      const categoryData = {
        name: trimmedName,
        description: trimmedDesc,
        groceryShopId: shop?.id || user.shopId,
        active: formData.active
      };

      const response = await api.post('/categories', categoryData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        toast.success(`${trimmedName} category added successfully! 🎉`);
        resetForm();
      } else {
        toast.error(response.data.message || 'Failed to add category');
      }
    } catch (error) {
      console.error('Error adding category:', error);
      const errMsg = error.response?.data?.message || 'Failed to add category';
      if (errMsg.toLowerCase().includes('already exists')) {
        toast.error(`Category "${formData.name}" already exists. Please use a different name.`);
      } else {
        toast.error(errMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  // ✅ Professional Pending Screen
  if (checkingShop) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-600 border-t-transparent"></div>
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
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Waiting for Admin Approval</h2>
            <p className="text-gray-600 mb-4">
              Your shop is <span className="font-semibold text-yellow-600">PENDING</span> for admin approval.
            </p>
            <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left text-sm text-gray-600 space-y-2">
              <p className="flex items-center gap-2"><span className="text-emerald-500">✔</span> Once approved you can:</p>
              <p className="flex items-center gap-2 ml-4"><span className="text-emerald-500">•</span> Add Categories</p>
              <p className="flex items-center gap-2 ml-4"><span className="text-emerald-500">•</span> Add Products</p>
              <p className="flex items-center gap-2 ml-4"><span className="text-emerald-500">•</span> Manage Orders</p>
            </div>
            <button
              onClick={() => navigate('/shop')}
              className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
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

      <div className="max-w-2xl mx-auto px-4 py-8">

        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mb-6"
        >
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Plus className="w-6 h-6 text-emerald-600" />
            Add Category
          </h1>
          <p className="text-gray-600 text-sm mt-1">Create a new product category for your shop</p>
          <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
            <CheckCircle className="w-3 h-3" />
            Shop: {shop?.storeName} (Approved)
          </p>
        </motion.div>

        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          onSubmit={handleSubmit}
          className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"
        >

          <div className="space-y-5">
            {/* Category Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <span className="flex items-center gap-2">
                  <Folder className="w-4 h-4 text-gray-400" />
                  Category Name <span className="text-red-500">*</span>
                </span>
              </label>
              <input
                ref={nameInputRef}
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                maxLength={NAME_MAX}
                placeholder="Example: Vegetables, Fruits, Bakery, Beverages, Dairy"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
                required
              />
              <div className="flex justify-end text-xs text-gray-400 mt-1">
                {formData.name.length} / {NAME_MAX}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <span className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-gray-400" />
                  Description
                </span>
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                maxLength={DESC_MAX}
                rows="4"
                placeholder="Enter category description..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition resize-none"
              />
              <div className="flex justify-end text-xs text-gray-400 mt-1">
                {formData.description.length} / {DESC_MAX}
              </div>
            </div>

            {/* Active Checkbox */}
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                name="active"
                id="active"
                checked={formData.active}
                onChange={handleChange}
                className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
              />
              <label htmlFor="active" className="text-sm text-gray-700 flex items-center gap-1">
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                Active (Visible to customers)
              </label>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={() => navigate('/shop/categories')}
              className="px-4 py-2 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition flex items-center gap-1"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition flex items-center gap-1"
            >
              <RefreshCw className="w-4 h-4" />
              Reset
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
            >
              {loading ? (
                <>
                  <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                  Adding...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Add Category
                </>
              )}
            </button>
          </div>

        </motion.form>

      </div>

      
    </div>
  );
};

export default AddCategory;