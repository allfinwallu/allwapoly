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

## Voice online (v6.2)
Setelah semua pemain masuk dan permainan dimulai, tombol **🎤 Voice** muncul di kiri bawah. Ketuk, izinkan mikrofon; suara tersambung langsung antar pemain (WebRTC). Tombol 🎙️ untuk bisukan, 🟢 menandakan siapa yang sedang bicara. Tidak perlu mengubah SQL. Pakai headset supaya tidak bergema. Bila ada pemain yang tidak terdengar (ikon ⚠️), isi `window.AW_TURN` di `supabase-config.js` dengan server TURN.

## Login Google (v6.4)
Main Online sekarang wajib login dengan akun Google. Tiap perangkat/browser punya sesi login sendiri (pilih akun lewat layar "Pilih akun Google"), dan akun yang sama bisa masuk lagi ke ruangnya dari perangkat lain. Nama pemain terisi otomatis dari akun Google (bisa diubah). Tombol **Keluar** ada di menu Main Online.

Pengaturan satu kali:
1. **Google Cloud Console** → APIs & Services → Credentials → *Create OAuth client ID* (tipe **Web application**).
   - *Authorized redirect URIs*: `https://dymwpttcrqjqgdbqpiyu.supabase.co/auth/v1/callback` (ganti dengan Project URL Supabase-mu + `/auth/v1/callback`).
   - Salin **Client ID** dan **Client secret**. (Bila diminta, atur OAuth consent screen: nama app, email, lalu Publish ke Production agar semua orang bisa login.)
2. **Supabase** → Authentication → Providers → **Google** → aktifkan, tempel Client ID & Secret, Save.
3. Supabase → Authentication → **URL Configuration**: isi *Site URL* dengan alamat game (mis. `https://allwapoly.vercel.app`) dan tambahkan alamat yang sama di *Redirect URLs*.
4. Project baru: jalankan `supabase-setup.sql`. Project lama: jalankan `supabase-auth.sql` (membatasi akses tabel hanya untuk akun yang login).
5. Deploy ulang.

Mode offline/lawan bot tetap bisa dimainkan tanpa login.
