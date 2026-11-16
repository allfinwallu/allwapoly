/* Voice online Allwapoly: WebRTC (suara langsung antar pemain).
   Sinyal lewat Supabase Realtime Broadcast + Presence (tanpa tabel baru). */
(()=>{
const $$=id=>document.getElementById(id);
const E=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
let ch=null,ms=null,me=null,joined=false,muted=false,actx=null;
const peers={},AN={},spk={};
const ICE=()=>({iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}].concat(window.AW_TURN||[])});
const say=t=>{try{if(typeof showErr==='function')return showErr(t)}catch(e){}alert(t)};
const send=(to,type,data)=>{try{ch&&ch.send({type:'broadcast',event:'sig',payload:{from:me.cid,to,type,data}})}catch(e){}};
const waitIce=pc=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();
  const f=()=>{if(pc.iceGatheringState==='complete'){pc.removeEventListener('icegatheringstatechange',f);r()}};
  pc.addEventListener('icegatheringstatechange',f);setTimeout(r,3000)});
function meter(stream,id){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();
  const an=actx.createAnalyser();an.fftSize=256;actx.createMediaStreamSource(stream).connect(an);AN[id]=an}catch(e){}}
setInterval(()=>{let chg=0;const b=new Uint8Array(128);
  Object.keys(AN).forEach(id=>{AN[id].getByteTimeDomainData(b);let s=0;for(const v of b)s+=((v-128)/128)**2;
    const on=Math.sqrt(s/128)>.05&&!(id==='me'&&muted);if(spk[id]!==on){spk[id]=on;chg=1}});
  if(chg)ui()},200);
function drop(id){const P=peers[id];if(!P)return;try{P.pc.close()}catch(e){}if(P.a)P.a.remove();delete peers[id];delete AN[id];delete spk[id]}
async function mk(id,init){
  const pc=new RTCPeerConnection(ICE()),P=peers[id]={pc,st:''};
  ms.getTracks().forEach(t=>pc.addTrack(t,ms));
  pc.ontrack=e=>{if(P.a)return;const a=document.createElement('audio');a.autoplay=true;a.playsInline=true;
    a.srcObject=e.streams[0];a.style.display='none';document.body.appendChild(a);a.play().catch(()=>{});P.a=a;meter(e.streams[0],id)};
  pc.onconnectionstatechange=()=>{P.st=pc.connectionState;ui()};
  if(init){await pc.setLocalDescription(await pc.createOffer());await waitIce(pc);send(id,'offer',pc.localDescription)}
  return pc}
async function onSig(m){if(!joined||!m||m.to!==me.cid)return;
  try{
    if(m.type==='offer'){drop(m.from);const pc=await mk(m.from,false);await pc.setRemoteDescription(m.data);
      await pc.setLocalDescription(await pc.createAnswer());await waitIce(pc);send(m.from,'answer',pc.localDescription)}
    else if(m.type==='answer'){const P=peers[m.from];if(P&&P.pc.signalingState==='have-local-offer')await P.pc.setRemoteDescription(m.data)}
  }catch(e){console.warn('voice',e)}}
function sync(){if(!ch||!me)return;const st=ch.presenceState();me.names={};
  Object.keys(st).forEach(id=>{me.names[id]=(st[id][0]||{}).name||'Pemain'});
  Object.keys(peers).forEach(id=>{if(!st[id])drop(id)});
  Object.keys(st).forEach(id=>{if(id!==me.cid&&!peers[id]&&me.cid<id)mk(id,true).catch(()=>drop(id))});
  ui()}
async function join(){const inf=window.ONL&&ONL.info&&ONL.info();if(!inf||!ONL.sb())return;
  if(!navigator.mediaDevices||!window.RTCPeerConnection)return say('Browser ini belum mendukung voice.');
  if(!window.isSecureContext)return say('Voice butuh alamat https.');
  try{ms=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})}
  catch(e){return say('Izin mikrofon ditolak atau mikrofon tidak ditemukan. Aktifkan izin mikrofon lalu coba lagi.')}
  me={cid:inf.cid,name:inf.name||'Pemain',code:inf.code,names:{}};joined=true;muted=false;
  ch=ONL.sb().channel('voice-'+inf.code,{config:{broadcast:{self:false},presence:{key:inf.cid}}});
  ch.on('broadcast',{event:'sig'},({payload})=>onSig(payload)).on('presence',{event:'sync'},sync)
    .subscribe(s=>{if(s==='SUBSCRIBED')ch.track({name:me.name})});
  meter(ms,'me');ui()}
function leave(){joined=false;Object.keys(peers).forEach(drop);
  try{ms&&ms.getTracks().forEach(t=>t.stop())}catch(e){}ms=null;
  try{ch&&ONL.sb().removeChannel(ch)}catch(e){}ch=null;delete AN.me;delete spk.me;ui()}
function css(){const s=document.createElement('style');s.textContent=`#vc{position:fixed;left:8px;bottom:calc(64px + env(safe-area-inset-bottom,0px));z-index:60;display:flex;flex-wrap:wrap;gap:6px;align-items:center;max-width:calc(100vw - 16px)}
#vc[hidden]{display:none}#vc button{padding:8px 12px;border-radius:20px;font-size:14px}
#vc .vl{display:flex;flex-wrap:wrap;gap:8px;background:#000b;color:#fff;border-radius:14px;padding:5px 10px;font-size:12px}`;document.head.appendChild(s)}
function ui(){const inf=window.ONL&&ONL.info&&ONL.info();let c=$$('vc');
  if(!c){c=document.createElement('div');c.id='vc';document.body.appendChild(c);css()}
  c.hidden=!inf;if(!inf)return;
  let h=`<button data-v="j">${joined?'🎧 Keluar Voice':'🎤 Voice'}</button>`;
  if(joined&&me){h+=`<button data-v="m">${muted?'🔇 Bisu':'🎙️ Aktif'}</button><div class="vl">`+
    Object.keys(me.names||{}).map(id=>{const own=id===me.cid,on=spk[own?'me':id],bad=!own&&peers[id]&&peers[id].st==='failed';
      return `<span>${on?'🟢':'⚪'} ${E(me.names[id])}${own&&muted?' 🔇':''}${bad?' ⚠️':''}</span>`}).join('')+'</div>'}
  c.innerHTML=h}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-v]');if(!b)return;
  if(b.dataset.v==='j')joined?leave():join();
  else if(b.dataset.v==='m'&&ms){muted=!muted;ms.getAudioTracks().forEach(t=>t.enabled=!muted);ui()}});
setInterval(()=>{const inf=window.ONL&&ONL.info&&ONL.info();
  if(joined&&(!inf||(me&&inf.code!==me.code)))leave();
  const c=$$('vc');if(!c||c.hidden===!!inf)ui()},1000);
})();
