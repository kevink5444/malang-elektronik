import { Link } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';

const rupiah = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value || 0));

export default function CartPage() {
  const { items, itemCount, subtotal, updateQuantity, removeItem, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <section className="mx-auto flex min-h-[55vh] max-w-7xl flex-col items-center justify-center px-4 py-16 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-50 text-blue-700"><ShoppingBag size={34} /></span>
        <h1 className="mt-5 text-2xl font-extrabold text-slate-900">Keranjang masih kosong</h1>
        <p className="mt-2 max-w-md text-sm text-slate-500">Pilih produk yang Anda butuhkan dan tambahkan ke keranjang belanja.</p>
        <Link to="/" className="mt-6 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white hover:bg-blue-800">Jelajahi Produk</Link>
      </section>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-700"><ArrowLeft size={16} /> Lanjutkan belanja</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Belanja Anda</p><h1 className="mt-1 text-2xl font-extrabold text-slate-900">Keranjang Belanja</h1><p className="mt-1 text-sm text-slate-500">{itemCount} barang dipilih</p></div>
        <button type="button" onClick={clearCart} className="text-sm font-semibold text-red-600 hover:text-red-700">Kosongkan keranjang</button>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {items.map((item) => (
            <article key={item.product_id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <Link to={`/produk/${item.slug}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                {item.image_url ? <img src={item.image_url} alt={item.name} className="h-full w-full object-contain" /> : <div className="flex h-full items-center justify-center text-xs text-slate-400">Tanpa gambar</div>}
              </Link>
              <div className="min-w-0 flex-1"><Link to={`/produk/${item.slug}`} className="font-bold text-slate-800 hover:text-blue-700">{item.name}</Link><p className="mt-1 text-sm text-slate-500">{rupiah(item.price)}</p><p className="mt-1 text-xs text-slate-400">Stok tercatat saat ditambahkan: {item.stock}</p></div>
              <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                <div className="flex items-center rounded-lg border border-slate-200">
                  <button type="button" aria-label={`Kurangi jumlah ${item.name}`} disabled={item.quantity <= 1} onClick={() => updateQuantity(item.product_id, item.quantity - 1)} className="p-2 text-slate-600 hover:text-blue-700 disabled:opacity-30"><Minus size={15} /></button>
                  <span className="min-w-8 text-center text-sm font-semibold">{item.quantity}</span>
                  <button type="button" aria-label={`Tambah jumlah ${item.name}`} disabled={item.quantity >= item.stock} onClick={() => updateQuantity(item.product_id, item.quantity + 1)} className="p-2 text-slate-600 hover:text-blue-700 disabled:opacity-30"><Plus size={15} /></button>
                </div>
                <div className="flex items-center gap-3"><strong className="text-sm text-slate-900">{rupiah(item.price * item.quantity)}</strong><button type="button" aria-label={`Hapus ${item.name}`} onClick={() => removeItem(item.product_id)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button></div>
              </div>
            </article>
          ))}
        </section>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-extrabold text-slate-900">Ringkasan Belanja</h2>
          <div className="mt-5 flex justify-between text-sm text-slate-500"><span>Total barang</span><span>{itemCount}</span></div>
          <div className="mt-3 flex justify-between text-sm text-slate-500"><span>Subtotal</span><span>{rupiah(subtotal)}</span></div>
          <div className="mt-4 border-t border-slate-200 pt-4"><div className="flex justify-between gap-3"><span className="font-bold text-slate-900">Total sementara</span><strong className="text-lg text-blue-700">{rupiah(subtotal)}</strong></div></div>
          <Link to="/checkout" className="mt-6 block w-full rounded-xl bg-blue-700 px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-blue-800">Lanjut ke Checkout</Link>
          <p className="mt-3 text-xs leading-5 text-slate-400">Harga dan ketersediaan stok akan divalidasi kembali oleh server saat checkout. Ongkos kirim belum dihitung.</p>
        </aside>
      </div>
    </main>
  );
}
