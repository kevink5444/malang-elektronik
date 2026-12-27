import { useCallback, useEffect, useState } from 'react';
import {
  Activity, ArrowUpRight, ClipboardList, Package, ShoppingCart,
  Users, Wallet, RefreshCw, LoaderCircle, AlertCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';

const rupiah = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(Number(value) || 0);

const cards = [
  { key: 'total_products', title: 'Total Produk', description: 'Data produk toko', icon: Package, format: (v) => new Intl.NumberFormat('id-ID').format(v) },
  { key: 'total_orders', title: 'Total Pesanan', description: 'Seluruh transaksi tercatat', icon: ShoppingCart, format: (v) => new Intl.NumberFormat('id-ID').format(v) },
  { key: 'total_customers', title: 'Total Pelanggan', description: 'Akun dengan role pelanggan', icon: Users, format: (v) => new Intl.NumberFormat('id-ID').format(v) },
  { key: 'orders_to_process', title: 'Perlu Ditangani', description: 'Pesanan pending dan diproses', icon: ClipboardList, format: (v) => new Intl.NumberFormat('id-ID').format(v) },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/admin/reports/dashboard');
      setStats(response.data?.data || null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Data dashboard gagal dimuat.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-blue-600">OVERVIEW</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-2 text-sm text-slate-500">Selamat datang kembali, {user?.name}. Berikut ringkasan aktual toko Anda.</p>
        </div>
        <button type="button" onClick={loadDashboard} disabled={loading} className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60">
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Perbarui
        </button>
      </section>

      {error && <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><AlertCircle size={17} className="mt-0.5 shrink-0" />{error}</div>}

      <section>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold text-slate-800">Ringkasan Toko</h2><span className="text-xs text-slate-400">Data langsung dari database</span></div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return <div key={card.key} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between"><div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600"><Icon size={21} /></div><ArrowUpRight size={17} className="text-slate-300" /></div>
              <h3 className="mt-5 text-sm font-medium text-slate-600">{card.title}</h3>
              <p className={`mt-1 text-2xl font-bold ${loading ? 'text-slate-300' : 'text-slate-900'}`}>{loading ? '...' : card.format(stats?.[card.key] || 0)}</p>
              <p className="mt-2 text-xs text-slate-400">{card.description}</p>
            </div>;
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-sm font-semibold text-slate-800">Aktivitas Transaksi Terbaru</h2><p className="mt-1 text-xs text-slate-400">Lima pesanan terakhir yang tercatat</p></div>
            <Link to="/admin/orders" className="text-xs font-semibold text-blue-600 hover:underline">Lihat semua pesanan</Link>
          </div>
          {loading ? <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-400"><LoaderCircle size={17} className="animate-spin" /> Memuat transaksi...</div> : stats?.latest_orders?.length ? <div className="mt-5 divide-y divide-slate-100">
            {stats.latest_orders.map((order) => <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0">
              <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{order.order_number}</p><p className="mt-1 truncate text-xs text-slate-500">{order.customer_name || order.user?.name || 'Pelanggan'} · {new Date(order.created_at).toLocaleDateString('id-ID')}</p></div>
              <div className="text-right"><p className="text-sm font-semibold text-slate-800">{rupiah(order.total_amount)}</p><p className="mt-1 text-[11px] text-slate-500">{order.order_status} · {order.payment_status}</p></div>
            </div>)}
          </div> : <div className="mt-5 rounded-lg border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">Belum ada transaksi.</div>}
        </div>

        <div className="space-y-5">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
            <div className="flex items-center gap-2 text-emerald-700"><Wallet size={18} /><h2 className="text-sm font-semibold">Omzet Terbayar</h2></div>
            <p className="mt-3 text-2xl font-bold text-emerald-800">{loading ? '...' : rupiah(stats?.paid_revenue)}</p>
            <p className="mt-1 text-xs text-emerald-700">Pembayaran paid, tidak termasuk pesanan dibatalkan.</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2"><Activity size={18} className="text-blue-600" /><h2 className="text-sm font-semibold text-slate-800">Analitik Penjualan</h2></div>
            <p className="mt-2 text-xs leading-5 text-slate-500">Lihat tren omzet, produk terlaris, metode pembayaran, dan status transaksi.</p>
            <Link to="/admin/reports" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700">Buka laporan penjualan <ArrowUpRight size={14} /></Link>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-800">Informasi Administrator</h2>
        <p className="mt-1 text-xs text-slate-400">Informasi akun yang sedang digunakan</p>
        <div className="mt-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-lg font-bold text-blue-700">{user?.name?.charAt(0)?.toUpperCase() || 'A'}</div>
          <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{user?.name}</p><p className="truncate text-xs text-slate-500">{user?.email}</p></div>
        </div>
        <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2"><p className="text-xs text-slate-500">Role: <strong className="text-slate-700">{user?.role_name || '-'}</strong></p><p className="text-xs text-slate-500">ID pengguna: <strong className="text-slate-700">#{user?.id}</strong></p></div>
      </section>
    </div>
  );
}
