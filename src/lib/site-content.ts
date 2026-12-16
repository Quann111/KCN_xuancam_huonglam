import { supabase } from './supabase';
import type { Language } from '../translations';

export type ContentOverrides = Partial<Record<Language, Record<string, string>>>;
export type ImageOverrides = Record<string, { url: string; alt: string | null }>;
export type SiteOverrides = { content: ContentOverrides; images: ImageOverrides };

const CACHE_KEY = 'd-park-site-overrides';
const base = import.meta.env.BASE_URL;

export type Device = 'pc' | 'tablet' | 'mobile';
export const DEVICES: { id: Device; label: string; hint: string; previewWidth: number }[] = [
  { id: 'pc', label: 'Máy tính', hint: 'màn hình từ 1024px', previewWidth: 1440 },
  { id: 'tablet', label: 'Máy tính bảng', hint: '768–1023px', previewWidth: 820 },
  { id: 'mobile', label: 'Điện thoại', hint: 'dưới 768px', previewWidth: 390 },
];
export const deviceForWidth = (w: number): Device => (w < 768 ? 'mobile' : w < 1024 ? 'tablet' : 'pc');

/** Storage key of one device variant. PC keeps the plain key (older data stays valid). */
export const deviceKey = (key: string, device: Device) => (device === 'pc' ? key : `${key}@${device}`);
/** Original upload kept (compressed) so every device can be re-cropped later without quality loss. */
export const sourceKey = (key: string) => `${key}@source`;

export type ImageSlot = {
  key: string; label: string; src: string;
  /** width/height of the frame on the site per device; null = keep original ratio (logo) */
  aspect: Record<Device, number> | null;
  maxWidth: Record<Device, number>;
};
const same = (r: number) => ({ pc: r, tablet: r, mobile: r });
const CONTENT_W = { pc: 1400, tablet: 1200, mobile: 900 };

/** Every replaceable image slot. Default = file shipped in public/image. Ratios measured on the live layout. */
export const IMAGE_SLOTS: ImageSlot[] = [
  { key: 'logo', label: 'Logo (header, footer)', src: `${base}image/LOGO4.png`, aspect: null, maxWidth: { pc: 800, tablet: 800, mobile: 600 } },
  // Hero fills the screen: wide on PC, portrait on tablet/phone.
  { key: 'home.slider.0', label: 'Trang chủ – Ảnh slider 1', src: `${base}image/toan-canh-12.avif`, aspect: { pc: 16 / 9, tablet: 3 / 4, mobile: 9 / 19 }, maxWidth: { pc: 2560, tablet: 1200, mobile: 828 } },
  { key: 'home.slider.1', label: 'Trang chủ – Ảnh slider 2', src: `${base}image/toan-canh-13.avif`, aspect: { pc: 16 / 9, tablet: 3 / 4, mobile: 9 / 19 }, maxWidth: { pc: 2560, tablet: 1200, mobile: 828 } },
  { key: 'home.vision', label: 'Trang chủ – Tầm nhìn', src: `${base}image/AIComplex_1776166732689.avif`, aspect: same(1), maxWidth: CONTENT_W },
  { key: 'home.location', label: 'Trang chủ – Vị trí', src: `${base}image/AIComplex_1776167182236.avif`, aspect: same(5 / 4), maxWidth: CONTENT_W },
  { key: 'home.planning', label: 'Trang chủ – Quy hoạch', src: `${base}image/AIComplex_1777918636053.avif`, aspect: same(4 / 5), maxWidth: CONTENT_W },
  { key: 'home.amenities', label: 'Trang chủ – Tiện ích', src: `${base}image/AIComplex_1776166944793.avif`, aspect: same(7 / 6), maxWidth: CONTENT_W },
  { key: 'phase.giai-doan-1', label: 'Trang Giai đoạn 1', src: `${base}image/AIComplex_1777918636053.avif`, aspect: same(3 / 2), maxWidth: { pc: 1600, tablet: 1200, mobile: 900 } },
  { key: 'phase.giai-doan-2', label: 'Trang Giai đoạn 2', src: `${base}image/AIComplex_1776167182236.avif`, aspect: same(3 / 2), maxWidth: { pc: 1600, tablet: 1200, mobile: 900 } },
];

export function readCachedOverrides(): SiteOverrides {
  try { const raw = localStorage.getItem(CACHE_KEY); if (raw) return JSON.parse(raw) as SiteOverrides; } catch { /* ignore */ }
  return { content: {}, images: {} };
}

export async function fetchOverrides(): Promise<SiteOverrides | null> {
  if (!supabase) return null;
  const [content, images] = await Promise.all([
    supabase.from('site_content').select('key, lang, value'),
    supabase.from('site_images').select('key, url, alt'),
  ]);
  if (content.error || images.error) return null;
  const result: SiteOverrides = { content: {}, images: {} };
  for (const row of content.data as { key: string; lang: Language; value: string }[]) (result.content[row.lang] ??= {})[row.key] = row.value;
  for (const row of images.data as { key: string; url: string; alt: string | null }[]) result.images[row.key] = { url: row.url, alt: row.alt };
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(result)); } catch { /* ignore */ }
  return result;
}

/** Flatten a translation tree to { 'a.b.0.c': 'text' } (strings only). */
export function flatten(node: unknown, prefix = '', out: Record<string, string> = {}): Record<string, string> {
  if (typeof node === 'string') out[prefix] = node;
  else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) flatten(v, prefix ? `${prefix}.${k}` : k, out);
  return out;
}

/** Return a copy of tree with string leaves replaced from overrides. Never adds/removes keys (layout stays fixed). */
export function applyOverrides<T>(tree: T, overrides: Record<string, string> | undefined, prefix = ''): T {
  if (!overrides || !Object.keys(overrides).length) return tree;
  if (typeof tree === 'string') return (overrides[prefix] ?? tree) as T;
  if (Array.isArray(tree)) return tree.map((v, i) => applyOverrides(v, overrides, prefix ? `${prefix}.${i}` : String(i))) as T;
  if (tree && typeof tree === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(tree)) out[k] = applyOverrides(v, overrides, prefix ? `${prefix}.${k}` : k);
    return out as T;
  }
  return tree;
}
