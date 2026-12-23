
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  Users,
  ShieldCheck,
  UserRound,
  AlertCircle,
  LoaderCircle,
  KeyRound,
  RotateCcw,
  Save,
  LockKeyhole,
} from 'lucide-react';

import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

const PER_PAGE = 10;

const EMPTY_FORM = {
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
  role_id: '',
};

function getErrorMessage(error) {
  const data = error.response?.data;

  if (data?.errors) {
    return Object.values(data.errors).flat().join(' ');
  }

  return data?.message || 'Terjadi kesalahan. Silakan coba kembali.';
}

function formatDate(value) {
  if (!value) return '-';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '-';

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatGroup(value = '') {
  return value
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function RoleBadge({ role, roleName }) {
  const styles = {
    'super-admin': 'bg-purple-50 text-purple-700 ring-purple-200',
    admin: 'bg-blue-50 text-blue-700 ring-blue-200',
    customer: 'bg-slate-100 text-slate-600 ring-slate-200',
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        styles[role] || 'bg-indigo-50 text-indigo-700 ring-indigo-200'
      }`}
    >
      {roleName || formatGroup(role || 'Belum memiliki role')}
    </span>
  );
}

function AlertMessage({ message, type = 'error' }) {
  if (!message) return null;

  const styles =
    type === 'success'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : 'border-red-200 bg-red-50 text-red-700';

  return (
    <div className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${styles}`}>
      {type === 'success' ? (
        <ShieldCheck size={18} className="mt-0.5 shrink-0" />
      ) : (
        <AlertCircle size={18} className="mt-0.5 shrink-0" />
      )}
      <span>{message}</span>
    </div>
  );
}

function UserModal({
  open,
  mode,
  user,
  currentUser,
  roles,
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const isEdit = mode === 'edit';

  const availableRoles = useMemo(
    () =>
      roles.filter(
        (role) =>
          role.slug !== 'super-admin' ||
          currentUser?.role === 'super-admin',
      ),
    [roles, currentUser],
  );

  useEffect(() => {
    if (!open) return;

    setError('');

    if (isEdit && user) {
      setForm({
        name: user.name || '',
        email: user.email || '',
        password: '',
        password_confirmation: '',
        role_id: String(user.role_id || ''),
      });
    } else {
      const defaultRole = availableRoles.find(
        (role) => role.slug === 'customer',
      );

      setForm({
        ...EMPTY_FORM,
        role_id: defaultRole ? String(defaultRole.id) : '',
      });
    }
  }, [open, isEdit, user, availableRoles]);

  if (!open) return null;

  const protectedUser = user?.role === 'super-admin';

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError('');

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      role_id: Number(form.role_id),
    };

    if (!isEdit || form.password) {
      payload.password = form.password;
      payload.password_confirmation = form.password_confirmation;
    }

    try {
      if (isEdit) {
        await api.put(`/admin/users/${user.id}`, payload);
      } else {
        await api.post('/admin/users', payload);
      }

      await onSaved(isEdit);
      onClose();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <section className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              {isEdit ? 'Edit Pengguna' : 'Tambah Pengguna'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {isEdit
                ? 'Perbarui informasi akun pengguna.'
                : 'Tambahkan akun baru ke sistem MalangElektronik.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup modal"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && <AlertMessage message={error} />}

          {protectedUser && (
            <AlertMessage
              message="Akun Super Admin dilindungi dan tidak dapat diubah melalui modul ini."
            />
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Nama lengkap
            </label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              minLength={3}
              maxLength={100}
              disabled={protectedUser}
              autoComplete="name"
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
              placeholder="Masukkan nama pengguna"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Alamat email
            </label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              maxLength={255}
              disabled={protectedUser}
              autoComplete="email"
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
              placeholder="nama@email.com"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Role pengguna
            </label>
            <select
              name="role_id"
              value={form.role_id}
              onChange={handleChange}
              required
              disabled={protectedUser}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
            >
              <option value="" disabled>
                Pilih role pengguna
              </option>

              {availableRoles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <p className="mb-3 text-sm font-semibold text-slate-700">
              {isEdit ? 'Ubah password (opsional)' : 'Password akun'}
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  Password
                </label>
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  required={!isEdit}
                  minLength={12}
                  disabled={protectedUser}
                  autoComplete="new-password"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                  placeholder="Minimal 12 karakter"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  Konfirmasi password
                </label>
                <input
                  type="password"
                  name="password_confirmation"
                  value={form.password_confirmation}
                  onChange={handleChange}
                  required={!isEdit || Boolean(form.password)}
                  minLength={12}
                  disabled={protectedUser}
                  autoComplete="new-password"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                  placeholder="Ulangi password"
                />
              </div>
            </div>

            <p className="mt-2 text-xs text-slate-400">
              Password minimal 12 karakter. Kosongkan saat edit jika tidak ingin menggantinya.
            </p>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Batal
            </button>

            {!protectedUser && (
              <button
                type="submit"
                disabled={saving || !form.role_id}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving && <LoaderCircle size={16} className="animate-spin" />}
                {saving ? 'Menyimpan...' : 'Simpan Pengguna'}
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}

function DeleteModal({ user, deleting, error, onClose, onConfirm }) {
  if (!user) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/50 p-4">
      <section className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
          <Trash2 size={21} />
        </div>

        <h2 className="mt-4 text-lg font-bold text-slate-800">
          Hapus pengguna?
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          Anda akan menghapus akun{' '}
          <strong className="text-slate-700">{user.name}</strong>.
          Tindakan ini tidak dapat dibatalkan.
        </p>

        {error && (
          <div className="mt-3">
            <AlertMessage message={error} />
          </div>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Batal
          </button>

          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {deleting && <LoaderCircle size={15} className="animate-spin" />}
            {deleting ? 'Menghapus...' : 'Ya, hapus'}
          </button>
        </div>
      </section>
    </div>
  );
}

function PermissionModal({ user, onClose, onSaved }) {
  const [permissionGroups, setPermissionGroups] = useState([]);
  const [overrides, setOverrides] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadPermissions = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [allResponse, directResponse] = await Promise.all([
        api.get('/admin/permissions'),
        api.get(`/admin/users/${user.id}/permissions`),
      ]);

      const groups = allResponse.data?.data?.groups || [];
      const directPermissions =
        directResponse.data?.data?.permissions || [];

      const initialOverrides = {};

      directPermissions.forEach((permission) => {
        initialOverrides[permission.id] = Boolean(permission.is_granted);
      });

      setPermissionGroups(groups);
      setOverrides(initialOverrides);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    loadPermissions();
  }, [loadPermissions]);

  const totalPermissions = useMemo(
    () =>
      permissionGroups.reduce(
        (total, group) => total + (group.permissions?.length || 0),
        0,
      ),
    [permissionGroups],
  );

  const overrideCount = Object.keys(overrides).length;

  const changeOverride = (permissionId, value) => {
    setOverrides((previous) => {
      const next = { ...previous };

      if (value === 'inherit') {
        delete next[permissionId];
      } else {
        next[permissionId] = value === 'grant';
      }

      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setNotice('');

    const permissions = Object.entries(overrides).map(
      ([permissionId, isGranted]) => ({
        permission_id: Number(permissionId),
        is_granted: isGranted,
      }),
    );

    try {
      await api.put(`/admin/users/${user.id}/permissions`, {
        permissions,
      });

      setNotice('Permission khusus pengguna berhasil disimpan.');
      await onSaved();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    const confirmed = window.confirm(
      'Hapus seluruh permission khusus pengguna ini dan kembali menggunakan pengaturan role?',
    );

    if (!confirmed) return;

    setResetting(true);
    setError('');
    setNotice('');

    try {
      await api.delete(`/admin/users/${user.id}/permissions`);

      setOverrides({});
      setNotice('Permission khusus berhasil direset ke pengaturan role.');
      await onSaved();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-5">
      <section className="my-auto flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
              <KeyRound size={20} />
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-800">
                Permission Pengguna
              </h2>
              <p className="truncate text-xs text-slate-500">
                {user.name} · {user.role_name || user.role}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving || resetting}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
            aria-label="Tutup"
          >
            <X size={19} />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-6">
          <div className="mb-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Total permission</p>
              <p className="mt-1 text-xl font-bold text-slate-800">
                {totalPermissions}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Override aktif</p>
              <p className="mt-1 text-xl font-bold text-indigo-600">
                {overrideCount}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Pengaturan dasar</p>
              <p className="mt-1 text-sm font-semibold text-slate-700">
                Role {user.role_name || user.role}
              </p>
            </div>
          </div>

          <div className="mb-5 rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs leading-5 text-blue-700">
            <strong>Informasi:</strong> Ikuti Role menggunakan permission
            bawaan role. Izinkan memberikan akses tambahan kepada pengguna.
            Tolak mencabut akses tertentu dari pengguna tersebut.
          </div>

          {error && <AlertMessage message={error} />}
          {notice && (
            <div className="mb-4">
              <AlertMessage message={notice} type="success" />
            </div>
          )}

          {loading ? (
            <div className="py-14 text-center">
              <LoaderCircle
                size={26}
                className="mx-auto animate-spin text-blue-600"
              />
              <p className="mt-3 text-sm text-slate-500">
                Memuat permission...
              </p>
            </div>
          ) : permissionGroups.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Data permission belum tersedia.
            </div>
          ) : (
            <div className="space-y-5">
              {permissionGroups.map((group) => (
                <div
                  key={group.name || group.group}
                  className="overflow-hidden rounded-xl border border-slate-200"
                >
                  <div className="flex items-center justify-between bg-slate-50 px-4 py-3">
                    <h3 className="text-sm font-semibold text-slate-800">
                      {group.label || formatGroup(group.name || group.group)}
                    </h3>

                    <span className="text-xs text-slate-400">
                      {group.permissions?.length || 0} permission
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {(group.permissions || []).map((permission) => {
                      const value = Object.hasOwn(overrides, permission.id)
                        ? overrides[permission.id]
                          ? 'grant'
                          : 'revoke'
                        : 'inherit';

                      return (
                        <div
                          key={permission.id}
                          className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-700">
                              {permission.name}
                            </p>

                            {permission.description && (
                              <p className="mt-1 text-xs leading-5 text-slate-400">
                                {permission.description}
                              </p>
                            )}

                            <p className="mt-1 text-[11px] text-slate-400">
                              {permission.slug || `ID: ${permission.id}`}
                            </p>
                          </div>

                          <select
                            value={value}
                            onChange={(event) =>
                              changeOverride(
                                permission.id,
                                event.target.value,
                              )
                            }
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-500 sm:w-40"
                          >
                            <option value="inherit">Ikuti Role</option>
                            <option value="grant">Izinkan</option>
                            <option value="revoke">Tolak</option>
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <button
            type="button"
            onClick={handleReset}
            disabled={loading || resetting || saving || overrideCount === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {resetting ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <RotateCcw size={15} />
            )}
            Reset ke Role
          </button>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving || resetting}
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Tutup
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={loading || saving || resetting}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <Save size={15} />
              )}
              {saving ? 'Menyimpan...' : 'Simpan Permission'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function UsersPage() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);

  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: PER_PAGE,
    total: 0,
  });

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [selectedUser, setSelectedUser] = useState(null);

  const [permissionUser, setPermissionUser] = useState(null);

  const [deleteUser, setDeleteUser] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadRoles = useCallback(async () => {
    try {
      const response = await api.get('/admin/roles');
      setRoles(response.data?.data?.roles || []);
    } catch (error) {
      setPageError(getErrorMessage(error));
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setPageError('');

    try {
      const response = await api.get('/admin/users', {
        params: {
          search: search || undefined,
          role: roleFilter || undefined,
          per_page: PER_PAGE,
          page,
        },
      });

      const data = response.data?.data;

      setUsers(data?.users || []);
      setPagination(
        data?.pagination || {
          current_page: 1,
          last_page: 1,
          per_page: PER_PAGE,
          total: 0,
        },
      );
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, page]);

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const openCreateModal = () => {
    setModalMode('create');
    setSelectedUser(null);
    setModalOpen(true);
  };

  const openEditModal = (selected) => {
    if (selected.role === 'super-admin') return;

    setModalMode('edit');
    setSelectedUser(selected);
    setModalOpen(true);
  };

  const handleSaved = async (isEdit) => {
    setNotice(
      isEdit
        ? 'Data pengguna berhasil diperbarui.'
        : 'Pengguna berhasil ditambahkan.',
    );

    if (!isEdit && page !== 1) {
      setPage(1);
    } else {
      await loadUsers();
    }
  };

  const handleDelete = async () => {
    if (!deleteUser) return;

    setDeleting(true);
    setDeleteError('');

    try {
      await api.delete(`/admin/users/${deleteUser.id}`);

      setNotice('Pengguna berhasil dihapus.');
      setDeleteUser(null);

      if (users.length === 1 && page > 1) {
        setPage((previous) => previous - 1);
      } else {
        await loadUsers();
      }
    } catch (error) {
      setDeleteError(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  const canDelete = (item) =>
    item.id !== currentUser?.id && item.role !== 'super-admin';

  const adminCount = users.filter(
    (item) => item.role === 'admin',
  ).length;

  const customerCount = users.filter(
    (item) => item.role === 'customer',
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold tracking-wide text-blue-600">
            ADMINISTRASI
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-800">
            Manajemen Pengguna
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola akun, informasi, role, dan hak akses pengguna toko.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          <Plus size={17} />
          Tambah Pengguna
        </button>
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Tutup pemberitahuan"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {pageError && <AlertMessage message={pageError} />}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Pengguna</p>
              <p className="mt-2 text-2xl font-bold text-slate-800">
                {pagination.total}
              </p>
            </div>
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <Users size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Admin</p>
              <p className="mt-2 text-2xl font-bold text-slate-800">
                {adminCount}
              </p>
            </div>
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <ShieldCheck size={22} />
            </div>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Pada halaman yang sedang ditampilkan
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Customer</p>
              <p className="mt-2 text-2xl font-bold text-slate-800">
                {customerCount}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <UserRound size={22} />
            </div>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Pada halaman yang sedang ditampilkan
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Halaman Aktif</p>
              <p className="mt-2 text-2xl font-bold text-slate-800">
                {pagination.current_page} / {pagination.last_page}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
              <KeyRound size={22} />
            </div>
          </div>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-800">
              Daftar Pengguna
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Data pengguna yang tersimpan di database.
            </p>
          </div>

          <button
            type="button"
            onClick={loadUsers}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={loading ? 'animate-spin' : ''}
            />
            Refresh
          </button>
        </div>

        <div className="grid gap-3 border-b border-slate-100 p-4 md:grid-cols-[1fr_220px]">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Cari nama atau email pengguna..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-500"
          >
            <option value="">Semua Role</option>
            {roles.map((role) => (
              <option key={role.id} value={role.slug}>
                {role.name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3">Pengguna</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Tanggal Bergabung</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-5 py-14 text-center">
                    <LoaderCircle
                      size={24}
                      className="mx-auto animate-spin text-blue-600"
                    />
                    <p className="mt-3 text-sm text-slate-500">
                      Memuat data pengguna...
                    </p>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-14 text-center">
                    <UserRound
                      size={28}
                      className="mx-auto text-slate-300"
                    />
                    <p className="mt-3 text-sm font-medium text-slate-600">
                      Pengguna tidak ditemukan
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Coba ubah kata pencarian atau filter role.
                    </p>
                  </td>
                </tr>
              ) : (
                users.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">
                          {item.name?.charAt(0)?.toUpperCase() || 'U'}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {item.name}
                            {item.id === currentUser?.id && (
                              <span className="ml-2 text-[10px] font-medium text-blue-600">
                                Anda
                              </span>
                            )}
                          </p>
                          <p className="mt-1 truncate text-xs text-slate-500">
                            {item.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <RoleBadge
                        role={item.role}
                        roleName={item.role_name}
                      />
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-500">
                      {formatDate(item.created_at)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          disabled={item.role === 'super-admin'}
                          title={
                            item.role === 'super-admin'
                              ? 'Akun Super Admin dilindungi'
                              : 'Edit pengguna'
                          }
                          className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setPermissionUser(item)}
                          disabled={item.role === 'super-admin'}
                          title={
                            item.role === 'super-admin'
                              ? 'Permission Super Admin dilindungi'
                              : 'Atur permission pengguna'
                          }
                          className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <LockKeyhole size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError('');
                            setDeleteUser(item);
                          }}
                          disabled={!canDelete(item)}
                          title={
                            !canDelete(item)
                              ? 'Akun ini dilindungi'
                              : 'Hapus pengguna'
                          }
                          className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Menampilkan {users.length} dari {pagination.total} pengguna
          </p>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() =>
                setPage((previous) => Math.max(1, previous - 1))
              }
              disabled={page <= 1 || loading}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Halaman sebelumnya"
            >
              <ChevronLeft size={17} />
            </button>

            <span className="px-2 text-xs text-slate-500">
              Halaman {pagination.current_page} dari {pagination.last_page}
            </span>

            <button
              type="button"
              onClick={() =>
                setPage((previous) =>
                  Math.min(pagination.last_page, previous + 1),
                )
              }
              disabled={page >= pagination.last_page || loading}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Halaman berikutnya"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </section>

      <UserModal
        open={modalOpen}
        mode={modalMode}
        user={selectedUser}
        currentUser={currentUser}
        roles={roles}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
      />

      {permissionUser && (
        <PermissionModal
          user={permissionUser}
          onClose={() => setPermissionUser(null)}
          onSaved={loadUsers}
        />
      )}

      <DeleteModal
        user={deleteUser}
        deleting={deleting}
        error={deleteError}
        onClose={() => {
          if (!deleting) {
            setDeleteUser(null);
            setDeleteError('');
          }
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
}
