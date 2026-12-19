-- Nadawa Battle Online: host bisa membagikan lagu dari perangkatnya.
-- Jalankan sekali di Supabase > SQL Editor.

insert into storage.buckets (id, name, public, file_size_limit)
values ('nadawa-lagu', 'nadawa-lagu', true, 15728640)      -- publik (dibaca lewat alamat file), maks 15 MB
on conflict (id) do update set public = true, file_size_limit = 15728640;

-- Hanya pengguna yang sudah masuk yang boleh mengunggah/menimpa/menghapus, dan hanya di folder miliknya sendiri (folder = id pengguna).
drop policy if exists "nadawa-lagu unggah" on storage.objects;
create policy "nadawa-lagu unggah" on storage.objects for insert to authenticated
  with check (bucket_id = 'nadawa-lagu' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "nadawa-lagu timpa" on storage.objects;
create policy "nadawa-lagu timpa" on storage.objects for update to authenticated
  using (bucket_id = 'nadawa-lagu' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "nadawa-lagu hapus" on storage.objects;
create policy "nadawa-lagu hapus" on storage.objects for delete to authenticated
  using (bucket_id = 'nadawa-lagu' and (storage.foldername(name))[1] = auth.uid()::text);

-- Agar aplikasi bisa membersihkan sisa lagunya sendiri secara otomatis (daftar file di folder miliknya).
drop policy if exists "nadawa-lagu daftar" on storage.objects;
create policy "nadawa-lagu daftar" on storage.objects for select to authenticated
  using (bucket_id = 'nadawa-lagu' and (storage.foldername(name))[1] = auth.uid()::text);
