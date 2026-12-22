
import {
  Activity,
  ArrowUpRight,
  ClipboardList,
  Package,
  ShoppingCart,
  Users,
} from 'lucide-react';

import { useAuth } from '../../contexts/AuthContext';

const summaryCards = [
  {
    title: 'Total Produk',
    description: 'Data produk toko',
    icon: Package,
  },
  {
    title: 'Total Pesanan',
    description: 'Data transaksi',
    icon: ShoppingCart,
  },
  {
    title: 'Total Pelanggan',
    description: 'Data pelanggan',
    icon: Users,
  },
  {
    title: 'Pesanan Diproses',
    description: 'Pesanan yang perlu ditangani',
    icon: ClipboardList,
  },
];

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-blue-600">
            OVERVIEW
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Dashboard
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Selamat datang kembali, {user?.name}.
            Berikut ringkasan administrasi toko Anda.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span className="text-xs font-medium text-emerald-700">
            Sesi administrator aktif
          </span>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800">
            Ringkasan Toko
          </h2>

          <span className="text-xs text-slate-400">
            Menunggu integrasi data
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.title}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <Icon size={21} />
                  </div>

                  <ArrowUpRight
                    size={17}
                    className="text-slate-300"
                  />
                </div>

                <h3 className="mt-5 text-sm font-medium text-slate-600">
                  {card.title}
                </h3>

                <p className="mt-1 text-2xl font-bold text-slate-400">
                  —
                </p>

                <p className="mt-2 text-xs text-slate-400">
                  {card.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Activity size={20} />
            </div>

            <div>
              <h2 className="text-sm font-semibold text-slate-800">
                Aktivitas Toko
              </h2>
              <p className="text-xs text-slate-400">
                Riwayat aktivitas administrasi
              </p>
            </div>
          </div>

          <div className="mt-8 flex min-h-40 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 px-5 text-center">
            <Activity size={28} className="text-slate-300" />

            <p className="mt-3 text-sm font-medium text-slate-600">
              Belum ada aktivitas untuk ditampilkan
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Riwayat aktivitas akan muncul setelah modul log aktivitas diintegrasikan.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-800">
            Informasi Administrator
          </h2>

          <p className="mt-1 text-xs text-slate-400">
            Informasi akun yang sedang digunakan
          </p>

          <div className="mt-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-lg font-bold text-blue-700">
              {user?.name?.charAt(0)?.toUpperCase() || 'A'}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">
                {user?.name}
              </p>

              <p className="truncate text-xs text-slate-500">
                {user?.email}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                Role
              </span>

              <span className="rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
                {user?.role_name}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                Status akun
              </span>

              <span className="text-xs font-semibold text-emerald-600">
                Aktif
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                ID pengguna
              </span>

              <span className="text-xs font-semibold text-slate-700">
                #{user?.id}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
