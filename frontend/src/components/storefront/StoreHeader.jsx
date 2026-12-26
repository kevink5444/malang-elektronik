import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Search, ShoppingCart, Store, X, LogOut, UserRound, ClipboardList } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';

export default function StoreHeader() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const submitSearch = (event) => {
    event.preventDefault();
    const value = search.trim();
    navigate(value ? `/?search=${encodeURIComponent(value)}` : '/');
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Logout gagal:', error);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="MalangElektronik beranda">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white"><Store size={21} /></span>
          <span className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">Malang<span className="text-blue-700">Elektronik</span></span>
        </Link>
        <form onSubmit={submitSearch} className="hidden min-w-0 flex-1 md:flex">
          <div className="flex w-full max-w-2xl items-center rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-blue-500 focus-within:bg-white">
            <Search size={18} className="shrink-0 text-slate-400" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari produk elektronik..." className="h-11 w-full bg-transparent px-3 text-sm outline-none" />
            <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800">Cari</button>
          </div>
        </form>
        <div className="ml-auto hidden items-center gap-4 md:flex">
          <Link to="/" className="text-sm font-medium text-slate-600 hover:text-blue-700">Beranda</Link>
          <Link to="/keranjang" className="relative flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-700"><ShoppingCart size={17} /> Keranjang{itemCount > 0 && <span className="ml-0.5 rounded-full bg-blue-700 px-1.5 py-0.5 text-[10px] font-bold text-white">{itemCount}</span>}</Link>
          <Link to="/pesanan" className="flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-700"><ClipboardList size={16} /> Pesanan</Link>
          <div className="h-8 w-px bg-slate-200" />
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-blue-700"><UserRound size={17} /></span>
            <div className="max-w-36"><p className="truncate text-xs font-semibold text-slate-800">{user?.name || 'Customer'}</p><p className="text-[10px] text-slate-500">Akun pelanggan</p></div>
          </div>
          <button type="button" onClick={handleLogout} disabled={loggingOut} className="flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 disabled:opacity-50"><LogOut size={15} />{loggingOut ? 'Keluar...' : 'Logout'}</button>
        </div>
        <button type="button" onClick={() => setMobileOpen((value) => !value)} className="ml-auto rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden" aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}>{mobileOpen ? <X size={22} /> : <Menu size={22} />}</button>
      </div>
      {mobileOpen && (
        <div className="border-t border-slate-100 bg-white px-4 py-4 md:hidden">
          <form onSubmit={submitSearch} className="mb-4 flex gap-2"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari produk..." className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-500" /><button type="submit" className="rounded-lg bg-blue-700 px-3 text-white"><Search size={18} /></button></form>
          <div className="mb-4 flex flex-wrap gap-4 text-sm font-medium"><Link to="/" onClick={() => setMobileOpen(false)}>Beranda</Link><Link to="/keranjang" onClick={() => setMobileOpen(false)}>Keranjang ({itemCount})</Link><Link to="/pesanan" onClick={() => setMobileOpen(false)}>Pesanan saya</Link></div>
          <div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold text-slate-800">{user?.name || 'Customer'}</p><p className="text-xs text-slate-500">Akun pelanggan</p></div><button type="button" onClick={handleLogout} disabled={loggingOut} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"><LogOut size={16} />{loggingOut ? 'Keluar...' : 'Logout'}</button></div>
        </div>
      )}
    </header>
  );
}
