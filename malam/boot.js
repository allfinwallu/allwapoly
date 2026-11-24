// Keep startup failures readable even when the 3D renderer cannot initialize.
function unavailable(error){
 console.error('Permainan gagal dimulai:',error);
 const loading=document.getElementById('loading'),text=document.getElementById('loadText');
 loading.hidden=false;document.getElementById('title').hidden=true;
 text.textContent='Permainan belum berhasil dimuat. Tutup tab lain yang berat, lalu coba muat ulang.';
 let retry=document.getElementById('retryLoading')||loading.querySelector('button');
 if(!retry){retry=document.createElement('button');retry.id='retryLoading';retry.textContent='Muat ulang permainan';retry.addEventListener('click',()=>location.reload());loading.append(retry)}
}
import('./main.js').catch(unavailable);
