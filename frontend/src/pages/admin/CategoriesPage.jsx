
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Edit3,
  FolderTree,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  Tags,
  Trash2,
  X,
} from 'lucide-react';

import api from '../../services/api';

const INITIAL_FORM = {
  name: '',
  slug: '',
  parent_id: '',
  description: '',
  is_active: true,
  sort_order: 0,
};

function getErrorMessage(error) {
  const errors = error.response?.data?.errors;

  if (errors) {
    return Object.values(errors).flat().join(' ');
  }

  return (
    error.response?.data?.message ||
    'Terjadi kesalahan. Silakan coba kembali.'
  );
}

function getCategoryData(response) {
  return response.data?.data?.categories || [];
}

function getDescendantIds(categoryId, categories) {
  const descendants = new Set();
  const queue = [Number(categoryId)];

  while (queue.length) {
    const currentId = queue.shift();

    categories
      .filter((category) => Number(category.parent_id) === currentId)
      .forEach((child) => {
        const childId = Number(child.id);

        if (!descendants.has(childId)) {
          descendants.add(childId);
          queue.push(childId);
        }
      });
  }

  return descendants;
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
      <div className="my-auto w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup modal"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [parentCategories, setParentCategories] = useState([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0,
  });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [parentFilter, setParentFilter] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');

  const loadParentCategories = useCallback(async () => {
    try {
      const response = await api.get('/admin/categories', {
        params: { per_page: 100 },
      });

      setParentCategories(getCategoryData(response));
    } catch (requestError) {
      console.error('Gagal memuat pilihan kategori induk:', requestError);
    }
  }, []);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = {
        page,
        per_page: 10,
      };

      if (search.trim()) {
        params.search = search.trim();
      }

      if (statusFilter !== '') {
        params.is_active = statusFilter === 'active';
      }

      if (parentFilter !== '') {
        params.parent_id = Number(parentFilter);
      }

      const response = await api.get('/admin/categories', { params });
      const result = response.data?.data;

      setCategories(result?.categories || []);
      setPagination(
        result?.pagination || {
          current_page: 1,
          last_page: 1,
          per_page: 10,
          total: 0,
        },
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, parentFilter]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadParentCategories();
  }, [loadParentCategories]);

  const availableParents = useMemo(() => {
    if (!editingCategory) {
      return parentCategories;
    }

    const excludedIds = getDescendantIds(
      editingCategory.id,
      parentCategories,
    );

    excludedIds.add(Number(editingCategory.id));

    return parentCategories.filter(
      (category) => !excludedIds.has(Number(category.id)),
    );
  }, [editingCategory, parentCategories]);

  const openCreateModal = () => {
    setEditingCategory(null);
    setForm(INITIAL_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (category) => {
    setEditingCategory(category);
    setForm({
      name: category.name || '',
      slug: category.slug || '',
      parent_id: category.parent_id || '',
      description: category.description || '',
      is_active: Boolean(category.is_active),
      sort_order: category.sort_order ?? 0,
    });
    setFormError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;

    setModalOpen(false);
    setEditingCategory(null);
    setForm(INITIAL_FORM);
    setFormError('');
  };

  const handleFormChange = (event) => {
    const { name, value, type, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSubmitting(true);
    setFormError('');
    setSuccess('');

    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim() || null,
      parent_id: form.parent_id ? Number(form.parent_id) : null,
      description: form.description.trim() || null,
      is_active: form.is_active,
      sort_order: Number(form.sort_order) || 0,
    };

    try {
      if (editingCategory) {
        await api.put(
          `/admin/categories/${editingCategory.id}`,
          payload,
        );
        setSuccess('Kategori berhasil diperbarui.');
      } else {
        await api.post('/admin/categories', payload);
        setSuccess('Kategori berhasil ditambahkan.');
      }

      setModalOpen(false);
      setEditingCategory(null);
      setForm(INITIAL_FORM);

      if (!editingCategory && page !== 1) {
        setPage(1);
      } else {
        await loadCategories();
      }

      await loadParentCategories();
    } catch (requestError) {
      setFormError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (category) => {
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus kategori "${category.name}"?`,
    );

    if (!confirmed) return;

    setError('');
    setSuccess('');

    try {
      await api.delete(`/admin/categories/${category.id}`);
      setSuccess(`Kategori "${category.name}" berhasil dihapus.`);

      await loadCategories();
      await loadParentCategories();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
  };

  const formatDate = (date) => {
    if (!date) return '-';

    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(date));
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-blue-600">
            MANAJEMEN TOKO
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Kategori Produk
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Kelola kategori dan pengelompokan produk toko.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          <Plus size={18} />
          Tambah Kategori
        </button>
      </section>

      {success && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <span className="flex-1">{success}</span>
          <button
            type="button"
            onClick={() => setSuccess('')}
            aria-label="Tutup notifikasi"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Tutup notifikasi"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <form
          onSubmit={handleSearch}
          className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4"
        >
          <div className="relative xl:col-span-2">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama atau slug kategori..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={parentFilter}
            onChange={(event) => {
              setParentFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="">Semua kategori induk</option>
            {parentCategories
              .filter((category) => !category.parent_id)
              .map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="">Semua status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Tidak aktif</option>
          </select>

          <div className="flex gap-2 md:col-span-2 xl:col-span-4">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
            >
              <Search size={16} />
              Cari
            </button>

            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setParentFilter('');
                setPage(1);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw size={15} />
              Reset
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">
              Daftar Kategori
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {pagination.total} kategori terdaftar
            </p>
          </div>

          <button
            type="button"
            onClick={loadCategories}
            disabled={loading}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={loading ? 'animate-spin' : ''}
            />
            Muat ulang
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Kategori</th>
                <th className="px-5 py-3">Kategori Induk</th>
                <th className="px-5 py-3 text-center">Produk</th>
                <th className="px-5 py-3 text-center">Urutan</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Dibuat</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <LoaderCircle
                      size={25}
                      className="mx-auto animate-spin text-blue-600"
                    />
                    <p className="mt-3 text-sm text-slate-500">
                      Memuat data kategori...
                    </p>
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <FolderTree
                      size={32}
                      className="mx-auto text-slate-300"
                    />
                    <p className="mt-3 text-sm font-medium text-slate-600">
                      Belum ada kategori
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Tambahkan kategori baru atau ubah kata pencarian.
                    </p>
                  </td>
                </tr>
              ) : (
                categories.map((category) => (
                  <tr
                    key={category.id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                          <Tags size={17} />
                        </div>

                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800">
                            {category.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-400">
                            {category.slug}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {category.parent?.name || 'Kategori utama'}
                    </td>

                    <td className="px-5 py-4 text-center text-sm text-slate-600">
                      {category.products_count ?? 0}
                    </td>

                    <td className="px-5 py-4 text-center text-sm text-slate-600">
                      {category.sort_order ?? 0}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          category.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {category.is_active ? 'Aktif' : 'Tidak aktif'}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-xs text-slate-500">
                      {formatDate(category.created_at)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(category)}
                          title="Edit kategori"
                          className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Edit3 size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(category)}
                          title="Hapus kategori"
                          className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-500">
            Halaman {pagination.current_page} dari {pagination.last_page}
            {' · '}
            Total {pagination.total} kategori
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading || page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Halaman sebelumnya"
            >
              <ChevronLeft size={17} />
            </button>

            <span className="min-w-8 text-center text-sm font-medium text-slate-700">
              {pagination.current_page}
            </span>

            <button
              type="button"
              disabled={loading || page >= pagination.last_page}
              onClick={() =>
                setPage((current) =>
                  Math.min(pagination.last_page, current + 1),
                )
              }
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Halaman berikutnya"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </section>

      {modalOpen && (
        <Modal
          title={editingCategory ? 'Edit Kategori' : 'Tambah Kategori'}
          onClose={closeModal}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle size={18} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="category-name"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Nama Kategori <span className="text-red-500">*</span>
              </label>
              <input
                id="category-name"
                name="name"
                type="text"
                value={form.name}
                onChange={handleFormChange}
                required
                maxLength={150}
                placeholder="Contoh: Televisi"
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="category-slug"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Slug
              </label>
              <input
                id="category-slug"
                name="slug"
                type="text"
                value={form.slug}
                onChange={handleFormChange}
                maxLength={180}
                placeholder="Otomatis berdasarkan nama kategori"
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
              <p className="mt-1 text-xs text-slate-400">
                Kosongkan agar slug dibuat otomatis oleh sistem.
              </p>
            </div>

            <div>
              <label
                htmlFor="category-parent"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Kategori Induk
              </label>
              <select
                id="category-parent"
                name="parent_id"
                value={form.parent_id}
                onChange={handleFormChange}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Tidak memiliki induk</option>
                {availableParents.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="category-description"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Deskripsi
              </label>
              <textarea
                id="category-description"
                name="description"
                rows={3}
                value={form.description}
                onChange={handleFormChange}
                placeholder="Deskripsi kategori (opsional)"
                className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="category-sort"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Urutan Tampilan
              </label>
              <input
                id="category-sort"
                name="sort_order"
                type="number"
                min="0"
                value={form.sort_order}
                onChange={handleFormChange}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3">
              <input
                type="checkbox"
                name="is_active"
                checked={form.is_active}
                onChange={handleFormChange}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>
                <span className="block text-sm font-medium text-slate-700">
                  Kategori aktif
                </span>
                <span className="mt-0.5 block text-xs text-slate-400">
                  Kategori dapat digunakan pada pengelompokan produk.
                </span>
              </span>
            </label>

            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting && (
                  <LoaderCircle size={16} className="animate-spin" />
                )}
                {submitting
                  ? 'Menyimpan...'
                  : editingCategory
                    ? 'Simpan Perubahan'
                    : 'Simpan Kategori'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
