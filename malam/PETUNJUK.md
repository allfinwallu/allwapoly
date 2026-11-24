# ALLWA & WANO: 99 Malam — paket kode lengkap

Paket ini memakai **index.html beserta file pendukung lokal**, bukan satu HTML yang menanam seluruh model/audio. Semua aset yang diperlukan sudah disertakan. Tidak perlu mengunduh model, tekstur, musik, pustaka, atau decoder secara terpisah. Tidak ada instalasi npm atau layanan pembuat aset yang dibutuhkan saat bermain.

## Menjalankan

1. Ekstrak seluruh ZIP dan pertahankan susunan foldernya.
2. Jika Python 3 tersedia di komputer, buka terminal di folder ini dan jalankan `python3 JALANKAN.py` (atau `python JALANKAN.py` pada Windows).
3. Buka `http://localhost:8000/index.html` di browser. Server ini hanya tersedia di komputer yang menjalankannya.
4. Tekan Ctrl+C di terminal untuk menghentikan server.

Jangan membuka index.html melalui file:// atau menyalin HTML saja: modul JavaScript dan fetch model/JSON perlu dilayani lewat HTTP/HTTPS. Python hanya alat server lokal opsional, bukan dependensi kode game. Paket juga dapat dilayani oleh server statis yang sudah tersedia, dengan folder dan MIME yang sesuai. Pada iPhone/iPad, buka alamat HTTPS tempat paket lengkap dilayani; aplikasi Files bukan server web.

Browser memerlukan WebGL 2, WebAssembly dan modul JavaScript. Paket tidak memanggil CDN saat bermain; setelah file lokal tersedia, server lokal dapat digunakan tanpa internet. Kompatibilitas Safari asli belum diverifikasi; jangan menganggap pengujian Chrome sebagai bukti Safari. Audio mulai setelah interaksi pengguna. Simpanan perjalanan memakai penyimpanan browser jika diizinkan, sehingga tidak otomatis pindah antaralamat/browser.

## Isi paket

- `index.html`: tampilan loading, menu ALLWA/WANO, HUD, dialog, dan tombol.
- `boot.js`: memulai game dan menampilkan pemulihan jika inisialisasi gagal.
- `main.js`: peta, survival, input, kamera, UI, api unggun, resource dan siklus waktu.
- `style.css`: gaya antarmuka dan penyesuaian ukuran layar.
- `characters/`: pemuatan/animasi pemain, hantu, senter, tekstur canvas, serta konfigurasi JSON.
- `engine/`: pencatatan dokumen dan tujuan permainan.
- `game-params.json`: parameter yang sudah digunakan game.
- `audio.json`: daftar musik dan efek suara lokal.
- `assets/media/`: enam model GLB (dua pemain, tiga hantu, satu senter) serta musik/efek suara. Tekstur dasar model tersimpan di GLB. File `.m2a` dalam paket berisi audio MPEG/MP3; server contoh mengirim tipe `audio/mpeg`.
- `assets/ui/`: dua potret PNG yang dirender sebelumnya dari model pemain.
- `vendor/`: Three.js, Rapier, decoder Draco lokal, dan berkas lisensi yang tersedia. Jangan hapus decoder atau lisensinya.
- `mable-assets.js`: helper aset hasil build, disertakan tanpa perubahan; dalam paket ini alamat aset mengarah ke file lokal.
- `MANIFEST.json`: ukuran dan SHA-256 setiap file, serta informasi asal build untuk pemeriksaan integritas.

## Mana yang dibuat oleh kode?

Peta blocky (hutan, Gedung Rakyat, Pos Ronda), objek resource, pagar, api unggun, partikel, kabut, cahaya dan lapisan tekstur canvas dibuat oleh kode saat permainan berjalan. Model kartun ALLWA/WANO, tiga hantu dan senter **bukan** dibuat otomatis saat membuka HTML: semuanya memakai GLB yang sudah disertakan. Potret PNG, musik dan efek suara juga sudah disertakan sebagai berkas. Animasi memakai klip dalam GLB serta file JSON pendukung; proses membuat aset AI tidak dijalankan ulang.

## Permainan yang dipertahankan

WASD bergerak, tahan Shift untuk berlari, seret mouse mengatur kamera, E mengambil bahan/interaksi, F senter, Q kopi, C merakit, Esc jeda. Pada layar sentuh, ketuk LARI untuk mengaktifkan atau mematikan lari sambil memakai analog. Menu pemilihan karakter, animasi Ambil Bahan, senter, tiga hantu, survival dan durasi siang 40 detik/malam 20 detik tidak diubah. Seluruh teks antarmuka dan notifikasi game tetap Bahasa Indonesia.
