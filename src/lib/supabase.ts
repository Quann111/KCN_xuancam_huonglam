import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
export const supabaseConfigMessage = 'Website chưa được cấu hình kết nối Supabase. Vui lòng kiểm tra GitHub Actions Secrets.';
/** Admin location "lat,lng,accuracy" sent with every request; the database rejects admin edits without it. */
let adminGeo: string | null = null;
export function setAdminGeo(position: { latitude: number; longitude: number; accuracy: number } | null) {
  adminGeo = position ? `${position.latitude.toFixed(6)},${position.longitude.toFixed(6)},${Math.round(position.accuracy)}` : null;
}
const geoFetch: typeof fetch = (input, init) => {
  if (!adminGeo) return fetch(input, init);
  const headers = new Headers(init?.headers);
  headers.set('x-admin-geo', adminGeo);
  return fetch(input, { ...init, headers });
};

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, { global: { fetch: geoFetch } })
  : null;

export interface AuditEntry {
  id: number;
  created_at: string;
  user_email: string | null;
  action: 'INSERT' | 'UPDATE' | 'DELETE';
  table_name: string;
  record_key: string | null;
  summary: string | null;
  changes: Record<string, unknown> | null;
  ip: string | null;
  user_agent: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracy_m: number | null;
}

export type NewsStatus = 'draft' | 'published';

export interface NewsPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_image_url: string | null;
  category: string;
  published_at: string | null;
  status: NewsStatus;
  seo_title: string | null;
  seo_description: string | null;
  created_at: string;
  updated_at: string;
  translations?: Record<string, import('./translate').LocalizedFields>;
}

export interface JobPost {
  id: string;
  title: string;
  location: string;
  employment_type: string;
  description: string;
  sort_order: number;
  status: NewsStatus;
  translations?: Record<string, import('./translate').LocalizedFields>;
  created_at: string;
  updated_at: string;
}
