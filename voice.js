/* Voice online Allwapoly: WebRTC (suara langsung antar pemain).
   Sinyal lewat Supabase Realtime Broadcast + Presence (tanpa tabel baru).
   TURN: Cloudflare (fallback STUN Google). VAD + Opus 24 kbps untuk hemat kuota. */
const CF_TURN_TOKEN_ID = "5e47a8c5f504bc4b5bb80797e175ef62";
const CF_API_TOKEN = "f00051e007033cf2381835e48fcefc32e1d07d3c45e36fbf222640f89c23c59a";
(()=>{
const $$=id=>document.getElementById(id);
const E=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
let ch=null,ms=null,vs=null,me=null,joined=false,muted=false,actx=null,VOL=1,vadT=0,tk=0;
try{const v=parseFloat(localStorage.getItem('aw_vvol'));if(v>=0&&v<=1)VOL=v}catch(e){}
const peers={},AN={},spk={},early={},rdy={};
/* ---- ICE: Cloudflare TURN (cache memori) + fallback STUN ---- */
let ice=null,iceT=0,ip=null;
const FB=()=>[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}].concat(window.AW_TURN||[]);
const ICE=()=>({iceServers:ice||FB(),bundlePolicy:'max-bundle'});
function getIce(){
  if(ice&&Date.now()<iceT)return Promise.resolve(ice);
  if(ip)return ip;
  ip=(async()=>{let ok=0;
    try{
      if(CF_TURN_TOKEN_ID.indexOf('ISI_')===0||CF_API_TOKEN.indexOf('ISI_')===0)throw 0;
      const ac=new AbortController(),to=setTimeout(()=>ac.abort(),5000);
      const r=await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/'+CF_TURN_TOKEN_ID+'/credentials/generate-ice-servers',
        {method:'POST',headers:{'Authorization':'Bearer '+CF_API_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({ttl:86400}),signal:ac.signal});
      clearTimeout(to);if(!r.ok)throw 0;
      const j=await r.json();let a=j.iceServers;if(a&&!Array.isArray(a))a=[a];
      a=(a||[]).map(s=>({...s,urls:[].concat(s.urls).filter(u=>!/:53(\?|$)/.test(u))})).filter(s=>s.urls.length);
      if(!a.length)throw 0;ice=a;iceT=Date.now()+72e6;ok=1;
    }catch(e){}
    if(!ok){ice=FB();iceT=Date.now()+6e4}
    return ice})().finally(()=>{ip=null});
  return ip}
/* info ruang: Monopoli (ONL.info) atau Ludo/Ular Tangga online (OGX.info) */
const INFO=()=>{const a=window.ONL&&ONL.info&&ONL.info();if(a)return a;try{return (window.OGX&&OGX.info&&OGX.info())||null}catch(e){return null}};
const OGM=()=>!(window.ONL&&ONL.info&&ONL.info())&&!!INFO();
const DK=()=>{try{return (window.OGX&&OGX.dock&&OGX.dock())||null}catch(e){return null}};   /* dock milik game (Walliard): voice menempel di bawah meja */
const SBC=()=>(window.ONL&&ONL.sb&&ONL.sb())||(window.OGX&&OGX.sb&&OGX.sb())||null;
const say=t=>{try{if(typeof showErr==='function')return showErr(t)}catch(e){}alert(t)};
const send=(to,type,data,rs)=>{try{ch&&ch.send({type:'broadcast',event:'sig',payload:{from:me.cid,to,type,data,rs:rs?1:0}})}catch(e){}};
const playA=a=>{try{const p=a.play();p&&p.catch&&p.catch(()=>{})}catch(e){}};
/* ---- SDP: batasi Opus 24 kbps (+FEC, DTX) ---- */
function tune(s){const m=/a=rtpmap:(\d+) opus\/48000/i.exec(s);if(!m)return s;
  const pt=m[1],re=new RegExp('a=fmtp:'+pt+' ([^\\r\\n]*)'),add='maxaveragebitrate=24000;useinbandfec=1;usedtx=1';
  if(re.test(s))return s.replace(re,(x,p)=>{const k=p.replace(/;?(maxaveragebitrate|useinbandfec|usedtx)=\d+/g,'').replace(/^;|;$/g,'');return 'a=fmtp:'+pt+' '+(k?k+';':'')+add});
  return s.replace(m[0],m[0]+'\r\na=fmtp:'+pt+' '+add)}
function cap(pc){pc.getSenders().forEach(s=>{try{const p=s.getParameters();if(!p.encodings||!p.encodings.length)p.encodings=[{}];
  p.encodings[0].maxBitrate=24000;s.setParameters(p).catch(()=>{})}catch(e){}})}
/* ---- meter + VAD ---- */
function meter(stream,id){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();
  const an=actx.createAnalyser();an.fftSize=256;actx.createMediaStreamSource(stream).connect(an);AN[id]=an}catch(e){}}
const buf=new Uint8Array(256);
setInterval(()=>{let chg=0;const T=Date.now(),live=actx&&actx.state==='running';
  Object.keys(AN).forEach(id=>{AN[id].getByteTimeDomainData(buf);let s=0;for(let i=0;i<256;i++)s+=((buf[i]-128)/128)**2;
    const loud=Math.sqrt(s/256)>.05;let on=loud;
    if(id==='me'){if(loud)vadT=T;
      if(ms){const en=!muted&&(!live||T-vadT<1500);ms.getAudioTracks().forEach(t=>{if(t.enabled!==en)t.enabled=en})}
      on=loud&&!muted}
    if(spk[id]!==on){spk[id]=on;chg=1}});
  if(chg)ui()},80);
function vol(P,stream){const a=P.a;a.volume=.5;const nat=a.volume===.5;a.volume=VOL;
  if(!nat){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume();
    const s=actx.createMediaStreamSource(stream),g=actx.createGain();g.gain.value=VOL;s.connect(g);g.connect(actx.destination);P.g=g;a.muted=true}catch(e){a.muted=false}}}
function applyVol(){Object.keys(peers).forEach(id=>{const P=peers[id];if(P.g)P.g.gain.value=VOL;else if(P.a)P.a.volume=VOL})}
function drop(id){const P=peers[id];if(!P)return;clearTimeout(P.ft);clearTimeout(P.rt);try{P.pc.close()}catch(e){}
  if(P.a)P.a.remove();delete peers[id];delete AN[id];delete spk[id]}
/* ---- handshake ---- */
async function setRem(P,d){await P.pc.setRemoteDescription({type:d.type,sdp:tune(d.sdp)});P.rd=1;
  const q=P.q.splice(0);for(const c of q){try{await P.pc.addIceCandidate(c)}catch(e){}}}
async function offer(id,P,rs){const pc=P.pc;
  if(rs){if(pc.signalingState!=='stable')return;P.rd=0;try{pc.restartIce&&pc.restartIce()}catch(e){}}
  const o=await pc.createOffer(rs?{iceRestart:true}:undefined);
  await pc.setLocalDescription({type:o.type,sdp:tune(o.sdp)});send(id,'offer',pc.localDescription,rs)}
async function ans(id,P,rs){const pc=P.pc,a=await pc.createAnswer();
  await pc.setLocalDescription({type:a.type,sdp:tune(a.sdp)});send(id,'answer',pc.localDescription,rs)}
function reco(id,P){P.rs=(P.rs||0)+1;if(P.rs>4)return retry(id);
  if(P.init)offer(id,P,true).catch(()=>{});else send(id,'rst',1)}
async function mk(id,init){if(!ms)return;
  const pc=new RTCPeerConnection(ICE()),P=peers[id]={pc,st:'',t:Date.now(),init,q:early[id]||[],rd:0,oq:[],rs:0};delete early[id];
  ms.getTracks().forEach(t=>pc.addTrack(t,ms));cap(pc);
  pc.ontrack=e=>{if(P.a)return;const st=e.streams[0]||new MediaStream([e.track]);
    const a=document.createElement('audio');a.autoplay=true;a.playsInline=true;a.setAttribute('playsinline','');
    a.srcObject=st;a.style.display='none';document.body.appendChild(a);P.a=a;playA(a);meter(st,id);vol(P,st)};
  pc.onicecandidate=e=>{if(!e.candidate||peers[id]!==P)return;P.oq.push(e.candidate.toJSON?e.candidate.toJSON():e.candidate);
    if(!P.ft)P.ft=setTimeout(()=>{P.ft=0;if(peers[id]===P&&P.oq.length)send(id,'cand',P.oq.splice(0))},200)};
  pc.onconnectionstatechange=()=>{P.st=pc.connectionState;P.t=Date.now();ui()};
  pc.oniceconnectionstatechange=()=>{const s=pc.iceConnectionState;
    if(s==='connected'||s==='completed'){clearTimeout(P.rt);P.rt=0;P.rs=0}
    else if((s==='failed'||s==='disconnected')&&!P.rt)P.rt=setTimeout(()=>{P.rt=0;if(peers[id]!==P)return;
      const x=pc.iceConnectionState;if(x==='failed'||x==='disconnected')reco(id,P)},s==='failed'?0:2500)};
  if(init)await offer(id,P,false);
  return pc}
function go(id){if(joined&&me&&rdy[id]&&!peers[id]&&me.cid<id)mk(id,true).catch(()=>drop(id))}
async function onSig(m){if(!joined||!m||m.from===me.cid||(m.to!==me.cid&&m.to!=='*'))return;const f=m.from;
  try{
    if(m.type==='VOICE_READY'){rdy[f]=1;if(m.data!=='ack')send(f,'VOICE_READY','ack');go(f)}
    else if(m.type==='offer'){rdy[f]=1;let P=peers[f];
      if(m.rs&&P&&!P.init&&P.pc.signalingState==='stable')P.rd=0;
      else{drop(f);await mk(f,false);P=peers[f]}
      if(!P)return;await setRem(P,m.data);await ans(f,P,m.rs)}
    else if(m.type==='answer'){const P=peers[f];if(P&&P.pc.signalingState==='have-local-offer')await setRem(P,m.data)}
    else if(m.type==='cand'){const P=peers[f],l=[].concat(m.data||[]);
      if(!P){const e=early[f]=early[f]||[];if(e.length<50)e.push(...l)}
      else if(P.rd)l.forEach(c=>P.pc.addIceCandidate(c).catch(()=>{}));
      else P.q.push(...l)}
    else if(m.type==='req'){rdy[f]=1;if(me.cid<f){drop(f);await mk(f,true)}}
    else if(m.type==='rst'){const P=peers[f];if(P&&P.init)offer(f,P,true).catch(()=>{})}
  }catch(e){console.warn('voice',e)}}
/* percobaan ulang penuh: bangun ulang koneksi (yg ber-cid kecil menawar) */
function retry(id){if(!joined||!me||!ch)return;getIce();drop(id);
  if(me.cid<id)mk(id,true).catch(()=>drop(id));else send(id,'req',1)}
/* buka kunci audio iOS/Safari/WebView APK: lanjutkan AudioContext & putar ulang audio yg tertahan */
['pointerdown','touchend','click'].forEach(ev=>document.addEventListener(ev,()=>{
  try{actx&&actx.state!=='running'&&actx.resume()}catch(e){}
  Object.keys(peers).forEach(id=>{const A=peers[id].a;if(A&&A.paused)playA(A)})},{passive:true}));
function sync(){if(!ch||!me)return;const st=ch.presenceState();me.names={};
  Object.keys(st).forEach(id=>{me.names[id]=(st[id][0]||{}).name||'Pemain'});
  Object.keys(peers).forEach(id=>{if(!st[id])drop(id)});
  Object.keys(rdy).forEach(id=>{if(!st[id]){delete rdy[id];delete early[id]}});
  Object.keys(st).forEach(id=>{if(id!==me.cid)go(id)});
  ui()}
async function join(){const inf=INFO();if(!inf||!SBC()||joined)return;
  if(!navigator.mediaDevices||!window.RTCPeerConnection)return say('Browser ini belum mendukung voice.');
  if(!window.isSecureContext)return say('Voice butuh alamat https.');
  try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume()}catch(e){}   /* harus di dalam ketukan pengguna (iOS) */
  const icep=getIce();
  try{ms=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})}
  catch(e){const n=e&&e.name;
    return say(n==='NotFoundError'||n==='OverconstrainedError'?'Mikrofon tidak ditemukan di perangkat ini.':
      n==='NotReadableError'?'Mikrofon sedang dipakai aplikasi lain. Tutup aplikasi itu lalu coba lagi.':
      'Izin mikrofon ditolak. Aktifkan izin mikrofon (di pengaturan browser/aplikasi) lalu coba lagi.')}
  await icep;
  me={cid:inf.cid,name:inf.name||'Pemain',code:inf.code,names:{}};joined=true;muted=false;vadT=Date.now();
  try{vs=new MediaStream(ms.getAudioTracks().map(t=>t.clone()));meter(vs,'me')}catch(e){}   /* klon utk VAD: tetap mendengar walau track kirim dimatikan */
  ch=SBC().channel('voice-'+inf.code,{config:{broadcast:{self:false},presence:{key:inf.cid}}});
  ch.on('broadcast',{event:'sig'},({payload})=>onSig(payload)).on('presence',{event:'sync'},sync)
    .subscribe(s=>{if(s==='SUBSCRIBED')Promise.resolve(ch.track({name:me.name})).then(()=>send('*','VOICE_READY'))});
  try{actx&&actx.resume()}catch(e){}ui()}
function leave(){joined=false;Object.keys(peers).forEach(drop);
  try{ms&&ms.getTracks().forEach(t=>t.stop())}catch(e){}ms=null;
  try{vs&&vs.getTracks().forEach(t=>t.stop())}catch(e){}vs=null;
  try{ch&&SBC()&&SBC().removeChannel(ch)}catch(e){}ch=null;
  Object.keys(rdy).forEach(k=>delete rdy[k]);Object.keys(early).forEach(k=>delete early[k]);
  delete AN.me;delete spk.me;ui()}
function css(){const s=document.createElement('style');s.textContent=`#xr{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start}
#vc{display:flex;flex-direction:column;gap:6px;min-width:210px;flex:1}#vc[hidden]{display:none}
#vc.fx{position:fixed;left:8px;bottom:64px;z-index:60;flex:none}
#vc .vb,#vc .vr{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#vc .vr input{flex:1;min-width:90px}
#vc button{padding:10px 14px;border-radius:12px;font-size:15px;font-weight:700;background:#1d6b3a;color:#fff;border:0}
#vc.fx.og{left:8px;right:auto;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:100001;flex:none;min-width:0;max-width:min(210px,calc(100vw - 80px))}
#vc.og button{padding:8px 10px;font-size:14px;border:2px solid #3b2314;box-shadow:0 3px 0 #3b2314}
#vc.og .vl{font-size:12px;max-height:22vh;overflow:auto}
#vc .vl{display:flex;flex-direction:column;gap:2px;background:#000a;color:#fff;border-radius:12px;padding:6px 10px;font-size:13px}
#vc.dk{position:static;flex:1;min-width:0;max-width:none;flex-direction:row;align-items:center;gap:6px}
#vc.dk .vb{flex-wrap:nowrap;flex:none}
#vc.dk button{padding:7px 10px;font-size:14px;border-radius:12px;border:2px solid #0b3a1d;box-shadow:0 3px 0 #0b3a1d;white-space:nowrap}
#vc.dk .vb .tx,#vc.dk .vr .vt{display:none}
#vc.dk .vr{flex:none;flex-wrap:nowrap;gap:3px;font-size:14px}
#vc.dk .vr input{width:56px;min-width:0;flex:none}
#vc.dk .vl{flex:1;min-width:0;flex-direction:row;align-items:center;gap:10px;overflow-x:auto;white-space:nowrap;padding:5px 10px;font-size:12px;max-height:none;scrollbar-width:none}
#vc.dk .vl::-webkit-scrollbar{display:none}
#vc.dk .vl>div{flex:none}`;document.head.appendChild(s)}
function place(){const c=$$('vc'),x=$$('xt');if(!c)return;const dk=DK();
  if(OGM()&&dk&&dk.v){c.classList.remove('fx','og');c.classList.add('dk');c.dataset.p='0';if(c.parentNode!==dk.v)dk.v.appendChild(c);return}   /* Walliard: di baris dock, tidak menutupi meja */
  c.classList.remove('dk');
  if(OGM()){c.classList.add('fx','og');c.dataset.p='0';if(c.parentNode!==document.body)document.body.appendChild(c);return}   /* Ludo / Ular Tangga: melayang di kiri-bawah layar */
  c.classList.remove('og');
  if(x&&x.parentNode){let w=$$('xr');if(!w){w=document.createElement('div');w.id='xr';x.parentNode.insertBefore(w,x);w.appendChild(x)}
    w.appendChild(c);c.classList.remove('fx');c.dataset.p='1'}
  else{c.classList.add('fx');document.body.appendChild(c)}}
function lst(){const e=$$('vlst');if(!e||!me)return;const ids=Object.keys(me.names||{});
  e.innerHTML=ids.map(id=>{const own=id===me.cid,on=spk[own?'me':id],P=peers[id],st=P?P.st:'';
    const ic=own?(muted?'🔇':(on?'🟢':'⚪')):(st==='connected'?(on?'🟢':'⚪'):(st==='failed'?'⚠️':'⏳'));
    const lb=own?'':(st==='connected'?' · tersambung':(st==='failed'?' · gagal tersambung':' · menyambung…'));
    return `<div>${ic} ${E(me.names[id])}${lb}</div>`}).join('')+(ids.length>1?'':'<div>⏳ Menunggu pemain lain menekan 🎤 Voice…</div>')}
function ui(){const inf=INFO();let c=$$('vc');
  if(!c){c=document.createElement('div');c.id='vc';document.body.appendChild(c);css();place()}
  c.hidden=!inf;if(!inf){c.dataset.sig='';return}
  const sig=(joined?1:0)+'|'+(muted?1:0);
  if(c.dataset.sig!==sig){c.dataset.sig=sig;
    c.innerHTML=`<div class="vb"><button data-v="j" aria-label="${joined?'Keluar voice':'Mulai voice'}">${joined?'🎧<span class="tx"> Keluar Voice</span>':'🎤 Voice'}</button>${joined?`<button data-v="m" aria-label="Bisukan mikrofon">${muted?'🔇':'🎙️'}<span class="tx"> ${muted?'Bisu':'Aktif'}</span></button>`:''}</div>`+
      (joined?`<label class="vr">🔊<span class="vt"> Volume</span><input type="range" id="vv" min="0" max="100" value="${Math.round(VOL*100)}" aria-label="Volume suara pemain"></label><div class="vl" id="vlst"></div>`:'')}
  lst()}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='vv'){VOL=e.target.value/100;try{localStorage.setItem('aw_vvol',VOL)}catch(x){}applyVol()}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-v]');if(!b)return;
  if(b.dataset.v==='j')joined?leave():join();
  else if(b.dataset.v==='m'&&ms){muted=!muted;vadT=Date.now();ms.getAudioTracks().forEach(t=>t.enabled=!muted);ui()}});
setInterval(()=>{const inf=INFO();
  if(joined&&(!inf||(me&&inf.code!==me.code)))leave();
  if(joined){tk++;
    Object.keys(peers).forEach(id=>{const P=peers[id];if(!P)return;
      if(P.a&&P.a.paused)playA(P.a);
      if(P.st==='connected'){P.t=Date.now();return}
      if(Date.now()-P.t>(P.st==='failed'?8000:15000))retry(id)});
    if(tk%3===0&&me&&me.names)Object.keys(me.names).forEach(id=>{if(id!==me.cid&&!rdy[id])send(id,'VOICE_READY')})}
  const c=$$('vc'),dk=DK(),md=OGM()?(dk&&dk.v?'d':'o'):'m';if(c&&c.dataset.m!==md){c.dataset.m=md;place()}else if(c&&md==='d'&&c.parentNode!==dk.v)place();else if(c&&md==='m'&&c.dataset.p!=='1'&&$$('xt'))place();if(!c||c.hidden===!!inf)ui()},1000);
})();
