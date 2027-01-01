// Special effects of each track: which ones there are, switching them off in the game's race program, and drawing them in the viewer.
(function(root){'use strict';
// bit = place in the on/off table; at = [address of the call in the race program, the instruction the USA version has there]
const FX={
 tint:{bit:0,name:'Coloured light on objects',at:[[0xf78c4,0x4bfffd15,1],[0xf78f0,0x4bfffce9,1]],on:c=>{const l=c.light,s=x=>Math.max(...x)-Math.min(...x);return s(l.amb)>=25||s(l.col)>=40},view:1},
 fog:{name:'Fog and haze',on:c=>!!c.fog,view:1},
 rain:{bit:1,name:'Rain',at:[[0xd3e60,0x48032949],[0xdaf74,0x4802b835]],bg:/^bg_lig$|^bg_por_s$/,view:1},
 flash:{bit:2,name:'Lightning flashes',at:[[0xd3db0,0x480005c1]],bg:/^bg_lig$/,view:1},
 zap:{bit:3,name:'Lightning bolts',at:[[0xd3db4,0x48000425]],bg:/^bg_lig$/},
 spark:{bit:4,name:'Flying sparks',at:[[0xf5b6c,0x48000a35]],bg:/^bg_fir/,view:1},
 dust:{bit:5,name:'Blowing sand',at:[[0xd76b8,0x480010cd],[0xd76c0,0x480004bd]],bg:/^bg_san/,view:1},
 comet:{bit:6,name:'Falling meteors',at:[[0xfe7bc,0x4800087d]],bg:/^bg_met$/,view:1},
 mote:{bit:7,name:'Glowing embers',at:[[0xfe7b4,0x48001ee9]],bg:/^bg_met$/,view:1},
 glow:{bit:8,name:'Orange glow that builds up over time',at:[[0xfe764,0x4bf9c045]],bg:/^bg_met$/,view:1},
 lamp:{bit:9,name:'Falling sparks',at:[[0x1505e8,0x4800006d]],bg:/^bg_ele$/},
 glare:{bit:10,name:'Sun glare',at:[[0xdc36c,0x48027bed],[0xdaae0,0x48029479]],bg:/^bg_for$|^bg_big/},
 green:{bit:11,name:'Green light over the screen in tunnels',at:[[0xdc374,0x48000389]],bg:/^bg_for$/}};
// a custom track's own background counts as its venue's
const home=b=>(b||'').replace(/_mod_[a-z]{1,2}$/,''),list=q=>(c=>Object.keys(FX).filter(k=>FX[k].on?FX[k].on(c):FX[k].bg.test(c.bg)))({...q,bg:home(q.bg)});
// the weather belongs to the environment: a track in another venue's surroundings has that venue's, unless someone chose otherwise.
// q = the track, p = its project, e = {n,bg} of the environment (nothing for a style of the Studio's own). Gives p.fx with those answers filled in
const WEATHER=['rain','flash','zap','spark','dust','comet','mote','glow','lamp','glare','green'];
const SKYW={shower:['comet'],storm:['rain','flash'],wind:['dust'],snow:['dust']};
// the game's blowing sand becomes driving snow, unless someone chose a colour for it
const SNOWY={dust:{c:'#e6eefa',i:.4}},WINDY={dust:{i:.5}},tuned=(p,t)=>t?.dust?t:p?.skyfx?.includes('snow')?{...t,...SNOWY}:p?.skyfx?.includes('wind')?{...t,...WINDY}:t||{};
const eff=(q,p,e)=>{const o=eff0(q,p,e);for(const s of p?.skyfx||[])for(const k of SKYW[s]||[])if(!(k in(p.fx||{})))o[k]=true;return o};
const eff0=(q,p,e)=>{const o={...(p?.fx||{})};if(!p?.env||p.kept)return o;const own=list(q),th=e?list({light:{amb:[0],col:[0]},...e}):[];for(const k of WEATHER){if(k in o)continue;if(own.includes(k)&&!th.includes(k))o[k]=false;else if(!own.includes(k)&&th.includes(k)&&CAN.includes(k))o[k]=true}return o};
// ---- switching an effect ON for a track whose background never had it. These need nothing from their own track: the
// game's routines get a private block of memory (added to the background's own) and the textures every track shares.
const CAN=['rain','flash','spark','mote','comet','dust','glow','tint'],ONTINT={amb:[180,105,80],col:[85,70,64]};
const BGI=[,'bg_mut','bg_por','bg_por_s','bg_big','bg_big_s','bg_lig','bg_lig','bg_san','bg_san_s','bg_for','bg_fir','bg_fir_s','bg_cas','bg_met','bg_tow','bg_ele','bg_com','bg_com_s','bg_rai'],SIZES=[0,4,0x202c0,0x202c0,0x18b0,0x18b0,0xfd80,0xfd80,0x1c60,0x1c60,0x226c,0x764,0x764,0x174,0x1b1e8,0x1704,0x2748,4,4,0x157cc,0x128,0];
const DUST=0x40,SPK=0x720,CAS=0xea0,SMALL=0x12e0,HUGE=CAS+0x1b200,RAINS=0xc040;
// ---- colour and strength of the effects: tune = {rain:{c:'#rrggbb',i:0..2}}. base = the brightest value and the usual colour the game gives each one
const BASE={rain:{id:1,max:128,col:[128,128,128]},flash:{id:2,max:255,col:[235,180,210]},spark:{id:4,max:255,col:[255,128,26]},dust:{id:5,max:170,col:[170,120,33]},comet:{id:6,max:255,col:[255,150,60]},mote:{id:7,max:255,col:[255,128,26]},glow:{id:8,max:110,col:[110,60,15]},tint:{},fog:{}};
const cleanTune=t=>{const o={};for(const k in BASE){const e=t&&t[k];if(!e||typeof e!=='object')continue;const c=/^#[0-9a-f]{6}$/i.test(e.c||'')?e.c.toLowerCase():null,i=typeof e.i==='number'&&e.i>=0&&e.i<=2?Math.round(e.i*100)/100:1;if(c||i!==1)o[k]={...(c?{c}:{}),...(i!==1?{i}:{})}}return o};
const hexOf=c=>[1,3,5].map(k=>parseInt(c.substr(k,2),16)),toHex=c=>'#'+c.map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join('');
// scale numbers (256 = unchanged): per channel, or, with a colour of its own, from the brightest channel to each one
const scales=(k,e)=>{const i=k==='rain'?1:e.i??1;return e.c?{mode:1,s:hexOf(e.c).map(x=>Math.min(65535,Math.round(x*i*256/BASE[k].max)))}:{mode:0,s:[0,0,0].map(()=>Math.round(i*256))}};
// the same sum the game does, for the viewer (c = 0..1)
const shade=(k,c,e)=>{if(!e)return c;const{mode,s}=scales(k,e),m=Math.max(...c);return s.map((x,j)=>Math.min(1,(mode?m:c[j])*x/256))};
const shadeLight=(l,e)=>{if(!e||!l)return l;const i=e.i??1,h=e.c&&hexOf(e.c),m=h&&Math.max(1,...h),f=c=>{const y=Math.max(...c);return c.map((x,j)=>Math.min(255,Math.round((h?h[j]/m*y:x)*i)))};return{...l,amb:f(l.amb),col:f(l.col)}};
const shadeFog=(f,e)=>{if(!f||!e)return f;const i=Math.max(.02,e.i??1);return{...f,start:f.start/i,end:f.start/i+(f.end-f.start)/i,col:e.c?hexOf(e.c).map(x=>x/255):f.col}};
const TUNE=0x7d25c,TUNEMAX=928,TREE=0x1530fc,HALF=[[0,98],[105,197]]; // two more routines nothing uses; the second holds the numbers, 8 bytes each
// places where the game puts an effect's colour (or the number of drops) into memory: [address, instruction, effect, register, offset, words]
const TSITE=[[0xf67a4,0x90010010,4,1,16,1],[0xf6e30,0x9001000c,4,1,12,1],[0x1008a0,0x90010010,7,1,16,1],[0x100f3c,0x9001000c,7,1,12,1],[0xff300,0x9801007a,6,1,120,1],[0xd47b8,0x90010008,2,1,8,1],[0xfe760,0x9001000c,8,1,12,1],[0xd8b34,0x9801005e,5,1,92,1],
 [0x105b1c,0x901cc000,20,28,-16384,1],[0x105b38,0x901cc008,1,28,-16380,2],[0x10618c,0x9006c000,20,6,-16384,1],[0x1061f4,0x9806c00b,1,6,-16380,2]];
function tuneIn(v,T,tunes){const rd=a=>v.getUint32(T+a),wr=(a,x)=>v.setUint32(T+a,x>>>0);for(const[a,w]of TSITE)if(rd(a)!==w)throw Error('This copy’s race program is different.');
  let pc=TUNE;const lab={},fix=[],e=x=>{wr(pc,x);pc+=4},D=(op,r,a,i)=>e(op<<26|r<<21|a<<16|i&0xffff),br=(to,lk)=>e(0x48000000|(to-pc)&0x3fffffc|(lk?1:0)),bc=(bo,bi,to)=>{fix.push([pc,to]);e(16<<26|bo<<21|bi<<16)},jl=to=>{fix.push([pc,to,1]);e(0)},L=n=>lab[n]=pc,rl=(s,a,sh,mb,me)=>e(21<<26|s<<21|a<<16|sh<<11|mb<<6|me<<1),X=(r,a,b,op)=>e(31<<26|r<<21|a<<16|b<<11|op<<1);
  // r11 = where the colour stands, r12 = effect. Changes nothing but that memory.
  D(37,1,1,-0x90);D(47,3,1,0x10);D(36,0,1,8);e(0x7c0802a6);D(36,0,1,0x94);e(0x7c000026);D(36,0,1,12);
  br(COURSE,1);e(0x28030040);bc(4,0,'out');e(0x429f0005);const h=pc;e(0x7d2802a6);const at=pc;D(14,9,9,0);rl(3,3,1,0,30);X(4,9,3,279);/*lhzx*/D(11,0,4,0);bc(12,2,'out');const q=TREE-8-0,ha=pc;D(15,10,9,0);D(14,10,10,0);rl(4,4,3,0,28);X(10,10,4,266);
  L('l');D(34,5,10,0);D(11,0,5,255);bc(12,2,'out');X(0,5,12,0);/*cmpw*/bc(12,2,'hit');D(14,10,10,8);jl('l');
  L('hit');D(34,6,10,1);D(11,0,6,2);bc(4,2,'col');D(32,5,11,0);D(40,7,10,2);X(5,5,7,235);rl(5,5,24,8,31);D(36,5,11,0);jl('out');
  L('col');D(34,8,10,1);rl(8,8,28,31,31);D(14,8,8,1);rl(6,6,0,28,31); // words to change
  L('w');D(34,3,11,0);D(34,4,11,1);D(34,5,11,2);D(11,0,6,1);bc(4,2,'go');
  X(0,3,4,0);bc(4,0,'m1');X(4,3,4,444);L('m1');X(0,3,5,0);bc(4,0,'m2');X(5,3,5,444);L('m2');X(3,4,3,444);X(3,5,3,444);
  L('go');[3,4,5].forEach((r,k)=>{D(40,7,10,2+k*2);X(r,r,7,235);rl(r,r,24,8,31);D(11,0,r,255);bc(4,1,'c'+k);D(14,r,0,255);L('c'+k);D(38,r,11,k)});
  D(14,11,11,4);D(14,8,8,-1);D(11,0,8,0);bc(12,1,'w');
  L('out');D(32,0,1,12);e(0x7c0ff120);/*mtcrf*/D(32,0,1,0x94);e(0x7c0803a6);D(32,0,1,8);D(46,3,1,0x10);D(14,1,1,0x90);e(0x4e800020);
  for(const[a,w,id,reg,off]of TSITE){const s=pc;e(w);D(14,11,reg,off);D(14,12,0,id);br(TUNE);wr(a,0x48000001|(s-a)&0x3fffffc)}
  const OFF=pc;if(OFF+128-TUNE>TUNEMAX)throw Error('effect code too long '+(OFF+128-TUNE));for(const[a,to,j]of fix)wr(a,rd(a)|(j?0x48000000|(lab[to]-a)&0x3fffffc:(lab[to]-a)&0xfffc));wr(at,0x39290000|(OFF-h)&0xffff);{const d=TREE-8-OFF,hi=(d+0x8000)>>16;wr(ha,0x3d490000|hi&0xffff);wr(ha+4,0x394a0000|d&0xffff)}
  // rows: tracks with the same settings share one list
  for(let i=0;i<32;i++)wr(OFF+i*4,0);const seen={};let H=0,n=0;for(const t in tunes){const E=[];if(!(+t<64))continue;for(const k in tunes[t]){const b=BASE[k],x=tunes[t][k];if(!b||!b.id)continue;const{mode,s}=scales(k,x);if(x.c||k!=='rain')E.push([b.id,mode|(k==='rain'?16:0),...s]);if(k==='rain'&&(x.i??1)!==1)E.push([20,2,Math.round(x.i*256),0,0])}if(!E.length)continue;const key=JSON.stringify(E);
    if(!(key in seen)){if(n+E.length+1>HALF[H][1]&&H===0){H=1;n=HALF[1][0]}if(n+E.length+1>HALF[H][1])throw Error('Too many different effect colours for one export. Tick fewer tracks, or use the same effect settings on some of them.');seen[key]=n+1;for(const x of[...E,[255,0,0,0,0]]){const a=TREE+n*8;v.setUint8(T+a,x[0]);v.setUint8(T+a+1,x[1]);x.slice(2).forEach((y,k)=>v.setUint16(T+a+2+k*2,y));n++}}v.setUint16(T+OFF+t*2,seen[key])}}
const bitsOn=(c,fx)=>{const own=list(c);return CAN.reduce((m,k)=>fx&&fx[k]===true&&!own.includes(k)?m|1<<FX[k].bit:m,0)};
const memory=m=>!(m&~1)?0:(m&1<<FX.comet.bit?HUGE:SMALL)+(m&1<<FX.rain.bit?RAINS:0);
function addOn(v,T,on,buf,tuned){ // on=[{n,bg,mask}]; v,T = the program being patched
  const rd=a=>v.getUint32(T+a),wr=(a,x)=>v.setUint32(T+a,x>>>0),DATA=0x16d524,W=DATA+0x2a7e0,TAB=DATA+0x2afcc,comet=on.some(o=>o.mask&1<<FX.comet.bit),RAIN=comet?HUGE:SMALL;
  const HOOK={init:0x9a390,reset:0x9a5b8,update:0x9a744,draw:0x9a844};for(const k in HOOK)if(rd(HOOK[k])!==0x4e800421)throw Error('This copy’s race program is different.');if(rd(0xd88ac)!==0x8345003c)throw Error('This copy’s race program is different.');
  for(let i=0;i<22;i++)if(rd(TAB+i*4)!==SIZES[i])throw Error('This copy’s race program is different.');
  const blocks=[[0xe7900,1188],[0x90fe4,992]].map(([a,n])=>({a,end:a+n})),L={},fix=[];let B=blocks[0],pc=B.a;
  const e=x=>{wr(pc,x);pc+=4},D=(op,r,a,i)=>e(op<<26|r<<21|a<<16|i&0xffff),addi=(r,a,i)=>D(14,r,a,i),lis=(r,i)=>D(15,r,0,i),li=(r,i)=>D(14,r,0,i),lwz=(r,i,a)=>D(32,r,a,i),stw=(r,i,a)=>D(36,r,a,i),lbz=(r,i,a)=>D(34,r,a,i),stb=(r,i,a)=>D(38,r,a,i),lfs=(f,i,a)=>D(48,f,a,i),cmpi=(r,i)=>D(11,0,r,i),mr=(a,s)=>e(31<<26|s<<21|a<<16|s<<11|444<<1),add=(d,a,b)=>e(31<<26|d<<21|a<<16|b<<11|266<<1);
  const lab=n=>L[n]=pc,j=(to,lk)=>{if(typeof to==='string')fix.push([pc,to,lk?1:0]);e(typeof to==='string'?0:0x48000000|(to-pc)&0x3fffffc|(lk?1:0))},bl=to=>j(to,1),bc=(bo,bi,to)=>{fix.push([pc,to,2]);e(16<<26|bo<<21|bi<<16)},beq=t=>bc(12,2,t),bne=t=>bc(4,2,t),blt=t=>bc(12,0,t),bge=t=>bc(4,0,t),ble=t=>bc(4,1,t);let uq=0;
  const has=(ks,to)=>{e(0x73c00000|ks.reduce((m,k)=>m|1<<FX[k].bit,0));beq(to)}; // andi. r0,r30,bits
  const lea=(r,o)=>{if(o>=-32768&&o<32768)addi(r,29,o);else{const h=(o+0x8000)>>16;D(15,r,29,h);addi(r,r,o-h*65536)}};
  const enter=()=>{D(37,1,1,-0x40);e(0x7c0802a6);stw(0,0x44,1);D(47,27,1,0x20)},far=(a,why)=>{lis(12,a>>>16);D(24,12,12,a);e(0x7d8903a6);e(0x4e800421)};
  const part=(n,need,f)=>{let s=pc;if(pc+need*4>B.end){B=blocks[blocks.indexOf(B)+1];if(!B)throw Error('effect code too long');pc=B.a;s=pc}lab(n);f();if(pc>B.end||pc-s>need*4)throw Error('effect code too long: '+n+' '+(pc-s)/4)};
  const views=(f,t)=>{bl(0x58c4);mr(27,3);li(28,0);const a=t+'v',z=t+'z';lab(a);e(0x7c1cd800);/*cmpw r28,r27*/bge(z);mr(3,28);bl(0x5948);f();mr(3,28);bl(0x627c);addi(28,28,1);j(a);lab(z)};
  // tables: switches per course, the backgrounds' own sizes, numbers
  part('T',70,()=>{for(let i=0;i<64;i+=2){const m=n=>{const o=on.find(o=>o.n===n);return o?o.mask:0};e(m(i)<<16|m(i+1))}for(const s of SIZES)e(s);e(0x41f00000);e(0);for(const c of[ONTINT.amb,ONTINT.col])e((c[0]<<24|c[1]<<16|c[2]<<8|255)>>>0)});const SZ=128,F30=SZ+88,F0=F30+4,TN=F0+4;
  // r27=tables r29=our memory r30=this course's switches r31=the background's record
  part('ctx',24,()=>{e(0x7f8802a6);bl(0x7b054);e(0x28030040);blt('c1');li(3,63);lab('c1');e(0x429f0005);const h=pc;e(0x7f6802a6);addi(27,27,L.T-h);e(0x5463083c);/*slwi r3,1*/e(0x7fdb1a2e);/*lhzx r30*/const q=W-L.T,hi=(q+0x8000)>>16;D(15,31,27,hi);addi(31,31,q-hi*65536);D(42,4,31,0);e(0x5484103a);addi(5,27,SZ);e(0x7c85202e);/*lwzx r4,r5,r4*/lwz(29,0x3c,31);add(29,29,4);e(0x7f8803a6);e(0x4e800020)});
  part('out',5,()=>{D(46,27,1,0x20);lwz(0,0x44,1);e(0x7c0803a6);addi(1,1,0x40);e(0x4e800020)});
  part('sum',20,()=>{for(let k=0;k<3;k++){const t='s'+k;lbz(0,2+k,31);add(0,0,4+k);cmpi(0,255);ble(t);li(0,255);lab(t);stb(0,2+k,31)}e(0x4e800020)});
  part('init',60,()=>{enter();bl('ctx');e(0x4e800421);e(0x73c0fffe);beq('out1');mr(3,29);li(4,0);li(5,SMALL);far(0x80008bec);li(0,200);stw(0,0x34,29);
    has(['spark'],'i1');lea(3,SPK);bl(0xf5b88);lab('i1');has(['mote','comet'],'out1');lea(3,CAS);bl(0xffc60);has(['comet'],'out1');lwz(0,CAS+0x10,29);cmpi(0,0);beq('out1');lea(3,CAS-0x24);stw(3,CAS+0x42c,29);lea(28,CAS+0x434);li(27,100);
    lab('i2');mr(3,28);li(4,0);bl(0xfe7d8);mr(3,28);bl(0xff420);addi(28,28,0x44c);addi(27,27,-1);cmpi(27,0);bne('i2');lab('out1');j('out')});
  part('reset',30,()=>{enter();bl('ctx');e(0x4e800421);has(['rain'],'out2');views(()=>{lea(3,RAIN+0x20);mr(4,28);bl(0x105ab8)},'r');lab('out2');j('out')});
  part('update',120,()=>{enter();bl('ctx');has(['flash','glow'],'u1');li(0,0);for(let k=2;k<5;k++)stb(0,k,31);lab('u1');e(0x4e800421);
    has(['flash'],'u2');for(let k=2;k<5;k++){lbz(0,k,31);stb(0,6+k,1)}lea(3,-0xc040);bl(0xd4370);for(let k=0;k<3;k++)lbz(4+k,8+k,1);bl('sum');lab('u2');
    has(['glow'],'u3');lwz(3,0x3c,29);cmpi(3,0x1e78);bge('u4');addi(3,3,1);stw(3,0x3c,29);lab('u4');addi(3,3,-1200);cmpi(3,0);ble('u3');cmpi(3,6600);ble('u5');li(3,6600);lab('u5');li(7,6600);[110,60,15].forEach((c,k)=>{D(7,0,3,c);e(31<<26|4+k<<21|0<<16|7<<11|491<<1)});if(tuned){for(let k=0;k<3;k++)stb(4+k,8+k,1);addi(11,1,8);li(12,FX.glow.bit);bl(TUNE);for(let k=0;k<3;k++)lbz(4+k,8+k,1)}bl('sum');lab('u3');
    has(['spark'],'u6');lwz(0,SPK+0x10,29);cmpi(0,0);beq('u6');lea(3,SPK);bl(0xf5d94);lab('u6');
    lwz(0,CAS+0x10,29);cmpi(0,0);beq('u8');has(['mote'],'u7');lea(3,CAS);bl(0xffe7c);lab('u7');has(['comet'],'u8');lis(0,0x3f80);stw(0,CAS+0x430,29);/* all of them from the start: on their own track they build up for 80 seconds */lea(3,CAS);bl(0xfed34);lab('u8');
    has(['dust'],'u9');li(3,0);bl(0x5948);lea(3,DUST);li(4,0);bl(0xd83e4);lis(0,0x3f00);stw(0,DUST+0x6c0,29);/* half strength everywhere: other tracks have no sand zones */li(3,0);bl(0x627c);lab('u9');
    has(['rain'],'out3');j('rains');lab('out3');j('out')});
  part('rains',50,()=>{views(()=>{lea(3,RAIN);mr(4,28);bl(0xd42a8);bl(0xd3e90);cmpi(3,0);bne('q1');lea(3,RAIN);e(0x5780103a);/*slwi r0,r28,2*/e(0x7c43042e);/*lfsx f2,r3,r0*/addi(3,3,0x20);mr(4,28);bl('nums');bl(0x106084);lab('q1')},'q');j('out')});
  part('nums',10,()=>{e(0x7ca802a6);e(0x429f0005);const h=pc;e(0x7cc802a6);e(0x7ca803a6);lfs(1,L.T+F0-h,6);lfs(3,L.T+F30-h,6);e(0x4e800020)});
  part('draw',70,()=>{enter();bl('ctx');e(0x4e800421);has(['rain'],'d1');bl(0x5910);mr(28,3);bl(0xd3e90);cmpi(3,0);bne('d1');lea(3,RAIN);e(0x5780103a);e(0x7c23042e);/*lfsx f1*/addi(3,3,0x20);lfs(2,F30,27);bl(0x1067a8);lab('d1');
    has(['spark'],'d2');lwz(0,SPK+0x10,29);cmpi(0,0);beq('d2');bl(0xd3e90);cmpi(3,0);bne('d2');/* no sparks under a roof */lea(3,SPK);bl(0xf65a0);lab('d2');
    lwz(0,CAS+0x10,29);cmpi(0,0);beq('d4');has(['mote'],'d3');bl(0xd3e90);cmpi(3,0);bne('d3');lea(3,CAS);bl(0x10069c);lab('d3');has(['comet'],'d4');lea(3,CAS);bl(0xff038);lab('d4');
    has(['dust'],'d5');lea(3,DUST);bl(0xd8784);lab('d5');j('out')});
  const keep=()=>{for(let r=3;r<7;r++)stw(r,8+(r-3)*4,1)},back=()=>{for(let r=3;r<7;r++)lwz(r,8+(r-3)*4,1);D(46,27,1,0x20);lwz(0,0x44,1);e(0x7c0803a6);addi(1,1,0x40)};
  // the sand's draw routine looks its strength up in the background's memory: give it ours
  part('env',30,()=>{enter();keep();lwz(26,0x3c,5);bl('ctx');has(['dust'],'e1');lea(26,DUST);lab('e1');back();e(0x4e800020)});
  // coloured light: the same light with Fire Field's two colours
  FX.tint.at.forEach(([a],k)=>part('tint'+k,60,()=>{const old=a+(((rd(a)&0x3fffffc)<<6)>>6);enter();keep();bl('ctx');has(['tint'],'t'+k);e(0x429f0005);const h=pc;e(0x7d2802a6);const q=buf[k]-h,hi=(q+0x8000)>>16;D(15,9,9,hi);addi(9,9,q-hi*65536);lwz(3,8,1);lwz(4,0,3);for(const o of[4,8]){lwz(5,o,3);stw(5,o,9)}addi(5,9,16);stw(5,0,9);
    li(6,0);lab('l'+k);e(0x7ca4302e);/*lwzx r5,r4,r6*/add(7,9,6);stw(5,16,7);addi(6,6,4);cmpi(6,0x38);blt('l'+k);lwz(5,TN,27);stw(5,16+0x18,9);lwz(5,TN+4,27);stw(5,16+0x1c,9);stw(9,8,1);back();j(CALC);lab('t'+k);back();j(old)}));
  for(const[a,n,m]of fix){if(!(n in L))throw Error('effect code: no '+n);const d=L[n]-a;if(m===2){if(d<-32768||d>32767)throw Error('effect code: too far');wr(a,rd(a)|d&0xfffc)}else wr(a,0x48000000|d&0x3fffffc|m)}
  for(const k in HOOK)wr(HOOK[k],0x48000001|(L[k]-HOOK[k])&0x3fffffc);wr(0xd88ac,0x48000001|(L.env-0xd88ac)&0x3fffffc);FX.tint.at.forEach(([a],k)=>wr(a,0x48000001|(L['tint'+k]-a)&0x3fffffc));
  for(let i=1;i<BGI.length;i++){const x=extra(on,BGI[i]);wr(TAB+i*4,SIZES[i]+x)}
  return L}
// extra memory one background needs, given what every track that uses it has switched on
const extra=(on,bg)=>{const far=on.some(o=>o.mask&1<<FX.comet.bit);return Math.max(0,...on.filter(o=>o.bg===bg).map(o=>memory(o.mask)?(far?HUGE:SMALL)+(o.mask&1<<FX.rain.bit?RAINS:0):0))};
const ADDNAME={tint:'Red light on machines and objects',flash:'Lightning flashes in the sky',glow:'Orange sky glow that builds up',comet:'Falling meteors'},ADDFOG={type:4,start:0,end:5200,col:[.52,.56,.62]};
const mask=off=>Object.keys(off||{}).reduce((m,k)=>off[k]===false&&FX[k]&&FX[k].bit!==undefined?m|1<<FX[k].bit:m,0);
const grey=c=>{const y=Math.round((c[0]*77+c[1]*150+c[2]*29)/256);return[y,y,y]};
// ---- a background file of its own (bg/t01.gma.lz, ...) for each track in the list. The game picks the file by venue;
// this makes its three loading routines ask for the track's own file first, and reload when only the track differs.
const OWNAT=[[0x9a984,0x7c6418ae],[0x9a998,0x7fc3002e],[0x9aa4c,0x7c0418ae],[0x9aa58,0x7fc3002e],[0x9aae4,0x7f83d8ae],[0x9abc0,0x7f43002e]],OWN=0x7ccc0,NTR=46,STR=0x904f0+2064; // the names sit in what the effect switches leave free
function ownBg(d,list){const v=new DataView(d.buffer,d.byteOffset,d.byteLength),T=v.getUint32(v.getUint32(16)+8)&~1;for(const[a,w]of OWNAT)if(v.getUint32(T+a)!==w)return false;if(!list)return true;
  let pc=STR;const e=x=>{v.setUint32(T+pc,x>>>0);pc+=4},bl=to=>e(0x48000001|(to-pc)&0x3fffffc);for(let i=0;i<NTR;i++){const n=String(i).padStart(2,'0');e(list.includes(i)?0x74000000|n.charCodeAt(0)<<16|n.charCodeAt(1)<<8:0)}const LAST=NTR*4;e(0);pc=OWN;
  // r3 = track -> r12 = its own file name or 0, r10 = this table. Leaves r0, r3 and r4 alone.
  const core=pc;e(0x7d2802a6);e(0x429f0005);const h=pc;e(0x7d4802a6);e(0x7d2803a6);const q=STR-h,hi=(q+0x8000)>>16;e(0x3d4a0000|hi&0xffff);e(0x394a0000|q&0xffff);e(0x28030000|NTR);e(0x40800018);e(0x5469103a);e(0x7d8a4a14);e(0x892c0000);e(0x2c090000);e(0x4c820020);e(0x39800000);e(0x4e800020);
  const call=()=>{e(0x7d6802a6);bl(core);e(0x7d6803a6)},other=()=>{e(0x7c096000);e(0x4d820020);e(0x3800fffe);e(0x4e800020)};
  const A=pc;call();e(0x7d9e6378);e(0x7c6418ae);e(0x812a0000|LAST);other();
  const N=pc;e(0x2c1e0000);e(0x4c820020);e(0x7fc3002e);e(0x4e800020);
  const B=pc;call();e(0x7d9e6378);e(0x7c0418ae);e(0x4e800020);
  const C=pc;e(0x7f83d8ae);e(0x7f63db78);call();e(0x812a0000|LAST);e(0x918a0000|LAST);other();
  const X=pc;e(0x7f43002e);e(0x7f63db78);call();e(0x2c0c0000);e(0x4d820020);e(0x7d9a6378);e(0x4e800020);
  if(pc>LIT)throw Error('effect code too long '+(pc-OWN));[A,N,B,N,C,X].forEach((to,i)=>v.setUint32(T+OWNAT[i][0],(0x48000001|(to-OWNAT[i][0])&0x3fffffc)>>>0));return true}
// ---- scenery borrowed from another track brings that track's light: lights = {track:{amb,col,dir}}
const LIT=OWN+224,LITMAX=22;
function lights(d,L){const v=new DataView(d.buffer,d.byteOffset,d.byteLength),T=v.getUint32(v.getUint32(16)+8)&~1,sites=FX.tint.at.map(a=>a[0]),old=sites.map(a=>{let x=v.getUint32(T+a)&0x3fffffc;if(x&0x2000000)x-=0x4000000;return a+x});
  const keys=[],idx={},E=[];for(const n in L){const l=L[n],k=JSON.stringify(l);if(!(+n<NTR))continue;let i=keys.indexOf(k);if(i<0){if(E.length<LITMAX){i=E.length;E.push(l);keys.push(k)}else{let b=1e9;E.forEach((q,j)=>{const s=[...l.amb,...l.col].reduce((s,x,k)=>s+Math.abs(x-[...q.amb,...q.col][k]),0)+99*l.dir.reduce((s,x,k)=>s+Math.abs(x-q.dir[k]),0);if(s<b){b=s;i=j}})}}idx[n]=i+1}
  for(let i=0;i<NTR+2;i++)v.setUint8(T+LIT+i,idx[i]||0);let pc=LIT+NTR+2;const e=x=>{v.setUint32(T+pc,x>>>0);pc+=4},EN=pc-LIT-20;for(const l of E){for(const c of[l.amb,l.col])e((c[0]<<24|c[1]<<16|c[2]<<8|255)>>>0);for(const x of l.dir){v.setFloat32(T+pc,x);pc+=4}}
  const D=(op,r,a,i)=>e(op<<26|r<<21|a<<16|i&0xffff),br=(to,lk)=>e(0x48000000|(to-pc)&0x3fffffc|(lk?1:0)),start=pc;D(37,1,1,-0x20);e(0x7c0802a6);D(36,0,1,0x24);D(36,3,1,8);D(36,6,1,12);br(COURSE,1);
  e(0x28030000|NTR);const g=pc;e(0);e(0x429f0005);const h=pc;e(0x7d2802a6);D(14,9,9,LIT-h);e(0x7c8918ae);D(11,0,4,0);const z=pc;e(0);D(7,4,4,20);e(0x7c892214);const q=CAVE+128-LIT,hi=(q+0x8000)>>16;D(15,3,9,hi);D(14,3,3,q-hi*65536);D(14,5,3,16);D(36,5,3,0);D(14,0,0,0);for(const o of[4,16,20,24,16+0x20,16+0x24,16+0x28,16+0x2c,16+0x30])D(36,0,3,o);
  [[0,0x18],[4,0x1c],[8,0xc],[12,0x10],[16,0x14]].forEach(([a,b])=>{D(32,0,4,EN+a);D(36,0,3,16+b)});const tail=()=>{D(32,6,1,12);D(32,0,1,0x24);e(0x7c0803a6);D(14,1,1,0x20);D(14,4,0,1);D(14,5,0,0)};tail();br(CALC);
  const no=pc;v.setUint32(T+g,(0x40800000|no-g)>>>0);v.setUint32(T+z,(0x41820000|no-z)>>>0);D(32,3,1,8);tail();D(11,0,6,0);e(0x40820008);br(old[0]);br(old[1]);if(pc-OWN>980)throw Error('light code too long '+(pc-OWN));
  sites.forEach(a=>v.setUint32(T+a,(0x48000001|(start-a)&0x3fffffc)>>>0));return true}
// the light a borrowed environment brings: never darker than the car and road can stand, and lamps become plain daylight
const lend=l=>{const sp=a=>(Math.max(...a)-Math.min(...a))/Math.max(...a,1);if(sp(l.amb)>.6&&sp(l.col)>.9){/* Story 5: a light meant for the inside of a burning tunnel turns whole buildings flat red */const g=(a,k)=>{const m=Math.max(...a)*.45;return a.map((x,i)=>Math.round((x+(m*(i===2?1.12:1)-x)*k)*.8))};l={...l,amb:g(l.amb,.85),col:g(l.col,.85)}}const y=Math.max(...l.amb),k=y<115?115/y:1,f=l.fall?.5:1;return{amb:l.amb.map(x=>Math.min(255,Math.round(x*k))),col:l.col.map(x=>Math.round(x*f)),dir:l.dir}};
// what the viewer and the game show for one track: its own light, or the borrowed one with the light switches applied
const flat=(l,add)=>({amb:add?ONTINT.amb:l.amb,col:add?ONTINT.col:l.fall?l.col.map(x=>Math.round(x*.5)):l.col,dir:l.dir});
const lit=(own,env,fx,add)=>{if(!env)return null;const l=lend(env);return fx?.tint===false?{...l,amb:grey(l.amb),col:grey(l.col)}:add?{...l,amb:ONTINT.amb,col:ONTINT.col}:l};
// ---- the race program, enemy_line/line__.bin: scrambled with a fixed number sequence, then packed like every other file
function crypt(b){const o=b.slice(),n=b.length;let s=0xaf8910be;for(let i=0;i<n;i+=4){s=(Math.imul(s,0x9b36bb94)+0xcd8f3)>>>0;for(let k=0;k<4&&i+k<n;k++)o[i+k]^=s>>>(24-8*k)}return o}
const CAVE=0x904f0,ROOM=2256,COURSE=0x7b054,CALC=0xf75d8; // a routine nothing in the game calls, and "which track is this"
function patch(rel,table,on,tunes){const d=rel.slice(),v=new DataView(d.buffer),so=v.getUint32(16),T=v.getUint32(so+8)&~1;
  const rd=a=>v.getUint32(T+a),wr=(a,x)=>v.setUint32(T+a,x>>>0),dest=(a,w)=>{let x=w&0x3fffffc;if(x&0x2000000)x-=0x4000000;return a+x};
  for(const k in FX)for(const[a,w]of FX[k].at||[])if(rd(a)!==w)throw Error('The effect switches only fit the USA version of the game, and this copy’s race program is different.');
  /* the weather also looks for shelter mark 0x400. Nothing else in the game does, so Green Plant can have shelters without its tunnel light (mark 1) */for(const[a,w,x]of[[0xd3f08,0x38800001,0x38800401],[0xd4844,0x38800001,0x38800401],[0xd4860,0x546007ff,0x70600401],[0xd8468,0x38800003,0x38800403],[0xd8470,0x546007ff,0x70600401],[0xfedb0,0x38800001,0x38800401]]){if(rd(a)!==w)throw Error('This copy’s race program is different.');wr(a,x)}
  const C=[],here=()=>CAVE+C.length*4,e=x=>C.push(x>>>0),br=(to,lk)=>e(0x48000000|(to-here())&0x3fffffc|(lk?1:0));
  const D=(op,r,a,i)=>e(op<<26|r<<21|a<<16|i&0xffff),addi=(r,a,i)=>D(14,r,a,i),lwz=(r,i,a)=>D(32,r,a,i),stw=(r,i,a)=>D(36,r,a,i),mflr=r=>e(0x7c0802a6|r<<21),mtlr=r=>e(0x7c0803a6|r<<21),cond=(bo,bi,to)=>e(16<<26|bo<<21|bi<<16|(to-here())&0xfffc);
  const rlw=(s,a,sh,mb,me)=>e(21<<26|s<<21|a<<16|sh<<11|mb<<6|me<<1),self=r=>{e(0x429f0005);const h=here();mflr(r);return h}; // bcl 20,31: own address
  // data first: one 16-bit row of switches per track, then two work areas for the grey light
  const tab=CAVE;for(let i=0;i<64;i+=2)e((table[i]||0)<<16|(table[i+1]||0));const buf=[here(),here()+0x50];for(let i=0;i<40;i++)e(0);
  // check: r8 = switch number; answers "not equal" when it is off for this track
  const chk=here();mflr(9);stw(9,0x24,1);br(COURSE,1);e(0x28030040);/*cmplwi r3,64*/cond(12,0,here()+8);addi(3,0,63);let h=self(9);addi(9,9,tab-h);rlw(3,3,1,0,30);e(0x7c691a2e);/*lhzx r3,r9,r3*/e(0x7c634430);/*srw r3,r3,r8*/lwz(9,0x24,1);mtlr(9);e(0x70630001);/*andi. r3,r3,1*/e(0x4e800020);
  const enter=b=>{D(37,1,1,-0x40);mflr(0);stw(0,0x44,1);for(let r=3;r<7;r++)stw(r,8+(r-3)*4,1);addi(8,0,b);br(chk,1)},leave=()=>{lwz(0,0x44,1);mtlr(0);for(let r=3;r<7;r++)lwz(r,8+(r-3)*4,1);addi(1,1,0x40)};
  let L=0;for(const k in FX)for(const[a,w,light]of FX[k].at||[]){const to=dest(a,w),s=here();enter(FX[k].bit);
    if(!light){leave();e(0x4c820020);/*bnelr*/br(to)}
    else{const skip=C.length;e(0);h=self(9);addi(9,9,buf[L++]-h);lwz(3,8,1);lwz(4,0,3);for(const o of[4,8]){lwz(5,o,3);stw(5,o,9)}addi(5,9,16);stw(5,0,9);for(let o=0;o<0x38;o+=4){lwz(5,o,4);stw(5,16+o,9)}
      for(const o of[0x18,0x1c]){lwz(5,16+o,9);rlw(5,6,8,24,31);D(7,6,6,77);rlw(5,7,16,24,31);D(7,7,7,150);e(0x7cc63a14);rlw(5,7,24,24,31);D(7,7,7,29);e(0x7cc63a14);rlw(6,6,24,8,31);rlw(5,5,0,24,31);
        e(20<<26|6<<21|5<<16|8<<11|16<<6|23<<1);e(20<<26|6<<21|5<<16|16<<11|8<<6|15<<1);e(20<<26|6<<21|5<<16|24<<11|0<<6|7<<1);stw(5,16+o,9)}
      stw(9,8,1);const z=here();C[skip]=(16<<26|12<<21|2<<16|(z-(CAVE+skip*4))&0xfffc)>>>0;leave();br(to)}
    wr(a,0x48000001|(s-a)&0x3fffffc)}
  if(C.length*4>ROOM)throw Error('effect code too long');C.forEach((x,i)=>wr(CAVE+i*4,x));const tuned=!!tunes&&Object.keys(tunes).some(t=>Object.keys(tunes[t]).some(k=>BASE[k]?.id));if(tuned)tuneIn(v,T,tunes);if(on&&on.length)addOn(v,T,on,buf,tuned);return d}
const canOwn=raw=>{try{return ownBg(GX().unlz(crypt(raw)))}catch{return false}};
// test builds: the track becomes the first race of every cup (the race program holds the five cups three times, 12 bytes each)
const CUPS=[0x16794c,0x1679d0,0x167a54];
function firstRace(d,n){const v=new DataView(d.buffer,d.byteOffset,d.byteLength);for(const a of CUPS){if(v.getUint32(a)!==0x10010||v.getUint32(a+4)!==0x1a0008)throw Error('The game’s race program is not the USA version, so a test build cannot put the track into the cups.');for(let c=0;c<5;c++)v.setUint16(a+c*12,n)}}
const line=(raw,table,on,names,own,lit,cust,first,tunes)=>{const rel=root.CUST.tables(GX().unlz(crypt(raw)),cust),p=patch(rel,table,on,tunes);if(own&&own.length&&!ownBg(p,own))throw Error('The game’s race program is not the USA version, so backgrounds of their own cannot be used.');if(lit&&Object.keys(lit).length)lights(p,lit);if(first)firstRace(p,first);return crypt(GX().lz(names&&names.length?root.TTL.main(p,names):p))},GX=()=>root.GX||require('./gx.js');
// ---- viewer: particles near the camera, with the game's own sizes, speeds and colours
const VS=`#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec4 c;layout(location=2)in vec2 t;uniform mat4 VP;out vec4 k;out vec2 u;out float lw;void main(){gl_Position=VP*vec4(p,1);k=c;u=t;lw=1.+gl_Position.w;}`,FS=`#version 300 es
precision highp float;in vec4 k;in vec2 u;in float lw;out vec4 o;void main(){gl_FragDepth=log2(max(lw,1e-4))/17.;float d=u.x>1.5?1.-abs(u.y):max(0.,1.-length(u));o=vec4(k.rgb*k.a*d,1);}`;
const R=()=>Math.random(),wrap=(x,o,n)=>o+(((x-o)%n)+n)%n;
class Fx{constructor(gl){this.gl=gl;const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x)||'The graphics card is not answering. Reload this page.');return x},P=this.P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P);this.vp=gl.getUniformLocation(P,'VP');this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);[[3,0],[4,12],[2,28]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,36,o)});gl.bindVertexArray(null);
   const make=(n,f)=>Array.from({length:n},f),cube=s=>()=>({p:[R()*s,R()*s,R()*s],v:[.4*(R()-.5),.1+.2*R(),.4*(R()-.5)],z:.02*(1+R()),t:R()*200,a:.3+.7*R()});
   this.S={rain:make(1024,()=>({p:[R()*30,R()*30,R()*30],s:1-.3*R()})),spark:make(36,cube(6)),mote:make(36,cube(6)),dust:make(15,()=>({p:[R()*200,(R()-.5)*30,R()*200],z:90*(.6+.4*R()),r:R()*6.28,w:(R()-.5)*.07})),comet:make(100,()=>this.fall({},R()*300))};this.t=0;this.fl={v:0,wait:60,q:[]}}
 fall(e,age){const g=R()*6.283,r=2500+1000*R();e.p=[Math.cos(g)*r,1400+300*R(),Math.sin(g)*r];e.v=[R()-5.5,-(4+7*R()),R()-.5];e.life=200+400*R();e.age=age||0;e.z=2+2.5*R();for(let k=0;k<3;k++)e.p[k]+=e.v[k]*e.age;return e}
 step(dt){const f=Math.min(4,dt*60),S=this.S;this.t+=f;for(const e of S.rain)e.p[1]-=.5*f;for(const n of['spark','mote'])for(const e of S[n]){e.t+=f;for(let k=0;k<3;k++){e.v[k]+=(.04*((k===1?.2:0)-e.v[k])+.012*(R()-.5))*f;e.p[k]+=(e.v[k]+.05*(R()-.5))*f}}
   for(const e of S.dust){e.p[0]+=2.5*f;e.p[2]+=.1*f;e.r+=e.w*f}for(const e of S.comet){e.age+=f;for(let k=0;k<3;k++)e.p[k]+=e.v[k]*f;if(e.age>e.life)this.fall(e)}
   const L=this.fl;L.v=Math.max(0,L.v-.025*f);L.wait-=f;if(L.wait<=0){if(!L.q.length&&!L.run){L.run=true;L.q=Array.from({length:1+Math.floor(R()*3)},()=>R()<.5?.5:1)}if(L.q.length){L.v=Math.min(1,L.v+L.q.shift());L.wait=L.q.length?10+R()*60:120+R()*180;if(!L.q.length)L.run=false}}}
 draw(view,VP,on){const gl=this.gl,[s,u,f]=view.basis(),c=view.pos,A=[],V=(p,k,t)=>A.push(p[0],p[1],p[2],...k,...t),add=(a,b,m)=>[a[0]+b[0]*m,a[1]+b[1]*m,a[2]+b[2]*m];
   const quad=(p,h,k,r=0)=>{const x=Math.cos(r)*h,y=Math.sin(r)*h,a=add(add([0,0,0],s,x),u,y),b=add(add([0,0,0],s,-y),u,x),q=(m,n)=>[p[0]+a[0]*m+b[0]*n,p[1]+a[1]*m+b[1]*n,p[2]+a[2]*m+b[2]*n];for(const[m,n]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])V(q(m,n),k,[m,n])};
   const streak=(a,b,w,k,k2)=>{const d=[a[0]-b[0],a[1]-b[1],a[2]-b[2]],e=[a[0]-c[0],a[1]-c[1],a[2]-c[2]],n=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]],l=Math.hypot(...n)||1,q=(p,m)=>add(p,n,m*w/l);for(const[p,m,z]of[[a,-1,k],[a,1,k],[b,1,k2],[a,-1,k],[b,1,k2],[b,-1,k2]])V(q(p,m),z,[2,m])};
   const tu=on.tune||{},C={dust:shade('dust',[.67,.47,.13],tu.dust),spark:shade('spark',[1,.57,.35],tu.spark),mote:shade('mote',[1,.57,.35],tu.mote),rain:shade('rain',[.5,.5,.5],tu.rain)};const box=(p,n)=>p.map((x,k)=>wrap(x,c[k]-n/2,n)),dist=p=>Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2]);
   if(on.dust){for(const e of this.S.dust){const p=[wrap(e.p[0],c[0]-130,260),c[1]+e.p[1],wrap(e.p[2],c[2]-130,260)],d=dist(p);quad(p,.7*e.z,[...C.dust,.07*(+on.dust||1)*Math.min(1,d/20)*Math.max(0,1-Math.max(0,d-90)/40)],e.r)}}
   if(on.comet)for(const e of this.S.comet){const l=7.5*e.z,g=.6+.4*R(),a=Math.min(1,e.age/20,(e.life-e.age)/30);streak(e.p,add(e.p,e.v,-l),11*e.z,[...shade('comet',[.5*(1+g),.8*g,.3*g],tu.comet),a],[...shade('comet',[.5*(1+g),.4*g,.1*g],tu.comet),0])}
   if(on.rain)for(const e of this.S.rain.slice(0,Math.round(512*(tu.rain?.i??1)))){const m=add(c,f,13),p=e.p.map((x,k)=>wrap(x,m[k]-13,26)),d=dist(p);if(d<1.5)continue;const g=e.s,q=C.rain.map(x=>x*g);streak(p,[p[0],p[1]+.6,p[2]],.0016*d,[...q,.75],[...q.map(x=>x*.75),.6])}
   for(const n of['spark','mote'])if(on[n])for(const e of this.S[n])for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++){const b=box(e.p,6),p=[b[0]+x*6,b[1]+y*6,b[2]+z*6],d=dist(p);if(d>10||d<.3)continue;const a=e.a*Math.min(1,d,10-d)*(.7+.3*Math.sin(e.t*.3+x));quad(p,2.6*e.z,[...C[n],a])}
   if(!A.length)return;gl.useProgram(this.P);gl.uniformMatrix4fv(this.vp,false,VP);gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(A),gl.STREAM_DRAW);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,A.length/9);gl.depthMask(true);gl.bindVertexArray(null)}}
const api={BASE,flat,cleanTune,hexOf,toHex,shade,shadeLight,shadeFog,FX,CAN,ONTINT,ADDNAME,ADDFOG,bitsOn,eff,tuned,SKYW,WEATHER,memory,extra,list,mask,grey,crypt,patch,line,ownBg,canOwn,lights,lend,lit,View:Fx};if(typeof module!=='undefined')module.exports=api;else root.FXS=api})(this);
