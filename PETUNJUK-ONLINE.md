# Main Online Allwapoly (Supabase)

1. Buat project di https://supabase.com (gratis).
2. Buka **SQL Editor**, tempel isi `supabase-setup.sql`, klik Run.
3. Buka **Project Settings → API**, salin **Project URL** dan **anon public key**.
4. Isi keduanya di `supabase-config.js`, lalu deploy ulang seperti biasa (Vercel).
5. Di menu pemain tekan **🌐 Main Online**: satu orang **Buat Ruang**, yang lain **Gabung** pakai kode 5 huruf. Host menekan **Mulai Main**.

Cara kerja: pemain yang sedang giliran menjalankan permainan dan mengirim state ke tabel `rooms`;
perangkat lain menerima lewat Realtime (plus polling 3 detik sebagai cadangan).
Keluar lalu masuk lagi: pakai kode ruang yang sama dengan perangkat/browser yang sama.

Catatan: kebijakan RLS di SQL sengaja terbuka (cocok untuk game santai). Jangan pakai kunci service_role di aplikasi.

## Fitur tambahan (v5.8)
- **Lewati Giliran**: jika pemain yang sedang giliran terputus (20 detik) atau diam terlalu lama (90 detik), pemain lain melihat tombol ⏭ Lewati Giliran di atas layar. Giliran pindah ke pemain berikutnya.
- **Bubble chat**: pesan chat langsung muncul sebagai gelembung di layar, lalu memudar transparan. Muncul lagi setiap ada pesan baru.
- **Anti-refresh**: saat main online, refresh (F5/Ctrl+R/tarik layar/tombol back) dicegah atau dimintai konfirmasi. Kalau halaman tetap termuat ulang, pemain otomatis masuk lagi ke ruang yang sama.
- Tidak perlu mengubah SQL Supabase.
- **Pilih token**: ketuk gambar token (ikon ✎) di menu pemain atau di lobi online untuk memilih salah satu dari 8 gambar. Di lobi online, gambar yang sudah dipakai pemain lain tidak bisa dipilih.
