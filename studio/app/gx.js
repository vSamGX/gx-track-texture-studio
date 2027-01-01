// F-Zero GX file formats: LZ, TPL (textures), GMA (models), COLI_COURSE (placement). Shared by the page and the tests.
(function(root){'use strict';
const FMT={0:['I4',8,8,4],1:['I8',8,4,8],2:['IA4',8,4,8],3:['IA8',4,4,16],4:['RGB565',4,4,16],5:['RGB5A3',4,4,16],6:['RGBA8',4,4,32],14:['CMPR',8,8,4]};
const levelSize=(f,w,h)=>{const[,tw,th,b]=FMT[f];return Math.ceil(w/tw)*Math.ceil(h/th)*tw*th*b/8};
function unlz(b){
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength),n=v.getUint32(4,true),out=new Uint8Array(n);let p=8,o=0,fl=0;
  while(o<n){fl>>=1;if(!(fl&0x100)){if(p>=b.length)throw Error('LZ data ends early');fl=b[p++]|0xff00}
    if(fl&1)out[o++]=b[p++];
    else{const j=b[p+1],i=b[p]|(j&0xf0)<<4,c=(j&15)+3;p+=2;
      let s=o-((o+4078-i)&4095||4096);for(let k=0;k<c&&o<n;k++,s++)out[o++]=s<0?0:out[s]}}
  return out}
function lz(d){
  const n=d.length,out=new Uint8Array(8+n+Math.ceil(n/8)+16),head=new Int32Array(65536).fill(-1),prev=new Int32Array(n);let o=8,i=0,fp=0,bit=8;
  const key=k=>((d[k]<<8^d[k+1]<<4^d[k+2])*2654435761>>>0)>>>16,ins=k=>{if(k+2<n){const h=key(k);prev[k]=head[h];head[h]=k}};
  const find=k=>{let bl=0,bp=0;if(k+2>=n)return[0,0];const m=Math.min(18,n-k);let c=head[key(k)],t=256;
    while(c>=0&&k-c<=4095&&t--){let l=0;while(l<m&&d[c+l]===d[k+l])l++;if(l>bl){bl=l;bp=c;if(l===m)break}c=prev[c]}return[bl,bp]};
  let nx=null;
  while(i<n){if(bit===8){fp=o++;out[fp]=0;bit=0}
    let[l,p]=nx||find(i);nx=null;ins(i);
    if(l>=3&&l<18){nx=find(i+1);if(nx[0]>l)l=0} // lazy match
    if(l>=3){const q=(p+4078)&4095;out[o++]=q&255;out[o++]=(q>>4&0xf0)|(l-3);for(let k=1;k<l;k++)ins(i+k);i+=l;nx=null}
    else{out[fp]|=1<<bit;out[o++]=d[i++]}
    bit++}
  const v=new DataView(out.buffer);v.setUint32(0,o-8,true);v.setUint32(4,n,true);return out.slice(0,o)} // first field: compressed size without this 8-byte header, as in the game's files
function tpl(d){const v=new DataView(d.buffer,d.byteOffset,d.byteLength),n=v.getUint32(0),t=[];
  for(let i=0;i<n;i++){const q=4+i*16,o=v.getUint32(q+4),w=v.getUint16(q+8),h=v.getUint16(q+10);t.push({i,fmt:v.getUint32(q),off:o,w,h,lv:v.getUint16(q+12),empty:!o||!w})}
  const offs=t.filter(x=>!x.empty).map(x=>x.off).concat(d.length).sort((a,b)=>a-b);
  for(const x of t)if(!x.empty){x.end=offs.find(o=>o>x.off);x.fmtName=FMT[x.fmt][0];x.grey=x.fmt<2}
  return t}
const e5=x=>(x*255/31+.5)|0,e6=x=>(x*255/63+.5)|0,e4=x=>x*17,e3=x=>(x*255/7+.5)|0;
// pixels are written as whole 32-bit numbers (red in the lowest byte); a texture that is not a whole number of tiles wide or high is cut off at its edge
const N=Uint32Array,T5=N.from({length:32},(_,x)=>e5(x)),T6=N.from({length:64},(_,x)=>e6(x)),G4=N.from({length:16},(_,x)=>e4(x)*0x10101),W565=N.from({length:65536},(_,v)=>(T5[v>>11]|T6[v>>5&63]<<8|T5[v&31]<<16|255<<24)>>>0),W5A3=N.from({length:65536},(_,v)=>(v&0x8000?T5[v>>10&31]|T5[v>>5&31]<<8|T5[v&31]<<16|255<<24:e4(v>>8&15)|e4(v>>4&15)<<8|e4(v&15)<<16|e3(v>>12&7)<<24)>>>0);
function decode(d,x){const{fmt,w,h,off}=x,[,tw,th,bits]=FMT[fmt],px=new Uint8ClampedArray(w*h*4),O=new Uint32Array(px.buffer),need=off+levelSize(fmt,w,h);let p=off;if(need>d.length){const e=new Uint8Array(need);e.set(d);d=e}
  for(let ty=0;ty<h;ty+=th)for(let tx=0;tx<w;tx+=tw){const Y1=Math.min(th,h-ty),X1=Math.min(tw,w-tx),at=ty*w+tx;
    if(fmt===14)for(let s=0;s<4;s++){const c0=d[p]<<8|d[p+1],c1=d[p+2]<<8|d[p+3],bx=(s&1)*4,by=(s>>1)*4,a=W565[c0],b=W565[c1],r0=a&255,g0=a>>8&255,b0=a>>16&255,r1=b&255,g1=b>>8&255,b1=b>>16&255;let c,e;
        if(c0>c1){c=((r0*2+r1)/3|0)|((g0*2+g1)/3|0)<<8|((b0*2+b1)/3|0)<<16|255<<24;e=((r0+r1*2)/3|0)|((g0+g1*2)/3|0)<<8|((b0+b1*2)/3|0)<<16|255<<24}else{e=r0+r1>>1|g0+g1>>1<<8|b0+b1>>1<<16;c=e|255<<24}
        const yn=Math.min(4,Y1-by),xn=Math.min(4,X1-bx);for(let y=0;y<yn;y++){const r=d[p+4+y];let q=at+(by+y)*w+bx;for(let X=0;X<xn;X++){const k=r>>6-2*X&3;O[q++]=k===0?a:k===1?b:k===2?c:e}}p+=8}
    else if(fmt===6){for(let y=0;y<Y1;y++)for(let X=0;X<X1;X++){const k=p+(y*4+X)*2;O[at+y*w+X]=d[k+1]|d[k+32]<<8|d[k+33]<<16|d[k]<<24}p+=64}
    else{const row=tw*bits/8;for(let y=0;y<Y1;y++){let q=at+y*w,k=p+y*row;
      if(fmt===0)for(let X=0;X<X1;X++){const b=d[k+(X>>1)];O[q++]=G4[X&1?b&15:b>>4]|255<<24}
      else if(fmt===1)for(let X=0;X<X1;X++)O[q++]=d[k++]*0x10101|255<<24;
      else if(fmt===2)for(let X=0;X<X1;X++){const b=d[k++];O[q++]=G4[b&15]|(b>>4)*17<<24}
      else if(fmt===3)for(let X=0;X<X1;X++,k+=2)O[q++]=d[k+1]*0x10101|d[k]<<24;
      else{const L=fmt===4?W565:W5A3;for(let X=0;X<X1;X++,k+=2)O[q++]=L[d[k]<<8|d[k+1]]}}p+=row*th}}
  return px}
// one 4x4 CMPR block
function dxt(B,out,o){let tr=false,n=0;const C=[];for(let k=0;k<16;k++){if(B[k*4+3]<128)tr=true;else{C.push([B[k*4],B[k*4+1],B[k*4+2]]);n++}}
  const w=(v,q)=>{out[q]=v>>8;out[q+1]=v&255};
  if(!n){w(0,o);w(0,o+2);out.fill(255,o+4,o+8);return}
  const to=c=>Math.round(Math.min(255,Math.max(0,c[0]))*31/255)<<11|Math.round(Math.min(255,Math.max(0,c[1]))*63/255)<<5|Math.round(Math.min(255,Math.max(0,c[2]))*31/255),un=v=>[e5(v>>11),e6(v>>5&63),e5(v&31)];
  const m=[0,1,2].map(k=>C.reduce((s,c)=>s+c[k],0)/n),V=[0,0,0,0,0,0];for(const c of C){const a=c[0]-m[0],b=c[1]-m[1],d=c[2]-m[2];V[0]+=a*a;V[1]+=a*b;V[2]+=a*d;V[3]+=b*b;V[4]+=b*d;V[5]+=d*d}
  let ax=[1,1.1,.9];for(let k=0;k<8;k++){const[a,b,c]=ax,r=[V[0]*a+V[1]*b+V[2]*c,V[1]*a+V[3]*b+V[4]*c,V[2]*a+V[4]*b+V[5]*c],l=Math.hypot(...r);if(l<1e-6)break;ax=r.map(x=>x/l)}
  let lo=1e9,hi=-1e9;for(const c of C){const t=(c[0]-m[0])*ax[0]+(c[1]-m[1])*ax[1]+(c[2]-m[2])*ax[2];lo=Math.min(lo,t);hi=Math.max(hi,t)}
  const ll=ax[0]**2+ax[1]**2+ax[2]**2||1;let A=m.map((x,k)=>x+ax[k]*hi/ll),Z=m.map((x,k)=>x+ax[k]*lo/ll),best=null;
  const test=(a,b)=>{let c0=to(a),c1=to(b);if(tr?c0>c1:c0<c1)[c0,c1]=[c1,c0];const p0=un(c0),p1=un(c1),P=[p0,p1],four=c0>c1;
    const mx=(s,t)=>[0,1,2].map(k=>Math.floor((p0[k]*s+p1[k]*t)/(s+t)));if(four)P.push(mx(2,1),mx(1,2));else P.push(mx(1,1));
    let err=0;const I=[];for(let k=0;k<16;k++){if(B[k*4+3]<128){I.push(3);continue}let e=1e9,i=0;for(let q=0;q<P.length;q++){const x=(P[q][0]-B[k*4])**2+(P[q][1]-B[k*4+1])**2+(P[q][2]-B[k*4+2])**2;if(x<e){e=x;i=q}}err+=e;I.push(i)}
    if(!best||err<best.err)best={err,c0,c1,I,four};return I};
  test(A,Z);
  for(let r=0;r<3&&best.err>0;r++){ // least-squares refinement of the two end colours
    const W=best.four?[1,0,2/3,1/3]:[1,0,.5];let aa=0,ab=0,bb=0;const X=[0,0,0],Y=[0,0,0];
    for(let k=0;k<16;k++){if(B[k*4+3]<128)continue;const s=W[best.I[k]],t=1-s;aa+=s*s;ab+=s*t;bb+=t*t;for(let q=0;q<3;q++){X[q]+=s*B[k*4+q];Y[q]+=t*B[k*4+q]}}
    const D=aa*bb-ab*ab;if(Math.abs(D)<1e-6)break;const pe=best.err;test(X.map((x,q)=>(x*bb-Y[q]*ab)/D),Y.map((y,q)=>(y*aa-X[q]*ab)/D));if(best.err>=pe)break}
  w(best.c0,o);w(best.c1,o+2);for(let y=0;y<4;y++)out[o+4+y]=best.I[y*4]<<6|best.I[y*4+1]<<4|best.I[y*4+2]<<2|best.I[y*4+3]}
function encodeLevel(px,w,h,fmt){const[,tw,th]=FMT[fmt],out=new Uint8Array(levelSize(fmt,w,h));let o=0;
  const at=(x,y)=>(Math.min(h-1,y)*w+Math.min(w-1,x))*4,lum=q=>(px[q]*299+px[q+1]*587+px[q+2]*114+500)/1000|0,B=new Uint8Array(64);
  for(let ty=0;ty<h;ty+=th)for(let tx=0;tx<w;tx+=tw){
    if(fmt===14)for(let s=0;s<4;s++){for(let y=0;y<4;y++)for(let x=0;x<4;x++){const q=at(tx+(s&1)*4+x,ty+(s>>1)*4+y),k=(y*4+x)*4;for(let c=0;c<4;c++)B[k+c]=px[q+c]}dxt(B,out,o);o+=8}
    else if(fmt===6){for(let y=0;y<4;y++)for(let x=0;x<4;x++){const q=at(tx+x,ty+y),k=o+(y*4+x)*2;out[k]=px[q+3];out[k+1]=px[q];out[k+32]=px[q+1];out[k+33]=px[q+2]}o+=64}
    else for(let y=0;y<th;y++)for(let x=0;x<tw;x++){const q=at(tx+x,ty+y),R=px[q],G=px[q+1],b=px[q+2],a=px[q+3];let v;
      if(fmt===0){const n=Math.round(lum(q)/17);if(x&1)out[o++]|=n;else out[o]=n<<4}
      else if(fmt===1)out[o++]=lum(q);else if(fmt===2)out[o++]=Math.round(a/17)<<4|Math.round(lum(q)/17);else if(fmt===3){out[o++]=a;out[o++]=lum(q)}
      else{if(fmt===4)v=Math.round(R*31/255)<<11|Math.round(G*63/255)<<5|Math.round(b*31/255);
        else v=a>=238?0x8000|Math.round(R*31/255)<<10|Math.round(G*31/255)<<5|Math.round(b*31/255):Math.round(a*7/255)<<12|Math.round(R/17)<<8|Math.round(G/17)<<4|Math.round(b/17);out[o++]=v>>8;out[o++]=v&255}}}
  return out}
function half(px,w,h){const W=Math.max(1,w>>1),H=Math.max(1,h>>1),o=new Uint8ClampedArray(W*H*4);let q=0;
  for(let y=0;y<H;y++){const y0=Math.min(h-1,y*2)*w,y1=Math.min(h-1,y*2+1)*w;for(let x=0;x<W;x++,q+=4){const x0=Math.min(w-1,x*2),x1=Math.min(w-1,x*2+1),i=(y0+x0)*4,j=(y0+x1)*4,k=(y1+x0)*4,l=(y1+x1)*4,A=px[i+3],B=px[j+3],C=px[k+3],D=px[l+3],a=A+B+C+D;
    if(a){o[q]=(px[i]*A+px[j]*B+px[k]*C+px[l]*D)/a;o[q+1]=(px[i+1]*A+px[j+1]*B+px[k+1]*C+px[l+1]*D)/a;o[q+2]=(px[i+2]*A+px[j+2]*B+px[k+2]*C+px[l+2]*D)/a}o[q+3]=a/4}}return[o,W,H]}
// All mip levels, cut to the room this texture has in the file (GX itself drops the smallest levels of some CMPR textures).
function encode(px,x){const parts=[];let w=x.w,h=x.h,n=0;const room=x.end-x.off;
  for(let l=0;l<Math.max(1,x.lv);l++){const e=encodeLevel(px,w,h,x.fmt);parts.push(e);n+=e.length;if(l+1<x.lv)[px,w,h]=half(px,w,h)}
  const o=new Uint8Array(Math.min(n,room));let p=0;for(const e of parts){if(p>=o.length)break;o.set(e.subarray(0,o.length-p),p);p+=e.length}return o}
function gma(d){const v=new DataView(d.buffer,d.byteOffset,d.byteLength),n=v.getUint32(0),base=v.getUint32(4),nb=8+n*8,out=[],str=o=>{let s='';while(d[o])s+=String.fromCharCode(d[o++]);return s};
  for(let i=0;i<n;i++){const m=v.getInt32(8+i*8);if(m===-1)continue;const b=base+m,sf=v.getUint32(b+4),nt=v.getUint16(b+0x18),o1=v.getUint16(b+0x1a),o2=v.getUint16(b+0x1c),hs=v.getUint32(b+0x20);
    out.push({i,name:str(nb+v.getUint32(12+i*8)),sf,c:[v.getFloat32(b+8),v.getFloat32(b+12),v.getFloat32(b+16)],r:v.getFloat32(b+20),nt,o1,o2,b,hs})}
  const bs=out.map(m=>m.b).concat(d.length).sort((a,b)=>a-b);for(const m of out)m.end=bs.find(b=>b>m.b);out.count=n;return out}
// Vertices: position 3, normal 3, colour 4, three UV sets = 16 floats
// SV = the strip being read, FV = the triangles made so far, F0 = how many numbers those are
let SV=new Float32Array(1<<16),FV=new Float32Array(1<<18),F0=0;
const room=n=>{if(n*16>SV.length)SV=new Float32Array(n*32)};
function strip(n,flip){if(n<3)return;const more=F0+(n-2)*48;if(more>FV.length){const g=new Float32Array(Math.max(more,FV.length*2));g.set(FV.subarray(0,F0));FV=g}let o=F0;for(let i=0;i+2<n;i++){const s=(i&1)!==flip?16:0,a=i*16;for(let k=0;k<16;k++){FV[o+k]=SV[a+s+k];FV[o+16+k]=SV[a+16-s+k];FV[o+32+k]=SV[a+32+k]}o+=48}F0=o}
function meshes(d,m){const v=new DataView(d.buffer,d.byteOffset,d.byteLength),mats=[],out=[];
  for(let k=0;k<m.nt;k++){const q=m.b+0x40+k*0x20;mats.push({fl:v.getUint32(q),tex:v.getUint16(q+4),strength:d[q+12],blend:v.getUint32(q+16)})}
  const ind=m.sf&0x18,s16=m.sf&1;let p=m.b+m.hs,pool,ip;
  if(ind){pool=p+v.getUint32(p+8);ip=p+v.getUint32(p+12);p+=0x20}
  for(let k=0;k<m.o1+m.o2;k++){const rf=v.getUint32(p),vf=v.getUint32(p+0x1c),c1=v.getUint32(p+0x28),c2=v.getUint32(p+0x2c),secf=d[p+0x13],T=[0,1,2].map(i=>v.getUint16(p+0x16+i*2)).filter(t=>t!==0xffff);
    const h={rf,vf,alpha:k>=m.o1,mat:[...d.subarray(p+4,p+7),d[p+0x11]].map(x=>x/255),amb:[...d.subarray(p+8,p+11)].map(x=>x/255),blend:v.getUint32(p+0x40),layers:T.map(t=>mats[t]),v:null,o:p,vc:[]};
    F0=0;
    if(ind){for(let sec=0;sec<2;sec++){const sz=sec?c2:c1;let u=0;while(u<sz){const L=v.getInt32(ip);ip+=4;room(L);for(let i=0,k=0;i<L;i++){const q=pool+v.getInt32(ip);ip+=4;for(let j=0;j<6;j++)SV[k++]=v.getFloat32(q+j*4);if(vf&0x800)for(let j=48;j<52;j++)SV[k++]=d[q+j]/255;else for(let j=0;j<4;j++)SV[k++]=1;for(let j=6;j<12;j++)SV[k++]=v.getFloat32(q+j*4)}u+=1+L;strip(L,sec)}}}
    else{const num=s16?q=>v.getInt16(q)/8192:q=>v.getFloat32(q),Z=s16?2:4;const seg=(q,e,flip)=>{q++;while(q<e-3&&d[q]){if((d[q]&0xf8)!==0x98)throw Error(m.name+': bad draw command '+d[q]);const n=v.getUint16(q+1);q+=3;room(n);
          for(let i=0,k=0;i<n;i++,k+=16){if(vf&1)q++;SV[k]=num(q);SV[k+1]=num(q+Z);SV[k+2]=num(q+Z*2);q+=Z*3;if(vf&0x400){SV[k+3]=num(q);SV[k+4]=num(q+Z);SV[k+5]=num(q+Z*2);q+=Z*3}else{SV[k+3]=0;SV[k+4]=1;SV[k+5]=0}
            if(vf&0x2000000){SV[k+3]=v.getFloat32(q);SV[k+4]=v.getFloat32(q+4);SV[k+5]=v.getFloat32(q+8);q+=36}if(vf&0x800){h.vc.push(q);for(let j=0;j<4;j++)SV[k+6+j]=d[q+j]/255;q+=4}else for(let j=6;j<10;j++)SV[k+j]=1;
            if(vf&0x2000){SV[k+10]=num(q);SV[k+11]=num(q+Z);q+=Z*2}else SV[k+10]=SV[k+11]=0;
            for(let j=12,b=0x4000;j<16;j+=2,b=0x8000)if(vf&b){SV[k+j]=num(q);SV[k+j+1]=num(q+Z);q+=Z*2}else{SV[k+j]=SV[k+10]||0;SV[k+j+1]=SV[k+11]||0}}
          strip(n,flip)}};
      const q=p+0x60;seg(q,q+c1,0);seg(q+c1,q+c1+c2,1);p=q+c1+c2;
      if(secf&0xc){const c3=v.getUint32(p+8),c4=v.getUint32(p+12);p+=0x20;seg(p,p+c3,0);seg(p+c3,p+c3+c4,1);p+=c3+c4}}
    if(ind)p+=0x60;h.e=p;h.v=FV.slice(0,F0);out.push(h)}
  return out}
const D2R=Math.PI/180;
// position, Z*Y*X rotation (degrees) and scale -> 3x4 rows, the order background.c applies them in
function trs(t,r,s){const[cx,cy,cz]=r.map(a=>Math.cos(a*D2R)),[sx,sy,sz]=r.map(a=>Math.sin(a*D2R));
  return[cz*cy*s[0],(cz*sy*sx-sz*cx)*s[1],(cz*sy*cx+sz*sx)*s[2],t[0],sz*cy*s[0],(sz*sy*sx+cz*cx)*s[1],(sz*sy*cx-cz*sx)*s[2],t[1],-sy*s[0],cy*sx*s[1],cy*cx*s[2],t[2]]}
function curve(K,t){if(!K.length)return null;if(t<=K[0][1])return K[0][2];const L=K[K.length-1];if(t>=L[1])return L[2];let i=0;while(K[i+1][1]<t)i++;const a=K[i],b=K[i+1],dt=b[1]-a[1],u=(t-a[1])/dt;
  if(a[0]===0)return a[2];if(a[0]===1)return a[2]+(b[2]-a[2])*u;const u2=u*u,u3=u2*u;return a[2]*(2*u3-3*u2+1)+b[2]*(3*u2-2*u3)+dt*(a[4]*(u3-2*u2+u)+b[3]*(u3-u2))}
function coli(d){const v=new DataView(d.buffer,d.byteOffset,d.byteLength),I=o=>v.getUint32(o),F=(o,n)=>Array.from({length:n},(_,k)=>v.getFloat32(o+4*k)),str=o=>{let s='';while(o&&d[o])s+=String.fromCharCode(d[o++]);return s},objs=[],path=[];
  const n=I(0x48),p=I(0x54);
  for(let i=0;i<n;i++){const q=p+i*0x40,so=I(q+8),ln=I(so+4),l=I(so+8),flags=I(q),names=[];for(let k=0;k<ln;k++)names.push(str(I(l+k*16+4)));
    const o={i,flags,mode:I(q+4),names,skel:!!I(q+0x38),col:I(so+12),pos:F(q+12,3),rot:[0,1,2].map(k=>v.getInt16(q+0x18+k*2)*360/65536),scale:F(q+0x20,3),m:null,anim:null,scroll:null};
    if(I(q+0x3c))o.m=F(I(q+0x3c),12);else o.m=trs(o.pos,o.rot,o.scale);o.fixed=!!I(q+0x3c);
    const s=I(q+0x34);if(s&&flags&0x1e000){o.scroll=[0,1,2,3].map(k=>I(s+4*k)?F(I(s+4*k),2):[0,0])}
    const a=I(q+0x30);if(a){const K=[];for(let k=0;k<11;k++){const c=I(a+0x1c+k*24+16),kp=I(a+0x1c+k*24+20),r=[];if(kp)for(let j=0;j<c;j++)r.push([I(kp+j*20),...F(kp+j*20+4,4)]);K.push(r)}if(K.some(k=>k.length))o.anim={mask:I(a+0x18),start:v.getFloat32(a),end:v.getFloat32(a+4),K}}
    objs.push(o)}
  // which side of the road is up, straight from the game's own track pieces: each is moved by curves along the lap and carries the pieces below it
  const G=o=>v.getFloat32(o),curve=(o,n,t)=>{let a=0;while(a<n-1&&G(o+(a+1)*20+4)<=t)a++;const k=o+a*20;if(a===n-1||t<=G(k+4))return G(k+8);const z=k+20,t0=G(k+4),dt=G(z+4)-t0,u=(t-t0)/dt,e=I(k),x=G(k+8),y=G(z+8);if(!e)return x;if(e===1)return x+(y-x)*u;const m0=G(k+16)*dt,m1=G(z+12)*dt,u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*x+(u3-2*u2+u)*m0+(3*u2-2*u3)*y+(u3-u2)*m1};
  const piece=(q,t)=>{const V=F(q+0x14,9),c=I(q+4);if(c)for(let i=0;i<9;i++){const n=I(c+i*4),o=I(c+36+i*4);if(n&&o)V[i]=curve(o,n,t)}return trs(V.slice(6),V.slice(3,6),V.slice(0,3))},join=(A,B)=>{if(!A)return B;const C=[];for(let r=0;r<3;r++)for(let c=0;c<4;c++)C.push(A[r*4]*B[c]+A[r*4+1]*B[4+c]+A[r*4+2]*B[8+c]+(c===3?A[r*4+3]:0));return C};
  let rims=[];const upOf=(g,k)=>{const t0=G(k),t1=G(k+4),c=F(k+24,3),w=G(k+72),T=[0,.25,.5,.75,1].map(x=>t0+(t1-t0)*x);let best=null,rimq=null;const c1=F(k+52,3),go=(q,P,l,ch)=>{const M=T.map((t,i)=>join(P&&P[i],piece(q,t))),m=M[0],d=Math.hypot(m[3]-c[0],m[7]-c[1],m[11]-c[2]),e=Math.round(Math.min(d,1e6))*1e4+Math.min(9e3,Math.abs(Math.hypot(m[0],m[4],m[8])-w));if(d<60&&(!best||e<=best.e+1e-3))best={e,M};const z=M[4],e2=e+Math.min(1e5,Math.hypot(z[3]-c1[0],z[7]-c1[1],z[11]-c1[2]))*1e4;if(d<60&&(!rimq||e2<=rimq.e+1e-3))rimq={e:e2,C:[...ch,q],d:Math.hypot(z[3]-c1[0],z[7]-c1[1],z[11]-c1[2])};if(l<9)for(let i=0,n=I(q+12),z=I(q+16);i<n;i++)go(z+i*0x50,M,l+1,[...ch,q])};go(g,null,0,[]);if(!best)return null;const U=best.M.map(m=>{/* from the other two axes: a bumpy piece can squash its own height to nothing or below */const y=[m[6]*m[8]-m[10]*m[4],m[10]*m[0]-m[2]*m[8],m[2]*m[4]-m[6]*m[0]],l=Math.hypot(...y);return y.map(c=>c/l)});/* the two edges of the piece, exactly where the game has them */const E=[],nn=Math.max(8,Math.min(60,Math.ceil(Math.hypot(c1[0]-c[0],c1[1]-c[1],c1[2]-c[2])/16)));for(let i=0;i<=nn;i++){const t=t0+(t1-t0)*i/nn;let m=null;for(const q of rimq.C)m=join(m,piece(q,t));E.push([.5,-.5].map(h=>[m[3]+m[0]*h,m[7]+m[4]*h,m[11]+m[8]*h]))}rims.push(E.flat(2).every(isFinite)&&rimq.d<60?E:null);return U.every(u=>u.every(isFinite))?U:null};
  const tn=I(8),tp=I(12),edge=[],d_=d;for(let i=0;i<tn;i++){const c=I(tp+i*12),cp=I(tp+i*12+4);const a=[];{let R=0,L=0,Z=0,H=0,Y=0;/* a piece with strips laid on it (dirt, slopes, the bowl of a half pipe) keeps the rails itself, its strips have none */const go=(q,d)=>{const n=I(q+12),w=I(q+16);R=Math.max(R,v.getFloat32(q+0x3c));L=Math.max(L,v.getFloat32(q+0x40));if(d_[q+3]===2)H=1;if(d_[q+3]&1)Y=1;if(!n||d>8){const t=d_[q],z=d_[q+3];if(t===1||z)Z=1}else for(let i=0;i<n;i++)go(w+i*0x50,d+1)};const g=I(tp+i*12+8);if(g)go(g,0);const up=[],rim=[];if(g)for(let k=0;k<c;k++){rims=[];up.push(upOf(g,cp+k*0x50));rim.push(rims[0]||null)}edge.push({rim,rail:[R,L],round:Z,cyl:!!Y,half:!!H,up})}for(let k=0;k<c;k++){const f=F(cp+k*0x50,19);a.push({n:f.slice(3,6),p:f.slice(6,9),e:f.slice(13,16),w:f[18]})}path.push(a)}
  // fog: distance curves and colour; every shipped course holds one constant value per curve
  let fog=null;const fa=I(0x80),fb=I(0x84);if(fa){const c=[0,1,2,3,4].map(k=>I(fa+8*k)?v.getFloat32(I(fa+8*k+4)+8):0);fog={type:fb?d[fb]:4,start:c[0],end:c[1],col:c.slice(2)}}
  const roof=[];for(let i=0,n=I(0x9c),z=I(0xa0);i<n;i++){const q=z+i*36;if(I(q+32)&1)roof.push({c:F(q,3),h:F(q+0x14,3).map(x=>x*5),yaw:v.getInt16(q+14)*360/65536})}return{objs,path,fog,edge,roof}}
const when=(o,frame)=>{const{start,end}=o.anim,len=end-start||1;return(start+((frame%len)+len)%len)/60};
function pose(o,frame){ // null = hidden at this moment
  if(!o.anim)return o.m;const{start,end,K}=o.anim,len=end-start||1,t=(start+((frame%len)+len)%len)/60,c=(k,d)=>{const x=curve(K[k],t);return x===null?d:x};
  if(c(9,1)<.5||c(10,0)>=1)return null;if(!K.slice(0,9).some(k=>k.length))return o.m;
  return trs([0,1,2].map(k=>c(6+k,o.pos[k])),[0,1,2].map(k=>c(3+k,o.rot[k])),[0,1,2].map(k=>c(k,o.scale[k])))}
const api={half,FMT,levelSize,unlz,lz,tpl,decode,encode,encodeLevel,gma,meshes,coli,pose,when,trs,curve};
if(typeof module!=='undefined')module.exports=api;else root.GX=api})(this);
