import { ChangeEvent, HTMLAttributes, PointerEvent, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, ImagePlus, Monitor, Smartphone, Tablet, X } from 'lucide-react';
import { Device, DEVICES, ImageSlot } from '../lib/site-content';

export type CropResult = { device: Device; blob: Blob };
type Props = {
  slot: ImageSlot;
  /** Image every device starts from (new upload, or the stored original when re-cropping). */
  file: Blob;
  /** true when `file` is a new upload that should also be kept as the re-crop original */
  isNewSource: boolean;
  onCancel: () => void;
  onDone: (results: CropResult[], source: Blob | null) => void;
};

const QUALITY = 0.78;
/** The kept original is only used for re-cropping, so it is stored smaller and more compressed. */
const SOURCE_MAX = 2560;
const SOURCE_QUALITY = 0.7;
const ICONS: Record<Device, typeof Monitor> = { pc: Monitor, tabletLandscape: Tablet, tablet: Tablet, mobile: Smartphone };
const EMPTY: DeviceState = { image: null, crop: { zoom: 1, cx: 0.5, cy: 0.5 } };

type Loaded = { el: HTMLImageElement; url: string; blob: Blob };
/** Crop kept resolution-independent: zoom (1 = just covers the frame) and centre point (0..1). */
type Crop = { zoom: number; cx: number; cy: number };
type DeviceState = { image: Loaded | null; crop: Crop };

function loadImage(blob: Blob): Promise<Loaded> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const el = new Image();
    el.onload = () => resolve({ el, url, blob });
    el.onerror = () => reject(new Error('Không đọc được ảnh'));
    el.src = url;
  });
}

/** Source rectangle (in image pixels) for a crop at a given frame ratio. */
function cropRect(img: HTMLImageElement, aspect: number, c: Crop) {
  const nw = img.naturalWidth, nh = img.naturalHeight;
  const sw0 = Math.min(nw, nh * aspect);
  const sw = sw0 / c.zoom, sh = sw / aspect;
  const sx = Math.min(nw - sw, Math.max(0, c.cx * nw - sw / 2));
  const sy = Math.min(nh - sh, Math.max(0, c.cy * nh - sh / 2));
  return { sx, sy, sw, sh };
}

/** A box of the given width showing the crop, drawn with CSS background (live, no canvas). */
function CropView({ img, aspect, crop, width, className = '', children, ...handlers }: { img: HTMLImageElement; aspect: number; crop: Crop; width: number; className?: string; children?: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  const { sx, sy, sw } = cropRect(img, aspect, crop);
  const k = width / sw;
  return <div {...handlers} className={`relative overflow-hidden ${className}`} style={{ width, height: width / aspect, backgroundImage: `url(${img.src})`, backgroundRepeat: 'no-repeat', backgroundSize: `${img.naturalWidth * k}px ${img.naturalHeight * k}px`, backgroundPosition: `${-sx * k}px ${-sy * k}px` }}>{children}</div>;
}

async function encode(img: HTMLImageElement, rect: { sx: number; sy: number; sw: number; sh: number }, maxWidth: number, quality = QUALITY) {
  const outW = Math.round(Math.min(maxWidth, rect.sw));
  const outH = Math.round(outW * rect.sh / rect.sw);
  const canvas = document.createElement('canvas');
  canvas.width = outW; canvas.height = outH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, outW, outH);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', quality));
  if (!blob) throw new Error('Trình duyệt không nén được ảnh');
  return blob;
}

/** Per-device crop (PC / landscape tablet / upright tablet / phone), each with its own area and optionally its own photo, with live previews. */
export default function ImageCropper({ slot, file, isNewSource, onCancel, onDone }: Props) {
  const devices = slot.aspect ? DEVICES : DEVICES.filter((d) => d.id === 'pc');
  const [base, setBase] = useState<Loaded | null>(null);
  const [state, setState] = useState<Record<Device, DeviceState>>(() => ({ pc: EMPTY, tabletLandscape: EMPTY, tablet: EMPTY, mobile: EMPTY }));
  const [active, setActive] = useState<Device>('pc');
  const [previewAll, setPreviewAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [frameW, setFrameW] = useState(600);
  const area = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; crop: Crop } | null>(null);

  useEffect(() => { let alive = true; loadImage(file).then((l) => alive && setBase(l), (e) => setError(e.message)); return () => { alive = false; }; }, [file]);
  useEffect(() => () => { if (base) URL.revokeObjectURL(base.url); }, [base]);

  const imgFor = (d: Device) => state[d].image?.el ?? base?.el ?? null;
  const aspectFor = (d: Device) => slot.aspect?.[d] ?? (base ? base.el.naturalWidth / base.el.naturalHeight : 16 / 9);

  // Fit the editing frame inside the dialog: limited by width and by ~52% of screen height.
  useEffect(() => {
    const measure = () => { const w = area.current?.clientWidth ?? 600; setFrameW(Math.max(120, Math.min(w, window.innerHeight * 0.52 * aspectFor(active)))); };
    measure(); window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [active, base]); // eslint-disable-line react-hooks/exhaustive-deps

  const setCrop = (d: Device, crop: Crop) => setState((s) => ({ ...s, [d]: { ...s[d], crop } }));
  const img = imgFor(active);
  const aspect = aspectFor(active);
  const crop = state[active].crop;

  const onDown = (e: PointerEvent<HTMLDivElement>) => { if (!slot.aspect) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, crop }; };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current; if (!d || !img) return;
    const { sw } = cropRect(img, aspect, d.crop);
    const perPx = sw / frameW; // image pixels per screen pixel
    const r0 = cropRect(img, aspect, d.crop);
    const cx = (r0.sx + r0.sw / 2 - (e.clientX - d.x) * perPx) / img.naturalWidth;
    const cy = (r0.sy + r0.sh / 2 - (e.clientY - d.y) * perPx) / img.naturalHeight;
    const next = cropRect(img, aspect, { ...d.crop, cx, cy }); // clamp to image bounds
    setCrop(active, { ...d.crop, cx: (next.sx + next.sw / 2) / img.naturalWidth, cy: (next.sy + next.sh / 2) / img.naturalHeight });
  };
  const onUp = () => { drag.current = null; };

  const replaceForDevice = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    try { const l = await loadImage(f); setState((s) => ({ ...s, [active]: { image: l, crop: { zoom: 1, cx: 0.5, cy: 0.5 } } })); } catch (err) { setError((err as Error).message); }
  };
  const useBaseForDevice = () => setState((s) => ({ ...s, [active]: { image: null, crop: { zoom: 1, cx: 0.5, cy: 0.5 } } }));

  const outInfo = useMemo(() => {
    if (!img) return '';
    const { sw } = cropRect(img, aspect, crop);
    const w = Math.round(Math.min(slot.maxWidth[active], sw));
    return `Gốc ${img.naturalWidth}×${img.naturalHeight} → lưu ${w}×${Math.round(w / aspect)}px WebP${sw < slot.maxWidth[active] * 0.6 ? ' · ⚠ ảnh hơi nhỏ, có thể bị mờ' : ''}`;
  }, [img, aspect, crop, active, slot.maxWidth]);

  const confirm = async () => {
    if (!base) return;
    setBusy(true); setError('');
    try {
      const results: CropResult[] = [];
      for (const d of devices) {
        const im = imgFor(d.id)!;
        results.push({ device: d.id, blob: await encode(im, cropRect(im, aspectFor(d.id), state[d.id].crop), slot.maxWidth[d.id]) });
      }
      let source: Blob | null = null;
      if (isNewSource && slot.aspect) {
        const r = { sx: 0, sy: 0, sw: base.el.naturalWidth, sh: base.el.naturalHeight };
        source = await encode(base.el, r, SOURCE_MAX, SOURCE_QUALITY);
      }
      onDone(results, source);
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  };

  /** Screen heights for the preview, so every device shows at a comparable size. */
  const previewH: Record<Device, number> = { pc: 138, tabletLandscape: 128, tablet: 150, mobile: 150 };

  return <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-3 md:items-center" role="dialog" aria-modal="true">
    <div className="w-full max-w-4xl rounded-lg bg-white p-4 shadow-xl md:p-5">
      <div className="flex items-center justify-between"><h3 className="font-bold">Chọn vùng hiển thị – {slot.label}</h3><button type="button" onClick={onCancel} title="Đóng" className="p-1 text-slate-500"><X className="w-5 h-5" /></button></div>
      <p className="mt-1 text-sm text-slate-500">{slot.aspect ? 'Mỗi loại màn hình có khung và vùng hiển thị riêng. Chọn từng tab, kéo ảnh để chọn vùng, trượt để phóng to. Có thể dùng ảnh khác cho riêng một loại màn hình.' : 'Logo giữ nguyên tỉ lệ, chỉ thu nhỏ và nén. Dùng chung cho mọi màn hình.'}</p>

      {slot.aspect && <div className="mt-3 flex flex-wrap items-center gap-1 border-b border-slate-200" role="tablist">
        {devices.map((d) => { const I = ICONS[d.id]; return <button key={d.id} type="button" role="tab" aria-selected={active === d.id} onClick={() => { setActive(d.id); setPreviewAll(false); }} className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-bold ${active === d.id && !previewAll ? 'border-cyan-600 text-cyan-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}><I className={`w-4 h-4 ${d.id === 'tabletLandscape' ? 'rotate-90' : ''}`} />{d.label}<span className="hidden text-[11px] font-normal text-slate-400 sm:inline">({d.hint})</span>{state[d.id].image && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" title="Dùng ảnh riêng" />}</button>; })}
        <button type="button" onClick={() => setPreviewAll((v) => !v)} className={`ml-auto inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-bold ${previewAll ? 'bg-cyan-600 text-white' : 'border border-cyan-600 text-cyan-700'}`}><Eye className="w-4 h-4" />Xem thử</button>
      </div>}

      <div ref={area} className="mt-4">
        {!img && <div className="flex h-60 items-center justify-center rounded bg-slate-100 text-sm text-slate-400">{error || 'Đang mở ảnh…'}</div>}

        {img && !previewAll && <>
          <CropView img={img} aspect={aspect} crop={crop} width={frameW} className={`mx-auto rounded bg-slate-200 touch-none select-none ${slot.aspect ? 'cursor-grab active:cursor-grabbing' : ''}`} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
            {slot.aspect && <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">{Array.from({ length: 9 }, (_, i) => <span key={i} className="border border-white/25" />)}</div>}
          </CropView>
          {slot.aspect && <label className="mx-auto mt-3 flex items-center gap-3 text-sm font-semibold" style={{ maxWidth: Math.max(frameW, 280) }}>Phóng to<input type="range" min={1} max={4} step={0.01} value={crop.zoom} onChange={(e) => setCrop(active, { ...crop, zoom: Number(e.target.value) })} className="flex-1 accent-cyan-600" /></label>}
          <p className="mt-2 text-center text-xs text-slate-500">{DEVICES.find((d) => d.id === active)!.label} · khung {aspect >= 1 ? `${(aspect).toFixed(2)}:1` : `1:${(1 / aspect).toFixed(2)}`} · {outInfo}</p>
          {slot.aspect && <div className="mt-2 flex flex-wrap justify-center gap-2 text-sm">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"><ImagePlus className="w-4 h-4" />Dùng ảnh khác cho {DEVICES.find((d) => d.id === active)!.label.toLowerCase()}<input type="file" accept="image/*" className="sr-only" onChange={(e) => void replaceForDevice(e)} /></label>
            {state[active].image && <button type="button" onClick={useBaseForDevice} className="rounded-md border border-slate-300 px-3 py-1.5 text-slate-600 hover:bg-slate-50">Quay lại ảnh chung</button>}
          </div>}
        </>}

        {/* Live preview: every device side by side, at the size ratio of the real screen */}
        {base && slot.aspect && <div className={previewAll ? '' : 'mt-4 border-t border-slate-200 pt-3'}>
          {!previewAll && <p className="mb-2 text-xs font-semibold uppercase text-slate-400">Xem trước – bấm để chỉnh</p>}
          <div className="flex flex-wrap items-end justify-center gap-4 md:gap-6">
            {devices.map((d) => {
              const im = imgFor(d.id)!; const k = previewAll ? 1.5 : 1; const sh = previewH[d.id] * k; const sw = sh * d.screen; const I = ICONS[d.id];
              const frame = d.id === 'pc' ? 'rounded-t-md border-[6px] border-b-[10px]' : d.id === 'mobile' ? 'rounded-[14px] border-[5px]' : 'rounded-xl border-[7px]';
              const a = aspectFor(d.id); const wide = d.screen >= 1;
              // Hero covers the screen; other images sit in the page: beside the text on wide screens, full width on upright ones.
              const imgW = slot.fill ? Math.max(sw, sh * a) : sw * (wide ? 0.46 : 0.86);
              const lines = <div className="flex flex-1 flex-col gap-1">{[90, 70, 80, 55].map((p) => <span key={p} className="h-1 rounded bg-slate-300" style={{ width: `${p}%` }} />)}</div>;
              return <button key={d.id} type="button" onClick={() => { setActive(d.id); setPreviewAll(false); }} className="group flex flex-col items-center gap-1.5">
                <div className={`${frame} border-slate-800 bg-slate-800 shadow ${active === d.id && !previewAll ? 'ring-2 ring-cyan-500 ring-offset-2' : ''}`}>
                  <div className="relative overflow-hidden bg-white" style={{ width: sw, height: sh }}>
                    {slot.fill
                      ? <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"><CropView img={im} aspect={a} crop={state[d.id].crop} width={imgW} /></div>
                      : <div className={`flex gap-2 p-2 ${wide ? 'h-full items-center' : 'flex-col items-center'}`}>{!wide && <div className="w-full">{lines}</div>}<CropView img={im} aspect={a} crop={state[d.id].crop} width={imgW} className="shrink-0 rounded-sm" />{wide ? lines : <div className="w-full">{lines}</div>}</div>}
                  </div>
                </div>
                {d.id === 'pc' && <div className="-mt-1.5 h-1.5 rounded-b bg-slate-400" style={{ width: sw * 1.15 }} />}
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 group-hover:text-cyan-700"><I className={`w-3.5 h-3.5 ${d.id === 'tabletLandscape' ? 'rotate-90' : ''}`} />{d.label}</span>
              </button>;
            })}
          </div>
        </div>}
      </div>

      {error && img && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <div className="mt-4 flex items-center justify-end gap-2">
        <span className="mr-auto text-xs text-slate-400">{slot.aspect ? `Sẽ lưu ${devices.length} ảnh riêng (${devices.map((d) => d.label.toLowerCase()).join(', ')})` : ''}</span>
        <button type="button" onClick={onCancel} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold">Hủy</button>
        <button type="button" disabled={!base || busy} onClick={() => void confirm()} className="rounded-md bg-cyan-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{busy ? 'Đang nén...' : 'Lưu ảnh'}</button>
      </div>
    </div>
  </div>;
}
