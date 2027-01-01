
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Edit3,
  ImagePlus,
  LoaderCircle,
  Package,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';

import api from '../../services/api';

const INITIAL_FORM = {
  category_id: '',
  name: '',
  slug: '',
  sku: '',
  description: '',
  price: '',
  compare_price: '',
  stock: 0,
  weight: 0,
  is_active: true,
  is_featured: false,
};

const MAX_IMAGES = 10;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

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

function getResponseData(response) {
  return response.data?.data || {};
}

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return '-';

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
      <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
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

        <div className="max-h-[calc(100vh-130px)] overflow-y-auto p-6">
          {children}
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
  });

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const maintenanceLockRef = useRef(null);

  const [existingImages, setExistingImages] = useState([]);
  const [removedImageIds, setRemovedImageIds] = useState([]);
  const [newImages, setNewImages] = useState([]);
  const [primaryExistingId, setPrimaryExistingId] = useState('');
  const [primaryNewIndex, setPrimaryNewIndex] = useState(null);

  const loadCategories = useCallback(async () => {
    try {
      const response = await api.get('/admin/categories', {
        params: { per_page: 100 },
      });

      setCategories(getResponseData(response).categories || []);
    } catch (requestError) {
      console.error('Gagal memuat kategori:', requestError);
    }
  }, []);

  const loadProducts = useCallback(async () => {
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

      if (categoryFilter) {
        params.category_id = Number(categoryFilter);
      }

      if (statusFilter !== '') {
        params.is_active = statusFilter === 'active';
      }

      const response = await api.get('/admin/products', { params });
      const result = getResponseData(response);

      setProducts(result.products || []);
      setPagination(
        result.pagination || {
          current_page: 1,
          last_page: 1,
          total: 0,
        },
      );
    } catch (requestError) {
      setProducts([]);
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter, statusFilter]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const releaseMaintenanceLock = async () => {
    const currentLock = maintenanceLockRef.current;
    if (!currentLock) return;
    maintenanceLockRef.current = null;
    try {
      await api.delete(`/admin/products/${currentLock.productId}/maintenance-lock`, {
        data: { token: currentLock.token },
      });
    } catch (releaseError) {
      console.warn('Gagal melepas maintenance lock produk:', releaseError);
    }
  };

  useEffect(() => {
    if (!maintenanceLockRef.current) return undefined;
    const interval = window.setInterval(async () => {
      const currentLock = maintenanceLockRef.current;
      if (!currentLock) return;
      try {
        await api.patch(`/admin/products/${currentLock.productId}/maintenance-lock`, { token: currentLock.token });
      } catch (heartbeatError) {
        console.error('Heartbeat maintenance produk gagal:', heartbeatError);
      }
    }, 30000);
    return () => window.clearInterval(interval);
  }, [modalOpen]);

  const activeCategories = useMemo(
    () => categories.filter((category) => category.is_active),
    [categories],
  );

  const resetImageState = () => {
    setExistingImages([]);
    setRemovedImageIds([]);
    setNewImages([]);
    setPrimaryExistingId('');
    setPrimaryNewIndex(null);
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm(INITIAL_FORM);
    setFormError('');
    resetImageState();
    setModalOpen(true);
  };

  const openEditModal = async (product) => {
    setSubmitting(true);
    setError('');

    try {
      const lockResponse = await api.post(`/admin/products/${product.id}/maintenance-lock`);
      const lockToken = getResponseData(lockResponse).token;
      maintenanceLockRef.current = { productId: product.id, token: lockToken };

      const response = await api.get(`/admin/products/${product.id}`);
      const detail = getResponseData(response).product;

      if (!detail) {
        throw new Error('Detail produk tidak ditemukan.');
      }

      setEditingProduct(detail);
      setForm({
        category_id: detail.category_id || '',
        name: detail.name || '',
        slug: detail.slug || '',
        sku: detail.sku || '',
        description: detail.description || '',
        price: detail.price ?? '',
        compare_price: detail.compare_price ?? '',
        stock: detail.stock ?? 0,
        weight: detail.weight ?? 0,
        is_active: Boolean(detail.is_active),
        is_featured: Boolean(detail.is_featured),
      });

      const images = detail.images || [];

      setExistingImages(images);
      setRemovedImageIds([]);
      setNewImages([]);

      const primaryImage = detail.primary_image ||
        images.find((image) => image.is_primary);

      setPrimaryExistingId(
        primaryImage ? String(primaryImage.id) : '',
      );

      setPrimaryNewIndex(null);
      setFormError('');
      setModalOpen(true);
    } catch (requestError) {
      await releaseMaintenanceLock();
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  const closeModal = () => {
    if (submitting) return;

    void releaseMaintenanceLock();
    setModalOpen(false);
    setEditingProduct(null);
    setForm(INITIAL_FORM);
    setFormError('');
    resetImageState();
  };

  const handleFormChange = (event) => {
    const { name, value, type, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleImageSelection = (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    event.target.value = '';

    if (!selectedFiles.length) return;

    const availableSlots =
      MAX_IMAGES - existingImages.length - newImages.length;

    if (selectedFiles.length > availableSlots) {
      setFormError(
        `Maksimal ${MAX_IMAGES} gambar untuk satu produk. Sisa slot: ${availableSlots}.`,
      );
      return;
    }

    const validFiles = [];

    for (const file of selectedFiles) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setFormError(
          `${file.name}: format gambar harus JPG, PNG, atau WebP.`,
        );
        continue;
      }

      if (file.size > MAX_IMAGE_SIZE) {
        setFormError(
          `${file.name}: ukuran gambar maksimal 5 MB.`,
        );
        continue;
      }

      validFiles.push(file);
    }

    if (validFiles.length) {
      setFormError('');

      setNewImages((current) => {
        const next = [...current, ...validFiles];

        if (
          primaryExistingId === '' &&
          primaryNewIndex === null &&
          existingImages.length === 0
        ) {
          setPrimaryNewIndex(0);
        }

        return next;
      });
    }
  };

  const removeNewImage = (index) => {
    setNewImages((current) => {
      const next = current.filter((_, itemIndex) => itemIndex !== index);

      setPrimaryNewIndex((primaryIndex) => {
        if (primaryIndex === null) return null;
        if (primaryIndex === index) return null;
        if (primaryIndex > index) return primaryIndex - 1;

        return primaryIndex;
      });

      return next;
    });
  };

  const removeExistingImage = (image) => {
    setExistingImages((current) =>
      current.filter((item) => item.id !== image.id),
    );

    setRemovedImageIds((current) => [...current, image.id]);

    if (primaryExistingId === String(image.id)) {
      setPrimaryExistingId('');
      setPrimaryNewIndex(newImages.length > 0 ? 0 : null);
    }
  };

  const selectExistingPrimary = (image) => {
    setPrimaryExistingId(String(image.id));
    setPrimaryNewIndex(null);
  };

  const selectNewPrimary = (index) => {
    setPrimaryExistingId('');
    setPrimaryNewIndex(index);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSubmitting(true);
    setFormError('');
    setSuccess('');

    if (!form.name.trim()) {
      setFormError('Nama produk wajib diisi.');
      setSubmitting(false);
      return;
    }

    if (!form.category_id) {
      setFormError('Silakan pilih kategori produk.');
      setSubmitting(false);
      return;
    }

    if (!form.sku.trim()) {
      setFormError('SKU produk wajib diisi.');
      setSubmitting(false);
      return;
    }

    if (Number(form.price) < 0 || (!editingProduct && Number(form.stock) < 0)) {
      setFormError('Harga dan stok awal tidak boleh bernilai negatif.');
      setSubmitting(false);
      return;
    }

    if (existingImages.length + newImages.length > MAX_IMAGES) {
      setFormError(`Maksimal ${MAX_IMAGES} gambar untuk satu produk.`);
      setSubmitting(false);
      return;
    }

    const payload = new FormData();

    payload.append('category_id', String(form.category_id));
    payload.append('name', form.name.trim());
    payload.append('slug', form.slug.trim());
    payload.append('sku', form.sku.trim());
    payload.append('description', form.description.trim());
    payload.append('price', String(form.price));
    payload.append('compare_price', String(form.compare_price || ''));

    if (!editingProduct) {
      payload.append('stock', String(form.stock));
    }

    payload.append('weight', String(form.weight));
    payload.append('is_active', form.is_active ? '1' : '0');
    payload.append('is_featured', form.is_featured ? '1' : '0');

    if (editingProduct) {
      payload.append('_method', 'PUT');

      removedImageIds.forEach((id) => {
        payload.append('remove_image_ids[]', String(id));
      });

      if (primaryExistingId) {
        payload.append('primary_image_id', primaryExistingId);
      }
    }

    newImages.forEach((file) => {
      payload.append('images[]', file);
    });

    if (primaryNewIndex !== null && newImages[primaryNewIndex]) {
      payload.append('primary_image_index', String(primaryNewIndex));
    }

    try {
      if (editingProduct) {
        await api.post(
          `/admin/products/${editingProduct.id}`,
          payload,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          },
        );

        setSuccess('Produk berhasil diperbarui.');
      } else {
        await api.post('/admin/products', payload, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        setSuccess('Produk berhasil ditambahkan.');
      }

      await releaseMaintenanceLock();
      setModalOpen(false);
      setEditingProduct(null);
      setForm(INITIAL_FORM);
      resetImageState();

      if (!editingProduct && page !== 1) {
        setPage(1);
      } else {
        await loadProducts();
      }
    } catch (requestError) {
      setFormError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (product) => {
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus produk "${product.name}" beserta seluruh gambarnya?`,
    );

    if (!confirmed) return;

    setError('');
    setSuccess('');

    try {
      await api.delete(`/admin/products/${product.id}`);

      setSuccess(`Produk "${product.name}" berhasil dihapus.`);
      await loadProducts();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
  };

  const primaryImageUrl = (product) => {
    return (
      product.primary_image?.image_url ||
      product.images?.find((image) => image.is_primary)?.image_url ||
      product.images?.[0]?.image_url ||
      ''
    );
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-blue-600">
            MANAJEMEN TOKO
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Manajemen Produk
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Kelola informasi, harga, stok, dan gambar produk toko.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          <Plus size={18} />
          Tambah Produk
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
              placeholder="Cari nama, SKU, atau slug produk..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(event) => {
              setCategoryFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="">Semua kategori</option>
            {categories.map((category) => (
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
                setCategoryFilter('');
                setStatusFilter('');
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
              Daftar Produk
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {pagination.total} produk terdaftar
            </p>
          </div>

          <button
            type="button"
            onClick={loadProducts}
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
          <table className="w-full min-w-[950px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Produk</th>
                <th className="px-5 py-3">Kategori</th>
                <th className="px-5 py-3">Harga</th>
                <th className="px-5 py-3 text-center">Stok</th>
                <th className="px-5 py-3 text-center">Gambar</th>
                <th className="px-5 py-3">Status</th>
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
                      Memuat data produk...
                    </p>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <Package
                      size={34}
                      className="mx-auto text-slate-300"
                    />
                    <p className="mt-3 text-sm font-medium text-slate-600">
                      Belum ada produk
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Tambahkan produk baru atau ubah kata pencarian.
                    </p>
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const imageUrl = primaryImageUrl(product);

                  return (
                    <tr
                      key={product.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                            {imageUrl ? (
                              <img
                                src={imageUrl}
                                alt={product.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package
                                size={22}
                                className="text-slate-300"
                              />
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="max-w-64 truncate text-sm font-semibold text-slate-800">
                              {product.name}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              SKU: {product.sku}
                            </p>
                            {product.is_featured && (
                              <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600">
                                <Star size={11} fill="currentColor" />
                                Unggulan
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {product.category?.name || '-'}
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-slate-800">
                          {formatRupiah(product.price)}
                        </p>

                        {Number(product.compare_price) > 0 && (
                          <p className="mt-1 text-xs text-slate-400 line-through">
                            {formatRupiah(product.compare_price)}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4 text-center">
                        <span
                          className={`text-sm font-semibold ${
                            Number(product.stock) > 0
                              ? 'text-slate-700'
                              : 'text-red-600'
                          }`}
                        >
                          {product.stock}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-center text-sm text-slate-600">
                        {product.images_count ?? product.images?.length ?? 0}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            product.is_active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {product.is_active ? 'Aktif' : 'Tidak aktif'}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            disabled={submitting}
                            title="Edit produk"
                            className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-40"
                          >
                            <Edit3 size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            title="Hapus produk"
                            className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-500">
            Halaman {pagination.current_page} dari {pagination.last_page}
            {' · '}
            Total {pagination.total} produk
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading || page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              aria-label="Halaman sebelumnya"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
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
              aria-label="Halaman berikutnya"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </section>

      {modalOpen && (
        <Modal
          title={editingProduct ? 'Edit Produk' : 'Tambah Produk'}
          onClose={closeModal}
        >
          <form onSubmit={handleSubmit} className="space-y-5">
            {formError && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="product-name"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Nama Produk <span className="text-red-500">*</span>
                </label>
                <input
                  id="product-name"
                  name="name"
                  value={form.name}
                  onChange={handleFormChange}
                  required
                  maxLength={200}
                  placeholder="Contoh: Samsung Smart TV 43 Inch"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="product-category"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Kategori <span className="text-red-500">*</span>
                </label>
                <select
                  id="product-category"
                  name="category_id"
                  value={form.category_id}
                  onChange={handleFormChange}
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                >
                  <option value="">Pilih kategori</option>
                  {activeCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="product-sku"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  SKU <span className="text-red-500">*</span>
                </label>
                <input
                  id="product-sku"
                  name="sku"
                  value={form.sku}
                  onChange={handleFormChange}
                  required
                  maxLength={100}
                  placeholder="Contoh: TV-SAM-043"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="product-slug"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Slug
                </label>
                <input
                  id="product-slug"
                  name="slug"
                  value={form.slug}
                  onChange={handleFormChange}
                  placeholder="Kosongkan jika ingin dibuat otomatis"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="product-price"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Harga Jual (Rp) <span className="text-red-500">*</span>
                </label>
                <input
                  id="product-price"
                  name="price"
                  type="number"
                  min="0"
                  step="1"
                  value={form.price}
                  onChange={handleFormChange}
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="product-compare-price"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Harga Sebelum Diskon (Rp)
                </label>
                <input
                  id="product-compare-price"
                  name="compare_price"
                  type="number"
                  min="0"
                  step="1"
                  value={form.compare_price}
                  onChange={handleFormChange}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {!editingProduct && (
                <div>
                  <label
                    htmlFor="product-stock"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Stok Awal
                  </label>
                  <input
                    id="product-stock"
                    name="stock"
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={handleFormChange}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Stok awal akan otomatis dicatat pada riwayat inventaris.
                  </p>
                </div>
              )}

              <div>
                <label
                  htmlFor="product-weight"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Berat (gram)
                </label>
                <input
                  id="product-weight"
                  name="weight"
                  type="number"
                  min="0"
                  value={form.weight}
                  onChange={handleFormChange}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="product-description"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Deskripsi Produk
                </label>
                <textarea
                  id="product-description"
                  name="description"
                  rows={4}
                  value={form.description}
                  onChange={handleFormChange}
                  placeholder="Tuliskan deskripsi dan spesifikasi produk..."
                  className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-800">
                  Gambar Produk
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Maksimal 10 gambar. Format JPG, PNG, WebP, maksimal 5 MB per gambar.
                </p>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-blue-400 hover:bg-blue-50/40">
                <ImagePlus size={27} className="text-slate-400" />
                <span className="mt-2 text-sm font-semibold text-slate-700">
                  Pilih gambar produk
                </span>
                <span className="mt-1 text-xs text-slate-400">
                  Anda dapat memilih beberapa gambar sekaligus
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleImageSelection}
                  disabled={
                    existingImages.length + newImages.length >= MAX_IMAGES
                  }
                  className="hidden"
                />
              </label>

              {(existingImages.length > 0 || newImages.length > 0) && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {existingImages.map((image) => {
                    const isPrimary =
                      primaryExistingId === String(image.id);

                    return (
                      <div
                        key={`existing-${image.id}`}
                        className={`relative overflow-hidden rounded-lg border-2 ${
                          isPrimary
                            ? 'border-blue-500'
                            : 'border-slate-200'
                        }`}
                      >
                        <img
                          src={image.image_url}
                          alt={image.alt_text || 'Gambar produk'}
                          className="h-32 w-full bg-slate-50 object-contain"
                        />

                        <div className="flex items-center justify-between gap-2 border-t border-slate-100 p-2">
                          <button
                            type="button"
                            onClick={() => selectExistingPrimary(image)}
                            className={`flex min-w-0 items-center gap-1 text-[11px] font-semibold ${
                              isPrimary
                                ? 'text-blue-600'
                                : 'text-slate-500 hover:text-blue-600'
                            }`}
                          >
                            <Star
                              size={13}
                              fill={isPrimary ? 'currentColor' : 'none'}
                            />
                            {isPrimary ? 'Utama' : 'Jadikan utama'}
                          </button>

                          <button
                            type="button"
                            onClick={() => removeExistingImage(image)}
                            title="Hapus gambar"
                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {newImages.map((file, index) => {
                    const isPrimary = primaryNewIndex === index;

                    return (
                      <div
                        key={`new-${index}-${file.name}`}
                        className={`relative overflow-hidden rounded-lg border-2 ${
                          isPrimary
                            ? 'border-blue-500'
                            : 'border-slate-200'
                        }`}
                      >
                        <div className="flex h-32 items-center justify-center bg-slate-50 p-2">
                          <img
                            src={URL.createObjectURL(file)}
                            alt={file.name}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>

                        <div className="border-t border-slate-100 p-2">
                          <p className="truncate text-[10px] text-slate-500">
                            {file.name}
                          </p>

                          <div className="mt-1 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => selectNewPrimary(index)}
                              className={`flex min-w-0 items-center gap-1 text-[11px] font-semibold ${
                                isPrimary
                                  ? 'text-blue-600'
                                  : 'text-slate-500 hover:text-blue-600'
                              }`}
                            >
                              <Star
                                size={13}
                                fill={isPrimary ? 'currentColor' : 'none'}
                              />
                              {isPrimary ? 'Utama' : 'Jadikan utama'}
                            </button>

                            <button
                              type="button"
                              onClick={() => removeNewImage(index)}
                              title="Hapus gambar"
                              className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <p className="text-xs text-slate-400">
                {existingImages.length + newImages.length} dari {MAX_IMAGES} gambar.
                Gambar bertanda Utama akan digunakan sebagai gambar utama produk.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={form.is_active}
                  onChange={handleFormChange}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>
                  <span className="block text-sm font-medium text-slate-700">
                    Produk aktif
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-400">
                    Produk dapat ditampilkan di toko.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3">
                <input
                  type="checkbox"
                  name="is_featured"
                  checked={form.is_featured}
                  onChange={handleFormChange}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>
                  <span className="block text-sm font-medium text-slate-700">
                    Produk unggulan
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-400">
                    Tandai sebagai produk pilihan.
                  </span>
                </span>
              </label>
            </div>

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
                  : editingProduct
                    ? 'Simpan Perubahan'
                    : 'Simpan Produk'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
