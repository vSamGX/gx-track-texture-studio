'use strict';
// Everything that lies under the pointer, from front to back: several textures often share one surface (glow, streaks and patterns over a base), and thin or see-through ones are hard to hit.
// A click in the 3D view fills the list at the top of the side panel; each row can be chosen, or put back to the original.
const HERE=(()=>{let L=[];
  const wv=(it,h)=>{if(h.wv&&h.wm===it.Mx)return h.wv;const M=it.Mx,v=h.v,n=v.length/16,o=new Float64Array(n*3);for(let i=0;i<n;i++){const a=v[i*16],b=v[i*16+1],c=v[i*16+2];for(let r=0;r<3;r++)o[i*3+r]=M[r]*a+M[r+4]*b+M[r+8]*c+M[r+12]}h.wv=o;h.wm=it.Mx;return o};
  // what one ray goes through: up to the first solid surface, and whatever lies right on or under it
  function ray(x,y,reach){const O=view.pos,D=rayAt(x,y),H=[],sky=[];for(const it of view.items){if(it.gone||it.tail||!it.Mx||view.unseen(it)||!view.show[it.m.bg?'bg':'track'])continue;const c=it.c,w=[c[0]-O[0],c[1]-O[1],c[2]-O[2]],a=w[0]*D[0]+w[1]*D[1]+w[2]*D[2];if(w[0]*w[0]+w[1]*w[1]+w[2]*w[2]-a*a>it.r*it.r*1.02)continue;
      for(const h of it.m.parts){if(!h.L.length)continue;const W=wv(it,h);let t0=1e18;for(let i=0;i<W.length;i+=9){const ax=W[i],ay=W[i+1],az=W[i+2],e1x=W[i+3]-ax,e1y=W[i+4]-ay,e1z=W[i+5]-az,e2x=W[i+6]-ax,e2y=W[i+7]-ay,e2z=W[i+8]-az,px=D[1]*e2z-D[2]*e2y,py=D[2]*e2x-D[0]*e2z,pz=D[0]*e2y-D[1]*e2x,det=e1x*px+e1y*py+e1z*pz;/* det is above 0 where a face turns to the eye */if(Math.abs(det)<1e-9||!h.two&&det>0===!!it.flip)continue;const sx=O[0]-ax,sy=O[1]-ay,sz=O[2]-az,u=(sx*px+sy*py+sz*pz)/det;if(u<-1e-4||u>1.0001)continue;const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,b=(D[0]*qx+D[1]*qy+D[2]*qz)/det;if(b<-1e-4||u+b>1.0001)continue;const t=(e2x*qx+e2y*qy+e2z*qz)/det;if(t>.01&&t<t0)t0=t}
        if(t0<1e18)(it.sky?sky:H).push({t:t0,it,h,solid:!h.alpha&&h.op>=1})}}
    H.sort((a,b)=>a.t-b.t);const s=H.find(q=>q.solid),end=s?s.t+Math.max(4,s.t*.008):1e18;return[...H.filter(q=>q.t<=end&&q.t<=reach),...s?[]:sky.sort((a,b)=>a.t-b.t)]}
  function at(x,y){L=[];const seen=new Set,add=(q,near)=>{for(const l of q.h.L){const T=F[l.file]?.tex[l.tex];if(!T||T.empty)continue;const i=F[l.file].lead[l.tex]??l.tex,k=l.file+'/'+i;if(seen.has(k))continue;seen.add(k);L.push({f:l.file,i,near,item:q.it,on:l.k!==0})}};
    const mid=ray(x,y,1e18);for(const q of mid)add(q,false);const far=(mid.find(q=>q.solid)?.t??1e18)*1.05+20;/* thin things just beside the pointer */for(let a=0;a<8;a++)for(const q of ray(x+Math.cos(a*Math.PI/4)*5,y+Math.sin(a*Math.PI/4)*5,far))add(q,true);L=L.slice(0,14);return L}
  const pic=(f,i)=>{const s=F[f].edits[i]?.game?{...F[f].edits[i],px:F[f].edits[i].game}:base(f,i),c=el('canvas',{width:s.w,height:s.h});c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(s.px),s.w,s.h),0,0);return c};
  const pickOne=q=>{const k=q.f+'/'+q.i;if(!cells[k]){which='all';$('#q').value='';cats();$('#cat').value='';$('#onlyEd').ariaPressed='false';list()}return choose(q.f,q.i,true)};
  const back=q=>guard(async()=>{cancelDraft();await toOrig(q.f,q.i);panel()})();
  function show(){$('#here')?.remove();if(!sel||objMode||fit||L.length<2||!L.some(q=>q.f===sel.f&&q.i===sel.i))return;
    const box=el('section',{id:'here'}),ed=L.filter(q=>!isOrig(q.f,q.i)).length;box.setAttribute('aria-label','Textures at this spot');
    box.append(el('h3',{textContent:`Textures at this spot (${L.length})`}),...L.map(q=>{const on=q.f===sel.f&&q.i===sel.i,ch=!isOrig(q.f,q.i),name=info(q.f,q.i)[0],b=el('button',{type:'button',className:'hp',title:name,onclick:()=>pickOne(q)});b.dataset.fix='1';b.ariaPressed=String(on);const t=el('span',{textContent:name});if(ch||q.near)t.append(el('small',{textContent:[ch&&'Changed',q.near&&'Just beside the spot'].filter(Boolean).join(' · ')}));b.append(pic(q.f,q.i),t);
      const row=el('div',{className:'hr'+(ch?' ch':'')});row.append(b);if(ch){const r=el('button',{type:'button',className:'hb',textContent:'Original',title:`Back to original: ${name}`,onclick:()=>back(q)});r.dataset.fix='1';r.setAttribute('aria-label',r.title);row.append(r)}return row}));
    const R=$('#right');R.prepend(box)}
  // rows for the menu of the right button
  const menu=f=>L.length<2?[]:['Textures at this spot',...L.slice(0,8).map(q=>[info(q.f,q.i)[0]+(isOrig(q.f,q.i)?'':' (changed)'),'picture',()=>pickOne(q)]),null];
  return{at,show,menu,get list(){return L}}})();
