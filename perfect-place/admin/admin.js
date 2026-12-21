'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
 home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 prices:'M4 4h8l9 9-8 8-9-9z M8 8h.1',
 team:'M3 21v-2a6 6 0 0 1 12 0v2M9 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7M16 5a3 3 0 0 1 0 6m1 3q5 1 4 7',
 gallery:'M3 3h18v18H3z M3 17l6-6 4 4 3-3 5 5M15 7h.1',
 studio:'M3 10v11h18V10M2 10l3-7h14l3 7H2M9 21v-7h6v7',
 files:'M3 6h7l2 2h9v12H3zM12 10v7m-3-3 3 3 3-3'
};
const labels={home:'Обзор',prices:'Цены',team:'Команда',gallery:'Работы',studio:'Студия',files:'Правки'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[k]+'"/></svg>';
const page=()=>Object.hasOwn(labels,location.hash.slice(1))?location.hash.slice(1):'home';
const main=$('main'),dlg=$('#edit'),preview=$('#preview'),clone=structuredClone,live=window.PPStudio;
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let catalog,model,db,local=false,revision,dirty=false,saving=false,clock,filter='',group='',activeSlot='',changedAt=0;
const groups=[
 ['Перманентный макияж',[60,58,62,64,54,56,55,111,112,113,114,115],'permanent-makeup'],
 ['Лазер · женщины',[16,52,...range(17,30)],'laser-hair-removal'],
 ['Лазер · мужчины',range(37,50),'mens-laser-hair-removal-southampton-pa'],
 ['Ресницы',[2,3,...range(11,15),...range(78,92)],'eyelash-extensions'],
 ['Брови',[0,1,4,5,6,7,8,9,10],'eyelash-extensions'],
 ['Шугаринг',range(93,110),'#sugaring-prices'],
 ['Макияж',range(32,35),'makeup-southampton-pa'],
 ['Уроки макияжа',[36],'personal-makeup-lessons-southampton-pa']
];
function range(a,b){return Array.from({length:b-a+1},(_,i)=>a+i)}
const editable=new Set(groups.flatMap(g=>g[1]));
const custom={55:'PMU touch-up · all techniques',62:'Combo brows · Ombré + Nano',79:'Classic 3 Weeks',11:'Classic Eyelash Extensions',13:'2D Hybrid Eyelash Extensions',14:'3D Volume Eyelash Extensions',15:'Mega Volume Eyelash Extensions',101:'Full Belly / Full Back'};
const priceName=i=>custom[i]||catalog.names[i].replace("Men's Laser — ",'').replace(' (Laser)','').replace(' (Sugaring)','');
const imagePath=x=>x.startsWith('data:')?x:'../'+x;
const msg=(s)=>{const t=$('#toast');t.textContent=s;t.hidden=false;clearTimeout(clock);clock=setTimeout(()=>t.hidden=true,4800)};
function count(){
 let n=[...editable].filter(i=>model.prices[i]!==live.prices[i]).length;
 n+=Object.keys(live.studio).filter(k=>!equal(model.studio[k],live.studio[k])).length;
 for(const k of ['team','gallery'])if(!equal(model[k],live[k]))n++;
 return n
}
function status(text){
 $('#status').textContent=text||(dirty?'Есть несохранённые правки':count()?'Черновик сохранён':'Совпадает с сайтом');
 $('#save').disabled=saving||!dirty;$('#send').disabled=saving||(!count()&&local);
}
function touch(){dirty=true;changedAt++;status()}
function derive(p){
 for(const i of [57,59,61,63,65])p[i]=p[55];
 [58,60,56].forEach((i,j)=>[70,75,80,90].forEach((n,k)=>p[66+j*4+k]=Math.round(p[i]*n)/100));
}
function verify(d){
 const ok=(c,s)=>{if(!c)throw Error(s)};
 const valid=(o,k,n)=>ok(typeof o[k]==='string'&&o[k].trim()&&o[k].length<=n,'Заполните все поля в разделе «Студия» или карточке.');
 ok(d?.schema===1&&d.studio&&d.prices?.length===live.prices.length&&Array.isArray(d.team)&&Array.isArray(d.gallery),'Нужен файл правок Perfect Place.');
 const st=d.studio;
 for(const [k,n] of Object.entries({intro:42,accent:48,sub:210,email:120,phone:10}))valid(st,k,n);
 ok(/^\d{10}$/.test(st.phone),'Укажите 10 цифр телефона без +1.');
 ok(/^[^\s@?&#]+@[a-z\d.-]+\.[a-z]{2,}$/i.test(st.email),'Проверьте адрес почты.');
 ok(Array.isArray(st.hours)&&st.hours.length===3&&st.hours.some(Boolean)&&st.hours.every(v=>v===null||Array.isArray(v)&&v.length===2&&v.every(t=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t))&&v[0]<v[1]),'Проверьте часы работы. Закрытие должно быть позже открытия.');
 ok(typeof st.academy==='boolean','Проверьте настройку академии.');
 for(const i of editable){
   const v=d.prices[i];ok(Number.isFinite(v)&&v>=1&&v<=99999&&Math.abs(v*100-Math.round(v*100))<.00001,'Проверьте цену '+priceName(i)+' (от $1 до $99 999).');
 }
 for(let i=0;i<d.prices.length;i++)if(!editable.has(i))d.prices[i]=live.prices[i];
 derive(d.prices);
 const p=d.prices;
 ok(p[29]<p[26]+p[24]+p[18],'Цена Essential должна быть меньше суммы трёх отдельных зон.');
 ok(d.team.length>=2&&d.team.length<=25&&d.gallery.length>=1&&d.gallery.length<=60,'В команде должно быть 2–25 мастеров, в галерее 1–60 работ.');
 for(const t of d.team){
  for(const [k,n] of Object.entries({name:65,role:85,text:420,action:42}))valid(t,k,n);
  if(t.services!==undefined)valid(t,'services',160);
   ok(Object.hasOwn(catalog.nav,t.slug),'Выберите услугу для мастера.');
 }
 for(const g of d.gallery)valid(g,'caption',90);
 for(const item of [...d.team,...d.gallery]){
   const x=item.image;
   ok(typeof x==='string'&&(/^img\/(?:uploads\/)?[\w-]+\.webp$/.test(x)||(/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(x)&&x.length<2500000)),'Добавьте фото или проверьте формат файла.');
 }
 ok(JSON.stringify(d).length<20000000,'Слишком много фотографий. Сохраните изменения частями.');
 return d
}
function title(t,desc='',act=''){return '<div class="title"><div><h1>'+t+'</h1>'+(desc?'<p class="note">'+desc+'</p>':'')+'</div>'+act+'</div>'}
function btn(t,id,c='light'){return '<button type="button" class="'+c+'" data-act="'+id+'">'+t+'</button>'}
function field(k,label,v,n,area=false){return '<label class="'+(area?'wide':'')+'">'+label+(area?'<textarea name="'+k+'" maxlength="'+n+'" required>'+esc(v)+'</textarea>':'<input name="'+k+'" maxlength="'+n+'" required value="'+esc(v)+'">')+'</label>'}
function render(){
 const tab=page();
 $('nav').innerHTML=Object.entries(labels).map(([k,v])=>'<a href="#'+k+'" '+(tab===k?'aria-current="page"':'')+'>'+icon(k)+v+'</a>').join('');
 if(tab==='home'){
  main.innerHTML=title('Обзор сайта')+'<section class="board"><div><div class="eyebrow">Perfect Place PMU</div><h2>Сайт студии</h2><p>Обновляйте цены, знакомьте клиентов с командой и показывайте новые работы.</p><a class="btn" href="#prices">Изменить цены →</a></div><figure><img src="../img/team-academy-720.webp" alt="Ирина Сахарова"></figure></section><div class="cards">'+[['prices',editable.size,'Цены услуг'],['team',model.team.length,'Мастера'],['gallery',model.gallery.length,'Фото работ']].map(([key,v,l])=>'<a class="card" href="#'+key+'">'+icon(key)+'<strong>'+v+'</strong><span>'+l+'</span></a>').join('')+'</div><section class="panel"><h2>'+(local?'Публикация на демо-сайте':'Проверка перед публикацией')+'</h2><p class="sub">'+(local?'Сохраните черновик и проверьте страницы. Кнопка публикации обновит только демо Perfect Place на GitHub Pages.':'Это демо панели. «Сохранить» оставит черновик в этом браузере. Посмотрите результат, затем скачайте файл правок и передайте его разработчику для публикации.')+'</p><div class="actions">'+btn('Предпросмотр','view')+'<a class="btn" href="#files">Мои правки →</a></div></section>';
 }else if(tab==='prices'){
  main.innerHTML=title('Цены услуг','Суммы в долларах США. Изменения действуют на сайте. Цены в GlossGenius обновляются отдельно.')+'<div class="tools"><input id="search" type="search" aria-label="Найти услугу" placeholder="Поиск по названию услуги" value="'+esc(filter)+'"><select id="group" aria-label="Раздел прайса"><option value="">Все разделы</option>'+groups.map(([name],i)=>'<option value="'+i+'" '+(group===String(i)?'selected':'')+'>'+name+'</option>').join('')+'</select></div><div id="rates"></div>';
  $('#search').oninput=e=>{filter=e.target.value;drawRates()};$('#group').onchange=e=>{group=e.target.value;activeSlot=groups[group]?.[2]||'';drawRates()};drawRates()
 }else if(tab==='team'||tab==='gallery'){
  const team=tab==='team';
  main.innerHTML=title(team?'Команда':'Портфолио',team?'Карточки на главной. Тексты для посетителей заполняйте на английском.':'Галерея Real work на главной. Используйте фотографии студии.',btn(team?'+ Мастер':'+ Работа','new','primary'))+'<div class="'+(team?'list':'gallery')+'">'+model[tab].map((o,i)=>'<article class="'+(team?'person':'work')+'"><img alt="" src="'+esc(imagePath(o.image))+'"><div>'+(team?'<h3>'+esc(o.name)+'</h3><p>'+esc(o.role)+'</p>':'<b>'+esc(o.caption)+'</b>')+'<div class="row">'+btn('Изменить','edit'+i,'edit')+'<div>'+(i?'<button data-act="up'+i+'" aria-label="Переместить раньше">←</button>':'')+(i<model[tab].length-1?'<button data-act="down'+i+'" aria-label="Переместить позже">→</button>':'')+'</div></div></div></article>').join('')+'</div>'
 }else if(tab==='studio'){
  const s=model.studio;
  main.innerHTML=title('Студия','Тексты на английском отображаются на сайте.')+'<section class="panel"><h2>Первый экран</h2><div class="fields">'+field('intro','Заголовок',s.intro,42)+field('accent','Выделенная часть',s.accent,48)+field('sub','Подзаголовок',s.sub,210,true)+'</div><label class="toggle"><input type="checkbox" name="academy" '+(s.academy?'checked':'')+'>Показывать блок Face Code Academy перед контактами</label></section><section class="panel"><h2>Контакты</h2><div class="fields">'+field('phone','Телефон США · 10 цифр без +1',s.phone,10)+field('email','Почта студии',s.email,120)+'</div><p class="sub">Ссылки «Позвонить» и адрес почты обновятся на всех страницах.</p></section><section class="panel"><h2>Часы работы</h2><p class="sub">Местное время студии в Пенсильвании. По этому графику на сайте определяется, открыта ли студия.</p>'+s.hours.map((v,i)=>'<div class="hours"><label class="toggle"><input type="checkbox" data-day="'+i+'" '+(v?'checked':'')+'>'+['Пн – Пт','Суббота','Воскресенье'][i]+'</label>'+(v?'<div><input type="time" aria-label="Открытие" data-hours="'+i+'" data-col="0" value="'+esc(v[0])+'"><input type="time" aria-label="Закрытие" data-hours="'+i+'" data-col="1" value="'+esc(v[1])+'"></div>':'<span class="sub">Закрыто</span>')+'</div>').join('')+'</section>';
 }else{
  main.innerHTML=title('Мои правки')+'<section class="panel"><h2>Изменения к публикации</h2><p class="sub" id="diff"></p><div class="actions">'+btn('Скачать файл','download')+btn('Загрузить правки','import')+btn('Сбросить черновик','reset','danger')+'</div></section><section class="panel"><h2>Как передать изменения</h2><p class="sub">Файл JSON содержит только материалы сайта и добавленные фотографии. Передайте его разработчику. Загружайте только файлы своей студии.</p></section>';
  const diff=[...editable].filter(i=>model.prices[i]!==live.prices[i]).map(i=>priceName(i)+' · $'+live.prices[i]+' → $'+model.prices[i]);
  for(const k of ['studio','team','gallery'])if(!equal(live[k],model[k]))diff.push(labels[k]);
  $('#diff').style.whiteSpace='pre-line';$('#diff').textContent=diff.join('\n')||'Изменений пока нет.'
 }
 status()
}
function drawRates(){
 let html='';
 groups.forEach(([name,ids],j)=>{
  if(group!==''&&String(j)!==group)return;
  const list=ids.filter(i=>(name+' '+priceName(i)).toLowerCase().includes(filter.toLowerCase().trim()));
  if(!list.length)return;
  html+='<section class="rates"><h3>'+name+'</h3>'+list.map(i=>'<label class="rate '+(model.prices[i]!==live.prices[i]?'changed':'')+'"><span>'+esc(priceName(i))+'<small>'+(i===55?'Единая цена коррекции':([58,60,56].includes(i)?'Обновление с учётом скидок 10–30%':('На сайте · $'+live.prices[i])))+'</small></span><input aria-label="'+esc(priceName(i))+'" data-price="'+i+'" type="number" inputmode="decimal" min="1" max="99999" step=".01" value="'+esc(model.prices[i])+'"></label>').join('')+'</section>'
 });
 $('#rates').innerHTML=html||'<p>Ничего не найдено. Измените запрос или раздел.</p>'
}
main.oninput=e=>{
 const el=e.target;
 if(el.hasAttribute('data-day')){model.studio.hours[+el.dataset.day]=el.checked?['09:00','17:00']:null;touch();render();return}
 if(el.hasAttribute('data-hours')){model.studio.hours[+el.dataset.hours][+el.dataset.col]=el.value;touch();return}
 if(el.hasAttribute('data-price')){
  const i=+el.dataset.price;model.prices[i]=el.value===''?null:Number(el.value);derive(model.prices);activeSlot=groups.find(g=>g[1].includes(i))[2];el.closest('label').classList.toggle('changed',model.prices[i]!==live.prices[i]);touch()
 }else if(page()==='studio'&&el.name){model.studio[el.name]=el.type==='checkbox'?el.checked:el.value;touch()}
};

async function shrink(file){
 if(!file||file.size>24000000||!/^image\/(jpeg|webp|png)$/.test(file.type))throw Error('Выберите JPG, PNG или WebP до 24 МБ.');
 const im=await createImageBitmap(file);const c=document.createElement('canvas'),scale=Math.min(1,1400/Math.max(im.width,im.height));
 c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);
 c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close();
 const url=c.toDataURL('image/webp',.84);
 if(!url.startsWith('data:image/webp;'))throw Error('Для загрузки фото откройте панель в Chrome.');
 return url
}
function editItem(i){
 const k=page(),team=k==='team',o=model[k][i]||{};let image=o.image;
 dlg.innerHTML='<form><div class="row"><h2 id="editor-title">'+(team?'Карточка мастера':'Работа студии')+'</h2>'+btn('×','cancel','icon')+'</div><div class="upload"><img alt="" '+(image?'src="'+esc(imagePath(image))+'"':'')+'><label class="pick">Выбрать фото<input type="file" accept="image/jpeg,image/png,image/webp" id="photo"></label></div><div class="fields">'+(team?field('name','Имя',o.name,65)+field('role','Специализация',o.role,85)+field('text','О мастере',o.text,420,true)+field('services','Услуги',o.services,160,true)+'<label>Страница услуги<select name="slug">'+Object.entries(catalog.nav).map(([s,v])=>'<option value="'+esc(s)+'" '+(o.slug===s?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>'+field('action','Текст ссылки',o.action||'Explore services',42):field('caption','Подпись к работе',o.caption,90,true))+'</div><p role="alert" class="danger"></p><div class="actions">'+(i>=0?btn('Удалить','delete','danger'):'')+btn('Отмена','cancel')+'<button class="primary" type="submit">Применить</button></div></form>';
 const form=dlg.querySelector('form'),err=dlg.querySelector('p'),submit=dlg.querySelector('[type=submit]');
 dlg.querySelectorAll('[data-act=cancel]').forEach(b=>b.onclick=()=>dlg.close());
 $('#photo').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  submit.disabled=true;err.textContent='';
  try{image=await shrink(file);form.querySelector('img').src=image}catch(ex){err.textContent=ex.message}finally{submit.disabled=false}
 };
 function apply(remove){
  const items=model[k].slice();
  if(remove){items.splice(i,1)}
  else{
   const item={...Object.fromEntries(new FormData(form)),image};
   if(i>=0)items[i]=item;else items.push(item)
  }
  try{verify({...model,[k]:items});model[k]=items;touch();dlg.close();render()}catch(ex){err.textContent=ex.message}
 }
 if(i>=0)dlg.querySelector('[data-act=delete]').onclick=()=>{if(confirm('Убрать из черновика?'))apply(true)};
 form.onsubmit=e=>{e.preventDefault();apply(false)};dlg.showModal()
}
function view(){
 verify(model);window.ppPreview=clone(model);
 const select=preview.querySelector('select'),frame=$('iframe');
 const pages={'':'Главная','#sugaring-prices':'Прайс шугаринга','#team':'Команда','#portfolio':'Портфолио','#academy':'Академия','#contacts':'Контакты',...catalog.nav};
 select.innerHTML=Object.entries(pages).map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join('');
 select.value=page()==='prices'?activeSlot:page()==='team'?'#team':page()==='gallery'?'#portfolio':'';
 function show(){
   const s=select.value,hash=s.startsWith('#');
   frame.src='../'+(hash||!s?'':s+'/')+'?preview=1&n='+Date.now()+(hash?s:'')
 }
 select.onchange=show;preview.showModal();show();
}
$('#device').onclick=()=>{$('#device').textContent=$('iframe').classList.toggle('mobile')?'Компьютер':'Телефон'};
$('#close-view').onclick=()=>preview.close();
preview.onclose=()=>{if(preview.open)return;$('iframe').src='about:blank';delete window.ppPreview};
function download(){
 verify(model);
 const blob=new Blob([JSON.stringify({project:'perfect-place',version:revision,data:model})],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Perfect-Place-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('#import').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 try{
  if(file.size>21000000)throw Error('Файл слишком большой.');
  const obj=JSON.parse(await file.text());if(obj.project!=='perfect-place')throw Error('Нужен файл Perfect Place.');
  verify(obj.data);
  if(!confirm((obj.version!==revision?'Файл создан на другой версии сайта. Сверьте изменения перед публикацией. ':'')+'Заменить текущий черновик данными из файла?'))return;
  model=clone(obj.data);touch();render()
 }catch(ex){msg(ex.message)}
};
function localDraft(value){
 return new Promise((resolve,reject)=>{
  if(!db)return reject(Error('Браузер не позволяет хранить черновик. Скачайте файл.'));
  const tx=db.transaction('draft',value?'readwrite':'readonly'),s=tx.objectStore('draft');
  const r=value?s.put(value,'current'):s.get('current');tx.oncomplete=()=>resolve(r.result);tx.onabort=()=>reject(Error('Черновик не сохранён. Скачайте файл.'))
 })
}
async function request(action,body){
 const res=await fetch('./api/'+action,body?{method:'POST',headers:{'Content-Type':'application/json','X-PP-Editor':'1'},body:JSON.stringify(body)}:{cache:'no-store'});
 const obj=await res.json();if(!res.ok)throw Error(obj.error||'Не удалось сохранить изменения.');return obj
}
let draftRevision=0;
async function save(publish=false){
 if(saving)return;
 verify(model);
 if(publish&&!confirm('Опубликовать эти изменения на демо Perfect Place в GitHub Pages?'))return;
 const stamp=changedAt;main.inert=true;
 saving=true;status(publish?'Публикую…':'Сохраняю…');
 try{
   if(local){
     const result=await request(publish?'publish':'draft',{revision,draftRevision,data:model});
     draftRevision=result.draftRevision;
     if(publish){dirty=false;alert('Изменения отправлены на GitHub Pages. Обновление может занять несколько минут.');location.reload();return}
   }else await localDraft({revision,data:clone(model)});
   if(changedAt===stamp)dirty=false;
   msg(local?'Черновик сохранён на сервере':'Черновик сохранён в браузере')
 }finally{main.inert=false;saving=false;status()}
}
function handle(fn){return async(...args)=>{try{await fn(...args)}catch(e){msg(e.message)}}}
$('#save').onclick=handle(()=>save());$('#send').onclick=handle(()=>local?save(true):download());$('#view').onclick=handle(view);
main.onclick=handle(e=>{
 const act=e.target.closest('[data-act]')?.dataset.act;if(!act)return;
 if(act==='view')return view();
 if(act==='download')return download();
 if(act==='import')return $('#import').click();
 if(act==='reset'){
  if(confirm('Вернуть опубликованные значения? Для сохранения сброса нажмите «Сохранить».')){model=clone(live);touch();render()}return
 }
 if(act==='new')return editItem(-1);
 const i=Number(act.match(/\d+/)?.[0]);
 if(act.startsWith('edit'))return editItem(i);
 const j=i+(act.startsWith('up')?-1:1),arr=model[page()];
 [arr[i],arr[j]]=[arr[j],arr[i]];touch();render()
});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
window.addEventListener('hashchange',()=>{if(model){render();scrollTo(0,0)}});
(async()=>{
 catalog=await (await fetch('catalog.json',{cache:'no-store'})).json();
 revision=$('script[src*="studio-data"]').src.split('?v=')[1];
 if(!live||!revision)throw Error('Нет данных сайта.');
 model=clone(live);
 let saved;
 if(location.hostname==='127.0.0.1'&&location.port==='18764'){
   const result=await request('status');
   local=true;document.body.classList.add('connected');
   $('#send').textContent='Опубликовать';draftRevision=result.draftRevision;saved=result.draft;
 }else{
   try{
     db=await new Promise((ok,fail)=>{const r=indexedDB.open('pp-studio-panel',1);r.onupgradeneeded=()=>r.result.createObjectStore('draft');r.onsuccess=()=>ok(r.result);r.onerror=fail});
     saved=await localDraft()
   }catch{msg('Сохранение в браузере недоступно. Можно скачать файл.')}
 }
 if(saved?.data && (saved.revision===revision||confirm('На сайте новая версия. Загрузить старый черновик для сверки?'))){
   try{model=verify(saved.data)}catch(e){msg('Старый черновик не подходит этой версии сайта.')}
 }
 $('#mode').textContent=local?'Рабочая панель · GitHub Pages':'Демо · черновик на устройстве';
 render();
})().catch(e=>{$('#mode').textContent='Ошибка загрузки';main.textContent='Панель не загрузилась. Обновите страницу. '+e.message;console.error(e)});
