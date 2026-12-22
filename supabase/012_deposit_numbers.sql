-- أرقام الإيداع: أكتر من رقم لكل محفظة، وتبديل تلقائي كل 15 دقيقة.
-- شغّله مرة واحدة في Supabase SQL Editor بعد 008 و010. (متشغلش 008 تاني بعده)

create table if not exists public.pg_deposit_numbers (
  id         bigserial primary key,
  provider   text not null check (provider in ('vf','et','og','insta')),
  number     text not null check (number ~ '^01[0-9]{9}$'),
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  unique (provider, number)
);
alter table public.pg_deposit_numbers enable row level security;
revoke all on public.pg_deposit_numbers from public, anon, authenticated;

-- الرقم الظاهر حاليًا لكل محفظة (محسوب بوقت السيرفر، فكل اللاعبين بيشوفوا نفس الرقم)
create or replace function public.pg_current_deposit_numbers()
returns table (provider text, number text)
language sql stable security definer set search_path = public, pg_catalog as $$
  with l as (
    select n.provider, n.number,
           row_number() over (partition by n.provider order by n.id) - 1 as i,
           count(*) over (partition by n.provider) as c
    from public.pg_deposit_numbers n where n.active
  )
  select l.provider, l.number from l
  where l.i = floor(extract(epoch from now()) / 900)::bigint % l.c;
$$;

-- إرسال طلب الإيداع: بيتسجل الرقم اللي اللاعب شافه فعلًا حتى لو اتبدّل وهو بيحوّل
drop function if exists public.pg_submit_deposit(text, numeric, text, text);
create or replace function public.pg_submit_deposit(p_provider text, p_amount numeric, p_from_number text, p_proof_path text, p_to_number text default null)
returns json language plpgsql security definer set search_path = public, pg_catalog as $$
declare uid uuid := auth.uid(); pr public.pg_profiles; amt numeric := round(p_amount, 2); fn text := regexp_replace(coalesce(p_from_number,''), '\s', '', 'g'); tn text; new_id bigint;
begin
  if uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if amt is null or amt < 15 or amt > 20000 then raise exception 'BAD_AMOUNT'; end if;
  if fn !~ '^01[0-9]{9}$' then raise exception 'BAD_NUMBER'; end if;
  if p_proof_path is null or split_part(p_proof_path, '/', 1) <> uid::text then raise exception 'BAD_PROOF'; end if;
  if not exists (select 1 from public.pg_deposit_accounts a where a.provider = p_provider and a.active) then raise exception 'BAD_PROVIDER'; end if;
  if p_to_number is null then
    select c.number into tn from public.pg_current_deposit_numbers() c where c.provider = p_provider;
  else
    select n.number into tn from public.pg_deposit_numbers n where n.provider = p_provider and n.number = p_to_number;
  end if;
  if tn is null then raise exception 'NO_DEPOSIT_NUMBER'; end if;
  if (select count(*) from public.pg_deposits where user_id = uid and status = 'pending') >= 3 then raise exception 'TOO_MANY_PENDING'; end if;
  select * into pr from public.pg_profiles where id = uid;
  insert into public.pg_deposits (user_id, username, amount, provider, to_number, from_number, proof_path)
  values (uid, pr.username, amt, p_provider, tn, fn, p_proof_path) returning id into new_id;
  return json_build_object('id', new_id, 'status', 'pending');
end $$;

-- دوال لوحة الإدارة (المالك فقط)
create or replace function public.pg_admin_deposit_numbers()
returns table (id bigint, provider text, number text, active boolean, is_current boolean)
language plpgsql stable security definer set search_path = public, pg_catalog as $$
#variable_conflict use_column
begin
  if public.pg_admin_role() is distinct from 'owner' then raise exception 'FORBIDDEN'; end if;
  return query select n.id, n.provider, n.number, n.active, (c.number is not null)
    from public.pg_deposit_numbers n
    left join public.pg_current_deposit_numbers() c on c.provider = n.provider and c.number = n.number
    order by n.provider, n.id;
end $$;

create or replace function public.pg_admin_add_deposit_number(p_provider text, p_number text)
returns void language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if public.pg_admin_role() is distinct from 'owner' then raise exception 'FORBIDDEN'; end if;
  insert into public.pg_deposit_numbers (provider, number) values (p_provider, trim(p_number));
end $$;

create or replace function public.pg_admin_set_deposit_number(p_id bigint, p_active boolean)
returns void language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if public.pg_admin_role() is distinct from 'owner' then raise exception 'FORBIDDEN'; end if;
  update public.pg_deposit_numbers set active = p_active where id = p_id;
end $$;

create or replace function public.pg_admin_delete_deposit_number(p_id bigint)
returns void language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if public.pg_admin_role() is distinct from 'owner' then raise exception 'FORBIDDEN'; end if;
  delete from public.pg_deposit_numbers where id = p_id;
end $$;

revoke all on function public.pg_current_deposit_numbers(), public.pg_submit_deposit(text,numeric,text,text,text),
  public.pg_admin_deposit_numbers(), public.pg_admin_add_deposit_number(text,text),
  public.pg_admin_set_deposit_number(bigint,boolean), public.pg_admin_delete_deposit_number(bigint) from public, anon;
grant execute on function public.pg_current_deposit_numbers(), public.pg_submit_deposit(text,numeric,text,text,text),
  public.pg_admin_deposit_numbers(), public.pg_admin_add_deposit_number(text,text),
  public.pg_admin_set_deposit_number(bigint,boolean), public.pg_admin_delete_deposit_number(bigint) to authenticated;
