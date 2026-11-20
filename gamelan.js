/* Allwapoly - musik gamelan latar bersama (menu utama, Monopoli, WAUNO, Ludo) + daftar tema musik.
   Cara kerja: satu putaran gamelan dirender SEKALI lewat OfflineAudioContext (tanpa izin gesture), dijadikan file WAV di memori,
   lalu diputar dengan elemen <audio> loop. Jadi aturan autoplay-nya sama dengan lagu mp3 biasa (aman di Chrome Android & Safari).
   API: GML.start(force) GML.stop() GML.toggle() GML.vol(v,tc) GML.muted() GML.label() GML.state()
        GML.themes() GML.theme() GML.setTheme(id)  |  bisu disimpan di 'aw_gml', tema di 'aw_mth' */
(()=>{
if(window.GML)return;
const SC=[293.66,329.63,369.99,440,493.88,587.33,659.25,739.99];
const MEL=[0,2,4,2,3,2,1,-1,0,2,4,5,4,3,2,-1,5,4,3,2,4,3,1,-1,0,1,2,4,3,2,0,-1];
const BAS=[146.83,110,123.47,110];
const STEP=.34,N=MEL.length,LEN=N*STEP,SR=44100,PEAK=.55,BASE=.35;
let MUTE=false,WANT=0,EL=null,BUILD=null,VOLV=BASE,VT=0;
/* daftar tema musik: tambah tema baru cukup dengan menambah baris di sini (lalu tangani id-nya di index.html) */
const THEMES=[{id:'gamelan',n:'Gamelan',e:'🥁'},{id:'klasik',n:'Klasik',e:'🎲'}];
let TH='gamelan';try{const t=localStorage.getItem('aw_mth');if(THEMES.some(x=>x.id===t))TH=t}catch(e){}
try{const v=localStorage.getItem('aw_gml');MUTE=(v==null?localStorage.getItem('aw_unom'):v)==='1'}catch(e){}

/* ---- sintesis (dipakai saat render offline) ---- */
function tn(c,d,f,t,du,ty,v){const o=c.createOscillator(),g=c.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);
g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+du);o.connect(g);g.connect(d);o.start(t);o.stop(t+du+.05)}
function bell(c,d,f,t,v){tn(c,d,f,t,1.1,'sine',v);tn(c,d,f*2.76,t,.4,'sine',v*.25);tn(c,d,f*.5,t,.9,'triangle',v*.4)}
function step(c,d,i,t){const m=MEL[i%N];if(m>=0)bell(c,d,SC[m],t,.5);
if(i%8===0){tn(c,d,BAS[(i/8|0)%4],t,1.6,'triangle',.7);if(i%16===0)tn(c,d,73.42,t,2.4,'sine',.8)}
if(i%4===2)tn(c,d,SC[(i/4|0)%3]*2,t,.25,'sine',.12)}
function wav(f,sr){const n=f.length,b=new ArrayBuffer(44+n*2),v=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,f[i]))*32767,true);return new Blob([b],{type:'audio/wav'})}
function render(){return new Promise((res,rej)=>{try{const OC=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!OC)return rej(new Error('no offline'));
const oc=new OC(1,Math.ceil(SR*(LEN+3)),SR),g=oc.createGain();g.connect(oc.destination);
for(let i=0;i<N;i++)step(oc,g,i,i*STEP+.02);
const done=b=>{try{const s=b.getChannelData(0),L=Math.round(SR*LEN),o=new Float32Array(L);
for(let i=0;i<s.length;i++)o[i%L]+=s[i];/* ekor nada terakhir dilipat ke awal supaya loop mulus */
let pk=0;for(let i=0;i<L;i++){const a=Math.abs(o[i]);if(a>pk)pk=a}const k=pk>0?PEAK/pk:1;for(let i=0;i<L;i++)o[i]*=k;
res(wav(o,SR))}catch(e){rej(e)}};
const p=oc.startRendering();if(p&&p.then)p.then(done,rej);else oc.oncomplete=ev=>done(ev.renderedBuffer)}catch(e){rej(e)}})}

/* ---- pemutar ---- */
const apply=()=>{if(EL){try{EL.volume=Math.max(0,Math.min(1,VOLV/BASE))}catch(e){}}};
function build(){if(BUILD)return BUILD;
BUILD=render().then(b=>{EL=new Audio(URL.createObjectURL(b));EL.loop=true;EL.preload='auto';apply();return EL}).catch(()=>{BUILD=null;return null});return BUILD}
const play=()=>{if(!EL||MUTE||!WANT||document.hidden)return;try{const r=EL.play();if(r&&r.catch)r.catch(()=>{})}catch(e){}};
function start(force){WANT=1;if(force&&MUTE){MUTE=false;try{localStorage.setItem('aw_gml','0')}catch(e){}}
if(MUTE)return;if(EL){play();return}build().then(()=>{play()})}
function stop(){WANT=0;clearInterval(VT);if(EL){try{EL.pause()}catch(e){}}}
function toggle(){MUTE=!MUTE;try{localStorage.setItem('aw_gml',MUTE?'1':'0')}catch(e){}
if(MUTE){if(EL){try{EL.pause()}catch(e){}}}else if(WANT)start();return MUTE}
/* volume: v = 0..1 (BASE = penuh). tc > .1 = naik/turun pelan (detik, konstanta waktu) */
function vol(v,tc){const to=Math.max(0,Math.min(1,v));clearInterval(VT);
if(!tc||tc<.1){VOLV=to;apply();return}
const k=1-Math.exp(-.05/tc);VT=setInterval(()=>{VOLV+=(to-VOLV)*k;if(Math.abs(to-VOLV)<.004){VOLV=to;clearInterval(VT)}apply()},50)}
function setTheme(id){if(!THEMES.some(x=>x.id===id))return TH;TH=id;try{localStorage.setItem('aw_mth',id)}catch(e){}return TH}
/* HP hanya mengizinkan suara setelah ketukan selesai: coba putar lagi di semua event ketukan */
const kick=()=>{if(!WANT||MUTE)return;if(EL){if(EL.paused)play()}else start()};
['pointerdown','pointerup','touchend','click','keydown'].forEach(t=>document.addEventListener(t,kick,{passive:true,capture:true}));
document.addEventListener('visibilitychange',()=>{try{if(document.hidden){if(EL)EL.pause()}else play()}catch(e){}});
/* siapkan (render) lebih awal supaya saat dipakai langsung bisa diputar di dalam ketukan */
setTimeout(()=>{if(!MUTE)build()},1200);
window.GML={start,stop,toggle,vol,muted:()=>MUTE,label:()=>MUTE?'🔇':'🔊',state:()=>EL?(EL.paused?'jeda':'putar'):(BUILD?'merender':'belum'),themes:()=>THEMES.slice(),theme:()=>TH,setTheme};
})();
