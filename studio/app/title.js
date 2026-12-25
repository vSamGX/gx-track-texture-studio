// Track titles, venue titles and preview pictures, one set per track.
// The game keeps one venue name and one picture per background. This adds a small section to the race program with tables
// per track instead, and points the game's own lookups at them. The menu program (fze.sel.rel) uses the same tables.
(function(root){'use strict';
const NAMES=0x2BD54,OLD=0x2B2B8,VEN=0x2AA24,BGOF=0x2B0D4,PICOF=0x2B144,SLOTS=0xFCD4,N0=188,NC=111,SEC=7,PICS=[0,0xB5,0xB6,0xAD,0xB3,0xB8,0xB2,0xB1,0xAE,0xB4,0xB9,0xB0,0xAF,0xB7],LANG=6;
const ROW={mut:0,com:0,por:1,big:2,lig:3,san:4,for:5,fir:6,cas:7,met:8,tow:9,ele:10,rai:11}; // background -> line of the race title sheet
const pad=n=>String(n).padStart(2,'0'),picPath=n=>`bmp_e/stg/gxs_stg_${pad(n)}.tpl`,sheetPath=n=>`bmp_e/gxs_view_${pad(n)}.tpl.lz`,storyPath=n=>`bmp_e/sstg/bmp_sstg_sto0${n-36}.tpl`;
const MAXT=24,MAXV=18,clean=(s,m)=>String(s??'').replace(/[‘’]/g,"'").replace(/[–—]/g,'-').replace(/[^A-Za-z0-9 '.,!?&:+-]/g,'').replace(/\s+/g,' ').trimStart().slice(0,m);
// ---- relocatable module: take apart, change, put together again
function open(d){const v=new DataView(d.buffer,d.byteOffset,d.byteLength),u=o=>v.getUint32(o),so=u(16),sec=[];for(let i=0;i<u(12);i++)sec.push([u(so+8*i)&~1,u(so+8*i+4)]);
  const L=[];for(let k=0;k<u(0x2c);k+=8){const mod=u(u(0x28)+k),R=[];let p=u(u(0x28)+k+4),cs=0,pos=0;for(;;){const off=v.getUint16(p),ty=d[p+2],s=d[p+3],ad=u(p+4);p+=8;if(ty===203)break;pos+=off;if(ty===202){cs=s;pos=0}else if(ty!==201)R.push([cs,pos,ty,s,ad])}L.push({mod,R})}
  return{d:d.slice(),id:u(0),sec,L,imp:u(0x28)}}
function close(m,extra){const add=extra?extra.length+31&~31:0,at=(m.imp+3&~3),B=[];let base=m.imp;if(add)base=at+add;
  const enc=R=>{const o=[];let cs=-1,pos=0;const put=(a,t,s,x)=>o.push(a>>8&255,a&255,t,s,x>>>24,x>>>16&255,x>>>8&255,x&255);for(const[c,p,t,s,x]of R){if(c!==cs){put(0,202,c,0);cs=c;pos=0}let g=p-pos;while(g>0xffff){put(0xffff,201,0,0);g-=0xffff}put(g,t,s,x);pos=p}put(0,203,0,0);return Uint8Array.from(o)};
  const E=m.L.map(l=>enc(l.R));let o=base+8*E.length;const ofs=E.map(e=>{const a=o;o+=e.length;return a}),r=new Uint8Array(o),v=new DataView(r.buffer);r.set(m.d.subarray(0,m.imp));const so=v.getUint32(16);
  if(add){r.set(extra,at);v.setUint32(so+8*SEC,at|1);v.setUint32(so+8*SEC+4,add)}E.forEach((e,i)=>{r.set(e,ofs[i]);v.setUint32(base+8*i,m.L[i].mod);v.setUint32(base+8*i+4,ofs[i])});
  v.setUint32(0x24,ofs[0]);v.setUint32(0x28,base);const f=m.L.findIndex(l=>l.mod===0||l.mod===m.id);v.setUint32(0x48,ofs[f]);return r}
const tool=m=>{const v=new DataView(m.d.buffer),T=m.sec[1][0];
  const word=(a,was,w)=>{const x=v.getUint32(T+a);if(x!==was>>>0)throw Error('This copy’s game program is different, so titles and preview pictures cannot be changed in it.');v.setUint32(T+a,w);for(const l of m.L)l.R=l.R.filter(r=>!(r[0]===1&&(r[1]&~3)===a))};
  const word2=(a,was,w)=>{if(v.getUint32(T+a)!==was>>>0)throw Error('This copy’s game program is different, so titles and preview pictures cannot be changed in it.');v.setUint32(T+a,w)};
  const R=()=>m.L.find(l=>l.mod===1).R,to=(pos,s,ad)=>{const r=R().find(r=>r[0]===1&&r[1]===pos);if(!r)throw Error('This copy’s game program is different, so titles and preview pictures cannot be changed in it.');r[3]=s;r[4]=ad};
  const add=(c,p,t,s,ad)=>R().push([c,p,t,s,ad]),sort=()=>{const l=m.L.find(l=>l.mod===1),o=[...new Set(l.R.map(r=>r[0]))];l.R=o.flatMap(c=>l.R.filter(r=>r[0]===c).sort((a,b)=>a[1]-b[1]))};return{v,T,word,word2,to,add,sort,R}};
// where everything goes in the new section; the same for both programs
function layout(items){const pics=items.filter(x=>x.pic),names=items.some(x=>x.venue),sheets=items.filter(x=>x.sheet),L={pics,sheets,names,N:N0+1+pics.length};let o=0;const take=(k,n)=>{L[k]=o;o+=n+3&~3};
  if(names){take('ident',112);take('ven',NC*4)}if(pics.length){take('pic',NC*4);take('slot',NC*2);take('tab',L.N*40);take('own',L.N*4);take('ids',(14+pics.length)*2)}if(sheets.length){take('sheet',NC*4);take('blocks',24*(1+sheets.length));take('stub',4*24)}
  L.str={};const T=new Set;for(const x of items){if(x.name)T.add(x.name);if(x.venue)T.add(x.venue);if(x.pic)T.add(picPath(x.n));if(x.sheet)T.add(sheetPath(x.n))}for(const t of T){L.str[t]=o;o+=t.length+1+3&~3}L.size=o;return L}
const NOP=0x60000000,bad=n=>!(n>0&&n<NC);
function main(rel,items){items=items.filter(x=>!bad(x.n)&&(x.name||x.venue||x.pic||x.sheet));if(!items.length)return rel;const m=open(rel),t=tool(m),L=layout(items),X=new Uint8Array(L.size),xv=new DataView(X.buffer),D=m.sec[5][0],by={};if(m.sec[SEC][1])throw Error('This race program was already changed by another tool.');for(const x of items)by[x.n]=x;
  for(const s in L.str)for(let i=0;i<s.length;i++)X[L.str[s]+i]=s.charCodeAt(i);
  const ptr=new Map;for(const r of t.R())if(r[0]===5&&r[2]===1)ptr.set(r[1],r);const link=(o,s,ad)=>t.add(SEC,o,1,s,ad),bg=n=>m.d[D+BGOF+n];
  const own=(p,txt)=>{const r=ptr.get(p);if(r){r[3]=SEC;r[4]=L.str[txt]}else t.add(5,p,1,SEC,L.str[txt])};
  for(const x of items)if(x.name){for(let k=0;k<LANG;k++)own(NAMES+24*x.n+4*k,x.name);own(OLD+4*x.n,x.name)}
  if(L.names){for(let n=0;n<NC;n++){X[L.ident+n]=n;const s=by[n]?.venue,r=ptr.get(VEN+4*bg(n));if(s)link(L.ven+4*n,SEC,L.str[s]);else if(r)link(L.ven+4*n,r[3],r[4])}
    for(const[a,b,c,d]of[[0xbfac6,0xbface,0xbfaca,0xbfad6],[0x141696,0x1416a2,0x14169a,0x1416a6],[0x142292,0x1422a2,0x14229a,0x1422aa],[0x145d12,0x145d2e,0x145d16,0x145d32],[0x14633e,0x14635a,0x14634a,0x146362]]){t.to(a,SEC,L.ident);t.to(b,SEC,L.ident);t.to(c,SEC,L.ven);t.to(d,SEC,L.ven)}}
  let tabS=5,tabO=SLOTS;
  if(L.pics.length){tabS=SEC;tabO=L.tab;const slot={};L.pics.forEach((x,i)=>slot[x.n]=N0+1+i);
    for(let n=0;n<NC;n++){const s=slot[n]??PICS[m.d[D+PICOF+bg(n)]]??0;xv.setUint32(L.pic+4*n,s<<8);xv.setInt16(L.slot+2*n,s||-1)}
    X.set(m.d.subarray(D+SLOTS,D+SLOTS+N0*40),L.tab);for(const[p,r]of ptr)if(p>=SLOTS&&p<SLOTS+N0*40)link(L.tab+p-SLOTS,r[3],r[4]);
    const like=SLOTS+0xB5*40;for(const x of L.pics){const o=L.tab+slot[x.n]*40;X.set(m.d.subarray(D+like,D+like+40),o);for(let k=0;k<40;k+=4){const r=ptr.get(like+k);if(r)k>=4&&k<28?link(o+k,SEC,L.str[picPath(x.n)]):link(o+k,r[3],r[4])}}
    [...PICS.slice(1),...L.pics.map(x=>slot[x.n]),-1].forEach((s,i)=>xv.setInt16(L.ids+2*i,s));ptr.get(0x4c8c8)[3]=SEC;ptr.get(0x4c8c8)[4]=L.ids;
    for(const r of t.R())if(r[0]===1){if(r[3]===5&&r[4]===SLOTS){r[3]=SEC;r[4]=L.tab}else if(r[3]===6&&r[4]===0x8F588){r[3]=SEC;r[4]=L.own}}
    for(const[a,w]of[[0x47e68,0x2c1f00bb],[0x47ef8,0x2c0300bb],[0x47f88,0x2c0300bb],[0x4802c,0x2c1d00bb],[0x48084,0x2c1d00bb],[0x481c4,0x2c0000bc],[0x48240,0x38a000bc],[0x48550,0x2c0000bc],[0x487cc,0x2c1e00bc]])t.word2(a,w,(w&0xffff0000|(w&0xffff)-N0+L.N)>>>0);
    t.to(0x140fca,SEC,L.pic);t.to(0x140fda,SEC,L.pic);t.word(0x140fdc,0x7c0500ae,NOP);t.word(0x140fe4,0x7c0400ae,0x7c832378);
    [[0x402a4,0x3ca00000,0x3c800000],[0x402a8,0x3c800000,0x38840000],[0x402ac,0x38a50000,0x5460083c],[0x402b0,0x3cc00000,0x7c6402ae],[0x402b4,0x7c0518ae,0x4e800020],[0x402b8,0x38640000,NOP],[0x402bc,0x38860000,NOP]].forEach(a=>t.word(...a));t.add(1,0x402a6,6,SEC,L.slot);t.add(1,0x402aa,4,SEC,L.slot)}
  if(L.sheets.length){const like=SLOTS+0xBB*40+4;for(let k=0;k<LANG;k++){const r=ptr.get(like+4*k);if(r){link(L.blocks+4*k,r[3],r[4]);L.sheets.forEach((x,i)=>link(L.blocks+24*(i+1)+4*k,SEC,L.str[sheetPath(x.n)]))}}
    for(let n=0;n<NC;n++)link(L.sheet+4*n,SEC,L.blocks+24*(L.sheets.findIndex(x=>x.n===n)+1));
    // every picture load passes here (r3 = picture slot): for the race title sheet, put in the file name of the track being raced
    const C=[0x3d600000,0x396b0000,0x7c035840,0x40820048,0x3d800000,0x898c0000,0x558c103a,0x3d8c0000,0x818c0000];for(let k=0;k<LANG;k++)C.push(0x800c0000|4*k,0x900b0000|4*k+4);C.push(0x9421ff60,0x48000000);C.forEach((w,i)=>xv.setUint32(L.stub+4*i,w>>>0));
    const at=(i,ty,s,ad)=>t.add(SEC,L.stub+4*i+(ty===10?0:2),ty,s,ad);at(0,6,tabS,tabO+0xBB*40);at(1,4,tabS,tabO+0xBB*40);at(4,6,6,0x3C36);at(5,4,6,0x3C36);at(7,6,SEC,L.sheet);at(8,4,SEC,L.sheet);at(C.length-1,10,1,0x47ad8);
    t.word(0x47ad4,0x9421ff60,0x48000000);t.add(1,0x47ad4,10,SEC,L.stub)}
  t.sort();return close(m,X)}
function menu(rel,items){items=items.filter(x=>!bad(x.n)&&(x.name||x.venue||x.pic||x.sheet));const L=layout(items);if(!L.names&&!L.pics.length)return rel;const m=open(rel),t=tool(m);if(m.id!==10)throw Error('This is not the game’s menu program.');
  if(L.names)for(const[a,b,c,d]of[[0xf75e,0xf76e,0xf766,0xf772],[0x1656e,0x1657e,0x16576,0x16582]]){t.to(a,SEC,L.ident);t.to(b,SEC,L.ident);t.to(c,SEC,L.ven);t.to(d,SEC,L.ven)}
  if(L.pics.length){for(const a of[0xf68a,0xf692,0x16206,0x16216])t.to(a,SEC,L.pic);
    [[0xf68c,0x7ca428ae,NOP],[0xf698,0x7c8428ae,0x7c832378],[0xf69c,0x387d0000,0x7ca42b78],[0x16218,0x7cc430ae,NOP],[0x16228,0x7ca530ae,0x7ca42b78],[0x16230,0x54a0103a,0x54c0103a]].forEach(a=>t.word(...a));
    // course records: load each track's own picture, and free it again
    for(const[a,call]of[[0x25f34,0x25fc8],[0x2610c,0x261a0]]){const rd=x=>t.v.getUint32(t.T+x);if(rd(a)!==0x3c800000||rd(call)!==0x48000001)t.word(a,0,0);const C=[0x3c800000,0x38840000,0x5400083c,0x7c6402ae,0x2c03ffff,0x41820000|call+4-(a+20),0x48000000|call-(a+24)];for(let p=a;p<call-0x14;p+=4)t.word(p,rd(p),C[(p-a)/4]??NOP);t.add(1,a+2,6,SEC,L.slot);t.add(1,a+6,4,SEC,L.slot)}}
  t.sort();return close(m)}
// ---- race title lettering, drawn like the game's own
const Q=26,H=18,box=[[0,0],[Q,0],[Q,H],[0,H],[0,0],[Q,0]],G={A:[Q,[[0,H],[0,0],[Q,0],[Q,H]],[[0,10],[Q,10]]],B:[Q,[[0,0],[Q-2,0],[Q-2,9],[Q,9],[Q,H],[0,H],[0,0],[9,0]],[[0,9],[Q,9]]],C:[Q,[[Q,0],[0,0],[0,H],[Q,H]]],D:[Q,[[0,0],[Q-6,0],[Q,5],[Q,H],[0,H],[0,0],[9,0]]],E:[Q,[[Q,0],[0,0],[0,H],[Q,H]],[[0,9],[Q,9]]],F:[Q,[[Q,0],[0,0],[0,H]],[[0,10],[Q-2,10]]],G:[Q,[[Q,0],[0,0],[0,H],[Q,H],[Q,9],[13,9]]],H:[Q,[[0,0],[0,H]],[[Q,0],[Q,H]],[[0,9],[Q,9]]],I:[0,[[0,0],[0,H]]],J:[Q,[[Q,0],[Q,H],[0,H],[0,12]]],K:[Q,[[0,0],[0,H]],[[0,9],[10,9],[Q,0]],[[10,9],[Q,H]]],L:[Q,[[0,0],[0,H],[Q,H]]],M:[30,[[0,H],[0,0],[30,0],[30,H]],[[15,0],[15,H]]],N:[Q,[[0,H],[0,0],[12,0],[14,H],[Q,H],[Q,0]]],O:[Q,box],P:[Q,[[0,H],[0,0],[Q,0],[Q,10],[0,10]]],Q:[Q,box,[[16,11],[Q+3,H+2]]],R:[Q,[[0,H],[0,0],[Q,0],[Q,9],[0,9]],[[13,9],[Q,H]]],S:[Q,[[Q,0],[0,0],[0,9],[Q,9],[Q,H],[0,H]]],T:[Q,[[0,0],[Q,0]],[[13,0],[13,H]]],U:[Q,[[0,0],[0,H],[Q,H],[Q,0]]],V:[Q,[[0,0],[10,H],[Q,0]]],W:[30,[[0,0],[0,H],[30,H],[30,0]],[[15,0],[15,H]]],X:[Q,[[0,0],[Q,H]],[[Q,0],[0,H]]],Y:[Q,[[0,0],[0,9],[Q,9],[Q,0]],[[13,9],[13,H]]],Z:[Q,[[0,0],[Q,0],[0,H],[Q,H]]],
  0:[Q,box,[[9,12],[Q-9,6]]],1:[7,[[0,0],[7,0],[7,H]]],2:[Q,[[0,0],[Q,0],[Q,9],[0,9],[0,H],[Q,H]]],3:[Q,[[0,0],[Q,0],[Q,H],[0,H]],[[4,9],[Q,9]]],4:[Q,[[0,0],[0,9],[Q,9]],[[Q,0],[Q,H]]],5:[Q,[[Q,0],[0,0],[0,9],[Q,9],[Q,H],[0,H]]],6:[Q,[[Q,0],[0,0],[0,H],[Q,H],[Q,9],[0,9]]],7:[Q,[[0,0],[Q,0],[Q,H]]],8:[Q,box,[[0,9],[Q,9]]],9:[Q,[[Q,9],[0,9],[0,0],[Q,0],[Q,H],[0,H]]],
  '-':[12,[[0,9],[12,9]]],"'":[0,[[0,0],[0,4]]],'.':[0,[[0,H],[.1,H]]],',':[1,[[1,H],[0,H+3]]],':':[0,[[0,5],[.1,5]],[[0,H-1],[.1,H-1]]],'!':[0,[[0,0],[0,9]],[[0,H],[.1,H]]],'?':[Q,[[0,0],[Q,0],[Q,9],[13,9]],[[13,H],[13.1,H]]],'+':[16,[[0,9],[16,9]],[[8,1],[8,17]]],'&':[Q,[[Q,H],[4,0],[20,0],[0,10],[0,H],[16,H],[Q,9]]]};
const GAP=9.6,SPACE=14,SL=.2;
function letters(g,w,h,text){text=text.toUpperCase();const P=[];let x=0;for(const c of text){const q=G[c];if(!q){x+=SPACE;continue}P.push([x,q]);x+=q[0]+GAP}const W=Math.max(1,x-GAP),room=w-22,k=Math.min(1,room/(W+H*SL)),path=()=>{for(const[o,q]of P)for(const s of q.slice(1)){g.beginPath();s.forEach(([a,b],i)=>g[i?'lineTo':'moveTo'](o+a,b));g.stroke()}};
  g.clearRect(0,0,w,h);const at=()=>{g.setTransform(k,0,-SL,1,w/2-W*k/2+H*SL/2,9)};g.lineCap=g.lineJoin='round';
  const F=g.createLinearGradient(0,-3,0,H+3);F.addColorStop(0,'#fff');F.addColorStop(.35,'#f2ffff');F.addColorStop(1,'#b4fffb');at();for(const[c,b]of[['#6f8598',15],['#373a3e',12.2],[F,5.6]]){g.strokeStyle=c;g.lineWidth=b;path()}g.setTransform(1,0,0,1,0,0)}
function sheet(tpl,bg,px,GX){const row=ROW[bg.slice(3,6)],x=GX.tpl(tpl)[0];if(row===undefined||x.w!==432||x.h!==432||x.fmt!==5)return null;const o=tpl.slice(),e=GX.encodeLevel(px,432,36,5);o.set(e,x.off+row*36*432*2);return o}
// preview picture: the game's own are 640x480 with black bars, so 640x392 of it shows
const PW=640,PH=392,BAR=44,HEAD=[0,0,0,1,0,0,0,14,0,0,0,32,2,128,1,224,0,1,18,52];for(let i=0;i<12;i++)HEAD.push(i);
function picture(px,GX){const f=new Uint8ClampedArray(PW*480*4);for(let i=3;i<f.length;i+=4)f[i]=255;for(let i=0;i<px.length;i+=4){const a=px[i+3]/255,o=i+BAR*PW*4;for(let c=0;c<3;c++)f[o+c]=px[i+c]*a}const e=GX.encodeLevel(f,PW,480,14),r=new Uint8Array(32+e.length);r.set(HEAD);r.set(e,32);return r}
const api={PW,PH,BAR,picture,open,close,main,menu,layout,letters,sheet,clean,MAXT,MAXV,ROW,picPath,sheetPath,storyPath,BGOF};if(typeof module!=='undefined')module.exports=api;else root.TTL=api})(typeof self!=='undefined'?self:this);
