/* Voice online Allwapoly: WebRTC (suara langsung antar pemain).
   Sinyal lewat Supabase Realtime Broadcast + Presence (tanpa tabel baru). */
(()=>{
const $$=id=>document.getElementById(id);
const E=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
let ch=null,ms=null,me=null,joined=false,muted=false,actx=null,VOL=1;
try{const v=parseFloat(localStorage.getItem('aw_vvol'));if(v>=0&&v<=1)VOL=v}catch(e){}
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
function vol(P,stream){const a=P.a;a.volume=.5;const nat=a.volume===.5;a.volume=VOL;
  if(!nat){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume();
    const s=actx.createMediaStreamSource(stream),g=actx.createGain();g.gain.value=VOL;s.connect(g);g.connect(actx.destination);P.g=g;a.muted=true}catch(e){a.muted=false}}}
function applyVol(){Object.keys(peers).forEach(id=>{const P=peers[id];if(P.g)P.g.gain.value=VOL;else if(P.a)P.a.volume=VOL})}
function drop(id){const P=peers[id];if(!P)return;try{P.pc.close()}catch(e){}if(P.a)P.a.remove();delete peers[id];delete AN[id];delete spk[id]}
async function mk(id,init){
  const pc=new RTCPeerConnection(ICE()),P=peers[id]={pc,st:'',t:Date.now()};
  ms.getTracks().forEach(t=>pc.addTrack(t,ms));
  pc.ontrack=e=>{if(P.a)return;const a=document.createElement('audio');a.autoplay=true;a.playsInline=true;
    a.srcObject=e.streams[0];a.style.display='none';document.body.appendChild(a);a.play().catch(()=>{});P.a=a;meter(e.streams[0],id);vol(P,e.streams[0])};
  pc.onconnectionstatechange=()=>{P.st=pc.connectionState;ui()};
  if(init){await pc.setLocalDescription(await pc.createOffer());await waitIce(pc);send(id,'offer',pc.localDescription)}
  return pc}
async function onSig(m){if(!joined||!m||m.to!==me.cid)return;
  try{
    if(m.type==='offer'){drop(m.from);const pc=await mk(m.from,false);await pc.setRemoteDescription(m.data);
      await pc.setLocalDescription(await pc.createAnswer());await waitIce(pc);send(m.from,'answer',pc.localDescription)}
    else if(m.type==='req'){if(me.cid<m.from){drop(m.from);await mk(m.from,true)}}
    else if(m.type==='answer'){const P=peers[m.from];if(P&&P.pc.signalingState==='have-local-offer')await P.pc.setRemoteDescription(m.data)}
  }catch(e){console.warn('voice',e)}}
/* percobaan ulang: sinyal hilang / koneksi gagal -> bangun ulang (yg ber-cid kecil menawar) */
function retry(id){if(!joined||!me||!ch)return;drop(id);
  if(me.cid<id)mk(id,true).catch(()=>drop(id));else send(id,'req',1)}
/* buka kunci audio iOS/Safari: lanjutkan AudioContext & putar ulang audio yg tertahan */
['pointerdown','touchend','click'].forEach(ev=>document.addEventListener(ev,()=>{
  try{actx&&actx.state!=='running'&&actx.resume()}catch(e){}
  Object.keys(peers).forEach(id=>{const A=peers[id].a;if(A&&A.paused)A.play().catch(()=>{})})},{passive:true}));
function sync(){if(!ch||!me)return;const st=ch.presenceState();me.names={};
  Object.keys(st).forEach(id=>{me.names[id]=(st[id][0]||{}).name||'Pemain'});
  Object.keys(peers).forEach(id=>{if(!st[id])drop(id)});
  Object.keys(st).forEach(id=>{if(id!==me.cid&&!peers[id]&&me.cid<id)mk(id,true).catch(()=>drop(id))});
  ui()}
async function join(){const inf=window.ONL&&ONL.info&&ONL.info();if(!inf||!ONL.sb())return;
  if(!navigator.mediaDevices||!window.RTCPeerConnection)return say('Browser ini belum mendukung voice.');
  if(!window.isSecureContext)return say('Voice butuh alamat https.');
  try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume()}catch(e){}   /* harus di dalam ketukan pengguna (iOS) */
  try{ms=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})}
  catch(e){return say('Izin mikrofon ditolak atau mikrofon tidak ditemukan. Aktifkan izin mikrofon lalu coba lagi.')}
  me={cid:inf.cid,name:inf.name||'Pemain',code:inf.code,names:{}};joined=true;muted=false;
  ch=ONL.sb().channel('voice-'+inf.code,{config:{broadcast:{self:false},presence:{key:inf.cid}}});
  ch.on('broadcast',{event:'sig'},({payload})=>onSig(payload)).on('presence',{event:'sync'},sync)
    .subscribe(s=>{if(s==='SUBSCRIBED')ch.track({name:me.name})});
  meter(ms,'me');try{actx&&actx.resume()}catch(e){}ui()}
function leave(){joined=false;Object.keys(peers).forEach(drop);
  try{ms&&ms.getTracks().forEach(t=>t.stop())}catch(e){}ms=null;
  try{ch&&ONL.sb().removeChannel(ch)}catch(e){}ch=null;delete AN.me;delete spk.me;ui()}
function css(){const s=document.createElement('style');s.textContent=`#xr{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start}
#vc{display:flex;flex-direction:column;gap:6px;min-width:210px;flex:1}#vc[hidden]{display:none}
#vc.fx{position:fixed;left:8px;bottom:64px;z-index:60;flex:none}
#vc .vb,#vc .vr{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#vc .vr input{flex:1;min-width:90px}
#vc button{padding:10px 14px;border-radius:12px;font-size:15px;font-weight:700;background:#1d6b3a;color:#fff;border:0}
#vc .vl{display:flex;flex-direction:column;gap:2px;background:#000a;color:#fff;border-radius:12px;padding:6px 10px;font-size:13px}`;document.head.appendChild(s)}
function place(){const c=$$('vc'),x=$$('xt');if(!c)return;
  if(x&&x.parentNode){let w=$$('xr');if(!w){w=document.createElement('div');w.id='xr';x.parentNode.insertBefore(w,x);w.appendChild(x)}
    w.appendChild(c);c.classList.remove('fx');c.dataset.p='1'}
  else{c.classList.add('fx');document.body.appendChild(c)}}
function lst(){const e=$$('vlst');if(!e||!me)return;const ids=Object.keys(me.names||{});
  e.innerHTML=ids.map(id=>{const own=id===me.cid,on=spk[own?'me':id],P=peers[id],st=P?P.st:'';
    const ic=own?(muted?'🔇':(on?'🟢':'⚪')):(st==='connected'?(on?'🟢':'⚪'):(st==='failed'?'⚠️':'⏳'));
    const lb=own?'':(st==='connected'?' · tersambung':(st==='failed'?' · gagal tersambung':' · menyambung…'));
    return `<div>${ic} ${E(me.names[id])}${lb}</div>`}).join('')+(ids.length>1?'':'<div>⏳ Menunggu pemain lain menekan 🎤 Voice…</div>')}
function ui(){const inf=window.ONL&&ONL.info&&ONL.info();let c=$$('vc');
  if(!c){c=document.createElement('div');c.id='vc';document.body.appendChild(c);css();place()}
  c.hidden=!inf;if(!inf){c.dataset.sig='';return}
  const sig=(joined?1:0)+'|'+(muted?1:0);
  if(c.dataset.sig!==sig){c.dataset.sig=sig;
    c.innerHTML=`<div class="vb"><button data-v="j">${joined?'🎧 Keluar Voice':'🎤 Voice'}</button>${joined?`<button data-v="m">${muted?'🔇 Bisu':'🎙️ Aktif'}</button>`:''}</div>`+
      (joined?`<label class="vr">🔊 Volume<input type="range" id="vv" min="0" max="100" value="${Math.round(VOL*100)}" aria-label="Volume suara pemain"></label><div class="vl" id="vlst"></div>`:'')}
  lst()}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='vv'){VOL=e.target.value/100;try{localStorage.setItem('aw_vvol',VOL)}catch(x){}applyVol()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-v]');if(!b)return;
  if(b.dataset.v==='j')joined?leave():join();
  else if(b.dataset.v==='m'&&ms){muted=!muted;ms.getAudioTracks().forEach(t=>t.enabled=!muted);ui()}});
setInterval(()=>{const inf=window.ONL&&ONL.info&&ONL.info();
  if(joined&&(!inf||(me&&inf.code!==me.code)))leave();
  if(joined)Object.keys(peers).forEach(id=>{const P=peers[id];if(!P)return;if(P.st==='connected'){P.t=Date.now();return}
    if(Date.now()-P.t>(P.st==='failed'?1500:12000))retry(id)});
  const c=$$('vc');if(c&&c.dataset.p!=='1'&&$$('xt'))place();if(!c||c.hidden===!!inf)ui()},1000);
})();
