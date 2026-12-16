import { supabase } from './supabase';
import type { Language } from '../translations';

export type ContentOverrides = Partial<Record<Language, Record<string, string>>>;
export type ImageOverrides = Record<string, { url: string; alt: string | null }>;
export type SiteOverrides = { content: ContentOverrides; images: ImageOverrides };

const CACHE_KEY = 'd-park-site-overrides';
const base = import.meta.env.BASE_URL;

/** Every replaceable image slot. Default = file shipped in public/image. */
/** aspect = width/height of the frame on the site (null = keep original, e.g. logo). maxWidth = output size cap. */
export const IMAGE_SLOTS: { key: string; label: string; src: string; aspect: number | null; maxWidth: number }[] = [
  { key: 'logo', label: 'Logo (header, footer)', src: `${base}image/LOGO4.png`, aspect: null, maxWidth: 800 },
  { key: 'home.slider.0', label: 'Trang chủ – Ảnh slider 1', src: `${base}image/toan-canh-12.avif`, aspect: 16 / 9, maxWidth: 2560 },
  { key: 'home.slider.1', label: 'Trang chủ – Ảnh slider 2', src: `${base}image/toan-canh-13.avif`, aspect: 16 / 9, maxWidth: 2560 },
  { key: 'home.vision', label: 'Trang chủ – Tầm nhìn', src: `${base}image/AIComplex_1776166732689.avif`, aspect: 1, maxWidth: 1400 },
  { key: 'home.location', label: 'Trang chủ – Vị trí', src: `${base}image/AIComplex_1776167182236.avif`, aspect: 5 / 4, maxWidth: 1400 },
  { key: 'home.planning', label: 'Trang chủ – Quy hoạch', src: `${base}image/AIComplex_1777918636053.avif`, aspect: 4 / 5, maxWidth: 1400 },
  { key: 'home.amenities', label: 'Trang chủ – Tiện ích', src: `${base}image/AIComplex_1776166944793.avif`, aspect: 7 / 6, maxWidth: 1400 },
  { key: 'phase.giai-doan-1', label: 'Trang Giai đoạn 1', src: `${base}image/AIComplex_1777918636053.avif`, aspect: 3 / 2, maxWidth: 1600 },
  { key: 'phase.giai-doan-2', label: 'Trang Giai đoạn 2', src: `${base}image/AIComplex_1776167182236.avif`, aspect: 3 / 2, maxWidth: 1600 },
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
