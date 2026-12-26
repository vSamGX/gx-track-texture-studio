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
 laser:{name:'Laser show',from:'Casino Palace',n:'16',rel:1,get:[['LASER_GCLOGO',null,3]]}};
const clean=a=>Array.isArray(a)?[...new Set(a.filter(k=>FX[k]))]:[],courses=a=>[...new Set(clean(a).map(k=>FX[k].n))];
// a layer its own sky already has
const same=(k,sky,own)=>!!FX[k].dome&&(sky||'').replace(/_mod_[a-z]{1,2}$/,'')===(own||'').replace(/_mod_[a-z]{1,2}$/,'')&&k!=='mstars'&&k!=='sun';
// what goes into the plan of track T. skyBg = the background file its sky comes from now
function build(SW,GX,T,ids,all,skyBg){const add=[],paint=[];let bytes=0;const have=new Set;let id=9400;SW.classify(T);
 const tT=[0,1,2].map(k=>(T.lo[k]+T.hi[k])/2),half=Math.hypot(T.hi[0]-T.lo[0],T.hi[2]-T.lo[2])/2;
 const weigh=(S,file,name,H,keep,syn)=>{const F=S.files[file];F.T??=GX.tpl(F.tpl);const k=file+'|'+name+'|'+(keep||'');if(!have.has(k)){have.add(k);bytes+=200;for(const h of H)bytes+=syn?syn.length:h.e-h.o}for(const h of H)for(const l of h.layers){const q=file+'/'+l.tex;if(have.has(q))continue;have.add(q);const x=F.T[l.tex];bytes+=x.end-x.off}};
 for(const k of clean(ids)){const E=FX[k],S=all[E.n];if(!S)continue;id=9400+Object.keys(FX).indexOf(k)*40;SW.classify(S);const mid=S.mid,sh=Math.hypot(S.hi[0]-S.lo[0],S.hi[2]-S.lo[2])/2;
  if(same(k,skyBg,S.bg))continue;
  if(E.add){ // the dark sky of a solid cloud dome falls away, its bright clouds are laid over the sky that is there
   const it=S.items.find(i=>i.name===E.add);if(!it)continue;const h=GX.meshes(S.files[it.file].gma,it.model)[0],v=h.v,strips=[],l=h.layers[0];let top=1;for(let i=0;i<v.length;i+=16)top=Math.max(top,v[i+1]);
   for(let i=0;i<v.length;i+=48){const s=[];for(const d of[0,16,32]){const j=i+d,y=v[j+1]/top,a=Math.max(0,Math.min(1,(y-.02)/.16));s.push([v[j]*.62,v[j+1]*.62,v[j+2]*.62,v[j+3],v[j+4],v[j+5],v[j+10],v[j+11],1,1,1,a])}strips.push(s)}
   const syn=SW.buildGma([{name:'SKYFX_'+k,data:SW.makeModel([{tex:l.tex,fl:l.fl,lb:l.blend,rf:0x64,src:0x14,alpha:true,col:true,strips}])}]),f=Math.max(1,(half+3000)/20000);weigh(S,it.file,'SKYFX_'+k,[h],null,syn);
   add.push({o:{...SW.still([f,0,0,tT[0],0,f,0,tT[1],0,0,f,tT[2]],id++,0x20000f),scroll:it.o.scroll},name:'SKYFX_'+k,course:S.n,file:it.file,keep:null,syn,sky:true,nofog:true,skyfx:k});paint.push({file:it.file,tex:l.tex,lift:1});continue}
  const L=[];for(const[name,keep,max]of E.get){const A=S.items.filter(i=>i.name===name&&!i.o.skel).slice(0,max);for(const it of A){L.push({it,keep});const H=GX.meshes(S.files[it.file].gma,it.model);weigh(S,it.file,name,keep?keep.map(i=>H[i]):H,keep)}}
  if(!L.length)continue;const f=E.s?E.s:E.dome?Math.max(1,(half+2500)/11000):Math.max(.8,Math.min(1.8,half/Math.max(sh,1))),b=tT.map((x,i)=>x-mid[i]*f);
  if(E.at){const p=SW.apply(L[0].it.o.m,...L[0].it.model.c);for(let i=0;i<3;i++)b[i]=tT[i]+E.at[i]-p[i]*f}else if(E.rel)b[1]=T.lo[1]-S.lo[1]*f;else if(!E.dome){ // the whole path stays clear above the road
   let lo=1e9;for(const{it}of L)for(const m of SW.poses(it.o,24)){const p=SW.apply(m,...it.model.c),r=it.model.r*Math.max(...[0,1,2].map(j=>Math.hypot(m[j],m[j+4],m[j+8])));lo=Math.min(lo,p[1]-r*(E.low??.5))}
   b[1]=Math.max(b[1],T.hi[1]+(E.up??220)-lo*f)}
  // k = only the thing itself is larger, its path stays the same
  const grow=o=>E.k?{...o,scale:o.scale.map(x=>x*E.k),anim:o.anim&&{...o.anim,K:o.anim.K.map((K,i)=>i<3?K.map(e=>[e[0],e[1],e[2]*E.k,e[3]*E.k,e[4]*E.k]):K)}}:o;
  for(const{it,keep}of L)add.push({o:{...grow(SW.moved(it.o,f,b)),i:id++,mode:0xffffffff},name:it.name,course:S.n,file:it.file,keep,sky:true,nofog:true,skyfx:k})}
 for(const a of add)a.key='s'+a.course+':'+a.o.i+':0';return{add,paint,bytes}}
// a sky picture of which only the bright clouds are kept
function lift(px){const o=new Uint8ClampedArray(px),n=px.length/4,H=new Uint32Array(256);const L=i=>(px[i]*77+px[i+1]*150+px[i+2]*29)>>8;for(let i=0;i<px.length;i+=4)H[L(i)]++;const at=q=>{let s=0;for(let i=0;i<256;i++){s+=H[i];if(s>=n*q)return i}return 255},a=at(.45),b=Math.max(a+20,at(.985));for(let i=0;i<px.length;i+=4){const l=L(i),t=Math.max(0,Math.min(1,(l-a)/(b-a))),k=t*t*(3-2*t)*215/Math.max(l,1);for(let j=0;j<3;j++)o[i+j]=Math.min(235,(px[i+j]*.5+l*.5)*k);o[i+3]=255}return o}
const api={FX,same,clean,courses,build,lift};if(typeof module!=='undefined')module.exports=api;else root.SFX=api})(typeof self!=='undefined'?self:this);
