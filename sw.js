const CACHE = 'allwapoly-v102';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'center.jpg', 'art.js', 'loading.mp3', 'putar-dadumu.mp3', 'bg-malam.jpg', 'online.js', 'gacha.js', 'skills.js', 'gacha-art.js', 'harian.js', 'gacha-fx.css', 'voice.js', 'bot-ai.js', 'supabase-config.js', 'admin.js', 'tk0.webp', 'tk1.webp', 'tk2.webp', 'tk3.webp', 'tk4.webp', 'tk5.webp', 'tk6.webp', 'tk7.webp', 'ular.js', 'ular.css', 'uno.js', 'uno.css', 'gamelan.js', 'ludo.js', 'ludo-skill.js', 'ludo.css', 'logo-monopoli.webp', 'logo-ludo.webp', 'logo-ulartangga.webp', 'logo-wauno.webp', 'logo-wano-allwa.webp', 'wano.js', 'wao-online.js', 'wano-allwa.html', 'online-game.js', 'friends.js', 'chat.js', 'matchmaking.js', 'native-bridge.js', 'ut-peta.webp', 'catur.js', 'catur.css', 'catur-engine.js', 'catur-papan.webp', 'logo-cawatur.webp', 'cj-raja.webp', 'cj-ratu.webp', 'cj-menteri.webp', 'cj-kuda.webp', 'cj-benteng.webp', 'cj-pion.webp', 'cs-raja.webp', 'cs-ratu.webp', 'cs-menteri.webp', 'cs-kuda.webp', 'cs-benteng.webp', 'cs-pion.webp', 'congklak.js', 'blokwa.js', 'logo-blokwa.webp', 'blokwa-papan-biru.webp', 'blokwa-slot-biru.webp', 'blokwa-papan-kayu.webp', 'blokwa-slot-kayu.webp', 'nadawa.js', 'nadawa.css', 'logo-nadawa.webp', 'congklak.css', 'billiard.js', 'billiard.css', 'logo-bilyard.webp', 'board-nusantara.webp', 'board-hijau.webp', 'board-merah.webp', 'board-biru.webp', 'board-hitam.webp', 'cue-batik-biru.webp', 'cue-nusantara.webp', 'logo-congklawa.webp', 'sapaan-sprite.webp', 'bentengan.js', 'bentengan.html', 'logo-bentengan.webp'];
const MUSIKS = ['dadu-dan-tahta.mp3', 'bronze_cascade.mp3'].map(n => new URL(n, self.registration.scope).pathname);

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(async c => {
      await c.addAll(CORE);
      // musik besar: kalau gagal, jangan gagalkan instalasi
      await c.add('dadu-dan-tahta.mp3').catch(() => {});
      await c.add('sapaan-menu.mp3').catch(() => {});
      await c.add('bronze_cascade.mp3').catch(() => {});   // musik latar Blokwa
      // audio Wano & Allwa: kalau ada yang belum diunggah, jangan gagalkan instalasi
      await Promise.all(["aduh-fall-upload", "avice-banten-epic", "avice-emerald-ending", "checkpoint", "emerald-isles-music", "golem-dread-roar", "golem-stone-impact", "human-jump-hup", "shadow-ravine-tension", "switch", "win"].map(n => c.add(n + '.mp3').catch(() => {})));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Audio meminta potongan (Range); layani 206 dari cache supaya musik jalan offline.
async function musik(req, nama) {
  const c = await caches.match(nama);
  if (!c) return fetch(req);
  const buf = await c.arrayBuffer();
  const total = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (!m) return new Response(buf, { status: 200, headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': total } });
  const s = m[1] ? +m[1] : 0;
  const en = Math.min(m[2] ? +m[2] : total - 1, total - 1);
  return new Response(buf.slice(s, en + 1), {
    status: 206,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Range': `bytes ${s}-${en}/${total}`,
      'Content-Length': en - s + 1,
      'Accept-Ranges': 'bytes'
    }
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const pn = new URL(req.url).pathname;
  if (MUSIKS.indexOf(pn) >= 0) { e.respondWith(musik(req, pn.split('/').pop())); return; }
  // Network-first supaya update dari Vercel langsung muncul; fallback ke cache saat offline.
  e.respondWith(
    fetch(req)
      .then(r => {
        if (r.ok && r.status === 200) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return r;
      })
      .catch(() => caches.match(req).then(r => r || caches.match('index.html')))
  );
});

/* ---------- Web Push (iPad/iPhone/browser): tampilkan notifikasi & buka chat saat diketuk ---------- */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: 'Allwapoly', body: e.data ? e.data.text() : '' }; }
  /* iOS mewajibkan setiap push menampilkan notifikasi, jadi selalu tampilkan */
  e.waitUntil(self.registration.showNotification(d.title || 'Allwapoly', {
    body: d.body || '',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    data: d.data || {}
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const d = e.notification.data || {};
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => 'focus' in x);
    if (c) { c.postMessage({ type: 'aw-open', data: d }); return c.focus(); }
    const u = new URL(self.registration.scope);
    if (d.type) u.searchParams.set('aw', d.type);
    if (d.from_uid) u.searchParams.set('from', d.from_uid);
    if (d.name) u.searchParams.set('name', d.name);
    return clients.openWindow(u.href);
  }));
});
