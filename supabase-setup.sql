-- Jalankan sekali di Supabase → SQL Editor
create table if not exists public.rooms (
  code        text primary key,
  status      text not null default 'lobby',   -- 'lobby' | 'playing'
  players     jsonb not null default '[]',     -- [{id,name}]
  state       jsonb,                           -- seluruh state permainan
  ver         int  not null default 0,
  by          int,                             -- nomor kursi penulis terakhir
  updated_at  timestamptz not null default now()
);

alter table public.rooms enable row level security;

drop policy if exists rooms_anon_all on public.rooms;
drop policy if exists rooms_auth_all on public.rooms;
-- hanya pemain yang sudah login Google yang boleh akses
create policy rooms_auth_all on public.rooms
  for all to authenticated using (true) with check (true);

-- aktifkan Realtime untuk tabel ini
alter publication supabase_realtime add table public.rooms;

-- ===== Chat (tambahan) =====
create table if not exists public.chat (
  id          bigint generated always as identity primary key,
  room        text not null,
  seat        int  not null,
  name        text not null,
  msg         text not null check (char_length(msg) <= 140),
  created_at  timestamptz not null default now()
);
create index if not exists chat_room_id on public.chat (room, id);
alter table public.chat enable row level security;
drop policy if exists chat_anon_all on public.chat;
drop policy if exists chat_auth_all on public.chat;
create policy chat_auth_all on public.chat for all to authenticated using (true) with check (true);
alter publication supabase_realtime add table public.chat;
