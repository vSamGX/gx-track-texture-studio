'use strict';
// The page around the 3D view: tabs on the left, the View and Objects menus, and the panel on the right that opens when something is picked.
const LAY=(()=>{
  const num=(k,d)=>{const v=+localStorage[k];return Number.isFinite(v)&&v>0?v:d},M=document.querySelector('main'),wide=()=>innerWidth>900,W={l:num('leftW',325),r:num('rightW',300)};
  const size=(k,v,keep)=>{const room=innerWidth-(k==='l'?(open?W.r:0):lopen?W.l:0)-340;v=Math.round(Math.max(k==='l'?250:260,Math.min(v,k==='l'?520:600,Math.max(260,room))));if(keep){W[k]=v;localStorage[k==='l'?'leftW':'rightW']=v}M.style.setProperty('--'+k+'w',v+'px');const h=$(k==='l'?'#lSize':'#rSize');h.ariaValueNow=String(v);if(typeof view!=='undefined'&&view)view.dirty=true};
  // ---- right panel: closed until something is picked. Closed by hand, it opens again with the next pick
  let open=false,was='',lopen=localStorage.leftShut!=='1';const lshow=v=>{lopen=v;M.classList.toggle('lshut',!v);$('#lTab').hidden=v;if(v)delete localStorage.leftShut;else localStorage.leftShut='1';size('l',W.l);size('r',W.r)};
  const show=v=>{open=v;M.classList.toggle('rshut',!v);$('#rTab').hidden=v;$('#rTab').ariaExpanded=String(v);size('l',W.l);size('r',W.r)};
  const what=()=>fit?'fit':typeof objSel!=='undefined'&&objMode?(objSel.length?'o'+objSel.map(i=>i.key).join():objHere().length?'':''):sel?'t'+sel.f+'/'+sel.i:'';
  // after every redraw of the panel: a new pick opens it, letting go of everything closes it
  const panel=()=>{const w=what();if(w===was)return;const had=was;was=w;if(w&&!open&&(had!=='fit'))show(true);else if(!w&&open)show(false)};
  const drag=(h,k)=>{h.onpointerdown=e=>{e.preventDefault();h.setPointerCapture(e.pointerId);h.classList.add('on');h.onpointermove=m=>size(k,k==='l'?m.clientX:innerWidth-m.clientX,true)};h.onpointerup=h.onpointercancel=()=>{h.onpointermove=null;h.classList.remove('on')};h.ondblclick=()=>size(k,k==='l'?325:300,true);h.onkeydown=e=>{const d={ArrowLeft:-20,ArrowRight:20}[e.key];if(d){e.preventDefault();e.stopPropagation();size(k,W[k]+(k==='l'?d:-d),true)}}};
  // ---- tabs
  const T=[...document.querySelectorAll('#tabs [role=tab]')],tab=(id,focus)=>{const t=T.find(t=>t.id===id)||T[0];for(const x of T){const on=x===t;x.ariaSelected=String(on);x.tabIndex=on?0:-1;document.getElementById(x.getAttribute('aria-controls')).hidden=!on}localStorage.tab=t.id;if(focus)t.focus()};
  T.forEach((t,i)=>{t.onclick=()=>tab(t.id);t.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();e.stopPropagation();tab(T[(i+d+T.length)%T.length].id,true)}}});
  // ---- menus over the 3D view
  const shut=x=>{for(const m of document.querySelectorAll('.menu'))if(m!==x&&!m.hidden){m.hidden=true;document.querySelector(`[aria-controls=${m.id}]`).ariaExpanded='false'}};
  for(const b of document.querySelectorAll('.mbtn')){const m=document.getElementById(b.getAttribute('aria-controls'));b.onclick=()=>{shut(m);m.hidden=!m.hidden;b.ariaExpanded=String(!m.hidden);if(!m.hidden)m.querySelector('button').focus({preventScroll:true})};m.addEventListener('click',e=>{const q=e.target.closest('button');if(q&&q.ariaPressed===null)shut()});
    m.addEventListener('keydown',e=>{const L=[...m.querySelectorAll('button')],d={ArrowDown:1,ArrowUp:-1}[e.key];if(d){e.preventDefault();e.stopPropagation();L[(L.indexOf(document.activeElement)+d+L.length)%L.length].focus()}})}
  addEventListener('pointerdown',e=>{if(!e.target.closest?.('.mwrap'))shut()},true);addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.menu:not([hidden])')){const b=document.querySelector('.mbtn[aria-expanded=true]');shut();b?.focus();e.stopImmediatePropagation()}},true);
  // ---- buttons that stand for another one, and the marks that tell a menu holds something switched away from normal
  const twins=[...document.querySelectorAll('[data-for]')];for(const b of twins)b.onclick=()=>document.getElementById(b.dataset.for).click();
  const marks=()=>{for(const b of twins){const o=document.getElementById(b.dataset.for);b.disabled=o.disabled;if(o.ariaPressed!==null)b.ariaPressed=o.ariaPressed}const on=i=>$('#'+i).ariaPressed==='true';$('#mView').classList.toggle('mark',!on('sTrack')||!on('sBg')||on('orig')||on('seeHit')||on('seeRail')||on('anim')||on('cmp'));$('#mObj').classList.toggle('mark',on('objs'));$('#mid').classList.toggle('riding',on('ride'))};
  const mo=new MutationObserver(marks);for(const i of['sTrack','sBg','anim','orig','seeHit','seeRail','cmp','objs','ride','addObj','impObj','favs','snap'])mo.observe($('#'+i),{attributes:true,attributeFilter:['aria-pressed','disabled']});
  $("#rTab").onclick=()=>{was=what();show(true)};$('#rShut').onclick=()=>{if(fit)return toast('Finish placing the picture first.');show(false);was='';$('#rTab').focus()};drag($('#lSize'),'l');drag($('#rSize'),'r');addEventListener('resize',()=>{size('l',W.l);size('r',W.r)});
  $('#lShut').onclick=()=>{const f=document.activeElement,inside=$('#left').contains(f)||f===$('#lTab');lshow(!lopen);if(inside)(lopen?$('#lShut'):$('#lTab')).focus()};tab(localStorage.tab);show(false);lshow(lopen);marks();
  // ---- nothing to show yet: the ways in, right where the track will be
  const empty=msg=>{const b=$('#busy');b.hidden=false;b.replaceChildren(el('div',{className:'empty'},el('h2',{textContent:'No game chosen yet'}),el('p',{textContent:msg||'Choose your copy of F-Zero GX to see its tracks here. It is only read, never changed.'}),el('div',{className:'row'},el('button',{type:'button',id:'eGame',className:'p',textContent:'Choose game files…',onclick:()=>settings()}),el('button',{type:'button',id:'eCust',textContent:'Import custom track…',onclick:()=>customDialog()}))))};
  return{panel,show,tab:(id,f)=>{if(!lopen)lshow(true);tab(id,f)},empty,marks}})();
