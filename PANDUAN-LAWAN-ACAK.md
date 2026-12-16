# Panduan Cari Lawan Acak (semua game online)

## 1. Unggah ke GitHub (timpa yang lama)
- `matchmaking.js` (BARU, di akar repo)
- `friends.js`, `online.js`, `online-game.js`, `index.html`, `sw.js`
- `chat.js` tidak berubah dari versi Web Push, tidak perlu diunggah ulang bila sudah.
- `supabase-matchmaking.sql` hanya dijalankan di Supabase (boleh juga disimpan di repo, tidak berisi rahasia).

## 2. Supabase
SQL Editor > tempel isi `supabase-matchmaking.sql` > Run (hasil: Success).

## 3. Cara memakai
Buka 👥 (atau tombol Main Online di game), pilih game, lalu ketuk **🎲 Cari Lawan Acak**.
- Ada pemain lain yang sedang mencari game yang sama: langsung masuk ke ruangnya.
- Belum ada: ruang dibuat otomatis, lalu menunggu. Pemain berikutnya akan diarahkan ke ruang itu.
- Game 2 pemain (Cawatur, Congklawa, Walliard, Wano & Allwa): mulai otomatis begitu lawan masuk.
- Game banyak pemain (Monopoli, Ludo, Ular Tangga, WAUNO, Bentengan): menunggu sampai 4 pemain, atau mulai bila sudah ada 2 pemain dan 15 detik tidak ada yang masuk.
- **Batal** kapan saja menutup ruang dan keluar dari antrean.

## 4. Kapan APK dan web ikut ter-update
- Web (Vercel) ter-update otomatis setelah commit.
- APK: setiap commit ke `main` memicu build baru di tab Actions. Unduh APK baru dari Releases dan pasang di atas yang lama.

## Catatan
- Pencocokan butuh minimal dua pemain yang sedang mencari game yang sama pada waktu yang berdekatan.
- Belum ada lawan bot otomatis.
- Walliard memakai pengaturan aturan milik pemain yang menjadi host.
