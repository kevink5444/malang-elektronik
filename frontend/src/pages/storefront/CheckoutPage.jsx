import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ClipboardList, LoaderCircle, MapPin, ShoppingBag } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';

const rupiah = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(Number(value || 0));

const initialForm = (user) => ({
  customer_phone: '',
  shipping_recipient: user?.name || '',
  shipping_phone: '',
  shipping_address: '',
  shipping_village: '',
  shipping_district: '',
  shipping_city: '',
  shipping_province: '',
  shipping_postal_code: '',
  customer_note: '',
  payment_method: 'transfer_manual',
});

function Field({ label, name, value, onChange, required = false, placeholder = '', type = 'text', ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}{required && <span className="ml-1 text-red-500">*</span>}
      </span>
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        required={required}
        placeholder={placeholder}
        {...props}
        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
      />
    </label>
  );
}

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, itemCount, subtotal, clearCart } = useCart();
  const [form, setForm] = useState(() => initialForm(user));
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [createdOrder, setCreatedOrder] = useState(null);

  const orderItems = useMemo(() => items.map((item) => ({
    product_id: item.product_id,
    quantity: item.quantity,
  })), [items]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setGeneralError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!items.length || submitting) return;

    setSubmitting(true);
    setErrors({});
    setGeneralError('');

    try {
      const response = await api.post('/customer/orders', {
        ...form,
        items: orderItems,
      });

      const order = response.data?.data?.order;
      if (!order) {
        throw new Error('Pesanan berhasil dikirim, tetapi data respons tidak lengkap. Periksa daftar pesanan sebelum mencoba kembali.');
      }

      setCreatedOrder(order);
      clearCart();
    } catch (error) {
      const status = error.response?.status;
      const validationErrors = error.response?.data?.errors;

      if (status === 422 && validationErrors) {
        setErrors(Object.fromEntries(
          Object.entries(validationErrors).map(([key, messages]) => [key, messages?.[0] || 'Periksa kembali isian ini.']),
        ));
        setGeneralError(error.response?.data?.message || 'Periksa kembali data checkout dan ketersediaan stok.');
      } else if (status === 401 || status === 419) {
        setGeneralError('Sesi login berakhir. Silakan login kembali sebelum membuat pesanan.');
      } else {
        setGeneralError(error.response?.data?.message || error.message || 'Pesanan belum berhasil dibuat. Silakan coba kembali.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <main className="mx-auto flex min-h-[65vh] max-w-3xl items-center justify-center px-4 py-12">
        <section className="w-full rounded-3xl border border-emerald-100 bg-white p-7 text-center shadow-sm sm:p-10">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 size={34} /></span>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Checkout berhasil</p>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">Pesanan Anda berhasil dibuat</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">Pesanan telah tercatat. Stok produk sudah direservasi oleh sistem. Simpan nomor pesanan berikut untuk referensi.</p>
          <div className="mx-auto mt-6 max-w-md rounded-2xl bg-slate-50 p-5">
            <p className="text-xs font-semibold text-slate-500">Nomor pesanan</p>
            <p className="mt-1 break-all text-lg font-extrabold text-blue-700">{createdOrder.order_number}</p>
            <div className="mt-4 flex justify-between border-t border-slate-200 pt-3 text-sm"><span className="text-slate-500">Total pesanan</span><strong className="text-slate-900">{rupiah(createdOrder.total_amount)}</strong></div>
            <div className="mt-2 flex justify-between text-sm"><span className="text-slate-500">Status</span><strong className="capitalize text-amber-600">{createdOrder.order_status || 'pending'}</strong></div>
          </div>
          <p className="mt-4 text-xs leading-5 text-slate-500">Pembayaran belum diproses otomatis. Ikuti instruksi pembayaran dari pihak toko.</p>
          <Link to="/" className="mt-6 inline-flex items-center justify-center rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white hover:bg-blue-800">Kembali ke toko</Link>
        </section>
      </main>
    );
  }

  if (!items.length) {
    return (
      <main className="mx-auto flex min-h-[55vh] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center">
        <ShoppingBag size={38} className="text-slate-400" />
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Keranjang Anda kosong</h1>
        <p className="mt-2 text-sm text-slate-500">Tambahkan produk terlebih dahulu sebelum melakukan checkout.</p>
        <Link to="/" className="mt-6 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white">Kembali ke katalog</Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/keranjang" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-700"><ArrowLeft size={16} /> Kembali ke keranjang</Link>
      <div className="mt-5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Selesaikan belanja</p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900">Checkout</h1>
        <p className="mt-1 text-sm text-slate-500">Lengkapi informasi kontak dan alamat pengiriman Anda.</p>
      </div>

      {generalError && <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{generalError}</div>}

      <form onSubmit={handleSubmit} className="mt-7 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-blue-50 p-2 text-blue-700"><ClipboardList size={20} /></span><div><h2 className="font-extrabold text-slate-900">Informasi kontak</h2><p className="text-xs text-slate-500">Nomor yang dapat dihubungi terkait pesanan.</p></div></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nama akun" name="account_name" value={user?.name || ''} onChange={() => {}} disabled />
              <Field label="Email akun" name="account_email" value={user?.email || ''} onChange={() => {}} disabled />
              <Field label="Nomor telepon Customer" name="customer_phone" value={form.customer_phone} onChange={handleChange} required placeholder="Contoh: 081234567890" type="tel" />
              {errors.customer_phone && <p className="-mt-3 text-xs text-red-600 sm:col-span-2">{errors.customer_phone}</p>}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-blue-50 p-2 text-blue-700"><MapPin size={20} /></span><div><h2 className="font-extrabold text-slate-900">Alamat pengiriman</h2><p className="text-xs text-slate-500">Pastikan alamat dan nomor penerima benar.</p></div></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><Field label="Nama penerima" name="shipping_recipient" value={form.shipping_recipient} onChange={handleChange} required placeholder="Nama lengkap penerima" /></div>
              {errors.shipping_recipient && <p className="-mt-3 text-xs text-red-600 sm:col-span-2">{errors.shipping_recipient}</p>}
              <Field label="Nomor telepon penerima" name="shipping_phone" value={form.shipping_phone} onChange={handleChange} required placeholder="Nomor telepon aktif" type="tel" />
              {errors.shipping_phone && <p className="-mt-3 text-xs text-red-600">{errors.shipping_phone}</p>}
              <div className="sm:col-span-2"><Field label="Alamat lengkap" name="shipping_address" value={form.shipping_address} onChange={handleChange} required placeholder="Nama jalan, nomor rumah, RT/RW, patokan" /></div>
              {errors.shipping_address && <p className="-mt-3 text-xs text-red-600 sm:col-span-2">{errors.shipping_address}</p>}
              <Field label="Desa / Kelurahan" name="shipping_village" value={form.shipping_village} onChange={handleChange} placeholder="Desa atau kelurahan" />
              <Field label="Kecamatan" name="shipping_district" value={form.shipping_district} onChange={handleChange} placeholder="Kecamatan" />
              <Field label="Kota / Kabupaten" name="shipping_city" value={form.shipping_city} onChange={handleChange} required placeholder="Kota atau kabupaten" />
              {errors.shipping_city && <p className="-mt-3 text-xs text-red-600">{errors.shipping_city}</p>}
              <Field label="Provinsi" name="shipping_province" value={form.shipping_province} onChange={handleChange} required placeholder="Provinsi" />
              {errors.shipping_province && <p className="-mt-3 text-xs text-red-600">{errors.shipping_province}</p>}
              <Field label="Kode pos" name="shipping_postal_code" value={form.shipping_postal_code} onChange={handleChange} placeholder="Kode pos" />
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="font-extrabold text-slate-900">Pembayaran dan catatan</h2>
            <label className="mt-4 block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Metode pembayaran</span><select name="payment_method" value={form.payment_method} onChange={handleChange} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"><option value="transfer_manual">Transfer manual</option></select></label>
            <p className="mt-2 text-xs leading-5 text-slate-500">Payment gateway belum terintegrasi. Status pembayaran akan dikelola secara manual oleh Admin.</p>
            <label className="mt-4 block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">Catatan pesanan (opsional)</span><textarea name="customer_note" value={form.customer_note} onChange={handleChange} rows={3} maxLength={2000} placeholder="Catatan tambahan untuk toko atau kurir..." className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100" /></label>
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-extrabold text-slate-900">Ringkasan pesanan</h2>
          <div className="mt-4 space-y-3">{items.map((item) => <div key={item.product_id} className="flex gap-3"><div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-50">{item.image_url && <img src={item.image_url} alt={item.name} className="h-full w-full object-contain" />}</div><div className="min-w-0 flex-1"><p className="line-clamp-2 text-sm font-semibold text-slate-800">{item.name}</p><p className="mt-1 text-xs text-slate-500">{item.quantity} × {rupiah(item.price)}</p></div><strong className="whitespace-nowrap text-xs text-slate-800">{rupiah(item.price * item.quantity)}</strong></div>)}</div>
          <div className="mt-5 space-y-3 border-t border-slate-200 pt-4 text-sm"><div className="flex justify-between text-slate-500"><span>Total barang</span><span>{itemCount}</span></div><div className="flex justify-between text-slate-500"><span>Subtotal</span><span>{rupiah(subtotal)}</span></div><div className="flex justify-between text-slate-500"><span>Ongkos kirim</span><span>Rp0</span></div><div className="flex justify-between border-t border-slate-200 pt-3 font-extrabold text-slate-900"><span>Total sementara</span><span className="text-blue-700">{rupiah(subtotal)}</span></div></div>
          <button type="submit" disabled={submitting || !items.length} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">{submitting ? <><LoaderCircle size={17} className="animate-spin" /> Memproses pesanan...</> : 'Buat Pesanan'}</button>
          <p className="mt-3 text-xs leading-5 text-slate-400">Stok dan harga akan diperiksa ulang oleh server. Stok baru dikurangi setelah pesanan berhasil dibuat.</p>
        </aside>
      </form>
    </main>
  );
}
