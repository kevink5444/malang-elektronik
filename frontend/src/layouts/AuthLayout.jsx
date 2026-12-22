
import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, Headphones } from 'lucide-react';

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <main className="min-h-screen bg-white lg:grid lg:grid-cols-2">
      <section className="relative hidden min-h-screen overflow-hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />

        <Link
          to="/"
          className="relative z-10 text-2xl font-bold tracking-tight"
        >
          Malang<span className="text-blue-400">Elektronik</span>
        </Link>

        <div className="relative z-10 max-w-lg">
          <span className="mb-5 inline-block rounded-full border border-blue-400/30 bg-blue-400/10 px-4 py-2 text-xs font-semibold text-blue-300">
            SOLUSI KEBUTUHAN ELEKTRONIK ANDA
          </span>

          <h1 className="text-5xl font-bold leading-tight tracking-tight">
            Belanja elektronik lebih mudah dan nyaman.
          </h1>

          <p className="mt-6 max-w-md leading-7 text-slate-300">
            Temukan berbagai produk elektronik pilihan dengan pengalaman
            belanja yang praktis melalui MalangElektronik.
          </p>

          <div className="mt-12 space-y-6">
            <div className="flex items-center gap-4">
              <ShieldCheck className="text-blue-400" size={25} />
              <span className="text-sm text-slate-200">
                Pengelolaan akun yang aman
              </span>
            </div>

            <div className="flex items-center gap-4">
              <Truck className="text-blue-400" size={25} />
              <span className="text-sm text-slate-200">
                Informasi pengiriman yang jelas
              </span>
            </div>

            <div className="flex items-center gap-4">
              <Headphones className="text-blue-400" size={25} />
              <span className="text-sm text-slate-200">
                Layanan pelanggan yang responsif
              </span>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          © {new Date().getFullYear()} MalangElektronik. All rights reserved.
        </p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="mb-12 inline-block text-xl font-bold text-slate-900 lg:hidden"
          >
            Malang<span className="text-blue-600">Elektronik</span>
          </Link>

          <div className="mb-8">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              {title}
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              {subtitle}
            </p>
          </div>

          {children}

          <p className="mt-10 text-center text-xs text-gray-400">
            © {new Date().getFullYear()} MalangElektronik.
            All rights reserved.
          </p>
        </div>
      </section>
    </main>
  );
}
