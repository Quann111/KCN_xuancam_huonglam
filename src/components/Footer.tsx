import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

const links = [
  { key: 'location', id: 'vi-tri' },
  { key: 'infrastructure', id: 'ha-tang' },
  { key: 'scale', id: 'quy-mo' },
  { key: 'news', id: 'tin-tuc' },
] as const;

export default function Footer() {
  const { t, img } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const goToSection = (id: string) => location.pathname === '/' ? document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }) : navigate({ pathname: '/', hash: id });

  return <footer className="bg-slate-900 py-16 text-slate-300">
    <div className="container mx-auto grid grid-cols-1 gap-10 px-4 md:grid-cols-2 lg:grid-cols-4">
      <div className="space-y-5"><Link to="/" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="cursor-pointer"><img src={img('logo', `${import.meta.env.BASE_URL}image/LOGO4.png`)} alt="D-Park Group" width="200" height="60" className="h-16 w-auto brightness-110" /></Link><p className="text-sm leading-relaxed">{t.vision.quote}</p></div>
      <div><h2 className="mb-5 font-bold text-white">{t.footer.quickLinks}</h2><div className="flex flex-col items-start gap-3 text-sm">{links.map((link) => <button key={link.id} onClick={() => goToSection(link.id)} className="text-left hover:text-cyan-400">{t.footerLinks[link.key]}</button>)}<Link to="/tin-tuc" className="hover:text-cyan-400">{t.footerLinks.newsEvents}</Link><Link to="/giai-doan-1" className="hover:text-cyan-400">{t.phase.phase1}</Link><Link to="/giai-doan-2" className="hover:text-cyan-400">{t.phase.phase2}</Link><Link to="/gioi-thieu-d-park-group" className="hover:text-cyan-400">{t.footerLinks.about}</Link></div></div>
      <div><h2 className="mb-5 font-bold text-white">{t.footer.fields}</h2><ul className="space-y-3 text-sm"><li>{t.footer.field1}</li><li>{t.footer.field2}</li><li>{t.footer.field3}</li><li>{t.footer.field4}</li></ul></div>
      <div><h2 className="mb-5 font-bold text-white">{t.footer.contactInfo}</h2><ul className="space-y-4 text-sm"><li className="flex gap-3"><MapPin className="size-5 shrink-0 text-cyan-500" />{t.topBar.address}</li><li className="flex gap-3"><Phone className="size-5 shrink-0 text-cyan-500" />(+84) 989 151 510</li><li className="flex gap-3"><Mail className="size-5 shrink-0 text-cyan-500" />contact@dpark.vn</li></ul></div>
    </div>
    <div className="container mx-auto mt-14 border-t border-slate-800 px-4 pt-7 text-center text-xs text-slate-500">{t.footer.copyright}</div>
  </footer>;
}
