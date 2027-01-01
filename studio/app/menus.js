'use strict';
// The menu of the right button: on small pictures, on objects and on the track.
const CTX=(()=>{let box=null,back=null;
  const shut=()=>{if(!box)return;const had=box.contains(document.activeElement);box.remove();box=null;if(had&&back?.isConnected)back.focus({preventScroll:true})};
  // items: [words, icon, what it does, hotkey id, off] | 'words of a heading' | null for a line
  function open(x,y,name,items,byKey){shut();back=document.activeElement;box=el('div',{className:'ctx',role:'menu',ariaLabel:name,tabIndex:-1});
    const L=items.filter(i=>i!==false&&i!==undefined&&i!=='').filter((i,k,a)=>i!==null||k&&k<a.length-1&&a[k-1]!==null);
    box.append(...L.map(i=>{if(i===null)return el('hr');if(typeof i==='string')return el('h4',{textContent:i,title:i});const[t,ic,fn,key,off]=i,b=el('button',{type:'button',textContent:t,disabled:!!off,onclick:()=>{shut();fn()}});b.setAttribute('role','menuitem');b.dataset.fix='1';b.dataset.i=ic;const k=key&&HK.label(key);if(k)b.append(el('kbd',{textContent:k}));return b}));
    document.body.append(box);const r=box.getBoundingClientRect();box.style.left=Math.max(6,Math.min(x,innerWidth-r.width-6))+'px';box.style.top=Math.max(6,Math.min(y,innerHeight-r.height-6))+'px';if(byKey)box.querySelector('button:not(:disabled)')?.focus();else box.focus({preventScroll:true})}
  addEventListener('pointerdown',e=>{if(box&&!box.contains(e.target))shut()},true);addEventListener('blur',shut);addEventListener('resize',shut);addEventListener('wheel',e=>{if(box&&!box.contains(e.target))shut()},{capture:true,passive:true});
  addEventListener('keydown',e=>{if(!box)return;const B=[...box.querySelectorAll('button:not(:disabled)')],i=B.indexOf(document.activeElement),d={ArrowDown:1,ArrowUp:-1}[e.key];if(d)B[(i<0&&d<0?B.length-1:i+d+B.length)%B.length]?.focus();else if(e.key==='Home')B[0]?.focus();else if(e.key==='End')B.at(-1)?.focus();else if(e.key==='Escape'||e.key==='Tab')shut();else if((e.key==='Enter'||e.key===' ')&&i>=0)B[i].click();else return shut();e.preventDefault();e.stopImmediatePropagation()},true);
  addEventListener('contextmenu',e=>{if(box?.contains(e.target))e.preventDefault()});
  // ---- what can be done with one texture
  const file=fn=>{const i=el('input',{type:'file',accept:'image/*',onchange:()=>i.files[0]&&fn(i.files[0])});i.click()};
  const star=(f,i)=>{const b=favHere(f,i),on=b.ariaPressed==='true';return[on?'Remove from favorites':'Add to favorites','star',()=>b.onclick()]};
  const texItems=(f,i,places)=>{const to=fn=>async()=>{await choose(f,i,true);await fn()};return[
    places!==undefined&&['Show in 3D','eye',to(()=>{const u=view.uses(keysOf())[0];if(u){stopRide();view.goto(u);flash()}}),null,!places],
    ['Texture catalog…','picture',to(texCatalog)],['Choose a picture…','folder',()=>file(p=>{choose(f,i,true);replace(p)})],['Open in image editor','pencil',to(guard(openEditor))],['Save a copy as PNG','save',()=>savePng(f,i)],star(f,i),
    ['Back to original','undo',to(guard(async()=>{cancelDraft();await toOrig(f,i);panel()})),null,isOrig(f,i)]]};
  const at=(e,b)=>{const k=e.button!==2,r=b.getBoundingClientRect();return[k?r.left+r.width/2:e.clientX,k?r.top+r.height/2:e.clientY,k]};
  const free=()=>$('#busy').hidden&&!$('#dlg').open;
  $('#grid').addEventListener('contextmenu',e=>{const b=e.target.closest('.t');if(!b)return;e.preventDefault();if(!free()||fit)return;const[f,i]=b.key,[x,y,k]=at(e,b),n=info(f,i)[0];open(x,y,n,[n,...texItems(f,i,view.uses(new Set(F[f].group[i].map(k=>f+'/'+k))).length)],k)});
  $('#dGrid').addEventListener('contextmenu',e=>{const b=e.target.closest('.t');if(!b)return;e.preventDefault();if(!free())return;const[x,y,k]=at(e,b),s=b.querySelector('.star'),n=b.e?.name||b.o?.name||b.title;
    open(x,y,n,[n,b.e?['Try it on the track','eye',()=>b.click(),null,!sel]:['Add to the track','plus',()=>b.click()],s&&[s.ariaPressed==='true'?'Remove from favorites':'Add to favorites','star',()=>s.click()]],k)});
  // ---- in the 3D view: the object and the texture under the pointer, and the place itself
  function atView(x,y,byKey){if(!free()||fit||PAINT.on||PHOTO.on||!cur||!view.items.length)return;const h=byKey?null:PAINT.probe(x,y),it=byKey?objSel[0]:h?.item,f=byKey?sel?.f:h?.f,i=byKey?sel?.i:h?.i,out=[];
    if(showOrig)return open(x,y,'Track',[['Show my version','compare',()=>$('#orig').click(),'orig'],null,['Starting line','flag',toStart,'start'],['Whole track','map',()=>$('#over').click(),'over']],byKey);
    if(it&&!it.gone&&!isTrack(it)&&(!it.sky||isBody(it))){const L=objSel.includes(it)?[...objSel]:[it],n=L.length,same=view.items.filter(q=>!view.unseen(q)&&q.m.name===it.m.name&&q.m.file===it.m.file&&!q.gone&&!isTrack(q)),use=fn=>()=>{giz.off=null;if(objMode)objPick(L);else{objSel=L;view.dirty=true;panel()}fn?.()},edit=fn=>()=>{if(!objMode)$('#objs').click();objPick(L);fn?.()};
      out.push(n>1?`${n} objects`:objName(it),['Move, turn, animate…','move',edit()],['Duplicate','copy',use(objDup),'dup',!L.some(copyable)],['Copy','copy',use(objCopy),'copy',!L.some(copyable)],['Snap to track','magnet',edit(()=>snapTrack(L.map(q=>q.key)))],same.length>1&&n<same.length&&[`Select all ${same.length} like this`,'cube',()=>{if(!objMode)$('#objs').click();objPick(same)}],
        L.some(q=>!q.copy&&proj.objs?.[q.key])&&['Put back','undo',()=>{objDo(O=>{for(const q of L)if(!q.copy)delete O[q.key]});panel()}],['Delete','trash',use(objDelete),'del'],null)}
    if(f!==undefined){if(!byKey)HERE.at(x,y);out.push(info(f,i)[0],...texItems(f,i),null,...byKey?[]:HERE.menu())}
    out.push(objClip&&['Paste object here','paste',()=>{objMouse=[x,y];if(!objMode)$('#objs').click();objPaste()},'paste'],['Paint on the track','brush',()=>PAINT.start(),'paint'],['Add object…','plus',()=>objCatalog(),'add'],null,['Starting line','flag',toStart,'start'],['Whole track','map',()=>$('#over').click(),'over']);
    open(x,y,'Track',out,byKey)}
  // the menu key, or Shift+F10, while the 3D view has the focus
  $('#cv').addEventListener('contextmenu',e=>{if(e.button===2||e.ctrlKey)return;const r=$('#cv').getBoundingClientRect();atView(r.left+r.width/2,r.top+r.height/2,true)});
  return{open,shut,view:(x,y)=>atView(x,y,false)}})();
