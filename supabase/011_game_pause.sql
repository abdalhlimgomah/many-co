-- إيقاف وتشغيل اللعبة من السيرفر. شغّله بعد كل ملفات اللعبة (001..010) وملفات اللوحة (007 و010_roles).
-- الإيقاف يتم بعد انتهاء الجولة الحالية (الرهانات المفتوحة تكمل عادي). التشغيل يبدأ جولة جديدة تلقائيًا.

alter table public.pg_config add column if not exists paused boolean not null default false;
alter table public.pg_config add column if not exists paused_at timestamptz;

alter table public.pg_admin_activity drop constraint if exists pg_admin_activity_action_check;
alter table public.pg_admin_activity add constraint pg_admin_activity_action_check
  check (action in ('dashboard_opened','rounds_exported','deposit_approved','deposit_rejected','withdrawal_approved','withdrawal_rejected','game_paused','game_resumed'));

-- نفس pg_advance الموجودة في 005 مع شرط الإيقاف فقط (لا تبدأ جولة جديدة وهي متوقفة)
create or replace function public.pg_advance() returns void
language plpgsql security definer set search_path = public, extensions, pg_catalog as $$
declare
  c public.pg_config; r pg_rounds; sec pg_round_secrets; t_crash timestamptz;
begin
  if not pg_try_advisory_xact_lock(884201) then return; end if;
  select * into c from public.pg_config where id = 1;
  select * into r from pg_rounds order by id desc limit 1;

  if not found then
    if not c.paused then perform pg_new_round(); end if;
    return;
  end if;

  if r.status <> 'crashed' then
    select * into sec from pg_round_secrets where round_id = r.id;
    t_crash := r.started_at + make_interval(secs => pg_time_for(sec.crash_point)::double precision);

    if clock_timestamp() >= t_crash then
      update pg_rounds
         set status = 'crashed', crashed_at = t_crash, crash_point = sec.crash_point, seed = sec.seed
       where id = r.id;

      with a as (
        update pg_bets
           set status = 'cashed', cashout_mult = auto_cashout, win = round(amount * auto_cashout, 2), credited = true
         where round_id = r.id and status = 'placed'
           and auto_cashout is not null and auto_cashout < sec.crash_point
        returning user_id, win
      )
      update pg_profiles p set balance = p.balance + s.w
        from (select user_id, sum(win) as w from a group by user_id) s
       where p.id = s.user_id;

      update pg_bets set status = 'lost' where round_id = r.id and status = 'placed';

    elsif r.status = 'waiting' and clock_timestamp() >= r.started_at then
      update pg_rounds set status = 'flying' where id = r.id;
    end if;

  elsif not c.paused and clock_timestamp() >= r.crashed_at + make_interval(secs => c.crash_hold_seconds::double precision) then
    perform pg_new_round();
  end if;
end $$;

create or replace function public.pg_admin_game_status() returns json
language plpgsql stable security definer set search_path = public, pg_catalog as $$
declare c public.pg_config; v_id bigint; v_st text;
begin
  if auth.uid() is null or not public.pg_is_admin() then raise exception 'ADMIN_ONLY'; end if;
  select * into c from public.pg_config where id = 1;
  select id, status into v_id, v_st from public.pg_rounds order by id desc limit 1;
  return json_build_object('paused', c.paused, 'paused_at', c.paused_at, 'round_id', v_id, 'round_status', v_st);
end $$;

create or replace function public.pg_admin_set_paused(p_paused boolean) returns void
language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if public.pg_admin_role() is distinct from 'owner' then raise exception 'FORBIDDEN'; end if;
  update public.pg_config set paused = p_paused, paused_at = case when p_paused then now() else null end where id = 1;
  insert into public.pg_admin_activity(admin_id, action) values (auth.uid(), case when p_paused then 'game_paused' else 'game_resumed' end);
end $$;

revoke all on function public.pg_admin_game_status(), public.pg_admin_set_paused(boolean) from public, anon;
grant execute on function public.pg_admin_game_status(), public.pg_admin_set_paused(boolean) to authenticated;
