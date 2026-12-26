import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  LoaderCircle,
  Package,
  RefreshCw,
  Search,
  Truck,
  X,
  CreditCard,
  MapPin,
  UserRound,
  Save,
} from 'lucide-react';

import api from '../../services/api';

const INITIAL_PAGINATION = {
  current_page: 1,
  last_page: 1,
  per_page: 10,
  total: 0,
};

const STATUS_LABELS = {
  pending: 'Pending',
  processing: 'Diproses',
  shipped: 'Dikirim',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

const PAYMENT_LABELS = {
  unpaid: 'Belum dibayar',
  paid: 'Sudah dibayar',
  refunded: 'Dikembalikan',
};

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatDate(value, withTime = true) {
  if (!value) return '-';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date);
}

function getErrorMessage(error) {
  const errors = error.response?.data?.errors;
  if (errors) return Object.values(errors).flat().join(' ');
  return error.response?.data?.message || 'Terjadi kesalahan. Silakan coba kembali.';
}

function StatusBadge({ status, payment = false }) {
  const palette = payment
    ? {
        unpaid: 'bg-amber-50 text-amber-700 ring-amber-200',
        paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
        refunded: 'bg-slate-100 text-slate-600 ring-slate-200',
      }
    : {
        pending: 'bg-amber-50 text-amber-700 ring-amber-200',
        processing: 'bg-blue-50 text-blue-700 ring-blue-200',
        shipped: 'bg-violet-50 text-violet-700 ring-violet-200',
        completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
        cancelled: 'bg-red-50 text-red-700 ring-red-200',
      };

  const label = payment ? PAYMENT_LABELS[status] : STATUS_LABELS[status];

  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${palette[status] || 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
      {label || status || '-'}
    </span>
  );
}

function Field({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-slate-800">{value || '-'}</p>
    </div>
  );
}

function Modal({ title, onClose, children, wide = false }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-5">
      <section className={`my-auto flex max-h-[94vh] w-full ${wide ? 'max-w-5xl' : 'max-w-2xl'} flex-col overflow-hidden rounded-2xl bg-white shadow-2xl`}>
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Tutup">
            <X size={19} />
          </button>
        </header>
        <div className="overflow-y-auto p-5 sm:p-6">{children}</div>
      </section>
    </div>
  );
}

function OrderDetail({ order }) {
  const address = [
    order.shipping_address,
    order.shipping_village,
    order.shipping_district,
    order.shipping_city,
    order.shipping_province,
    order.shipping_postal_code,
  ].filter(Boolean).join(', ');

  return (
    <div className="space-y-5">
      <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
        <Field label="Nomor pesanan" value={order.order_number} />
        <Field label="Tanggal pesanan" value={formatDate(order.created_at)} />
        <div>
          <p className="text-xs text-slate-500">Status pesanan</p>
          <div className="mt-1"><StatusBadge status={order.order_status} /></div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-5">
          <section className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-800"><UserRound size={17} /> Informasi pelanggan</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nama" value={order.customer_name} />
              <Field label="Email" value={order.customer_email} />
              <Field label="Telepon" value={order.customer_phone} />
              <Field label="User ID" value={order.user_id} />
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-800"><MapPin size={17} /> Informasi pengiriman</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Penerima" value={order.shipping_recipient} />
              <Field label="Telepon penerima" value={order.shipping_phone} />
              <div className="sm:col-span-2"><Field label="Alamat" value={address} /></div>
              <Field label="Kurir" value={order.shipping_courier} />
              <Field label="Layanan" value={order.shipping_service} />
              <Field label="Nomor resi" value={order.tracking_number} />
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-800"><Package size={17} /> Produk dipesan</h3>
            <div className="divide-y divide-slate-100">
              {(order.items || []).map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800">{item.product_name}</p>
                    <p className="mt-1 text-xs text-slate-500">SKU: {item.sku || '-'} · {item.quantity} unit × {formatRupiah(item.unit_price)}</p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold text-slate-800">{formatRupiah(item.subtotal)}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-5">
          <section className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-800"><CreditCard size={17} /> Ringkasan pembayaran</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between gap-3"><span className="text-slate-500">Subtotal</span><span>{formatRupiah(order.subtotal)}</span></div>
              <div className="flex justify-between gap-3"><span className="text-slate-500">Ongkos kirim</span><span>{formatRupiah(order.shipping_cost)}</span></div>
              <div className="flex justify-between gap-3"><span className="text-slate-500">Diskon</span><span>{formatRupiah(order.discount_amount)}</span></div>
              <div className="flex justify-between gap-3 border-t border-slate-100 pt-3 font-bold"><span>Total</span><span className="text-blue-700">{formatRupiah(order.total_amount)}</span></div>
            </div>
            <div className="mt-4 rounded-lg bg-slate-50 p-3">
              <Field label="Metode pembayaran" value={order.payment_method} />
              <div className="mt-3"><p className="text-xs text-slate-500">Status pembayaran</p><div className="mt-1"><StatusBadge status={order.payment_status} payment /></div></div>
              <div className="mt-3"><Field label="Referensi pembayaran" value={order.payment_reference} /></div>
              <div className="mt-3"><Field label="Dibayar pada" value={formatDate(order.paid_at)} /></div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-3 font-semibold text-slate-800">Catatan</h3>
            <Field label="Catatan Customer" value={order.customer_note} />
            <div className="mt-3"><Field label="Catatan Admin" value={order.admin_note} /></div>
          </section>

          <section className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-3 font-semibold text-slate-800">Riwayat status</h3>
            <div className="space-y-3">
              {(order.status_histories || []).map((history) => (
                <div key={history.id} className="border-l-2 border-blue-200 pl-3">
                  <p className="text-sm font-semibold text-slate-800">{STATUS_LABELS[history.to_status] || history.to_status}</p>
                  <p className="text-xs text-slate-500">{history.from_status ? `${STATUS_LABELS[history.from_status] || history.from_status} → ` : ''}{formatDate(history.created_at)}</p>
                  {history.note && <p className="mt-1 text-xs leading-5 text-slate-600">{history.note}</p>}
                  {history.changed_by?.name && <p className="mt-1 text-[11px] text-slate-400">Oleh {history.changed_by.name}</p>}
                </div>
              ))}
              {!order.status_histories?.length && <p className="text-sm text-slate-500">Belum ada riwayat status.</p>}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(INITIAL_PAGINATION);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, per_page: 10 };
      if (search) params.search = search;
      if (orderStatus) params.order_status = orderStatus;
      if (paymentStatus) params.payment_status = paymentStatus;

      const response = await api.get('/admin/orders', { params });
      const result = response.data?.data || {};
      setOrders(result.orders || []);
      setPagination(result.pagination || INITIAL_PAGINATION);
    } catch (requestError) {
      setOrders([]);
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [page, search, orderStatus, paymentStatus]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const openDetail = async (order) => {
    setDetailLoading(true);
    setFormError('');
    try {
      const response = await api.get(`/admin/orders/${order.id}`);
      setSelectedOrder(response.data?.data?.order || null);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setDetailLoading(false);
    }
  };

  const openEdit = (order) => {
    setEditingOrder(order);
    setForm({
      order_status: order.order_status || 'pending',
      payment_status: order.payment_status || 'unpaid',
      payment_reference: order.payment_reference || '',
      shipping_courier: order.shipping_courier || '',
      shipping_service: order.shipping_service || '',
      tracking_number: order.tracking_number || '',
      admin_note: order.admin_note || '',
      status_note: '',
    });
    setFormError('');
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!editingOrder || saving) return;

    setSaving(true);
    setFormError('');
    setNotice('');

    try {
      const response = await api.put(`/admin/orders/${editingOrder.id}`, {
        ...form,
        payment_reference: form.payment_reference.trim() || null,
        shipping_courier: form.shipping_courier.trim() || null,
        shipping_service: form.shipping_service.trim() || null,
        tracking_number: form.tracking_number.trim() || null,
        admin_note: form.admin_note.trim() || null,
        status_note: form.status_note.trim() || null,
      });

      const updated = response.data?.data?.order;
      setEditingOrder(null);
      setForm(null);
      setNotice('Pesanan berhasil diperbarui.');
      await loadOrders();

      if (updated) {
        setSelectedOrder(updated);
      } else {
        setSelectedOrder(null);
      }
    } catch (requestError) {
      setFormError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const submitSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold tracking-wide text-blue-600">MANAJEMEN TOKO</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Pesanan</h1>
          <p className="mt-2 text-sm text-slate-500">Kelola transaksi, pembayaran, dan pengiriman pelanggan.</p>
        </div>
        <button type="button" onClick={loadOrders} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60">
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Perbarui
        </button>
      </section>

      {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
      {error && <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><AlertCircle size={17} className="mt-0.5 shrink-0" />{error}</div>}

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Pesanan pada halaman ini</p><p className="mt-1 text-2xl font-bold text-slate-900">{orders.length}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Total hasil filter</p><p className="mt-1 text-2xl font-bold text-slate-900">{pagination.total}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Halaman</p><p className="mt-1 text-2xl font-bold text-slate-900">{pagination.current_page} <span className="text-sm font-medium text-slate-400">/ {pagination.last_page}</span></p></div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <form onSubmit={submitSearch} className="grid gap-3 lg:grid-cols-[minmax(220px,1fr)_190px_190px_auto]">
          <div className="relative">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Cari nomor, nama, telepon..." className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </div>
          <select value={orderStatus} onChange={(event) => { setOrderStatus(event.target.value); setPage(1); }} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500">
            <option value="">Semua status pesanan</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select value={paymentStatus} onChange={(event) => { setPaymentStatus(event.target.value); setPage(1); }} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500">
            <option value="">Semua pembayaran</option>
            {Object.entries(PAYMENT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"><Search size={16} /> Cari</button>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-800">Daftar transaksi</h2>
          <span className="text-xs text-slate-500">{pagination.total} pesanan</span>
        </div>
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin" /> Memuat pesanan...</div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center"><ClipboardList size={32} className="mx-auto text-slate-300" /><p className="mt-3 font-medium text-slate-700">Pesanan tidak ditemukan</p><p className="mt-1 text-sm text-slate-500">Coba ubah kata kunci atau filter.</p></div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr><th className="px-5 py-3 font-semibold">Pesanan</th><th className="px-5 py-3 font-semibold">Customer</th><th className="px-5 py-3 font-semibold">Tanggal</th><th className="px-5 py-3 font-semibold">Total</th><th className="px-5 py-3 font-semibold">Status</th><th className="px-5 py-3 font-semibold">Pembayaran</th><th className="px-5 py-3 text-right font-semibold">Aksi</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4"><p className="font-semibold text-slate-800">{order.order_number}</p><p className="mt-1 text-xs text-slate-500">{order.items_count || 0} item</p></td>
                      <td className="px-5 py-4"><p className="font-medium text-slate-800">{order.customer_name}</p><p className="mt-1 text-xs text-slate-500">{order.customer_phone}</p></td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">{formatDate(order.created_at)}</td>
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-800">{formatRupiah(order.total_amount)}</td>
                      <td className="px-5 py-4"><StatusBadge status={order.order_status} /></td>
                      <td className="px-5 py-4"><StatusBadge status={order.payment_status} payment /></td>
                      <td className="px-5 py-4 text-right"><button type="button" onClick={() => openDetail(order)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"><Eye size={14} /> Detail</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
              <p className="text-xs text-slate-500">Menampilkan {orders.length} dari {pagination.total} pesanan</p>
              <div className="flex items-center gap-2">
                <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"><ChevronLeft size={17} /></button>
                <span className="text-xs text-slate-600">Halaman {pagination.current_page} dari {pagination.last_page}</span>
                <button type="button" disabled={page >= pagination.last_page || loading} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"><ChevronRight size={17} /></button>
              </div>
            </div>
          </>
        )}
      </section>

      {detailLoading && !selectedOrder && <Modal title="Memuat detail pesanan" onClose={() => setDetailLoading(false)}><div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin" /> Memuat detail...</div></Modal>}

      {selectedOrder && (
        <Modal title="Detail Pesanan" onClose={() => { setSelectedOrder(null); setEditingOrder(null); }} wide>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-sm font-bold text-slate-900">{selectedOrder.order_number}</p><p className="mt-1 text-xs text-slate-500">Dibuat {formatDate(selectedOrder.created_at)}</p></div>
            <div className="flex flex-wrap gap-2"><StatusBadge status={selectedOrder.order_status} /><StatusBadge status={selectedOrder.payment_status} payment /></div>
          </div>
          <OrderDetail order={selectedOrder} />
          <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
            <button type="button" onClick={() => openEdit(selectedOrder)} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"><Save size={16} /> Kelola Pesanan</button>
          </div>
        </Modal>
      )}

      {editingOrder && form && (
        <Modal title="Kelola Pesanan" onClose={() => { if (!saving) { setEditingOrder(null); setForm(null); } }}>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Nomor pesanan</p><p className="mt-1 text-sm font-bold text-slate-800">{editingOrder.order_number}</p></div>
            {formError && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{formError}</div>}
            <div><label className="mb-1.5 block text-xs font-semibold text-slate-600">Status pesanan</label><select name="order_status" value={form.order_status} onChange={updateForm} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"><option value="pending">Pending</option><option value="processing">Diproses</option><option value="shipped">Dikirim</option><option value="completed">Selesai</option><option value="cancelled">Dibatalkan</option></select></div>
            <div><label className="mb-1.5 block text-xs font-semibold text-slate-600">Status pembayaran</label><select name="payment_status" value={form.payment_status} onChange={updateForm} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"><option value="unpaid">Belum dibayar</option><option value="paid">Sudah dibayar</option><option value="refunded">Dikembalikan (Refund)</option></select></div>
            <div><label className="mb-1.5 block text-xs font-semibold text-slate-600">Referensi pembayaran</label><input name="payment_reference" value={form.payment_reference} onChange={updateForm} placeholder="Nomor referensi transfer (opsional)" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="mb-1.5 block text-xs font-semibold text-slate-600">Kurir</label><input name="shipping_courier" value={form.shipping_courier} onChange={updateForm} placeholder="Contoh: JNE" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></div>
              <div><label className="mb-1.5 block text-xs font-semibold text-slate-600">Layanan</label><input name="shipping_service" value={form.shipping_service} onChange={updateForm} placeholder="Contoh: REG" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></div>
            </div>
            <div><label className="mb-1.5 block text-xs font-semibold text-slate-600">Nomor resi</label><input name="tracking_number" value={form.tracking_number} onChange={updateForm} placeholder="Masukkan nomor resi" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" /></div>
            <div><label className="mb-1.5 block text-xs font-semibold text-slate-600">Catatan Admin</label><textarea name="admin_note" value={form.admin_note} onChange={updateForm} rows={3} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" placeholder="Catatan internal untuk pesanan..." /></div>
            <div><label className="mb-1.5 block text-xs font-semibold text-slate-600">Catatan perubahan status</label><textarea name="status_note" value={form.status_note} onChange={updateForm} rows={2} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" placeholder="Opsional, dicatat jika status berubah..." /></div>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button type="button" disabled={saving} onClick={() => { setEditingOrder(null); setForm(null); }} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">Batal</button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{saving ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
