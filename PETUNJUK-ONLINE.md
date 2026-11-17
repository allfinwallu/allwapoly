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

## Menu Akun & Foto Sendiri (v6.5)
Setelah login Google, muncul **chip akun** (foto + nama) di kiri atas Menu Pemain. Ketuk untuk membuka **Menu Akun**: tampilan akun yang sedang login, lalu pilih tampilan pemain di game:
- **Foto Google** – foto profil akun Google (otomatis, tanpa pengaturan tambahan; ini pilihan awal).
- **Foto Saya** – unggah foto dari galeri/kamera, geser & zoom di pemotong foto, lalu simpan. Foto disimpan sebagai JPEG 160×160 (± 3–15 KB).
- **Token** – kembali memakai gambar token bawaan.

Pilihan tersimpan di akun, jadi ikut terbawa saat login dari perangkat lain. Foto tampil sebagai token di papan, di panel pemain, di lobi, dan di chat. Menu Akun juga bisa dibuka dari lobi (tombol 📷 Foto & Profil) dan dari menu Main Online. Mengganti foto di lobi langsung terlihat oleh pemain lain.

Pengaturan satu kali (hanya untuk **Foto Saya**; Foto Google tidak perlu): Supabase → SQL Editor → tempel isi `supabase-avatar.sql` → Run. Ini membuat bucket publik `avatars`; tiap akun hanya bisa mengubah folder miliknya sendiri. Lalu deploy ulang.

Keamanan: game hanya mau menampilkan foto dari Google atau dari bucket `avatars` project ini; alamat lain diabaikan dan diganti token. Foto bisa dilihat siapa pun yang punya alamatnya, jadi jangan unggah foto yang bersifat pribadi.

## Tampilan Gacha baru (v6.9)
- **gacha-art.js**: 11 karakter kartun SVG (garis tebal, warna hangat) untuk tiap kelas, plus gambar peti gacha. Vektor, tajam di layar apa pun.
- **gacha-fx.css**: animasi peti (berubah warna sesuai tingkat sebelum dibuka, bergetar, tutup terbuka, sinar cahaya), kartu yang terbalik, bingkai kolektor per tingkat, kilatan layar + konfeti emas untuk Legend.
- Ketuk kartu untuk membalik lebih cepat, atau tombol **Lewati** saat peti bergetar. Mode "kurangi gerakan" di perangkat dihormati.
- Tidak perlu mengubah SQL Supabase.

## Kelas Supreme: Presiden (v7.0)
- Tingkat baru **Supreme** di Gacha Kelas, di atas Legend. Isinya satu kelas: **👑 Presiden** (uang awal Rp3,5 M·game, harga & sewa ×4).
- Peluang sangat kecil (0,3%) dan **tanpa pity**: pity Rare+ dan Legend tidak pernah memilih Supreme. Tarikan Supreme tetap mereset hitungan pity Rare+ dan Legend. Kelas ganda dikembalikan 🪙500.
- **Skill Kebal Pajak**: saat token Presiden mendarat di petak pajak (Pajak DPR Foya-foya / Pajak Studi Banding DPR), ia tidak membayar. Setelah dipakai, skill cooldown **3 giliran** milik Presiden itu sendiri (giliran ke-4 aktif lagi). Status 👑 (siap) / 👑⏳n (cooldown) tampil di panel pemain.
- Skill hanya berlaku untuk petak pajak. Kartu bertema pajak dan potongan pajak bangunan saat melewati Mulai tetap berlaku normal.
- Angka bisa diubah di `gacha.js`: `p` dan `cash` pada kelas `presiden`, `SKILL_CD`. Tidak perlu mengubah SQL Supabase.

