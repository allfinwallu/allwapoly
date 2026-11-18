# Update v7.2: Hadiah Koin Pertandingan Online

File berubah: `index.html` (sudah memuat tutorial v7.1), `online.js`, `gacha.js`, `sw.js` (cache v31), `supabase-setup.sql`.
Salin & timpa, lalu **jalankan bagian SQL baru** (di bawah penanda "Hadiah Koin Pertandingan") di Supabase → SQL Editor. Cukup bagian itu saja bila tabel rooms/chat sudah ada.

## Aturan hadiah (konstanta `MR` di gacha.js = angka di fungsi SQL, ubah keduanya bersamaan)
| Peringkat | Hadiah |
|---|---|
| Juara 1 | 150 + bonus menang 30 |
| Juara 2 | 100 |
| Juara 3 | 70 |
| Juara 4 dst. / bangkrut lebih awal | 50 |
| Bonus putaran | +5 per putaran yang dilewati (`laps`), maks +50 |

- Peringkat: yang bertahan dulu, lalu yang bangkrut paling akhir. Urutan bangkrut dicatat di `S.pl[k].od` (diisi di dua tempat `p.out=1` di index.html).
- Pemain yang sengaja keluar (menu Pemain → Ya) lewat `ONL.leave()` sebelum game selesai dicatat di `localStorage.aw_left` = id pertandingan, sehingga tidak bisa klaim (juga bila masuk lagi). Terputus koneksi bukan keluar sengaja.
- Di podium, pemain lain yang sudah tidak ada di room tampil "Keluar · tanpa hadiah" (berdasarkan presence, hanya tampilan).
- Hanya mode online. Mode lawan bot tetap memakai `GCH.finish` lama.

## Alur
1. Game selesai → semua client menerima `S.over` (pemain yang gilirannya mengakhiri game lewat `endTurn`, lainnya lewat `over()` di online.js) → `GCH.podium(S)`.
2. Tiap client mengklaim hadiahnya sendiri: RPC `claim_match_reward(match_id = kode-ruang + gid, rank, players, laps)`.
3. Server menghitung ulang hadiah, mencatat di `match_rewards` (kunci utama `match_id, user_id` = hanya 1 klaim), mengembalikan `claimed`.
4. Bila `claimed=true`, client menambah `coins` di `gacha.js` (`ld()`/`save()`, disimpan ke metadata akun Google) dan memperbarui tulisan `.gcoin`. Layar Gacha membaca saldo terbaru saat dibuka.
5. Gagal jaringan: tombol "Coba klaim lagi". Tidak ada koin tanpa konfirmasi server.
- Batas klaim: 30 per 24 jam per akun (`c_limit` di SQL).

## Batasan (karena saldo di metadata akun)
Pengguna yang paham teknis bisa mengubah metadata akunnya sendiri lewat klien Supabase. RPC mencegah klaim ganda dan angka karangan lewat permainan biasa, tetapi tidak bisa mencegah pengubahan saldo langsung. Untuk itu saldo harus dipindah ke tabel server.
Server juga tidak bisa memastikan peringkat yang dikirim benar (id pemain di room bukan id akun). Pembatasnya: hadiah maksimal per klaim dan batas harian.
