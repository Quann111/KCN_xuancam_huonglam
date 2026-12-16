import { ReactNode, useEffect, useRef, useState } from 'react';
import { BookOpen, Briefcase, Crop, History, Image as ImageIcon, Lock, MapPin, Newspaper, RotateCcw, Save, Search, Type, Upload } from 'lucide-react';

/* ---------- Drawing helpers: a fixed 800×450 canvas scaled to the column width ---------- */
const W = 800, H = 450;
type Note = { n: number; x: number; y: number; tx: number; ty: number };

function Figure({ children, notes, caption }: { children: ReactNode; notes: Note[]; caption: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setK(el.clientWidth / W)); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return <figure className="my-5">
    <div ref={box} className="relative w-full overflow-hidden rounded-lg border border-slate-300 bg-slate-100 shadow-sm" style={{ height: H * k }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: W, height: H, transform: `scale(${k})` }}>
        <div className="flex h-6 items-center gap-1.5 bg-slate-200 px-3"><span className="h-2.5 w-2.5 rounded-full bg-red-400" /><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /><span className="ml-3 rounded bg-white px-3 text-[10px] text-slate-500">xuancamhuonglamip.vn/admin/tin-tuc</span></div>
        <div className="relative" style={{ height: H - 24 }}>{children}</div>
        <svg className="pointer-events-none absolute inset-0" width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          <defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#dc2626" /></marker></defs>
          {notes.map((m) => <g key={m.n}>
            <line x1={m.x} y1={m.y} x2={m.tx} y2={m.ty} stroke="#dc2626" strokeWidth="2.5" strokeDasharray="0" markerEnd="url(#ah)" />
            <circle cx={m.tx} cy={m.ty} r="16" fill="none" stroke="#dc2626" strokeWidth="2" opacity="0.5" />
            <circle cx={m.x} cy={m.y} r="13" fill="#dc2626" /><text x={m.x} y={m.y + 4.5} textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">{m.n}</text>
          </g>)}
        </svg>
      </div>
    </div>
    <figcaption className="mt-2 text-center text-xs italic text-slate-500">{caption}</figcaption>
  </figure>;
}

function Steps({ items }: { items: ReactNode[] }) {
  return <ol className="mt-3 space-y-2">{items.map((t, i) => <li key={i} className="flex gap-3 text-sm leading-relaxed text-slate-700"><span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">{i + 1}</span><span>{t}</span></li>)}</ol>;
}

/* Mini replicas of the real admin screens */
const TABS = [['Tin tức', Newspaper], ['Tuyển dụng', Briefcase], ['Chữ trên trang', Type], ['Ảnh trên trang', ImageIcon], ['Lịch sử', History], ['Hướng dẫn', BookOpen]] as const;
function Chrome({ active, children }: { active: number; children: ReactNode }) {
  return <div className="h-full bg-slate-100 text-slate-900">
    <div className="flex h-12 items-center justify-between bg-slate-950 px-5 text-white"><div><div className="text-sm font-bold">Quản trị website</div><div className="text-[10px] text-slate-300">KCN Xuân Cẩm - Hương Lâm</div></div><span className="text-[11px] font-bold">Đăng xuất</span></div>
    <div className="flex h-10 gap-1 border-b border-slate-200 bg-white px-4">{TABS.map(([l, I], i) => <span key={l} className={`flex items-center gap-1.5 border-b-2 px-3 text-[11px] font-bold ${i === active ? 'border-cyan-600 text-cyan-700' : 'border-transparent text-slate-500'}`}><I className="h-3.5 w-3.5" />{l}</span>)}</div>
    <div className="p-4">{children}</div>
  </div>;
}
const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={`rounded-md border border-slate-200 bg-white p-3 ${className}`}>{children}</div>;
const Field = ({ label, value, h = 22 }: { label: string; value?: string; h?: number }) => <div className="mb-2"><div className="text-[9px] font-semibold">{label}</div><div className="mt-0.5 rounded border border-slate-300 px-2 text-[9px] leading-[20px] text-slate-600" style={{ height: h }}>{value}</div></div>;
const Btn = ({ children, solid = true, className = '' }: { children: ReactNode; solid?: boolean; className?: string }) => <span className={`inline-flex items-center justify-center gap-1 rounded px-2.5 py-1.5 text-[10px] font-bold ${solid ? 'bg-cyan-600 text-white' : 'border border-cyan-600 text-cyan-700'} ${className}`}>{children}</span>;
const Thumb = ({ hue }: { hue: number }) => <div className="h-[70px] rounded" style={{ background: `linear-gradient(135deg,hsl(${hue} 55% 45%),hsl(${hue + 50} 60% 60%))` }} />;

/* ---------- Guide ---------- */
const SECTIONS = [
  ['bat-dau', '1. Đăng nhập và cấp quyền vị trí'],
  ['tab', '2. Các tab quản trị'],
  ['tin-tuc', '3. Đăng và sửa tin tức'],
  ['tuyen-dung', '4. Tuyển dụng'],
  ['chu', '5. Sửa chữ trên trang'],
  ['anh', '6. Thay ảnh trên trang'],
  ['chon-vung', '7. Chọn vùng hiển thị và nén ảnh'],
  ['lich-su', '8. Lịch sử chỉnh sửa'],
  ['luu-y', '9. Lưu ý và câu hỏi thường gặp'],
] as const;

export default function AdminGuide({ onOpenTab }: { onOpenTab: (id: string) => void }) {
  const go = (id: string) => document.getElementById(`hd-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const Open = ({ tab, children }: { tab: string; children: ReactNode }) => <button type="button" onClick={() => onOpenTab(tab)} className="font-semibold text-cyan-700 underline underline-offset-2">{children}</button>;
  const H2 = ({ id, children }: { id: string; children: ReactNode }) => <h2 id={`hd-${id}`} className="scroll-mt-16 border-t border-slate-200 pt-8 text-xl font-bold">{children}</h2>;

  return <section className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-8 lg:grid-cols-[220px_minmax(0,1fr)]">
    <nav className="lg:sticky lg:top-16 lg:self-start"><div className="rounded-lg border border-slate-200 bg-white p-4"><p className="text-xs font-bold uppercase text-slate-400">Mục lục</p><ul className="mt-2 space-y-1">{SECTIONS.map(([id, t]) => <li key={id}><button type="button" onClick={() => go(id)} className="w-full rounded px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-cyan-50 hover:text-cyan-700">{t}</button></li>)}</ul></div></nav>

    <article className="rounded-lg border border-slate-200 bg-white p-5 md:p-8 space-y-4">
      <header><h1 className="text-2xl font-bold">Hướng dẫn sử dụng trang quản trị</h1>
        <p className="mt-2 text-slate-600">Trang quản trị dùng để đăng tin, quản lý tuyển dụng, sửa chữ và thay ảnh trên website KCN Xuân Cẩm - Hương Lâm. Bố cục website được giữ cố định: bạn chỉ thay <b>nội dung</b> (chữ, ảnh), không làm vỡ giao diện. Trong ảnh minh họa, <span className="font-bold text-red-600">số đỏ và mũi tên</span> chỉ vào đúng chỗ cần bấm, khớp với các bước bên dưới.</p></header>

      <H2 id="bat-dau">1. Đăng nhập và cấp quyền vị trí</H2>
      <p className="text-sm text-slate-700">Mỗi thay đổi đều được ghi lại kèm tài khoản, thời gian, địa chỉ IP và vị trí máy. Vì vậy trình duyệt <b>bắt buộc</b> phải cho phép lấy vị trí thì mới mở được các tab chỉnh sửa.</p>
      <Figure caption="Hình 1 – Màn hình xin quyền vị trí sau khi đăng nhập" notes={[{ n: 1, x: 90, y: 110, tx: 366, ty: 98 }, { n: 2, x: 600, y: 330, tx: 404, ty: 292 }]}>
        <div className="h-full bg-slate-100">
          <div className="absolute left-[150px] top-[8px] w-[260px] rounded-md border border-slate-300 bg-white p-3 text-[10px] shadow-lg"><b>localhost muốn</b><div className="mt-1 flex items-center gap-1"><MapPin className="h-3 w-3" />Biết vị trí của bạn</div><div className="mt-2 flex justify-end gap-2"><span className="rounded border px-2 py-0.5">Chặn</span><span className="rounded bg-blue-600 px-2 py-0.5 text-white">Cho phép</span></div></div>
          <div className="absolute left-[250px] top-[130px] w-[300px] rounded-lg border border-slate-200 bg-white p-5 text-center"><MapPin className="mx-auto h-7 w-7 text-cyan-600" /><div className="mt-1 text-sm font-bold">Cần cấp quyền vị trí</div><div className="mt-2 text-[9px] text-slate-500">Mọi chỉnh sửa được lưu vào Lịch sử kèm thời gian, tài khoản, IP và vị trí máy.</div><div className="mt-3"><Btn>Thử lại</Btn></div></div>
        </div>
      </Figure>
      <Steps items={[
        <>Đăng nhập bằng email và mật khẩu quản trị. Khi trình duyệt hiện hộp thoại vị trí, bấm <b>Cho phép</b> (Allow).</>,
        <>Nếu lỡ bấm Chặn: bấm biểu tượng <b>ổ khóa</b> cạnh thanh địa chỉ, chọn <b>Vị trí</b>, chọn <b>Cho phép</b>, rồi bấm <b>Thử lại</b>.</>,
      ]} />

      <H2 id="tab">2. Các tab quản trị</H2>
      <Figure caption="Hình 2 – Thanh tab luôn nằm trên cùng khi cuộn trang" notes={[{ n: 1, x: 50, y: 150, tx: 50, ty: 96 }, { n: 2, x: 155, y: 150, tx: 155, ty: 96 }, { n: 3, x: 274, y: 150, tx: 274, ty: 96 }, { n: 4, x: 399, y: 150, tx: 399, ty: 96 }, { n: 5, x: 505, y: 150, tx: 505, ty: 96 }, { n: 6, x: 602, y: 150, tx: 602, ty: 96 }, { n: 7, x: 740, y: 120, tx: 753, ty: 58 }]}>
        <Chrome active={0}><div className="mt-24 text-center text-[11px] text-slate-400">Nội dung của tab đang chọn</div></Chrome>
      </Figure>
      <Steps items={[<><b>Tin tức</b>: viết, sửa, ẩn hoặc xóa bài.</>, <><b>Tuyển dụng</b>: các vị trí đang tuyển trên trang chủ.</>, <><b>Chữ trên trang</b>: sửa mọi chữ trên website, đủ 5 ngôn ngữ.</>, <><b>Ảnh trên trang</b>: thay logo, ảnh slider và ảnh các mục.</>, <><b>Lịch sử</b>: xem ai đã sửa gì, lúc nào, ở đâu. Chỉ xem được, không xóa được.</>, <><b>Hướng dẫn</b>: trang bạn đang đọc.</>, <>Bấm <b>Đăng xuất</b> khi xong việc, nhất là khi dùng máy chung.</>]} />

      <H2 id="tin-tuc">3. Đăng và sửa tin tức</H2>
      <Figure caption="Hình 3 – Tab Tin tức: danh sách bài bên trái, biểu mẫu bên phải" notes={[{ n: 1, x: 470, y: 150, tx: 545, ty: 140 }, { n: 2, x: 470, y: 205, tx: 545, ty: 190 }, { n: 3, x: 470, y: 300, tx: 545, ty: 290 }, { n: 4, x: 620, y: 420, tx: 730, ty: 396 }, { n: 5, x: 380, y: 260, tx: 488, ty: 150 }]}>
        <Chrome active={0}><div className="grid grid-cols-[1fr_270px] gap-3">
          <Card><div className="text-[11px] font-bold">Danh sách bài viết</div>{['KCN Xuân Cẩm - Hương Lâm giai đoạn 1…', 'S-Dragon đồn lực triển khai hạ tầng…', 'Bắc Ninh chấp thuận dự án…', 'Lãnh đạo xã Xuân Cẩm thăm…'].map((t) => <div key={t} className="mt-2 flex items-center justify-between border-b border-slate-100 pb-1.5 text-[9px]"><span>{t}</span><span className="flex gap-2"><span className="rounded bg-emerald-50 px-1 text-emerald-700">Đã xuất bản</span><span>👁 ✎ 🗑</span></span></div>)}</Card>
          <Card><div className="mb-1 flex gap-2 border-b text-[9px] font-bold"><span className="border-b-2 border-cyan-600 text-cyan-700">VI</span><span className="text-slate-400">EN KO JA ZH</span></div><Field label="Tiêu đề" value="Tiêu đề bài viết" /><Field label="Mô tả ngắn" h={30} /><Field label="Ảnh đại diện" value="Dán URL hoặc tải lên ⬆" /><Field label="Nội dung" h={50} /><div className="text-right"><Btn>Lưu bài viết</Btn></div></Card>
        </div></Chrome>
      </Figure>
      <Steps items={[
        <>Chọn ngôn ngữ cần nhập. Viết bản <b>tiếng Việt</b> trước; khi lưu, hệ thống tự dịch sang EN/KO/JA/ZH. Muốn sửa bản dịch thì bấm tab ngôn ngữ đó, hoặc bấm “Dịch lại từ tiếng Việt”.</>,
        <>Nhập tiêu đề. Đường dẫn (slug) tự tạo theo tiêu đề; nếu trùng tiêu đề bài cũ sẽ có cảnh báo màu vàng.</>,
        <>Ảnh đại diện: bấm nút ⬆ để tải ảnh lên hoặc dán đường dẫn ảnh.</>,
        <>Bật “Xuất bản ngay” rồi bấm <b>Lưu bài viết</b>. Để tắt mục này nếu chỉ muốn lưu nháp.</>,
        <>Trong danh sách: 👁 xem trước, ✎ sửa, 🗑 xóa bài. Mọi thao tác đều được ghi vào Lịch sử.</>,
      ]} />

      <H2 id="tuyen-dung">4. Tuyển dụng</H2>
      <p className="text-sm text-slate-700">Mở tab <Open tab="jobs">Tuyển dụng</Open>. Nhập tiêu đề vị trí, địa điểm, loại hình, số thứ tự (số nhỏ hiện trước) và mô tả công việc. Chọn trạng thái <b>Đã xuất bản</b> để hiện trên trang chủ. Bản dịch tạo giống như với tin tức.</p>

      <H2 id="chu">5. Sửa chữ trên trang</H2>
      <Figure caption="Hình 4 – Tab Chữ trên trang: mỗi ô là một đoạn chữ trên website" notes={[{ n: 1, x: 45, y: 250, tx: 45, ty: 186 }, { n: 2, x: 250, y: 250, tx: 250, ty: 186 }, { n: 3, x: 560, y: 250, tx: 611, ty: 186 }, { n: 4, x: 770, y: 250, tx: 740, ty: 186 }, { n: 5, x: 470, y: 380, tx: 300, ty: 310 }]}>
        <Chrome active={2}><Card>
          <div className="text-[12px] font-bold">Chữ trên trang</div>
          <div className="mt-2 flex items-center gap-2"><div className="flex gap-2 text-[10px] font-bold"><span className="border-b-2 border-cyan-600 text-cyan-700">VI</span><span>EN</span><span>KO</span><span>JA</span><span>ZH</span></div><div className="flex flex-1 items-center gap-1 rounded border px-2 py-1 text-[9px] text-slate-400"><Search className="h-3 w-3" />Tìm theo nội dung chữ...</div><span className="rounded border border-cyan-200 bg-cyan-50 px-2 py-1 text-[9px] font-semibold text-cyan-700">Dịch các mục đã sửa từ tiếng Việt</span><Btn className="bg-slate-900"><Save className="h-3 w-3" />Lưu (2)</Btn></div>
          {['common (7)', 'nav (10)'].map((g) => <div key={g} className="mt-2 rounded border bg-slate-50 px-2 py-1 text-[10px] font-semibold">▸ {g}</div>)}
          <div className="mt-2 rounded border p-2"><div className="text-[10px] font-semibold">▾ hero (5)</div><div className="mt-1 font-mono text-[8px] text-slate-400">hero.title</div><Field label="" value="KHU CÔNG NGHIỆP XUÂN CẨM - HƯƠNG LÂM" /><div className="font-mono text-[8px] text-slate-400">hero.subtitle</div><Field label="" value="" /></div>
        </Card></Chrome>
      </Figure>
      <Steps items={[
        <>Chọn ngôn ngữ cần sửa: VI, EN, KO, JA, ZH.</>,
        <>Gõ vài chữ đang thấy trên website vào ô <b>Tìm</b> để tìm ngay ô cần sửa, khỏi mở từng nhóm.</>,
        <>(Chỉ ở tab ngoại ngữ) Sau khi sửa và lưu bản tiếng Việt, bấm nút này để dịch tự động những mục đó, kiểm tra lại rồi lưu.</>,
        <>Bấm <b>Lưu</b>. Số trong ngoặc là số ô đã thay đổi. Website cập nhật ngay, không cần deploy lại.</>,
        <>Chữ mờ trong ô là nội dung mặc định. <b>Xóa trắng ô</b> rồi Lưu để quay về nội dung mặc định.</>,
      ]} />

      <H2 id="anh">6. Thay ảnh trên trang</H2>
      <Figure caption="Hình 5 – Tab Ảnh trên trang: mỗi ô là một vị trí ảnh cố định" notes={[{ n: 1, x: 120, y: 395, tx: 75, ty: 306 }, { n: 2, x: 250, y: 395, tx: 170, ty: 306 }, { n: 3, x: 330, y: 395, tx: 252, ty: 306 }, { n: 4, x: 330, y: 150, tx: 236, ty: 183 }]}>
        <Chrome active={3}><Card>
          <div className="text-[12px] font-bold">Ảnh trên trang</div>
          <div className="mt-2 grid grid-cols-3 gap-3">{[['Trang chủ – Ảnh slider 1', '16:9', 160, true], ['Trang chủ – Tầm nhìn', '1:1', 100, false], ['Trang chủ – Quy hoạch', '4:5', 260, false]].map(([l, r, hue, changed]) => <div key={l as string} className="rounded border p-2"><div className="flex justify-between text-[9px] font-semibold"><span>{l as string}</span><span className="rounded bg-slate-100 px-1 text-slate-500">Khung {r as string}</span></div><div className="mt-1.5"><Thumb hue={hue as number} /></div><div className="mt-1 text-[8px] text-slate-400">{changed ? 'Đang dùng ảnh đã thay' : 'Đang dùng ảnh mặc định'}</div><div className="mt-1.5 flex gap-1"><Btn className="flex-1"><Upload className="h-3 w-3" />Thay ảnh</Btn><Btn solid={false} className="flex-1"><Crop className="h-3 w-3" />Chọn vùng</Btn>{changed && <span className="rounded border px-1.5 py-1"><RotateCcw className="h-3 w-3" /></span>}</div></div>)}</div>
        </Card></Chrome>
      </Figure>
      <Steps items={[
        <><b>Thay ảnh</b>: chọn ảnh từ máy (tối đa 25MB). Cửa sổ chọn vùng hiển thị sẽ mở ra (xem mục 7).</>,
        <><b>Chọn vùng</b>: chỉnh lại phần ảnh được hiển thị của ảnh đang dùng, không cần tải ảnh mới.</>,
        <><b>↺ Khôi phục</b>: quay về ảnh gốc của website. Nút này chỉ hiện khi ảnh đã được thay. File ảnh cũ trên máy chủ được xóa để tiết kiệm dung lượng.</>,
        <>Nhãn <b>Khung 16:9, 1:1…</b> là tỉ lệ khung ảnh trên website. Ảnh mới luôn được cắt đúng tỉ lệ này nên bố cục không bị lệch.</>,
      ]} />

      <H2 id="chon-vung">7. Chọn vùng hiển thị và nén ảnh</H2>
      <Figure caption="Hình 6 – Cửa sổ chọn vùng: kéo để di chuyển, trượt để phóng to" notes={[{ n: 1, x: 90, y: 150, tx: 330, ty: 237 }, { n: 2, x: 90, y: 300, tx: 300, ty: 336 }, { n: 3, x: 90, y: 390, tx: 230, ty: 356 }, { n: 4, x: 740, y: 330, tx: 620, ty: 384 }]}>
        <div className="flex h-full items-center justify-center bg-black/60"><div className="w-[460px] rounded-lg bg-white p-4"><div className="text-[11px] font-bold">Chọn vùng hiển thị – Trang chủ – Ảnh slider 1</div><div className="mt-1 text-[9px] text-slate-500">Kéo ảnh để chọn vùng hiển thị, dùng thanh trượt để phóng to.</div><div className="relative mt-2 h-[200px] overflow-hidden rounded"><div className="absolute -left-10 -top-6 h-[260px] w-[520px]" style={{ background: 'linear-gradient(135deg,hsl(160 55% 40%),hsl(210 60% 60%))' }} /><div className="absolute inset-0 flex items-center justify-center text-3xl text-white/80">✥</div></div><div className="mt-2 flex items-center gap-2 text-[9px] font-semibold">Phóng to<div className="h-1 flex-1 rounded bg-cyan-200"><div className="h-1 w-1/3 rounded bg-cyan-600" /></div></div><div className="mt-1.5 text-[8px] text-slate-500">Gốc: 4000×2250, 6.2MB → Lưu: rộng 2560px, định dạng WebP (nén tự động)</div><div className="mt-2 flex justify-end gap-2"><span className="rounded border px-2 py-1 text-[9px]">Hủy</span><Btn>Dùng ảnh này</Btn></div></div></div>
      </Figure>
      <Steps items={[
        <>Bấm giữ và <b>kéo ảnh</b> để đưa phần muốn hiển thị vào khung. Khung có đúng tỉ lệ như trên website.</>,
        <>Kéo <b>thanh Phóng to</b> để lấy cận cảnh hơn.</>,
        <>Dòng thông tin cho biết kích thước gốc và kích thước sẽ lưu. Ảnh tự thu nhỏ và chuyển sang WebP, thường nhẹ hơn 5–10 lần (ví dụ 2MB còn khoảng 280KB).</>,
        <>Bấm <b>Dùng ảnh này</b>. Ảnh được tải lên, ảnh cũ bị xóa khỏi máy chủ và website cập nhật ngay.</>,
      ]} />
      <p className="rounded-md bg-cyan-50 p-3 text-sm text-cyan-900">Logo không cắt khung: ảnh giữ nguyên tỉ lệ và chỉ được thu nhỏ. Nên dùng ảnh PNG nền trong suốt.</p>

      <H2 id="lich-su">8. Lịch sử chỉnh sửa</H2>
      <Figure caption="Hình 7 – Tab Lịch sử: mỗi dòng là một thay đổi" notes={[{ n: 1, x: 60, y: 320, tx: 75, ty: 228 }, { n: 2, x: 200, y: 320, tx: 185, ty: 228 }, { n: 3, x: 330, y: 320, tx: 290, ty: 228 }, { n: 4, x: 480, y: 320, tx: 420, ty: 240 }, { n: 5, x: 620, y: 320, tx: 643, ty: 228 }, { n: 6, x: 750, y: 320, tx: 731, ty: 228 }, { n: 7, x: 600, y: 110, tx: 330, ty: 128 }]}>
        <Chrome active={4}><Card>
          <div className="text-[12px] font-bold">Lịch sử chỉnh sửa</div><div className="flex items-center gap-1 text-[9px] text-slate-500"><Lock className="h-3 w-3" />Tự động ghi mọi thay đổi. Không ai sửa hay xóa được lịch sử, kể cả quản trị viên.</div>
          <div className="mt-3 grid grid-cols-[100px_110px_90px_1fr_80px_80px] gap-2 border-b pb-1 text-[8px] font-bold uppercase text-slate-500"><span>Thời gian</span><span>Tài khoản</span><span>Thao tác</span><span>Nội dung</span><span>IP</span><span>Vị trí</span></div>
          {[['16/12/26 14:05:12', 'Sửa', 'Chữ trên trang', 'hero.title [vi]'], ['16/12/26 13:50:40', 'Thêm mới', 'Ảnh trên trang', 'home.vision']].map(([t, a, tb, c]) => <div key={t} className="grid grid-cols-[100px_110px_90px_1fr_80px_80px] gap-2 border-b py-2 text-[9px]"><span>{t}</span><span>admin@…</span><span><span className={`rounded px-1 font-bold ${a === 'Sửa' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>{a}</span><div className="text-slate-500">{tb}</div></span><span><span className="font-mono text-slate-400">{c}</span><div className="text-cyan-700">Xem chi tiết</div></span><span className="font-mono">113.23.x.x</span><span className="text-cyan-700">📍 Google Maps</span></div>)}
        </Card></Chrome>
      </Figure>
      <Steps items={[
        <><b>Thời gian</b> lấy theo giờ máy chủ, không chỉnh được từ máy người dùng.</>,
        <><b>Tài khoản</b>: email của người đã thao tác.</>,
        <><b>Thao tác</b>: Thêm mới, Sửa hoặc Xóa, và mục bị ảnh hưởng (Tin tức, Tuyển dụng, Chữ, Ảnh).</>,
        <><b>Xem chi tiết</b>: hiện từng trường đã đổi. Giá trị cũ gạch đỏ, giá trị mới màu xanh.</>,
        <><b>IP</b> mạng của máy thao tác. Rê chuột lên để xem trình duyệt/thiết bị.</>,
        <><b>Vị trí</b>: mở Google Maps tại vị trí máy lúc thao tác, kèm sai số (±m).</>,
        <>Lịch sử được cơ sở dữ liệu khóa: không có nút sửa/xóa, và kể cả có gọi thẳng vào máy chủ cũng bị từ chối. Lọc theo mục và bấm Mới hơn/Cũ hơn để xem thêm. Mở tab <Open tab="history">Lịch sử</Open>.</>,
      ]} />

      <H2 id="luu-y">9. Lưu ý và câu hỏi thường gặp</H2>
      <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
        <li><b>Sửa xong không thấy thay đổi?</b> Tải lại trang website (F5). Trình duyệt có thể giữ bản cũ vài giây.</li>
        <li><b>Báo lỗi “Cần cấp quyền vị trí…” khi lưu?</b> Quyền vị trí đã bị tắt giữa chừng. Bật lại theo mục 1 rồi tải lại trang admin.</li>
        <li><b>Muốn quay về nội dung cũ?</b> Với chữ: xóa trắng ô rồi Lưu. Với ảnh: bấm ↺. Với tin tức: xem giá trị cũ trong Lịch sử rồi nhập lại.</li>
        <li><b>Không đổi được bố cục, thêm/bớt mục?</b> Đúng như thiết kế: admin chỉ đổi nội dung. Muốn đổi bố cục thì cần lập trình viên sửa code.</li>
        <li><b>Kết quả tìm Google (SEO)</b> cập nhật chữ mới sau lần build/deploy kế tiếp. Người xem website thấy thay đổi ngay.</li>
        <li>Ảnh tải lên chỉ lưu trên máy chủ Supabase, không làm nặng kho mã GitHub.</li>
        <li>Luôn <b>Đăng xuất</b> khi dùng máy tính chung.</li>
      </ul>
    </article>
  </section>;
}
