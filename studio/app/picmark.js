'use strict';
// The small P beside an option that Piconet does not show, the line in the memory box and the names in the export summary.
// Known from what a race in Piconet gets: only the track's own three files (models, textures, course). It runs its own race program and loads the game's own background.
const PICM=(()=>{
  const PROG='Piconet runs its own program, so this shows in the real game and in Dolphin, but not in Piconet: not with Test track, and not in the Piconet launcher.';
  const WHY={fx:PROG,venue:PROG,pic:PROG,bg:'With Test track, Piconet loads the game’s own background, so changed background textures do not show there. The game and Dolphin show them.'};
  const say=e=>{e.preventDefault();e.stopPropagation();toast(e.currentTarget.title)};
  const mark=(k,on)=>el('span',{className:'pm'+(on?' on':''),textContent:'P',title:WHY[k],role:'img',ariaLabel:'Not in Piconet',onclick:say});
  // is this effect different from what the track has by itself?
  const own=k=>FXS.list(fxOf()).includes(k),diff=k=>{const x=fxNow()[k];return own(k)?x===false?'switched off':tuneNow()[k]?'own colour or intensity':'':x===true?proj.fx?.[k]?'added':FXS.SKYW.storm.includes(k)&&proj.skyfx?.includes('storm')?'part of Storm clouds':k==='comet'&&proj.skyfx?.includes('shower')?'part of Meteor shower':'comes with the environment':''};
  // fog lies in the course file, which Piconet does read
  const inProg=k=>FXS.FX[k]?.bit!==undefined,fx=k=>inProg(k)?mark('fx',!!diff(k)):null;
  function now(){if(!cur||!proj)return[];const L=[];for(const k in FXS.FX){const d=inProg(k)&&diff(k);if(d)L.push([`${FXS.FX[k].name}: ${d}`,WHY.fx])}if(proj.venue)L.push(['Venue title',WHY.venue]);if(ttl.px)L.push(['Preview image',WHY.pic]);const n=Object.keys(F[cur.bg]?.edits||{}).length;if(n)L.push([`${n} edited background texture${n>1?'s':''}`,WHY.bg]);return L}
  const count=n=>`${n} option${n>1?'s':''} won’t show`,list=L=>el('ul',{},...L.map(([t,w])=>el('li',{title:w,textContent:t})));
  let tv=null,tp=null,was='';
  function ui(){if(!cur)return;if(!tv){tv=mark('venue');tp=mark('pic');$('#tVen').closest('label').firstChild.after(tv);$('#tOrig').after(tp)}tv.classList.toggle('on',!!proj.venue);tp.classList.toggle('on',!!ttl.px);
    const L=picNo()||showOrig?[]:now(),k=JSON.stringify(L),b=$('#picL');b.hidden=!L.length;if(k===was)return;was=k;if(!L.length)return;b.querySelector('summary').textContent=count(L.length)+' in Piconet';b.querySelector('ul').replaceWith(list(L));b.querySelector('p').textContent=[...new Set(L.map(x=>x[1]))].join(' ')}
  return{mark,fx,now,ui,count,list}})();
// an export can hold tracks Piconet refuses as a whole: their single options do not matter then
const picNoOf=r=>r.pic?.lvl==='bad';
