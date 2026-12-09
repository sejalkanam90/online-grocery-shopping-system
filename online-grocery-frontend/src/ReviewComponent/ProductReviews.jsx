import React, { useState, useEffect } from 'react';
import { Star, User, Truck, Send, ThumbsUp, Flag } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';

// Rating Stars Component 
const RatingStars = ({ rating, onRatingChange, readonly = false, size = 'md' }) => {
  const sizes = { sm: 'w-4 h-4', md: 'w-5 h-5', lg: 'w-6 h-6', xl: 'w-8 h-8' };
  const starSize = sizes[size] || sizes.md;
  
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          onClick={() => !readonly && onRatingChange?.(star)}
          disabled={readonly}
          type="button"
          className={`${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110 transition-transform'} focus:outline-none`}
        >
          <Star className={`${starSize} ${star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300 fill-none'}`} />
        </button>
      ))}
    </div>
  );
};

// Main Component
const ProductReviews = ({ productId, productName, orderId, deliveryPersonId }) => {
  const [activeTab, setActiveTab] = useState('product');
  const [productReviews, setProductReviews] = useState([]);
  const [productRating, setProductRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);
  
  // Product Review Form
  const [productRatingVal, setProductRatingVal] = useState(0); // ✅ default 0 (no rating)
  const [productComment, setProductComment] = useState('');
  
  // Delivery Rating (if used)
  const [deliveryRating, setDeliveryRating] = useState(5);
  const [deliveryComment, setDeliveryComment] = useState('');
  const [hasRatedDelivery, setHasRatedDelivery] = useState(false);
  
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submittingProduct, setSubmittingProduct] = useState(false);
  const [submittingDelivery, setSubmittingDelivery] = useState(false);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setCurrentUser(user);
    fetchProductReviews();
    if (orderId) {
      checkDeliveryRating();
    }
  }, [productId, orderId]);

  // ✅ Fetch product reviews and rating summary
  const fetchProductReviews = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/reviews/product/${productId}`);
      if (response.data?.success) {
        setProductReviews(response.data.data || []);
      }
      
      try {
        const ratingRes = await api.get(`/reviews/product/${productId}/rating`);
        if (ratingRes.data?.success) {
          setProductRating(ratingRes.data.data.averageRating || 0);
          setReviewCount(ratingRes.data.data.totalReviews || ratingRes.data.data.count || 0);
        }
      } catch (e) {
        // Fallback: calculate from reviews
        const reviews = response.data?.data || [];
        const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / (reviews.length || 1);
        setProductRating(avg);
        setReviewCount(reviews.length);
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Check if delivery rating already given
  const checkDeliveryRating = async () => {
    if (!orderId) return;
    try {
      const response = await api.get(`/delivery-rating/check/${orderId}`);
      if (response.data?.rated) {
        setHasRatedDelivery(true);
      }
    } catch (error) {
      console.error('Error checking delivery rating:', error);
    }
  };

  // ✅ SUBMIT PRODUCT REVIEW – ONLY DTO FIELDS, NO deliveryPersonId
  const submitProductReview = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    
    if (!token || !currentUser?.id) {
      toast.error('Please login to submit review');
      return;
    }
    
    // ✅ Rating is required
    if (productRatingVal === 0) {
      toast.error('Please select a rating');
      return;
    }
    
    setSubmittingProduct(true);
    try {
      // ✅ Only fields present in ReviewRequest DTO
      const payload = {
        userId: currentUser.id,
        productId: Number(productId),
        rating: productRatingVal,
        comment: productComment.trim() || null,   // optional
        orderId: orderId ? Number(orderId) : null // optional
      };
      // ❌ deliveryPersonId – NOT sent (not in DTO)

      const response = await api.post('/reviews/add', payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data?.success) {
        toast.success('✅ Review submitted successfully!');
        setProductComment('');
        setProductRatingVal(0);
        fetchProductReviews(); // refresh
      } else {
        toast.error(response.data?.message || 'Failed to submit review');
      }
    } catch (error) {
      console.error('Submit error:', error);
      if (error.response) {
        toast.error(error.response.data?.message || 'Server error');
      } else {
        toast.error('Network error. Please try again.');
      }
    } finally {
      setSubmittingProduct(false);
    }
  };

  // ✅ SUBMIT DELIVERY RATING (separate)
  const submitDeliveryRating = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    
    if (!token || !currentUser?.id) {
      toast.error('Please login to rate delivery');
      return;
    }
    
    if (!orderId) {
      toast.error('No order found');
      return;
    }
    
    setSubmittingDelivery(true);
    try {
      const response = await api.post('/delivery-rating/add', {
        orderId: Number(orderId),
        deliveryPersonId: Number(deliveryPersonId),
        userId: currentUser.id,
        rating: deliveryRating,
        comment: deliveryComment.trim() || null
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data?.success) {
        toast.success('✅ Thanks for rating the delivery!');
        setHasRatedDelivery(true);
        setDeliveryComment('');
        setDeliveryRating(5);
      } else {
        toast.error(response.data?.message || 'Failed to submit rating');
      }
    } catch (error) {
      console.error('Delivery rating error:', error);
      toast.error(error.response?.data?.message || 'Failed to submit rating');
    } finally {
      setSubmittingDelivery(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      return new Date(dateString).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'short', year: 'numeric'
      });
    } catch {
      return '';
    }
  };

  if (loading) {
    return (
      <div className="mt-10">
        <div className="animate-pulse space-y-4">
          <div className="h-10 bg-gray-200 rounded w-48"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-10">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 mb-6">
        <button
          onClick={() => setActiveTab('product')}
          className={`flex items-center gap-2 px-4 py-2.5 font-medium transition-all duration-200 ${
            activeTab === 'product' 
              ? 'border-b-2 border-emerald-600 text-emerald-600' 
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-t-lg'
          }`}
        >
          <Star className="w-4 h-4" />
          Product Reviews ({reviewCount})
        </button>
        
        {orderId && (
          <button
            onClick={() => setActiveTab('delivery')}
            className={`flex items-center gap-2 px-4 py-2.5 font-medium transition-all duration-200 ${
              activeTab === 'delivery' 
                ? 'border-b-2 border-emerald-600 text-emerald-600' 
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-t-lg'
            }`}
          >
            <Truck className="w-4 h-4" />
            Rate Delivery Person
          </button>
        )}
      </div>

      {/* ========================================== */}
      {/* PRODUCT REVIEWS TAB */}
      {/* ========================================== */}
      {activeTab === 'product' && (
        <div className="space-y-6">
          {/* Write Review - Only for logged-in customers */}
          {currentUser?.role?.toUpperCase() === 'CUSTOMER' ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <span className="text-xl">✍️</span> 
                Rate {productName || 'Product'}
                <span className="text-xs text-red-500 font-normal">*Rating required</span>
              </h3>
              <form onSubmit={submitProductReview} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Your Rating <span className="text-red-500">*</span>
                  </label>
                  <RatingStars rating={productRatingVal} onRatingChange={setProductRatingVal} size="lg" />
                  {productRatingVal === 0 && (
                    <p className="text-xs text-red-500 mt-1">Please select a rating</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Write a review <span className="text-gray-400 text-xs font-normal">(optional)</span>
                  </label>
                  <textarea
                    value={productComment}
                    onChange={(e) => setProductComment(e.target.value)}
                    placeholder="Share your experience with this product (optional)..."
                    rows="3"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingProduct || productRatingVal === 0}
                  className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white font-semibold rounded-lg transition shadow-md flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submittingProduct ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      {productComment.trim() ? 'Submit Review' : 'Submit Rating'}
                    </>
                  )}
                </button>
              </form>
            </div>
          ) : (
            <div className="bg-gray-50 rounded-xl border border-gray-200 p-4 text-center text-gray-500">
              <span className="text-2xl block mb-2">🔒</span>
              Please <button onClick={() => window.location.href='/login'} className="text-emerald-600 font-semibold hover:underline">login</button> to write a review
            </div>
          )}

          {/* Reviews List */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <RatingStars rating={Math.round(productRating)} readonly size="sm" />
              <span className="text-sm text-gray-500">
                {productRating > 0 ? `${productRating.toFixed(1)}` : 'No ratings'} ({reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})
              </span>
            </div>
            
            {productReviews.length === 0 ? (
              <div className="text-center py-10 bg-white rounded-xl border border-gray-200">
                <span className="text-5xl block mb-3">📝</span>
                <p className="text-gray-400">No reviews yet. Be the first to rate this product!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {productReviews.map((review) => (
                  <div key={review.id} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md transition">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-semibold text-gray-800">
                          {review.user?.name || review.userName || 'Anonymous'}
                        </p>
                        <RatingStars rating={review.rating} readonly size="sm" />
                      </div>
                      <span className="text-xs text-gray-400">{formatDate(review.createdAt)}</span>
                    </div>
                    {review.comment && (
                      <p className="text-gray-600 mt-2 text-sm leading-relaxed">{review.comment}</p>
                    )}
                    {!review.comment && (
                      <p className="text-gray-400 text-xs mt-1 italic">No comment provided</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* DELIVERY RATING TAB */}
      {/* ========================================== */}
      {activeTab === 'delivery' && (
        <div className="space-y-6">
          {hasRatedDelivery ? (
            <div className="text-center py-12 bg-green-50 rounded-xl border border-green-200">
              <span className="text-5xl block mb-3">✅</span>
              <p className="text-green-600 font-medium">Thank you for rating the delivery person!</p>
              <p className="text-sm text-green-500 mt-1">Your feedback helps us improve.</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="text-center mb-6">
                <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                  <Truck className="w-10 h-10 text-blue-600" />
                </div>
                <h3 className="font-bold text-xl mt-3 text-gray-800">Rate Your Delivery Experience</h3>
                <p className="text-sm text-gray-500">How was your delivery person?</p>
              </div>
              
              <form onSubmit={submitDeliveryRating} className="space-y-5">
                <div className="text-center">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Rating *</label>
                  <RatingStars rating={deliveryRating} onRatingChange={setDeliveryRating} size="xl" />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Your Feedback <span className="text-gray-400 text-xs font-normal">(optional)</span>
                  </label>
                  <textarea
                    value={deliveryComment}
                    onChange={(e) => setDeliveryComment(e.target.value)}
                    placeholder="Share your delivery experience (optional)..."
                    rows="3"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                  />
                </div>
                
                <button
                  type="submit"
                  disabled={submittingDelivery}
                  className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold rounded-lg transition shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {submittingDelivery ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Truck className="w-4 h-4" />
                      Submit Delivery Rating
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductReviews;