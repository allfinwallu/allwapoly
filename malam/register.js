// PWA caching is optional: gameplay must still start if the browser denies it.
if ('serviceWorker' in navigator && window.isSecureContext && !/[?&]embed=1/.test(location.search)) {
 window.addEventListener('load',()=>{
  navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(error=>{
   console.warn('Penyimpanan offline belum tersedia. Permainan tetap dapat dibuka dengan koneksi internet.',error);
  });
 });
}
