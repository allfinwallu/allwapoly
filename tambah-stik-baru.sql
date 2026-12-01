-- Hanya menambah 4 stik baru (aman dijalankan ulang). Jalankan di Supabase -> SQL Editor.
-- Edit angka price untuk mengubah harga. Tidak perlu menjalankan ulang file toko penuh.
insert into public.bil_catalog (kind, id, name, price) values
  ('c','kang_cukur','Stik Kang Cukur',8000),
  ('c','raja_kutukan','Stik Raja Kutukan',8000),
  ('c','mata_enam','Stik Mata Enam',8000),
  ('c','shonen','Stik Pahlawan Shonen',8000)
on conflict (kind, id) do update set name = excluded.name, price = excluded.price, active = true;
