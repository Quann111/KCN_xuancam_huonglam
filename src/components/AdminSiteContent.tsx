import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import { Crop, Monitor, RotateCcw, Save, Search, Smartphone, Tablet, Upload } from 'lucide-react';
const DEVICE_ICONS = { pc: Monitor, tabletLandscape: Tablet, tablet: Tablet, mobile: Smartphone };
import { supabase, supabaseConfigMessage } from '../lib/supabase';
import { translateText, TranslationLanguage } from '../lib/translate';
import { DEVICES, deviceKey, flatten, IMAGE_SLOTS, ImageSlot, sourceKey } from '../lib/site-content';
import { Language, languageOptions, translations } from '../translations';
import { useLanguage } from '../contexts/LanguageContext';
import ImageCropper, { CropResult } from './ImageCropper';


type Drafts = Partial<Record<Language, Record<string, string>>>;
const MAX_INPUT_MB = 25;
const BUCKET = 'news-images';

/** Edit every text string and image slot. Only values change — structure stays as defined in code. */
export default function AdminSiteContent({ mode }: { mode: 'text' | 'images' }) {
  const client = supabase;
  const { refreshOverrides } = useLanguage();
  const [lang, setLang] = useState<Language>('vi');
  const [saved, setSaved] = useState<Drafts>({});
  const [drafts, setDrafts] = useState<Drafts>({});
  const [images, setImages] = useState<Record<string, string>>({});
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const defaults: Record<string, string> = useMemo(() => flatten(translations[lang]), [lang]);
  const viDefaults = useMemo(() => flatten(translations.vi), []);

  const load = async () => {
    if (!client) return;
    const [content, imgs] = await Promise.all([client.from('site_content').select('key, lang, value'), client.from('site_images').select('key, url')]);
    if (content.error || imgs.error) { setMessage((content.error ?? imgs.error)!.message); return; }
    const next: Drafts = {};
    for (const row of content.data as { key: string; lang: Language; value: string }[]) (next[row.lang] ??= {})[row.key] = row.value;
    setSaved(next); setDrafts(structuredClone(next));
    setImages(Object.fromEntries((imgs.data as { key: string; url: string }[]).map((r) => [r.key, r.url])));
  };
  useEffect(() => { void load(); }, []);

  const value = (key: string) => drafts[lang]?.[key] ?? '';
  const setValue = (key: string, text: string) => setDrafts((d) => ({ ...d, [lang]: { ...(d[lang] ?? {}), [key]: text } }));

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<string, string[]>();
    for (const [key, def] of Object.entries(defaults)) {
      if (q && !key.toLowerCase().includes(q) && !def.toLowerCase().includes(q) && !(drafts[lang]?.[key] ?? '').toLowerCase().includes(q)) continue;
      const group = key.split('.')[0];
      map.set(group, [...(map.get(group) ?? []), key]);
    }
    return [...map.entries()];
  }, [defaults, query, drafts, lang]);

  const changedCount = Object.keys(defaults).filter((k) => (drafts[lang]?.[k] ?? '') !== (saved[lang]?.[k] ?? '')).length;

  const save = async () => {
    if (!client) return;
    setBusy(true); setMessage('');
    const upserts: { key: string; lang: Language; value: string; updated_at: string }[] = [];
    const removes: string[] = [];
    for (const key of Object.keys(defaults)) {
      const next = (drafts[lang]?.[key] ?? '').trim();
      if (next === (saved[lang]?.[key] ?? '')) continue;
      if (!next || next === defaults[key]) removes.push(key); else upserts.push({ key, lang, value: next, updated_at: new Date().toISOString() });
    }
    if (upserts.length) { const { error } = await client.from('site_content').upsert(upserts); if (error) { setMessage(error.message); setBusy(false); return; } }
    if (removes.length) { const { error } = await client.from('site_content').delete().eq('lang', lang).in('key', removes); if (error) { setMessage(error.message); setBusy(false); return; } }
    await load(); await refreshOverrides();
    setMessage(`Đã lưu ${upserts.length + removes.length} thay đổi (${lang.toUpperCase()}).`); setBusy(false);
  };

  const translateChanged = async () => {
    if (lang === 'vi') return;
    const keys = Object.keys(saved.vi ?? {});
    if (!keys.length) { setMessage('Chưa có chữ tiếng Việt nào được sửa để dịch.'); return; }
    setBusy(true); setMessage('Đang dịch...');
    try {
      for (const key of keys) { const text = await translateText(saved.vi![key], lang as TranslationLanguage); setValue(key, text); }
      setMessage(`Đã dịch ${keys.length} mục từ tiếng Việt. Kiểm tra rồi bấm Lưu.`);
    } catch (e) { setMessage(`Dịch lỗi: ${(e as Error).message}`); }
    setBusy(false);
  };

  const [cropping, setCropping] = useState<{ slot: ImageSlot; file: Blob; isNew: boolean } | null>(null);

  const pickImage = (slot: ImageSlot, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    if (file.size > MAX_INPUT_MB * 1024 * 1024) { setMessage(`Ảnh gốc quá lớn (tối đa ${MAX_INPUT_MB}MB).`); return; }
    setMessage(''); setCropping({ slot, file, isNew: true });
  };

  /** Re-open the cropper from the kept original (or the default image) to change the visible area per device. */
  const recropCurrent = async (slot: ImageSlot) => {
    setBusy(true); setMessage('');
    try {
      const res = await fetch(images[sourceKey(slot.key)] || images[slot.key] || slot.src);
      setCropping({ slot, file: await res.blob(), isNew: false });
    } catch { setMessage('Không tải được ảnh hiện tại để chọn vùng.'); }
    setBusy(false);
  };

  /** Delete a previously uploaded file so Storage only keeps the images in use. */
  const removeStoredFile = async (url: string | undefined) => {
    if (!client || !url) return;
    const marker = `/${BUCKET}/`;
    const i = url.indexOf(marker);
    if (i < 0) return;
    const path = decodeURIComponent(url.slice(i + marker.length).split('?')[0]);
    if (path.startsWith('site/')) await client.storage.from(BUCKET).remove([path]);
  };

  const saveCrops = async (slot: ImageSlot, results: CropResult[], source: Blob | null) => {
    if (!client) return;
    setCropping(null); setBusy(true); setMessage('Đang tải ảnh lên...');
    const items: { key: string; blob: Blob }[] = results.map((r) => ({ key: deviceKey(slot.key, r.device), blob: r.blob }));
    if (source) items.push({ key: sourceKey(slot.key), blob: source });
    const uploaded: { key: string; url: string; path: string }[] = [];
    const stamp = Date.now();
    for (const it of items) {
      const path = `site/${it.key.replace('@', '-')}-${stamp}.webp`;
      const { error } = await client.storage.from(BUCKET).upload(path, it.blob, { cacheControl: '31536000', contentType: 'image/webp', upsert: false });
      if (error) { setMessage(error.message); await client.storage.from(BUCKET).remove(uploaded.map((u) => u.path)); setBusy(false); return; }
      uploaded.push({ key: it.key, path, url: client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl });
    }
    const now = new Date().toISOString();
    const { error } = await client.from('site_images').upsert(uploaded.map((u) => ({ key: u.key, url: u.url, updated_at: now })));
    if (error) { setMessage(error.message); await client.storage.from(BUCKET).remove(uploaded.map((u) => u.path)); setBusy(false); return; }
    for (const u of uploaded) if (images[u.key] && images[u.key] !== u.url) await removeStoredFile(images[u.key]);
    const kb = Math.round(items.reduce((n, it) => n + it.blob.size, 0) / 1024);
    setMessage(`Đã lưu ${results.length} ảnh cho ${results.length > 1 ? 'máy tính, máy tính bảng, điện thoại' : 'mọi màn hình'} (tổng ${kb}KB, WebP).`);
    await load(); await refreshOverrides(); setBusy(false);
  };

  const resetImage = async (slot: ImageSlot) => {
    if (!client) return;
    setBusy(true);
    const keys = [slot.key, ...DEVICES.map((d) => deviceKey(slot.key, d.id)), sourceKey(slot.key)].filter((k, i, arr) => arr.indexOf(k) === i && images[k]);
    const { error } = await client.from('site_images').delete().in('key', keys);
    if (error) setMessage(error.message); else { for (const k of keys) await removeStoredFile(images[k]); setMessage('Đã khôi phục ảnh mặc định cho mọi màn hình và xóa file cũ.'); await load(); await refreshOverrides(); }
    setBusy(false);
  };

  const hasCustom = (slot: ImageSlot) => DEVICES.some((d) => images[deviceKey(slot.key, d.id)]);

  if (!client) return <p className="text-red-600">{supabaseConfigMessage}</p>;

  return <section className="max-w-7xl mx-auto px-4 pb-12">
    {cropping && <ImageCropper slot={cropping.slot} file={cropping.file} isNewSource={cropping.isNew} onCancel={() => setCropping(null)} onDone={(results, source) => void saveCrops(cropping.slot, results, source)} />}
    <div className="bg-white border border-slate-200 rounded-lg p-5 md:p-6">
      <h2 className="text-lg font-bold">{mode === 'text' ? 'Chữ trên trang' : 'Ảnh trên trang'}</h2>
      <p className="text-sm text-slate-500 mt-1">{mode === 'text' ? 'Sửa chữ hiển thị trên website. Ô để trống sẽ dùng nội dung mặc định. Bố cục giữ nguyên.' : 'Thay ảnh hiển thị trên website. Ảnh mới hiển thị đúng khung cũ, bố cục giữ nguyên.'}</p>
      {message && <p className="mt-3 text-sm font-semibold text-cyan-700">{message}</p>}

      {mode === 'images' && <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {IMAGE_SLOTS.map((slot) => <div key={slot.key} className="flex flex-col border border-slate-200 rounded-md p-3">
          <p className="text-sm font-semibold truncate">{slot.label}</p>
          {slot.aspect ? <div className="mt-2 flex h-44 items-end justify-center gap-2 rounded bg-slate-100 p-2">
            {DEVICES.map((d) => { const I = DEVICE_ICONS[d.id]; const a = slot.aspect![d.id]; const h = d.screen >= 1 ? 72 : 112; const own = images[deviceKey(slot.key, d.id)]; return <div key={d.id} className="flex flex-col items-center gap-1" title={`${d.label}: ${own ? 'ảnh đã thay' : 'ảnh mặc định'}`}>
              <img src={own || images[slot.key] || slot.src} alt={`${slot.label} – ${d.label}`} className="rounded-sm border-2 border-slate-700 object-cover" style={{ height: h, width: Math.min(h * a, 96) }} />
              <span className={`inline-flex items-center gap-0.5 text-[10px] font-semibold ${own ? 'text-cyan-700' : 'text-slate-400'}`}><I className={`h-3 w-3 ${d.screen >= 1 && d.id !== 'pc' ? 'rotate-90' : ''}`} />{d.label.replace('Máy tính bảng', 'Bảng')}</span>
            </div>; })}
          </div> : <div className="mt-2 flex h-44 items-center justify-center overflow-hidden rounded bg-slate-100"><img src={images[slot.key] || slot.src} alt={slot.label} className="max-h-full max-w-full object-contain" /></div>}
          <p className="mt-1.5 text-xs text-slate-400">{hasCustom(slot) ? 'Đang dùng ảnh đã thay' : 'Đang dùng ảnh mặc định'}{slot.aspect ? ' · 4 khung riêng: máy tính, bảng ngang, bảng dọc, điện thoại' : ' · dùng chung mọi màn hình'}</p>
          <div className="mt-auto pt-2 flex gap-2">
            <label className={`flex-1 cursor-pointer inline-flex justify-center items-center gap-1.5 rounded-md bg-cyan-600 px-3 py-2 text-sm font-bold text-white hover:bg-cyan-700 ${busy ? 'opacity-50 pointer-events-none' : ''}`}><Upload className="w-4 h-4" />Thay ảnh<input type="file" accept="image/*" className="sr-only" onChange={(e) => pickImage(slot, e)} /></label>
            {slot.aspect && <button type="button" disabled={busy} onClick={() => void recropCurrent(slot)} className="flex-1 inline-flex justify-center items-center gap-1.5 rounded-md border border-cyan-600 px-3 py-2 text-sm font-bold text-cyan-700 hover:bg-cyan-50 disabled:opacity-50"><Crop className="w-4 h-4" />Chọn vùng</button>}
            {hasCustom(slot) && <button type="button" disabled={busy} onClick={() => void resetImage(slot)} title="Khôi phục ảnh mặc định" className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"><RotateCcw className="w-4 h-4" /></button>}
          </div>
        </div>)}
      </div>}

      {mode === 'text' && <><div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="flex gap-1 border-b border-slate-200">{languageOptions.map((o) => <button key={o.code} type="button" onClick={() => setLang(o.code)} className={`px-3 py-2 text-sm font-bold border-b-2 ${lang === o.code ? 'border-cyan-600 text-cyan-700' : 'border-transparent text-slate-500'}`}>{o.label}</button>)}</div>
        <label className="flex items-center gap-2 flex-1 min-w-[200px] border border-slate-300 rounded-md px-3 py-2"><Search className="w-4 h-4 text-slate-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm theo nội dung chữ..." className="flex-1 outline-none text-sm" /></label>
        {lang !== 'vi' && <button type="button" disabled={busy} onClick={() => void translateChanged()} className="rounded-md border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm font-semibold text-cyan-700">Dịch các mục đã sửa từ tiếng Việt</button>}
        <button type="button" disabled={busy || !changedCount} onClick={() => void save()} className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-40"><Save className="w-4 h-4" />Lưu ({changedCount})</button>
      </div>

      <div className="mt-4 space-y-2">
        {groups.map(([group, keys]) => <details key={group} open={Boolean(query)} className="border border-slate-200 rounded-md">
          <summary className="cursor-pointer px-4 py-2.5 font-semibold bg-slate-50">{group} <span className="text-slate-400 font-normal">({keys.length})</span></summary>
          <div className="p-4 space-y-4">{keys.map((key) => {
            const def = defaults[key];
            const long = def.length > 80;
            const common = { value: value(key), placeholder: def, onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValue(key, e.target.value), className: 'mt-1 w-full border border-slate-300 rounded-md px-3 py-2 text-sm' };
            return <label key={key} className="block">
              <span className="text-xs font-mono text-slate-400">{key}</span>
              {lang !== 'vi' && <span className="block text-xs text-slate-500">VI: {viDefaults[key]}</span>}
              {long ? <textarea rows={3} {...common} /> : <input {...common} />}
            </label>;
          })}</div>
        </details>)}
      </div></>}
    </div>
  </section>;
}
