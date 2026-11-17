# Update v7.1: Loading bisa dilewati + Tutorial Pop Art

File yang berubah: `index.html`, `sw.js`. Tidak ada file baru. File lain (`gacha.js`, `skills.js`, `online.js`) sama persis dengan v7.0, jadi biarkan versi lamamu.
Salin ke folder game (timpa), lalu deploy ulang.

## 1. Loading bisa dilewati
- Berlaku di **loading awal menu** dan **loading sebelum permainan dimulai**.
- Tombol **Lewati ⏭** muncul setelah **3 detik** pertama (ubah `LD_SKIP=3000` di `index.html`).
- Kalau ditekan, bar langsung penuh, musik loading dihentikan, lalu masuk ke menu / permainan.

## 2. Tutorial Pop Art (6 slide)
1. Main Bareng Kawan (offline, 1 perangkat)
2. Lawan Bot
3. Buat Room Online
4. Cara Main
5. Cara Gacha
6. Cara Dapat Koin Gacha

- Muncul otomatis **sekali** saat pertama masuk menu, setelah loading awal selesai.
- Tombol **⏭ Sudah paham, lewati** ada di semua slide. Geser (swipe), tombol ◀ ▶, atau panah keyboard juga bisa.
- Setelah ditutup/dilewati, tersimpan di `localStorage` (`aw_pt`) sehingga tidak muncul lagi.
- Bisa dibuka kapan saja lewat tombol **🎨 Tutorial Bergambar** di Menu Pemain.
- Ingin muncul lagi untuk tes: hapus `aw_pt` di localStorage.

## Mengubah isi
Teks slide ada di array `SL` di blok `<script>` tepat setelah elemen `#pt` pada `index.html`.
Angka koin di slide 6 mengikuti `gacha.js` (`RW`, `PULL_COST`, `PULL10_COST`, `WELCOME_COINS`). Kalau angka di sana kamu ubah, sesuaikan teks slide.

## Catatan
- `sw.js`: versi cache dinaikkan ke `allwapoly-v30`.
