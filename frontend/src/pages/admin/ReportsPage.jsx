import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle, BarChart3, CalendarDays, Download, LoaderCircle,
  RefreshCw, ShoppingCart, TrendingUp, Wallet, Package,
} from 'lucide-react';
import api from '../../services/api';

const today = new Date();
const dateValue = (date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
const defaultTo = dateValue(today);
const defaultFrom = dateValue(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29));

const rupiah = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(Number(value) || 0);

const number = (value) => new Intl.NumberFormat('id-ID').format(Number(value) || 0);

function StatCard({ title, value, description, icon: Icon, tone = 'blue' }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    violet: 'bg-violet-50 text-violet-600',
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{title}</p>
        <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${tones[tone]}`}><Icon size={19} /></span>
      </div>
      <p className="mt-4 text-xl font-bold text-slate-900 sm:text-2xl">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{description}</p>
    </div>
  );
}

function EmptyState({ children = 'Belum ada data pada rentang tanggal ini.' }) {
  return <div className="rounded-lg border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-400">{children}</div>;
}

export default function ReportsPage() {
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(defaultTo);
  const [period, setPeriod] = useState('daily');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/admin/reports/sales', { params: { from, to, period } });
      setReport(response.data?.data || null);
    } catch (requestError) {
      setReport(null);
      setError(requestError.response?.data?.message || 'Laporan gagal dimuat. Periksa koneksi dan permission akun.');
    } finally {
      setLoading(false);
    }
  }, [from, to, period]);

  useEffect(() => { loadReport(); }, [loadReport]);

  const maxRevenue = useMemo(
    () => Math.max(1, ...(report?.trend || []).map((item) => Number(item.paid_revenue) || 0)),
    [report],
  );

  const exportReport = async () => {
    setExporting(true);
    setError('');
    try {
      const response = await api.get('/admin/reports/sales/export', {
        params: { from, to },
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `malang-elektronik-laporan-${from}-${to}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Ekspor laporan gagal.');
    } finally {
      setExporting(false);
    }
  };

  const summary = report?.summary || {};
  const trend = report?.trend || [];
  const products = report?.top_products || [];
  const methods = report?.payment_methods || [];
  const statuses = report?.order_statuses || [];

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold tracking-wide text-blue-600">ANALISIS BISNIS</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Laporan Penjualan</h1>
          <p className="mt-2 text-sm text-slate-500">Pantau omzet terbayar, transaksi, dan performa produk berdasarkan periode.</p>
        </div>
        <button type="button" onClick={exportReport} disabled={exporting || loading} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
          {exporting ? <LoaderCircle size={16} className="animate-spin" /> : <Download size={16} />}
          Ekspor CSV
        </button>
      </section>

      {error && <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><AlertCircle size={17} className="mt-0.5 shrink-0" />{error}</div>}

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <form onSubmit={(event) => { event.preventDefault(); loadReport(); }} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_180px_auto]">
          <label className="text-xs font-medium text-slate-600">Tanggal awal
            <span className="relative mt-1 block"><CalendarDays size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm" /></span>
          </label>
          <label className="text-xs font-medium text-slate-600">Tanggal akhir
            <span className="relative mt-1 block"><CalendarDays size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input type="date" value={to} min={from} onChange={(event) => setTo(event.target.value)} className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm" /></span>
          </label>
          <label className="text-xs font-medium text-slate-600">Pengelompokan grafik
            <select value={period} onChange={(event) => setPeriod(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm">
              <option value="daily">Harian</option><option value="weekly">Mingguan</option><option value="monthly">Bulanan</option>
            </select>
          </label>
          <button type="submit" disabled={loading} className="inline-flex items-center justify-center gap-2 self-end rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Terapkan
          </button>
        </form>
      </section>

      {loading && !report ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-12 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin" /> Memuat laporan...</div>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Omzet terbayar" value={rupiah(summary.paid_revenue)} description="Pembayaran berstatus paid, tidak termasuk pembatalan" icon={Wallet} tone="green" />
            <StatCard title="Total pesanan" value={number(summary.total_orders)} description="Pesanan dibuat pada periode terpilih" icon={ShoppingCart} />
            <StatCard title="Pesanan selesai" value={number(summary.completed_orders)} description="Status pesanan completed" icon={TrendingUp} tone="violet" />
            <StatCard title="Pesanan dibatalkan" value={number(summary.cancelled_orders)} description={`${number(summary.pending_orders)} pesanan masih pending/diproses`} icon={BarChart3} tone="amber" />
          </section>

          <section className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center justify-between gap-3"><div><h2 className="font-semibold text-slate-800">Tren omzet terbayar</h2><p className="mt-1 text-xs text-slate-400">Dikelompokkan berdasarkan tanggal pesanan</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{period === 'daily' ? 'Harian' : period === 'weekly' ? 'Mingguan' : 'Bulanan'}</span></div>
              {trend.length ? <div className="space-y-3">
                {trend.map((item) => <div key={item.period} className="grid grid-cols-[90px_minmax(0,1fr)] items-center gap-3">
                  <span className="truncate text-xs text-slate-500">{item.period}</span>
                  <div className="min-w-0"><div className="h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.max(1, (Number(item.paid_revenue) / maxRevenue) * 100)}%` }} /></div><p className="mt-1 text-[11px] text-slate-500">{rupiah(item.paid_revenue)} · {number(item.total_orders)} pesanan</p></div>
                </div>)}
              </div> : <EmptyState />}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-semibold text-slate-800">Status pesanan</h2>
              <p className="mt-1 text-xs text-slate-400">Distribusi seluruh pesanan dalam periode</p>
              <div className="mt-5 space-y-4">
                {statuses.length ? statuses.map((item) => {
                  const total = Math.max(1, Number(summary.total_orders) || 0);
                  const labels = { pending: 'Pending', processing: 'Diproses', shipped: 'Dikirim', completed: 'Selesai', cancelled: 'Dibatalkan' };
                  return <div key={item.status}><div className="mb-1 flex justify-between gap-3 text-sm"><span className="text-slate-600">{labels[item.status] || item.status}</span><strong className="text-slate-800">{number(item.total)}</strong></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.min(100, (item.total / total) * 100)}%` }} /></div></div>;
                }) : <EmptyState />}
              </div>
            </div>
          </section>

          <section className="grid gap-5 xl:grid-cols-2">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4"><Package size={18} className="text-blue-600" /><div><h2 className="font-semibold text-slate-800">Produk terlaris</h2><p className="text-xs text-slate-400">Berdasarkan unit pada pesanan terbayar</p></div></div>
              {products.length ? <div className="divide-y divide-slate-100">{products.map((item, index) => <div key={`${item.product_name}-${index}`} className="flex items-center justify-between gap-4 px-5 py-3"><div className="flex min-w-0 items-center gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">{index + 1}</span><p className="truncate text-sm font-medium text-slate-700">{item.product_name}</p></div><div className="shrink-0 text-right"><p className="text-sm font-semibold text-slate-800">{number(item.quantity_sold)} unit</p><p className="text-xs text-slate-400">{rupiah(item.sales_value)}</p></div></div>)}</div> : <div className="p-5"><EmptyState /></div>}
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4"><Wallet size={18} className="text-emerald-600" /><div><h2 className="font-semibold text-slate-800">Metode pembayaran</h2><p className="text-xs text-slate-400">Transaksi dengan pembayaran berstatus paid</p></div></div>
              {methods.length ? <div className="divide-y divide-slate-100">{methods.map((item) => <div key={item.payment_method} className="flex items-center justify-between gap-4 px-5 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-700">{item.payment_method}</p><p className="text-xs text-slate-400">{number(item.total_orders)} transaksi</p></div><p className="shrink-0 text-sm font-semibold text-slate-800">{rupiah(item.total_value)}</p></div>)}</div> : <div className="p-5"><EmptyState /></div>}
            </div>
          </section>

          <p className="text-xs leading-5 text-slate-400">Definisi laporan: omzet terbayar hanya menghitung pesanan dengan status pembayaran paid dan status pesanan bukan cancelled. Pesanan refunded tidak dihitung sebagai omzet. Jumlah pesanan dan distribusi status dihitung berdasarkan tanggal pembuatan pesanan.</p>
        </>
      )}
    </div>
  );
}
