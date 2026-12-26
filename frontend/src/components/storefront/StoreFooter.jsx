import { useEffect, useState } from 'react';
import { MapPin, Phone, MessageCircle, CreditCard } from 'lucide-react';
import api from '../../services/api';

const fallback = {
  store_name: 'MalangElektronik.com',
  tagline: 'Mitra Anda Sejak 2001, Teknologi Terpercaya, Layanan Tanpa Batas.',
  address: 'Jalan Sarangan 1H (Ruko Sarangan), Lowokwaru, Malang',
  phone: '0341-491442',
  bank_name: 'BCA',
  bank_account_number: '011-347-1007',
  bank_account_name: 'RYAN DIRDA FAHRUDIN',
  whatsapp_admin: '6281234990155',
  whatsapp_service: '6285179723577',
  whatsapp_videotron: '62811365806',
  footer_description: 'Temukan kebutuhan elektronik Anda dengan pengalaman belanja yang mudah dan nyaman.',
  copyright_text: 'MalangElektronik.com. Hak cipta dilindungi.',
};

const whatsappUrl = (number) => number ? `https://wa.me/${number}` : null;

export default function StoreFooter() {
  const [settings, setSettings] = useState(fallback);
  useEffect(() => {
    let active = true;
    api.get('/storefront/settings')
      .then(({ data }) => { if (active) setSettings({ ...fallback, ...data.data.settings }); })
      .catch(() => {})
    return () => { active = false; };
  }, []);

  const contacts = [
    { label: 'Admin', number: settings.whatsapp_admin },
    { label: 'Servis', number: settings.whatsapp_service },
    { label: 'Videotron', number: settings.whatsapp_videotron },
  ];

  return <footer className="mt-16 bg-slate-950 text-slate-300">
    <div className="mx-auto grid max-w-7xl gap-9 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
      <section><h2 className="text-sm font-extrabold uppercase text-white">Information</h2><p className="mt-5 text-lg font-extrabold text-white">{settings.store_name}</p><p className="mt-3 text-sm leading-6 text-slate-400">{settings.footer_description}</p><p className="mt-3 text-xs leading-5 text-slate-500">{settings.tagline}</p></section>
      <section><h2 className="text-sm font-extrabold uppercase text-white">Pembayaran</h2><div className="mt-5 flex items-start gap-3"><CreditCard size={20} className="mt-0.5 shrink-0 text-blue-400"/><div><p className="font-bold text-white">{settings.bank_name || 'Bank'}</p><p className="mt-1 text-sm">{settings.bank_account_number}</p><p className="text-sm">a.n. {settings.bank_account_name}</p></div></div></section>
      <section><h2 className="text-sm font-extrabold uppercase text-white">Customer Service</h2><a href={`tel:${(settings.phone || '').replace(/[^\d+]/g, '')}`} className="mt-5 flex items-center gap-3 text-sm hover:text-white"><Phone size={18} className="text-emerald-400"/>Telpon {settings.phone}</a><div className="mt-4 space-y-3">{contacts.map((contact) => <a key={contact.label} href={whatsappUrl(contact.number)} target="_blank" rel="noreferrer" className="flex items-center gap-3 text-sm hover:text-white"><MessageCircle size={18} className="shrink-0 text-emerald-400"/><span>{contact.label} {contact.number ? `+${contact.number}` : 'Belum diatur'}</span></a>)}</div></section>
      <section><h2 className="text-sm font-extrabold uppercase text-white">Tentang Kami</h2><p className="mt-5 font-bold text-white">{settings.store_name}</p><p className="mt-3 flex items-start gap-2 text-sm leading-6"><MapPin size={17} className="mt-1 shrink-0 text-blue-400"/>{settings.address}</p><p className="mt-4 text-xs text-slate-500">© {new Date().getFullYear()} {settings.copyright_text}</p></section>
    </div>
    <div className="border-t border-slate-800 px-4 py-4 text-center text-xs text-slate-500">Website resmi {settings.store_name}</div>
  </footer>;
}
