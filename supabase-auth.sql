-- Untuk project Supabase yang SUDAH menjalankan supabase-setup.sql versi lama.
-- Jalankan sekali di SQL Editor: batasi akses hanya untuk pemain yang login Google.
drop policy if exists rooms_anon_all on public.rooms;
drop policy if exists rooms_auth_all on public.rooms;
create policy rooms_auth_all on public.rooms for all to authenticated using (true) with check (true);
drop policy if exists chat_anon_all on public.chat;
drop policy if exists chat_auth_all on public.chat;
create policy chat_auth_all on public.chat for all to authenticated using (true) with check (true);
