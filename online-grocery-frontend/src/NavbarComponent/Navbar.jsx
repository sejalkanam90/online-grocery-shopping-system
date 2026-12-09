// src/NavbarComponent/Navbar.jsx

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import {
  ShoppingBag,
  Store,
  Eye,
  Edit,
  Truck,
  ClipboardList,
  FileText,
  Wallet,
  PlusCircle,
  Package,
  Clock,
  CheckCircle,
  MapPin,
  User,
  Users,
  UserPlus,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ShoppingCart,
  MapPinned,
  LayoutDashboard,
} from 'lucide-react';

// ===== Helper: Clear auth storage =====
const clearAuthStorage = () => {
  const keys = ['token', 'user', 'refreshToken', 'rememberMe'];
  keys.forEach((key) => localStorage.removeItem(key));
};

// ===== Helper: Normalize role consistently =====
const normalizeRole = (user) => {
  if (!user) return '';
  const role = String(
    user?.role || user?.userRole || user?.roles?.[0] || ''
  )
    .trim()
    .toUpperCase()
    .replace(/^ROLE_/, '');
  return role;
};

// ===== Reusable Dropdown Component =====
const DropdownMenu = ({
  isOpen,
  toggle,
  label,
  icon: Icon,
  items,
  closeDropdown,
  active,
  location,
  menuId,
}) => {
  if (!items || items.length === 0) return null;

  return (
    <div className="relative">
      <button
        onClick={toggle}
        className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition text-sm font-medium hover:bg-gray-100 ${
          active ? 'text-emerald-600 bg-emerald-50' : 'text-gray-700'
        }`}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-controls={menuId}
      >
        {Icon && <Icon className="w-4 h-4" />}
        {label}
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          id={menuId}
          className="absolute top-full left-0 mt-1 min-w-[220px] bg-white rounded-xl shadow-lg border border-gray-100 z-50 overflow-hidden py-1"
          role="menu"
        >
          {items.map((item) => {
            const isActive = location?.pathname === item.path ||
              location?.pathname.startsWith(item.path + '/');
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors duration-150 ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-600'
                    : 'text-gray-700 hover:bg-emerald-50 hover:text-emerald-600'
                }`}
                role="menuitem"
                onClick={() => {
                  closeDropdown?.();
                  item.onClick?.();
                }}
              >
                {item.icon && <item.icon className="w-4 h-4 flex-shrink-0" />}
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ===== Mobile Register Dropdown =====
const MobileRegisterDropdown = ({ isOpen, toggle, items, closeDropdown }) => {
  if (!items || items.length === 0) return null;

  return (
    <div className="space-y-1">
      <button
        onClick={toggle}
        className="flex items-center justify-between w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 rounded-lg transition"
      >
        <span className="flex items-center gap-2.5">
          <UserPlus className="w-4 h-4" />
          Register User
        </span>
        <ChevronDown
          className={`w-4 h-4 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      {isOpen && (
        <div className="space-y-1 pl-8">
          {items.map((item) => (
            <button
              key={item.label}
              onClick={() => {
                closeDropdown?.();
                item.onClick?.();
              }}
              className="flex items-center gap-2.5 w-full text-left px-4 py-2 text-sm text-gray-600 hover:bg-emerald-50 rounded-lg transition"
            >
              {item.icon && <item.icon className="w-4 h-4" />}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ===== Main Navbar =====
const Navbar = () => {
  const [user, setUser] = useState(null);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileRegisterOpen, setMobileRegisterOpen] = useState(false);
  const [hasShop, setHasShop] = useState(false);
  const [loadingShop, setLoadingShop] = useState(true);

  const navigate = useNavigate();
  const location = useLocation();
  const navbarRef = useRef(null);

  // Close all dropdowns
  const closeAllDropdowns = useCallback(() => {
    setOpenMenu(null);
    setMobileRegisterOpen(false);
  }, []);

  // Toggle a specific dropdown
  const toggleMenu = useCallback((menuKey) => {
    setOpenMenu((prev) => (prev === menuKey ? null : menuKey));
  }, []);

  // Close dropdowns on route change
  useEffect(() => {
    closeAllDropdowns();
    setIsMobileOpen(false);
  }, [location.pathname, closeAllDropdowns]);

  // Check if user has a shop
  const checkUserShop = useCallback(async (userData) => {
    if (!userData || userData.role !== 'SHOP') {
      setHasShop(false);
      setLoadingShop(false);
      return;
    }

    if (userData.hasShop === true) {
      setHasShop(true);
      setLoadingShop(false);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await api.get('/shops/my-shop', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data?.success && response.data.data) {
        const updatedUser = {
          ...userData,
          hasShop: true,
          shopId: response.data.data.id,
        };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setUser(updatedUser);
        setHasShop(true);
      } else {
        setHasShop(false);
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('No shop found:', error);
      }
      setHasShop(false);
    } finally {
      setLoadingShop(false);
    }
  }, []);

  // Load user on mount
  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsed = JSON.parse(userData);
      setUser(parsed);
      checkUserShop(parsed);
    } else {
      setUser(null);
      setLoadingShop(false);
    }
  }, [checkUserShop]);

  // Listen for storage changes
  useEffect(() => {
    const handleStorageChange = () => {
      const userData = localStorage.getItem('user');
      if (userData) {
        const parsed = JSON.parse(userData);
        setUser(parsed);
        checkUserShop(parsed);
      } else {
        setUser(null);
        setHasShop(false);
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [checkUserShop]);

  // Outside click handler
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (navbarRef.current && !navbarRef.current.contains(event.target)) {
        closeAllDropdowns();
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [closeAllDropdowns]);

  // Escape key handler
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        closeAllDropdowns();
        setIsMobileOpen(false);
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [closeAllDropdowns]);

  // ===== Handlers =====
  const handleRegisterSelect = useCallback((type) => {
    setOpenMenu(null);
    setMobileRegisterOpen(false);
    setIsMobileOpen(false);
    if (type === 'CUSTOMER') {
      navigate('/register', { state: { userType: 'CUSTOMER' } });
    } else if (type === 'GROCERY_SHOP') {
      navigate('/user/groceryShop/register');
    } else if (type === 'DELIVERY') {
      navigate('/delivery/register');
    }
  }, [navigate]);

  const handleLogout = useCallback(() => {
    clearAuthStorage();
    setUser(null);
    setHasShop(false);
    setOpenMenu(null);
    setIsMobileOpen(false);

    toast.success("Logged out successfully!", {
      duration: 700, 
    });

    navigate("/", { replace: true });
  }, [navigate]);

  // ===== Active state helpers (safe startsWith) =====
  const isActive = useCallback((path) => {
    return (
      location.pathname === path ||
      location.pathname.startsWith(path + '/')
    );
  }, [location.pathname]);

  const isDropdownActive = useCallback((items) => {
    return items?.some((item) =>
      location.pathname === item.path ||
      location.pathname.startsWith(item.path + '/')
    );
  }, [location.pathname]);

  // ===== Memoized Register Items =====
  const registerItems = useMemo(() => [
    { label: 'Customer', icon: User, path: '/register', onClick: () => handleRegisterSelect('CUSTOMER') },
    { label: 'Grocery Shop', icon: Store, path: '/user/groceryShop/register', onClick: () => handleRegisterSelect('GROCERY_SHOP') },
    { label: 'Delivery Person', icon: Truck, path: '/delivery/register', onClick: () => handleRegisterSelect('DELIVERY') },
  ], [handleRegisterSelect]);

  // ===== Role-based menu definitions =====
  const menus = useMemo(() => {
    const getGuestMenus = () => ({
      main: [],
      dropdowns: [
        {
          key: 'register',
          label: 'Register User',
          icon: UserPlus,
          items: registerItems,
          menuId: 'register-menu',
        },
      ],
      registerItems,
    });

    const getAdminMenus = () => ({
      main: [{ label: 'Dashboard', icon: LayoutDashboard, path: '/admin' }],
      dropdowns: [
        {
          key: 'adminOrders',
          label: 'Orders',
          icon: ClipboardList,
          items: [{ label: 'All Orders', icon: FileText, path: '/admin/orders/all' }],
          menuId: 'admin-orders-menu',
        },
        {
          key: 'adminProducts',
          label: 'Products',
          icon: Package,
          items: [{ label: 'All Products', icon: Package, path: '/admin/products/all' }],
          menuId: 'admin-products-menu',
        },
        {
          key: 'adminCategories',
          label: 'Product Categories',
          icon: Package,
          items: [{ label: 'All Categories', icon: ClipboardList, path: '/admin/categories' }],
          menuId: 'admin-categories-menu',
        },
        {
          key: 'adminUsers',
          label: 'Users',
          icon: Users,
          items: [
            { label: 'View Customers', icon: Users, path: '/admin/customers' },
            { label: 'Pending Deliveries', icon: Clock, path: '/admin/deliveries/pending' },
            { label: 'All Deliveries', icon: Truck, path: '/admin/deliveries' },
            { label: 'Register Admin', icon: UserPlus, path: '/admin/register-admin' },
          ],
          menuId: 'admin-users-menu',
        },
        {
          key: 'adminShops',
          label: 'Grocery Shops',
          icon: Store,
          items: [
            { label: 'All Shops', icon: Store, path: '/admin/shops' },
            { label: 'Pending Approval', icon: Clock, path: '/admin/shops/pending' },
            { label: 'Approved Shops', icon: CheckCircle, path: '/admin/shops/approved' },
          ],
          menuId: 'admin-shops-menu',
        },
        {
          key: 'adminLocations',
          label: 'Location',
          icon: MapPin,
          items: [
            { label: 'Add Location', icon: PlusCircle, path: '/admin/add-location' },
            { label: 'All Locations', icon: MapPin, path: '/admin/locations' },
          ],
          menuId: 'admin-locations-menu',
        },
      ],
      registerItems: [],
    });

    const getShopMenus = () => {
      const shopItems = loadingShop
        ? []
        : !hasShop
          ? [{ label: 'Add GroceryShop', icon: PlusCircle, path: '/shop/add' }]
          : [
              { label: 'View Details', icon: Eye, path: '/shop/details' },
              { label: 'Edit Shop', icon: Edit, path: '/shop/edit' },
            ];

      return {
        main: [{ label: 'Dashboard', icon: LayoutDashboard, path: '/shop' }],
        dropdowns: [
          {
            key: 'shopGrocery',
            label: 'GroceryShop',
            icon: Store,
            items: shopItems,
            menuId: 'shop-grocery-menu',
          },
          {
            key: 'shopDelivery',
            label: 'Delivery',
            icon: Truck,
            items: [
              { label: 'All Delivery Persons', icon: Users, path: '/shop/delivery/persons' },
            ],
            menuId: 'shop-delivery-menu',
          },
          {
            key: 'shopWallet',
            label: 'Wallet',
            icon: Wallet,
            items: [{ label: 'My Wallet', icon: Wallet, path: '/shop/wallet' }],
            menuId: 'shop-wallet-menu',
          },
          {
            key: 'shopOrders',
            label: 'Orders',
            icon: ClipboardList,
            items: [{ label: 'Shop Orders', icon: FileText, path: '/shop/orders' }],
            menuId: 'shop-orders-menu',
          },
          {
            key: 'shopCategories',
            label: 'Categories',
            icon: Package,
            items: [
              { label: 'All Categories', icon: ClipboardList, path: '/shop/categories' },
              { label: 'Add Category', icon: PlusCircle, path: '/shop/categories/add' },
            ],
            menuId: 'shop-categories-menu',
          },
          {
            key: 'shopProducts',
            label: 'Products',
            icon: Package,
            items: [
              { label: 'Add Product', icon: PlusCircle, path: '/shop/products/add' },
              { label: 'View My Products', icon: Eye, path: '/shop/products' },
            ],
            menuId: 'shop-products-menu',
          },
        ],
        registerItems: [],
      };
    };

    const getCustomerMenus = () => ({
      main: [
        { label: 'My Cart', icon: ShoppingCart, path: '/customer/cart' },
        { label: 'My Order', icon: ClipboardList, path: '/customer/orders' },
        { label: 'Wallet', icon: Wallet, path: '/wallet' },
      ],
      dropdowns: [
        {
          key: 'customerAddress',
          label: 'Address',
          icon: MapPinned,
          items: [
            { label: 'Add Address', icon: PlusCircle, path: '/address/add' },
            { label: 'View Address', icon: MapPinned, path: '/address/view' },
          ],
          menuId: 'customer-address-menu',
        },
      ],
      registerItems: [],
    });

    const getDeliveryMenus = () => ({
      main: [
        { label: 'Dashboard', icon: LayoutDashboard, path: '/delivery/dashboard' },
        { label: 'My Orders', icon: ClipboardList, path: '/delivery/my-orders' },
        { label: 'Profile', icon: User, path: '/delivery/profile' },
      ],
      dropdowns: [],
      registerItems: [],
    });

    if (!user) {
      return getGuestMenus();
    }

    // ✅ Normalize role - consistent with ProductDetails
    const normalizedRole = normalizeRole(user);

    // ✅ Debug log (remove after testing)
    console.log('🔍 Navbar - Normalized Role:', normalizedRole);

    switch (normalizedRole) {
      case 'ADMIN':
        return getAdminMenus();
      case 'SHOP':
        return getShopMenus();
      case 'CUSTOMER':
        return getCustomerMenus();
      case 'DELIVERY':
        return getDeliveryMenus();
      default:
        return { main: [], dropdowns: [], registerItems: [] };
    }
  }, [user, hasShop, loadingShop, registerItems]);

  // For guest mobile: registerItems from menus
  const mobileRegisterItems = menus.registerItems || registerItems;

  return (
    <nav
      ref={navbarRef}
      className="bg-white shadow-md sticky top-0 z-50 border-b border-gray-100"
    >
      <div className="container mx-auto px-4 py-3">
        <div className="flex justify-between items-center">
          {/* Logo */}
          <Link to="/" className="text-2xl font-bold flex items-center gap-2">
            <ShoppingBag className="w-7 h-7 text-emerald-600" />
            <span className="text-emerald-600">Grocery</span>
            <span className="text-gray-800">Mart</span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-1">
            {/* Main links */}
            {menus.main.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition text-sm font-medium ${
                  isActive(item.path)
                    ? 'text-emerald-600 bg-emerald-50'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {item.icon && <item.icon className="w-4 h-4" />}
                {item.label}
              </Link>
            ))}

            {/* Dropdowns */}
            {menus.dropdowns.map((dd) => (
              <DropdownMenu
                key={dd.key}
                isOpen={openMenu === dd.key}
                toggle={() => toggleMenu(dd.key)}
                label={dd.label}
                icon={dd.icon}
                items={dd.items}
                closeDropdown={closeAllDropdowns}
                active={isDropdownActive(dd.items)}
                location={location}
                menuId={dd.menuId}
              />
            ))}

            {/* Logout (if user) or Login (guest) */}
            {user ? (
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition ml-1"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            ) : (
              <Link
                to="/login"
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-600 transition"
              >
                <User className="w-4 h-4" />
                Login
              </Link>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition"
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            aria-label="Toggle menu"
          >
            {isMobileOpen ? (
              <X className="w-6 h-6 text-gray-700" />
            ) : (
              <Menu className="w-6 h-6 text-gray-700" />
            )}
          </button>
        </div>

        {/* ===== Mobile Menu ===== */}
        {isMobileOpen && (
          <div className="md:hidden mt-4 space-y-3 pb-3 border-t border-gray-100 pt-3">
            {/* Main links */}
            {menus.main.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-2.5 px-4 py-2.5 text-sm rounded-lg transition ${
                    active
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'text-gray-700 hover:bg-emerald-50 hover:text-emerald-600'
                  }`}
                  onClick={() => setIsMobileOpen(false)}
                >
                  {item.icon && <item.icon className="w-4 h-4" />}
                  {item.label}
                </Link>
              );
            })}

            {/* Dropdowns – grouped with headings */}
            {menus.dropdowns.map((dd) => (
              <div key={dd.key} className="space-y-1">
                <div className="px-4 py-1 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  {dd.label}
                </div>
                {dd.items.map((item) => {
                  const active = isActive(item.path);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`flex items-center gap-2.5 px-4 py-2.5 pl-10 text-sm rounded-lg transition ${
                        active
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'text-gray-600 hover:bg-emerald-50 hover:text-emerald-600'
                      }`}
                      onClick={() => setIsMobileOpen(false)}
                    >
                      {item.icon && <item.icon className="w-4 h-4" />}
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            ))}

            {/* Guest: Register dropdown (mobile) */}
            {!user && mobileRegisterItems.length > 0 && (
              <MobileRegisterDropdown
                isOpen={mobileRegisterOpen}
                toggle={() => setMobileRegisterOpen((prev) => !prev)}
                items={mobileRegisterItems}
                closeDropdown={() => {
                  setMobileRegisterOpen(false);
                  setIsMobileOpen(false);
                }}
              />
            )}

            {/* Guest: Login (mobile) */}
            {!user && (
              <Link
                to="/login"
                className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 rounded-lg transition"
                onClick={() => setIsMobileOpen(false)}
              >
                <User className="w-4 h-4" />
                Login
              </Link>
            )}

            {/* Logout (mobile) */}
            {user && (
              <button
                onClick={() => {
                  handleLogout();
                  setIsMobileOpen(false);
                }}
                className="flex items-center gap-2.5 w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-lg transition"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            )}
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;