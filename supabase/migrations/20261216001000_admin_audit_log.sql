-- Append-only admin history. Rows are written by triggers (cannot be skipped from the browser),
-- record server time, account, IP (from Supabase proxy headers) and the admin's GPS location
-- (sent by the admin page in header x-admin-geo). Writes without a location are rejected.
create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid,
  user_email text,
  action text not null,          -- INSERT / UPDATE / DELETE
  table_name text not null,
  record_key text,
  summary text,
  changes jsonb,
  ip text,
  user_agent text,
  latitude double precision,
  longitude double precision,
  accuracy_m double precision
);
create index if not exists admin_audit_log_created_at_idx on public.admin_audit_log (created_at desc);

alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from anon, authenticated;
grant select on public.admin_audit_log to authenticated;
drop policy if exists "Admins read audit log" on public.admin_audit_log;
create policy "Admins read audit log" on public.admin_audit_log for select to authenticated using ((select private.is_news_admin()));
-- No insert/update/delete policy or grant: nobody can edit or remove history from the API.

create or replace function private.block_audit_change() returns trigger language plpgsql as $$
begin
  raise exception 'Lịch sử chỉnh sửa không được sửa hoặc xóa';
end $$;
drop trigger if exists admin_audit_log_immutable on public.admin_audit_log;
create trigger admin_audit_log_immutable before update or delete on public.admin_audit_log
  for each row execute function private.block_audit_change();
drop trigger if exists admin_audit_log_no_truncate on public.admin_audit_log;
create trigger admin_audit_log_no_truncate before truncate on public.admin_audit_log
  for each statement execute function private.block_audit_change();

create or replace function private.write_admin_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  headers json := nullif(current_setting('request.headers', true), '')::json;
  geo text := headers ->> 'x-admin-geo';
  parts text[];
  old_j jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  new_j jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  row_j jsonb := coalesce(new_j, old_j);
  diff jsonb;
  k text;
begin
  -- Only API requests (with headers) are checked; SQL run by the owner/migrations passes.
  if headers is not null then
    if geo is null or geo !~ '^-?[0-9.]+,-?[0-9.]+,[0-9.]+$' then
      raise exception 'Cần cấp quyền vị trí trên trang admin trước khi chỉnh sửa';
    end if;
    parts := string_to_array(geo, ',');
  end if;

  if tg_op = 'UPDATE' then
    diff := '{}'::jsonb;
    for k in select jsonb_object_keys(new_j) loop
      if k not in ('updated_at') and (old_j -> k) is distinct from (new_j -> k) then
        diff := diff || jsonb_build_object(k, jsonb_build_object('old', left(coalesce(old_j ->> k, ''), 500), 'new', left(coalesce(new_j ->> k, ''), 500)));
      end if;
    end loop;
    if diff = '{}'::jsonb then return new; end if;
  else
    diff := (select jsonb_object_agg(key, left(value #>> '{}', 500)) from jsonb_each(row_j) where key not in ('created_at','updated_at'));
  end if;

  insert into public.admin_audit_log (user_id, user_email, action, table_name, record_key, summary, changes, ip, user_agent, latitude, longitude, accuracy_m)
  values (
    auth.uid(),
    auth.jwt() ->> 'email',
    tg_op,
    tg_table_name,
    coalesce(row_j ->> 'slug', row_j ->> 'key', row_j ->> 'id'),
    left(coalesce(row_j ->> 'title', row_j ->> 'value', row_j ->> 'url', ''), 200) || coalesce(' [' || (row_j ->> 'lang') || ']', ''),
    diff,
    coalesce(headers ->> 'cf-connecting-ip', split_part(headers ->> 'x-forwarded-for', ',', 1), headers ->> 'x-real-ip'),
    left(headers ->> 'user-agent', 300),
    parts[1]::double precision, parts[2]::double precision, parts[3]::double precision
  );
  return coalesce(new, old);
end $$;
revoke all on function private.write_admin_audit() from public;

do $$
declare t text;
begin
  foreach t in array array['news_posts','job_posts','site_content','site_images'] loop
    execute format('drop trigger if exists audit_%1$s on public.%1$I', t);
    execute format('create trigger audit_%1$s after insert or update or delete on public.%1$I for each row execute function private.write_admin_audit()', t);
  end loop;
end $$;
