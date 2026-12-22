
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { LoaderCircle, UserPlus } from 'lucide-react';

import AuthLayout from '../../layouts/AuthLayout';
import AuthInput from '../../components/auth/AuthInput';
import { useAuth } from '../../contexts/AuthContext';

export default function RegisterPage() {
  const { register, user, loading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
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
      const registeredUser = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        password_confirmation: form.password_confirmation,
      });

      navigate(
        registeredUser.role === 'customer' ? '/' : '/admin',
        { replace: true },
      );
    } catch (error) {
      if (error.response?.status === 422) {
        setErrors(error.response.data.errors || {
          general: error.response.data.message ||
            'Data registrasi tidak valid.',
        });
      } else {
        setErrors({
          general: error.response?.data?.message ||
            'Registrasi gagal. Periksa koneksi dan coba kembali.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Buat akun baru"
      subtitle="Daftarkan diri Anda untuk mulai berbelanja di MalangElektronik."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errors.general && (
          <div
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            role="alert"
          >
            {errors.general}
          </div>
        )}

        <AuthInput
          label="Nama lengkap"
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="Masukkan nama lengkap"
          autoComplete="name"
          error={errors.name?.[0]}
        />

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
          placeholder="Minimal 12 karakter"
          autoComplete="new-password"
          error={errors.password?.[0]}
        />

        <AuthInput
          label="Konfirmasi password"
          name="password_confirmation"
          type="password"
          value={form.password_confirmation}
          onChange={handleChange}
          placeholder="Ulangi password"
          autoComplete="new-password"
          error={errors.password_confirmation?.[0]}
        />

        <p className="text-xs leading-5 text-gray-500">
          Gunakan password minimal 12 karakter untuk menjaga keamanan akun.
        </p>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <>
              <LoaderCircle size={18} className="animate-spin" />
              Membuat akun...
            </>
          ) : (
            <>
              <UserPlus size={18} />
              Buat akun
            </>
          )}
        </button>
      </form>

      <p className="mt-7 text-center text-sm text-gray-600">
        Sudah memiliki akun?{' '}
        <Link
          to="/login"
          className="font-semibold text-blue-600 hover:text-blue-700"
        >
          Masuk sekarang
        </Link>
      </p>
    </AuthLayout>
  );
}
