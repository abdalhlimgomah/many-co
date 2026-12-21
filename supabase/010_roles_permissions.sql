-- أدوار المشرفين: owner (كل شيء + إدارة الفريق) / finance (مراجعة الإيداع والسحب) / viewer (مشاهدة فقط).
-- شغّله بعد 007 و008 و009. المشرفون الحاليون يصبحون owner تلقائيًا.

alter table public.pg_admins add column if not exists role text not null default 'owner';
alter table public.pg_admins alter column role set default 'viewer';
alter table public.pg_admins drop constraint if exists pg_admins_role_check;
alter table public.pg_admins add constraint pg_admins_role_check check (role in ('owner','finance','viewer'));

create or replace function public.pg_admin_role() returns text
language sql stable security definer set search_path = public, pg_catalog
as $$ select a.role from public.pg_admins a where a.user_id = auth.uid() $$;

-- حماية دوال المراجعة على السيرفر: نغيّر اسم الدالة الأصلية إلى *_core ونضع مكانها غلافًا يفحص الدور.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname as nm from pg_proc p
           join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('pg_admin_review_deposit','pg_admin_review_withdrawal')
             and not exists (select 1 from pg_proc c where c.pronamespace = n.oid and c.proname = p.proname || '_core')
  loop
    execute format('alter function %s rename to %I', f.sig, f.nm || '_core');
    execute format('revoke all on function public.%I(bigint, boolean, text) from public, anon, authenticated', f.nm || '_core');
  end loop;
end $$;

create or replace function public.pg_admin_review_deposit(p_id bigint, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if coalesce(public.pg_admin_role(), '') not in ('owner','finance') then raise exception 'FORBIDDEN'; end if;
  perform public.pg_admin_review_deposit_core(p_id, p_approve, p_note);
end $$;

create or replace function public.pg_admin_review_withdrawal(p_id bigint, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if coalesce(public.pg_admin_role(), '') not in ('owner','finance') then raise exception 'FORBIDDEN'; end if;
  perform public.pg_admin_review_withdrawal_core(p_id, p_approve, p_note);
end $$;

-- إدارة الفريق (owner فقط)
create or replace function public.pg_admin_team()
returns table (user_id uuid, email text, role text, created_at timestamptz)
language plpgsql stable security definer set search_path = public, auth, pg_catalog as $$
#variable_conflict use_column
begin
  if public.pg_admin_role() is distinct from 'owner' then raise exception 'FORBIDDEN'; end if;
  return query select a.user_id, u.email::text, a.role, a.created_at
    from public.pg_admins a left join auth.users u on u.id = a.user_id order by a.created_at;
end $$;

create or replace function public.pg_admin_add(p_email text, p_role text)
returns void language plpgsql security definer set search_path = public, auth, pg_catalog as $$
declare v uuid;
begin
  if public.pg_admin_role() is distinct from 'owner' then raise exception 'FORBIDDEN'; end if;
  if p_role not in ('owner','finance','viewer') then raise exception 'INVALID_ROLE'; end if;
  select id into v from auth.users where lower(email) = lower(trim(p_email));
  if v is null then raise exception 'USER_NOT_FOUND'; end if;
  insert into public.pg_admins(user_id, role) values (v, p_role)
  on conflict (user_id) do update set role = excluded.role;
end $$;

create or replace function public.pg_admin_set_role(p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if public.pg_admin_role() is distinct from 'owner' then raise exception 'FORBIDDEN'; end if;
  if p_role not in ('owner','finance','viewer') then raise exception 'INVALID_ROLE'; end if;
  if p_role <> 'owner' and (select a.role from public.pg_admins a where a.user_id = p_user) = 'owner'
     and (select count(*) from public.pg_admins a where a.role = 'owner') <= 1 then raise exception 'LAST_OWNER'; end if;
  update public.pg_admins set role = p_role where user_id = p_user;
end $$;

create or replace function public.pg_admin_remove(p_user uuid)
returns void language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if public.pg_admin_role() is distinct from 'owner' then raise exception 'FORBIDDEN'; end if;
  if p_user = auth.uid() then raise exception 'CANNOT_REMOVE_SELF'; end if;
  delete from public.pg_admins where user_id = p_user;
end $$;

revoke all on function public.pg_admin_role(), public.pg_admin_review_deposit(bigint,boolean,text), public.pg_admin_review_withdrawal(bigint,boolean,text),
  public.pg_admin_team(), public.pg_admin_add(text,text), public.pg_admin_set_role(uuid,text), public.pg_admin_remove(uuid) from public, anon;
grant execute on function public.pg_admin_role(), public.pg_admin_review_deposit(bigint,boolean,text), public.pg_admin_review_withdrawal(bigint,boolean,text),
  public.pg_admin_team(), public.pg_admin_add(text,text), public.pg_admin_set_role(uuid,text), public.pg_admin_remove(uuid) to authenticated;
