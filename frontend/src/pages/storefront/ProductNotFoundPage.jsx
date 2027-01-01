import { Link } from 'react-router-dom';
import { ArrowLeft, SearchX } from 'lucide-react';

export default function ProductNotFoundPage() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 py-16">
      <section className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm sm:px-12">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><SearchX size={38} strokeWidth={1.7} /></div>
        <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-blue-700">MalangElektronik.com</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Produk Tidak Ditemukan</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-slate-600">Maaf, produk yang Anda cari tidak tersedia. Produk mungkin telah dihapus, dinonaktifkan, atau alamat halaman sudah berubah.</p>
        <Link to="/" className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"><ArrowLeft size={16} /> Kembali ke Katalog</Link>
      </section>
    </main>
  );
}
