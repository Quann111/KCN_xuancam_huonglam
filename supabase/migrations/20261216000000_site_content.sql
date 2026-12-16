-- Editable site text/images (overrides on top of defaults in code). Layout stays in code.
create table if not exists public.site_content (
  key text not null,
  lang text not null check (lang in ('vi','en','ja','zh','ko')),
  value text not null,
  updated_at timestamptz not null default now(),
  primary key (key, lang)
);

create table if not exists public.site_images (
  key text primary key,
  url text not null,
  alt text,
  updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;
alter table public.site_images enable row level security;

grant select on public.site_content, public.site_images to anon, authenticated;
grant insert, update, delete on public.site_content, public.site_images to authenticated;

drop policy if exists "Public reads site content" on public.site_content;
create policy "Public reads site content" on public.site_content for select to anon, authenticated using (true);
drop policy if exists "Admins write site content" on public.site_content;
create policy "Admins write site content" on public.site_content for all to authenticated
  using ((select private.is_news_admin())) with check ((select private.is_news_admin()));

drop policy if exists "Public reads site images" on public.site_images;
create policy "Public reads site images" on public.site_images for select to anon, authenticated using (true);
drop policy if exists "Admins write site images" on public.site_images;
create policy "Admins write site images" on public.site_images for all to authenticated
  using ((select private.is_news_admin())) with check ((select private.is_news_admin()));
-- Uploaded files reuse bucket 'news-images' (folder site/), already admin-only for writes.
