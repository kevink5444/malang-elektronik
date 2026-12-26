import { useEffect, useState } from 'react';
import { Building2, CreditCard, Phone, Save, Store } from 'lucide-react';
import api from '../../services/api';

const initialForm = {
  store_name: '', tagline: '', address: '', phone: '',
  bank_name: '', bank_account_number: '', bank_account_name: '',
  whatsapp_admin: '', whatsapp_service: '', whatsapp_videotron: '',
  footer_description: '', copyright_text: '',
};

const fields = [
  { key: 'store_name', label: 'Nama toko', required: true },
  { key: 'tagline', label: 'Slogan toko' },
  { key: 'address', label: 'Alamat toko', multiline: true },
  { key: 'phone', label: 'Nomor telepon' },
  { key: 'bank_name', label: 'Nama bank' },
  { key: 'bank_account_number', label: 'Nomor rekening' },
  { key: 'bank_account_name', label: 'Nama pemilik rekening' },
  { key: 'whatsapp_admin', label: 'WhatsApp Admin', hint: 'Format internasional, angka saja. Contoh: 6281234990155.' },
  { key: 'whatsapp_service', label: 'WhatsApp Servis', hint: 'Format internasional, angka saja.' },
  { key: 'whatsapp_videotron', label: 'WhatsApp Videotron', hint: 'Format internasional, angka saja.' },
  { key: 'footer_description', label: 'Deskripsi footer', multiline: true },
  { key: 'copyright_text', label: 'Teks hak cipta' },
];

function Section({ title, description, icon: Icon, children }) {
  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4"><span className="rounded-xl bg-blue-50 p-2 text-blue-700"><Icon size={19} /></span><div><h2 className="text-sm font-bold text-slate-900">{title}</h2><p className="mt-1 text-xs text-slate-500">{description}</p></div></div><div className="grid gap-5 p-5 sm:grid-cols-2">{children}</div></section>;
}

export default function StoreSettingsPage() {
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/admin/settings')
      .then(({ data }) => { if (active) setForm({ ...initialForm, ...data.data.settings }); })
      .catch((err) => { if (active) setError(err.response?.data?.message || 'Pengaturan toko gagal dimuat.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const change = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const save = async (event) => {
    event.preventDefault(); setSaving(true); setMessage(''); setError('');
    try {
      const { data } = await api.put('/admin/settings', form);
      setForm({ ...initialForm, ...data.data.settings });
      setMessage(data.message || 'Pengaturan berhasil disimpan.');
    } catch (err) {
      const errors = err.response?.data?.errors;
      setError(errors ? Object.values(errors).flat().join(' ') : err.response?.data?.message || 'Pengaturan gagal disimpan.');
    } finally { setSaving(false); }
  };

  const renderField = (field) => <label key={field.key} className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-700">{field.label}{field.required && <span className="text-red-500"> *</span>}</span>{field.multiline ? <textarea rows={3} value={form[field.key] || ''} onChange={(e) => change(field.key, e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /> : <input required={field.required} value={form[field.key] || ''} onChange={(e) => change(field.key, e.target.value)} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />}{field.hint && <span className="mt-1 block text-[11px] text-slate-400">{field.hint}</span>}</label>;

  if (loading) return <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Memuat pengaturan toko...</div>;

  return <form onSubmit={save} className="mx-auto max-w-5xl space-y-6">
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-xs font-bold tracking-[0.16em] text-blue-700">KONFIGURASI TOKO</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">Pengaturan Toko</h1><p className="mt-1 text-sm text-slate-500">Kelola informasi pembayaran, Customer Service, dan identitas yang ditampilkan di website.</p></div><button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"><Save size={17} />{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</button></div>
    {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    <Section title="Identitas dan Informasi Toko" description="Informasi utama yang tampil pada website dan bagian footer." icon={Building2}>{fields.filter((f) => ['store_name','tagline','address','phone','footer_description','copyright_text'].includes(f.key)).map(renderField)}</Section>
    <Section title="Pembayaran" description="Informasi rekening bank untuk pembayaran transfer manual." icon={CreditCard}>{fields.filter((f) => ['bank_name','bank_account_number','bank_account_name'].includes(f.key)).map(renderField)}</Section>
    <Section title="Customer Service dan WhatsApp" description="Nomor ini digunakan pada footer dan tombol Order ke CS di halaman produk." icon={Phone}>{fields.filter((f) => f.key.startsWith('whatsapp_')).map(renderField)}</Section>
    <div className="flex justify-end"><button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60"><Store size={17} />{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</button></div>
  </form>;
}
