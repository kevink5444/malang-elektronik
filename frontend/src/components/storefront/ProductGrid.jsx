import ProductCard from './ProductCard';

export default function ProductGrid({ products, loading, error }) {
  if (loading) return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4"><div className="col-span-full py-16 text-center text-sm text-slate-500">Memuat katalog produk...</div></div>;
  if (error) return <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-8 text-center text-sm text-red-700">{error}</div>;
  if (!products.length) return <div className="rounded-xl border border-dashed border-slate-300 px-5 py-16 text-center"><p className="font-semibold text-slate-700">Produk tidak ditemukan</p><p className="mt-1 text-sm text-slate-500">Coba ubah kata kunci atau filter kategori.</p></div>;

  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>;
}
