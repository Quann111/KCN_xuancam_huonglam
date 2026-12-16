import { useEffect, useState } from 'react';
import { Lock, MapPin, RefreshCw } from 'lucide-react';
import { AuditEntry, supabase } from '../lib/supabase';

const PAGE = 50;
const TABLES: Record<string, string> = { news_posts: 'Tin tức', job_posts: 'Tuyển dụng', site_content: 'Chữ trên trang', site_images: 'Ảnh trên trang' };
const ACTIONS: Record<AuditEntry['action'], { label: string; cls: string }> = {
  INSERT: { label: 'Thêm mới', cls: 'bg-emerald-50 text-emerald-700' },
  UPDATE: { label: 'Sửa', cls: 'bg-amber-50 text-amber-700' },
  DELETE: { label: 'Xóa', cls: 'bg-red-50 text-red-700' },
};
const fmt = (iso: string) => new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'medium' });

function Changes({ entry }: { entry: AuditEntry }) {
  const c = entry.changes ?? {};
  const keys = Object.keys(c);
  if (!keys.length) return null;
  return <details className="mt-2 text-xs"><summary className="cursor-pointer text-cyan-700 font-semibold">Xem chi tiết ({keys.length} trường)</summary>
    <div className="mt-2 space-y-1.5">{keys.map((k) => {
      const v = c[k] as unknown;
      const isDiff = entry.action === 'UPDATE' && v && typeof v === 'object';
      return <div key={k} className="rounded bg-slate-50 p-2"><span className="font-mono font-semibold text-slate-600">{k}</span>
        {isDiff ? <><div className="mt-1 text-red-700 line-through break-words">{String((v as { old: string }).old) || '(trống)'}</div><div className="text-emerald-700 break-words">{String((v as { new: string }).new) || '(trống)'}</div></>
          : <div className="mt-1 text-slate-700 break-words">{String(v ?? '')}</div>}
      </div>;
    })}</div>
  </details>;
}

/** Read-only, append-only log. Nothing here can edit or delete entries (the database forbids it too). */
export default function AdminHistory() {
  const [rows, setRows] = useState<AuditEntry[]>([]);
  const [table, setTable] = useState('all');
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!supabase) return;
    setLoading(true); setError('');
    let q = supabase.from('admin_audit_log').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
    if (table !== 'all') q = q.eq('table_name', table);
    const { data, error: e, count } = await q;
    if (e) setError(e.message); else { setRows(data as AuditEntry[]); setTotal(count ?? 0); }
    setLoading(false);
  };
  useEffect(() => { void load(); }, [table, page]); // eslint-disable-line react-hooks/exhaustive-deps

  return <section className="max-w-7xl mx-auto px-4 py-8">
    <div className="bg-white border border-slate-200 rounded-lg p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-lg font-bold">Lịch sử chỉnh sửa</h2>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500"><Lock className="w-4 h-4" />Tự động ghi mọi thay đổi. Không ai sửa hay xóa được lịch sử, kể cả quản trị viên.</p></div>
        <div className="flex gap-2">
          <select value={table} onChange={(e) => { setPage(0); setTable(e.target.value); }} className="border border-slate-300 rounded-md px-3 py-2 text-sm"><option value="all">Tất cả mục</option>{Object.entries(TABLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <button type="button" onClick={() => void load()} title="Tải lại" className="rounded-md border border-slate-300 px-3 py-2"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /></button>
        </div>
      </div>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500"><th className="py-2 pr-3">Thời gian</th><th className="py-2 pr-3">Tài khoản</th><th className="py-2 pr-3">Thao tác</th><th className="py-2 pr-3">Nội dung</th><th className="py-2 pr-3">IP</th><th className="py-2">Vị trí</th></tr></thead>
          <tbody>
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-slate-400">Chưa có lịch sử.</td></tr>}
            {rows.map((r) => <tr key={r.id} className="border-b border-slate-100 align-top">
              <td className="py-3 pr-3 whitespace-nowrap">{fmt(r.created_at)}</td>
              <td className="py-3 pr-3 break-all">{r.user_email ?? '—'}</td>
              <td className="py-3 pr-3 whitespace-nowrap"><span className={`rounded px-2 py-0.5 text-xs font-bold ${ACTIONS[r.action].cls}`}>{ACTIONS[r.action].label}</span><div className="mt-1 text-xs text-slate-500">{TABLES[r.table_name] ?? r.table_name}</div></td>
              <td className="py-3 pr-3 min-w-[260px]"><div className="font-mono text-xs text-slate-400 break-all">{r.record_key}</div><div className="break-words">{r.summary}</div><Changes entry={r} /></td>
              <td className="py-3 pr-3 whitespace-nowrap font-mono text-xs" title={r.user_agent ?? ''}>{r.ip ?? '—'}</td>
              <td className="py-3 whitespace-nowrap text-xs">{r.latitude != null && r.longitude != null ? <a href={`https://www.google.com/maps?q=${r.latitude},${r.longitude}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-cyan-700 hover:underline"><MapPin className="w-3.5 h-3.5" />Google Maps</a> : '—'}{r.accuracy_m != null && <div className="text-slate-400">±{Math.round(r.accuracy_m)}m</div>}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
        <span>{total} bản ghi</span>
        <div className="flex gap-2"><button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded border border-slate-300 px-3 py-1.5 disabled:opacity-40">Mới hơn</button><button type="button" disabled={(page + 1) * PAGE >= total} onClick={() => setPage((p) => p + 1)} className="rounded border border-slate-300 px-3 py-1.5 disabled:opacity-40">Cũ hơn</button></div>
      </div>
    </div>
  </section>;
}
