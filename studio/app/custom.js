// Custom tracks made with Manifold (Raphael Tetreault's track editor): three standard game files, COLI_COURSEnn, stnn.gma and stnn.tpl.
// Inside the Studio each one gets a number of its own (50 to 69), so it never mixes with your work on the game's tracks.
// Only an export gives it the number of the track it replaces (its "slot").
(function(root){'use strict';
const FIRST=50,LAST=69;
const own=CAT=>CAT.courses.filter(c=>!c.slot);
// a track that came with its own background: the files bg.gma and bg.tpl beside it, called bg_mut_mod_a (track 50) to bg_mut_mod_t in the Studio; the part before _mod_ is its venue
const backName=(bg,n)=>`${bg}_mod_${String.fromCharCode(47+ +n)}`;
function merge(CAT,list){for(const c of CAT.courses)if(c.slot){delete CAT.tex['st'+c.n];if(c.bg!==c.home)delete CAT.tex[c.bg];delete CAT.light[c.n]}CAT.courses=own(CAT);for(const c of list){const s=CAT.courses.find(q=>q.n===c.slot),v=CAT.courses.find(q=>!q.slot&&q.bg===c.bg);if(!s||!v)continue;const same=s.bg===c.bg,bg=c.back?backName(c.bg,c.n):c.bg;if(c.back)CAT.tex[bg]={...CAT.tex[c.bg],...c.backtex};CAT.courses.push({n:c.n,name:c.name,author:c.author||'',bg,home:c.bg,venue:v.venue,slot:c.slot,on:!!c.on,like:same?null:v.n});CAT.tex['st'+c.n]=c.tex||{};CAT.light[c.n]=same?CAT.light[c.slot]:root.FXS.lend(CAT.light[v.n])}return CAT}
// The minimap: the game's cameras all look at the track from above at an angle, with a 30 degree view the track fills to about 92 %.
function camera(P){const F=30,t=Math.tan(F*Math.PI/360),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];let best=null;
  for(let q=0;q<48;q++)for(const el of[62,52]){const az=q*Math.PI/24,e=el*Math.PI/180,f=[-Math.cos(e)*Math.sin(az),-Math.sin(e),-Math.cos(e)*Math.cos(az)],R=[Math.cos(az),0,-Math.sin(az)],U=[R[1]*f[2]-R[2]*f[1],R[2]*f[0]-R[0]*f[2],R[0]*f[1]-R[1]*f[0]];
    let at=[0,1,2].map(k=>(Math.min(...P.map(p=>p[k]))+Math.max(...P.map(p=>p[k])))/2),d=3000,x0,x1,y0,y1;
    for(let i=0;i<30;i++){const c=at.map((v,k)=>v-f[k]*d);x0=y0=1e9;x1=y1=-1e9;let near=1e9;for(const p of P){const w=[p[0]-c[0],p[1]-c[1],p[2]-c[2]],z=dot(w,f);near=Math.min(near,z);const zz=Math.max(z,1)*t,x=dot(w,R)/zz,y=dot(w,U)/zz;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
      if(near<1){d*=2;continue}const mx=(x0+x1)/2*d*t,my=(y0+y1)/2*d*t;at=at.map((v,k)=>v+R[k]*mx+U[k]*my);d*=Math.max((x1-x0)/2,(y1-y0)/2)/.92}
    const fill=(x1-x0)*(y1-y0)-(el===52?.05:0);if(!best||fill>best.fill+1e-6)best={fill,box:[x0,x1,y0,y1],v:[F,...at.map((v,k)=>v-f[k]*d),...at]}}return best}
// The minimap picture: the road's middle line as that camera sees it, 128x128, with the yellow mark of the start. P = points in driving order, s = where the start is
const MAPS=128;
function drawMap(P,cam,s){const F=cam[0],c=cam.slice(1,4),at=cam.slice(4,7),t=Math.tan(F*Math.PI/360),D=at.map((v,k)=>v-c[k]),l=Math.hypot(...D),f=D.map(v=>v/l),r=Math.hypot(f[0],f[2]),R=[-f[2]/r,0,f[0]/r],U=[R[1]*f[2]-R[2]*f[1],R[2]*f[0]-R[0]*f[2],R[0]*f[1]-R[1]*f[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],N=MAPS;
  const to=p=>{const w=p.map((v,k)=>v-c[k]),z=dot(w,f)*t;return[(1+dot(w,R)/z)*N/2,(1-dot(w,U)/z)*N/2]},Q=P.map(to),line=new Float32Array(N*N).fill(99),mark=new Float32Array(N*N).fill(99);
  const seg=(B,a,b,w)=>{const dx=b[0]-a[0],dy=b[1]-a[1],n=dx*dx+dy*dy||1e-9,m=w+2;for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1])-m));y<=Math.min(N-1,Math.max(a[1],b[1])+m);y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0])-m));x<=Math.min(N-1,Math.max(a[0],b[0])+m);x++){const q=Math.max(0,Math.min(1,((x+.5-a[0])*dx+(y+.5-a[1])*dy)/n)),d=Math.hypot(x+.5-a[0]-dx*q,y+.5-a[1]-dy*q)-w;if(d<B[y*N+x])B[y*N+x]=d}};
  for(let i=0;i<Q.length;i++){const j=(i+1)%Q.length;if(Math.hypot(...P[i].map((v,k)=>v-P[j][k]))<400)seg(line,Q[i],Q[j],2.9)}
  const a=Q[s],b=Q[(s+4)%Q.length],h=Math.hypot(b[0]-a[0],b[1]-a[1])||1,d=[(b[0]-a[0])/h,(b[1]-a[1])/h],mid=[N/2,N/2],o=(a[0]-mid[0])*-d[1]+(a[1]-mid[1])*d[0]>0?1:-1,n=[-d[1]*o,d[0]*o],pt=(x,y)=>[a[0]+n[0]*x+d[0]*y,a[1]+n[1]*x+d[1]*y];seg(mark,pt(-7,0),pt(8,0),1.3);seg(mark,pt(8,0),pt(8,11),1.3);seg(mark,pt(8,16),pt(5,11),1);seg(mark,pt(8,16),pt(11,11),1);seg(mark,pt(8,14),pt(8,11),1.6);
  const col=new Uint8ClampedArray(N*N*4),sh=new Uint8ClampedArray(N*N*4),on=v=>Math.max(0,Math.min(1,.5-v));for(let i=0;i<N*N;i++){const w=on(line[i]),m=on(mark[i]),k=i*4;for(let q=0;q<3;q++){col[k+q]=255*(w*(1-m)+(q<2?m:0));sh[k+q]=187*Math.max(w,m)}col[k+3]=sh[k+3]=255}return{col,sh}}
// gives the track a minimap tile with its own two pictures, made from the tile of one of the game's tracks
function addMap(f,like){const GX=root.GX,S=root.SWAP,co=GX.coli(f.coli),P=S.course('50','st50','bg',f,f,f.coli).P.filter(p=>p.main).map(p=>p.p),fl=co.objs.find(o=>o.names.some(n=>n&&/ST_FLAG/.test(n)));let s=0;if(fl){const at=[fl.m[3],fl.m[7],fl.m[11]],d=P.map(p=>Math.hypot(...p.map((v,k)=>v-at[k])));s=d.indexOf(Math.min(...d))}
  const M=GX.gma(f.gma),T=GX.tpl(f.tpl),L=Array(M.count).fill(null);for(const m of M)if(!/^C\d\d_MAP$/.test(m.name))L[m.i]={name:m.name,data:f.gma.slice(m.b,m.end)};
  const t=GX.gma(like.gma).find(m=>/^C\d\d_MAP$/.test(m.name)),ids=[...new Set(GX.meshes(like.gma,t).flatMap(h=>h.layers.map(l=>l.tex)))],pic=drawMap(P,camera(P).v,s);L.push({name:t.name,data:S.blob(like.gma,t,null,null,i=>T.length+ids.indexOf(i))});
  const add=[S.encodeTex(pic.col,MAPS,MAPS,14,8),S.encodeTex(pic.sh,MAPS,MAPS,0,8)];return{gma:S.buildGma(L),tpl:S.buildTpl(f.tpl,T,[...T.map((x,i)=>x.empty?null:{keep:i}),...add]),first:T.length}}
// The race program's tables, USA version: which venue and music a track number has, and its minimap camera
const VEN=0x1986d4,BGM=0x163a8c,BGF=0x163ac4,MAP=0x18b5b0;
function tables(rel,list){if(!list||!list.length)return rel;const d=rel.slice(),v=new DataView(d.buffer,d.byteOffset,d.byteLength);if(d[VEN+1]!==1||d[VEN+25]!==8||v.getFloat32(MAP+28)!==30)throw Error('The game’s race program is not the USA version, so a custom track cannot be exported.');
  const r=rel;for(const c of list){const n=+c.n;if(!(n>0&&n<46))continue;if(c.like){const m=+c.like;d[VEN+n]=r[VEN+m];d[BGM+n]=r[BGM+m];for(let k=0;k<4;k++)d[BGF+4*n+k]=r[BGF+4*m+k]}c.cam.forEach((x,k)=>v.setFloat32(MAP+28*n+4*k,x))}return d}
const sha=async(w,h,px)=>{const a=new TextEncoder().encode(w+','+h),b=new Uint8Array(a.length+px.length);b.set(a);b.set(px,a.length);return[...new Uint8Array(await crypto.subtle.digest('SHA-1',b))].slice(0,6).map(x=>x.toString(16).padStart(2,'0')).join('')};
// Reads the three files, names the textures the Studio knows from the game, and finds the venue whose scenery the track uses.
async function study(CAT,f,bgOf){const GX=root.GX;let co,M;try{co=GX.coli(f.coli);M=GX.gma(f.gma)}catch{throw Error('These are not F-Zero GX track files the Studio can read.')}
  if(!co.objs.length||!co.path.length||!M.length)throw Error('These are not F-Zero GX track files the Studio can read. Tracks for F-Zero AX do not work.');
  const P=root.SWAP.course('50','st50','bg',{gma:f.gma,tpl:f.tpl},{gma:f.gma,tpl:f.tpl},f.coli).P;if(P.length<10||P.some(p=>p.p.some(x=>!Number.isFinite(x))))throw Error('The road of this track could not be read.');
  const T=GX.tpl(f.tpl),by={},tex={},road=new Set;for(const k in CAT.tex)if(!/^st[56]\d$/.test(k))for(const i in CAT.tex[k])by[CAT.tex[k][i][3]]??=CAT.tex[k][i];
  for(const m of M)for(const h of GX.meshes(f.gma,m))for(const l of h.layers){if(!T[l.tex]||T[l.tex].empty)throw Error('The textures (.tpl) do not belong to these models (.gma).');if(/-#\d+\.\d+$/.test(m.name))road.add(l.tex)}
  for(const x of T){if(x.empty)continue;const h=await sha(x.w,x.h,GX.decode(f.tpl,x)),k=by[h];tex[x.i]=k?[k[0],k[1],k[2],h]:road.has(x.i)?['Road texture '+x.i,'Track surface and structure','',h]:['Custom texture '+x.i,'Other','',h]}
  const st=new Set(M.map(m=>m.name)),need=new Set(co.objs.flatMap(o=>o.names.filter(n=>n&&!st.has(n)))),bgs=[...new Set(own(CAT).filter(c=>+c.n<37).map(c=>c.bg))],has={},score={};
  await Promise.all(bgs.map(async b=>{has[b]=new Set(GX.gma((await bgOf(b)).gma).map(m=>m.name))}));for(const b of bgs){score[b]=0;for(const[L,w]of[[need,3],[st,1]])for(const n of L){const k=bgs.filter(q=>has[q].has(n)).length;if(k&&has[b].has(n))score[b]+=w/k}}
  return{tex,score,known:Object.values(tex).filter(t=>by[t[3]]).length,textures:Object.keys(tex).length}}
// the pictures of a track's own background that differ from its venue's: known ones keep their name
async function backTex(CAT,tpl,bg){const GX=root.GX,by={},out={};for(const k in CAT.tex)if(!/^st[56]\d$|_mod_/.test(k))for(const i in CAT.tex[k])by[CAT.tex[k][i][3]]??=CAT.tex[k][i];for(const x of GX.tpl(tpl)){if(x.empty)continue;const h=await sha(x.w,x.h,GX.decode(tpl,x)),was=CAT.tex[bg]?.[x.i];if(was?.[3]===h)continue;const k=by[h];out[x.i]=k?[k[0],k[1],k[2],h]:['Background picture '+x.i+' of this track',was?.[1]||'Other',was?.[2]||'',h]}return out}
// Which files of a pick belong together: one track per folder and number
const BACK=/^(?:(.*)\/)?(bg_[a-z_]+|t\d\d)(\.gma|\.tpl)(\.lz)?$/i,rootOf=d=>(d||'').replace(/(^|\/)(stage|bg)$/i,'');
const NAME=/^(?:(.*)\/)?(COLI_COURSE|st)(\d\d)(\.gma|\.tpl)?(\.lz)?$/i;
// whatever was found is listed, also when a track is not complete
function sort(files){const by={},bk={};for(const f of files){const b=BACK.exec(f.path.replace(/\\/g,'/'));if(b){const q=(bk[rootOf(b[1])]??={});((q[b[2].toLowerCase()]??={})[b[3].slice(1).toLowerCase()]??=[])[b[4]?0:1]=f;continue}const m=NAME.exec(f.path.replace(/\\/g,'/'));if(!m)continue;const c=/^coli/i.test(m[2]);if(c===!!m[4])continue;const k=(m[1]||'')+'|'+m[3],t=c?'coli':m[4].slice(1).toLowerCase();((by[k]??={dir:m[1]||'',slot:m[3],f:{}}).f[t]??=[])[m[5]?0:1]=f}
  // its own background: the file made for its number, or the only one there
  for(const t of Object.values(by)){const q=bk[rootOf(t.dir)],L=Object.keys(q||{}).filter(k=>q[k].gma&&q[k].tpl),k=L.includes('t'+t.slot)?'t'+t.slot:L.filter(k=>k[0]==='b').length===1?L.find(k=>k[0]==='b'):null;if(k)t.back={name:k,...q[k]}}
  return Object.values(by).sort((a,b)=>Object.keys(b.f).length-Object.keys(a.f).length)}
const title=dir=>{const p=dir.split('/').filter(x=>x&&!/^(stage|files|course-files|root|export|enemy_line|gx|\d+)$/i.test(x)).pop()||'';return p.replace(/^\d+[-_ ]+/,'').replace(/[-_]+/g,' ').trim().replace(/(^|\s)[a-z]/g,x=>x.toUpperCase())};
async function unzip(b){const v=new DataView(b.buffer,b.byteOffset,b.byteLength);let e=b.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('That zip file is damaged.');const out=[];let o=v.getUint32(e+16,true);for(let i=v.getUint16(e+10,true);i>0&&v.getUint32(o,true)===0x02014b50;i--){const how=v.getUint16(o+10,true),z=v.getUint32(o+20,true),n=v.getUint16(o+28,true),at=v.getUint32(o+42,true),path=new TextDecoder().decode(b.subarray(o+46,o+46+n));
    if(NAME.test(path)||BACK.test(path))out.push({path,read:async()=>{const s=at+30+v.getUint16(at+26,true)+v.getUint16(at+28,true),q=b.subarray(s,s+z);if(!how)return q.slice();if(how!==8)throw Error('That zip file is packed in a way the Studio cannot read.');return new Uint8Array(await new Response(new Blob([q]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}});o+=46+n+v.getUint16(o+30,true)+v.getUint16(o+32,true)}return out}
const lfs=b=>b.length<400&&new TextDecoder().decode(b.subarray(0,40)).startsWith('version https://git-lfs');
// one file of a track, unpacked: the packed copy, or the plain one when the packed copy is missing or only a GitHub placeholder
async function load(pair){let why;for(const[i,f]of[[0,pair[0]],[1,pair[1]]]){if(!f)continue;const b=await f.read();if(lfs(b)){why='“'+f.path.split('/').pop()+'” is only GitHub’s placeholder, not the real file. Open the file on GitHub and use its download button.';continue}if(i)return b;try{return root.GX.unlz(b)}catch{why='“'+f.path.split('/').pop()+'” could not be unpacked.'}}throw Error(why)}
const api={FIRST,LAST,backName,backTex,merge,own,camera,drawMap,addMap,tables,study,sort,title,unzip,load,lfs};if(typeof module!=='undefined')module.exports=api;else root.CUST=api})(typeof self!=='undefined'?self:globalThis);
