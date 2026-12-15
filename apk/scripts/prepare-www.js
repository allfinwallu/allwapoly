/* Menyalin berkas web Allwapoly (akar repo) ke apk/www sebagai isi APK.
   Berkas yang tidak dibutuhkan aplikasi (SQL, dokumen, konfigurasi Vercel) dilewati. */
const fs = require('fs'), path = require('path');
const SRC = path.resolve(__dirname, '..', '..');
const DST = path.resolve(__dirname, '..', 'www');
const SKIP_DIR = new Set(['.git', '.github', 'apk', 'node_modules', 'android', 'www', 'supabase', '.well-known']);
const SKIP_FILE = /\.(sql|md)$|^SHA256SUMS\.txt$|^vercel\.json$|^\.nojekyll$|^\.vercelignore$|^pratinjau-|^\.gitignore$/i;

let n = 0, bytes = 0;
function copy(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) { if (!SKIP_DIR.has(e.name)) copy(a, b); }
    else if (!SKIP_FILE.test(e.name)) { fs.copyFileSync(a, b); n++; bytes += fs.statSync(a).size; }
  }
}
fs.rmSync(DST, { recursive: true, force: true });
copy(SRC, DST);
if (!fs.existsSync(path.join(DST, 'index.html'))) { console.error('index.html tidak ditemukan di akar repo.'); process.exit(1); }
console.log(`www siap: ${n} berkas, ${(bytes / 1048576).toFixed(1)} MB`);
