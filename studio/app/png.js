// Exact 8-bit PNG reading and writing (a browser canvas would alter see-through pixels).
(function(root){'use strict';
const T=new Uint32Array(256).map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n});
const crc=b=>{let c=~0;for(const x of b)c=T[(c^x)&255]^c>>>8;return~c>>>0};
const pipe=async(b,s)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
async function write(px,w,h){const raw=new Uint8Array(h*(w*4+1));for(let y=0;y<h;y++)raw.set(px.subarray(y*w*4,(y+1)*w*4),y*(w*4+1)+1);
  const z=await pipe(raw,new CompressionStream('deflate')),parts=[new Uint8Array([137,80,78,71,13,10,26,10])];
  const chunk=(t,d)=>{const b=new Uint8Array(12+d.length),v=new DataView(b.buffer);v.setUint32(0,d.length);for(let i=0;i<4;i++)b[4+i]=t.charCodeAt(i);b.set(d,8);v.setUint32(8+d.length,crc(b.subarray(4,8+d.length)));parts.push(b)};
  const H=new Uint8Array(13),v=new DataView(H.buffer);v.setUint32(0,w);v.setUint32(4,h);H[8]=8;H[9]=6;chunk('IHDR',H);chunk('IDAT',z);chunk('IEND',new Uint8Array());
  const n=parts.reduce((s,p)=>s+p.length,0),o=new Uint8Array(n);let q=0;for(const p of parts){o.set(p,q);q+=p.length}return o}
async function read(b){ // null when the PNG uses a rarer variant (16-bit, interlaced, ...)
  const v=new DataView(b.buffer,b.byteOffset,b.byteLength);if(v.getUint32(0)!==0x89504e47)return null;let p=8,w,h,ct,pal,tr;const D=[];
  while(p+8<=b.length){const n=v.getUint32(p),t=String.fromCharCode(...b.subarray(p+4,p+8)),d=b.subarray(p+8,p+8+n);p+=12+n;
    if(t==='IHDR'){w=v.getUint32(16);h=v.getUint32(20);ct=d[9];if(d[8]!==8||d[12])return null}else if(t==='PLTE')pal=d;else if(t==='tRNS')tr=d;else if(t==='IDAT')D.push(d);else if(t==='IEND')break}
  if(tr&&ct!==3)return null;const c={0:1,2:3,3:1,4:2,6:4}[ct],R=await pipe(new Blob(D),new DecompressionStream('deflate')),s=w*c,o=new Uint8ClampedArray(w*h*4);let a=new Uint8Array(s);
  for(let y=0,q=0;y<h;y++){const f=R[q++],l=R.subarray(q,q+s);q+=s;
    for(let i=0;i<s;i++){const L=i>=c?l[i-c]:0,U=a[i],C=i>=c?a[i-c]:0;let e=0;if(f===1)e=L;else if(f===2)e=U;else if(f===3)e=L+U>>1;else if(f===4){const z=L+U-C,x=Math.abs(z-L),y=Math.abs(z-U),k=Math.abs(z-C);e=x<=y&&x<=k?L:y<=k?U:C}l[i]+=e}
    for(let x=0;x<w;x++){const k=(y*w+x)*4,i=x*c;if(ct===3){const j=l[i];o[k]=pal[j*3];o[k+1]=pal[j*3+1];o[k+2]=pal[j*3+2];o[k+3]=tr&&j<tr.length?tr[j]:255}
      else if(c<3){o[k]=o[k+1]=o[k+2]=l[i];o[k+3]=c===2?l[i+1]:255}else{o[k]=l[i];o[k+1]=l[i+1];o[k+2]=l[i+2];o[k+3]=c===4?l[i+3]:255}}a=l}
  return{px:o,w,h}}
const api={read,write};if(typeof module!=='undefined')module.exports=api;else root.PNG=api})(this);
