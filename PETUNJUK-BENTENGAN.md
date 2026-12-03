# Update: Game BENTENGAN (Benteng-Bentengan 3D)

## File baru
- `bentengan.html`  : game Benteng-Bentengan (three.js, sudah mandiri) + logo + tombol kembali ke menu Allwapoly.
- `bentengan.js`    : pembungkus (overlay + iframe, hentikan/lanjutkan musik menu, hadiah koin). Pola sama seperti `wano.js`.
- `logo-bentengan.webp` : logo stiker (latar transparan, list putih) seukuran logo game lain.

## File yang berubah
- `index.html` : tambah kartu `data-bnt="open"` di `#mgrid` (setelah Walliard) dan `<script src="bentengan.js">`.
- `sw.js`      : cache `allwapoly-v92`, tambah 3 file baru ke `CORE` supaya bisa dimainkan offline.
- `SHA256SUMS.txt`, `PETUNJUK-BENTENGAN.md`.

Cukup salin semua ke folder game (timpa), lalu deploy ulang.

## Cara kerja
- Ketuk logo **Bentengan** di menu -> game terbuka layar penuh. Musik menu berhenti, musik Bentengan jalan.
- Keluar: tombol **🏠 Menu Allwapoly** di layar judul, atau di **⚙ Pengaturan** saat bermain. Musik menu lanjut lagi.
- **Latihan vs Bot** (offline): menang = hadiah koin lewat `GCH.rewardRank` (butuh login Google, seperti Walliard/Ludo).
- **Ruang P2P** (online): bawaan game, WebRTC langsung antar perangkat dengan tukar kode undangan/jawaban. Tidak ada koin (tidak ada server yang memverifikasi hasil).

## Pengaturan (bagian atas `bentengan.js`)
- `BNT_COIN=false` -> matikan hadiah koin.
- `WIN_RANK=1` -> 1 = 500 koin, 2 = 350, 3 = 250 (tabel `TM` di `gacha.js`).

## Perubahan pada game asli
Hanya 3 hal: (1) judul teks diganti logo, (2) tombol kembali ke menu (hanya muncul saat berjalan di dalam Allwapoly), (3) `finish()` mengirim hasil laga ke induk (`postMessage {src:'bnt',k:'end'}`). Selebihnya sama persis dengan file asli.
`bentengan.html` tetap bisa dibuka sendiri di browser (tombol menu otomatis tersembunyi).

## Catatan
- Statistik/Misi Harian (`AWD`) belum mencatat Bentengan, karena `harian.js` hanya mengenal 5 game (Walliard & Cawatur juga belum tercatat). Bisa ditambah bila diinginkan.
