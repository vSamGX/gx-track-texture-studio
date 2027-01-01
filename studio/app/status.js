'use strict';
// The status bar, the size of the small pictures, the checkerboard, recent tracks, what changed since the last export, and small helpers around the 3D view.
// ---------- small pictures: one size for the list and the catalog
const THUMBS=(()=>{const N=88,all=()=>document.querySelectorAll('.tsz'),v=()=>{const x=+localStorage.thumb;return x>=56&&x<=200?x:N},set=x=>{if(x===N)delete localStorage.thumb;else localStorage.thumb=x;put()};
  const put=()=>{document.documentElement.style.setProperty('--ts',v()+'px');for(const i of all())i.value=v()},wire=i=>{i.value=v();i.oninput=()=>set(+i.value);i.ondblclick=()=>set(N);return i};
  for(const i of all())wire(i);put();return{slider:()=>wire(el('input',{type:'range',className:'tsz',min:56,max:200,step:4,ariaLabel:'Size of the pictures',title:'Size of the pictures. Double-click for normal'}))}})();
// ---------- the squares behind see-through textures. Without a choice they follow the theme
const CHK=(()=>{const R=document.documentElement,HEX=/^#[0-9a-f]{6}$/;let S={};try{const o=JSON.parse(localStorage.chk||'{}')||{};if(HEX.test(o.a))S.a=o.a;if(HEX.test(o.b))S.b=o.b;if(o.s>=4&&o.s<=64)S.s=+o.s}catch{}
  const put=()=>{for(const[k,c,u]of[['a','--chk1',''],['b','--chk2',''],['s','--chkS','px']])if(S[k]===undefined)R.style.removeProperty(c);else R.style.setProperty(c,S[k]+u);if(Object.keys(S).length)localStorage.chk=JSON.stringify(S);else delete localStorage.chk};put();
  const now=c=>getComputedStyle(R).getPropertyValue(c).trim();
  const box=()=>{const a=el('input',{type:'color',ariaLabel:'First colour'}),b=el('input',{type:'color',ariaLabel:'Second colour'}),s=el('input',{type:'range',min:4,max:64,step:2,ariaLabel:'Size of the squares'}),back=el('button',{type:'button',textContent:'Reset'}),show=()=>{a.value=now('--chk1');b.value=now('--chk2');s.value=S.s||16;back.disabled=!Object.keys(S).length};
    a.oninput=()=>{S.a=a.value;put();show()};b.oninput=()=>{S.b=b.value;put();show()};s.oninput=()=>{S.s=+s.value;if(S.s===16)delete S.s;put();show()};back.onclick=()=>{S={};put();show()};show();
    return el('fieldset',{className:'inv'},el('legend',{textContent:'Squares behind see-through textures'}),el('div',{className:'chr'},el('div',{className:'chk chkp',ariaHidden:'true'}),el('label',{},a,b,'Colours'),el('label',{},s,'Size'),back))};
  return{box}})();
// ---------- the tracks opened last, at the top of the track list. One counts after a few seconds, so an export that goes through many does not
const RECENT=(()=>{const get=()=>{try{const a=JSON.parse(localStorage.recent||'[]');return Array.isArray(a)?a:[]}catch{return[]}};
  const fill=()=>{const L=get().filter(n=>n!==cur?.n&&CAT.courses.some(c=>c.n===n)).slice(0,5),g=el('optgroup',{label:'Recent'});g.append(...L.map(n=>{const c=CAT.courses.find(c=>c.n===n);return c.slot&&c.author?byOpt(c):el('option',{value:n,textContent:c.name})}));fillSel($('#course'),...(L.length?[g]:[]),...groups());if(cur)$('#course').value=cur.n};
  const put=n=>{fill();const wait=()=>setTimeout(()=>{if(cur?.n!==n)return;if(!$('#busy').hidden||$('#exp').disabled)return wait();localStorage.recent=JSON.stringify([n,...get().filter(x=>x!==n)].slice(0,8))},4000);wait()};
  return{fill,put}})();
// ---------- changed since the last export. The Studio saves by itself, so this is the difference that matters
const EXPD=(()=>{let S={},t=0,no=0,now=null;try{S=JSON.parse(localStorage.expAt||'{}')||{}}catch{}
  const sort=v=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sort(v[k])])):v,flat=p=>JSON.stringify(Object.keys(p||{}).sort().filter(k=>!plainVal(k,p[k])).map(k=>[k,sort(p[k])]));
  const hash=s=>{let a=5381,b=52711;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=(a*33^c)>>>0;b=(b*31+c)>>>0}return a.toString(36)+b.toString(36)};
  const read=()=>Promise.all([api0('GET','api/projects').then(r=>r.json()),api0('GET','api/edits').then(r=>r.json())]);
  const of=(n,[P,E])=>{const st='st'+n,bg=ownBgName(n),ed={};for(const k in E)if(k.startsWith(st+'/')||k.startsWith(st+'@')||k.startsWith(bg+'/'))ed[k]=E[k];return{set:hash(flat(P[st])+flat(P[bg])),ed}};
  async function done(ns){try{await flushStore();const d=await read();for(const n of ns)S[n]=of(n,d);localStorage.expAt=JSON.stringify(S);await check()}catch(e){console.error(e)}}
  async function check(){const my=++no,n=cur?.n;if(!n||!S[n]){now=null;return paintAll()}const a=S[n],b=of(n,await read());if(my!==no||cur.n!==n)return;const K=new Set([...Object.keys(a.ed),...Object.keys(b.ed)].filter(k=>a.ed[k]!==b.ed[k]));now={n,K,same:!K.size&&a.set===b.set};paintAll()}
  const say=()=>!now||now.n!==cur?.n?'':now.same?' · exported':' · not exported yet';
  const tile=b=>{const[f,i]=b.key||[],k=f&&(f===cur.bg?ownBgName(cur.n):f)+'/'+pad(i),v=!!(k&&now&&now.n===cur.n&&now.K.has(k));b.classList.toggle('nx',v);b.title=info(f,i)[0]+(v?'\nChanged since the last export':'')};
  function paintAll(){for(const k in cells)tile(cells[k]);const n=changed(),x=$('#stX');if(n)$('#info').textContent=n+(n>1?' changes':' change')+say();x.textContent=$('#info').textContent;x.hidden=!n}
  const soon=()=>{clearTimeout(t);t=setTimeout(()=>flushStore().then(check).catch(e=>console.error(e)),700)};
  return{done,say,soon,tile}})();
// ---------- the status bar
const STAT=(()=>{let last=null,t=0,cell='',cool=0;const cv=$('#cv'),put=(id,v)=>{const s=$(id);s.hidden=v===undefined||v===null||v==='';if(!s.hidden&&typeof v==='string')s.textContent=v;return s};
  function show(o){const z=o?.zoom;put('#stN',o?`${o.name}${o.file?' · '+o.file:''}`:'');put('#stS',o?.w?`${o.w}×${o.h}`:'');put('#stF',o?.fmt===undefined?'':GX.FMT[o.fmt]?.[0]);put('#stZ',z?(z<.0995?(z*100).toFixed(1):Math.round(z*100))+'%':'');put('#stP',o?.x===undefined?'':`${o.x}, ${o.y}`);const c=o?.c,s=put('#stC',c?c.join(' '):'');if(c){const i=el('i');i.style.background=`rgb(${c[0]} ${c[1]} ${c[2]} / ${c[3]/255})`;s.prepend(i)}}
  const texOf=(f,i,og)=>{const s=og?F[f].tex[i]:texSize(f,i);return{name:info(f,i)[0],file:`${real(f)} #${i}`,w:s.w,h:s.h,fmt:s.fmt}};
  const rest=()=>show(sel&&F[sel.f]?texOf(sel.f,sel.i,showOrig):null);
  // the pixel under the pointer on a flat picture, which is fitted into its frame
  const flat=(c,e,p)=>{if(!p)return{};const r=c.getBoundingClientRect(),W=c.clientWidth,H=c.clientHeight,k=Math.min(W/p.w,H/p.h),x=Math.floor((e.clientX-r.left-c.clientLeft-(W-p.w*k)/2)/k),y=Math.floor((e.clientY-r.top-c.clientTop-(H-p.h*k)/2)/k),q=(y*p.w+x)*4;return x<0||y<0||x>=p.w||y>=p.h?{zoom:k}:{zoom:k,x,y,c:[...p.px.slice(q,q+4)]}};
  // the road glow is worked out for the whole picture: once for each texture that is pointed at
  let kept={};const pic=(f,i)=>{const o=F[f],e=draftOf(f,i)||o.edits[i],k=[f,i,showOrig,JSON.stringify(proj.glow)].join();if(kept.k!==k||kept.e!==e||kept.b!==o.base[i])kept={k,e,b:o.base[i],p:shown(f,i)};return kept.p};
  function look(e){const T=e.target;if(!cur||!(T instanceof Element)||!$('#busy').hidden||$('#dlg').open)return rest();
    if(T===cv){if(e.buttons||keys.size||riding)return;const h=PAINT.probe(e.clientX,e.clientY),it=h?.item,can=objMode&&!showOrig&&it&&!it.gone&&!isTrack(it)&&(!it.sky||isBody(it));cv.classList.toggle('mv',!!can&&objSel.includes(it)&&!objBig(it));cv.classList.toggle('hit',!!can&&!objSel.includes(it));if(!h||h.f===undefined)return rest();return show({...texOf(h.f,h.i,h.og),...h})}
    const b=T.closest('.t');if(b?.key&&F[b.key[0]]){const[f,i]=b.key;return show({...texOf(f,i,showOrig),...(T.tagName==='CANVAS'?flat(T,e,pic(f,i)):{})})}
    if(b?.e){const p=thumbs.get(b.e.f+'/'+b.e.i);return show({name:b.e.name,file:b.e.png?'':`${b.e.f} #${b.e.i}`,w:p?.W||p?.w,h:p?.H||p?.h,fmt:p?.fmt})}
    if(sel&&F[sel.f]&&/^p[ON]$/.test(T.id)){const{f,i}=sel,x=F[f].tex[i],og=T.id==='pO',e2=draftOf(f,i)||F[f].edits[i],p=og?{px:orig(f,i),w:x.w,h:x.h}:e2?{px:e2.game,w:e2.w,h:e2.h}:base(f,i);return show({...texOf(f,i,og),w:p.w,h:p.h,...flat(T,e,p)})}
    if(fit&&T.id==='fS'){const S=fit.S,o=sel&&!(S.W===TTL.PW&&S.H===TTL.PH)?texOf(sel.f,sel.i):{name:'Your picture'};return show({...o,w:S.W,h:S.H,zoom:T.clientWidth/S.W})}
    rest()}
  const run=()=>{t=0;if(!last)return;const e=last;last=null;const a=performance.now();try{look(e)}catch(x){console.error(x)}cool=Math.min(400,Math.max(60,(performance.now()-a)*4))};
  function wire(){addEventListener('pointermove',e=>{last=e;t||=setTimeout(run,cool||60)},{passive:true});document.addEventListener('pointerleave',()=>{last=null;rest()});const p0=panelDraw;panelDraw=function(){p0();if(!last)rest()};favGet().catch(()=>{})}
  return{wire,rest}})();
// ---------- the original for as long as its key is held
{let held='';const off=()=>{if(held){held='';CMP.peek(false)}},typing=t=>t.isContentEditable||/^(SELECT|TEXTAREA)$/.test(t.tagName)||t.tagName==='INPUT'&&!/^(range|checkbox|radio|button|color|file)$/.test(t.type);
  addEventListener('keydown',e=>{if(e.repeat||held||e.defaultPrevented||HK.of(e)!=='peek'||typing(e.target)||$('#dlg').open)return;held=HK.code(e);CMP.peek(true)});addEventListener('keyup',e=>{if(HK.code(e)===held)off()});addEventListener('blur',off);document.addEventListener('visibilitychange',off)}
// ---------- pointers of the paint tools: their button's own icon, with a dark edge so they show on any road
{const c=d=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#000" stroke-width="4"/><path d="${d}" stroke="#fff" stroke-width="1.700"/></svg>`)}")`,s=document.documentElement.style;s.setProperty('--cu-pick',c('M3 21l1-4 9-9 3 3-9 9zM12 6l6 6M15 9l3-3a2 2 0 0 0-3-3l-3 3'));s.setProperty('--cu-fill',c('M10 3l9 9-7 7-8-8zM4 11h14M4 19c-1.500-2 0-4 0-4s1.500 2 0 4'))}
// ---------- a file held over the 3D view: what it will change lights up, with its name beside the pointer
{const mid=$('#mid'),cv=$('#cv'),tag=el('div',{id:'dropTag',hidden:true});mid.append(tag);let on=false,was=null,at=0;
  const end=()=>{if(!on)return;on=false;tag.hidden=true;view.sel=was;flashEnd=0;view.dirty=true};
  mid.addEventListener('dragover',e=>{const it=[...e.dataTransfer?.items||[]].find(i=>i.kind==='file');if(!it||e.target!==cv||fit||!cur||!$('#busy').hidden)return end();if(!on){on=true;was=view.sel;at=0}const r=mid.getBoundingClientRect(),x=e.clientX-r.left;tag.style.left=Math.min(x,r.width-200)+'px';tag.style.top=Math.min(e.clientY-r.top,r.height-50)+'px';if(performance.now()-at<140)return;at=performance.now();
    if(it.type&&!it.type.startsWith('image/')&&!/model|zip|octet/.test(it.type)){tag.textContent='This is not a picture or a 3D model';view.sel=was}else if(!it.type.startsWith('image/')){tag.textContent='Opens as a 3D model';view.sel=was}
    else{const h=PAINT.probe(e.clientX,e.clientY),q=h?.f!==undefined?h:sel;if(q){view.sel=new Set(F[q.f].group[q.i].map(k=>q.f+'/'+k));flashEnd=performance.now()+1600;tag.textContent='Replaces: '+info(q.f,q.i)[0]}else{view.sel=was;tag.textContent='Drop it on a surface'}}tag.hidden=false;view.dirty=true},true);
  mid.addEventListener('dragleave',e=>{if(!mid.contains(e.relatedTarget))end()},true);mid.addEventListener('drop',end,true);addEventListener('dragend',end)}
