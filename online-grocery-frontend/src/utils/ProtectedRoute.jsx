// src/utils/ProtectedRoute.jsx

import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children, allowedRoles }) => {
    // ✅ Step 1: Get token and user from localStorage
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    // ✅ Step 2: Check if user is logged in (token + user.id)
    if (!token || !user?.id) {
        return <Navigate to="/login" replace />;
    }

    // ✅ Step 3: Role-based access control
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        // ✅ Redirect based on role, fallback to login
        const roleRedirects = {
            CUSTOMER: '/',
            SHOP: '/shop',
            SHOP_OWNER: '/shop',
            DELIVERY: '/delivery/dashboard',
            ADMIN: '/admin',
        };
        return <Navigate to={roleRedirects[user.role] || '/login'} replace />;
    }

    return children;
};

export default ProtectedRoute;