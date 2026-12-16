import { useEffect, useMemo, useState } from 'react';
import { ArchiveRestore, DatabaseBackup, RefreshCw, RotateCcw } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Version { id: number; created_at: string; user_email: string | null; action: 'INSERT' | 'UPDATE' | 'DELETE' | 'SNAPSHOT'; table_name: string; pk: Record<string, string>; old_row: Record<string, unknown> | null; new_row: Record<string, unknown> | null }

const TABLES: Record<string, string> = { news_posts: 'Tin tức', job_posts: 'Tuyển dụng', site_content: 'Chữ trên trang', site_images: 'Ảnh trên trang' };
const ACTION: Record<Version['action'], string> = { INSERT: 'Thêm mới', UPDATE: 'Sửa', DELETE: 'Xóa', SNAPSHOT: 'Sao lưu' };
const fmt = (iso: string) => new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'medium' });
const label = (v: Version) => { const r = v.new_row ?? v.old_row ?? {}; return String(r.title ?? r.value ?? r.url ?? Object.values(v.pk).join(' · ')).slice(0, 90); };
const toLocalInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19);

/** Point-in-time restore: every admin change keeps a full copy of the row, so any earlier moment can be brought back. */
export default function AdminBackup() {
  const [versions, setVersions] = useState<Version[]>([]);
  const [at, setAt] = useState('');
  const [tables, setTables] = useState<string[]>(Object.keys(TABLES));
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    if (!supabase) return;
    setLoading(true); setError('');
    const { data, error: e } = await supabase.from('admin_row_versions').select('*').order('created_at', { ascending: false }).order('id', { ascending: false }).limit(500);
    setLoading(false);
    if (e) setError(e.message); else setVersions((data ?? []) as Version[]);
  };
  useEffect(() => { void load(); }, []);

  // Group changes made within the same save (same second, same account) into one "lần cập nhật".
  const groups = useMemo(() => {
    const out: { time: string; email: string | null; items: Version[] }[] = [];
    for (const v of versions) {
      const last = out[out.length - 1];
      if (last && (last.items[0].action === 'SNAPSHOT') === (v.action === 'SNAPSHOT') && last.email === v.user_email && Math.abs(new Date(last.items[last.items.length - 1].created_at).getTime() - new Date(v.created_at).getTime()) < 5000) last.items.push(v);
      else out.push({ time: v.created_at, email: v.user_email, items: [v] });
    }
    return out;
  }, [versions]);

  const atIso = at ? new Date(at).toISOString() : '';
  const affected = useMemo(() => {
    if (!atIso) return [];
    const seen = new Map<string, Version>();
    [...versions].reverse().forEach((v) => { if (v.action !== 'SNAPSHOT' && v.created_at > atIso && tables.includes(v.table_name)) { const k = v.table_name + JSON.stringify(v.pk); if (!seen.has(k)) seen.set(k, v); } });
    return [...seen.values()];
  }, [versions, atIso, tables]);

  const restore = async () => {
    if (!supabase || !atIso || !affected.length) return;
    if (!window.confirm(`Đưa ${affected.length} mục về đúng trạng thái lúc ${fmt(atIso)}?\n\nMọi thay đổi sau thời điểm này (của các phần đã chọn) sẽ bị thay thế. Lần khôi phục cũng được ghi vào Lịch sử và có thể khôi phục ngược lại.`)) return;
    setBusy(true); setError(''); setMessage('');
    const { data, error: e } = await supabase.rpc('admin_restore', { p_at: atIso, p_tables: tables });
    setBusy(false);
    if (e) { setError(e.message); return; }
    setMessage(`Đã khôi phục ${data} mục về lúc ${fmt(atIso)}. Tải lại trang web để thấy nội dung cũ.`);
    try { localStorage.removeItem('d-park-site-overrides'); } catch { /* ignore */ }
    void load();
  };

  const snapshot = async () => {
    if (!supabase) return;
    setBusy(true); setError(''); setMessage('');
    const { data, error: e } = await supabase.rpc('admin_snapshot');
    setBusy(false);
    if (e) { setError(e.message); return; }
    setMessage(`Đã tạo bản sao lưu ${data} mục lúc ${fmt(new Date().toISOString())}.`);
    void load();
  };

  return <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6">
    <div className="flex items-start justify-between gap-4"><div><h2 className="text-xl font-bold flex items-center gap-2"><ArchiveRestore className="w-5 h-5 text-cyan-600" />Sao lưu &amp; khôi phục</h2><p className="mt-1 text-sm text-slate-500">Mỗi lần lưu, hệ thống giữ lại bản đầy đủ của nội dung trước khi sửa. Chọn một thời điểm để đưa website về đúng như lúc đó.</p></div>
      <div className="flex shrink-0 gap-2"><button disabled={busy} onClick={() => void snapshot()} className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"><DatabaseBackup className="w-4 h-4" />Tạo bản sao lưu</button>
      <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />Tải lại</button></div></div>

    <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4" id="backup-restore-form">
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <label className="block text-sm font-semibold">Khôi phục về thời điểm<input type="datetime-local" step={1} value={at} onChange={(e) => setAt(e.target.value)} className="mt-1.5 w-full border border-slate-300 rounded-md px-3 py-2" /></label>
        <div><p className="text-sm font-semibold">Phần cần khôi phục</p><div className="mt-2 flex flex-wrap gap-2">{Object.entries(TABLES).map(([k, l]) => <label key={k} className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm cursor-pointer ${tables.includes(k) ? 'border-cyan-500 bg-cyan-50 text-cyan-800' : 'border-slate-300 text-slate-600'}`}><input type="checkbox" checked={tables.includes(k)} onChange={(e) => setTables((t) => e.target.checked ? [...t, k] : t.filter((x) => x !== k))} />{l}</label>)}</div></div>
      </div>
      {atIso && <div className="rounded-md bg-slate-50 p-3 text-sm">{affected.length ? <><p className="font-semibold">Sẽ đưa {affected.length} mục về như lúc {fmt(atIso)}:</p><ul className="mt-2 space-y-1 max-h-48 overflow-y-auto">{affected.map((v) => <li key={v.id} className="text-slate-600"><span className="font-semibold text-slate-800">{TABLES[v.table_name]}</span> · {label(v)} <span className="text-xs text-slate-400">({v.old_row ? 'trả lại nội dung cũ' : 'xóa vì lúc đó chưa có'})</span></li>)}</ul></> : <p className="text-slate-500">Không có thay đổi nào sau thời điểm này — không cần khôi phục.</p>}</div>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {message && <p className="text-sm text-emerald-700">{message}</p>}
      <button disabled={busy || !affected.length} onClick={() => void restore()} className="inline-flex items-center gap-2 rounded-md bg-cyan-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40"><RotateCcw className="w-4 h-4" />{busy ? 'Đang khôi phục…' : 'Khôi phục'}</button>
    </section>

    <section><h3 className="font-bold mb-3">Các lần cập nhật</h3>
      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
        {groups.map((g) => <div key={g.items[0].id} className="p-4 flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1 min-w-0"><p className="text-sm font-semibold">{fmt(g.time)} <span className="font-normal text-slate-500">· {g.email ?? '—'} · {g.items.length} thay đổi</span></p>
            {g.items[0].action === 'SNAPSHOT' ? <p className="mt-1 text-xs font-semibold text-emerald-700">Bản sao lưu toàn bộ ({g.items.length} mục)</p> : <p className="mt-1 text-xs text-slate-500 truncate">{g.items.slice(0, 4).map((v) => `${ACTION[v.action]} ${TABLES[v.table_name]}: ${label(v)}`).join(' | ')}{g.items.length > 4 ? ' …' : ''}</p>}</div>
          <button onClick={() => { const snap = g.items[0].action === 'SNAPSHOT'; const ref = snap ? g.items[0] : g.items[g.items.length - 1]; setAt(toLocalInput(new Date(new Date(ref.created_at).getTime() + (snap ? 1000 : -1000)))); document.getElementById('backup-restore-form')?.scrollIntoView({ behavior: 'smooth' }); }} className="shrink-0 rounded-md border border-cyan-200 bg-cyan-50 px-3 py-1.5 text-xs font-bold text-cyan-700 hover:bg-cyan-100">{g.items[0].action === 'SNAPSHOT' ? 'Quay về bản này' : 'Quay về trước lần này'}</button>
        </div>)}
        {!groups.length && <p className="p-8 text-center text-sm text-slate-500">{loading ? 'Đang tải…' : 'Chưa có bản sao lưu nào. Bấm “Tạo bản sao lưu” để lưu dữ liệu hiện tại; từ nay mỗi lần lưu cũng tự được sao lưu.'}</p>}
      </div></section>
  </div>;
}
