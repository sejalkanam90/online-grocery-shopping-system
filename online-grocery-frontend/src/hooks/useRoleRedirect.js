// src/hooks/useRoleRedirect.js

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const useRoleRedirect = (allowedRoles, redirectPath = '/') => {
  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    // If not logged in
    if (!user.id) {
      toast.error('Please login to access this page');
      navigate('/login');
      return;
    }

    // If role not allowed
    if (allowedRoles && !allowedRoles.includes(user.role)) {
      toast.error('You are not authorized to view this page');
      
      // Redirect based on role
      const roleRedirects = {
        CUSTOMER: '/',
        SHOP: '/shop',
        DELIVERY: '/delivery/dashboard',
        ADMIN: '/admin',
      };
      
      navigate(roleRedirects[user.role] || '/');
    }
  }, [allowedRoles, redirectPath, navigate]);
};

export default useRoleRedirect;