import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// ================= PUBLIC =================
import Home from './PageComponent/Home';
import Login from './PageComponent/Login';
import Register from './PageComponent/Register';
import Footer from './PageComponent/Footer';

// ================= AI BUDGET PLANNER =================
import AIBudgetPlanner from './PageComponent/AIBudgetPlanner';
import ProtectedRoute from './utils/ProtectedRoute';

// ================= CATEGORY (Customer) =================
import CategoryList from './CategoryComponent/CategoryList';
import CategoryProducts from './CategoryComponent/CategoryProducts';

// ================= STORE =================
import Stores from './LocationComponents/Stores';
import StoreDetails from './LocationComponents/StoreDetails';

// ================= ADMIN =================
import AdminDashboard from './AdminComponent/AdminDashboard';
import AdminGroceryShops from './AdminComponent/AdminGroceryShops';
import AdminPendingShops from './AdminComponent/AdminPendingShops';
import AdminApprovedShops from './AdminComponent/AdminApprovedShops';
import ViewCustomers from './AdminComponent/ViewCustomers';
import CustomerDetails from './AdminComponent/CustomerDetails';
import AllDeliveries from './AdminComponent/AllDeliveries';
import PendingDeliveries from './AdminComponent/PendingDeliveries';
import AdminAllProducts from './AdminComponent/AllProducts';
import AllOrders from './AdminComponent/AllOrders';
import AdminAllCategories from './AdminComponent/AllCategories';
import RegisterAdmin from './AdminComponent/RegisterAdmin';
import EditLocation from './AdminComponent/EditLocation';
import AdminShopDetails from './AdminComponent/AdminShopDetails';

// ================= LOCATION =================
import AddLocation from './LocationComponents/AddLocation';
import ViewAllLocations from './LocationComponents/ViewAllLocations';

// ================= SHOP =================
import RegisterGroceryShop from './ShopComponent/RegisterGroceryShop';
import AddGroceryShop from './ShopComponent/AddGroceryShop';
import ShopDashboard from './ShopComponent/ShopDashboard';
import ShopDetails from './ShopComponent/ShopDetails';
import EditShopDetails from './ShopComponent/EditShopDetails';
import ShopCategories from './ShopComponent/AllCategories';
import AddCategory from './ShopComponent/AddCategory';
import EditCategory from './ShopComponent/EditCategory';
import AllProducts from './ShopComponent/AllProducts';
import EditProduct from './ShopComponent/EditProduct';
import ShopOrders from './ShopComponent/ShopOrders';
import MyWallet from './ShopComponent/MyWallet';
import AllDeliveryPersons from './ShopComponent/AllDeliveryPersons';

// ================= PRODUCT =================
import AddProductForm from './ProductComponent/AddProductForm';
import ProductDetails from './ProductComponent/ProductDetails';
import ViewAllProducts from './ProductComponent/ViewAllProducts';

// ================= CUSTOMER =================
import ViewMyCart from './CustomerComponent/ViewMyCart';
import CustomerMyOrders from './CustomerComponent/MyOrders';
import ViewAddress from './CustomerComponent/ViewAddress';
import AddAddress from './CustomerComponent/AddAddress';
import EditAddress from './CustomerComponent/EditAddress'; // ✅ NEW IMPORT
import Wallet from './CustomerComponent/Wallet';
import TransactionHistory from './CustomerComponent/TransactionHistory';

// ================= DELIVERY =================
import DeliveryPersonRegister from './DeliveryComponent/DeliveryPersonRegister';
import DeliveryDashboard from './DeliveryComponent/DeliveryDashboard';
import DeliveryMyOrders from './DeliveryComponent/MyOrders';
import DeliveryProfile from './DeliveryComponent/DeliveryProfile';

// ================= ORDER =================
import OrderList from './OrderComponent/OrderList';
import OrderDetails from './OrderComponent/OrderDetails';

function App() {
  return (
    <Router>
      <Toaster position="top-right" />

      <Routes>

        {/* ================= PUBLIC ================= */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* ================= CATEGORY (Customer) ================= */}
        <Route path="/categories" element={<CategoryList />} />
        <Route path="/category/:id" element={<CategoryProducts />} />

        {/* ================= STORE ================= */}
        <Route path="/stores" element={<Stores />} />
        <Route path="/store/:id" element={<StoreDetails />} />

        {/* ================= PRODUCT ================= */}
        <Route path="/product/:id" element={<ProductDetails />} />
        <Route path="/products/all" element={<ViewAllProducts />} />

        {/* ================= ADMIN ================= */}
        <Route path="/admin" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/shops" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminGroceryShops /></ProtectedRoute>} />
        <Route path="/admin/shops/pending" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminPendingShops /></ProtectedRoute>} />
        <Route path="/admin/shops/approved" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminApprovedShops /></ProtectedRoute>} />
        <Route path="/admin/customers" element={<ProtectedRoute allowedRoles={['ADMIN']}><ViewCustomers /></ProtectedRoute>} />
        <Route path="/admin/customers/:id" element={<ProtectedRoute allowedRoles={['ADMIN']}><CustomerDetails /></ProtectedRoute>} />
        <Route path="/admin/deliveries" element={<ProtectedRoute allowedRoles={['ADMIN']}><AllDeliveries /></ProtectedRoute>} />
        <Route path="/admin/deliveries/pending" element={<ProtectedRoute allowedRoles={['ADMIN']}><PendingDeliveries /></ProtectedRoute>} />
        <Route path="/admin/products/all" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminAllProducts /></ProtectedRoute>} />
        <Route path="/admin/orders/all" element={<ProtectedRoute allowedRoles={['ADMIN']}><AllOrders /></ProtectedRoute>} />
        <Route path="/admin/categories" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminAllCategories /></ProtectedRoute>} />
        <Route path="/admin/register-admin" element={<ProtectedRoute allowedRoles={['ADMIN']}><RegisterAdmin /></ProtectedRoute>} />
        <Route path="/admin/edit-location" element={<ProtectedRoute allowedRoles={['ADMIN']}><EditLocation /></ProtectedRoute>} />
        <Route path="/admin/shops/:id" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminShopDetails /></ProtectedRoute>} />

        {/* ================= LOCATION ================= */}
        <Route path="/admin/add-location" element={<ProtectedRoute allowedRoles={['ADMIN']}><AddLocation /></ProtectedRoute>} />
        <Route path="/admin/locations" element={<ProtectedRoute allowedRoles={['ADMIN']}><ViewAllLocations /></ProtectedRoute>} />

        {/* ================= SHOP ================= */}
        <Route path="/shop" element={<ProtectedRoute allowedRoles={['SHOP', 'SHOP_OWNER']}><ShopDashboard /></ProtectedRoute>} />
        <Route path="/shop/add" element={<ProtectedRoute allowedRoles={['SHOP', 'SHOP_OWNER']}><AddGroceryShop /></ProtectedRoute>} />
        <Route path="/shop/details" element={<ProtectedRoute allowedRoles={['SHOP', 'SHOP_OWNER']}><ShopDetails /></ProtectedRoute>} />
        <Route path="/shop/edit" element={<ProtectedRoute allowedRoles={['SHOP', 'SHOP_OWNER']}><EditShopDetails /></ProtectedRoute>} />
        <Route path="/shop/categories" element={<ProtectedRoute allowedRoles={['SHOP', 'SHOP_OWNER']}><ShopCategories /></ProtectedRoute>} />
        <Route path="/shop/categories/add" element={<ProtectedRoute allowedRoles={['SHOP', 'SHOP_OWNER']}><AddCategory /></ProtectedRoute>} />
        <Route path="/shop/categories/edit/:id" element={<ProtectedRoute allowedRoles={['SHOP', 'SHOP_OWNER']}><EditCategory /></ProtectedRoute>} />
        <Route path="/shop/products" element={<ProtectedRoute allowedRoles={['SHOP', 'SHOP_OWNER']}><AllProducts /></ProtectedRoute>} />
        <Route path="/shop/products/add" element={<ProtectedRoute allowedRoles={['SHOP', 'SHOP_OWNER']}><AddProductForm /></ProtectedRoute>} />
        <Route path="/shop/products/edit/:id" element={<ProtectedRoute allowedRoles={['SHOP', 'SHOP_OWNER']}><EditProduct /></ProtectedRoute>} />
        <Route path="/shop/orders" element={<ProtectedRoute allowedRoles={['SHOP', 'SHOP_OWNER']}><ShopOrders /></ProtectedRoute>} />
        <Route path="/shop/wallet" element={<ProtectedRoute allowedRoles={['SHOP', 'SHOP_OWNER']}><MyWallet /></ProtectedRoute>} />
        <Route path="/shop/delivery/persons" element={<ProtectedRoute allowedRoles={['SHOP', 'SHOP_OWNER']}><AllDeliveryPersons /></ProtectedRoute>} />

        {/* ================= CUSTOMER ================= */}
        <Route path="/customer/cart" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><ViewMyCart /></ProtectedRoute>} />
        <Route path="/customer/orders" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><CustomerMyOrders /></ProtectedRoute>} />
        <Route path="/address/view" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><ViewAddress /></ProtectedRoute>} />
        <Route path="/address/add" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><AddAddress /></ProtectedRoute>} />
        
        {/* ✅ NEW: Edit Address Route */}
        <Route path="/address/edit/:addressId" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><EditAddress /></ProtectedRoute>} />
        
        <Route path="/wallet" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><Wallet /></ProtectedRoute>} />
        <Route path="/wallet/transactions" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><TransactionHistory /></ProtectedRoute>} />

        {/* ================= DELIVERY ================= */}
        <Route path="/delivery/register" element={<DeliveryPersonRegister />} />
        <Route path="/delivery/dashboard" element={<ProtectedRoute allowedRoles={['DELIVERY']}><DeliveryDashboard /></ProtectedRoute>} />
        <Route path="/delivery/my-orders" element={<ProtectedRoute allowedRoles={['DELIVERY']}><DeliveryMyOrders /></ProtectedRoute>} />
        <Route path="/delivery/profile" element={<ProtectedRoute allowedRoles={['DELIVERY']}><DeliveryProfile /></ProtectedRoute>} />

        {/* ================= ORDER (Customer only) ================= */}
        <Route path="/orders" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><OrderList /></ProtectedRoute>} />
        <Route path="/order/:orderId" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><OrderDetails /></ProtectedRoute>} />

        {/* ================= SHOP REGISTRATION (Public) ================= */}
        <Route path="/user/groceryShop/register" element={<RegisterGroceryShop />} />

        {/* ================= AI BUDGET PLANNER ================= */}
        <Route path="/ai-budget-planner" element={<ProtectedRoute allowedRoles={['CUSTOMER']}><AIBudgetPlanner /></ProtectedRoute>} />

        {/* ================= 404 ================= */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>

      {/* ✅ Footer rendered globally */}
      <Footer />

    </Router>
  );
}

export default App;