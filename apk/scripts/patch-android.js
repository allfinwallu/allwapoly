/* Dijalankan setelah "cap add android": menyesuaikan proyek Android agar
   - musik bisa langsung jalan tanpa sentuhan (autoplay),
   - notifikasi push (FCM) aktif bila google-services.json tersedia,
   - login Google lewat deep link, ikon & splash Allwapoly, versi & tanda tangan. */
const fs = require('fs'), path = require('path');
const sharp = require('sharp');

const APK = path.resolve(__dirname, '..');
const REPO = path.resolve(APK, '..');
const APP = path.join(APK, 'android', 'app');
const MAIN = path.join(APP, 'src', 'main');
const RES = path.join(MAIN, 'res');
const PKG = 'com.allwapoly.game';
const rw = (f, fn) => { const s = fs.readFileSync(f, 'utf8'), t = fn(s); if (t === s) console.warn('! tidak berubah:', path.relative(APK, f)); fs.writeFileSync(f, t); };

/* 1. MainActivity: izinkan media diputar tanpa gesture pengguna */
fs.writeFileSync(path.join(MAIN, 'java', ...PKG.split('.'), 'MainActivity.java'), `package ${PKG};

import android.os.Bundle;
import android.webkit.WebSettings;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            WebSettings s = getBridge().getWebView().getSettings();
            s.setMediaPlaybackRequiresUserGesture(false); /* musik loading langsung jalan */
            s.setDomStorageEnabled(true);
        } catch (Exception e) { /* abaikan */ }
    }
}
`);

/* 2. AndroidManifest */
rw(path.join(MAIN, 'AndroidManifest.xml'), s => {
  s = s.replace('android:launchMode="singleTask"', 'android:launchMode="singleTask"\n            android:windowSoftInputMode="adjustResize"\n            android:hardwareAccelerated="true"');
  s = s.replace('</activity>', `    <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="${PKG}" android:host="auth" />
            </intent-filter>
        </activity>

        <meta-data android:name="com.google.firebase.messaging.default_notification_channel_id" android:value="chat" />
        <meta-data android:name="com.google.firebase.messaging.default_notification_icon" android:resource="@drawable/ic_stat_notify" />
        <meta-data android:name="com.google.firebase.messaging.default_notification_color" android:resource="@color/ic_launcher_background" />`);
  s = s.replace('<uses-permission android:name="android.permission.INTERNET" />',
    '<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n    <uses-permission android:name="android.permission.VIBRATE" />');
  return s;
});

/* ikon status bar notifikasi (putih, siluet dadu) */
fs.mkdirSync(path.join(RES, 'drawable'), { recursive: true });
fs.writeFileSync(path.join(RES, 'drawable', 'ic_stat_notify.xml'), `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="#FFFFFFFF" android:pathData="M5,3h14a2,2 0 0,1 2,2v14a2,2 0 0,1 -2,2H5a2,2 0 0,1 -2,-2V5a2,2 0 0,1 2,-2zM8,6.5a1.5,1.5 0 1,0 0.001,0zM15.5,6.5a1.5,1.5 0 1,0 0.001,0zM11.75,10.5a1.5,1.5 0 1,0 0.001,0zM8,15a1.5,1.5 0 1,0 0.001,0zM15.5,15a1.5,1.5 0 1,0 0.001,0z" android:fillType="evenOdd" />
</vector>
`);

/* 3. versi (naik tiap build agar APK baru bisa menimpa yang lama) + tanda tangan rilis */
const run = parseInt(process.env.GITHUB_RUN_NUMBER || '1', 10);
rw(path.join(APP, 'build.gradle'), s => {
  s = s.replace(/versionCode \d+/, 'versionCode ' + (100 + run)).replace(/versionName "[^"]*"/, 'versionName "1.' + run + '"');
  if (process.env.KS_FILE) s += `
android {
    signingConfigs {
        release {
            storeFile file(System.getenv('KS_FILE'))
            storePassword System.getenv('KS_PASS')
            keyAlias System.getenv('KS_ALIAS')
            keyPassword System.getenv('KS_KEY_PASS')
        }
    }
    buildTypes { release { signingConfig signingConfigs.release } }
}
`;
  return s;
});

/* 4. Firebase (notifikasi push) */
let push = false;
let gs = (process.env.GOOGLE_SERVICES_JSON || '').trim();
if (gs) {
  if (gs[0] !== '{') { try { gs = Buffer.from(gs, 'base64').toString('utf8'); } catch (e) {} }
  try {
    const j = JSON.parse(gs);
    const pk = (j.client || []).map(c => c.client_info && c.client_info.android_client_info && c.client_info.android_client_info.package_name);
    if (!pk.includes(PKG)) console.warn(`! google-services.json tidak memuat aplikasi Android "${PKG}" (isi: ${pk.join(', ') || '-'}). Notifikasi tidak akan jalan.`);
    fs.writeFileSync(path.join(APP, 'google-services.json'), JSON.stringify(j));
    push = true;
  } catch (e) { console.warn('! GOOGLE_SERVICES_JSON bukan JSON yang valid:', e.message); }
} else console.warn('! GOOGLE_SERVICES_JSON kosong: APK dibuat TANPA notifikasi push.');
const nb = path.join(APK, 'www', 'native-bridge.js');
if (fs.existsSync(nb)) fs.writeFileSync(nb, `window.AW_PUSH_ENABLED=${push};\n` + fs.readFileSync(nb, 'utf8'));
console.log('Notifikasi push:', push ? 'AKTIF' : 'nonaktif');

/* 5. ikon & splash dari icon-512.png / icon-maskable-512.png */
(async () => {
  const iconF = path.join(REPO, 'icon-512.png'), maskF = path.join(REPO, 'icon-maskable-512.png');
  if (!fs.existsSync(iconF)) { console.warn('! icon-512.png tidak ada, ikon bawaan dipakai'); return; }
  const src = fs.existsSync(maskF) ? maskF : iconF;
  const px = await sharp(src).extract({ left: 2, top: 2, width: 1, height: 1 }).raw().toBuffer();
  const bg = { r: px[0], g: px[1], b: px[2] };
  const hex = '#' + [bg.r, bg.g, bg.b].map(v => v.toString(16).padStart(2, '0')).join('');
  fs.writeFileSync(path.join(RES, 'values', 'ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${hex}</color>\n</resources>\n`);
  const legacy = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
  for (const [d, s] of Object.entries(legacy)) {
    const dir = path.join(RES, 'mipmap-' + d), fg = Math.round(s * 2.25);
    const sq = await sharp(iconF).resize(s, s).png().toBuffer();
    fs.writeFileSync(path.join(dir, 'ic_launcher.png'), sq);
    const mask = Buffer.from(`<svg width="${s}" height="${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}"/></svg>`);
    fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), await sharp(sq).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer());
    const inner = Math.round(fg * 0.64);
    fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), await sharp({ create: { width: fg, height: fg, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: await sharp(src).resize(inner, inner).png().toBuffer(), gravity: 'center' }]).png().toBuffer());
  }
  /* splash: latar warna ikon + ikon di tengah (menggantikan logo Capacitor) */
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of walk(RES).filter(f => path.basename(f) === 'splash.png')) {
    const m = await sharp(f).metadata(), k = Math.round(Math.min(m.width, m.height) * 0.5);
    fs.writeFileSync(f, await sharp({ create: { width: m.width, height: m.height, channels: 3, background: bg } })
      .composite([{ input: await sharp(iconF).resize(k, k).png().toBuffer(), gravity: 'center' }]).png().toBuffer());
  }
  console.log('Ikon & splash diganti, warna latar', hex);
})().catch(e => { console.warn('! ikon/splash dilewati:', e.message); });
