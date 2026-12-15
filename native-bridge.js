/* Allwapoly - jembatan aplikasi Android (Capacitor). Di browser biasa berkas ini tidak melakukan apa-apa.
   Isinya: login Google lewat Chrome Custom Tab, notifikasi push (FCM), tombol back, dan jeda musik saat aplikasi ke latar. */
(()=>{
'use strict';
const C=window.Capacitor;
const isNative=!!(C&&C.isNativePlatform&&C.isNativePlatform());
const SCHEME='com.allwapoly.game://auth';
const P=n=>(C&&C.Plugins&&C.Plugins[n])||null;
window.AWNative={isNative,scheme:SCHEME};
if(!isNative)return;

/* ---------- jeda musik/suara saat aplikasi ke latar ---------- */
const media=new Set(),ctxs=new Set();let held=[];
try{const pl=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){media.add(this);return pl.apply(this,arguments)}}catch(e){}
['AudioContext','webkitAudioContext'].forEach(n=>{try{const A=window[n];if(!A||A.__aw)return;
  const W=function(...a){const c=new A(...a);ctxs.add(c);return c};W.prototype=A.prototype;W.__aw=1;window[n]=W}catch(e){}});
function toBg(){held=[...media].filter(m=>!m.paused&&!m.ended);held.forEach(m=>{try{m.pause()}catch(e){}});ctxs.forEach(c=>{try{c.state==='running'&&c.suspend()}catch(e){}})}
function toFg(){held.forEach(m=>{try{const r=m.play();r&&r.catch&&r.catch(()=>{})}catch(e){}});held=[];ctxs.forEach(c=>{try{c.state==='suspended'&&c.resume()}catch(e){}})}

/* ---------- login Google (Chrome Custom Tab + deep link) ---------- */
async function googleLogin(sb){
  const {data,error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:SCHEME,skipBrowserRedirect:true,queryParams:{prompt:'select_account'}}});
  if(error)throw error;
  const B=P('Browser');if(!B||!data||!data.url)throw new Error('Browser bawaan tidak tersedia.');
  await B.open({url:data.url});
}
async function handleUrl(url){
  if(!url||url.indexOf(SCHEME)!==0)return;
  try{const B=P('Browser');B&&B.close&&await B.close()}catch(e){}
  const O=window.ONL;if(!O)return;
  let err=null;
  try{
    const sb=await O.client();
    const u=new URL(url.replace('#','?'));          /* token bisa di #fragment atau ?query */
    const q=u.searchParams;
    if(q.get('error_description'))throw new Error(q.get('error_description'));
    if(q.get('access_token')&&q.get('refresh_token')){const {error}=await sb.auth.setSession({access_token:q.get('access_token'),refresh_token:q.get('refresh_token')});if(error)throw error}
    else if(q.get('code')){const {error}=await sb.auth.exchangeCodeForSession(q.get('code'));if(error)throw error}
    else throw new Error('Respons login tidak lengkap.');
  }catch(e){err=e.message||String(e)}
  window.dispatchEvent(new CustomEvent('aw:native-login',{detail:{error:err}}));
}

/* ---------- notifikasi push ---------- */
let token=null,regUid=null,pushOn=false;
async function saveToken(){
  const O=window.ONL;if(!token||!O||!O.user||!O.user())return;
  const u=O.user();if(regUid===u.id)return;
  try{const sb=O.sb();if(!sb)return;const {error}=await sb.rpc('register_push_token',{p_token:token,p_platform:'android'});if(!error)regUid=u.id}catch(e){}
}
async function initPush(){
  const PN=P('PushNotifications');if(!PN||pushOn||window.AW_PUSH_ENABLED===false)return;pushOn=true;
  try{
    await PN.addListener('registration',t=>{token=t&&t.value;try{localStorage.setItem('aw_fcm',token)}catch(e){}regUid=null;saveToken()});
    await PN.addListener('registrationError',e=>{console.warn('FCM gagal:',e&&e.error)});
    await PN.addListener('pushNotificationReceived',()=>{try{window.AWChat&&AWChat.sync()}catch(e){}});
    await PN.addListener('pushNotificationActionPerformed',a=>{
      const d=(a&&a.notification&&a.notification.data)||{};
      let n=0;const t=setInterval(()=>{n++;
        try{
          if(d.type==='chat'&&d.from_uid&&window.AWChat&&AWChat.ready()){clearInterval(t);AWChat.open(d.from_uid,{name:d.name})}
          else if(d.type==='invite'&&window.FRD&&FRD.ready){clearInterval(t);FRD.open()}
        }catch(e){}
        if(n>60)clearInterval(t)},500)});
    try{await PN.createChannel({id:'chat',name:'Chat & ajakan main',description:'Pesan dan ajakan bermain dari teman',importance:5,visibility:1,vibration:true,lights:true})}catch(e){}
    let perm=await PN.checkPermissions();
    if(perm.receive==='prompt'||perm.receive==='prompt-with-rationale')perm=await PN.requestPermissions();
    if(perm.receive==='granted')await PN.register();
  }catch(e){console.warn('Push tidak aktif:',e)}
}
/* mulai begitu pemain sudah login; daftar ulang token bila akun berganti */
setInterval(()=>{try{const O=window.ONL;if(O&&O.user&&O.user()){if(!pushOn)initPush();else if(!token){try{token=localStorage.getItem('aw_fcm')}catch(e){}}saveToken()}}catch(e){}},3000);

/* dipanggil online.js sebelum logout: lepas token perangkat ini dari akun */
window.AWNative.beforeLogout=async()=>{
  try{const O=window.ONL,sb=O&&O.sb&&O.sb();if(sb&&token)await sb.rpc('unregister_push_token',{p_token:token})}catch(e){}
  regUid=null};
window.AWNative.googleLogin=googleLogin;

/* ---------- siklus aplikasi ---------- */
(function lifecycle(){
  const A=P('App');if(!A)return setTimeout(lifecycle,300);
  A.addListener('appUrlOpen',e=>handleUrl(e&&e.url));
  A.addListener('appStateChange',s=>{if(s&&s.isActive){toFg();try{window.AWChat&&AWChat.sync();window.FRD&&FRD.refresh&&FRD.refresh()}catch(e){}}else toBg()});
  A.addListener('backButton',()=>{
    try{
      const c=document.getElementById('awc');if(c&&!c.hidden){AWChat.close();return}
      const f=document.getElementById('fr');if(f&&!f.hidden){f.hidden=true;return}
    }catch(e){}
    A.minimizeApp&&A.minimizeApp()});
  A.getLaunchUrl&&A.getLaunchUrl().then(r=>r&&r.url&&handleUrl(r.url)).catch(()=>{});
})();
})();
