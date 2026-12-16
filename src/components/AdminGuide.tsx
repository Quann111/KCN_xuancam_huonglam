import { ReactNode, useEffect, useRef, useState } from 'react';
import { BookOpen, Briefcase, Crop, Eye, History, Monitor, Smartphone, Tablet as TabletIcon, Image as ImageIcon, Lock, MapPin, Newspaper, RotateCcw, Save, Search, Type, Upload } from 'lucide-react';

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

/** A real screenshot with numbered callouts; note coordinates are in the image's own pixels. */
function PhotoFigure({ src, width, height, alt, caption, notes }: { src: string; width: number; height: number; alt: string; caption: string; notes: (Note & { label?: string })[] }) {
  return <figure className="my-5">
    <div className="relative mx-auto w-full overflow-hidden rounded-lg border border-slate-300 shadow-sm" style={{ maxWidth: width * 1.3 }}>
      <img src={src} alt={alt} width={width} height={height} className="block h-auto w-full" />
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${width} ${height}`}>
        <defs><marker id="ah-photo" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#ef4444" /></marker></defs>
        {notes.map((m) => <g key={m.n}>
          <line x1={m.x} y1={m.y} x2={m.tx} y2={m.ty} stroke="#ef4444" strokeWidth="3" markerEnd="url(#ah-photo)" />
          <circle cx={m.x} cy={m.y} r="13" fill="#ef4444" stroke="#fff" strokeWidth="2" /><text x={m.x} y={m.y + 4.5} textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">{m.n}</text>
        </g>)}
      </svg>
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
  ['chon-vung', '7. Chọn vùng cho từng màn hình'],
  ['lich-su', '8. Lịch sử chỉnh sửa'],
  ['sao-luu', '9. Sao lưu và khôi phục theo ngày giờ'],
  ['luu-y', '10. Lưu ý và câu hỏi thường gặp'],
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
      <PhotoFigure src={`${import.meta.env.BASE_URL}admin-guide/chrome-cho-phep-vi-tri.png`} width={463} height={385} alt="Hộp thoại Chrome hỏi quyền vị trí" caption="Hình 1 – Hộp thoại Chrome xin quyền vị trí (ảnh chụp thật)" notes={[
        { n: 1, x: 40, y: 110, tx: 150, ty: 54, label: 'Biểu tượng vị trí' },
        { n: 2, x: 430, y: 183, tx: 378, ty: 183, label: 'Chọn dòng này' },
        { n: 3, x: 430, y: 275, tx: 378, ty: 275, label: 'Không chọn' },
      ]} />
      <Steps items={[
        <>Đăng nhập bằng email và mật khẩu quản trị. Chrome hiện hộp thoại <b>“… wants to Know your location”</b> ngay dưới thanh địa chỉ. Nếu hộp thoại không tự hiện, bấm biểu tượng <b>Use your location?</b> ở đầu thanh địa chỉ để mở lại.</>,
        <>Bấm <b>Allow while visiting the site</b> (Cho phép khi truy cập trang web). Chrome sẽ nhớ lựa chọn, lần sau không hỏi lại. Chọn <b>Allow this time</b> cũng được, nhưng lần sau Chrome sẽ hỏi lại.</>,
        <><b>Không bấm Never allow</b> (Không bao giờ cho phép), nếu không sẽ không mở được các tab chỉnh sửa. Nếu lỡ bấm: bấm biểu tượng bên trái thanh địa chỉ, bật lại <b>Vị trí</b> (Location), rồi bấm <b>Thử lại</b> trên trang admin.</>,
      ]} />
      <h3 className="pt-2 font-bold">Lỡ chặn vị trí? Bật lại như sau</h3>
      <PhotoFigure src={`${import.meta.env.BASE_URL}admin-guide/chrome-bat-lai-vi-tri.png`} width={349} height={439} alt="Bảng cài đặt trang web của Chrome, mục Location" caption="Hình 1b – Bật lại quyền vị trí trong Chrome (ảnh chụp thật)" notes={[
        { n: 1, x: 120, y: 70, tx: 30, ty: 20 },
        { n: 2, x: 200, y: 140, tx: 252, ty: 166 },
        { n: 3, x: 300, y: 250, tx: 200, ty: 218 },
      ]} />
      <Steps items={[
        <>Bấm biểu tượng <b>cài đặt trang</b> ở đầu thanh địa chỉ, bên trái chữ <i>xuancamhuonglamip.vn</i>.</>,
        <>Ở dòng <b>Location</b> (Vị trí) có biểu tượng gạch chéo và công tắc đang tắt (màu xám): bấm công tắc để <b>bật</b>.</>,
        <>Hoặc bấm <b>Reset permission</b> (Đặt lại quyền), rồi tải lại trang (F5). Chrome sẽ hỏi lại, lần này chọn <b>Allow while visiting the site</b>.</>,
        <>Quay lại trang admin, bấm <b>Thử lại</b> hoặc tải lại trang. Các tab chỉnh sửa sẽ mở ra.</>,
      ]} />
      <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">Nếu chưa cho phép, các tab Tin tức, Tuyển dụng, Chữ và Ảnh sẽ hiện màn hình <b>“Cần cấp quyền vị trí”</b> thay cho nội dung. Tab Lịch sử và Hướng dẫn vẫn xem được bình thường.</p>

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
      <p className="text-sm text-slate-700">Mỗi vị trí ảnh có <b>4 ảnh riêng</b> cho 4 loại màn hình: <b>Máy tính</b> (ngang, từ 1024px), <b>Máy tính bảng ngang</b> (máy cảm ứng xoay ngang), <b>Máy tính bảng dọc</b> (768–1023px, cầm dọc) và <b>Điện thoại</b> (dưới 768px, luôn dọc). Website tự chọn đúng ảnh theo màn hình người xem. Ví dụ ảnh slider trên máy tính là khung ngang 16:9, còn trên điện thoại là khung dọc, nên cần chọn vùng khác nhau.</p>
      <Figure caption="Hình 5 – Tab Ảnh trên trang: mỗi ô hiện 4 ảnh xem trước cho máy tính, bảng ngang, bảng dọc, điện thoại" notes={[{ n: 1, x: 120, y: 410, tx: 84, ty: 354 }, { n: 2, x: 250, y: 410, tx: 182, ty: 354 }, { n: 3, x: 330, y: 410, tx: 252, ty: 354 }, { n: 4, x: 330, y: 150, tx: 200, ty: 232 }]}>
        <Chrome active={3}><Card>
          <div className="text-[12px] font-bold">Ảnh trên trang</div>
          <div className="mt-2 grid grid-cols-3 gap-3">{([['Trang chủ – Ảnh slider 1', 160, true, [1.78, 1.33, 0.75, 0.47]], ['Trang chủ – Tầm nhìn', 100, false, [1, 1, 0.8, 0.8]], ['Trang chủ – Quy hoạch', 260, false, [0.8, 0.8, 0.8, 0.8]]] as const).map(([l, hue, changed, r]) => <div key={l} className="rounded border p-2"><div className="text-[9px] font-semibold">{l}</div>
            <div className="mt-1.5 flex h-[118px] items-end justify-center gap-1.5 rounded bg-slate-100 p-1.5">{(['Máy tính', 'Bảng ngang', 'Bảng dọc', 'Đ.thoại'] as const).map((d, i) => { const h = i < 2 ? 44 : 74; return <div key={d} className="flex flex-col items-center gap-0.5"><div className="rounded-sm border-2 border-slate-700" style={{ height: h, width: Math.min(h * r[i], 58), background: `linear-gradient(135deg,hsl(${hue} 55% 45%),hsl(${hue + 50} 60% 60%))` }} /><span className={`text-[7px] font-semibold ${changed ? 'text-cyan-700' : 'text-slate-400'}`}>{d}</span></div>; })}</div>
            <div className="mt-1 text-[8px] text-slate-400">{changed ? 'Đang dùng ảnh đã thay' : 'Đang dùng ảnh mặc định'}</div><div className="mt-1.5 flex gap-1"><Btn className="flex-1"><Upload className="h-3 w-3" />Thay ảnh</Btn><Btn solid={false} className="flex-1"><Crop className="h-3 w-3" />Chọn vùng</Btn>{changed && <span className="rounded border px-1.5 py-1"><RotateCcw className="h-3 w-3" /></span>}</div></div>)}</div>
        </Card></Chrome>
      </Figure>
      <Steps items={[
        <><b>Thay ảnh</b>: chọn ảnh mới từ máy (tối đa 25MB). Cửa sổ chọn vùng mở ra để bạn chỉnh cho cả 4 loại màn hình (xem mục 7).</>,
        <><b>Chọn vùng</b>: chỉnh lại vùng hiển thị của ảnh đang dùng mà không cần tải ảnh mới. Hệ thống giữ sẵn một bản ảnh gốc đã nén, nên chọn lại vùng không làm ảnh kém nét.</>,
        <><b>↺ Khôi phục</b>: quay về ảnh mặc định của website cho <b>cả 4 loại màn hình</b>. Các file đã tải lên bị xóa khỏi máy chủ.</>,
        <>4 ảnh nhỏ là bản xem trước cho máy tính, bảng ngang, bảng dọc và điện thoại. Chữ màu xanh nghĩa là loại màn hình đó đang dùng ảnh đã thay.</>,
      ]} />

      <H2 id="chon-vung">7. Chọn vùng hiển thị cho từng loại màn hình</H2>
      <Figure caption="Hình 6 – Cửa sổ chọn vùng: 4 tab cho 4 loại màn hình, xem trước cả 4 ngay bên dưới" notes={[{ n: 1, x: 40, y: 60, tx: 200, ty: 86 }, { n: 2, x: 40, y: 190, tx: 385, ty: 170 }, { n: 3, x: 40, y: 270, tx: 430, ty: 250 }, { n: 4, x: 770, y: 120, tx: 668, ty: 86 }, { n: 5, x: 770, y: 300, tx: 461, ty: 290 }, { n: 6, x: 770, y: 425, tx: 668, ty: 410 }]}>
        <div className="flex h-full items-center justify-center bg-black/60"><div className="w-[640px] rounded-lg bg-white p-3">
          <div className="text-[11px] font-bold">Chọn vùng hiển thị – Trang chủ – Ảnh slider 1</div>
          <div className="mt-1.5 flex items-center gap-2.5 border-b text-[8.5px] font-bold"><span className="flex items-center gap-1 border-b-2 border-transparent pb-1 text-slate-500"><Monitor className="h-3 w-3" />Máy tính</span><span className="flex items-center gap-1 border-b-2 border-transparent pb-1 text-slate-500"><TabletIcon className="h-3 w-3 rotate-90" />Bảng ngang</span><span className="flex items-center gap-1 border-b-2 border-transparent pb-1 text-slate-500"><TabletIcon className="h-3 w-3" />Bảng dọc</span><span className="flex items-center gap-1 border-b-2 border-cyan-600 pb-1 text-cyan-700"><Smartphone className="h-3 w-3" />Điện thoại</span><span className="ml-auto mb-1 flex items-center gap-1 rounded border border-cyan-600 px-2 py-0.5 text-cyan-700"><Eye className="h-3 w-3" />Xem thử</span></div>
          <div className="mt-2 flex justify-center"><div className="relative h-[130px] w-[62px] overflow-hidden rounded" style={{ background: 'linear-gradient(135deg,hsl(160 55% 40%),hsl(210 60% 60%))' }}><div className="absolute inset-0 flex items-center justify-center text-xl text-white/80">✥</div></div></div>
          <div className="mx-auto mt-1.5 flex w-[260px] items-center gap-2 text-[9px] font-semibold">Phóng to<div className="h-1 flex-1 rounded bg-cyan-200"><div className="h-1 w-1/4 rounded bg-cyan-600" /></div></div>
          <div className="mt-1 text-center text-[8px] text-slate-500">Điện thoại · khung 1:2.11 · Gốc 3850×2152 → lưu 828×1748px WebP</div>
          <div className="mt-2 flex items-end justify-center gap-3 border-t pt-2">
            <div className="flex flex-col items-center"><div className="h-[48px] w-[77px] rounded-t border-[3px] border-b-[5px] border-slate-800" style={{ background: 'linear-gradient(135deg,hsl(160 55% 40%),hsl(210 60% 60%))' }} /><div className="h-1 w-[88px] rounded-b bg-slate-400" /><span className="mt-0.5 text-[7px] font-semibold text-slate-500">Máy tính</span></div>
            <div className="flex flex-col items-center"><div className="h-[46px] w-[61px] rounded-md border-[3px] border-slate-800" style={{ background: 'linear-gradient(135deg,hsl(165 55% 40%),hsl(215 60% 60%))' }} /><span className="mt-0.5 text-[7px] font-semibold text-slate-500">Bảng ngang</span></div>
            <div className="flex flex-col items-center"><div className="h-[64px] w-[48px] rounded-md border-[3px] border-slate-800" style={{ background: 'linear-gradient(135deg,hsl(170 55% 40%),hsl(220 60% 60%))' }} /><span className="mt-0.5 text-[7px] font-semibold text-slate-500">Bảng dọc</span></div>
            <div className="flex flex-col items-center"><div className="h-[64px] w-[30px] rounded-lg border-[3px] border-slate-800 ring-2 ring-cyan-500 ring-offset-1" style={{ background: 'linear-gradient(135deg,hsl(150 55% 40%),hsl(200 60% 60%))' }} /><span className="mt-0.5 text-[7px] font-semibold text-cyan-700">Điện thoại</span></div>
          </div>
          <div className="mt-2 flex items-center justify-end gap-2"><span className="mr-auto text-[8px] text-slate-400">Sẽ lưu 4 ảnh riêng</span><span className="rounded border px-2 py-1 text-[9px]">Hủy</span><Btn>Lưu ảnh</Btn></div>
        </div></div>
      </Figure>
      <Steps items={[
        <>Chọn tab <b>Máy tính</b>, <b>Máy tính bảng ngang</b>, <b>Máy tính bảng dọc</b> hoặc <b>Điện thoại</b> (luôn dọc). Khung chỉnh có đúng tỉ lệ ảnh trên loại màn hình đó: màn hình ngang dùng khung ngang, bảng dọc và điện thoại dùng khung dọc. Mỗi tab giữ vùng chọn riêng, không ảnh hưởng tab khác.</>,
        <>Bấm giữ và <b>kéo ảnh</b> để đưa phần muốn hiển thị vào khung. Các đường lưới chia ba giúp căn bố cục.</>,
        <>Kéo thanh <b>Phóng to</b> để lấy cận cảnh. Dòng bên dưới cho biết kích thước sẽ lưu; nếu thấy <b>⚠ ảnh hơi nhỏ</b> thì nên dùng ảnh gốc lớn hơn để không bị mờ.</>,
        <>Bấm <b>Xem thử</b> để xem cùng lúc ảnh trên cả 4 màn hình (máy tính, bảng ngang, bảng dọc, điện thoại), có mô phỏng chữ trên trang để thấy ảnh nằm ở đâu. Bấm vào một thiết bị để quay lại chỉnh thiết bị đó.</>,
        <>Phần <b>Xem trước</b> cập nhật ngay khi bạn kéo. Muốn dùng một ảnh hoàn toàn khác cho riêng một loại màn hình (ví dụ ảnh dọc cho điện thoại), bấm <b>“Dùng ảnh khác cho …”</b>. Thiết bị đó sẽ có chấm cam trên tab. Bấm “Quay lại ảnh chung” để bỏ.</>,
        <>Bấm <b>Lưu ảnh</b>. Hệ thống nén từng ảnh sang WebP theo đúng cỡ của từng màn hình (máy tính tối đa 2560px, bảng ngang 1600px, bảng dọc 1200px, điện thoại 828px), tải lên, xóa file cũ, và website cập nhật ngay.</>,
      ]} />
      <p className="rounded-md bg-cyan-50 p-3 text-sm text-cyan-900"><b>Mẹo:</b> Muốn kiểm tra trên web thật, mở website rồi thu hẹp cửa sổ trình duyệt hoặc mở bằng điện thoại. Ảnh đổi theo độ rộng màn hình. Logo không chia theo màn hình: ảnh giữ nguyên tỉ lệ, chỉ thu nhỏ và nén, nên dùng PNG nền trong suốt.</p>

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

      <H2 id="sao-luu">9. Sao lưu và khôi phục theo ngày giờ</H2>
      <p className="text-sm text-slate-700">Mỗi lần lưu tin tức, tuyển dụng, chữ hoặc ảnh, hệ thống tự giữ một bản đầy đủ của nội dung <b>trước khi sửa</b>. Nhờ vậy có thể đưa website về đúng như lúc trước một lần cập nhật bất kỳ. Mở tab <Open tab="backup">Sao lưu</Open>.</p>
      <Steps items={[
        <>Bấm <b>Tạo bản sao lưu</b> (nút xanh lá) để chụp lại toàn bộ dữ liệu hiện tại, ví dụ trước khi sửa nhiều. Bản này hiện trong danh sách với nút <b>Quay về bản này</b>.</>,
        <>Danh sách <b>Các lần cập nhật</b> xếp mới nhất lên đầu: ngày giờ, tài khoản, số thay đổi và tóm tắt nội dung. Các thay đổi lưu cùng lúc (trong vòng 5 giây) được gộp thành một lần.</>,
        <>Bấm <b>Quay về trước lần này</b> ở lần cập nhật muốn bỏ. Ô <b>Khôi phục về thời điểm</b> tự điền giờ ngay trước lần đó. Có thể tự nhập ngày giờ khác, chính xác tới giây.</>,
        <>Chọn <b>Phần cần khôi phục</b>: Tin tức, Tuyển dụng, Chữ trên trang, Ảnh trên trang. Bỏ chọn phần nào thì phần đó giữ nguyên.</>,
        <>Xem danh sách <b>Sẽ đưa … mục về như lúc …</b>: mục nào được trả lại nội dung cũ, mục nào bị xóa vì lúc đó chưa có.</>,
        <>Bấm <b>Khôi phục</b> và xác nhận. Tải lại website (F5) để thấy nội dung cũ.</>,
      ]} />
      <p className="rounded-md bg-cyan-50 p-3 text-sm text-cyan-900"><b>Khôi phục nhầm?</b> Bản thân lần khôi phục cũng được ghi vào Lịch sử và tạo bản sao lưu mới, nên chỉ cần chọn lại thời điểm ngay trước lần khôi phục đó. Bản sao lưu chỉ có từ khi tính năng được bật (16/12/2026); thay đổi trước ngày này không khôi phục được. File ảnh đã bị thay thì đã xóa khỏi máy chủ, nên khôi phục ảnh cũ có thể không hiện ảnh – khi đó tải lại ảnh.</p>

      <H2 id="luu-y">10. Lưu ý và câu hỏi thường gặp</H2>
      <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
        <li><b>Sửa xong không thấy thay đổi?</b> Tải lại trang website (F5). Trình duyệt có thể giữ bản cũ vài giây.</li>
        <li><b>Báo lỗi “Cần cấp quyền vị trí…” khi lưu?</b> Quyền vị trí đã bị tắt giữa chừng. Bật lại theo mục 1 rồi tải lại trang admin.</li>
        <li><b>Muốn quay về nội dung cũ?</b> Với chữ: xóa trắng ô rồi Lưu. Với ảnh: bấm ↺. Muốn trả lại nhiều thứ cùng lúc, kể cả tin tức đã xóa: dùng tab Sao lưu (mục 9).</li>
        <li><b>Không đổi được bố cục, thêm/bớt mục?</b> Đúng như thiết kế: admin chỉ đổi nội dung. Muốn đổi bố cục thì cần lập trình viên sửa code.</li>
        <li><b>Kết quả tìm Google (SEO)</b> cập nhật chữ mới sau lần build/deploy kế tiếp. Người xem website thấy thay đổi ngay.</li>
        <li>Ảnh tải lên chỉ lưu trên máy chủ Supabase, không làm nặng kho mã GitHub.</li>
        <li>Luôn <b>Đăng xuất</b> khi dùng máy tính chung.</li>
      </ul>
    </article>
  </section>;
}
