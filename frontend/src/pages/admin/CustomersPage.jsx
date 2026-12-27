import { useCallback, useEffect, useState } from 'react';
import {
  Search,
  RefreshCw,
  Download,
  Users,
  ShoppingBag,
  UserPlus,
  Wallet,
  X,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  AlertCircle,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  ClipboardList,
  CheckCircle2,
  Clock3,
  Truck,
  Ban,
  Eye,
} from 'lucide-react';

import api from '../../services/api';

const PER_PAGE = 10;

function formatCurrency(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function formatDate(value, includeTime = false) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date);
}

function getErrorMessage(error) {
  const data = error.response?.data;
  if (data?.errors) return Object.values(data.errors).flat().join(' ');
  return data?.message || 'Terjadi kesalahan. Silakan coba kembali.';
}

function AlertMessage({ message }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
      <AlertCircle size={18} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

function SummaryCard({ title, value, description, icon: Icon, tone = 'blue' }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    violet: 'bg-violet-50 text-violet-600',
    amber: 'bg-amber-50 text-amber-600',
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>
        <div className={`rounded-xl p-3 ${tones[tone]}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const config = {
    pending: { label: 'Menunggu', className: 'bg-amber-50 text-amber-700', icon: Clock3 },
    processing: { label: 'Diproses', className: 'bg-blue-50 text-blue-700', icon: ClipboardList },
    shipped: { label: 'Dikirim', className: 'bg-violet-50 text-violet-700', icon: Truck },
    completed: { label: 'Selesai', className: 'bg-emerald-50 text-emerald-700', icon: CheckCircle2 },
    cancelled: { label: 'Dibatalkan', className: 'bg-red-50 text-red-700', icon: Ban },
  };
  const item = config[status] || { label: status || 'Tidak diketahui', className: 'bg-slate-100 text-slate-600', icon: ClipboardList };
  const Icon = item.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${item.className}`}>
      <Icon size={13} />
      {item.label}
    </span>
  );
}

function CustomerDetailModal({ customerId, onClose }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get(`/admin/customers/${customerId}`);
      setDetail(response.data?.data || null);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-3 sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="my-auto flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Detail Pelanggan</h2>
            <p className="mt-1 text-xs text-slate-500">Informasi akun dan riwayat pesanan pelanggan.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Tutup detail">
            <X size={20} />
          </button>
        </header>

        <div className="overflow-y-auto p-5 sm:p-6">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
              <LoaderCircle size={19} className="animate-spin" /> Memuat detail pelanggan...
            </div>
          ) : error ? (
            <AlertMessage message={error} />
          ) : detail ? (
            <>
              <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                <div className="rounded-xl border border-slate-200 p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-lg font-bold text-blue-700">
                      {detail.customer?.name?.charAt(0)?.toUpperCase() || 'P'}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-bold text-slate-900">{detail.customer?.name}</h3>
                      <p className="text-xs text-slate-500">Pelanggan sejak {formatDate(detail.customer?.created_at)}</p>
                    </div>
                  </div>
                  <div className="mt-5 space-y-3 text-sm">
                    <div className="flex items-center gap-2 text-slate-600"><Mail size={16} className="text-slate-400" /> <span className="break-all">{detail.customer?.email || '-'}</span></div>
                    <div className="flex items-center gap-2 text-slate-600"><Phone size={16} className="text-slate-400" /> {detail.customer?.phone || 'Nomor telepon belum tersedia'}</div>
                    <div className="flex items-start gap-2 text-slate-600"><MapPin size={16} className="mt-0.5 shrink-0 text-slate-400" /><span>{[detail.customer?.latest_shipping_address, detail.customer?.latest_shipping_city].filter(Boolean).join(', ') || 'Alamat pengiriman belum tersedia'}</span></div>
                    <div className="flex items-center gap-2 text-slate-600"><CalendarDays size={16} className="text-slate-400" /> Terdaftar {formatDate(detail.customer?.created_at)}</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">Total pesanan</p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">{detail.summary?.orders_count ?? 0}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">Pesanan selesai</p>
                    <p className="mt-2 text-2xl font-bold text-emerald-700">{detail.summary?.completed_orders ?? 0}</p>
                  </div>
                  <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">Nilai pesanan (tidak termasuk pembatalan)</p>
                    <p className="mt-2 text-xl font-bold text-slate-900">{formatCurrency(detail.summary?.total_order_value)}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 overflow-hidden rounded-xl border border-slate-200">
                <div className="border-b border-slate-100 px-4 py-3">
                  <h3 className="font-semibold text-slate-800">Riwayat Pesanan</h3>
                </div>
                {!detail.orders?.length ? (
                  <div className="p-10 text-center text-sm text-slate-500">Pelanggan ini belum memiliki pesanan.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-4 py-3 font-semibold">Nomor Pesanan</th>
                          <th className="px-4 py-3 font-semibold">Tanggal</th>
                          <th className="px-4 py-3 font-semibold">Status</th>
                          <th className="px-4 py-3 text-right font-semibold">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {detail.orders.map((order) => (
                          <tr key={order.id}>
                            <td className="px-4 py-3 font-semibold text-slate-800">{order.order_number}</td>
                            <td className="px-4 py-3 text-slate-500">{formatDate(order.created_at, true)}</td>
                            <td className="px-4 py-3"><StatusBadge status={order.order_status} /></td>
                            <td className="px-4 py-3 text-right font-semibold text-slate-800">{formatCurrency(order.total_amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [summary, setSummary] = useState({});
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, per_page: PER_PAGE, total: 0 });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [hasOrders, setHasOrders] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [exporting, setExporting] = useState(false);

  const loadCustomers = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const response = await api.get('/admin/customers', {
        params: { search, has_orders: hasOrders, page, per_page: PER_PAGE },
      });
      const data = response.data?.data || {};
      setCustomers(data.customers || []);
      setSummary(data.summary || {});
      setPagination(data.pagination || { current_page: 1, last_page: 1, per_page: PER_PAGE, total: 0 });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, hasOrders, page]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleExport = async () => {
    setExporting(true);
    setError('');

    try {
      const response = await api.get('/admin/customers/export', {
        params: { search, has_orders: hasOrders },
        responseType: 'blob',
      });

      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `malang-elektronik-data-pelanggan-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setExporting(false);
    }
  };

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const changeFilter = (value) => {
    setPage(1);
    setHasOrders(value);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manajemen Pelanggan</h1>
          <p className="mt-1 text-sm text-slate-500">Pantau akun pelanggan dan riwayat transaksi toko.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleExport} disabled={exporting || loading} className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-700 shadow-sm hover:bg-emerald-50 disabled:opacity-60">
            <Download size={16} /> {exporting ? 'Mengekspor...' : 'Ekspor Excel (CSV)'}
          </button>
          <button type="button" onClick={() => loadCustomers(true)} disabled={loading || refreshing} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm hover:bg-slate-50 disabled:opacity-60">
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /> Perbarui
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard title="Total pelanggan" value={summary.total_customers ?? 0} description="Akun dengan role pelanggan" icon={Users} />
        <SummaryCard title="Pernah bertransaksi" value={summary.customers_with_orders ?? 0} description="Pelanggan yang memiliki pesanan" icon={ShoppingBag} tone="emerald" />
        <SummaryCard title="Pelanggan baru" value={summary.new_customers_this_month ?? 0} description="Terdaftar bulan ini" icon={UserPlus} tone="violet" />
        <SummaryCard title="Nilai pesanan" value={formatCurrency(summary.total_order_value)} description="Tidak termasuk pesanan dibatalkan" icon={Wallet} tone="amber" />
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <form onSubmit={handleSearch} className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_auto]">
          <div className="relative">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Cari nama, email, atau nomor telepon..." className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </div>
          <select value={hasOrders} onChange={(event) => changeFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
            <option value="all">Semua pelanggan</option>
            <option value="yes">Pernah bertransaksi</option>
            <option value="no">Belum bertransaksi</option>
          </select>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            <Search size={16} /> Cari
          </button>
        </form>
      </section>

      {error && <AlertMessage message={error} />}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-800">Daftar Pelanggan</h2>
            <p className="mt-1 text-xs text-slate-500">{pagination.total} pelanggan ditemukan</p>
          </div>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">Halaman {pagination.current_page} / {pagination.last_page}</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin" /> Memuat pelanggan...</div>
        ) : customers.length === 0 ? (
          <div className="p-12 text-center">
            <Users size={34} className="mx-auto text-slate-300" />
            <p className="mt-3 font-medium text-slate-700">Pelanggan tidak ditemukan</p>
            <p className="mt-1 text-sm text-slate-500">Coba ubah kata kunci atau filter pencarian.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Pelanggan</th>
                  <th className="px-5 py-3 font-semibold">Nomor Telepon</th>
                  <th className="px-5 py-3 font-semibold">Bergabung</th>
                  <th className="px-5 py-3 text-center font-semibold">Pesanan</th>
                  <th className="px-5 py-3 text-right font-semibold">Nilai Pesanan</th>
                  <th className="px-5 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-800">{customer.name}</div>
                      <div className="mt-1 text-xs text-slate-500">{customer.email}</div>
                    </td>
                    <td className="px-5 py-4 text-slate-600">{customer.phone || '-'}</td>
                    <td className="px-5 py-4 text-slate-600">{formatDate(customer.created_at)}</td>
                    <td className="px-5 py-4 text-center"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{customer.orders_count ?? 0}</span></td>
                    <td className="px-5 py-4 text-right font-semibold text-slate-800">{formatCurrency(customer.total_order_value)}</td>
                    <td className="px-5 py-4 text-right">
                      <button type="button" onClick={() => setSelectedCustomerId(customer.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">
                        <Eye size={14} /> Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">Menampilkan {customers.length} dari {pagination.total} pelanggan</p>
          <div className="flex items-center gap-2">
            <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft size={15} /> Sebelumnya</button>
            <button type="button" disabled={page >= pagination.last_page || loading} onClick={() => setPage((current) => current + 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">Berikutnya <ChevronRight size={15} /></button>
          </div>
        </div>
      </section>

      {selectedCustomerId && <CustomerDetailModal customerId={selectedCustomerId} onClose={() => setSelectedCustomerId(null)} />}
    </div>
  );
}
