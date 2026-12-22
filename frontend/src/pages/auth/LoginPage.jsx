
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LoaderCircle, LockKeyhole } from 'lucide-react';

import AuthLayout from '../../layouts/AuthLayout';
import AuthInput from '../../components/auth/AuthInput';
import { useAuth } from '../../contexts/AuthContext';

export default function LoginPage() {
  const { login, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    email: '',
    password: '',
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Memeriksa sesi...
      </div>
    );
  }

  if (user) {
    return (
      <Navigate
        to={user.role === 'customer' ? '/' : '/admin'}
        replace
      />
    );
  }

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setErrors((current) => ({
      ...current,
      [name]: '',
      general: '',
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setErrors({});
    setSubmitting(true);

    try {
      const authenticatedUser = await login({
        email: form.email.trim(),
        password: form.password,
      });

      const destination = location.state?.from?.pathname;

      const fallback = authenticatedUser.role === 'customer'
        ? '/'
        : '/admin';

      navigate(
        destination && destination !== '/login'
          ? destination
          : fallback,
        { replace: true },
      );
    } catch (error) {
      if (error.response?.status === 422) {
        setErrors(error.response.data.errors || {
          general: error.response.data.message ||
            'Email atau password tidak sesuai.',
        });
      } else {
        setErrors({
          general: error.response?.data?.message ||
            'Tidak dapat terhubung ke server. Silakan coba kembali.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Selamat datang kembali"
      subtitle="Masuk ke akun MalangElektronik untuk melanjutkan."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {errors.general && (
          <div
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            role="alert"
          >
            {errors.general}
          </div>
        )}

        <AuthInput
          label="Alamat email"
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          placeholder="nama@email.com"
          autoComplete="email"
          error={errors.email?.[0]}
        />

        <AuthInput
          label="Password"
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          placeholder="Masukkan password"
          autoComplete="current-password"
          error={errors.password?.[0]}
        />

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <>
              <LoaderCircle size={18} className="animate-spin" />
              Memproses...
            </>
          ) : (
            <>
              <LockKeyhole size={18} />
              Masuk
            </>
          )}
        </button>
      </form>

      <p className="mt-7 text-center text-sm text-gray-600">
        Belum memiliki akun?{' '}
        <Link
          to="/register"
          className="font-semibold text-blue-600 hover:text-blue-700"
        >
          Daftar sekarang
        </Link>
      </p>
    </AuthLayout>
  );
}
