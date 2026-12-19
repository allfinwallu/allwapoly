# Nadawa — game ritme Allwapoly

Dua gaya: **Jalur** (4 jalur, bulatan jatuh ala Guitar Hero) dan **Tuts** (ubin jatuh ala Piano Tiles). Tiga tingkat: Mudah, Sedang, Sulit. Solo atau **Battle Online 2 pemain** (main bersamaan, skor tertinggi menang).

## Memasang
1. Taruh `nadawa.js`, `nadawa.css`, `logo-nadawa.webp`, `pasang-nadawa.py` di folder repo (atau di mana saja).
2. Jalankan: `python3 pasang-nadawa.py /jalur/ke/allwapoly-main`
   Skrip menambahkan tombol di menu, memuat file, mendaftarkan `nadawa` ke online-game.js / friends.js / matchmaking.js / online.js, dan menaikkan versi cache di sw.js. Aman diulang.
3. Tidak perlu SQL baru: battle memakai tabel `rooms` yang sama dengan Congklawa.

`logo-nadawa.webp` hanya logo sementara; ganti dengan logomu (rasio sekitar 960x440, latar transparan).

## Menambah lagu
- **Bawaan**: tambah satu baris di array `SONGS` pada nadawa.js, lalu taruh mp3-nya di repo.
  `{id:'xx',n:'Judul',e:'🎵',src:'file.mp3'}` (chart dibuat otomatis, dibaca maks. 150 detik pertama)
  `{id:'yy',n:'Judul',e:'🎵',syn:1,seed:33,bpm:96}` (melodi sintetis dari seed, tanpa file audio)
  Tambahkan nama file mp3 ke `CORE` di sw.js bila ingin tersedia offline.
- **Upload pemain**: tombol "Tambah lagu (mp3)" di menu Nadawa. Tersimpan di perangkat itu saja, hanya untuk solo.

## Battle online
Host memilih lagu, gaya, dan tingkat di menu Nadawa, lalu menekan Battle Online dan membuat ruang. Tamu mengikuti pengaturan host. Chart dikirim lewat state ruang sehingga identik di kedua perangkat.
Tampilan: HP tegak = panel lawan mini di atas (skor, combo, bar tarik-tambang, mini-jalur live); HP miring = panel lawan di kanan.

## Hadiah koin
Solo: S +20, A +12, B +6, C +2. Menang battle +15. Batas 60 koin per hari. Dihitung di perangkat (sama seperti saldo koin saat ini), jadi bisa dimanipulasi pemain yang paham teknis.

## Catatan
- Lagu populer berhak cipta; pakai karya sendiri atau yang berizin untuk lagu bawaan.
- Chart otomatis tidak sepresisi chart buatan tangan. Lagu dengan ketukan jelas hasilnya paling enak.
- Belum ada kalibrasi latensi audio (Bluetooth bisa terasa telat).
