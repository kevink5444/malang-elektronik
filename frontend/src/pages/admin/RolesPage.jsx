
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Save,
  LockKeyhole,
  Users,
  KeyRound,
  Check,
  AlertCircle,
  LoaderCircle,
  AlertTriangle,
} from 'lucide-react';

import api from '../../services/api';

const EMPTY_FORM = {
  name: '',
  slug: '',
  description: '',
};

const formatGroup = (value = '') =>
  value
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function RolesPage() {
  const [roles, setRoles] = useState([]);
  const [permissionGroups, setPermissionGroups] = useState([]);
  const [activeTab, setActiveTab] = useState('roles');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [permissionRole, setPermissionRole] = useState(null);
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [permissionLoading, setPermissionLoading] = useState(false);

  const [deleteRole, setDeleteRole] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [rolesResponse, permissionsResponse] = await Promise.all([
        api.get('/admin/roles'),
        api.get('/admin/permissions'),
      ]);

      setRoles(rolesResponse.data.data.roles || []);
      setPermissionGroups(permissionsResponse.data.data.groups || []);
    } catch (err) {
      console.error('Gagal memuat data role:', err);

      setError(
        err.response?.data?.message ||
          'Data role dan permission gagal dimuat.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredRoles = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return roles;

    return roles.filter((role) =>
      [role.name, role.slug, role.description]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(keyword)),
    );
  }, [roles, search]);

  const totalPermissions = useMemo(
    () =>
      permissionGroups.reduce(
        (total, group) => total + (group.permissions?.length || 0),
        0,
      ),
    [permissionGroups],
  );

  const showMessage = (message) => {
    setSuccess(message);
    setError('');
  };

  const openCreateForm = () => {
    setEditingRole(null);
    setForm({ ...EMPTY_FORM });
    setFormOpen(true);
    setError('');
  };

  const openEditForm = (role) => {
    setEditingRole(role);

    setForm({
      name: role.name || '',
      slug: role.slug || '',
      description: role.description || '',
    });

    setFormOpen(true);
    setError('');
  };

  const closeForm = () => {
    if (saving) return;

    setFormOpen(false);
    setEditingRole(null);
    setForm({ ...EMPTY_FORM });
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSaveRole = async (event) => {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError('');

    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        description: form.description.trim() || null,
      };

      if (editingRole) {
        await api.put(`/admin/roles/${editingRole.id}`, payload);
        showMessage('Role berhasil diperbarui.');
      } else {
        await api.post('/admin/roles', payload);
        showMessage('Role berhasil ditambahkan.');
      }

      setFormOpen(false);
      setEditingRole(null);
      setForm({ ...EMPTY_FORM });

      await loadData();
    } catch (err) {
      console.error('Gagal menyimpan role:', err);

      const validationErrors = err.response?.data?.errors;
      const firstValidationError = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : null;

      setError(
        firstValidationError ||
          err.response?.data?.message ||
          'Role gagal disimpan.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRole = async () => {
    if (!deleteRole || saving) return;

    setSaving(true);
    setError('');

    try {
      await api.delete(`/admin/roles/${deleteRole.id}`);

      const deletedName = deleteRole.name;
      setDeleteRole(null);

      showMessage(`Role ${deletedName} berhasil dihapus.`);

      await loadData();
    } catch (err) {
      console.error('Gagal menghapus role:', err);

      setError(
        err.response?.data?.message ||
          'Role gagal dihapus.',
      );
    } finally {
      setSaving(false);
    }
  };

  const openPermissionEditor = async (role) => {
    setPermissionRole(role);
    setSelectedPermissions([]);
    setPermissionLoading(true);
    setError('');

    try {
      const response = await api.get(`/admin/roles/${role.id}`);
      const permissions = response.data.data.role.permissions || [];

      setSelectedPermissions(
        permissions.map((permission) => permission.id),
      );
    } catch (err) {
      console.error('Gagal mengambil permission role:', err);

      setError(
        err.response?.data?.message ||
          'Permission role gagal dimuat.',
      );

      setPermissionRole(null);
    } finally {
      setPermissionLoading(false);
    }
  };

  const closePermissionEditor = () => {
    if (saving) return;

    setPermissionRole(null);
    setSelectedPermissions([]);
  };

  const togglePermission = (permissionId) => {
    setSelectedPermissions((current) =>
      current.includes(permissionId)
        ? current.filter((id) => id !== permissionId)
        : [...current, permissionId],
    );
  };

  const toggleGroup = (group) => {
    const groupIds = group.permissions.map((item) => item.id);

    const allSelected = groupIds.every((id) =>
      selectedPermissions.includes(id),
    );

    setSelectedPermissions((current) =>
      allSelected
        ? current.filter((id) => !groupIds.includes(id))
        : [...new Set([...current, ...groupIds])],
    );
  };

  const selectAllPermissions = () => {
    setSelectedPermissions(
      permissionGroups.flatMap((group) =>
        group.permissions.map((item) => item.id),
      ),
    );
  };

  const handleSavePermissions = async () => {
    if (!permissionRole || saving || permissionLoading) return;

    setSaving(true);
    setError('');

    try {
      await api.put(
        `/admin/roles/${permissionRole.id}/permissions`,
        {
          permissions: selectedPermissions,
        },
      );

      const roleName = permissionRole.name;

      setPermissionRole(null);
      setSelectedPermissions([]);

      showMessage(
        `Permission role ${roleName} berhasil diperbarui.`,
      );

      await loadData();
    } catch (err) {
      console.error('Gagal menyimpan permission:', err);

      setError(
        err.response?.data?.message ||
          'Permission gagal diperbarui.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full min-w-0 max-w-full space-y-6">

      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Administrasi
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-800">
            Role & Permission
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Atur role dan hak akses pengguna sistem.
          </p>
        </div>

        {activeTab === 'roles' && (
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus size={17} />
            Tambah Role
          </button>
        )}
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />

          <span className="min-w-0 flex-1">{error}</span>

          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Tutup pesan error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Success message */}
      {success && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <span>{success}</span>

          <button
            type="button"
            onClick={() => setSuccess('')}
            aria-label="Tutup pesan"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Role</p>

              <p className="mt-2 text-2xl font-bold text-slate-800">
                {loading ? '—' : roles.length}
              </p>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <ShieldCheck size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Permission</p>

              <p className="mt-2 text-2xl font-bold text-slate-800">
                {loading ? '—' : totalPermissions}
              </p>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <KeyRound size={22} />
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="w-full min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 pt-3 sm:px-5">
          <button
            type="button"
            onClick={() => setActiveTab('roles')}
            className={`border-b-2 px-3 py-3 text-sm font-semibold transition ${
              activeTab === 'roles'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Daftar Role
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('permissions')}
            className={`border-b-2 px-3 py-3 text-sm font-semibold transition ${
              activeTab === 'permissions'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Daftar Permission
          </button>
        </div>

        {activeTab === 'roles' ? (
          <>
            {/* Search and refresh */}
            <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari nama atau slug role..."
                  className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <button
                type="button"
                onClick={loadData}
                disabled={loading}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={15}
                  className={loading ? 'animate-spin' : ''}
                />
                Refresh
              </button>
            </div>

            {/* Role table */}
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Role</th>
                    <th className="px-5 py-4">Pengguna</th>
                    <th className="px-5 py-4">Permission</th>
                    <th className="px-5 py-4">Jenis</th>
                    <th className="px-5 py-4 text-right">Aksi</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-12 text-center text-sm text-slate-500"
                      >
                        <LoaderCircle
                          size={20}
                          className="mx-auto mb-2 animate-spin"
                        />
                        Memuat data role...
                      </td>
                    </tr>
                  ) : filteredRoles.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-12 text-center text-sm text-slate-500"
                      >
                        Tidak ada role yang ditemukan.
                      </td>
                    </tr>
                  ) : (
                    filteredRoles.map((role) => (
                      <tr
                        key={role.id}
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold text-slate-800">
                            {role.name}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {role.slug}
                          </p>

                          {role.description && (
                            <p className="mt-1 max-w-xs text-xs text-slate-500">
                              {role.description}
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                            <Users size={15} />
                            {role.users_count ?? 0}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="text-sm font-medium text-slate-700">
                            {role.slug === 'super-admin'
                              ? 'Semua'
                              : role.permissions_count ?? 0}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          {role.is_system ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-700">
                              <LockKeyhole size={12} />
                              Sistem
                            </span>
                          ) : (
                            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                              Kustom
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            {role.slug !== 'super-admin' && (
                              <button
                                type="button"
                                onClick={() => openPermissionEditor(role)}
                                title="Atur permission"
                                className="rounded-lg border border-slate-200 p-2 text-violet-600 transition hover:bg-violet-50"
                              >
                                <KeyRound size={15} />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => openEditForm(role)}
                              disabled={role.is_system}
                              title={
                                role.is_system
                                  ? 'Role sistem tidak dapat diubah'
                                  : 'Edit role'
                              }
                              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteRole(role)}
                              disabled={role.is_system}
                              title={
                                role.is_system
                                  ? 'Role sistem tidak dapat dihapus'
                                  : 'Hapus role'
                              }
                              className="rounded-lg border border-slate-200 p-2 text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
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

            {!loading && (
              <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
                Menampilkan {filteredRoles.length} dari {roles.length} role.
              </div>
            )}
          </>
        ) : (
          /* Permission catalog */
          <div className="space-y-4 p-4 sm:p-5">
            {loading ? (
              <div className="py-12 text-center text-sm text-slate-500">
                <LoaderCircle
                  size={22}
                  className="mx-auto mb-2 animate-spin"
                />
                Memuat permission...
              </div>
            ) : permissionGroups.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Data permission belum tersedia.
              </div>
            ) : (
              permissionGroups.map((group) => (
                <section
                  key={group.group}
                  className="overflow-hidden rounded-xl border border-slate-200"
                >
                  <div className="flex items-center justify-between bg-slate-50 px-4 py-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-800">
                        {group.label || formatGroup(group.group)}
                      </h3>

                      <p className="mt-0.5 text-xs text-slate-500">
                        {group.permissions.length} permission
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {group.permissions.map((permission) => (
                      <div
                        key={permission.id}
                        className="flex flex-col justify-between gap-2 px-4 py-3 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <p className="break-words text-sm font-medium text-slate-700">
                            {permission.name}
                          </p>

                          {permission.description && (
                            <p className="mt-1 text-xs text-slate-500">
                              {permission.description}
                            </p>
                          )}
                        </div>

                        <span className="shrink-0 text-xs text-slate-400">
                          {permission.roles_count ?? 0} role menggunakan
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              ))
            )}
          </div>
        )}
      </div>

      {/* Create / Edit Role Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4">
          <form
            onSubmit={handleSaveRole}
            className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  {editingRole ? 'Edit Role' : 'Tambah Role'}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Lengkapi informasi role pengguna.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                aria-label="Tutup form"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {error && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              <div>
                <label
                  htmlFor="role-name"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Nama Role <span className="text-red-500">*</span>
                </label>

                <input
                  id="role-name"
                  name="name"
                  value={form.name}
                  onChange={handleFormChange}
                  required
                  minLength={3}
                  maxLength={100}
                  placeholder="Contoh: Manajer Toko"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="role-slug"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Slug Role
                </label>

                <input
                  id="role-slug"
                  name="slug"
                  value={form.slug}
                  onChange={handleFormChange}
                  maxLength={100}
                  placeholder="Kosongkan untuk dibuat otomatis"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <p className="mt-1 text-xs text-slate-400">
                  Gunakan huruf, angka, tanda hubung, atau garis bawah.
                </p>
              </div>

              <div>
                <label
                  htmlFor="role-description"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Deskripsi
                </label>

                <textarea
                  id="role-description"
                  name="description"
                  value={form.description}
                  onChange={handleFormChange}
                  rows={3}
                  maxLength={1000}
                  placeholder="Jelaskan tanggung jawab role ini..."
                  className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {saving ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}

                {saving ? 'Menyimpan...' : 'Simpan Role'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Permission Editor Modal */}
      {permissionRole && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 sm:p-5">
          <div className="relative flex max-h-[92dvh] min-h-0 w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">

            {/* Modal Header */}
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 px-4 py-4 sm:px-6">
              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <ShieldCheck size={20} />
                  </div>

                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-slate-800">
                      Atur Permission
                    </h2>

                    <p className="text-xs text-slate-500">
                      Kelola hak akses berdasarkan role pengguna.
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-sm text-slate-600">
                  Role: <strong>{permissionRole.name}</strong>
                </p>
              </div>

              <button
                type="button"
                onClick={closePermissionEditor}
                disabled={saving}
                aria-label="Tutup modal permission"
                className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            {/* Selection Summary */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
              <div>
                <p className="text-sm font-semibold text-slate-700">
                  Permission dipilih
                </p>

                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedPermissions.length} dari {totalPermissions} permission
                </p>
              </div>

              <button
                type="button"
                onClick={selectAllPermissions}
                disabled={permissionLoading || saving}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50 disabled:opacity-50"
              >
                Pilih semua permission
              </button>
            </div>

            {/* Permission List */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5">
              {permissionLoading ? (
                <div className="flex flex-col items-center justify-center py-16 text-sm text-slate-500">
                  <LoaderCircle
                    size={26}
                    className="mb-3 animate-spin text-blue-600"
                  />
                  Memuat permission role...
                </div>
              ) : permissionGroups.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Data permission belum tersedia.
                </div>
              ) : (
                <div className="space-y-4">
                  {permissionGroups.map((group) => {
                    const groupIds = group.permissions.map(
                      (item) => item.id,
                    );

                    const selectedCount = groupIds.filter((id) =>
                      selectedPermissions.includes(id),
                    ).length;

                    const allSelected =
                      groupIds.length > 0 &&
                      selectedCount === groupIds.length;

                    return (
                      <section
                        key={group.group}
                        className="min-w-0 overflow-hidden rounded-xl border border-slate-200"
                      >
                        {/* Group Header */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3">
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-800">
                              {group.label || formatGroup(group.group)}
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                              {selectedCount} dari {groupIds.length} dipilih
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleGroup(group)}
                            disabled={permissionLoading || saving}
                            className="shrink-0 rounded-md px-3 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50 disabled:opacity-50"
                          >
                            {allSelected
                              ? 'Batalkan semua'
                              : 'Pilih semua'}
                          </button>
                        </div>

                        {/* Permission Cards */}
                        <div className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2">
                          {group.permissions.map((permission) => {
                            const checked = selectedPermissions.includes(
                              permission.id,
                            );

                            return (
                              <label
                                key={permission.id}
                                className={`flex min-w-0 cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                                  checked
                                    ? 'border-blue-300 bg-blue-50'
                                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={permissionLoading || saving}
                                  onChange={() =>
                                    togglePermission(permission.id)
                                  }
                                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                />

                                <span className="min-w-0 flex-1">
                                  <span className="block break-all text-xs font-semibold text-slate-700">
                                    {permission.name}
                                  </span>

                                  {permission.description && (
                                    <span className="mt-1 block break-words text-xs leading-5 text-slate-500">
                                      {permission.description}
                                    </span>
                                  )}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </section>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-slate-200 bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <button
                type="button"
                onClick={() => setSelectedPermissions([])}
                disabled={saving || permissionLoading}
                className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                Hapus semua pilihan
              </button>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closePermissionEditor}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Batal
                </button>

                <button
                  type="button"
                  onClick={handleSavePermissions}
                  disabled={saving || permissionLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <Check size={16} />
                  )}

                  {saving ? 'Menyimpan...' : 'Simpan Permission'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Role Confirmation */}
      {deleteRole && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <AlertTriangle size={24} />
            </div>

            <h2 className="mt-4 text-lg font-bold text-slate-800">
              Hapus Role?
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Apakah Anda yakin ingin menghapus role{' '}
              <strong className="text-slate-700">
                {deleteRole.name}
              </strong>
              ? Tindakan ini tidak dapat dibatalkan.
            </p>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteRole(null)}
                disabled={saving}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleDeleteRole}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {saving && (
                  <LoaderCircle size={16} className="animate-spin" />
                )}

                {saving ? 'Menghapus...' : 'Ya, Hapus Role'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
