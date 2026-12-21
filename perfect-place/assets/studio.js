/* Content is applied before the menu, quizzes, carousel and GSAP initialize. */
(()=>{
'use strict';
const root=new URL('../',document.currentScript.src);
let state=window.PPStudio;
try{
 if(window.parent!==window && new URL(location.href).searchParams.has('preview') && parent.location.pathname.startsWith(root.pathname+'admin/')){
   state=structuredClone(parent.ppPreview||state);
   document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()},true);
   document.addEventListener('submit',e=>e.preventDefault(),true);
 }
}catch{}
if(!state || state.schema!==1)return;
const one=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const conf=state.studio, p=state.prices.slice(),money=n=>'$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2});
p[116]=Math.round((p[26]+p[24]+p[18]-p[29])*100)/100;
p[117]=Math.round(p[49]*640)/100;p[118]=Math.round(p[49]*160)/100;
const fmt=i=>money(p[i]),pattern=/\$\d+(?:,\d{3})*(?:\.\d+)?/g;
const home=!!one('#team');
const ids=(document.body.dataset.rates||'').split(',').filter(Boolean).map(Number);
const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),nodes=[];
while(walk.nextNode())if(!walk.currentNode.parentElement.closest('script,style,noscript'))nodes.push(walk.currentNode);
const phone='('+conf.phone.slice(0,3)+')\u00a0'+conf.phone.slice(3,6)+'-'+conf.phone.slice(6);
let index=0;
for(const n of nodes){
 const t=n.nodeValue.replace(pattern,v=>{
   const id=ids[index++];
   if(home&&index===8)return money(Math.min(...[54,56,58,60,62,64].map(i=>p[i])));
   if(home&&index===10)return money(Math.min(...[16,52,...p.slice(17,27).map((_,i)=>i+17)].map(i=>p[i])));
   if(home&&index===11)return money(Math.min(...p.slice(37,51)));
   if(home&&id===32)return money(Math.min(...p.slice(32,36)));
   if(id===11&&(home||location.pathname.includes('eyelash-extensions')&&index<3))return money(Math.min(...p.slice(11,16)));
   return id>=0?fmt(id):v
 })
 .replace(/\(445\)[\s\u00a0]214-7232|445-214-7232/g,phone)
 .replace(/Prices from our online booking, December 2026\./g,'Confirm current prices when booking.');
 if(t!==n.nodeValue)n.nodeValue=t;
}
all('a[href="tel:+14452147232"]').forEach(a=>a.href='tel:+1'+conf.phone);
all('a[href^="mailto:perfectplacepmu@"]').forEach(a=>{a.href='mailto:'+conf.email;a.textContent=conf.email;a.style.overflowWrap='anywhere'});
if(conf.hours){
 const times=conf.hours,days=['Mon–Fri','Saturday','Sunday'];
 const stamp=t=>{const [h,m]=t.split(':');return (+h%12||12)+':'+m+(+h<12?' am':' pm')};
 const show=pair=>pair?pair.map(stamp).join(' – '):'Closed';
 window.ppHours=[times[2],...Array(5).fill(times[0]),times[1]].map(pair=>pair?.map(t=>+t.slice(0,2)*60 + +t.slice(3))||null);
 all('.foot h4,dt').filter(el=>el.textContent.trim()==='Hours').forEach(el=>{
  const box=el.nextElementSibling;box.replaceChildren();
  days.forEach((day,i)=>{const span=document.createElement('span');span.className='nw';span.textContent=show(times[i]);if(i)box.append(document.createElement('br'));box.append(day+': ',span)});
 });
 all('script[type="application/ld+json"]').forEach(el=>{
  try{
   const o=JSON.parse(el.textContent);
   if(!o.openingHoursSpecification)return;
   o.telephone='+1'+conf.phone;o.email=conf.email;
   const names=[['Monday','Tuesday','Wednesday','Thursday','Friday'],['Saturday'],['Sunday']];
   o.openingHoursSpecification=times.flatMap((h,i)=>h?[{'@type':'OpeningHoursSpecification',dayOfWeek:names[i],opens:h[0],closes:h[1]}]:[]);
   el.textContent=JSON.stringify(o);
  }catch{}
 });
}
function jsonData(key,fn){
 all('[data-'+key+']').forEach(el=>{let data=JSON.parse(el.dataset[key]);fn(data);el.dataset[key]=JSON.stringify(data)});
}
jsonData('pr',d=>{for(const [k,i] of Object.entries({powder:60,nano:58,lips:64,liner:54,liner2:56}))d[k][0]=fmt(i)});
jsonData('rcalc',d=>d.forEach((g,j)=>g.o.forEach((item,k)=>{item.o=fmt([58,60,56][j]);item.p=fmt(66+j*4+k)})));
jsonData('lcalc',d=>{
 const items=d.n===6?[16,52,17,18,19,20,21,22,23,24,25,26]:[47,48,37,38,39,40,41,42,43,45,46];
 const combos=d.n===6?[29,28,27]:[49,44];
 d.items.forEach((o,i)=>o.p=p[items[i]]);d.combos.forEach((o,i)=>o.p=p[combos[i]]);
});
const page=location.pathname.slice(root.pathname.length).split('/')[0];
const captions={'permanent-makeup':[64,55,60,58,54,56],'eyelash-extensions':[11],'mens-laser-hair-removal-southampton-pa':[43,38,47]};
const replace=(t,keys)=>{let i=0;return t.replace(pattern,v=>i<keys.length?fmt(keys[i++]):v)};
if(captions[page])all('[data-caps]').forEach(el=>el.dataset.caps=replace(el.dataset.caps,captions[page]));
const meta=one('meta[name=description]');
if(meta && page==='laser-hair-removal')meta.content=replace(meta.content,[29,116]);
if(meta && page==='eyelash-extensions')meta.content=replace(meta.content,[11]);
if(!one('#team'))return;
const h=one('.hero h1'),em=document.createElement('em');em.textContent=conf.accent;
h.replaceChildren(conf.intro+' ',em);one('.hero .sub').textContent=conf.sub;
if(!conf.academy)one('#academy')?.remove();
function photo(im,url,alt){
 im.alt=alt;
 if(im.getAttribute('src')==='./'+url)return;
 im.removeAttribute('srcset');im.src=url.startsWith('data:image/')?url:new URL(url,root).href;
}
function populate(list,items,render){
 const templates=[...list.children];
 list.replaceChildren(...items.map((item,i)=>{const el=(templates[i]||templates[0]).cloneNode(true);render(el,item);return el}));
}
populate(one('.team'),state.team,(el,t)=>{
 photo(el.querySelector('img'),t.image,t.name);
 el.querySelector('h3').textContent=t.name;el.querySelector('.role').textContent=t.role;
 el.querySelector('.bio').textContent=t.text;
 const services=el.querySelector('.specialties');
 services.hidden=!t.services;
 services.querySelector('span').textContent=t.services||'';
 const a=el.querySelector('a');a.href=new URL(t.slug+'/',root).href;a.textContent=t.action;
});
populate(one('#portfolio .strip'),state.gallery,(el,t)=>{
 photo(el.querySelector('img'),t.image,t.caption);
 el.querySelector('figcaption').textContent=t.caption;
});
})();
