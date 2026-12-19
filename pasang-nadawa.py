#!/usr/bin/env python3
"""Memasang Nadawa ke repo Allwapoly.  Pemakaian:  python3 pasang-nadawa.py /jalur/ke/allwapoly-main
Aman dijalankan berulang (dilewati bila sudah terpasang). Mengubah: index.html, sw.js, online-game.js, friends.js, matchmaking.js, online.js."""
import sys,re,os
d=sys.argv[1] if len(sys.argv)>1 else '.'
def rw(name,fn):
    p=os.path.join(d,name)
    if not os.path.exists(p): print('! lewati (tidak ada):',name); return
    s=open(p,encoding='utf-8').read(); t=fn(s)
    if t==s: print('= sudah/tidak berubah:',name)
    else: open(p,'w',encoding='utf-8').write(t); print('+ diubah:',name)
def add_after(s,anchor,new,mark):
    if mark in s: return s
    if anchor not in s: print('  ! jangkar tidak ketemu untuk',mark); return s
    return s.replace(anchor,anchor+new,1)
def index(s):
    s=add_after(s,'<link rel="stylesheet" href="congklak.css">','\n<link rel="stylesheet" href="nadawa.css">','nadawa.css')
    btn='\n<button data-nadawa="open" class="big gcard" aria-label="Nadawa"><img src="logo-nadawa.webp" alt="Nadawa Ritme &amp; Battle Online"><span class="gtap" aria-hidden="true">👆</span></button>'
    m=re.search(r'<button data-bnt="open"[^\n]*</button>',s)
    if m and 'data-nadawa' not in s: s=s[:m.end()]+btn+s[m.end():]
    return add_after(s,'<script src="bentengan.js"></script>','\n<script src="nadawa.js"></script>','nadawa.js')
def sw(s):
    if 'nadawa.js' in s: return s
    s=s.replace("'congklak.js',","'congklak.js', 'nadawa.js', 'nadawa.css', 'logo-nadawa.webp',",1)
    return re.sub(r"allwapoly-v(\d+)",lambda m:'allwapoly-v%d'%(int(m.group(1))+1),s,1)
def og(s):  return add_after(s,"cong:{n:'Congklawa',e:'🐚',max:2,mod:()=>window.CONG&&window.CONG.og},","\n  nadawa:{n:'Nadawa',e:'🎵',max:2,mod:()=>window.NADAWA&&window.NADAWA.og},",'nadawa:')
def fr(s):  return add_after(s,"cong:{n:'Congklawa',e:'🐚'},","nadawa:{n:'Nadawa',e:'🎵'},",'nadawa:')
def mm(s):  return add_after(s,"cong:{n:'Congklawa',e:'🐚',t:2},","nadawa:{n:'Nadawa',e:'🎵',t:2},",'nadawa:')
def onl(s): return add_after(s,"cong:'Congklawa',","nadawa:'Nadawa',",'nadawa:')
for n,f in [('index.html',index),('sw.js',sw),('online-game.js',og),('friends.js',fr),('matchmaking.js',mm),('online.js',onl)]: rw(n,f)
for f in ['nadawa.js','nadawa.css','logo-nadawa.webp']:
    src=os.path.join(os.path.dirname(os.path.abspath(__file__)),f); dst=os.path.join(d,f)
    if os.path.abspath(src)!=os.path.abspath(dst) and os.path.exists(src):
        open(dst,'wb').write(open(src,'rb').read()); print('+ disalin:',f)
print('Selesai. Muat ulang halaman (hard refresh) agar service worker baru aktif.')
