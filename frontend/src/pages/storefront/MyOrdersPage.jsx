import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, PackageSearch, RefreshCw } from 'lucide-react';
import api from '../../services/api';

const rupiah = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(Number(value || 0));

const statusMeta = {
  pending: { label: 'Menunggu pembayaran', className: 'bg-amber-50 text-amber-700 ring-amber-200' },
  processing: { label: 'Diproses', className: 'bg-blue-50 text-blue-700 ring-blue-200' },
  shipped: { label: 'Dikirim', className: 'bg-violet-50 text-violet-700 ring-violet-200' },
  completed: { label: 'Selesai', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  cancelled: { label: 'Dibatalkan', className: 'bg-red-50 text-red-700 ring-red-200' },
};

const dateTime = (value) => value
  ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
  : '-';

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { per_page: 10, page };
      if (filter !== 'all') params.order_status = filter;
      const response = await api.get('/customer/orders', { params });
      setOrders(response.data?.data?.orders || []);
      setPagination(response.data?.data?.pagination || { current_page: 1, last_page: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.message || 'Riwayat pesanan gagal dimuat. Silakan coba kembali.');
    } finally {
      setLoading(false);
    }
  }, [filter, page]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const changeFilter = (value) => { setFilter(value); setPage(1); };

  return (
    <main className="mx-auto min-h-[65vh] max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">Akun pelanggan</p>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">Riwayat Pesanan</h1>
          <p className="mt-1 text-sm text-slate-500">Lihat dan pantau pesanan yang pernah Anda buat.</p>
        </div>
        <button type="button" onClick={loadOrders} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Perbarui
        </button>
      </div>

      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {[['all', 'Semua'], ['pending', 'Pending'], ['processing', 'Diproses'], ['shipped', 'Dikirim'], ['completed', 'Selesai'], ['cancelled', 'Dibatalkan']].map(([value, label]) => (
          <button key={value} type="button" onClick={() => changeFilter(value)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${filter === value ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {label}
          </button>
        ))}
      </div>

      {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">Memuat riwayat pesanan...</div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
          <PackageSearch className="mx-auto text-slate-400" size={42} />
          <h2 className="mt-4 text-lg font-bold text-slate-800">Belum ada pesanan</h2>
          <p className="mt-1 text-sm text-slate-500">Pesanan Anda akan muncul di halaman ini setelah checkout berhasil.</p>
          <Link to="/" className="mt-5 inline-flex rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800">Mulai belanja</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const status = statusMeta[order.order_status] || { label: order.order_status || 'Tidak diketahui', className: 'bg-slate-100 text-slate-700 ring-slate-200' };
            return (
              <article key={order.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs text-slate-500">Nomor pesanan</p>
                    <p className="mt-1 break-all text-sm font-bold text-slate-900">{order.order_number}</p>
                    <p className="mt-1 text-xs text-slate-500">{dateTime(order.created_at)}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${status.className}`}>{status.label}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <ClipboardList size={17} className="text-slate-400" />
                    {Number(order.items_count || 0)} item
                  </div>
                  <div className="ml-auto text-right">
                    <p className="text-xs text-slate-500">Total pesanan</p>
                    <p className="mt-1 text-base font-extrabold text-slate-900">{rupiah(order.total_amount)}</p>
                  </div>
                  <Link to={`/pesanan/${order.id}`} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
                    Detail pesanan <ArrowRight size={16} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!loading && pagination.last_page > 1 && (
        <div className="mt-6 flex items-center justify-between gap-3">
          <p className="text-sm text-slate-500">Halaman {pagination.current_page} dari {pagination.last_page} · {pagination.total} pesanan</p>
          <div className="flex gap-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">Sebelumnya</button>
            <button type="button" disabled={page >= pagination.last_page} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">Berikutnya</button>
          </div>
        </div>
      )}
    </main>
  );
}
