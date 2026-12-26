import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Headphones, ShieldCheck, Truck } from 'lucide-react';
import api from '../../services/api';
import ProductGrid from '../../components/storefront/ProductGrid';

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') || '';
  const categoryId = searchParams.get('category_id') || '';
  const sort = searchParams.get('sort') || 'latest';
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categoryError, setCategoryError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/storefront/categories')
      .then((response) => { if (active) setCategories(response.data.data.categories || []); })
      .catch(() => { if (active) setCategoryError('Kategori belum dapat dimuat.'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.get('/storefront/products', { params: { search: search || undefined, category_id: categoryId || undefined, sort, page, per_page: 12 } })
      .then((response) => {
        if (!active) return;
        setProducts(response.data.data.products || []);
        setPagination(response.data.data.pagination || { current_page: 1, last_page: 1, total: 0 });
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.response?.data?.message || 'Katalog produk gagal dimuat. Periksa koneksi ke server.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search, categoryId, sort, page]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    setPage(1);
    next.delete('page');
    setSearchParams(next);
  };

  const changePage = (nextPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 360, behavior: 'smooth' });
  };

  return (
    <>
      <section className="bg-slate-950">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-14 sm:px-6 md:grid-cols-[1.2fr_0.8fr] md:py-20 lg:px-8">
          <div>
            <span className="inline-flex rounded-full border border-blue-400/30 bg-blue-400/10 px-3 py-1 text-xs font-semibold text-blue-300">Belanja Elektronik Lebih Mudah</span>
            <h1 className="mt-5 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">Temukan Elektronik Berkualitas untuk Kebutuhan Anda</h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">Jelajahi pilihan produk elektronik, bandingkan harga, dan temukan produk yang sesuai dengan kebutuhan Anda.</p>
            <a href="#katalog" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-500">Jelajahi Produk <ArrowRight size={17} /></a>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5"><ShieldCheck className="text-blue-400" size={27} /><p className="mt-4 text-sm font-semibold text-white">Belanja nyaman</p><p className="mt-1 text-xs leading-5 text-slate-400">Informasi produk tersedia dengan jelas.</p></div>
            <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-5"><Truck className="text-blue-400" size={27} /><p className="mt-4 text-sm font-semibold text-white">Informasi pengiriman</p><p className="mt-1 text-xs leading-5 text-slate-400">Detail pengiriman pada proses pesanan.</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5"><BadgeCheck className="text-blue-400" size={27} /><p className="mt-4 text-sm font-semibold text-white">Pilihan produk</p><p className="mt-1 text-xs leading-5 text-slate-400">Katalog diperbarui dari data toko.</p></div>
            <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-5"><Headphones className="text-blue-400" size={27} /><p className="mt-4 text-sm font-semibold text-white">Layanan pelanggan</p><p className="mt-1 text-xs leading-5 text-slate-400">Kelola pesanan melalui akun Anda.</p></div>
          </div>
        </div>
      </section>

      <section id="katalog" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Katalog toko</p><h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">Produk Elektronik</h2><p className="mt-1 text-sm text-slate-500">{pagination.total} produk tersedia</p></div>
          <select value={sort} onChange={(event) => updateFilter('sort', event.target.value === 'latest' ? '' : event.target.value)} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500"><option value="latest">Terbaru</option><option value="price_asc">Harga terendah</option><option value="price_desc">Harga tertinggi</option><option value="name">Nama produk</option></select>
        </div>

        <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
          <button type="button" onClick={() => updateFilter('category_id', '')} className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold ${!categoryId ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>Semua Produk</button>
          {categories.map((category) => <button type="button" key={category.id} onClick={() => updateFilter('category_id', String(category.id))} className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold ${categoryId === String(category.id) ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{category.name}</button>)}
        </div>
        {categoryError && <p className="mt-2 text-xs text-amber-700">{categoryError}</p>}
        {search && <div className="mt-4 flex items-center justify-between rounded-lg bg-blue-50 px-4 py-3 text-sm"><span className="text-blue-900">Hasil pencarian: <strong>{search}</strong></span><button type="button" onClick={() => updateFilter('search', '')} className="font-semibold text-blue-700 hover:underline">Hapus</button></div>}
        <div className="mt-6"><ProductGrid products={products} loading={loading} error={error} /></div>

        {!loading && !error && pagination.last_page > 1 && <div className="mt-8 flex items-center justify-center gap-2"><button type="button" disabled={page <= 1} onClick={() => changePage(page - 1)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40">Sebelumnya</button><span className="px-3 text-sm text-slate-500">Halaman {page} dari {pagination.last_page}</span><button type="button" disabled={page >= pagination.last_page} onClick={() => changePage(page + 1)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40">Berikutnya</button></div>}
      </section>
    </>
  );
}
