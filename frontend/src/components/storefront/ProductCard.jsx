import { Link } from 'react-router-dom';
import { ImageOff, Package } from 'lucide-react';

const rupiah = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value || 0));

export default function ProductCard({ product }) {
  const image = product.primary_image?.image_url || product.images?.[0]?.image_url;
  const outOfStock = Number(product.stock) <= 0;

  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg">
      <Link to={`/produk/${product.slug}`} className="block">
        <div className="relative aspect-square overflow-hidden bg-slate-100">
          {image ? <img src={image} alt={product.primary_image?.alt_text || product.name} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" /> : <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400"><ImageOff size={34} /><span className="text-xs">Gambar belum tersedia</span></div>}
          {product.is_featured && <span className="absolute left-3 top-3 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-800">Unggulan</span>}
          {outOfStock && <span className="absolute inset-x-0 bottom-0 bg-slate-900/75 px-3 py-2 text-center text-xs font-semibold text-white">Stok habis</span>}
        </div>
        <div className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-blue-700">{product.category?.name || 'Elektronik'}</p>
          <h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-slate-800 group-hover:text-blue-700">{product.name}</h3>
          <div className="mt-3 flex flex-wrap items-baseline gap-2">
            <span className="text-base font-extrabold text-slate-900">{rupiah(product.price)}</span>
            {Number(product.compare_price) > Number(product.price) && <span className="text-xs text-slate-400 line-through">{rupiah(product.compare_price)}</span>}
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500"><Package size={14} /> Stok: {product.stock}</p>
        </div>
      </Link>
    </article>
  );
}
