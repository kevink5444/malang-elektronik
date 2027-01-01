import { Route, Routes, Link } from 'react-router-dom';
import RolesPage from '../pages/admin/RolesPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import CategoriesPage from '../pages/admin/CategoriesPage';
import DashboardPage from '../pages/admin/DashboardPage';
import ReportsPage from '../pages/admin/ReportsPage';
import UsersPage from '../pages/admin/UsersPage';
import CustomersPage from '../pages/admin/CustomersPage';
import ProductsPage from '../pages/admin/ProductsPage';
import InventoryPage from '../pages/admin/InventoryPage';
import OrdersPage from '../pages/admin/OrdersPage';
import StoreSettingsPage from '../pages/admin/StoreSettingsPage';
import AdminLayout from '../layouts/admin/AdminLayout';
import StorefrontLayout from '../layouts/storefront/StorefrontLayout';
import HomePage from '../pages/storefront/HomePage';
import ProductDetailPage from '../pages/storefront/ProductDetailPage';
import MaintenancePage from '../pages/storefront/MaintenancePage';
import ProductNotFoundPage from '../pages/storefront/ProductNotFoundPage';
import CartPage from '../pages/storefront/CartPage';
import CheckoutPage from '../pages/storefront/CheckoutPage';
import MyOrdersPage from '../pages/storefront/MyOrdersPage';
import OrderDetailPage from '../pages/storefront/OrderDetailPage';
import { CartProvider } from '../contexts/CartContext';
import ProtectedRoute from './ProtectedRoute';

function NotFoundPage() {
  return <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center"><h1 className="text-5xl font-bold text-slate-900">404</h1><p className="text-slate-500">Halaman tidak ditemukan.</p><Link to="/" className="font-semibold text-blue-600 hover:underline">Kembali ke beranda</Link></main>;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute allowedRoles={['super-admin', 'admin']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="settings" element={<StoreSettingsPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="roles" element={<RolesPage />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute allowedRoles={['customer']} />}>
        <Route element={<CartProvider><StorefrontLayout /></CartProvider>}>
          <Route path="/" element={<HomePage />} />
          <Route path="/produk/:slug" element={<ProductDetailPage />} />
          <Route path="/maintenance" element={<MaintenancePage />} />
          <Route path="/produk-tidak-ditemukan" element={<ProductNotFoundPage />} />
          <Route path="/keranjang" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/pesanan" element={<MyOrdersPage />} />
          <Route path="/pesanan/:orderId" element={<OrderDetailPage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
