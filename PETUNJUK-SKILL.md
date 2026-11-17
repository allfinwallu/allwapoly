# Skill Pasif & Aktif per Kelas (v7.0)

File yang berubah: `gacha.js`, `index.html`, `online.js`, `sw.js`. File baru: `skills.js`.
Tidak perlu mengubah SQL Supabase. Salin semua ke folder game (timpa), lalu deploy ulang.

## Daftar skill

| Kelas | Rarity | Pasif (otomatis) | Aktif (manual) · cooldown · maks pakai |
|---|---|---|---|
| Warga Biasa | Common | Hemat Rakyat: sewa yang dibayar -10% | Tabungan Darurat: +Rp500 rb · 5 · 3× |
| Pengemis | Common | Iba Hati: uang < Rp1,2 jt → sewa dibayar -50% | Mengemis Massal: ambil Rp80 rb dari tiap lawan · 5 · 3× |
| Mahasiswa KKN | Common | Uang Saku: +Rp100 rb tiap lewat Mulai | Proyek Desa: upgrade berikutnya diskon 50% · 6 · 2× |
| Preman | Uncommon | Uang Keamanan: sewa yang diterima +10% | Palak: rebut Rp300 rb dari pemain terkaya · 6 · 3× |
| Aktivis | Uncommon | Solidaritas: pajak petak & denda kartu -25% | Mogok Massal: sewa berikutnya gratis · 7 · 2× |
| Buzzer | Uncommon | Endorse: kartu uang masuk +25% | Trending: dadu berikutnya +4 langkah · 5 · 3× |
| Pedagang | Rare | Untung Dagang: cashback 10% tiap beli properti | Banting Harga: beli berikutnya diskon 35% · 6 · 3× |
| Buruh Kantoran | Rare | Gaji Tetap: +Rp250 rb tiap lewat Mulai | Cuti Bersama: bebas penjara / simpan kartu bebas penjara · 8 · 2× |
| DPR | Legend | Tunjangan DPR: pajak petak -50% + dapat 25% dari pajak petak lawan | Studi Banding: melaju ke Mulai + gaji · 8 · 3× |
| Kepala BGN | Legend | Anggaran Dapur: biaya upgrade -20% | Proyek Strategis: +1 level lahan gratis · 7 · 3× |
| Pemilik Dapur MBG | Legend | Pesanan Tak Sepi: +Rp50 rb per properti tiap lewat Mulai (maks Rp400 rb) | Pesanan Raksasa: +Rp100 rb per properti (maks Rp1 jt) · 8 · 3× |
| Presiden | Supreme | Imunitas Negara: kebal pajak petak (cooldown 3) | Nasionalisasi: ambil alih properti lawan di petak yang dipijak, setengah harga · 10 · 2× |

Semua angka ada di `gacha.js` (properti `passiveSkill` dan `activeSkill`: `name, description, type, value, cooldown, maxUses`, plus `limit`/`share` bila perlu). Mengubah angka tidak perlu menyentuh `skills.js`.

Cooldown dihitung dalam giliran milik sendiri: cooldown 5 berarti 5 giliranmu berikutnya tidak bisa dipakai, giliran ke-6 siap lagi.

## Hook di index.html (semua dibungkus `window.AWSK&&` supaya aman bila skills.js gagal dimuat)

Nama engine sengaja `AWSK`, karena `SK` sudah dipakai `index.html` sebagai kunci penyimpanan.

| Lokasi | Hook |
|---|---|
| `<script src="gacha.js">` | tambah `<script src="skills.js"></script>` setelahnya |
| `roll0()` | `xs=AWSK.dice(p)` ditambahkan ke jumlah dadu (`n=a+b+xs`) |
| `go()` saat melewati Mulai | `p.c+=AWSK.onStart(p)` |
| `land()` beli properti | `pr=AWSK.price(p,s.p)` sebagai harga; sesudah beli `AWSK.bought(p,s.p,pr)` |
| `land()` bayar sewa | `a=AWSK.rent(p,o,a0)`; sebelum bayar `AWSK.rent(p,o,a0,true)` |
| `land()` petak pajak | `ta=AWSK.tax(p,s.p)`; sesudah bayar `AWSK.taxPaid(p,ta.a)` (blok Presiden lama diganti) |
| `card()` kartu uang | `AWSK.fine(p,-v)` untuk denda, `AWSK.gain(p,v)` untuk uang masuk |
| `jail()` | `if(AWSK.jailGuard(p)){render();return}` di awal fungsi |
| `upgrade()` | `c=AWSK.upCost(p,bc(i))`; sesudah bayar `AWSK.upPaid(p)` |
| `offerTake()` | `a=AWSK.rent(...)`, tombol ke-3 **👑 Nasionalisasi** bila skill siap (`AWSK.natCost`, `AWSK.natBuy`) |
| `endTurn()` | `AWSK.tick(cur())` (pengganti `q.cd--` milik Presiden) |
| `render()` baris `#xt` | `+AWSK.btn()` menambah tombol **✨ Gunakan Skill** dan tombol ℹ️ |
| listener klik `[data-a]` | `a=='skill'` → `AWSK.use()`, `a=='skinfo'` → `AWSK.info()`; `skill` ikut diblokir saat bukan giliranmu |

## Online (online.js)

- ID kelas sudah terkirim sejak join (`mkMe` → `cls`) dan dipakai `start(...)`; tidak diubah.
- Status skill tiap pemain (`S.pl[k].sk`) dan pengumuman terakhir (`S.fx`) ikut state yang sudah disinkron pemain yang sedang giliran.
- Tambahan Realtime: `ONL.skill(fx)` mengirim broadcast `skill` di channel ruang; lawan menerimanya lewat `.on('broadcast',{event:'skill'}…)` dan melihat notifikasi. Jika broadcast terlewat (mis. koneksi putus), `apply()` menampilkan notifikasi dari `S.fx`; notifikasi ganda dicegah dengan penanda `game-id:nomor:kursi`.

## Tampilan gacha

Layar gacha, kartu hasil tarikan (panel skill di bawah kartu), dan Koleksi menampilkan deskripsi pasif + aktif lewat `GCH.skillHtml(kelas,true)`.

## Catatan

- `sw.js`: `skills.js` ditambahkan ke daftar cache dan versi cache dinaikkan ke `allwapoly-v29`, supaya perangkat yang sudah memasang game memuat versi baru. Bila `sw.js`-mu sudah berbeda dari versi di zip lama, cukup tambahkan `'skills.js'` ke `CORE` dan naikkan nomor cache.
- Lawan bot offline tidak punya kelas, jadi tidak memakai skill; hanya pemain manusia yang punya skill.
- ID kelas di room dikirim klien. Untuk game santai ini cukup, tetapi pemain curang secara teknis bisa mengirim ID kelas yang tidak dimilikinya.
