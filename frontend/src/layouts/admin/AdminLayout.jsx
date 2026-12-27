
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BarChart3,
  Package,
  Warehouse,
  Tags,
  ShoppingCart,
  Users,
  ShieldCheck,
  Settings,
  Menu,
  X,
  LogOut,
  ChevronDown,
  Store,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

import { useAuth } from '../../contexts/AuthContext';

const navigation = [
  {
    title: 'MENU UTAMA',
    items: [
      {
        label: 'Dashboard',
        path: '/admin',
        icon: LayoutDashboard,
        enabled: true,
      },
    ],
  },
  {
    title: 'MANAJEMEN TOKO',
    items: [
      {label: 'Produk',path: '/admin/products',icon: Package,enabled: true,
    },
      {label: 'Kategori',path: '/admin/categories',icon: Tags,enabled: true,
    },
      { label: 'Pesanan', path: '/admin/orders', icon: ShoppingCart, enabled: true },
      { label: 'Inventaris', path: '/admin/inventory', icon: Warehouse, enabled: true },
      { label: 'Laporan Penjualan', path: '/admin/reports', icon: BarChart3, enabled: true },
      { label: 'Pelanggan', path: '/admin/customers', icon: Users, enabled: true },
    ],
  },
  {
    title: 'ADMINISTRASI',
    items: [
      {
        label: 'Pengguna',
        path: '/admin/users',
        icon: Users,
        enabled: true,
      },
      {
        label: 'Role & Permission',
        path: '/admin/roles',
        icon: ShieldCheck,
        enabled: true,
      },
      { label: 'Pengaturan', path: '/admin/settings', icon: Settings, enabled: true },
    ],
  },
];

function SidebarContent({ onNavigate, collapsed }) {
  return (
    <>
      <div
        className={`flex h-16 shrink-0 items-center gap-3 border-b border-slate-800 ${
          collapsed ? 'justify-center px-2' : 'px-5'
        }`}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600">
          <Store size={19} className="text-white" />
        </div>

        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">
              Malang<span className="text-blue-400">Elektronik</span>
            </p>
            <p className="text-[10px] tracking-wider text-slate-400">
              ADMINISTRATION
            </p>
          </div>
        )}
      </div>

      <nav className="min-h-0 flex-1 space-y-7 overflow-y-auto overflow-x-hidden px-3 py-6">
        {navigation.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <p className="mb-3 px-3 text-[10px] font-semibold tracking-widest text-slate-500">
                {group.title}
              </p>
            )}

            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;

                if (!item.enabled) {
                  return (
                    <div
                      key={item.label}
                      title={collapsed ? `${item.label} - Segera tersedia` : 'Segera tersedia'}
                      className={`flex cursor-not-allowed items-center gap-3 rounded-lg py-2.5 text-sm text-slate-500 ${
                        collapsed ? 'justify-center px-2' : 'px-3'
                      }`}
                    >
                      <Icon size={18} className="shrink-0" />

                      {!collapsed && (
                        <>
                          <span className="min-w-0 flex-1 truncate">
                            {item.label}
                          </span>
                          <span className="text-[9px] text-slate-600">
                            Segera
                          </span>
                        </>
                      )}
                    </div>
                  );
                }

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/admin'}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg py-2.5 text-sm font-medium transition ${
                        collapsed ? 'justify-center px-2' : 'px-3'
                      } ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-950/30'
                          : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                      }`
                    }
                  >
                    <Icon size={18} className="shrink-0" />

                    {!collapsed && (
                      <span className="min-w-0 truncate">{item.label}</span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-slate-800 p-3">
        <div
          className={`flex items-center gap-3 rounded-lg bg-slate-800/70 p-3 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
            ME
          </div>

          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">
                MalangElektronik
              </p>
              <p className="text-[10px] text-slate-400">Admin Panel</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError('');

    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Logout gagal:', error);

      setLogoutError(
        error.response?.data?.message ||
          'Logout gagal. Silakan coba kembali.',
      );
    } finally {
      setLoggingOut(false);
    }
  };

  const initial = user?.name?.charAt(0)?.toUpperCase() || 'A';

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-slate-50">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Tutup navigasi"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col overflow-hidden bg-slate-950 transition-[width,transform] duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        <div className="absolute right-3 top-5 z-10 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="text-slate-400 hover:text-white"
            aria-label="Tutup sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <SidebarContent
          collapsed={collapsed}
          onNavigate={() => setMobileOpen(false)}
        />
      </aside>

      <div
        className={`min-h-screen min-w-0 w-full transition-[padding] duration-300 ${
          collapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        <header className="sticky top-0 z-30 flex h-16 min-w-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="shrink-0 rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Buka navigasi"
            >
              <Menu size={21} />
            </button>

            <button
              type="button"
              onClick={() => setCollapsed((current) => !current)}
              className="hidden shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:block"
              aria-label="Ubah ukuran sidebar"
            >
              {collapsed ? (
                <PanelLeftOpen size={20} />
              ) : (
                <PanelLeftClose size={20} />
              )}
            </button>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">
                Panel Administrasi
              </p>
              <p className="hidden truncate text-xs text-slate-400 sm:block">
                MalangElektronik Management System
              </p>
            </div>
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((current) => !current);
                setLogoutError('');
              }}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-50"
              aria-expanded={profileOpen}
              aria-label="Menu profil pengguna"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                {initial}
              </div>

              <div className="hidden max-w-36 text-left sm:block">
                <p className="truncate text-xs font-semibold text-slate-800">
                  {user?.name || 'Administrator'}
                </p>
                <p className="truncate text-[10px] text-slate-500">
                  {user?.role_name || 'Admin'}
                </p>
              </div>

              <ChevronDown size={15} className="text-slate-400" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-12 z-50 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
                <div className="border-b border-slate-100 px-2 pb-3">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {user?.name}
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {user?.email}
                  </p>
                  <p className="mt-2 inline-block rounded-md bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">
                    {user?.role_name}
                  </p>
                </div>

                {logoutError && (
                  <p className="mt-3 rounded-md bg-red-50 p-2 text-xs text-red-600">
                    {logoutError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={handleLogout}
                  className="mt-2 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <LogOut size={16} />
                  {loggingOut ? 'Sedang keluar...' : 'Logout'}
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="min-w-0 w-full p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>

        <footer className="border-t border-slate-200 bg-white px-6 py-4">
          <p className="text-center text-xs text-slate-400">
            © {new Date().getFullYear()} MalangElektronik. All rights reserved.
          </p>
        </footer>
      </div>

      {profileOpen && (
        <button
          type="button"
          aria-label="Tutup menu profil"
          onClick={() => setProfileOpen(false)}
          className="fixed inset-0 z-20 cursor-default"
        />
      )}
    </div>
  );
}
