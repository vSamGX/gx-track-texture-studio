'use strict';
// What the Studio is doing, over the 3D view: one line that says it, and a bar with one part for every step. The bar shows steps only, never a made-up percentage.
const JOB=(text,at=1,of=1)=>{const b=$('#busy');b.hidden=false;const bar=el('div',{className:'steps',role:'progressbar'},...Array.from({length:of},(_,i)=>el('i',{className:i+1<at?'done':i+1===at?'now':''})));bar.ariaLabel='Steps';bar.ariaValueMin='0';bar.ariaValueMax=String(of);if(of>1)bar.ariaValueNow=String(at-1);bar.ariaValueText=of>1?`Step ${at} of ${of}`:'Working';b.replaceChildren(el('div',{className:'job'},el('span',{textContent:text}),bar))};
// the steps of a swap in words, in the order they happen. `first` is what comes before them, when a track is being opened
JOB.swap=(first=[])=>{const at=n=>{const q=nameOf(n);return q?.venue?.replace(/ \(.*/,'')||q?.name||'the other track'},nm=n=>nameOf(n)?.name||'the other track',L=[...first],me=cur.name;
  if(!showOrig&&wantPlan()){const from=[...new Set([proj.env,proj.sky,proj.road,proj.body,proj.rail==='none'?null:proj.rail].filter(Boolean).map(nm))];if(from.length)L.push(['read',`Reading ${from.length>2?from.length+' tracks and themes':from.join(' and ')}`]);
    const lay=[proj.body&&'road',proj.rail&&proj.rail!=='none'&&'guard rails'].filter(Boolean);if(lay.length)L.push(['lay',`Laying the ${lay.join(' and ')} along ${me}`]);
    L.push(['fit',proj.env?`Fitting ${at(proj.env)} scenery to ${me}`:proj.sky?`Putting the ${at(proj.sky)} sky over ${me}`:`Setting out ${me}`])}
  L.push(['tex','Preparing the textures'],['view','Building the 3D view']);
  return k=>{const i=L.findIndex(x=>x[0]===k);if(i>=0)JOB(L[i][1],i+1,L.length)}};
