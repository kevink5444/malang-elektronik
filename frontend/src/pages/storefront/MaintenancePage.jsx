import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Clock3, RefreshCw, Wrench } from 'lucide-react';

export default function MaintenancePage() {
  const [params] = useSearchParams();
  const productName = params.get('product');

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 py-16">
      <section className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm sm:px-12">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-blue-50 text-blue-700"><Wrench size={36} strokeWidth={1.8} /></div>
        <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-blue-700">MalangElektronik.com</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Produk Sedang Diperbarui</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-slate-600">Tim kami sedang melakukan pembaruan informasi produk agar detail yang ditampilkan tetap akurat. Halaman ini akan tersedia kembali setelah proses selesai.</p>
        {productName && <p className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700">{productName}</p>}
        <div className="mt-7 flex items-center justify-center gap-2 text-xs text-slate-400"><Clock3 size={15} /> Silakan coba kembali beberapa saat lagi.</div>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={() => window.location.reload()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"><RefreshCw size={16} /> Coba Lagi</button>
          <Link to="/" className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"><ArrowLeft size={16} /> Kembali ke Katalog</Link>
        </div>
      </section>
    </main>
  );
}
