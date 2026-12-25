/* Perfect Place — слой движения и интерактива (v3, 11.12.2026).
   Работает поверх готового HTML: без JS и при «уменьшить движение» сайт остаётся обычным и полностью читаемым.
   GSAP + ScrollTrigger (локально, assets/), WebGL без библиотек. */
(function () {
  'use strict';
  var d = document, html = d.documentElement, W = window;
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var G = W.gsap, ST = W.ScrollTrigger, MOTION = !!(G && ST) && !RM;
  if (G && ST) G.registerPlugin(ST);
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || d).querySelectorAll(s)); }
  function below(el) { return el.getBoundingClientRect().top > innerHeight * 0.92; }

  /* ---------- 1. заставка (один раз за сессию) ---------- */
  var preDone = !html.classList.contains('pl'), preCbs = [];
  function afterPre(fn) { preDone ? fn() : preCbs.push(fn); }
  function endPre() {
    if (preDone) return; preDone = true;
    html.classList.add('pl-out');
    setTimeout(function () { html.classList.remove('pl', 'pl-out'); }, 650);
    preCbs.forEach(function (f) { f(); });
  }
  if (!preDone) {
    if (d.readyState === 'complete') setTimeout(endPre, 1100);
    else W.addEventListener('load', function () { setTimeout(endPre, 700); });
    setTimeout(endPre, 2600);
  }

  /* ---------- 2. карта лица ---------- */
  $$('[data-fmap]').forEach(function (m) {
    var hs = $$('.hs', m), cs = $$('.fm-c', m);
    function show(z, anim) {
      hs.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-z') === z)); });
      cs.forEach(function (c) {
        var on = c.getAttribute('data-z') === z; c.hidden = !on;
        if (on && anim && MOTION) G.fromTo(c.children, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.05, ease: 'power3.out', overwrite: true });
      });
    }
    m.classList.add('js'); show(hs[0].getAttribute('data-z'), false);
    hs.forEach(function (b) {
      b.addEventListener('click', function () { show(b.getAttribute('data-z'), true); });
      if (FINE) b.addEventListener('mouseenter', function () { if (b.getAttribute('aria-pressed') !== 'true') show(b.getAttribute('data-z'), true); });
    });
  });

  /* ---------- 3. калькулятор обновления перманента ---------- */
  $$('[data-rcalc]').forEach(function (c) {
    var D; try { D = JSON.parse(c.getAttribute('data-rcalc')); } catch (e) { return; }
    var st = { n: 0, t: 0 }, P = $('[data-o-p]', c);
    function up() {
      var o = D[st.n].o[st.t];
      P.textContent = o.p; $('[data-o-o]', c).textContent = o.o;
      $('[data-o-d]', c).textContent = '−' + o.d + '% for existing permanent makeup';
      $('[data-o-u]', c).href = o.u;
      if (MOTION) G.fromTo(P, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'power3.out' });
    }
    $$('.seg', c).forEach(function (g) {
      g.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        st[g.getAttribute('data-k')] = +b.getAttribute('data-v');
        $$('button', g).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        up();
      });
    });
  });

  /* ---------- 3b. калькулятор лазера: зоны → цена за визит (комбо применяются сами) → курс со скидкой 20% ---------- */
  $$('[data-lcalc]').forEach(function (c) {
    var D; try { D = JSON.parse(c.getAttribute('data-lcalc')); } catch (e) { return; }
    var by = {}, sel = {}, P = $('[data-o-p]', c);
    D.items.forEach(function (it) { by[it.k] = it; });
    function money(v) { return '$' + (Math.round(v * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
    function up() {
      var keys = Object.keys(sel).filter(function (k) { return sel[k]; }), used = {}, lines = [], total = 0, full = 0, url = D.all;
      keys.forEach(function (k) { full += by[k].p; });
      D.combos.slice().sort(function (a, b) {
        var sa = a.parts.reduce(function (s, k) { return s + by[k].p; }, 0) - a.p, sb = b.parts.reduce(function (s, k) { return s + by[k].p; }, 0) - b.p; return sb - sa;
      }).forEach(function (cb) {
        if (cb.parts.every(function (k) { return sel[k] && !used[k]; })) { cb.parts.forEach(function (k) { used[k] = 1; }); total += cb.p; lines.push(cb); }
      });
      keys.forEach(function (k) { if (!used[k]) { total += by[k].p; lines.push(by[k]); } });
      if (lines.length === 1) url = lines[0].u;
      P.textContent = money(total);
      $('[data-o-o]', c).textContent = full > total ? money(full) : '';
      var dEl = $('[data-o-d]', c), cEl = $('[data-o-c]', c), u = $('[data-o-u]', c);
      if (!keys.length) { dEl.textContent = 'Choose one or more areas.'; cEl.textContent = ''; u.textContent = 'Book online'; u.href = D.all; return; }
      var combo = lines.filter(function (x) { return x.parts; }).map(function (x) { return x.l; });
      dEl.textContent = combo.length ? combo.join(' + ') + ' applied — you save ' + money(full - total) + ' per visit' : lines.length + (lines.length > 1 ? ' areas' : ' area') + ' per visit';
      cEl.innerHTML = '<b>' + money(total * D.n * 0.8) + '</b> for ' + (D.n === 8 || D.n === 11 || D.n === 18 ? 'an ' : 'a ') + D.n + '-session course · save ' + money(total * D.n * 0.2);
      u.href = url; u.textContent = lines.length === 1 && lines[0].l.length <= 16 ? 'Book ' + lines[0].l.toLowerCase() : lines.length === 1 ? 'Book this area' : 'Book online';
      if (MOTION) G.fromTo(P, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'power3.out' });
    }
    c.hidden = false;
    c.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-k]'); if (!b) return;
      var k = b.getAttribute('data-k'); sel[k] = !sel[k]; b.setAttribute('aria-pressed', String(!!sel[k])); up();
    });
  });

  /* ---------- 4. WebGL-кадр: «жидкая» смена фото с золотой кромкой ---------- */
  function glFrame(fig) {
    var urls = (fig.getAttribute('data-gl') || '').split('|');
    var caps = (fig.getAttribute('data-caps') || '').split('|').map(function (s) { return s.split('~'); });
    var foc = (fig.getAttribute('data-f') || '').split('|').map(function (s) { var v = s.split(' '); return [(+v[0] || 50) / 100, (+v[1] || 50) / 100]; });
    var img = $('img', fig); if (urls.length < 2 || !img) return;
    var cv = d.createElement('canvas'); cv.className = 'gl-c'; cv.setAttribute('aria-hidden', 'true');
    var gl = cv.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false });
    if (!gl) return;
    var VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
    var FS = [
      'precision mediump float;varying vec2 v;uniform sampler2D A,B;uniform float t,tm,asp,ra,rb;uniform vec2 m,fa,fb;',
      'vec2 cov(vec2 uv,float r,vec2 f){float s=r/asp;vec2 sc=s>1.?vec2(1./s,1.):vec2(1.,s);sc*=.94;vec2 c=clamp(f,sc*.5,1.-sc*.5);return c+(uv-.5)*sc;}',
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
      'float fb(vec2 p){float s=0.,w=.5;for(int i=0;i<4;i++){s+=w*n(p);p*=2.1;w*=.5;}return s;}',
      'void main(){vec2 uv=vec2(v.x,1.-v.y);float k=fb(uv*2.6+vec2(0.,tm*.03));',
      'float dd=k*.55+uv.y*.45;float w=.13;float T=t*(1.+2.*w)-w;float mk=smoothstep(dd-w,dd+w,T);',
      'vec2 par=m*.010;vec2 dv=vec2(k-.5,k-.5)*.10;',
      'vec4 a=texture2D(A,cov(uv+par+dv*mk,ra,fa));vec4 b=texture2D(B,cov(uv+par-dv*(1.-mk),rb,fb));',
      'vec3 c=mix(a.rgb,b.rgb,mk);float g=(1.-smoothstep(0.,w*.55,abs(T-dd)))*step(.002,t)*step(t,.998);',
      'c=mix(c,vec3(.769,.616,.408),g*.75);gl_FragColor=vec4(c,1.);}'
    ].join('\n');
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS); if (!vs || !fs) return;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['A', 'B', 't', 'tm', 'asp', 'ra', 'rb', 'm', 'fa', 'fb'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1);
    var tex = [], ratio = [], loaded = 0, cur = 0, nxt = 1, t = 0, anim = null, vis = true, mx = 0, my = 0, tx = 0, ty = 0, alive = true;
    function mkTex(im) {
      var tt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tt);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      return tt;
    }
    function size() {
      var r = img.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.5);
      cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
      cv.width = Math.max(2, Math.round(r.width * dpr)); cv.height = Math.max(2, Math.round(r.height * dpr));
      gl.viewport(0, 0, cv.width, cv.height); gl.uniform1f(U.asp, r.width / Math.max(1, r.height));
    }
    function draw(now) {
      if (!alive) return;
      if (vis && !d.hidden && loaded > 1) {
        mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
        if (anim) { var k = Math.min(1, (now - anim) / 1700); t = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; if (k >= 1) swapDone(); }
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[cur]);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[nxt] || tex[cur]);
        gl.uniform1f(U.ra, ratio[cur]); gl.uniform1f(U.rb, ratio[nxt] || ratio[cur]);
        var f0 = foc[cur] || [.5, .5], f1 = foc[nxt] || f0; gl.uniform2f(U.fa, f0[0], f0[1]); gl.uniform2f(U.fb, f1[0], f1[1]);
        gl.uniform1f(U.t, t); gl.uniform1f(U.tm, now / 1000); gl.uniform2f(U.m, mx, my);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      requestAnimationFrame(draw);
    }
    var capB = $('[data-cap]', fig), capI = $('[data-sub]', fig), num = $('[data-num]', fig), sig = $('.hx-sig', fig), timer;
    function setCap(i) {
      var c = caps[i] || [];
      if (MOTION) {
        G.to(sig, { opacity: 0, y: 10, duration: 0.25, ease: 'power2.in', onComplete: function () { capB.textContent = c[0] || ''; capI.textContent = c[1] || ''; G.to(sig, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }); } });
      } else { capB.textContent = c[0] || ''; capI.textContent = c[1] || ''; }
      if (num) num.textContent = (i + 1 < 10 ? '0' : '') + (i + 1);
      story(i);
      img.alt = (c[0] || '') + ' — Perfect Place Studio';
    }
    function go(i) {
      if (anim || !tex[i] || i === cur) return;
      nxt = i; t = 0; anim = performance.now(); setTimeout(function () { setCap(i); }, 600);
    }
    function swapDone() { cur = nxt; t = 0; anim = null; }
    var st = d.createElement('div'); st.className = 'gl-st'; st.setAttribute('aria-hidden', 'true');
    urls.forEach(function () { st.appendChild(d.createElement('i')); }); fig.appendChild(st);
    function story(i) { $$('i', st).forEach(function (b, k) { b.className = k < i ? 'done' : ''; }); var b = st.children[i]; if (b && !RM) { void b.offsetWidth; b.className = 'run'; } }
    story(0);
    function next() { var i = (cur + 1) % urls.length; if (tex[i]) go(i); }
    function prev() { var i = (cur - 1 + urls.length) % urls.length; if (tex[i]) go(i); }
    function auto() { clearInterval(timer); timer = setInterval(function () { if (vis && !d.hidden && !d.querySelector('.viewer[open]')) next(); }, 4800); }
    urls.forEach(function (u, i) {
      var im = new Image(); im.decoding = 'async';
      im.onload = function () {
        try { tex[i] = mkTex(im); } catch (e) { alive = false; cv.remove(); return; }
        ratio[i] = im.naturalWidth / im.naturalHeight; loaded++;
        if (i === 0) { fig.insertBefore(cv, img.nextSibling); size(); requestAnimationFrame(draw); setTimeout(function () { fig.classList.add('on'); }, 60); }
      };
      im.src = u;
    });
    addEventListener('resize', function () { if (cv.parentNode) size(); });
    if ('IntersectionObserver' in W) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }).observe(fig);
    if (!RM) auto();
    fig.addEventListener('click', function (e) { var r = fig.getBoundingClientRect(); if (!FINE && e.clientX - r.left < r.width * 0.3) prev(); else next(); auto(); });
    if (FINE) {
      fig.addEventListener('mousemove', function (e) {
        var r = fig.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1;
        if (MOTION) G.to(fig, { rotateY: tx * 5, rotateX: -ty * 4, duration: 0.8, ease: 'power3.out', transformPerspective: 1100 });
      });
      fig.addEventListener('mouseleave', function () { tx = ty = 0; if (MOTION) G.to(fig, { rotateY: 0, rotateX: 0, duration: 1, ease: 'power3.out' }); });
    }
  }
  $$('.gl[data-gl]').forEach(glFrame);

  /* 4b. 3D-модели (Three.js) — модуль грузится, только когда блок подъезжает к экрану */
  var m3 = $$('[data-m3d]');
  if (m3.length && 'IntersectionObserver' in W) {
    var m3io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; m3io.unobserve(e.target);
        var el = e.target, url = new URL(el.getAttribute('data-src'), location.href).href;
        import(url).then(function (m) { m.mount(el); }).catch(function () { el.classList.add('m3d-off'); });
      });
    }, { rootMargin: '600px 0px' });
    m3.forEach(function (el) { m3io.observe(el); });
  }

  /* ---------- всё, что ниже, — только с GSAP и без «уменьшить движение» ---------- */
  if (!MOTION) return;
  html.classList.add('fx');

  /* 5. заголовки по словам */
  function split(el) {
    if (el.getAttribute('data-split')) return [];
    el.setAttribute('data-split', '1');
    var out = [];
    (function walk(node) {
      [].slice.call(node.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          var parts = ch.textContent.split(/(\s+)/), frag = d.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(d.createTextNode(p)); return; }
            var o = d.createElement('span'), i = d.createElement('span'); o.className = 'wd'; i.className = 'wi'; i.textContent = p;
            o.appendChild(i); frag.appendChild(o); out.push(i);
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1 && ch.tagName !== 'BR') walk(ch);
      });
    })(el);
    return out;
  }
  var hero = $('main .hero');
  $$('main h1, main .sec:not(#team) h2, main .cta h2').forEach(function (h) {
    // The studio homepage has no splash. Never hide or rebuild its already painted title.
    if (h.closest('.studio-copy, .privacy')) return;
    var ws = split(h); if (!ws.length) return;
    var inHero = hero && hero.contains(h);
    G.set(ws, { yPercent: 115, rotate: 3 });
    var run = function () { G.to(ws, { yPercent: 0, rotate: 0, duration: 1.1, ease: 'power4.out', stagger: 0.055, delay: inHero ? 0.15 : 0 }); };
    if (inHero) afterPre(run);
    else ST.create({ trigger: h, start: 'top 88%', once: true, onEnter: run });
  });

  /* 6. первый экран */
  if (hero) {
    var hparts = $$('.label, .sub, .lead, .btns, .status, .crumbs, .founder-link', hero).filter(function (x) { return !x.closest('.hx-sig, .studio-copy'); });
    var hfig = $('.gl, .frame, .trio', hero), proof = $$('.proof li', hero);
    G.set(hparts.concat(proof), { opacity: 0, y: 24 });
    if (hfig) G.set(hfig, { clipPath: 'inset(100% 0% 0% 0%)' });
    afterPre(function () {
      if (hparts.length) G.to(hparts, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.35 });
      if (hfig) G.to(hfig, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut', delay: 0.1, clearProps: 'clipPath' });
      G.to(proof, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, delay: 0.8 });
    });
  }

  /* 7. появление блоков и фото при прокрутке */
  var blocks = $$('main .sec .lead, main .sec .btns, .rvw, .themes>div, .si, .step, .faq details, .ofr-c>div, .contact>div>*, .fm-cs, .nums>div, .prices .pr, .pp, .rcalc, .post, .info>div, .quiz')
    .filter(function (el) { return !(hero && hero.contains(el)) && below(el); });
  G.set(blocks, { opacity: 0, y: 30 });
  ST.batch(blocks, { start: 'top 92%', once: true, onEnter: function (els) {
    // Jumping to Contacts must not leave the controls invisible behind a long stagger.
    var gap = Math.min(0.07, 0.28 / Math.max(1, els.length - 1));
    G.to(els, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: gap, overwrite: true });
  } });
  $$('.mosaic img, .rows .ph img, .fm-ph>img').filter(below).forEach(function (im) {
    var zoom = !!im.closest('.rows .ph, .fm-ph');
    G.fromTo(im, { clipPath: 'inset(0% 0% 100% 0%)', scale: zoom ? 1.18 : 1 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.4, ease: 'expo.inOut', clearProps: 'clipPath', scrollTrigger: { trigger: im, start: 'top 88%', once: true } });
  });

  /* 8. счётчики (только реальные числа со страницы) */
  $$('.proof b, .nums b').forEach(function (b) {
    var m = b.textContent.match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/); if (!m) return;
    var to = parseFloat(m[2]), dec = (m[2].split('.')[1] || '').length, o = { v: 0 };
    var run = function () { G.to(o, { v: to, duration: 1.6, ease: 'power2.out', onUpdate: function () { b.textContent = m[1] + o.v.toFixed(dec) + m[3]; } }); };
    if (to === 0) return;
    b.textContent = m[1] + (0).toFixed(dec) + m[3];
    if (hero && hero.contains(b)) afterPre(function () { setTimeout(run, 700); });
    else ST.create({ trigger: b, start: 'top 90%', once: true, onEnter: run });
  });
  var big = $('.ofr .big');
  if (big) G.from(big, { yPercent: 35, opacity: 0, letterSpacing: '0.08em', duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: big, start: 'top 85%', once: true } });

  /* 9. бегущая строка ускоряется от прокрутки */
  var mq = $('.mq'), mqa = mq && mq.getAnimations ? mq.getAnimations()[0] : null;
  if (mqa) {
    var rate = 1, tgt = 1;
    ST.create({ onUpdate: function (s) { var v = s.getVelocity(); tgt = (v < 0 ? -1 : 1) * (1 + Math.min(Math.abs(v) / 260, 7)); } });
    G.ticker.add(function () { tgt += ((tgt < 0 ? -1 : 1) - tgt) * 0.04; rate += (tgt - rate) * 0.12; mqa.playbackRate = rate; });
  }

  /* 10. этапы: закреплённая горизонтальная лента (компьютер и телефон) */
  var mm = G.matchMedia();
  $$('[data-pin]').forEach(function (pin) {
    var vp = $('.pp-vp', pin), tr = $('.pp-t', pin), bar = $('.pp-bar i', pin), sec = pin.closest('.sec');
    mm.add('(min-width: 0px)', function () {
      pin.classList.add('pinned');
      var dist = function () { return Math.max(0, tr.scrollWidth - vp.clientWidth); };
      var tl = G.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: function () { return '+=' + Math.max(400, dist() * 1.5); }, pin: true, scrub: 0.6, invalidateOnRefresh: true } });
      tl.to(tr, { x: function () { return -dist(); }, ease: 'none' }, 0).fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: 'none' }, 0);
      $$('.pp img', pin).forEach(function (im) { tl.fromTo(im, { scale: 1.15 }, { scale: 1, ease: 'none' }, 0); });
      return function () { pin.classList.remove('pinned'); };
    });
  });

  /* 11. 3D-барабан работ (компьютер и телефон: прокрутка, перетаскивание пальцем, стрелки) */
  $$('[data-ring]').forEach(function (w) {
    var strip = $('.strip', w), figs = $$('figure', strip), n = figs.length; if (n < 6) return;
    mm.add('(min-width: 0px)', function () {
      var rg = d.createElement('div'); rg.className = 'rg'; figs.forEach(function (f) { rg.appendChild(f); }); strip.appendChild(rg);
      w.classList.add('ring-on');
      var fw = innerWidth < 640 ? Math.round(innerWidth * 0.58) : 320; w.style.setProperty('--fw', fw + 'px');
      var R = fw / (2 * Math.tan(Math.PI / n)) * 1.06, step = 360 / n, base = 0, scr = 0, cur = 0, drag = null;
      figs.forEach(function (f, i) { f.style.transform = 'rotateY(' + (i * step) + 'deg) translateZ(' + R + 'px)'; });
      function render() {
        cur += ((base + scr) - cur) * 0.08;
        rg.style.transform = 'translateZ(' + (-R) + 'px) rotateY(' + (-cur) + 'deg)';
        figs.forEach(function (f, i) { var a = ((i * step - cur) % 360 + 540) % 360 - 180, k = Math.cos(a * Math.PI / 180); f.style.opacity = Math.max(0, k * 0.85 + 0.15).toFixed(3); });
      }
      G.ticker.add(render);
      var stt = ST.create({ trigger: w, start: 'top bottom', end: 'bottom top', onUpdate: function (s) { scr = s.progress * 140; } });
      var btns = $$('[data-dir]', w), onBtn = function (e) { e.stopImmediatePropagation(); base += +this.getAttribute('data-dir') * step; };
      btns.forEach(function (b) { b.addEventListener('click', onBtn, true); });
      var down = function (e) { drag = { x: e.clientX, b: base }; w.classList.add('drag'); };
      var move = function (e) { if (drag) base = drag.b - (e.clientX - drag.x) * (fw < 320 ? 0.4 : 0.25); };
      var up = function () { if (drag) { base = Math.round(base / step) * step; drag = null; w.classList.remove('drag'); } };
      strip.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
      return function () {
        G.ticker.remove(render); stt.kill(); btns.forEach(function (b) { b.removeEventListener('click', onBtn, true); });
        strip.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); w.style.removeProperty('--fw');
        figs.forEach(function (f) { f.style.transform = ''; f.style.opacity = ''; strip.appendChild(f); }); rg.remove(); w.classList.remove('ring-on');
      };
    });
  });

  /* 12. золотая нить через страницу (ПК — в полях, телефон — по краям экрана) */
  var main = $('main'), thr = null;
  function buildThread() {
    if (thr) { thr.kill(); thr = null; }
    var old = $('.thr'); if (old) old.remove();
    if (!main) return;
    var mob = innerWidth < 1180, K = mob ? 20 : 70;
    var mt = main.getBoundingClientRect().top + scrollY;
    var secs = $$('main > section, main > .pin-spacer').filter(function (s) { return !s.classList.contains('hero') && !s.classList.contains('marq'); });
    if (secs.length < 3) return;
    var wrap = $('.wrap', secs[0]).getBoundingClientRect(), cw = html.clientWidth, gut = Math.max(20, wrap.left + 18), xL = mob ? 7 : gut * 0.45, xR = mob ? cw - 7 : cw - gut * 0.45;
    var y0 = secs[0].getBoundingClientRect().top + scrollY - mt, side = 0, x = xR, dP = 'M' + x + ' ' + y0;
    for (var i = 1; i < secs.length; i++) {
      var yb = secs[i].getBoundingClientRect().top + scrollY - mt, nx = side ? xR : xL;
      dP += ' L' + x + ' ' + (yb - K) + ' C' + x + ' ' + yb + ' ' + nx + ' ' + yb + ' ' + nx + ' ' + (yb + K);
      x = nx; side = 1 - side;
    }
    var yEnd = main.scrollHeight - 40; dP += ' L' + x + ' ' + yEnd;
    var NS = 'http://www.w3.org/2000/svg', svg = d.createElementNS(NS, 'svg'), path = d.createElementNS(NS, 'path'), dot = d.createElementNS(NS, 'circle');
    svg.setAttribute('class', 'thr'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', cw); svg.setAttribute('height', main.scrollHeight);
    path.setAttribute('d', dP); dot.setAttribute('r', '3.5'); svg.appendChild(path); svg.appendChild(dot); main.appendChild(svg);
    var L = path.getTotalLength(), S = [];
    for (var l = 0; l <= L; l += 24) S.push([l, path.getPointAtLength(l).y]);
    path.style.strokeDasharray = L; path.style.strokeDashoffset = L;
    var shown = 0;
    function at(y) { var lo = 0, hi = S.length - 1; while (lo < hi) { var mid = (lo + hi) >> 1; if (S[mid][1] < y) lo = mid + 1; else hi = mid; } return S[lo][0]; }
    var tick = function () {
      var want = at(scrollY + innerHeight * 0.62 - mt); shown += (want - shown) * 0.1;
      path.style.strokeDashoffset = L - shown; var p = path.getPointAtLength(shown); dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
      dot.style.opacity = shown > 4 && shown < L - 4 ? 1 : 0;
    };
    G.ticker.add(tick);
    thr = { kill: function () { G.ticker.remove(tick); svg.remove(); } };
  }
  ST.addEventListener('refresh', function () { requestAnimationFrame(buildThread); });
  /* картинки догружаются и меняют высоту блоков → пересчитать раскладку и нить */
  if (main && 'ResizeObserver' in W) {
    var lastH = 0, rto;
    new ResizeObserver(function () {
      var hh = main.scrollHeight; if (Math.abs(hh - lastH) < 4) return; lastH = hh;
      clearTimeout(rto); rto = setTimeout(function () { ST.refresh(); }, 250);
    }).observe(main);
  }

  /* 13. курсор-кольцо и «магнитные» кнопки (только мышь) */
  if (FINE) {
    var cur = d.createElement('div'); cur.className = 'cur'; cur.setAttribute('aria-hidden', 'true'); cur.innerHTML = '<i><span></span></i>'; d.body.appendChild(cur);
    var cx = G.quickTo(cur, 'x', { duration: 0.45, ease: 'power3' }), cy = G.quickTo(cur, 'y', { duration: 0.45, ease: 'power3' }), lab = $('span', cur);
    addEventListener('mousemove', function (e) { cx(e.clientX); cy(e.clientY); cur.classList.add('on'); }, { passive: true });
    d.addEventListener('mouseleave', function () { cur.classList.remove('on'); });
    d.addEventListener('mouseover', function (e) {
      var v = e.target.closest('[data-cursor]'), a = e.target.closest('a, button, summary, input, label');
      cur.classList.toggle('lab', !!v && !a); cur.classList.toggle('hov', !!a);
      if (v) lab.textContent = v.getAttribute('data-cursor') === 'drag' ? 'Next' : 'View';
    });
    $$('.hero .btn, .cta .btn, .ofr-c .btn, .rc-out .btn').forEach(function (b) {
      var bx = G.quickTo(b, 'x', { duration: 0.5, ease: 'power3' }), by = G.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
      b.addEventListener('mousemove', function (e) { var r = b.getBoundingClientRect(); bx((e.clientX - r.left - r.width / 2) * 0.22); by((e.clientY - r.top - r.height / 2) * 0.35); });
      b.addEventListener('mouseleave', function () { bx(0); by(0); });
    });
  }

  /* 14. шапка прячется при прокрутке вниз и возвращается вверх */
  var top = $('.top'), lastY = scrollY;
  if (top) addEventListener('scroll', function () {
    var y = scrollY, open = d.querySelector('.mnav.open, .burger[aria-expanded="true"]');
    top.classList.toggle('hide', y > 420 && y > lastY + 2 && !open); if (y < lastY - 2 || y < 420) top.classList.remove('hide'); lastY = y;
  }, { passive: true });

  W.addEventListener('load', function () { ST.refresh(); });
})();
