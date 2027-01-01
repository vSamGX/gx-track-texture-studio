'use strict';
// Undo and redo for everything on a track, the list of steps, and the saves the Studio makes by itself while you work.
// A step is a full picture of the track: its settings and the bytes of every edited texture. Equal textures share their bytes, so steps stay small.
const HIST=(()=>{
  const H={},MAX=100,HEAVY=['sky','env','road','rail','body','deck','dens','skyfx','water','liquid','fog','hide'];let hold=0,timer=0,pending=false,disk={},chain=Promise.resolve(),autoAt=0,autoDirty=false,last=0;
  const line=fn=>chain=chain.then(fn,fn),mine=k=>{const f=k.split('/')[0];return f===files[0]||f===cur.bg||f.startsWith(files[0]+'@')};
  const tidy=o=>{const r={};for(const f of Object.keys(o).sort())if(Object.keys(o[f]||{}).length)r[f]=o[f];return r};
  const setNow=()=>{const p={...proj};delete p.kept;return JSON.stringify({p,fades:tidy(fades),fmts:tidy(fmts)})},snap=()=>({n:cur.n,set:setNow(),disk:{...disk}});
  const eq=(a,b)=>{if(a===b)return true;if(!a||!b||a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true};
  const sameDisk=(a,b)=>{const A=Object.keys(a),B=Object.keys(b);return A.length===B.length&&A.every(k=>a[k]===b[k])};
  let stampsAt={};
  // the edited pictures of this track, read again only where a file changed
  async function readDisk(){const no=loadNo,s=await(await api('GET','api/edits')).json(),K=Object.keys(s).filter(mine),out={},st={},todo=[];for(const k of K){st[k]=s[k];if(disk[k]&&stampsAt[k]===s[k])out[k]=disk[k];else todo.push(k)}
    await Promise.all([...Array(8)].map(async()=>{for(let k;k=todo.pop();){const b=await bin(`edits/${k}.png`).catch(()=>null);if(b)out[k]=eq(disk[k],b)?disk[k]:b}}));if(no!==loadNo)return false;disk=out;stampsAt=st;return true}
  // ---- in words, what is different between two steps
  const nm=v=>v?nameOf(v)?.name||v:'Original',J=JSON.stringify;
  function say(a,b){const A=JSON.parse(a.set),B=JSON.parse(b.set),p=A.p,q=B.p,d=k=>J(p[k]??null)!==J(q[k]??null),T=[];
    if(d('sky')&&d('env')&&q.sky===q.env)T.push('Theme: '+nm(q.env));else{if(d('sky'))T.push('Sky: '+nm(q.sky));if(d('env'))T.push('Environment: '+nm(q.env));if(d('road'))T.push('Road textures: '+nm(q.road))}
    if(!T.length||!/^Theme/.test(T[0])){if(d('body'))T.push('Road style: '+(q.body?BODYNAME[q.body]||nm(q.body):'Track’s own'));if(d('rail'))T.push('Guard rails: '+(q.rail==='none'?'None':q.rail?nm(q.rail):'Track’s own'))}
    if(d('deck')&&!d('body'))T.push('Road build');if(d('dens'))T.push('Scenery amount: '+densText(Math.round((q.dens??1)*100)));if(d('trackB'))T.push(`Track brightness: ${Math.round((q.trackB??1)*100)}%`);if(d('envB'))T.push(`Environment brightness: ${Math.round((q.envB??1)*100)}%`);if(d('mood'))T.push('Colour mood');if(d('glow'))T.push('Road glow');if(d('roadFade'))T.push('See-through road');
    if(d('fx')||d('tune'))T.push('Special effects');if(d('skyfx'))T.push('Moving things in the sky');if(d('water'))T.push('Water height: '+seaText(q.water||0).toLowerCase());if(d('liquid'))T.push('Sea made of '+(q.liquid?LIQ.KINDS[q.liquid].name.toLowerCase():'water'));if(d('title')||d('venue'))T.push('Titles');
    if(d('objs')){const x=p.objs||{},y=q.objs||{},K=[...new Set([...Object.keys(x),...Object.keys(y)])].filter(k=>J(x[k])!==J(y[k])),n=K.length,all=f=>K.every(f);T.push((n>1?n+' objects ':'Object ')+(all(k=>y[k]?.d)?'deleted':all(k=>!x[k]&&(y[k]?.add||y[k]?.of))?'added':all(k=>!y[k])?'put back':'moved'))}
    const E=[...new Set([...Object.keys(a.disk),...Object.keys(b.disk)])].filter(k=>a.disk[k]!==b.disk[k]),pic=E.filter(k=>k.includes('@bg_preview/')),tx=E.filter(k=>!pic.includes(k));if(tx.length===1){const[f,i]=tx[0].split('/');T.push((b.disk[tx[0]]?'Texture: ':'Texture back: ')+info(f,+i)[0])}else if(tx.length)T.push(tx.length+' textures');if(pic.length)T.push('Preview image');
    if(!tx.length&&J(A.fades)!==J(B.fades))T.push('Transparency');return T.slice(0,3).join(', ')+(T.length>3?' and more':'')||'Settings'}
  const now_=()=>H[cur?.n],can=()=>!!now_()&&(now_().i>0||pending),canRedo=()=>!!now_()&&!pending&&now_().i<now_().L.length-1;
  function ui(){const h=now_(),u=$('#undo'),r=$('#redo');if(!u)return;const b=hold>0||showOrig;u.disabled=b||!can();r.disabled=b||!canRedo();$('#hist').disabled=!h;const key=id=>HK.label(id)?` (${HK.label(id)})`:'';u.title=(u.disabled||pending?'Undo':'Undo: '+h.L[h.i].label)+key('undo');r.title=(r.disabled?'Redo':'Redo: '+h.L[h.i+1].label)+key('redo');if(objMode&&document.getElementById('oUndo'))document.getElementById('oUndo').disabled=!can()}
  function push(s){const h=H[cur.n];if(!h||s.n!==cur.n)return;const t=h.L[h.i];if(t.set===s.set&&sameDisk(t.disk,s.disk))return;s.label=say(t,s);s.at=Date.now();h.L.length=h.i+1;h.L.push(s);if(h.L.length>MAX)h.L.shift();h.i=h.L.length-1;autoDirty=true;PICS.soon()}
  const quiet=()=>hold>0||!$('#busy').hidden||!cur||!H[cur.n];
  async function commit(){clearTimeout(timer);if(!pending)return;if(await readDisk()===false)return;if(!pending)return;pending=false;if(!showOrig)push(snap());ui()}
  const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(quiet())return pending&&!hold&&cur?arm():undefined;line(commit).catch(e=>console.error(e))},450)};
  function mark(){if(hold||!cur||!H[cur.n])return;pending=true;last=Date.now();ui();arm()}
  // a step that must stand on its own, although the next one follows at once
  function now(){if(!pending||hold||!H[cur?.n])return;push(snap());pending=false;clearTimeout(timer)}
  async function go(to){if(!cur)return;if(showOrig)return toast('Turn off Original look first.');if(!$('#busy').hidden||fit)return;await line(commit);const h=now_();if(!h)return;const i=to(h);if(i===h.i||i<0||i>=h.L.length)return;hold++;ui();const was=h.i;
    try{$('#toast').hidden=true;cancelDraft();await flushStore();await readDisk();const a=snap(),b=h.L[i],A=JSON.parse(a.set),B=JSON.parse(b.set),K=[...new Set([...Object.keys(a.disk),...Object.keys(b.disk)])].filter(k=>a.disk[k]!==b.disk[k]),d=k=>J(A.p[k]??null)!==J(B.p[k]??null),heavy=HEAVY.some(d)||(B.p.sky||B.p.env)&&d('fx');
      if(heavy||K.length>20){JOB(i<was?'Undoing':'Redoing')}
      for(const k of K){if(b.disk[k]){const r=await(await api('PUT',`edits/${k}.png`,b.disk[k])).json();stampsAt[k]=r.stamp;disk[k]=b.disk[k]}else{await api('DELETE',`edits/${k}.png`);delete stampsAt[k];delete disk[k]}}
      const S=new Set([files[0],...Object.keys(A.fades),...Object.keys(B.fades),...Object.keys(A.fmts),...Object.keys(B.fmts)]),kept=proj.kept;proj={...B.p,fx:B.p.fx||{},...(kept?{kept}:{})};for(const f of S){fades[f]=B.fades[f]||{};fmts[f]=B.fmts[f]||{};store(f)}await flushStore();h.i=i;
      swapUI();moreUI();if(heavy)await reswap();else{if(d('objs')){await withAdds(plan);view.objects(proj.objs);objPick(objSel.filter(x=>!x.gone&&view.items.includes(x)));if(view.need)await reswap()}if(K.length)await sync();applyFades();for(const g of glowSet(files[0]))refresh(files[0],g);list();panel();meterSoon()}
      if(K.some(k=>k.includes('@bg_preview/')))await ttlLoad();else ttlUI();if(typeof MOOD!=='undefined')MOOD.ui();header();autoDirty=true;toast((i<was?'Undone: '+h.L[i+1].label:'Redone: '+b.label)+(Math.abs(i-was)>1?` (${Math.abs(i-was)} steps)`:''))}
    finally{hold--;pending=false;$('#busy').hidden=true;ui()}}
  const undo=guard(()=>go(h=>h.i-1)),redo=guard(()=>go(h=>h.i+1));
  // a track is open: the first step, or what changed since it was last open
  function opened(){pending=false;clearTimeout(timer);line(async()=>{if(await readDisk()===false)return;const s=snap(),h=H[cur.n];if(!h){s.label='When you opened it';s.at=Date.now();H[cur.n]={L:[s],i:0};autoDirty=false;autoAt=Date.now()}else push(s);const K=Object.keys(H);if(K.length>6)delete H[K.find(k=>k!==cur.n)];ui()}).catch(e=>console.error(e))}
  // ---- saves by itself: every few minutes of work, when leaving a track, and before big steps
  async function auto(name){if(!cur||!autoDirty||hold)return;autoDirty=false;autoAt=Date.now();await flushStore();const h=now_(),n=h?h.i:0;await post('history',{name:name||(n?h.L[h.i].label:'While working')})}
  async function leave(){if(!cur||hold)return;if(pending)await line(commit).catch(()=>{});await PICS.flush().catch(()=>{});await auto().catch(e=>console.error(e))}
  setInterval(()=>{if(autoDirty&&!quiet()&&Date.now()-autoAt>240000&&Date.now()-last>4000)auto().catch(e=>console.error(e))},15000);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&autoDirty&&!quiet()&&Date.now()-autoAt>60000)auto().catch(()=>{})});
  const ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'just now':m<60?m+' min ago':new Date(t).toLocaleTimeString([],{timeStyle:'short'})};
  const show=guard(async()=>{await line(commit);const h=now_();if(!h)return;const d=dialog(el('h2',{textContent:'History of '+cur.name}),el('p',{className:'dim',textContent:'Click a step to go back to it, or forward again. A new change replaces the steps after it. The list is kept until you close or reload the Studio.'}),el('div',{className:'hist'},...h.L.map((s,i)=>el('button',{type:'button',className:i===h.i?'on':i>h.i?'later':'',ariaCurrent:i===h.i?'step':null,onclick:guard(async()=>{d.close();await go(()=>i)})},el('span',{textContent:s.label}),el('span',{className:'dim',textContent:i===h.i?'now':ago(s.at)}))).reverse()),el('div',{className:'row'},el('button',{type:'button',textContent:'Earlier automatic saves…',onclick:()=>{d.close();savesDialog(true)}}),el('button',{className:'p',textContent:'Close'})));d.querySelector('.on')?.scrollIntoView({block:'center'})});
  const store0=store;store=f=>{store0(f);mark()};
  $('#undo').onclick=undo;$('#redo').onclick=redo;$('#hist').onclick=show;
  return{mark,now,undo,redo,can,opened,leave,auto,ui,show,wait:()=>line(commit),H}})();
// ---------- before and after: the game's own track in a second 3D view that lies over the left part and follows the same camera
const CMP=(()=>{let on=false,v=null,at=.5,n='';const cv=$('#cv2'),bar=$('#cmpBar'),box=$('#cmpBox');
  const place=()=>{const p=(at*100).toFixed(2)+'%';cv.style.clipPath=`inset(0 ${(100-at*100).toFixed(2)}% 0 0)`;bar.style.left=p;bar.ariaValueNow=String(Math.round(at*100));box.style.setProperty('--at',p)};
  function build(){if(!v){v=new View(cv);v.buildRide=()=>{v.ride=view.ride}}const st=files[0],px=(f,i)=>{const x=F[f].tex[i];return!x||x.empty?null:{px:orig(f,i),w:x.w,h:x.h,grey:x.grey}};v.load(coliNow(),[F[st],F[cur.bg]],px,null,()=>null);v.light=CAT.light[cur.n];v.solid=v.lum=null;v.fade();const fx={any:false,tune:{}};for(const k of FXS.list({n:slotOf(cur.n),bg:cur.bg,light:CAT.light[cur.n],fog:coliNow().fog})){fx[k]=true;if(FXS.FX[k].bit&&FXS.FX[k].view)fx.any=true}v.fx=fx;n=cur.n;view.dirty=true}
  const draw=()=>{if(!on&&!pk||!v||n!==cur.n)return;v.pos=view.pos;v.f=view.f;v.up=view.up;v.time=view.time;v.show=view.show;v.ride=view.ride;v.update();v.draw()};
  const drop=()=>{if(!on&&!pk&&n){v?.clear();n=''}},track=()=>{if(on)build();else drop()};
  // the original over the whole view for as long as a key is held. It stays loaded for a minute, so the next look is instant
  let pk=false,pt=0;const peek=x=>{if(x===pk||x&&(showOrig||fit||!cur||!view.items.length||!$('#busy').hidden||PAINT.on||PHOTO.on))return;pk=x;clearTimeout(pt);box.querySelector('.tag.l').textContent=x?'Original':'Before';if(x){if(n!==cur.n)build();box.hidden=false;box.classList.add('peek');cv.style.clipPath='none'}else{box.classList.remove('peek');place();box.hidden=!on;pt=setTimeout(drop,60000)}view.dirty=true};
  const set=guard(async x=>{if(x&&showOrig)$('#orig').click();on=x;box.hidden=!x;$('#cmp').ariaPressed=String(x);if(x){place();build()}else{v?.clear();n=''}});
  $('#cmp').onclick=()=>set(!on);
  bar.onpointerdown=e=>{e.preventDefault();bar.setPointerCapture(e.pointerId);bar.onpointermove=m=>{const r=box.getBoundingClientRect();at=Math.max(.02,Math.min(.98,(m.clientX-r.left)/r.width));place()}};bar.onpointerup=bar.onpointercancel=()=>{bar.onpointermove=null};bar.ondblclick=()=>{at=.5;place()};
  bar.onkeydown=e=>{const d={ArrowLeft:-.05,ArrowRight:.05}[e.key];if(d){e.preventDefault();e.stopPropagation();at=Math.max(.02,Math.min(.98,at+d));place()}};
  return{draw,track,set,peek,orig:x=>{if(pk)return true;if(!on)return false;const r=box.getBoundingClientRect();return(x-r.left)/r.width<at},get on(){return on}}})();
