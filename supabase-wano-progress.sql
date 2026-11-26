-- Progres tahap Wano & Allwa per akun. Jalankan sekali di Supabase > SQL Editor.
create table if not exists public.wano_progress (
  user_id    uuid primary key references auth.users on delete cascade,
  max_stage  int  not null default 0 check (max_stage between 0 and 19),
  updated_at timestamptz not null default now()
);

alter table public.wano_progress enable row level security;

drop policy if exists "wano baca sendiri"  on public.wano_progress;
drop policy if exists "wano tambah sendiri" on public.wano_progress;
drop policy if exists "wano ubah sendiri"  on public.wano_progress;
create policy "wano baca sendiri"   on public.wano_progress for select using (auth.uid() = user_id);
create policy "wano tambah sendiri" on public.wano_progress for insert with check (auth.uid() = user_id);
create policy "wano ubah sendiri"   on public.wano_progress for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- progres tidak boleh turun
create or replace function public.wano_no_downgrade() returns trigger language plpgsql as $$
begin
  new.max_stage  := greatest(old.max_stage, new.max_stage);
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists wano_no_downgrade on public.wano_progress;
create trigger wano_no_downgrade before update on public.wano_progress
  for each row execute function public.wano_no_downgrade();
