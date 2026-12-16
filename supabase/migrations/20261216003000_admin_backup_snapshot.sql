-- Manual full snapshot: one SNAPSHOT version per current row (old_row = new_row = row now).
-- Restore ignores SNAPSHOT rows when looking for changes; they mark a point to come back to.
create or replace function public.admin_snapshot()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  t text;
  n integer := 0;
  c integer;
begin
  if not (select private.is_news_admin()) then
    raise exception 'Chỉ quản trị viên mới được tạo bản sao lưu';
  end if;
  foreach t in array array['news_posts','job_posts','site_content','site_images'] loop
    execute format($q$
      insert into public.admin_row_versions (user_email, action, table_name, pk, old_row, new_row)
      select $1, 'SNAPSHOT', %1$L,
        case %1$L when 'site_content' then jsonb_build_object('key', to_jsonb(x) -> 'key', 'lang', to_jsonb(x) -> 'lang')
                  when 'site_images' then jsonb_build_object('key', to_jsonb(x) -> 'key')
                  else jsonb_build_object('id', to_jsonb(x) -> 'id') end,
        to_jsonb(x), to_jsonb(x)
      from public.%1$I x$q$, t) using auth.jwt() ->> 'email';
    get diagnostics c = row_count;
    n := n + c;
  end loop;
  return n;
end $$;
revoke all on function public.admin_snapshot() from public, anon;
grant execute on function public.admin_snapshot() to authenticated;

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
      and v.action <> 'SNAPSHOT'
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
