/* Perfect Place Studio: меню, «открыто сейчас», квиз перманента, фильтр блога, SMS */
(function(){
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};

/* mobile menu */
var bg=$('.burger');
if(bg){
  const menu=$('.mnav');
  function setMenu(open){
    document.body.classList.toggle('menu-open',open);
    bg.setAttribute('aria-expanded',String(open));
  }
  bg.addEventListener('click',()=>setMenu(!document.body.classList.contains('menu-open')));
  menu.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && document.body.classList.contains('menu-open')){
      setMenu(false);
      bg.focus();
    }
  });
  document.addEventListener('focusin',e=>{
    if(document.body.classList.contains('menu-open') && e.target!==bg && !menu.contains(e.target))setMenu(false);
  });
}

// Until explicitly requested, no iframe or connection to Google exists.
const mapButton=$('[data-load-map]');
if(mapButton){
  mapButton.hidden=false;
  mapButton.addEventListener('click',()=>{
    const frame=document.createElement('iframe');
    frame.title='Perfect Place Studio on Google Maps';
    frame.referrerPolicy='no-referrer';
    frame.src='https://www.google.com/maps?q=260+Knowles+Ave+Unit+116,+Southampton,+PA+18966&z=15&output=embed';
    mapButton.closest('.map-gate').replaceWith(frame);
    frame.focus({preventScroll:true});
  },{once:true});
}

/* open now (studio time, America/New_York) */
var op=$$('[data-open]');
if(op.length)try{
  var p={};new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});
  var D=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],d=D.indexOf(p.weekday),t=(+p.hour%24)*60+ +p.minute;
  var H=window.ppHours||[null,[540,1140],[540,1140],[540,1140],[540,1140],[540,1140],[540,1020]];
  var f=function(m){var h=Math.floor(m/60);return (h%12||12)+':'+('0'+m%60).slice(-2)+(h<12?' am':' pm')};
  var h=H[d],txt,on=false;
  if(h&&t>=h[0]&&t<h[1]){on=true;txt='Open now · until <span class="nw">'+f(h[1])+'</span>'}
  else{var n=d,k=0;if(!(h&&t<h[0])){do{n=(n+1)%7;k++}while(!H[n])}
    txt='Closed now · opens '+(k===0?'today':k===1?'tomorrow':D[n])+' <span class="nw">'+f(H[n][0])+'</span>'}
  op.forEach(function(e){e.innerHTML='<span class="dot'+(on?'':' off')+'"></span><b>'+txt+'</b>'});
}catch(e){}

/* Team cards — keep touch, keyboard and arrow navigation in sync. */
var people=$('.team');
if(people){
  var controls=$$('[data-step]',people.parentElement);
  function updateTeam(){
    var count=$('.artist-count'),step=people.children[1].offsetLeft-people.children[0].offsetLeft;
    var pos=step?Math.round(people.scrollLeft/step)+1:1;
    var text=String(pos).padStart(2,'0')+' / '+String(people.children.length).padStart(2,'0');
    if(count.textContent!==text)count.textContent=text;
    controls[0].disabled=people.scrollLeft<2;
    controls[1].disabled=people.scrollLeft>=people.scrollWidth-people.clientWidth-2;
  }
  controls.forEach(function(button){
    button.addEventListener('click',function(){
      var step=people.children[1].offsetLeft-people.children[0].offsetLeft;
      people.scrollBy({left:Number(button.dataset.step)*step,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    });
  });
  people.addEventListener('scroll',updateTeam,{passive:true});
  window.addEventListener('resize',updateTeam);
  updateTeam();
}

/* The same video stays attached and keeps its playhead in both layouts. */
const film=$('#studio-film');
if(film){
  const panel=$('.film-controls'), sound=$('[data-sound]',panel), toggle=$('[data-playback]',panel);
  const container=film.closest('.hero-film'), full=$('.film-viewer',container), expand=$('[data-expand]',panel);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=motion.matches, visible=true;
  // Carry the colours out to the margins without loading or synchronising another player.
  const light=$('.film-light',container), ctx=light?.getContext('2d');
  if(ctx){
    let last=-1;
    function paintLight(){
      if(film.readyState<2 || !visible || (full?.open && film.controls))return;
      const t=film.currentTime;
      if(t>=9.5 && t<15.15)return;
      ctx.drawImage(film,0,0,light.width,light.height);
      last=t;
    }
    film.addEventListener('loadeddata',paintLight);
    film.addEventListener('seeked',paintLight);
    film.addEventListener('pause',paintLight);
    if(film.requestVideoFrameCallback){
      const frame=()=>{
        if(Math.abs(film.currentTime-last)>.055)paintLight();
        film.requestVideoFrameCallback(frame);
      };
      film.requestVideoFrameCallback(frame);
    }else film.addEventListener('timeupdate',paintLight);
    paintLight();
  }
  function syncLogo(){
    // The film itself holds the final frame from 10.30 to 15.30 s.
    const t=film.currentTime;
    container.classList.toggle('at-logo',t>=9.06 && t<15.15);
  }
  film.addEventListener('timeupdate',syncLogo);
  film.addEventListener('seeked',syncLogo);
  function syncFilm(){
    panel.classList.toggle('is-paused',film.paused);
    panel.classList.toggle('has-sound',!film.muted);
    toggle.setAttribute('aria-label',film.paused?'Play video':'Pause video');
    sound.setAttribute('aria-label',film.muted?'Unmute video':'Mute video');
  }
  function playFilm(){
    if(full?.open)return;
    if(visible&&!paused&&!document.hidden)film.play().catch(syncFilm);
    else film.pause();
  }
  film.controls=false;
  film.muted=true;
  film.autoplay=!paused;
  ['play','pause','volumechange'].forEach(event=>film.addEventListener(event,syncFilm));
  toggle.addEventListener('click',()=>{paused=!film.paused;playFilm()});
  sound.addEventListener('click',()=>{
    film.muted=!film.muted;
    if(!film.muted && film.paused){paused=false;playFilm()}
  });
  if(full?.showModal){
    const viewport=$('.film-viewport',full), anchor=$('.film-anchor',container), copy=$('.studio-copy');
    let wasMuted=true, closing=false, animations=[];
    function finishView(){
      animations.forEach(a=>a.cancel());
      animations=[];
      viewport.classList.remove('is-moving');
      if(closing){
        full.close();
        film.muted=wasMuted;
        syncLogo();
        playFilm();
        syncFilm();
      }else film.controls=true;
    }
    function changeView(open){
      if(open===full.open || (!open && closing))return;
      closing=!open;
      if(open){
        wasMuted=film.muted;
        full.showModal();
      }else{
        if(!document.hidden)paused=film.paused;
        film.controls=false;
        if(animations.length){
          full.classList.remove('is-expanded');
          animations.forEach(a=>a.reverse());
          return;
        }
      }
      // Keep the portrait on the same frame and start at the exact inline crop.
      const slot=container.getBoundingClientRect(), crop=anchor.getBoundingClientRect();
      const box=film.getBoundingClientRect(), view=viewport.getBoundingClientRect();
      full.classList.toggle('is-expanded',open);
      if(motion.matches || !film.animate || !box.width || !crop.width){finishView();return}
      const x=slot.left-view.left, y=slot.top-view.top;
      const inset=[y,view.right-slot.right,view.bottom-slot.bottom,x].map(v=>v+'px').join(' ');
      const origin='translate('+(crop.left-box.left)+'px,'+(crop.top-box.top)+'px) scale('+crop.width/box.width+')';
      // Feather the moving edges above the page instead of covering the title with a white panel.
      const mobile=matchMedia('(max-width:639px)').matches;
      const bottomFade=slot.height*(mobile ? .09 : .15);
      const bottom=y+slot.height*(mobile ? .93 : 1);
      viewport.style.setProperty('--fade-bottom',bottomFade+'px');
      viewport.classList.add('is-moving');
      const masks=['0px '+(bottom-2*view.height)+'px','0px '+(bottomFade-view.height)+'px'];
      const options={duration:520,easing:'cubic-bezier(.33,0,.24,1)',fill:'both',direction:open?'normal':'reverse'};
      animations=[
        film.animate({transform:[origin,'translate(0,0) scale(1)'],maskSize:['100% 100%','150% 100%']},options),
        viewport.animate({clipPath:['inset('+inset+')','inset(0px 0px 0px 0px)']},options),
        viewport.animate({maskPosition:masks},options),
        copy.animate([{opacity:1},{opacity:0,offset:.28},{opacity:0}],options)
      ];
      animations[0].onfinish=finishView;
    }
    expand.addEventListener('click',()=>changeView(true));
    $('.film-close',full).addEventListener('click',()=>changeView(false));
    full.addEventListener('click',e=>{if(e.target===full||e.target===viewport)changeView(false)});
    full.addEventListener('cancel',e=>{e.preventDefault();changeView(false)});
  }else expand.hidden=true;
  motion.addEventListener('change',()=>{paused=motion.matches;film.autoplay=!paused;playFilm()});
  document.addEventListener('visibilitychange',playFilm);
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      playFilm();
    }).observe(container);
  }
  panel.hidden=false;
  syncFilm();
  playFilm();
}

/* Artist portfolios and interior photos share one keyboard-accessible viewer. */
const viewer=$('dialog.viewer');
if(viewer && viewer.showModal){
  const stage=$('.viewer-stage',viewer), track=$('.viewer-thumbs',viewer);
  const heading=$('#viewer-title',viewer), caption=$('.viewer-caption',viewer), count=$('.viewer-count',viewer);
  let shots=[], pos=0, touch=null;
  function showPhoto(index){
    pos=(index+shots.length)%shots.length;
    const photo=shots[pos], image=new Image();
    image.alt=photo.caption+' — '+heading.textContent;
    image.src=photo.full;
    stage.replaceChildren(image);
    caption.textContent=photo.caption;
    count.textContent=(pos+1)+' / '+shots.length;
    const tile=track.children[pos];
    track.querySelector('[aria-current]')?.removeAttribute('aria-current');
    tile.setAttribute('aria-current','true');
    const bounds=tile.getBoundingClientRect(), rail=track.getBoundingClientRect();
    track.scrollLeft+=bounds.left-rail.left+(bounds.width-rail.width)/2;
  }
  function openWork(e,card,items){
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    shots=items;
    track.replaceChildren(...shots.map((shot,i)=>{
      const tile=document.createElement('button'), img=new Image();
      tile.type='button';
      tile.setAttribute('aria-label','Photo '+(i+1)+' — '+shot.caption);
      img.alt='';img.src=shot.thumb;
      tile.append(img);
      tile.addEventListener('click',()=>showPhoto(i));
      return tile;
    }));
    heading.textContent=card.dataset.artist || card.dataset.gallery;
    viewer.showModal();
    showPhoto(0);
  }
  $$('.work-card, .studio-album').forEach(card=>{
    const items=JSON.parse(card.dataset.shots);
    card.addEventListener('click',e=>openWork(e,card,items));
    if(!card.dataset.artist)return;
    // Admin previews can change the order of the team. Do not bind the photos by slot.
    const profile=$$('.team .identity').find(el=>$('h3',el).textContent.trim()===card.dataset.artist);
    if(!profile)return;
    const link=document.createElement('button');
    link.className='work-link';link.type='button';
    link.setAttribute('aria-haspopup','dialog');
    link.textContent='View work ('+items.length+')';
    link.addEventListener('click',e=>openWork(e,card,items));
    profile.append(link);
  });
  $$('[data-turn]',viewer).forEach(b=>b.addEventListener('click',()=>showPhoto(pos+Number(b.dataset.turn))));
  viewer.addEventListener('keydown',e=>{
    if(!shots.length || !['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    showPhoto(pos+(e.key==='ArrowLeft'?-1:1));
    if(track.contains(e.target))track.children[pos].focus({preventScroll:true});
  });
  stage.addEventListener('touchstart',e=>{
    touch=shots.length && e.touches.length===1 ? e.touches[0] : null;
  },{passive:true});
  stage.addEventListener('touchend',e=>{
    if(!touch)return;
    const dx=e.changedTouches[0].clientX-touch.clientX, dy=e.changedTouches[0].clientY-touch.clientY;
    touch=null;
    if(Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)*1.4)showPhoto(pos+(dx<0?1:-1));
  },{passive:true});
  stage.addEventListener('touchcancel',()=>{touch=null});
  $('.viewer-close',viewer).addEventListener('click',()=>viewer.close());
  viewer.addEventListener('click',e=>{if(e.target===viewer || e.target===stage)viewer.close()});
  viewer.addEventListener('close',()=>{
    stage.replaceChildren();track.replaceChildren();
    shots=[];touch=null;
  });
}

/* A saved service link and the editor preview open the same inline price list. */
var rates=document.getElementById('sugaring-prices');
if(rates){
  function showRates(){
    if(location.hash==='#sugaring-prices')rates.open=true;
  }
  showRates();
  window.addEventListener('hashchange',showRates);
  rates.addEventListener('toggle',function(){
    if(window.ScrollTrigger)requestAnimationFrame(function(){window.ScrollTrigger.refresh()});
  });
}

/* On a direct link the initial smooth scroll can be interrupted when pinned sections resize. */
var entryHash=location.hash,entryTarget=document.getElementById(entryHash.slice(1));
if(entryTarget && performance.getEntriesByType('navigation')[0]?.type!=='back_forward'){
  var entryEvents=new AbortController();
  var stopEntry=function(){entryEvents.abort()};
  ['pointerdown','touchstart','wheel','keydown','hashchange'].forEach(function(event){
    window.addEventListener(event,stopEntry,{passive:true,signal:entryEvents.signal});
  });
  var alignEntry=function(){
    if(entryEvents.signal.aborted||location.hash!==entryHash)return;
    entryTarget.scrollIntoView({behavior:'instant',block:'start'});
  };
  requestAnimationFrame(alignEntry);
  window.addEventListener('load',function(){
    document.fonts.ready.then(function(){
      requestAnimationFrame(function(){
        requestAnimationFrame(alignEntry);
        setTimeout(function(){alignEntry();stopEntry()},500);
      });
    });
  },{once:true,signal:entryEvents.signal});
}

/* blog filter */
var ch=$('.chips[data-filter]');
if(ch)ch.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var c=b.getAttribute('data-c');
  $$('button',ch).forEach(function(x){x.setAttribute('aria-pressed',x===b)});
  $$('.posts .post').forEach(function(x){x.hidden=c!=='all'&&x.getAttribute('data-c')!==c})});

/* studio.js has already applied the published or preview phone number. */
var sms=$('#ask a[href^="sms:"]'),studioPhone=$('#contacts a[href^="tel:"]');
if(sms&&studioPhone){
  sms.href=studioPhone.href.replace(/^tel:/,'sms:');
}

/* PMU technique finder */
var Q=$('#quiz');if(!Q)return;
var BK='https://perfectplacestudio.glossgenius.com/book?service_token=1000f-',CONSULT=BK+'c4818548-bd6b-4fc6-b200-164726737861',IMG=Q.getAttribute('data-img').split('|'),PR={};try{PR=JSON.parse(Q.getAttribute('data-pr')||'{}')}catch(e){}
var R={
 powder:['Powder Brows / Soft Shading Brows',IMG[0],'Powder Brows and Soft Shading techniques create the look of softly tinted, naturally defined brows — similar to the effect of lightly filled-in brows with brow powder.','Results typically last 1–2 years, depending on skin type and lifestyle.',BK+'8e4113c3-87a9-44b8-85bb-15ed2c72b037'],
 nano:['Nano Brows / Hair Stroke Brows',IMG[1],'Natural-looking hair stroke brows created with advanced machine techniques rather than traditional microblading blades. Ideal for clients who want soft, realistic brows or need to fill sparse areas.','Results typically last 1–2 years, depending on skin type and lifestyle.',BK+'368c266f-2c98-4dd9-8b44-78c3ab6ea7bc'],
 lips:['Lip Blush & Permanent Makeup for Lips',IMG[2],'Lip blush and permanent makeup can enhance your natural lip color, improve lip shape and definition. Each treatment is customized — from soft and natural to more defined.','',BK+'2fb5dd0e-388c-439c-ad56-0431fc2463a0'],
 liner:['PMU Eyeliner',IMG[3],'Natural eyeliner techniques that gently enhance your eyes without looking heavy or overdone. Each design is customized to complement your eye shape.','Results typically last 1–2 years, depending on skin type and lifestyle.','https://perfectplacestudio.glossgenius.com/']};
var st={};
function bars(n){return '<div class="qbar"><i class="'+(n>0?'on':'')+'"></i><i class="'+(n>1?'on':'')+'"></i><i class="'+(n>2?'on':'')+'"></i></div>'}
function ask(n,q,o,back){Q.innerHTML=bars(n)+'<fieldset><legend>'+q+'</legend>'+o.map(function(x){return '<button type="button" class="opt" data-v="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</fieldset>'+(back?'<button type="button" class="back" data-v="back">← Back</button>':'')}
function s1(){st={};ask(1,'Which area would you like to enhance?',[['brows','Brows'],['lips','Lips'],['eyes','Eyes']])}
function s2(){if(st.a==='brows')ask(2,'Which brow finish do you prefer?',[['powder','Softly tinted, like brows filled in with powder'],['nano','Realistic hair strokes, filling sparse areas']],1);
  else if(st.a==='eyes')ask(2,'Which eyeliner look do you prefer?',[['liner','Subtle lash line enhancement (invisible eyeliner)'],['liner2','Soft shaded eyeliner, slightly more defined']],1);
  else{st.r='lips';s3()}}
function s3(){ask(3,'Have you had permanent makeup in this area before?',[['no','No, this is my first time'],['yes','Yes, I have previous work']],1)}
function res(){var r=R[st.r],prev=st.p==='yes',pr=PR[st.k||st.r]||[];if(pr[1])r=r.slice(0,4).concat([pr[1]]);
  Q.innerHTML=bars(3)+'<div class="res"><img src="'+r[1]+'" width="720" height="900" alt="'+r[0]+' at Perfect Place Studio"><div><p class="label">Ask about</p><h3>'+r[0]+'</h3>'+(pr[0]?'<p class="qprice"><b>'+pr[0]+'</b>'+(pr[2]?' · '+pr[2]:'')+' · the consultation before permanent makeup is free</p>':'')+'<p class="mute">'+r[2]+'</p>'+(r[3]?'<p class="mute">'+r[3]+'</p>':'')+
  (prev?'<p class="note">We recommend booking a consultation first, so our specialist can evaluate the existing pigment and determine the best approach.</p>':'')+
  '<div class="btns"><a class="btn" href="'+(prev?CONSULT:r[4])+'" target="_blank" rel="noopener">'+(prev?'Book a free consultation':'Book now')+'</a>'+(prev?'':'<a class="btn line" href="'+CONSULT+'" target="_blank" rel="noopener">Free consultation first</a>')+'</div><button type="button" class="back" data-v="again">Start over</button></div></div>'}
Q.addEventListener('click',function(e){var b=e.target.closest('[data-v]');if(!b)return;var v=b.getAttribute('data-v');
  if(v==='again')return s1();
  if(v==='back'){if(st.r&&st.a!=='lips'){st={a:st.a};return s2()}return s1()}
  if(!st.a){st.a=v;return s2()}
  if(!st.r){st.r=v==='liner2'?'liner':v;st.k=v;return s3()}
  st.p=v;res()});
s1();
})();
/* 11.12.2026 v2: превью услуг, вкладки перманента, лента работ, появление блоков */
(function(){
  var d=document;
  d.querySelectorAll('.svc').forEach(function(s){var ims=s.querySelectorAll('.svc-p img');
    s.querySelectorAll('.si').forEach(function(a){function on(){ims.forEach(function(m,i){m.classList.toggle('on',String(i)===a.dataset.i)})}
      a.addEventListener('mouseenter',on);a.addEventListener('focus',on)})});
  d.querySelectorAll('[data-tabs]').forEach(function(t){var bs=t.querySelectorAll('[role=tab]'),ps=t.querySelectorAll('[role=tabpanel]');
    function sel(k){bs.forEach(function(b,i){b.setAttribute('aria-selected',i===k?'true':'false');b.tabIndex=i===k?0:-1});ps.forEach(function(p,i){p.hidden=i!==k})}
    bs.forEach(function(b,i){b.addEventListener('click',function(){sel(i)});
      b.addEventListener('keydown',function(e){var n=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i-1:null;if(n!==null){n=(n+bs.length)%bs.length;sel(n);bs[n].focus()}})});
    sel(0)});
  d.querySelectorAll('[data-strip]').forEach(function(w){var s=w.querySelector('.strip');
    w.querySelectorAll('[data-dir]').forEach(function(b){b.addEventListener('click',function(){s.scrollBy({left:+b.dataset.dir*s.clientWidth*.8,behavior:'smooth'})})})});
  d.querySelectorAll('.tl').forEach(function(t){function f(){t.classList.toggle('more',t.scrollLeft+t.clientWidth<t.scrollWidth-4)}f();t.addEventListener('scroll',f,{passive:true});addEventListener('resize',f)});
})();
