export default function StoreFooter() {
  return (
    <footer className="mt-16 bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-2 lg:px-8">
        <div>
          <p className="text-lg font-extrabold text-white">Malang<span className="text-blue-400">Elektronik</span></p>
          <p className="mt-3 max-w-md text-sm leading-6 text-slate-400">Temukan kebutuhan elektronik Anda dengan pengalaman belanja yang mudah dan nyaman.</p>
        </div>
        <div className="md:text-right"><p className="text-sm font-semibold text-white">Layanan Pelanggan</p><p className="mt-3 text-sm text-slate-400">Informasi produk dan pemesanan tersedia melalui akun pelanggan Anda.</p></div>
      </div>
      <div className="border-t border-slate-800 px-4 py-4 text-center text-xs text-slate-500">© {new Date().getFullYear()} MalangElektronik.com. Hak cipta dilindungi.</div>
    </footer>
  );
}
