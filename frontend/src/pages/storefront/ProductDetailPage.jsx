import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ImageOff, Package, ShieldCheck, ShoppingCart, MessageCircle } from 'lucide-react';
import api from '../../services/api';
import { useCart } from '../../contexts/CartContext';

const rupiah = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value || 0));

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [cartMessage, setCartMessage] = useState('');
  const [cartError, setCartError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [whatsappAdmin, setWhatsappAdmin] = useState('6281234990155');

  useEffect(() => {
    let active = true;
    api.get('/storefront/settings').then(({ data }) => {
      if (active && data.data.settings.whatsapp_admin) setWhatsappAdmin(data.data.settings.whatsapp_admin);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!slug) return undefined;

    const interval = window.setInterval(async () => {
      try {
        const { data } = await api.get(`/storefront/products/${encodeURIComponent(slug)}/maintenance-status`);
        if (data.data.maintenance) {
          navigate(`/maintenance?product=${encodeURIComponent(data.data.product_name || 'Produk')}`, { replace: true });
        }
      } catch (requestError) {
        if (requestError.response?.status === 404) {
          navigate('/produk-tidak-ditemukan', { replace: true });
        }
      }
    }, 15000);

    return () => window.clearInterval(interval);
  }, [slug, navigate]);

  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setCartMessage(''); setQuantity(1);
    api.get(`/storefront/products/${encodeURIComponent(slug)}`)
      .then((response) => {
        if (!active) return;
        const item = response.data.data.product;
        setProduct(item);
        setSelectedImage(item.primary_image?.image_url || item.images?.[0]?.image_url || '');
      })
      .catch((requestError) => {
        if (!active) return;
        const status = requestError.response?.status;
        if (status === 423) {
          navigate(`/maintenance?product=${encodeURIComponent(requestError.response?.data?.product_name || 'Produk')}`, { replace: true });
          return;
        }
        if (status === 404) {
          navigate('/produk-tidak-ditemukan', { replace: true });
          return;
        }
        setError(requestError.response?.data?.message || 'Detail produk gagal dimuat.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug, navigate]);

  if (loading) return <div className="mx-auto max-w-7xl px-4 py-24 text-center text-sm text-slate-500">Memuat detail produk...</div>;
  if (error || !product) return <div className="mx-auto max-w-7xl px-4 py-24 text-center"><p className="font-semibold text-slate-800">{error || 'Produk tidak tersedia.'}</p><Link to="/" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:underline"><ArrowLeft size={16} /> Kembali ke katalog</Link></div>;

  const images = product.images || [];
  const outOfStock = Number(product.stock) <= 0;
  const handleAddToCart = () => {
    const result = addToCart(product, quantity);
    setCartMessage(result.message);
    setCartError(!result.success);
  };
  const orderViaWhatsApp = () => {
    const message = [
      'Halo MalangElektronik, saya ingin memesan produk berikut:',
      `Produk: ${product.name}`,
      `SKU: ${product.sku}`,
      `Jumlah: ${quantity} unit`,
      `Harga satuan: ${rupiah(product.price)}`,
      `Subtotal: ${rupiah(Number(product.price) * quantity)}`,
      `Link produk: ${window.location.href}`,
    ].join('\n');
    window.open(`https://wa.me/${whatsappAdmin}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-700"><ArrowLeft size={16} /> Kembali ke katalog</Link>
      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div><div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-slate-100">{selectedImage ? <img src={selectedImage} alt={product.name} className="h-full w-full object-contain" /> : <div className="text-center text-slate-400"><ImageOff size={44} className="mx-auto" /><p className="mt-2 text-sm">Gambar belum tersedia</p></div>}</div>{images.length > 1 && <div className="mt-3 flex gap-3 overflow-x-auto">{images.map((image) => <button type="button" key={image.id} onClick={() => setSelectedImage(image.image_url)} className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 ${selectedImage === image.image_url ? 'border-blue-600' : 'border-slate-200'}`}><img src={image.image_url} alt={image.alt_text || product.name} className="h-full w-full object-cover" /></button>)}</div>}</div>
        <div className="py-2"><p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">{product.category?.name || 'Elektronik'}</p><h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl">{product.name}</h1><p className="mt-2 text-xs text-slate-400">SKU: {product.sku}</p>
          <div className="mt-6 flex flex-wrap items-baseline gap-3"><span className="text-3xl font-extrabold text-slate-900">{rupiah(product.price)}</span>{Number(product.compare_price) > Number(product.price) && <span className="text-base text-slate-400 line-through">{rupiah(product.compare_price)}</span>}</div>
          <div className="mt-5 flex flex-wrap gap-3"><span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${outOfStock ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>{outOfStock ? 'Stok habis' : 'Stok tersedia'}</span><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">{product.stock} unit</span></div>
          <div className="mt-7 border-y border-slate-200 py-5"><h2 className="text-sm font-bold text-slate-900">Deskripsi Produk</h2><p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">{product.description || 'Belum ada deskripsi untuk produk ini.'}</p></div>
          <div className="mt-5 space-y-3 text-sm text-slate-600"><p className="flex items-center gap-2"><Package size={17} className="text-blue-700" /> Berat: {product.weight ? `${Number(product.weight).toLocaleString('id-ID')} gram` : 'Belum dicantumkan'}</p><p className="flex items-center gap-2"><ShieldCheck size={17} className="text-blue-700" /> Informasi produk sesuai data katalog toko.</p></div>
          <div className="mt-7 space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex h-12 items-center justify-between rounded-xl border border-slate-200 sm:w-36 sm:shrink-0">
                <button type="button" disabled={quantity <= 1 || outOfStock} onClick={() => setQuantity((value) => value - 1)} className="px-4 py-3 text-slate-600 disabled:opacity-30" aria-label="Kurangi jumlah">−</button>
                <span className="text-sm font-bold">{quantity}</span>
                <button type="button" disabled={quantity >= Number(product.stock) || outOfStock} onClick={() => setQuantity((value) => value + 1)} className="px-4 py-3 text-slate-600 disabled:opacity-30" aria-label="Tambah jumlah">+</button>
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row">
                <button type="button" disabled={outOfStock} onClick={handleAddToCart} className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300"><ShoppingCart size={18} /> Beli / Keranjang</button>
                <button type="button" disabled={outOfStock || !whatsappAdmin} onClick={orderViaWhatsApp} className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"><MessageCircle size={18} /> Order ke CS via WhatsApp</button>
              </div>
            </div>
            <p className="text-center text-[11px] text-slate-500">Pesanan WhatsApp akan dikirim ke Admin toko. Jumlah produk mengikuti pilihan di atas.</p>
          </div>
          {cartMessage && <p role="status" className={`mt-3 text-sm font-medium ${cartError ? 'text-red-600' : 'text-emerald-700'}`}>{cartMessage} {!cartError && <Link to="/keranjang" className="font-bold underline">Lihat keranjang</Link>}</p>}
        </div>
      </div>
    </div>
  );
}
