-- Full row snapshots for every admin change (append-only) + restore to a point in time.
create table if not exists public.admin_row_versions (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_email text,
  action text not null,
  table_name text not null,
  pk jsonb not null,          -- primary key of the row, e.g. {"id": "..."} or {"key": "...", "lang": "vi"}
  old_row jsonb,              -- full row before the change (null for INSERT)
  new_row jsonb               -- full row after the change (null for DELETE)
);
create index if not exists admin_row_versions_created_at_idx on public.admin_row_versions (created_at desc);

alter table public.admin_row_versions enable row level security;
revoke all on public.admin_row_versions from anon, authenticated;
grant select on public.admin_row_versions to authenticated;
drop policy if exists "Admins read row versions" on public.admin_row_versions;
create policy "Admins read row versions" on public.admin_row_versions for select to authenticated using ((select private.is_news_admin()));
drop trigger if exists admin_row_versions_immutable on public.admin_row_versions;
create trigger admin_row_versions_immutable before update or delete on public.admin_row_versions
  for each row execute function private.block_audit_change();
drop trigger if exists admin_row_versions_no_truncate on public.admin_row_versions;
create trigger admin_row_versions_no_truncate before truncate on public.admin_row_versions
  for each statement execute function private.block_audit_change();

create or replace function private.write_row_version() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  row_j jsonb := to_jsonb(coalesce(new, old));
  pk jsonb;
begin
  pk := case tg_table_name
    when 'site_content' then jsonb_build_object('key', row_j -> 'key', 'lang', row_j -> 'lang')
    when 'site_images' then jsonb_build_object('key', row_j -> 'key')
    else jsonb_build_object('id', row_j -> 'id') end;
  if tg_op = 'UPDATE' and to_jsonb(old) - 'updated_at' = to_jsonb(new) - 'updated_at' then
    return new;
  end if;
  insert into public.admin_row_versions (user_email, action, table_name, pk, old_row, new_row)
  values (auth.jwt() ->> 'email', tg_op, tg_table_name, pk,
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;
revoke all on function private.write_row_version() from public;

do $$
declare t text;
begin
  foreach t in array array['news_posts','job_posts','site_content','site_images'] loop
    execute format('drop trigger if exists version_%1$s on public.%1$I', t);
    execute format('create trigger version_%1$s after insert or update or delete on public.%1$I for each row execute function private.write_row_version()', t);
  end loop;
end $$;

-- Put the given tables back to how they were at p_at. Every row changed after p_at gets the
-- state saved just before its first later change. The restore itself is logged (history +
-- new versions), so it can be undone by restoring again.
create or replace function public.admin_restore(p_at timestamptz, p_tables text[])
returns integer language plpgsql security invoker set search_path = '' as $$
declare
  r record;
  n integer := 0;
begin
  if not (select private.is_news_admin()) then
    raise exception 'Chỉ quản trị viên mới được khôi phục dữ liệu';
  end if;
  for r in
    select distinct on (v.table_name, v.pk) v.table_name, v.pk, v.old_row
    from public.admin_row_versions v
    where v.created_at > p_at
      and v.table_name = any (p_tables)
      and v.table_name in ('news_posts','job_posts','site_content','site_images')
    order by v.table_name, v.pk, v.created_at asc, v.id asc
  loop
    execute format('delete from public.%I t where to_jsonb(t) @> $1', r.table_name) using r.pk;
    if r.old_row is not null then
      execute format('insert into public.%1$I select * from jsonb_populate_record(null::public.%1$I, $1)', r.table_name) using r.old_row;
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.admin_restore(timestamptz, text[]) from public, anon;
grant execute on function public.admin_restore(timestamptz, text[]) to authenticated;
