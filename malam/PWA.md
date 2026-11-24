# Paket PWA ALLWA & WANO

Paket ini berisi index.html, manifest.webmanifest, ikon PNG, register.js dan sw.js, serta semua aset permainan lokal. Tidak memerlukan CDN.

## Cara kerja

- Jalankan JALANKAN.py untuk pemeriksaan localhost, atau buka paket dari alamat HTTPS yang menyajikan seluruh foldernya.
- Setelah kunjungan online pertama dan pemasangan service worker selesai, semua berkas permainan disimpan di cache. Memuat ulang setelah itu dapat berjalan offline. Proses cache pertama mengunduh seluruh model dan audio; jangan tutup tab sebelum selesai.
- Penyimpanan offline bergantung pada izin/kapasitas browser. Jika ditolak, game masih dapat dimainkan online. Cache dapat dihapus oleh sistem; offline bukan jaminan penyimpanan permanen.
- Versi baru menunggu tab permainan lama ditutup sebelum mengganti cache, agar aset tidak berubah di tengah permainan.
- Manifest memakai jalur relatif sehingga dapat ditempatkan di subfolder. Ikon tersedia 192px, 512px, maskable 512px dan ikon Apple 180px.
- Jangan membuka lewat file://. Service worker memerlukan HTTPS atau localhost.

## Pemeriksaan PWABuilder

PWABuilder menganalisis **URL web aplikasi**, bukan ZIP kode yang diunggah langsung. Paket ini menyiapkan berkas PWA; masukkan URL HTTPS tempat seluruh paket dapat diakses untuk analisisnya. Belum ada klaim paket native/APK atau kelulusan pemeriksaan PWABuilder jarak jauh.

Dokumentasi resmi: https://github.com/pwa-builder/PWABuilder/blob/main/docs/builder/quick-start.md
Persyaratan PWA: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable

## Multiplayer

Belum dimasukkan ke paket ini: mode multiplayer sedang menunggu keputusan pengguna. Usulan yang belum disetujui adalah kerja sama satu dunia melalui kode ruangan. Jangan menganggap dua tab atau dua instalasi PWA otomatis berbagi dunia. Multiplayer daring memerlukan server yang berjalan dan koneksi internet; cache offline hanya menyimpan klien/aset, bukan menggantikan server.
