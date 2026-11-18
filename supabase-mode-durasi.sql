-- v7.3: hadiah koin mode Durasi 30 Menit (juara 1 = 500, menurun)
-- Jalankan SEKALI di Supabase -> SQL Editor. Aman dijalankan ulang.
-- Angka hadiah HARUS sama dengan konstanta TM & MR di gacha.js.

create table if not exists public.match_rewards (
  match_id   text not null,
  user_id    uuid not null,
  room       text,
  rank       int,
  players    int,
  laps       int,
  mode       text not null default 'normal',
  total      int  not null default 0,
  created_at timestamptz not null default now(),
  primary key (match_id, user_id)
);
alter table public.match_rewards add column if not exists mode  text not null default 'normal';
alter table public.match_rewards add column if not exists total int  not null default 0;
alter table public.match_rewards enable row level security;   -- tanpa policy: hanya lewat fungsi di bawah

-- hapus versi lama (5 parameter) agar tidak bentrok dengan versi baru (6 parameter)
drop function if exists public.claim_match_reward(text, text, int, int, int);

create or replace function public.claim_match_reward(
  p_match_id text, p_room text, p_rank int, p_players int, p_laps int,
  p_mode text default 'normal'
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid     uuid := auth.uid();
  c_limit int  := 30;                 -- maks. klaim per 24 jam per akun
  v_base  int; v_win int := 0; v_lap int := 0; v_total int;
  n int; ins int;
begin
  if uid is null then return jsonb_build_object('claimed', false, 'reason', 'auth'); end if;
  if p_rank < 1 or p_players < 2 or p_players > 8 or p_rank > p_players then
    return jsonb_build_object('claimed', false, 'reason', 'invalid');
  end if;

  if p_mode = 'time' then
    -- Mode Durasi: juara 1..8 = 500, 350, 250, 175, 120, 80, 50, 30
    v_base := case p_rank when 1 then 500 when 2 then 350 when 3 then 250 when 4 then 175
                          when 5 then 120 when 6 then 80  when 7 then 50 else 30 end;
  else
    -- Mode Normal: 150 / 100 / 70 / 50, bonus menang 30, bonus putaran +5 (maks 50)
    v_base := case p_rank when 1 then 150 when 2 then 100 when 3 then 70 else 50 end;
    v_win  := case when p_rank = 1 then 30 else 0 end;
    v_lap  := least(50, greatest(0, coalesce(p_laps, 0)) * 5);
  end if;
  v_total := v_base + v_win + v_lap;

  select count(*) into n from public.match_rewards
   where user_id = uid and created_at > now() - interval '24 hours';
  if n >= c_limit then return jsonb_build_object('claimed', false, 'reason', 'limit'); end if;

  insert into public.match_rewards(match_id, user_id, room, rank, players, laps, mode, total)
  values (p_match_id, uid, p_room, p_rank, p_players, p_laps, case when p_mode = 'time' then 'time' else 'normal' end, v_total)
  on conflict (match_id, user_id) do nothing;
  get diagnostics ins = row_count;

  return jsonb_build_object('claimed', ins > 0, 'reason', case when ins > 0 then 'ok' else 'dup' end,
                            'base', v_base, 'win_bonus', v_win, 'lap_bonus', v_lap, 'total', v_total);
end $$;

grant execute on function public.claim_match_reward(text, text, int, int, int, text) to authenticated;
