'use strict';
// What the sea of a track is made of. The shapes stay as they are; the pieces of water get one plain material each and the sea's own ripple picture is drawn anew.
// The picture takes the place of the old one, so this costs no memory. All pictures are made here by calculation, nothing comes from a file.
(root=>{
const GX=root.GX||global.GX,SEA=/^OCE_(OCEAN|UMI)_/,FALL=/^OCE_(C27_)?CASCADE/,RAYS=/^OCN_LIGHT/;
// flow: the surface drifts like the water did. fall: what comes down the waterfalls still falls. big = how much larger the pattern lies than the ripples
const KINDS={lava:{name:'Lava',flow:1,fall:1,big:.5},snow:{name:'Snow',big:.4},ice:{name:'Ice',big:.4},sand:{name:'Sand',fall:1,big:.5},slime:{name:'Green slime',flow:1,fall:1,big:.5},clouds:{name:'Clouds',flow:1,fall:1,big:.3},metal:{name:'Liquid metal',flow:1,fall:1,big:.5}};
const clean=k=>typeof k==='string'&&Object.hasOwn(KINDS,k)?k:undefined;
const mod=(a,b)=>((a%b)+b)%b,H=(i,j,k)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,1274126177)|0;h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296},ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),mul=(a,k)=>a.map(x=>x*k);
const n2=(x,y,p,s)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,U=u*u*(3-2*u),V=v*v*(3-2*v),h=(a,b)=>H(mod(i+a,p),mod(j+b,p),s);return(h(0,0)*(1-U)+h(1,0)*U)*(1-V)+(h(0,1)*(1-U)+h(1,1)*U)*V},fb=(x,y,p,s,o=5)=>{let v=0,a=.5,t=0;for(let k=0;k<o;k++){v+=a*n2(x*p,y*p,p,s+k);t+=a;a*=.55;p*=2}return v/t};
// how far the nearest border between cells is, and which cell it is
const cell=(x,y,p,s)=>{x*=p;y*=p;const i=Math.floor(x),j=Math.floor(y);let a=9,b=9,id=0;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){const c=mod(i+u,p),e=mod(j+v,p),d=Math.hypot(i+u+.1+.8*H(c,e,s)-x,j+v+.1+.8*H(c,e,s+1)-y);if(d<a){b=a;a=d;id=H(c,e,s+2)}else if(d<b)b=d}return[b-a,id,a]};
const DRAW={
 lava(u,v){const w=fb(u,v,4,1),q=fb(u,v,5,31),x=u+(w-.5)*.16,y=v+(q-.5)*.16,[d,id]=cell(x,y,6,5),[e]=cell(x,y,14,9),f=fb(u,v,16,60,4),h=Math.max(ss(.2,.0,d),ss(.1,0,e)*.55*ss(.3,.75,w)),hot=Math.min(1,h+ss(.62,.8,w)*.75);let c=mul(mix([.2,.085,.06],[.38,.17,.11],f),.65+.6*id);c=mix(c,[.86,.17,.02],ss(.04,.4,hot));c=mix(c,[1,.5,.07],ss(.38,.75,hot));return mix(c,[1,.87,.42],ss(.72,1,hot))},
 snow(u,v){const e=.012,h=(a,b)=>fb(a,b,4,3,4)+.16*fb(a,b,14,20,3),d=(h(u+e,v+e*.6)-h(u,v))*13,f=fb(u,v,42,70,2);let c=mix([.93,.96,1],[.66,.77,.92],ss(-.15,.75,d+.22));c=mix(c,[1,1,1],ss(.05,.6,-d)*.8);return mul(c,.955+.09*f)},
 ice(u,v){const w=fb(u,v,4,2),x=u+(w-.5)*.1,y=v+(fb(u,v,4,41)-.5)*.1,[d,id]=cell(x,y,5,7),[e]=cell(x,y,13,17),f=fb(u,v,9,50,5);let c=mix([.36,.66,.84],[.72,.89,.97],f*.75+id*.3);c=mix(c,[.2,.47,.68],ss(.55,.8,w)*.5);c=mix(c,[.95,.99,1],Math.max(ss(.07,0,d),ss(.05,0,e)*.45));return mix(c,[1,1,1],ss(.62,.78,fb(u,v,6,90,5))*.7)},
 sand(u,v){const w=fb(u,v,3,4,4),r=Math.sin((v*15+u*4+(w-.5)*7)*Math.PI*2)*.5+.5,f=fb(u,v,48,80,2),b=fb(u,v,4,14,3);let c=mix([.68,.49,.29],[.94,.79,.54],r*.55+b*.45);return mul(c,.88+.24*f)},
 slime(u,v){const w=fb(u,v,4,6,4),x=u+(w-.5)*.35,y=v+(fb(u,v,4,46,4)-.5)*.35,f=fb(x,y,6,11,4),[,id,r]=cell(u,v,9,21);let c=mix([.06,.27,.05],[.36,.78,.1],ss(.3,.7,f));c=mix(c,[.8,1,.32],ss(.62,.8,f)*.8);if(id>.62){const s=.16+.24*(id-.62)/.38;c=mix(c,[.7,.98,.3],ss(.05,.01,Math.abs(r-s))*.9);c=mix(c,mul(c,1.18),ss(s,s-.05,r))}return c},
 clouds(u,v){const w=fb(u,v,3,8,4),x=u+(w-.5)*.2,y=v+(fb(u,v,3,38,4)-.5)*.2,h=(a,b)=>fb(a,b,4,12,5),e=.02,f=h(x,y),d=(f-h(x-e,y-e))*7;let c=mix([.52,.63,.8],[.95,.97,1],ss(.3,.66,f));return mix(c,[1,1,1],ss(0,.6,d)*.6)},
 metal(u,v){const w=fb(u,v,3,9,4),x=u+(w-.5)*.5,y=v+(fb(u,v,3,49,4)-.5)*.5,f=fb(x,y,4,15,3),s=Math.sin(f*26)*.5+.5;let c=mix([.17,.19,.25],[.74,.78,.86],s);return mix(c,[1,1,1],ss(.86,1,s)*.8)}};
const drawn=new Map;
function picture(kind,w,h){const k=kind+w+'x'+h;let p=drawn.get(k);if(p)return p;p=new Uint8ClampedArray(w*h*4);const f=DRAW[kind];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=[0,0,0];for(const[a,b]of[[.25,.25],[.75,.75]]){const q=f((x+a)/w,(y+b)/h);for(let k=0;k<3;k++)c[k]+=Math.max(0,Math.min(1,q[k]))/2}const i=(y*w+x)*4;for(let k=0;k<3;k++)p[i+k]=c[k]*255;p[i+3]=255}drawn.set(k,p);return p}
// the ripples lie flat over the sea: u = a*x+b, v = a*z+b
const slope=(h,k)=>{let lo=null,hi=null;for(let j=0;j<h.v.length;j+=16){const p=[h.v[j+k],h.v[j+10+(k>>1)]];if(!lo||p[0]<lo[0])lo=p;if(!hi||p[0]>hi[0])hi=p}const a=(hi[1]-lo[1])/(hi[0]-lo[0]||1);return[a,lo[1]-a*lo[0]]};
// the ripple picture of a file with a sea in it, or null
// does the surface lie over this point of the ground plan
const over=(h,x,z)=>{for(let j=0;j<h.v.length;j+=48){const V=h.v,a=V[j],b=V[j+2],c=V[j+16],d=V[j+18],e=V[j+32],f=V[j+34],D=(d-f)*(a-e)+(e-c)*(b-f);if(Math.abs(D)<1)continue;const u=((d-f)*(x-e)+(e-c)*(z-f))/D,v=((f-b)*(x-e)+(a-e)*(z-f))/D;if(u>-1e-4&&v>-1e-4&&u+v<1.0001)return true}return false};
const seas=new WeakMap;
function find(g){let r=seas.get(g);if(r!==undefined)return r;r=null;const M=GX.gma(g),m=M.find(m=>/^OCE_OCEAN_C\d+_ltmp/.test(m.name));if(m){const h=GX.meshes(g,m)[0];r={top:h,tex:h.layers[0].tex,at:[slope(h,0),slope(h,2)],wet:M.filter(m=>SEA.test(m.name)||FALL.test(m.name)),rays:M.filter(m=>RAYS.test(m.name))}}seas.set(g,r);return r}
const made=new WeakMap;
function skin(SW,WATER,g,kind){kind=clean(kind);const S=kind&&find(g);if(!S)return null;let K=made.get(g);if(!K)made.set(g,K={});if(K[kind])return K[kind];const D=KINDS[kind],rep={};
  // what is no longer wanted (beams of light under the sea, the lower sheet) shrinks to nothing, because the game looks these models up by name
  const gone=SW.makeModel([{tex:S.tex,rf:3,strips:[[[0,0,0],[.01,0,0],[0,0,.01]].map(p=>[...p,0,1,0,0,0])]}]);
  for(const m of S.wet){const fall=FALL.test(m.name),parts=[];GX.meshes(g,m).forEach((h,i)=>{/* foam and glitter that lay over the water go */if(!fall&&i||h.rf&0x60||!h.v.length)return;const top=fall&&!i,run=fall&&!top?D.fall:D.flow,l=h.layers[0],T=[],/* the water at the brink lies in the same pattern as the sea it runs out of */f=top?Math.abs(S.at[0][0]/(slope(h,0)[0]||1)):1;for(let j=0;j<h.v.length;j+=48){/* the sheet that showed the sea from below lies right under the surface, which now shows from both sides */if(/^OCE_UMI/.test(m.name)){const p=[0,1,2].map(q=>[h.v[j+q*16],h.v[j+q*16+2]]),C=w=>[0,1].map(q=>p[0][q]*w[0]+p[1][q]*w[1]+p[2][q]*w[2]);if([[.34,.33,.33],[.9,.05,.05],[.05,.9,.05],[.05,.05,.9]].every(w=>over(S.top,...C(w))))continue}T.push([0,16,32].map(k=>{const v=h.v.subarray(j+k,j+k+16);const[u,w]=fall?top?[v[10]*f,(v[11]-1)*f+1]:[v[10],v[11]]:[v[0]*S.at[0][0]+S.at[0][1],v[2]*S.at[1][0]+S.at[1][1]];return[v[0],v[1],v[2],v[3],v[4],v[5],u*D.big,w*D.big]}))}if(T.length)parts.push({tex:S.tex,rf:3,fl:0x7d4|(run?0x20000:0),lb:0x30|(run?l.blend&0x300:0),strips:SW.strips(T)})});rep[m.name]=!parts.length?gone:SW.makeModel(parts)}
  for(const m of S.rays)rep[m.name]=gone;
  return K[kind]=WATER.put(g,rep)}
const api={KINDS,clean,picture,find,skin};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LIQ=api})(typeof self!=='undefined'?self:globalThis);
