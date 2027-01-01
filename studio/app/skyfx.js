// Moving things from the skies of the game (drifting cloud layers, ships, birds, meteors, lasers) as extras for any track, whatever its sky theme is.
// Only what a sky model or an animated object already does by itself in the game is used, so the game needs no new code for them.
(function(root){'use strict';
// n = the track it comes from; get = [model, parts of it (null = all), most copies]; dome = a layer around everything, else something that flies over the track
const FX={
 mclouds:{name:'Glowing clouds low over the horizon',from:'Mute City',n:'01',dome:1,get:[['MUT_GROUND_A',[1],1]]},
 mbands:{name:'Blue mist around the horizon',from:'Mute City',n:'01',dome:1,get:[['MUT_GROUND_A',[2],1]]},
 mveil:{name:'Drifting coloured nebula',from:'Mute City',n:'01',dome:1,get:[['MUT_GROUND_A',[3],1]]},
 mstars:{name:'Star clusters',from:'Mute City',n:'01',dome:1,get:[['MUT_STARS_A',null,6]]},
 racing:{name:'Fast racing white clouds',from:'Lightning',n:'08',dome:1,add:'LIG_GROUND_A'},
 aster:{name:'Tumbling asteroids',from:'Outer Space',n:'32',s:2.6,get:[['MET_AST_S02',null,5]]},
 rockets:{name:'Rocket trails',from:'Outer Space',n:'32',s:.7,get:[['MET_ROCKET03',null,4]]},
 plane:{name:'Space planes',from:'Cosmo Terminal',n:'24',get:[['SPACE_PLANE',null,3]],kb:263},
 colony:{name:'Turning space colonies',from:'Cosmo Terminal',n:'24',s:.42,rel:1,get:[['ELV_COLONY',null,4]],kb:157},
 jupiter:{name:'Giant planet',from:'Cosmo Terminal',n:'24',s:.19,at:[5000,5200,8800],get:[['ELV_JUPITER',null,1]],kb:514},
 sun:{name:'Glowing sun',from:'Sand Ocean',n:'25',dome:1,get:[['SAN_SUN01',null,2]]},
 liner:{name:'Great airship',from:'Port Town',n:'13',get:[['L_SHIP_L1_LOD',null,1]],kb:283},
 ships:{name:'Small ships passing by',from:'Port Town',n:'13',k:3.2,get:[['S_SHIP01',null,5]]},
 oships:{name:'Seaside hover ships',from:'Big Blue',n:'14',k:2.6,get:[['OCE_SHIP_A_LOD',null,6]],kb:113},
 cars:{name:'Lanes of flying cars',from:'Aeropolis',n:'31',k:2.2,get:[['TOW_AIRCAR2_A_LOD',null,24]]},
 beams:{name:'Swinging searchlights',from:'Casino Palace',n:'16',rel:1,get:[['BEAM01',null,10],['BEAM03',null,4]]},
 laser:{name:'Laser show',from:'Casino Palace',n:'16',rel:1,get:[['LASER_GCLOGO',null,3]]},
 // of the Studio's own making: light and cloud from plain coloured shapes, without any texture (new ones go at the end, as an object's number hangs on its place here)
 shoot:{name:'Shooting stars',from:'New',own:1},
 shower:{name:'Meteor shower',from:'Outer Space and new',own:1},
 storm:{name:'Storm clouds',from:'Lightning and new',n:'08',dome:1,add:'LIG_GROUND_A',dark:1},
 fireworks:{name:'Fireworks',from:'New',own:1,show:1},
 blasts:{name:'Mid-air explosions',from:'New',own:1,show:1},
 wind:{name:'Windstorm with tornadoes',from:'New',own:1,show:1},
 snow:{name:'Snowstorm',from:'New',own:1,show:1}};
// one light on a straight way, seen from the middle of the track: a = where it begins, b = where it ends, len and wide = its size, t0 = when, d = how long, P = one round (seconds).
// It grows out of nothing, flies and burns out; the rest of the round it is hidden
function flight(SW,i,a,b,len,wide,t0,d,P,mid){const nrm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},X=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],z=nrm(b.map((x,k)=>x-a[k])),x=nrm(X(z,a.map((v,k)=>(v+b[k])/2-mid[k]))),y=X(z,x),w=wide;
 const o=SW.still([x[0]*w,y[0]*w,z[0]*len,a[0],x[1]*w,y[1]*w,z[1]*len,a[1],x[2]*w,y[2]*w,z[2]*len,a[2]],i,0x20000f),L=(...q)=>q.map(([t,v])=>[1,t,v,0,0]),t1=t0+d,K=[[],[],L([0,len*.02],[t0,len*.02],[t0+d*.35,len],[t0+d*.75,len],[t1,len*.05],[P,len*.05]),[],[],[],...[0,1,2].map(k=>{const v=(b[k]-a[k])/d;return L([0,a[k]],[t0,a[k]],[t1,b[k]],[P,b[k]])}),[[0,0,0,0,0],[0,t0,1,0,0],[0,t1,0,0,0],[0,P,0,0,0]],[]];
 return{...o,anim:{mask:0x10000,start:0,end:P*60,K}}}
// the shape of such a light: head at 0, tail along -z, one unit long. R = rows of [z, half width, red, green, blue, strength]
function streak(SW,name,R){const rows=R.map(([z,w,r,g,b,a])=>[[-w,0,z,0,1,0,0,0,r,g,b,0],[0,0,z,0,1,0,0,0,r,g,b,a],[w,0,z,0,1,0,0,0,r,g,b,0]]),strips=[];for(let i=0;i+1<rows.length;i++)for(const k of[0,1])strips.push([rows[i][k],rows[i][k+1],rows[i+1][k],rows[i+1][k+1]]);return SW.buildGma([{name,data:SW.makeModel([{bare:true,rf:0x67,src:0x14,mat:[255,255,255],amb:[255,255,255],alpha:true,col:true,strips}])}])}
const LIGHT={shoot:[[.03,0,1,1,1,0],[.01,.7,1,1,1,1],[-.02,1,1,1,1,1],[-.1,.5,.85,.93,1,.8],[-.45,.28,.55,.75,1,.35],[-1,.06,.3,.5,1,0]],
 shower:[[.04,0,1,.9,.6,0],[.02,.75,1,1,.85,1],[-.03,1,1,.95,.7,1],[-.12,.8,1,.72,.3,.85],[-.4,.55,1,.42,.12,.45],[-.75,.4,.7,.2,.08,.16],[-1,.3,.4,.1,.05,0]]};
// where and when each one flies: all well outside the track and above it, so none can cross the road or stand behind a machine
function lights(SW,T,k,id,tT,half){let s=k==='shoot'?71:29;const R=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},out=[],top=T.hi[1],n=k==='shoot'?18:20;
 for(let i=0;i<n;i++){const g=(i+R()*.7)/n*6.283*(k==='shoot'?5:3),r=half+4200+2200*R(),side=R()<.5?-1:1,at=(a,h)=>[tT[0]+Math.sin(a)*r,h,tT[2]+Math.cos(a)*r];
  if(k==='shoot'){const h=top+1300+1900*R(),P=9+10*R(),d=.75+.5*R(),t0=.2+(P-d-.4)*R(),turn=(2300+1300*R())/r;out.push(flight(SW,id+i,at(g,h),at(g+side*turn,h-500-700*R()),1300+700*R(),34+16*R(),t0,d,P,tT))}
  else{const h=top+2600+1300*R(),P=8+8*R(),d=2.6+1.6*R(),t0=.2+(P-d-.4)*R(),turn=(900+1100*R())/r*(R()<.8?1:-1);out.push(flight(SW,id+i,at(g,h),at(g+turn,top+350+500*R()),1100+900*R(),70+45*R(),t0,d,P,tT))}}
 return out}
// ---- fireworks, explosions, tornadoes and snow: shapes of plain colour that grow, turn, fall and fade by the game's own animation curves
const rnd=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},TAU=Math.PI*2,mix=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t),V=(x,y,z,c,a)=>[x,y,z,0,1,0,0,0,c[0],c[1],c[2],a];
// glow = light added to the picture, else a see-through cloud in front of it
// A thing with a fade curve loses the clearness of its corners in the game: soft rims turn hard. Light is added to the sky, so there the colour itself runs out to black instead; it looks the same with and without the curve
const lum=S=>S.map(s=>s.map(v=>{const n=v.length,a=v[n-1];return[...v.slice(0,n-4),v[n-4]*a,v[n-3]*a,v[n-2]*a,1]}));
const shape=(SW,name,strips,glow)=>(strips=glow?lum(strips):strips,SW.buildGma)([{name,data:SW.makeModel([{bare:true,rf:0x67,src:glow?0x14:0x54,mat:[255,255,255],amb:[255,255,255],alpha:true,col:true,strips}])}]);
// a soft round spot facing z: strongest in the middle, nothing at its rim
function spot(out,x,y,z,r,c0,c1,a,n=10){const p=(k,q)=>[x+Math.sin(k/n*TAU)*r*q,y+Math.cos(k/n*TAU)*r*q,z],m=mix(c0,c1,.55),A=[],B=[];for(let k=0;k<=n;k++){A.push(V(...p(k,.5),m,a*.62),V(x,y,z,c0,a));B.push(V(...p(k,1),c1,0),V(...p(k,.5),m,a*.62))}out.push(A,B)}
// a flash: the same, but falling off so softly that it has no visible rim even against a bright sky
function flash(out,z,c0,c1,n=18){const R=[[0,.85],[.12,.62],[.28,.36],[.48,.16],[.72,.05],[1,0]];for(let i=0;i+1<R.length;i++){const s=[];for(let k=0;k<=n;k++)for(const[q,a]of[R[i],R[i+1]]){const m=mix(c0,c1,Math.min(1,q*1.6)),d=Math.min(1,.35+a*1.3)*(q<1?1:0);s.push(V(Math.sin(k/n*TAU)*q,Math.cos(k/n*TAU)*q,z,m.map(x=>x*d),a))}out.push(s)}}
// a ball of sparks: every trail points away from the middle, its flat side towards z. sag = how far the far ends hang down
function sparks(n,seed,C,{from=.3,w=.012,sag=.12,var:vr=.25,flat=1}={}){const R=rnd(seed),out=[];for(let i=0;i<n;i++){const u=1-2*(i+.5)/n,g=i*2.39996+R()*.3,q=Math.sqrt(1-u*u),d=[q*Math.cos(g),u*flat,q*Math.sin(g)],l=1-vr*R(),L=Math.hypot(d[0],d[1])||1,s=[-d[1]/L,d[0]/L,0],rows=[[from,.3,C[2],0],[from+(1-from)*.5,.7,C[1],.55],[.93,1.5,C[0],1],[1,.2,C[0],0]].map(([t,k,c,a])=>{const p=[d[0]*t*l,d[1]*t*l-sag*t*t,d[2]*t*l],h=w*k;return[V(p[0]-s[0]*h,p[1]-s[1]*h,p[2],c,0),V(...p,c,a),V(p[0]+s[0]*h,p[1]+s[1]*h,p[2],c,0)]});for(const k of[0,1]){const z=[];for(const o of rows)z.push(o[k],o[k+1]);out.push(z)}}return out}
// one thing: where, which way it looks, and its curves. c = {s:size, y:height, x:, z:, ry:turning, on:[from,to], fade:} , each a list of [second, value]; fade 0 = solid, 1 = gone
function thing(SW,i,p,yaw,s,P,c){const S=Array.isArray(s)?s:[s,s,s],C=Math.cos(yaw),Z=Math.sin(yaw),o=SW.still([C*S[0],0,Z*S[2],p[0],0,S[1],0,p[1],-Z*S[0],0,C*S[2],p[2]],i,0x20000f),deg=yaw*180/Math.PI,K=Array.from({length:11},()=>[]),L=q=>q.map(([t,v])=>[1,t,v,0,0]),whole=q=>[...(q[0][0]>0?[[0,q[0][1]]]:[]),...q,...(q[q.length-1][0]<P?[[P,q[q.length-1][1]]]:[])];o.rot=[0,deg,0];
 for(const k of[0,1,2]){const q=c['s'+'xyz'[k]]||c.s;K[k]=q?L(whole(q.map(([t,v])=>[t,v*S[k]]))):[]}
 K[4]=c.ry?L(whole(c.ry.map(([t,v])=>[t,deg+v]))):[];K[6]=c.x?L(whole(c.x)):[];K[7]=c.y?L(whole(c.y)):[];K[8]=c.z?L(whole(c.z)):[];
 if(c.on)K[9]=[[0,0,c.on[0]>0?0:1,0,0],...(c.on[0]>0?[[0,c.on[0],1,0,0]]:[]),...(c.on[1]<P?[[0,c.on[1],0,0,0]]:[]),[0,P,c.on[1]<P?0:1,0,0]];if(c.fade)K[10]=L(whole(c.fade));
 return{...o,anim:{mask:0x10000,start:0,end:P*60,K}}}
const HUES=[[[1,.86,.42],[1,.62,.1],[.85,.25,.02]],[[1,.4,.32],[1,.1,.07],[.6,.01,.05]],[[.5,1,.5],[.1,1,.2],[.01,.5,.15]],[[.5,.68,1],[.14,.34,1],[.2,.06,.85]],[[1,.55,.95],[1,.16,.8],[.5,.03,.7]]];
const FACE=(p,tT)=>Math.atan2(tT[0]-p[0],tT[2]-p[2]);
// what each one is made of: [model name, model, thing, how far it reaches from its place, a cloud?]. lite = 1 or 2: with fewer pieces, for a track that has next to no memory left
const SHOW={
 fireworks(SW,T,id,tT,half,lite=0){const R=rnd(17),out=[],up=streak(SW,'SKYFX_fwup',[[.03,0,1,.9,.6,0],[.01,.8,1,.95,.8,1],[-.02,1,1,.9,.6,1],[-.3,.6,1,.6,.2,.5],[-1,.3,.6,.25,.05,0]]),B=HUES.slice(0,[5,3,2][lite]).map((c,k)=>shape(SW,'SKYFX_fw'+k,sparks([58,42,30][lite],k+3,c,{w:[.019,.022,.026][lite]}),1)),fl=[];flash(fl,0,[1,1,1],[1,.85,.6]);const F=shape(SW,'SKYFX_fwlit',fl,1),n=[10,8,6][lite];
  for(let i=0;i<n;i++){const g=(i+R()*.6)/n*TAU*3,d=half+3300+900*R(),x=tT[0]+Math.sin(g)*d,z=tT[2]+Math.cos(g)*d,y=T.hi[1]+1250+1500*R(),P=5+3*R(),t0=.1+R()*(P-4.7),t1=t0+1.15,r=1050+550*R(),h=i%B.length,k=(i*2+1)%B.length,p=[x,y,z],w=FACE(p,tT);
   out.push(['SKYFX_fwup',up,flight(SW,id++,[x-120+240*R(),y-1700,z],p,420,26,t0,1.15,P,tT),r]);
   out.push(['SKYFX_fw'+h,B[h],thing(SW,id++,p,w,r,P,{on:[t1,t1+3.2],s:[[t1,.04],[t1+.18,.5],[t1+.5,.8],[t1+1.2,.96],[t1+3.2,1.06]],y:[[t1,y],[t1+.6,y],[t1+3.2,y-r*.5]],fade:[[t1,0],[t1+1.1,.05],[t1+3.1,1]]}),r]);
   out.push(['SKYFX_fw'+k,B[k],thing(SW,id++,p,w+.7,r*.55,P,{on:[t1,t1+2.6],s:[[t1,.04],[t1+.25,.45],[t1+.7,.8],[t1+2.6,1.05]],y:[[t1,y],[t1+.6,y],[t1+2.6,y-r*.35]],fade:[[t1,0],[t1+.9,.05],[t1+2.5,1]]}),r]);
   out.push(['SKYFX_fwlit',F,thing(SW,id++,p,w,r*.9,P,{on:[t1,t1+.45],s:[[t1,.3],[t1+.1,1],[t1+.45,.8]],fade:[[t1,0],[t1+.08,.1],[t1+.44,1]]}),r])}return out},
 blasts(SW,T,id,tT,half,lite=0){const R=rnd(41),out=[],q=rnd(5),puffs=(n,c0,c1,a,sp,z=0)=>{const o=[];for(let i=0;i<n;i++){const g=q()*TAU,d=Math.sqrt(q())*sp;spot(o,Math.sin(g)*d,Math.cos(g)*d*.85,z+(i/n-.5)*.5,.42+.3*q(),c0(q()),c1(q()),a,9)}return o},fire=shape(SW,'SKYFX_blfire',puffs([13,8,5][lite],k=>mix([1,.95,.7],[1,.7,.25],k),k=>mix([1,.35,.05],[.7,.1,.02],k),.6,.6,.8),1),smoke=shape(SW,'SKYFX_blsmoke',puffs([15,9,6][lite],k=>mix([.42,.36,.32],[.17,.15,.15],k),k=>mix([.3,.26,.24],[.12,.11,.115],k),.8,.72)),fl=[];flash(fl,.9,[1,1,1],[1,.8,.5]);const lit=shape(SW,'SKYFX_bllit',fl,1),bits=shape(SW,'SKYFX_blbits',sparks([30,22,14][lite],9,[[1,.95,.75],[1,.6,.15],[.7,.15,.02]],{from:.45,w:.013,sag:.1,var:.5}),1),ring=[];{const n=26,A=[],B=[];for(let k=0;k<=n;k++){const x=Math.sin(k/n*TAU),y=Math.cos(k/n*TAU),v=(r,a)=>V(x*r,y*r*.34,0,[1,.8,.55],a);A.push(v(.93,.75),v(.78,0));B.push(v(1,0),v(.93,.75))}ring.push(A,B)}const wave=shape(SW,'SKYFX_blwave',ring,1),n=[8,6,5][lite];
  for(let i=0;i<n;i++){const g=(i+R()*.6)/n*TAU*3,d=half+3000+1100*R(),y=T.hi[1]+750+1500*R(),p=[tT[0]+Math.sin(g)*d,y,tT[2]+Math.cos(g)*d],P=8+5*R(),t=.2+R()*(P-7),r=560+380*R(),w=FACE(p,tT),add=(nm,m,s,c)=>out.push([nm,m,thing(SW,id++,p,w,s,P,c),r*2]);
   add('SKYFX_blsmoke',smoke,r*1.35,{on:[t+.12,t+6.4],s:[[t+.12,.25],[t+.7,.75],[t+2.5,1.05],[t+4.2,1.1],[t+6.4,.04]],y:[[t,y],[t+1,y+r*.1],[t+6.4,y+r*1.1]]/* it thins out by shrinking: smoke darkens, so it needs its soft rim and may not use the fade curve */});
   add('SKYFX_blfire',fire,r,{on:[t,t+1.9],s:[[t,.12],[t+.15,.7],[t+.5,1],[t+1.9,1.3]],y:[[t,y],[t+1.9,y+r*.25]],fade:[[t,0],[t+.4,.05],[t+1.85,1]]});
   add('SKYFX_blbits',bits,r*2.2,{on:[t,t+2.6],s:[[t,.05],[t+.25,.5],[t+.8,.85],[t+2.6,1.1]],y:[[t,y],[t+.6,y-r*.05],[t+2.6,y-r*.9]],fade:[[t,0],[t+1,.15],[t+2.5,1]]});
   add('SKYFX_blwave',wave,r*2.6,{on:[t+.05,t+1.1],s:[[t+.05,.1],[t+.4,.65],[t+1.1,1]],fade:[[t+.05,.2],[t+.4,.45],[t+1.05,1]]});
   add('SKYFX_bllit',lit,r*2.1,{on:[t,t+.5],s:[[t,.4],[t+.08,1],[t+.5,.75]],fade:[[t,0],[t+.1,.05],[t+.48,1]]})}return out},
 wind(SW,T,id,tT,half,lite=0){const R=rnd(23),out=[],q=rnd(77),N=[22,16,12][lite],M=[13,10,8][lite],hue=k=>mix([.2,.175,.15],[.6,.54,.46],k),funnel=(ph,st)=>{const S=[],at=(j,k)=>{const y=j/M,r=.035+.07*y+.3*y**3.2,g=k/N*TAU,bx=.012*Math.sin(y*9+ph)*y,bz=.012*Math.cos(y*8+ph*1.7)*y,s=.5+.5*Math.sin(g*st+y*(13+st*3)+ph),b=.5+.5*Math.sin(g*(st+3)-y*21+ph*2),a=Math.min(1,y/.07+.1)*Math.min(1,(1-y)/.28);return V(bx+Math.sin(g)*r,y,bz+Math.cos(g)*r,hue(s*.75+b*.25),a*(.12+.68*s*s))};for(let j=0;j<M;j++){const s=[];for(let k=0;k<=N;k++)s.push(at(j,k),at(j+1,k));S.push(s)}return S},A=shape(SW,'SKYFX_twa',funnel(0,2)),B=shape(SW,'SKYFX_twb',funnel(2.1,3)),
  /* the body: a soft flat column turned to the track, dense in the middle and gone at its edges; the turning bands lie around it */body=(()=>{const S=[],Q=[[-1,0],[-.62,.6],[-.2,.92],[.25,.92],[.66,.6],[1,0]],at=(j,k)=>{const y=j/M,r=(.035+.07*y+.3*y**3.2)*1.12,a=Math.min(1,y/.05+.2)*Math.min(1,(1-y)/.2);return V(Q[k][0]*r,y,0,hue(.5-.42*(Q[k][0]*.5+.5)+.12*Math.sin(y*17)),a*Q[k][1])};for(let k=0;k+1<Q.length;k++){const s=[];for(let j=0;j<=M;j++)s.push(at(j,k),at(j,k+1));S.push(s)}return S})(),
  skirt=[],cap=[],chips=[];const ns=[16,10,7][lite];for(let i=0;i<ns;i++){const g=i/ns*TAU+q()*.3,d=.45+.35*q();spot(skirt,Math.sin(g)*d,.1+.2*q(),Math.cos(g)*d,.3+.2*q(),hue(.35+.5*q()),hue(.3),.42,8)}for(const s of skirt.slice())skirt.push(s.map(v=>[v[2],v[1],-v[0],...v.slice(3)]));
  /* the cloud it hangs from: flat rings, darker below */{const n=24;const ring=(r0,r1,y0,y1,a0,a1)=>{const s=[];for(let k=0;k<=n;k++){const g=k/n*TAU,l=.5+.5*Math.sin(g*3+r0*9);s.push(V(Math.sin(g)*r0,y0,Math.cos(g)*r0,hue(.15+.4*l),a0*(.75+.25*l)),V(Math.sin(g)*r1,y1,Math.cos(g)*r1,hue(.25+.4*l),a1*(.75+.25*l)))}cap.push(s)};ring(.05,.3,.02,0,.75,.75);ring(.3,.62,0,.03,.75,.5);ring(.62,1,.03,.09,.5,0)}
  for(let i=0;i<[34,18,10][lite];i++){const g=q()*TAU,y=q()*.8,r=.1+.1*y+.34*y**2.4+.1*q(),e=.006+.008*q(),x=Math.sin(g)*r,z=Math.cos(g)*r,c=hue(q()*.35);chips.push([V(x-e,y-e,z,c,.95),V(x+e,y-e*.4,z+e,c,.95),V(x-e*.5,y+e,z-e,c,.95),V(x+e,y+e*.7,z,c,.95)])}
  const Y=shape(SW,'SKYFX_twbody',body),K=shape(SW,'SKYFX_twskirt',skirt),C=shape(SW,'SKYFX_twcap',cap),X=shape(SW,'SKYFX_twbits',chips),n=[5,4,3][lite],lo=T.lo[1]-500,H=Math.max(4200,(T.hi[1]-lo)+2800),P=24;
  for(let i=0;i<n;i++){const big=.75+.45*R(),h=H*big,g0=(i+R()*.5)/n*TAU,d=half+3400+h*.42+1000*R()/* always behind the fireworks and explosions: smoke would cut its outline out of them */,dir=R()<.5?-1:1,ph=R()*TAU,X_=[],Z_=[];for(let k=0;k<=8;k++){const g=g0+dir*.11*Math.sin(k/8*TAU+ph),e=d+260*Math.sin(k/4*TAU+ph);X_.push([k*P/8,tT[0]+Math.sin(g)*e]);Z_.push([k*P/8,tT[2]+Math.cos(g)*e])}
   const p=[X_[0][1],lo,Z_[0][1]],turn=v=>[[0,0],[P,360*v]],add=(nm,m,s,v,y=0)=>out.push([nm,m,thing(SW,id++,[p[0],lo+y,p[2]],v?i:FACE(p,tT),s,P,{x:X_,z:Z_,...(v?{ry:turn(v)}:{})}),h*.4]);
   /* the cloud first: the game draws in this order, and even the clear top of the funnel would cut it off */add('SKYFX_twcap',C,h*.62,-3,h*.93);add('SKYFX_twbody',Y,h,0);add('SKYFX_twb',B,[h*.72,h*.97,h*.72],-19);add('SKYFX_twa',A,h,-13);add('SKYFX_twskirt',K,h*.16,-8);add('SKYFX_twbits',X,h,-10)}return out},
 snow(SW,T,id,tT,half,lite=0){const R=rnd(61),out=[],q=rnd(8),per=420,dr=[150,60],flakes=[];/* one column of flakes: the same picture again every 420 units along its slanted fall, so the fall never jumps */
  for(let i=0;i<[120,84,56][lite];i++){const x=(q()-.5)*620,z=(q()-.5)*620,y=q()*per,e=2.2+3.6*q()**2,c=mix([1,1,1],[.86,.91,1],q()),a=.7+.3*q(),g=q()*3;for(let k=-1;k<2;k++){const X=x-dr[0]*k,Y=y+per*k,Z=z-dr[1]*k,u=Math.cos(g)*e,v=Math.sin(g)*e;flakes.push([V(X-u,Y,Z-v,c,a),V(X,Y-e,Z,c,a),V(X,Y+e,Z,c,a),V(X+u,Y,Z+v,c,a)])}}
  const M=shape(SW,'SKYFX_snow',flakes),D=pale(half),dome=shape(SW,'SKYFX_pale',D.strips);out.push(['SKYFX_pale',dome,{...SW.still([1,0,0,tT[0],0,1,0,tT[1],0,0,1,tT[2]],id++,0x20000f)},0,D.size]);
  const road=(T.P||[]).map(k=>({p:k.p,w:k.hw*2||120}));if(!road.length)return out;const spots=[],free=(x,z)=>road.every(k=>Math.hypot(k.p[0]-x,k.p[2]-z)>k.w+400)&&spots.every(k=>Math.hypot(k[0]-x,k[2]-z)>520);
  for(let t=0;t<900&&spots.length<[36,26,18][lite];t++){const k=road[Math.floor(R()*road.length)],g=R()*TAU,d=k.w+410+520*R(),x=k.p[0]+Math.sin(g)*d,z=k.p[2]+Math.cos(g)*d;if(free(x,z))spots.push([x,k.p[1]+60,z])}
  for(const p of spots){const P=1.9+.5*R();out.push(['SKYFX_snow',M,thing(SW,id++,p,0,1,P,{x:[[0,p[0]],[P,p[0]+dr[0]]],y:[[0,p[1]],[P,p[1]-per]],z:[[0,p[2]],[P,p[2]+dr[1]]]}),0,null,true])}return out}};
// an even, pale cover of cloud, thin at the horizon
function pale(half){const f=Math.max(1,(half+3000)/20000)*13000,D=[],EL=[-3,2,7,14,24,38,56,74,90],M=20,at=(e,j)=>{const g=j%M*TAU/M,r=e*Math.PI/180,x=Math.sin(g)*Math.cos(r),z=Math.cos(g)*Math.cos(r),l=1+.07*(Math.sin(x*5+1)*Math.sin(z*4+2)+Math.sin(x*11-z*7)*.6);return V(x*f,Math.sin(r)*f*.5,z*f,[.72*l,.77*l,.83*l],Math.max(0,Math.min(1,(e+3)/12))*.86)};for(let i=0;i+1<EL.length;i++){const s=[];for(let j=0;j<=M;j++)s.push(at(EL[i],j),at(EL[i+1],j));D.push(s)}return{strips:D,size:[f,f*.5]}}
const clean=a=>Array.isArray(a)?[...new Set(a.filter(k=>FX[k]))]:[],courses=a=>[...new Set(clean(a).map(k=>FX[k].n).filter(Boolean))];
// a layer its own sky already has
const same=(k,sky,own)=>!!FX[k].dome&&(sky||'').replace(/_mod_[a-z]{1,2}$/,'')===(own||'').replace(/_mod_[a-z]{1,2}$/,'')&&k!=='mstars'&&k!=='sun';
// what goes into the plan of track T. skyBg = the background file its sky comes from now
function build(SW,GX,T,ids,all,skyBg,lite=0){const add=[],paint=[];let bytes=0;const have=new Set;let id=9400;SW.classify(T);
 const tT=[0,1,2].map(k=>(T.lo[k]+T.hi[k])/2),half=Math.hypot(T.hi[0]-T.lo[0],T.hi[2]-T.lo[2])/2;
 const weigh=(S,file,name,H,keep,syn)=>{const F=S.files[file];F.T??=GX.tpl(F.tpl);const k=file+'|'+name+'|'+(keep||'');if(!have.has(k)){have.add(k);bytes+=200;for(const h of H)bytes+=syn?syn.length:h.e-h.o}for(const h of H)for(const l of h.layers){const q=file+'/'+l.tex;if(have.has(q))continue;have.add(q);const x=F.T[l.tex];bytes+=x.end-x.off}};
 for(const k of clean(ids)){const E=FX[k],S=all[E.n];id=9400+Object.keys(FX).indexOf(k)*40;
  if(E.show){const L=SHOW[k](SW,T,id,tT,half,lite),seen=new Set,per={fireworks:4,blasts:5,wind:6}[k]||1;let no=0;for(const[name,syn,o,far,dome,near]of L){const site=k+Math.floor(no++/per);if(!seen.has(name)){seen.add(name);bytes+=syn.length+200}bytes+=760+(o.anim?o.anim.K.reduce((n,q)=>n+q.length*20,0):0);add.push({o,name,course:T.n,file:T.st,own:true,keep:null,syn,sky:!near,nofog:!near,skyfx:k,...(dome?{dome}:{}),...(near?{near:true}:{}),far,site})}continue}
  if(E.own){const syn=streak(SW,'SKYFX_'+k,LIGHT[k]),L=lights(SW,T,k,id,tT,half);bytes+=syn.length+L.reduce((s,o)=>s+760+o.anim.K.reduce((n,q)=>n+q.length*20,0),0);for(const o of L)add.push({o,name:'SKYFX_'+k,course:T.n,file:T.st,own:true,keep:null,syn,sky:true,nofog:true,skyfx:k});continue}
  if(!S||k==='racing'&&ids.includes('storm')&&!same('storm',skyBg,all['08']?.bg))continue;SW.classify(S);const mid=S.mid,sh=Math.hypot(S.hi[0]-S.lo[0],S.hi[2]-S.lo[2])/2;
  if(same(k,skyBg,S.bg))continue;
  if(E.add){ // the dark sky of a solid cloud dome falls away, its bright clouds are laid over the sky that is there
   const it=S.items.find(i=>i.name===E.add);if(!it)continue;const h=GX.meshes(S.files[it.file].gma,it.model)[0],v=h.v,strips=[],l=h.layers[0];let top=1,wide=1;for(let i=0;i<v.length;i+=16){top=Math.max(top,v[i+1]);wide=Math.max(wide,Math.hypot(v[i],v[i+2]))}
   if(E.dark){ // a dome a little wider than the clouds: plain dark grey, thin at the horizon and uneven overhead. It lies behind the clouds and dims whatever sky is there
    let rim=1;for(let i=0;i<v.length;i+=16)rim=Math.max(rim,Math.hypot(v[i],v[i+2]));const D=[],EL=[-3,3,9,17,27,40,56,73,90],M=24,lump=(x,z)=>Math.sin(x*3.1+1)*Math.sin(z*2.7+2)*.5+Math.sin(x*7.3-z*5.1)*.3+Math.sin(z*11.7+x*3.3)*.2,at=(e,j)=>{const g=j%M*2*Math.PI/M,r=e*Math.PI/180,x=Math.sin(g)*Math.cos(r),z=Math.cos(g)*Math.cos(r),q=lump(x*2,z*2),l=1+q*.35;return[x*rim*.67,Math.sin(r)*Math.max(top,rim*.45)*.67,z*rim*.67,0,1,0,0,0,.075*l,.085*l,.115*l,Math.max(0,Math.min(1,e/9))*(.84+q*.07)]};
    for(let i=0;i+1<EL.length;i++){const s=[];for(let j=0;j<=M;j++)s.push(at(EL[i],j),at(EL[i+1],j));D.push(s)}
    const syn=SW.buildGma([{name:'SKYFX_dark',data:SW.makeModel([{bare:true,rf:0x67,src:0x54,mat:[255,255,255],amb:[255,255,255],alpha:true,col:true,strips:D}])}]),f=Math.max(1,(half+3000)/20000);bytes+=syn.length+300;
    add.push({o:SW.still([f,0,0,tT[0],0,f,0,tT[1],0,0,f,tT[2]],id++,0x20000f),name:'SKYFX_dark',course:T.n,file:T.st,own:true,keep:null,syn,sky:true,nofog:true,skyfx:k,dome:[rim*.67*f,Math.max(top,rim*.45)*.67*f]})}
   for(let i=0;i<v.length;i+=48){const s=[];for(const d of[0,16,32]){const j=i+d,y=v[j+1]/top,a=Math.max(0,Math.min(1,(y-.02)/.16,E.dark?(1-y)/.12:1));s.push([v[j]*.62,v[j+1]*.62,v[j+2]*.62,v[j+3],v[j+4],v[j+5],v[j+10],v[j+11],...(E.dark?[.5,.54,.62]:[1,1,1]),a])}strips.push(s)}
   const syn=SW.buildGma([{name:'SKYFX_'+k,data:SW.makeModel([{tex:l.tex,fl:l.fl,lb:l.blend,rf:0x64,src:0x14,alpha:true,col:true,strips}])}]),f=Math.max(1,(half+3000)/20000);weigh(S,it.file,'SKYFX_'+k,[h],null,syn);
   add.push({o:{...SW.still([f,0,0,tT[0],0,f,0,tT[1],0,0,f,tT[2]],id++,0x20000f),scroll:it.o.scroll},name:'SKYFX_'+k,course:S.n,file:it.file,keep:null,syn,sky:true,nofog:true,skyfx:k,dome:[(E.dark?.67:.62)*wide*f,(E.dark?Math.max(top,wide*.45)*.67:top*.62)*f]});paint.push({file:it.file,tex:l.tex,lift:1});continue}
  const L=[];for(const[name,keep,max]of E.get){const A=S.items.filter(i=>i.name===name&&!i.o.skel).slice(0,max);for(const it of A){L.push({it,keep});const H=GX.meshes(S.files[it.file].gma,it.model);weigh(S,it.file,name,keep?keep.map(i=>H[i]):H,keep)}}
  if(!L.length)continue;const f=E.s?E.s:E.dome?Math.max(1,(half+2500)/11000):Math.max(.8,Math.min(1.8,half/Math.max(sh,1))),b=tT.map((x,i)=>x-mid[i]*f);let turn;
  if(E.at){ // the planet is a disc with a picture on one side: that side is turned to the track (before 0.6.5 it showed its back, which is not drawn)
   const m=L[0].it.o.m,p=SW.apply(m,...L[0].it.model.c),l=Math.hypot(m[1],m[5],m[9]),n=[m[1]/l,m[5]/l,m[9]/l],q=Math.hypot(...E.at),d=E.at.map(x=>-x/q),x=[n[1]*d[2]-n[2]*d[1],n[2]*d[0]-n[0]*d[2],n[0]*d[1]-n[1]*d[0]],c=n[0]*d[0]+n[1]*d[1]+n[2]*d[2],h=c>-.9999?1/(1+c):0;
   turn=[c+h*x[0]*x[0],h*x[0]*x[1]-x[2],h*x[0]*x[2]+x[1],h*x[0]*x[1]+x[2],c+h*x[1]*x[1],h*x[1]*x[2]-x[0],h*x[0]*x[2]-x[1],h*x[1]*x[2]+x[0],c+h*x[2]*x[2]];for(let i=0;i<3;i++)b[i]=tT[i]+E.at[i]-(turn[i*3]*p[0]+turn[i*3+1]*p[1]+turn[i*3+2]*p[2])*f}else if(E.rel)b[1]=T.lo[1]-S.lo[1]*f;else if(!E.dome){ // the whole path stays clear above the road
   let lo=1e9;for(const{it}of L)for(const m of SW.poses(it.o,24)){const p=SW.apply(m,...it.model.c),r=it.model.r*Math.max(...[0,1,2].map(j=>Math.hypot(m[j],m[j+4],m[j+8])));lo=Math.min(lo,p[1]-r*(E.low??.5))}
   b[1]=Math.max(b[1],T.hi[1]+(E.up??220)-lo*f)}
  // k = only the thing itself is larger, its path stays the same
  const grow=o=>E.k?{...o,scale:o.scale.map(x=>x*E.k),anim:o.anim&&{...o.anim,K:o.anim.K.map((K,i)=>i<3?K.map(e=>[e[0],e[1],e[2]*E.k,e[3]*E.k,e[4]*E.k]):K)}}:o;
  for(const{it,keep}of L)add.push({o:{...grow(SW.moved(it.o,f,b,turn)),i:id++,mode:0xffffffff},name:it.name,course:S.n,file:it.file,keep,sky:true,nofog:true,skyfx:k})}
 for(const a of add)a.key='s'+a.course+':'+a.o.i+':0';
 /* the game draws them in this order, and what is drawn first hides what comes behind it later: covers first, then from far to near, each thing with its parts together */const D=new Map;for(const a of add)if(a.site&&!a.dome&&!a.near&&!D.has(a.site))D.set(a.site,Math.hypot(a.o.m[3]-tT[0],a.o.m[11]-tT[2]));const rank=a=>a.dome?1e9:a.near?-1:D.get(a.site)??1e8;add.sort((a,b)=>rank(b)-rank(a));return{add,paint,bytes}}
// Skies are not all the same size. Cloud domes and lights must stay inside the one that is really there, or they would lie hidden behind it: they come as much closer as that takes.
// P = the finished plan, all = the tracks its things come from
function fit(SW,GX,T,P,all){const D=P.add.filter(a=>a.dome),L=P.add.filter(a=>a.skyfx&&a.own&&a.o.anim&&!a.near);if(!D.length&&!L.length)return;const tT=[0,1,2].map(k=>(T.lo[k]+T.hi[k])/2),Q=[];
 const look=(g,m,M,keep)=>{GX.meshes(g,m).forEach((h,i)=>{if(keep&&!keep.includes(i))return;const v=h.v;/* see-through pieces count too: a planet behind the clouds would cut its square out of them */for(let j=0;j+47<v.length;j+=48){const p=[0,16,32].map(d=>SW.apply(M,v[j+d],v[j+d+1],v[j+d+2]).map((x,k)=>x-tT[k])),c=[0,1,2].map(k=>(p[0][k]+p[1][k]+p[2][k])/3);for(const q of[...p,c]){const w=Math.hypot(q[0],q[2]);if(q[1]>.03*w)Q.push([w,q[1]])}}})};
 for(const it of T.items)if((it.k==='sky'||it.k==='mix')&&!P.hide.has(it.o.i)&&it.r>4000)look(T.files[it.file].gma,it.model,it.o.m,it.k==='mix'?it.sk:null);/* mix = sky and ground in one piece */
 for(const a of P.add)if(!a.skyfx&&(a.sky||a.own&&!a.syn&&SW.skyParts(a.file,a.name))){const S=all[a.course],q=a.syn?null:S?.models.get(a.name);if(a.syn){const m=GX.gma(a.syn)[0];if(m.r>2000)look(a.syn,m,a.o.m,a.keep)}else if(q&&q.m.r*Math.max(...a.o.scale)>4000){const k=SW.skyParts(a.file,a.name),K=Array.isArray(k)?k:null;look(S.files[a.file].gma,q.m,a.o.m,a.keep&&K?a.keep.filter(i=>K.includes(i)):a.keep||K)}}
 const e=(A,B)=>Q.reduce((m,[w,y])=>Math.min(m,Math.hypot(w/A,y/B)),9),near=(o,g)=>SW.moved(o,g,tT.map(x=>x*(1-g)));
 if(D.length){const[A,B]=D.reduce((m,a)=>[Math.max(m[0],a.dome[0]),Math.max(m[1],a.dome[1])],[1,1]),g=Math.max(e(A,B)/1.03,Math.hypot(T.hi[0]-T.lo[0],T.hi[2]-T.lo[2])*.575/A);/* never inside the track: that could hide a road */if(g<1)for(const a of D){const o=near(a.o,g);a.o={...a.o,m:o.m,pos:o.pos,scale:o.scale}}}
 // the ends of each way, with the light's own length
 const far=a=>{const K=a.o.anim.K,l=Math.hypot(a.o.m[2],a.o.m[6],a.o.m[10]);let w=0,y=0;const X=K[6].length?K[6]:[[0,0,a.o.pos[0]]],Z=K[8].length?K[8]:[[0,0,a.o.pos[2]]],Y=K[7].length?K[7]:[[0,0,a.o.pos[1]]];for(let i=0;i<X.length;i++)w=Math.max(w,Math.hypot(X[i][2]-tT[0],Z[i][2]-tT[2]));for(const q of Y)y=Math.max(y,q[2]-tT[1]);return a.far?[w+a.far,y+a.far]:[w+l*.1,y+l*.1]};
 if(L.length){const F=L.map(far),A=Math.max(...F.map(q=>q[0])),B=Math.max(...F.map(q=>q[1])),m=e(A,B)*.96,most=Math.max(...F.map(([w,y])=>Math.hypot(w/A,y/B)));if(m<most){for(const a of L){a.o={...near(a.o,m/most),flags:a.o.flags,mode:a.o.mode};if(a.far)a.far*=m/most}clear(SW,GX,T,P,L,tT)}}}
// A sky smaller than its track (Story chapter 2) pulls the big effects in over the track. Those that would then stand between a driver and the road are left out, each with all its parts
function clear(SW,GX,T,P,L,tT){const half=Math.hypot(T.hi[0]-T.lo[0],T.hi[2]-T.lo[2])/2,R=(T.P||[]).filter((_,i)=>i%Math.ceil(T.P.length/90)===0).map(k=>k.p),bad=new Set,ball=new Map;for(const a of L){if(!a.far)continue;const m=ball.get(a.syn)||GX.gma(a.syn)[0];ball.set(a.syn,m);for(const M of SW.poses(a.o,10)){if(!M||bad.has(a.site))continue;const C=SW.apply(M,...m.c),rr=m.r*Math.max(...[0,1,2].map(j=>Math.hypot(M[j],M[j+4],M[j+8])))*(/_tw/.test(a.name)?.4:1);if(Math.hypot(C[0]-tT[0],C[2]-tT[2])-rr>half)continue;
  for(let i=0;i<R.length&&!bad.has(a.site);i++)for(let j=i%2;j<R.length;j+=2){const A=R[i],d=R[j].map((x,z)=>x-A[z]),l=d[0]**2+d[1]**2+d[2]**2||1,t=Math.max(0,Math.min(1,((C[0]-A[0])*d[0]+(C[1]-A[1])*d[1]+(C[2]-A[2])*d[2])/l));if(Math.hypot(...C.map((x,z)=>x-A[z]-d[z]*t))<rr){bad.add(a.site);break}}}}
 if(bad.size)P.add=P.add.filter(a=>!a.far||!bad.has(a.site))}
// a sky picture of which only the bright clouds are kept
function lift(px){const o=new Uint8ClampedArray(px),n=px.length/4,H=new Uint32Array(256);const L=i=>(px[i]*77+px[i+1]*150+px[i+2]*29)>>8;for(let i=0;i<px.length;i+=4)H[L(i)]++;const at=q=>{let s=0;for(let i=0;i<256;i++){s+=H[i];if(s>=n*q)return i}return 255},a=at(.45),b=Math.max(a+20,at(.985));for(let i=0;i<px.length;i+=4){const l=L(i),t=Math.max(0,Math.min(1,(l-a)/(b-a))),k=t*t*(3-2*t)*215/Math.max(l,1);for(let j=0;j<3;j++)o[i+j]=Math.min(235,(px[i+j]*.5+l*.5)*k);o[i+3]=255}return o}
const api={SHOW,FX,same,clean,courses,build,fit,lift};if(typeof module!=='undefined')module.exports=api;else root.SFX=api})(typeof self!=='undefined'?self:this);
