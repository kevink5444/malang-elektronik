
import { Route, Routes } from 'react-router-dom';
import RolesPage from '../pages/admin/RolesPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import CategoriesPage from '../pages/admin/CategoriesPage';
import DashboardPage from '../pages/admin/DashboardPage';
import UsersPage from '../pages/admin/UsersPage';
import ProductsPage from '../pages/admin/ProductsPage';
import AdminLayout from '../layouts/admin/AdminLayout';

import ProtectedRoute from './ProtectedRoute';
import { useAuth } from '../contexts/AuthContext';

function StorefrontPlaceholder() {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout gagal:', error);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <section className="w-full max-w-lg rounded-xl border bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold">
          MalangElektronik
        </h1>

        <p className="mt-3 text-gray-600">
          Selamat datang, {user.name}.
        </p>

        <p className="mt-1 text-sm text-gray-500">
          Role: {user.role_name}
        </p>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-6 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
        >
          Logout
        </button>
      </section>
    </main>
  );
}

function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-5xl font-bold">404</h1>

      <p className="text-gray-500">
        Halaman tidak ditemukan.
      </p>

      <a
        href="/"
        className="font-semibold text-blue-600"
      >
        Kembali ke beranda
      </a>
    </main>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route
        element={
          <ProtectedRoute
            allowedRoles={['super-admin', 'admin']}
          />
        }
      >
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="roles" element={<RolesPage />} />
        </Route>
      </Route>

      <Route
        element={
          <ProtectedRoute allowedRoles={['customer']} />
        }
      >
        <Route
          path="/"
          element={<StorefrontPlaceholder />}
        />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
