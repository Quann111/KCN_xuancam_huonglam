import { PointerEvent, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

type Props = {
  file: File;
  /** width/height of the frame on the site; null = no crop (keep whole image) */
  aspect: number | null;
  maxWidth: number;
  title: string;
  onCancel: () => void;
  onDone: (blob: Blob) => void;
};

const QUALITY = 0.82;

/** Crop (drag + zoom inside the site's frame ratio), then resize and encode to WebP. */
export default function ImageCropper({ file, aspect, maxWidth, title, onCancel, onDone }: Props) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [frame, setFrame] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState('');
  const frameRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => setImg(image);
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const ratio = aspect ?? (img ? img.naturalWidth / img.naturalHeight : 16 / 9);
  useEffect(() => {
    const measure = () => { const w = frameRef.current?.clientWidth ?? 0; setFrame({ w, h: w / ratio }); };
    measure(); window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [ratio, img]);

  // Scale so the image just covers the frame at zoom=1.
  const baseScale = img && frame.w ? Math.max(frame.w / img.naturalWidth, frame.h / img.naturalHeight) : 1;
  const scale = baseScale * zoom;
  const dispW = (img?.naturalWidth ?? 0) * scale;
  const dispH = (img?.naturalHeight ?? 0) * scale;
  const clamp = (p: { x: number; y: number }) => ({ x: Math.min(0, Math.max(frame.w - dispW, p.x)), y: Math.min(0, Math.max(frame.h - dispH, p.y)) });

  // Center whenever image/frame/zoom changes keep it in bounds.
  useEffect(() => { setPos((p) => clamp(p.x === 0 && p.y === 0 && zoom === 1 ? { x: (frame.w - dispW) / 2, y: (frame.h - dispH) / 2 } : p)); }, [frame.w, frame.h, img]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setPos((p) => clamp(p)); }, [zoom]); // eslint-disable-line react-hooks/exhaustive-deps

  const onDown = (e: PointerEvent) => { if (!aspect) return; (e.target as Element).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y }; };
  const onMove = (e: PointerEvent) => { const d = drag.current; if (!d) return; setPos(clamp({ x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y })); };
  const onUp = () => { drag.current = null; };

  const confirm = async () => {
    if (!img) return;
    setBusy(true);
    const sx = -pos.x / scale, sy = -pos.y / scale, sw = frame.w / scale, sh = frame.h / scale;
    const outW = Math.round(Math.min(maxWidth, sw));
    const outH = Math.round(outW / (sw / sh));
    const canvas = document.createElement('canvas');
    canvas.width = outW; canvas.height = outH;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', QUALITY));
    setBusy(false);
    if (!blob) { setInfo('Trình duyệt không nén được ảnh.'); return; }
    onDone(blob);
  };

  const outW = img ? Math.round(Math.min(maxWidth, frame.w / scale)) : 0;

  return <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4" role="dialog" aria-modal="true">
    <div className="w-full max-w-3xl rounded-lg bg-white p-5 shadow-xl">
      <div className="flex items-center justify-between"><h3 className="font-bold">{title}</h3><button type="button" onClick={onCancel} title="Đóng" className="p-1 text-slate-500"><X className="w-5 h-5" /></button></div>
      <p className="mt-1 text-sm text-slate-500">{aspect ? 'Kéo ảnh để chọn vùng hiển thị, dùng thanh trượt để phóng to. Khung này đúng tỉ lệ trên website.' : 'Ảnh giữ nguyên tỉ lệ, chỉ được thu nhỏ và nén.'}</p>
      <div ref={frameRef} className="relative mx-auto mt-4 w-full overflow-hidden rounded bg-slate-200 touch-none select-none" style={{ maxWidth: `calc(60vh * ${ratio})`, height: frame.h || 300, cursor: aspect ? 'grab' : 'default' }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        {img && <img src={img.src} alt="" draggable={false} className="absolute max-w-none pointer-events-none" style={{ left: pos.x, top: pos.y, width: dispW, height: dispH }} />}
      </div>
      {aspect && <label className="mt-4 flex items-center gap-3 text-sm font-semibold">Phóng to<input type="range" min={1} max={4} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-cyan-600" /></label>}
      <p className="mt-3 text-xs text-slate-500">Gốc: {img ? `${img.naturalWidth}×${img.naturalHeight}` : '…'}, {(file.size / 1024 / 1024).toFixed(1)}MB → Lưu: rộng {outW}px, định dạng WebP (nén tự động)</p>
      {info && <p className="mt-2 text-sm text-red-600">{info}</p>}
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold">Hủy</button>
        <button type="button" disabled={!img || busy} onClick={() => void confirm()} className="rounded-md bg-cyan-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{busy ? 'Đang nén...' : 'Dùng ảnh này'}</button>
      </div>
    </div>
  </div>;
}
