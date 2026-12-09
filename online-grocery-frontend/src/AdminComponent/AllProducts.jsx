// src/AdminComponent/AllProducts.jsx

import React, { useState, useEffect } from 'react';
import api from '../services/api';
import Navbar from '../NavbarComponent/Navbar';


const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8085';

const AllProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  // ===== Keyboard: Close modal on ESC =====
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedProduct(null);
      }
    };

    if (selectedProduct) {
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedProduct]);

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await api.get('/product/fetch/all', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setProducts(response.data.data);
      }
    } catch (err) {
      console.error('Error fetching products:', err);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  // ===== Helpers =====
  const getShopName = (product) => {
    if (product.groceryShop && product.groceryShop.storeName) {
      return product.groceryShop.storeName;
    }
    if (product.groceryShopName) {
      return product.groceryShopName;
    }
    return '—';
  };

  const getCategoryName = (product) => {
    if (product.category && product.category.name) {
      return product.category.name;
    }
    if (product.categoryName) {
      return product.categoryName;
    }
    return '—';
  };

  const getCategoryColor = (categoryName) => {
    if (!categoryName || categoryName === '—') {
      return 'bg-gray-100 text-gray-500';
    }
    const name = categoryName.toLowerCase().trim();
    if (name === 'fruits' || name === 'fruit') return 'bg-orange-100 text-orange-700';
    if (name === 'vegetables' || name === 'vegetable' || name === 'veggies') return 'bg-green-100 text-green-700';
    if (name === 'dairy' || name === 'milk' || name === 'cheese') return 'bg-blue-100 text-blue-700';
    if (name === 'bakery' || name === 'bread' || name === 'baked') return 'bg-amber-100 text-amber-700';
    if (name === 'meat' || name === 'chicken' || name === 'fish') return 'bg-red-100 text-red-700';
    if (name === 'spices' || name === 'masala') return 'bg-yellow-100 text-yellow-700';
    return 'bg-gray-100 text-gray-600';
  };

  const getProductImage = (product) => {
    let image = product.image1 || product.image2 || product.image3;
    if (image && !image.startsWith('http')) {
      image = `${BASE_URL}/uploads/${image}`;
    }
    return image;
  };

  const getTotalStock = (product) => {
    if (product.variants && product.variants.length > 0) {
      return product.variants.reduce((sum, v) => sum + (v.stock || 0), 0);
    }
    return product.quantity || 0;
  };

  const formatPrice = (price) => {
    return Number(price || 0).toFixed(2);
  };

 
  const isProductActive = (product) => {
    if (!product) return false;

    const { status } = product;

    if (typeof status === 'boolean') {
      return status;
    }

    if (typeof status === 'string') {
      const upper = status.toUpperCase();
      return ['ACTIVE', 'APPROVED', 'ENABLED'].includes(upper);
    }

    if (typeof status === 'number') {
      return status === 1;
    }

    return false;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-emerald-600 border-t-transparent"></div>
        </div>
     
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-9 w-9 bg-emerald-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">All Products</h1>
              <p className="text-sm text-gray-500">Manage all products from all stores</p>
            </div>
          </div>
        </div>

        {/* Products Table */}
        <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
          {products.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-5xl mb-3">📦</div>
              <h3 className="text-lg font-medium text-gray-700">No Products Found</h3>
              <p className="text-gray-400 text-sm mt-1">No products added yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full table-fixed">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="w-20 px-4 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">Product</th>
                    <th className="w-52 px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Name</th>
                    <th className="w-80 px-5 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Description</th>
                    <th className="w-40 px-4 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">Category</th>
                    <th className="w-28 pl-8 pr-6 py-3 text-right text-xs font-bold text-gray-600 uppercase tracking-wider">Qty</th>
                    <th className="w-40 px-4 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">Price (Variants)</th>
                    <th className="px-5 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Grocery Shop</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product, idx) => {
                    const imageUrl = getProductImage(product);
                    const categoryName = getCategoryName(product);

                    return (
                      <tr key={product.id} className={`border-b border-gray-100 hover:bg-gray-50 transition ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                        {/* Product Image */}
                        <td className="w-20 px-4 py-3 text-center whitespace-nowrap">
                          {imageUrl ? (
                            <img 
                              src={imageUrl}
                              alt={product.name}
                              className="h-9 w-9 object-cover rounded border border-gray-200 inline-block"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = '/no-image.png';
                              }}
                            />
                          ) : (
                            <div className="h-9 w-9 rounded bg-gray-100 flex items-center justify-center mx-auto">
                              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </div>
                          )}
                        </td>

                        {/* Product Name */}
                        <td className="w-52 px-4 py-3">
                          <span className="text-sm font-bold text-gray-800 truncate block">{product.name}</span>
                        </td>

                        {/* Description */}
                        <td className="w-80 px-5 py-3">
                          <span className="text-sm font-bold text-gray-700 line-clamp-2 block">
                            {product.description || '—'}
                          </span>
                        </td>

                        {/* Category */}
                        <td className="w-40 px-4 py-3 text-center whitespace-nowrap">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${getCategoryColor(categoryName)}`}>
                            {categoryName}
                          </span>
                        </td>

                        {/* Qty */}
                        <td className="w-28 pl-8 pr-6 py-3 text-right font-semibold text-sm text-gray-700">
                          {getTotalStock(product)}
                        </td>

                        {/* Price */}
                        <td className="w-40 px-4 py-3 text-center">
                          <button
                            onClick={() => setSelectedProduct(product)}
                            className="inline-flex items-center justify-center rounded-md bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100 transition"
                          >
                            View Price
                          </button>
                        </td>

                        {/* Grocery Shop */}
                        <td className="px-5 py-3 whitespace-nowrap">
                          <span
                            className="inline-flex max-w-[180px] truncate items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200"
                            title={getShopName(product)}
                          >
                            {getShopName(product)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        {products.length > 0 && (
          <div className="mt-4 text-right">
            <p className="text-xs text-gray-400">
              Total: <span className="font-bold text-gray-600">{products.length}</span> products
            </p>
          </div>
        )}
      </div>

      {/* ===== PRODUCT DETAILS MODAL ===== */}
      {selectedProduct && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex justify-between items-center p-5 border-b sticky top-0 bg-white rounded-t-xl">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-3">
                {(() => {
                  const img = getProductImage(selectedProduct);
                  return img ? (
                    <img
                      src={img}
                      alt={selectedProduct.name}
                      className="w-10 h-10 rounded-lg object-cover border border-gray-200"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
                      📦
                    </div>
                  );
                })()}
                {selectedProduct.name}
              </h2>
              <button
                onClick={() => setSelectedProduct(null)}
                className="text-gray-400 hover:text-red-600 transition text-2xl font-bold"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              <div className="flex justify-center mb-4">
                <img
                  src={getProductImage(selectedProduct) || '/no-image.png'}
                  alt={selectedProduct.name}
                  className="w-40 h-40 object-cover rounded-xl border border-gray-200 shadow-sm"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = '/no-image.png';
                  }}
                />
              </div>

              <h3 className="text-2xl font-bold text-center text-gray-800">
                {selectedProduct.name}
              </h3>
              <p className="text-gray-500 text-center mt-2 text-sm">
                {selectedProduct.description || 'No description available'}
              </p>

              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-4 mt-6">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-400 uppercase tracking-wider">Category</p>
                  <span
                    className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold mt-1 ${getCategoryColor(getCategoryName(selectedProduct))}`}
                  >
                    {getCategoryName(selectedProduct)}
                  </span>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-400 uppercase tracking-wider">Shop</p>
                  <p className="font-semibold text-gray-700 mt-1">
                    {getShopName(selectedProduct)}
                  </p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-400 uppercase tracking-wider">Total Stock</p>
                  <p className="font-semibold text-gray-700 mt-1">
                    {getTotalStock(selectedProduct)}
                  </p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-400 uppercase tracking-wider">Status</p>
                  <p className={`font-semibold mt-1 ${isProductActive(selectedProduct) ? 'text-emerald-600' : 'text-red-600'}`}>
                    {isProductActive(selectedProduct) ? '🟢 Active' : '🔴 Inactive'}
                  </p>
                </div>
              </div>

              {/* Variants Table */}
              {selectedProduct.variants && selectedProduct.variants.length > 0 && (
                <div className="mt-8">
                  <h4 className="font-bold text-gray-700 mb-3 flex items-center gap-2">
                    📦 Available Variants
                    <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">
                      {selectedProduct.variants.length}
                    </span>
                  </h4>
                  <div className="border border-gray-200 rounded-lg overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-emerald-600 text-white">
                        <tr>
                          <th className="px-4 py-2.5 text-left font-semibold">Variant</th>
                          <th className="px-4 py-2.5 text-left font-semibold">Price</th>
                          <th className="px-4 py-2.5 text-right font-semibold">Stock</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {selectedProduct.variants.map((variant) => (
                          <tr key={variant.id} className="hover:bg-gray-50 transition">
                            <td className="px-4 py-2.5 font-medium text-gray-700">
                              {variant.variantName}
                            </td>
                            <td className="px-4 py-2.5 font-bold text-emerald-600">
                              ₹{formatPrice(variant.price)}
                            </td>
                            <td className="px-4 py-2.5 text-right text-gray-600">
                              {variant.stock || 0}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {(!selectedProduct.variants || selectedProduct.variants.length === 0) && (
                <div className="mt-8 text-center py-6 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                  <p className="text-gray-400 text-sm">No variants available for this product</p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t bg-gray-50 rounded-b-xl flex justify-end">
              <button
                onClick={() => setSelectedProduct(null)}
                className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition text-sm font-medium shadow-sm"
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