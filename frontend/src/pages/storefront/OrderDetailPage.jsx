import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, Clock3, MapPin, Package, RefreshCw, Truck, X, XCircle } from 'lucide-react';
import api from '../../services/api';

const rupiah = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(Number(value || 0));

const statusMeta = {
  pending: { label: 'Menunggu pembayaran', className: 'bg-amber-50 text-amber-700 ring-amber-200' },
  processing: { label: 'Sedang diproses', className: 'bg-blue-50 text-blue-700 ring-blue-200' },
  shipped: { label: 'Dalam pengiriman', className: 'bg-violet-50 text-violet-700 ring-violet-200' },
  completed: { label: 'Pesanan selesai', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  cancelled: { label: 'Pesanan dibatalkan', className: 'bg-red-50 text-red-700 ring-red-200' },
};

const paymentMeta = {
  unpaid: 'Belum dibayar', paid: 'Sudah dibayar', failed: 'Gagal', refunded: 'Dikembalikan',
};

const dateTime = (value) => value
  ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
  : '-';

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get(`/customer/orders/${orderId}`);
      setOrder(response.data?.data?.order || null);
    } catch (err) {
      setError(err.response?.status === 404
        ? 'Pesanan tidak ditemukan atau Anda tidak memiliki akses ke pesanan ini.'
        : err.response?.data?.message || 'Detail pesanan gagal dimuat.');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => { loadOrder(); }, [loadOrder]);

  const cancelOrder = async () => {
    if (cancelling || order?.order_status !== 'pending') return;

    setCancelling(true);
    setError('');
    setNotice('');
    try {
      const response = await api.post(`/customer/orders/${orderId}/cancel`);
      setNotice(response.data?.message || 'Pesanan berhasil dibatalkan dan stok telah dikembalikan.');
      setShowCancelModal(false);
      await loadOrder();
    } catch (err) {
      const validationErrors = err.response?.data?.errors;
      const firstValidationMessage = validationErrors ? Object.values(validationErrors).flat()[0] : null;
      setError(firstValidationMessage || err.response?.data?.message || 'Pesanan gagal dibatalkan. Silakan coba kembali.');
      setShowCancelModal(false);
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <main className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-slate-500">Memuat detail pesanan...</main>;

  if (error && !order) return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div>
      <Link to="/pesanan" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-700"><ArrowLeft size={16} /> Kembali ke riwayat pesanan</Link>
    </main>
  );

  if (!order) return null;

  const status = statusMeta[order.order_status] || { label: order.order_status || 'Tidak diketahui', className: 'bg-slate-100 text-slate-700 ring-slate-200' };
  const canCancel = order.order_status === 'pending';
  const address = [order.shipping_address, order.shipping_village, order.shipping_district, order.shipping_city, order.shipping_province, order.shipping_postal_code].filter(Boolean).join(', ');

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/pesanan" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-700"><ArrowLeft size={16} /> Kembali ke riwayat pesanan</Link>

      {notice && <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}
      {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">Informasi transaksi</p>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">Detail Pesanan</h1>
          <p className="mt-1 break-all text-sm text-slate-500">{order.order_number}</p>
          <p className="mt-1 text-xs text-slate-500">Dibuat {dateTime(order.created_at)}</p>
        </div>
        <span className={`rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${status.className}`}>{status.label}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-4 flex items-center gap-2 font-bold text-slate-900"><Package size={18} /> Produk yang dipesan</h2>
            <div className="divide-y divide-slate-100">
              {(order.items || []).map((item) => (
                <div key={item.id} className="flex flex-wrap justify-between gap-3 py-4 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800">{item.product_name}</p>
                    <p className="mt-1 text-xs text-slate-500">SKU: {item.sku || '-'} · {item.quantity} unit × {rupiah(item.unit_price)}</p>
                  </div>
                  <p className="font-bold text-slate-900">{rupiah(item.subtotal)}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-4 flex items-center gap-2 font-bold text-slate-900"><MapPin size={18} /> Informasi pengiriman</h2>
            <p className="font-semibold text-slate-800">{order.shipping_recipient}</p>
            <p className="mt-1 text-sm text-slate-600">{order.shipping_phone}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{address || '-'}</p>
            <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
              <div><p className="text-xs text-slate-500">Kurir</p><p className="mt-1 text-sm font-semibold text-slate-800">{order.shipping_courier || 'Belum ditentukan'}</p></div>
              <div><p className="text-xs text-slate-500">Layanan</p><p className="mt-1 text-sm font-semibold text-slate-800">{order.shipping_service || '-'}</p></div>
              <div className="sm:col-span-2"><p className="text-xs text-slate-500">Nomor resi</p><p className="mt-1 text-sm font-semibold text-slate-800">{order.tracking_number || 'Belum tersedia'}</p></div>
            </div>
          </section>

          {order.customer_note && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="mb-2 font-bold text-slate-900">Catatan pesanan</h2>
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-600">{order.customer_note}</p>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-4 font-bold text-slate-900">Ringkasan pembayaran</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-3"><span className="text-slate-500">Subtotal</span><span className="font-medium">{rupiah(order.subtotal)}</span></div>
              <div className="flex justify-between gap-3"><span className="text-slate-500">Ongkos kirim</span><span className="font-medium">{rupiah(order.shipping_cost)}</span></div>
              <div className="flex justify-between gap-3"><span className="text-slate-500">Diskon</span><span className="font-medium">{rupiah(order.discount_amount)}</span></div>
              <div className="border-t border-slate-100 pt-3 flex justify-between gap-3"><span className="font-bold text-slate-900">Total</span><span className="font-extrabold text-blue-700">{rupiah(order.total_amount)}</span></div>
            </div>
            <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm">
              <p className="text-xs text-slate-500">Metode pembayaran</p><p className="mt-1 font-semibold text-slate-800">{order.payment_method || '-'}</p>
              <p className="mt-3 text-xs text-slate-500">Status pembayaran</p><p className="mt-1 font-semibold text-slate-800">{paymentMeta[order.payment_status] || order.payment_status || '-'}</p>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-4 font-bold text-slate-900">Perjalanan pesanan</h2>
            <div className="space-y-4">
              {(order.status_histories || []).map((history) => (
                <div key={history.id} className="flex gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700"><Clock3 size={16} /></span>
                  <div className="min-w-0"><p className="text-sm font-semibold text-slate-800">{statusMeta[history.to_status]?.label || history.to_status}</p><p className="mt-0.5 text-xs text-slate-500">{dateTime(history.created_at)}</p>{history.note && <p className="mt-1 text-xs leading-5 text-slate-500">{history.note}</p>}</div>
                </div>
              ))}
              {order.order_status === 'shipped' && order.tracking_number && <div className="flex gap-3"><span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-violet-50 text-violet-700"><Truck size={16}/></span><div><p className="text-sm font-semibold">Nomor resi tersedia</p><p className="text-xs text-slate-500">{order.tracking_number}</p></div></div>}
              {order.order_status === 'completed' && <CheckCircle2 className="text-emerald-600" size={20} />}
              {order.order_status === 'cancelled' && <XCircle className="text-red-600" size={20} />}
            </div>
          </section>

          {canCancel && (
            <section className="rounded-2xl border border-red-200 bg-red-50 p-5">
              <h2 className="font-bold text-red-800">Batalkan pesanan?</h2>
              <p className="mt-1 text-sm leading-5 text-red-700">Pembatalan hanya tersedia selama pesanan berstatus pending. Stok yang sudah direservasi akan dikembalikan setelah pembatalan berhasil.</p>
              <button type="button" onClick={() => setShowCancelModal(true)} disabled={cancelling} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-3 text-sm font-bold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50">
                <XCircle size={16}/> Batalkan Pesanan
              </button>
            </section>
          )}
        </aside>
      </div>

      {showCancelModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 px-4 py-6 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !cancelling) setShowCancelModal(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-order-title"
            aria-describedby="cancel-order-description"
            className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7"
          >
            <button
              type="button"
              aria-label="Tutup dialog"
              onClick={() => setShowCancelModal(false)}
              disabled={cancelling}
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X size={18}/>
            </button>

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600 ring-8 ring-red-50/70">
              <AlertTriangle size={27} strokeWidth={1.8}/>
            </div>

            <div className="mt-5 text-center">
              <h2 id="cancel-order-title" className="text-xl font-extrabold tracking-tight text-slate-900">Batalkan Pesanan?</h2>
              <p id="cancel-order-description" className="mt-2 text-sm leading-6 text-slate-500">Apakah Anda yakin ingin membatalkan pesanan ini? Tindakan ini tidak dapat dibatalkan.</p>
            </div>

            <div className="mt-5 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-start justify-between gap-3 text-sm">
                <span className="text-slate-500">Nomor pesanan</span>
                <span className="max-w-[65%] break-all text-right font-bold text-slate-800">{order.order_number}</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-slate-500">Total pesanan</span>
                <span className="font-bold text-slate-900">{rupiah(order.total_amount)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-slate-500">Status saat ini</span>
                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">Pending</span>
              </div>
            </div>

            <div className="mt-4 flex gap-3 rounded-xl border border-orange-200 bg-orange-50 p-3.5">
              <span className="mt-0.5 shrink-0 text-orange-600"><Package size={18}/></span>
              <p className="text-xs leading-5 text-orange-900">Stok produk yang telah direservasi akan dikembalikan setelah pembatalan berhasil. Pesanan yang sudah dibatalkan tidak dapat dipulihkan.</p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                disabled={cancelling}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={cancelOrder}
                disabled={cancelling}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {cancelling ? <RefreshCw size={16} className="animate-spin"/> : <XCircle size={16}/>}
                {cancelling ? 'Memproses...' : 'Ya, Batalkan'}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
