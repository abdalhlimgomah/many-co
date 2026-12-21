-- 009: withdrawals to an electronic wallet + admin review.
-- Run once in the Supabase SQL Editor AFTER 008_deposits.sql. Safe to run again.
--
-- Flow: player opens Deposit -> "Withdraw" -> picks a provider -> types the amount and HIS phone number.
-- The amount is taken from his balance AT ONCE (held) and a request is saved as 'pending'.
--   * the player can cancel a pending request -> the amount returns to his balance
--   * admin APPROVES  -> status 'approved' (the money was already taken; the admin sends it by hand)
--   * admin REJECTS   -> status 'rejected' and the amount returns to the balance
-- One pending request per player at a time.

alter table public.pg_admin_activity drop constraint if exists pg_admin_activity_action_check;
alter table public.pg_admin_activity add constraint pg_admin_activity_action_check
  check (action in ('dashboard_opened','rounds_exported','deposit_approved','deposit_rejected','withdrawal_approved','withdrawal_rejected'));

create table if not exists public.pg_withdrawals (
  id           bigserial primary key,
  user_id      uuid not null references public.pg_profiles (id) on delete cascade,
  username     text not null,
  amount       numeric(14,2) not null check (amount between 50 and 20000),
  provider     text not null,
  to_number    text not null,
  status       text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  note         text,
  created_at   timestamptz not null default now(),
  reviewed_at  timestamptz,
  reviewed_by  uuid
);
create index if not exists pg_withdrawals_status_idx on public.pg_withdrawals (status, created_at desc);
create index if not exists pg_withdrawals_user_idx   on public.pg_withdrawals (user_id, created_at desc);
create unique index if not exists pg_withdrawals_one_pending on public.pg_withdrawals (user_id) where status = 'pending';

alter table public.pg_withdrawals enable row level security;
drop policy if exists pg_withdrawals_self on public.pg_withdrawals;
create policy pg_withdrawals_self on public.pg_withdrawals for select to authenticated using (auth.uid() = user_id);
revoke all on public.pg_withdrawals from anon, authenticated, public;
grant select on public.pg_withdrawals to authenticated;

-- Player: create a request (the amount leaves the balance here)
create or replace function public.pg_submit_withdrawal(p_provider text, p_amount numeric, p_to_number text)
returns json language plpgsql security definer set search_path = public, pg_catalog as $$
declare uid uuid := auth.uid(); pr public.pg_profiles; amt numeric := round(p_amount, 2);
        tn text := regexp_replace(coalesce(p_to_number,''), '\s', '', 'g'); new_id bigint; bal numeric;
begin
  if uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if amt is null or amt < 50 or amt > 20000 then raise exception 'BAD_AMOUNT'; end if;
  if tn !~ '^01[0-9]{9}$' then raise exception 'BAD_NUMBER'; end if;
  if p_provider not in ('vf','insta','et','og') then raise exception 'BAD_PROVIDER'; end if;
  select * into pr from public.pg_profiles where id = uid for update;
  if not found then raise exception 'NOT_AUTHENTICATED'; end if;
  if exists (select 1 from public.pg_withdrawals where user_id = uid and status = 'pending') then raise exception 'PENDING_EXISTS'; end if;
  update public.pg_profiles set balance = balance - amt where id = uid and balance >= amt returning balance into bal;
  if not found then raise exception 'NO_FUNDS'; end if;
  insert into public.pg_withdrawals (user_id, username, amount, provider, to_number)
  values (uid, pr.username, amt, p_provider, tn) returning id into new_id;
  return json_build_object('id', new_id, 'status', 'pending', 'balance', bal);
end $$;

-- Player: cancel his own pending request (amount returns to the balance)
create or replace function public.pg_cancel_withdrawal(p_id bigint)
returns json language plpgsql security definer set search_path = public, pg_catalog as $$
declare uid uuid := auth.uid(); w public.pg_withdrawals; bal numeric;
begin
  if uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select * into w from public.pg_withdrawals where id = p_id and user_id = uid for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if w.status <> 'pending' then raise exception 'ALREADY_REVIEWED'; end if;
  update public.pg_profiles set balance = balance + w.amount where id = uid returning balance into bal;
  update public.pg_withdrawals set status = 'cancelled', reviewed_at = now() where id = p_id;
  return json_build_object('status', 'cancelled', 'balance', bal);
end $$;

-- Admin: list requests (with the player's current balance)
create or replace function public.pg_admin_withdrawals(p_status text default 'pending')
returns table (id bigint, user_id uuid, username text, amount numeric, provider text, provider_name text, to_number text,
               status text, note text, created_at timestamptz, reviewed_at timestamptz, balance numeric)
language plpgsql stable security definer set search_path = public, pg_catalog as $$
begin
  if not public.pg_is_admin() then raise exception 'NOT_ADMIN'; end if;
  return query
    select w.id, w.user_id, w.username, w.amount, w.provider, coalesce(a.name, w.provider), w.to_number,
           w.status, w.note, w.created_at, w.reviewed_at, p.balance
      from public.pg_withdrawals w
      left join public.pg_deposit_accounts a on a.provider = w.provider
      left join public.pg_profiles p on p.id = w.user_id
     where (p_status is null or p_status = 'all' or w.status = p_status)
     order by w.created_at desc limit 200;
end $$;

-- Admin: approve (money already held, nothing else changes) or reject (amount goes back to the player)
create or replace function public.pg_admin_review_withdrawal(p_id bigint, p_approve boolean, p_note text default null)
returns json language plpgsql security definer set search_path = public, pg_catalog as $$
declare w public.pg_withdrawals; bal numeric;
begin
  if not public.pg_is_admin() then raise exception 'NOT_ADMIN'; end if;
  select * into w from public.pg_withdrawals where id = p_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if w.status <> 'pending' then raise exception 'ALREADY_REVIEWED'; end if;
  if p_approve then
    select balance into bal from public.pg_profiles where id = w.user_id;
    update public.pg_withdrawals set status = 'approved', reviewed_at = now(), reviewed_by = auth.uid(), note = p_note where id = p_id;
  else
    update public.pg_profiles set balance = balance + w.amount where id = w.user_id returning balance into bal;
    update public.pg_withdrawals set status = 'rejected', reviewed_at = now(), reviewed_by = auth.uid(), note = p_note where id = p_id;
  end if;
  insert into public.pg_admin_activity (admin_id, action) values (auth.uid(), case when p_approve then 'withdrawal_approved' else 'withdrawal_rejected' end);
  return json_build_object('status', case when p_approve then 'approved' else 'rejected' end, 'balance', bal);
end $$;

revoke all on function public.pg_submit_withdrawal(text,numeric,text), public.pg_cancel_withdrawal(bigint),
  public.pg_admin_withdrawals(text), public.pg_admin_review_withdrawal(bigint,boolean,text) from public, anon;
grant execute on function public.pg_submit_withdrawal(text,numeric,text), public.pg_cancel_withdrawal(bigint),
  public.pg_admin_withdrawals(text), public.pg_admin_review_withdrawal(bigint,boolean,text) to authenticated;
