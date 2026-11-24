const VERSION="ccfd1c335600c0778226";
const FILES=["assets/media/23e03c8ce3ee2ab6fc8135a26e43619acaa135bdb328d91dcafe9c143befca48/allwa-kuntilanak-amplop.glb", "assets/media/283bd9776b1a1a66513daac48ec8b8f81c3c10f567337df4b7f8b5579a7d920b/allwa-bambu-patah.m2a", "assets/media/2fcfd1632616a7103092326e3800ef53f0efc956b9fd173366ef86f2e3491589/allwa-genderuwo-proyek.glb", "assets/media/554e9468c1c99bab52967b4707bf09de6c2a18248c1ae7f27f867707ed727c30/u3d_b18d88dec29ebca13040bdff1c5b41e62bd2ee241e9bd235db898a513dd0-554e9468c1c99bab52967b4707bf09de6c2a18248c1ae7f27f867707ed727c30.glb", "assets/media/5f75076762ee1f0f5d12ae3f0ad40da26a505e08087deb5f27edfc93729fdd7e/allwa-tuyul-lari-v2.glb", "assets/media/a8b6f5f96f32408f60c07031d467021151772a5063073a13d8209324d84295d9/allwa-kantong-koin.m2a", "assets/media/af92ae330beb6f63c5272d607afdb284855f4610eb7006e31ecb4e4cc2fbe353/allwa-langkah-berat.m2a", "assets/media/b4809a8fe44f4ade55afa31567179a22ca0fd2fe642ddb472bf6021176e354b6/allwa-pungut.m2a", "assets/media/baef560e6893336e8c60898e45b281ea53bbd1621c5f8d720d78586934df3051/wano-ambil-bahan-v2.glb", "assets/media/bddfb600809f7119e9153453efb791af70cc275429c9adaf0ea5ca8c7a11e667/allwa-idle-santai.glb", "assets/media/eeb04dc9c65737ed4ab5f4ccf2dae43093747cf35fe6a0e198a69d90f9aa8a35/allwa-hutan.m2a", "assets/media/f5e5eeef9241cb0c92e3ab4105bed3dbbb8dcb6ae2ac19a1421813a1af7be386/allwa-bisik-amplop.m2a", "assets/ui/allwa-portrait.png", "assets/ui/wano-portrait.png", "audio.json", "boot.js", "characters/allwa-pickup.json", "characters/explorer.js", "characters/explorer.json", "characters/night.js", "characters/night.json", "characters/toon.js", "characters/wano-pickup.json", "characters/wano-walk.json", "characters/wano.json", "engine/scene-objectives.js", "game-params.json", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "index.html", "mable-assets.js", "main.js", "manifest.webmanifest", "register.js", "style.css", "vendor/DRACO-LICENSE.txt", "vendor/mable-draco.js", "vendor/rapier/LICENSE", "vendor/rapier/rapier.mjs", "vendor/three/LICENSE", "vendor/three/addons/loaders/DRACOLoader.js", "vendor/three/addons/loaders/GLTFLoader.js", "vendor/three/addons/utils/BufferGeometryUtils.js", "vendor/three/three.core.min.js", "vendor/three/three.module.min.js"];
const PREFIX='allwa-pwa-'+encodeURIComponent(self.registration.scope)+'-';
const CACHE=PREFIX+VERSION;
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  try {await cache.addAll(FILES.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));}
  catch(error){await caches.delete(CACHE);throw error;}
 })());
});
// Wait for existing game tabs to close before activating a new version.
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
 const relative=url.pathname.slice(new URL(self.registration.scope).pathname.length);
 const path=relative===''?'index.html':relative;
 if(!FILES.includes(path))return; // Network/API traffic is never cached here.
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),cached=await cache.match(new URL(path,self.registration.scope).href);
  return cached||fetch(event.request);
 })());
});
