/* Myper GP · Landing — interacciones y animaciones ligeras (sin librerías). */

// ===================== Configuración (QA) =====================
// Todo lo que cambia entre QA y producción está aquí. Hoy apunta SOLO a QA.
var MYPER_GP = {
  // ERP: guarda el contacto en ERP.TBM_LEADS (igual que la landing de SSOMA).
  ERP_URL: 'https://qas.myper.com.pe/BackendERP/api/',
  CAMPANA: 'LANDING-GP',   // nombre de campaña en el ERP (confirmar con Alex)
  PRODUCTO: 'GP',
  // Supabase: copia del contacto en one.tbm_leads_one. Llave PÚBLICA (nunca poner una sb_secret_ aquí).
  SUPABASE_URL: 'https://xufphzcpbtyahsiofwfn.supabase.co',
  SUPABASE_KEY: 'sb_publishable_rlNU_fUu31LyK7A0WyWXyQ_wTFxzDxn',
  // Botones «Pruébalo gratis»: Try Me de GP en QA.
  TRY_ME_URL: 'https://myper.qas.myper.com.pe/gp-prueba-gratis/'
};
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasIO = 'IntersectionObserver' in window;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // Vuelve a correr las animaciones internas de una pantalla
  function play(el) {
    if (!el) return;
    el.classList.remove('play');
    void el.offsetWidth;
    el.classList.add('play');
  }

  // ---------- Pantallas escaladas al ancho del contenedor ----------
  // Se usa «zoom» (el navegador vuelve a dibujar el texto a su tamaño final y se ve nítido);
  // «transform: scale» queda solo para navegadores sin zoom, porque escala una imagen y se ve borroso.
  var fits = $$('.fit');
  var canZoom = window.CSS && CSS.supports && CSS.supports('zoom', '0.5');
  function sizeFit(f) {
    var w = +f.getAttribute('data-w'), h = +f.getAttribute('data-h');
    var inner = f.firstElementChild;
    var s = f.clientWidth / w;
    if (!s) return;
    inner.style.width = w + 'px';
    inner.style.height = h + 'px';
    if (canZoom) inner.style.zoom = s;
    else inner.style.transform = 'scale(' + s + ')';
    f.style.height = (h * s) + 'px';
  }
  fits.forEach(sizeFit);
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(function (entries) { entries.forEach(function (e) { sizeFit(e.target); }); });
    fits.forEach(function (f) { ro.observe(f); });
  } else {
    window.addEventListener('resize', function () { fits.forEach(sizeFit); });
  }

  // ---------- Títulos que entran palabra por palabra ----------
  $$('h2.split').forEach(function (h) {
    var i = 0;
    Array.prototype.slice.call(h.childNodes).forEach(function (node) {
      if (node.nodeType !== 3) return;
      var frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        var w = document.createElement('span');
        w.className = 'w';
        var inner = document.createElement('span');
        inner.textContent = part;
        inner.style.setProperty('--i', i++);
        w.appendChild(inner);
        frag.appendChild(w);
      });
      h.replaceChild(frag, node);
    });
  });

  // ---------- Entrada del hero ----------
  // (el setTimeout cubre pestañas en segundo plano, donde requestAnimationFrame se pausa)
  var heroApp = $('#hero-app');
  var heroStarted = false;
  function loaded() {
    root.classList.add('is-loaded');
    if (heroStarted) return;
    heroStarted = true;
    setTimeout(function () { play(heroApp); countHero(); }, reduce ? 0 : 450);
  }
  requestAnimationFrame(function () { requestAnimationFrame(loaded); });
  setTimeout(loaded, 120);

  // ---------- Contadores ----------
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function countTo(el, end, dur, delay) {
    if (reduce || end === 0) { el.textContent = fmt(end); return; }
    el.textContent = '0';
    setTimeout(function () {
      var t0 = null;
      function step(ts) {
        if (!t0) t0 = ts;
        var p = Math.min((ts - t0) / dur, 1);
        el.textContent = fmt(Math.round(end * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }, delay || 0);
  }
  function countHero() {
    $$('[data-to]', heroApp).forEach(function (el) {
      var card = el.closest('[style*="--a"]');
      var a = card ? parseFloat(card.style.getPropertyValue('--a')) || 0 : 0;
      countTo(el, parseInt(el.getAttribute('data-to'), 10), 1300, a * 350 + 250);
    });
  }
  var counters = $$('[data-count]');
  if (hasIO) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { countTo(e.target, parseInt(e.target.getAttribute('data-count'), 10) || 0, 1400); co.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { co.observe(c); });
  } else {
    counters.forEach(function (c) { c.textContent = c.getAttribute('data-count'); });
  }

  // ---------- Revelado al hacer scroll ----------
  var targets = $$('.reveal, .scan, .foot__word');
  if (hasIO && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (el) { io.observe(el); });
  } else {
    targets.forEach(function (el) { el.classList.add('is-in'); });
  }

  // ---------- Avisos en vivo sobre el dashboard del hero ----------
  var toastBox = $('#toasts');
  var feed = [
    { ic: 'i-spark', ok: true, t: 'Aprobado por IA', s: 'SCTR Pensión · Rosa Quispe Mamani', k: 0, d: -1 },
    { ic: 'i-login', t: 'Ingreso registrado', s: 'Garita principal · Luis Huamán Torres' },
    { ic: 'i-upload', t: 'Documento recibido', s: 'Póliza SCTR · Servicios Metal Norte', k: 0, d: 1 },
    { ic: 'i-award', ok: true, t: 'Certificado emitido', s: 'Inducción SST · Nota 18/20' },
    { ic: 'i-calendar', t: 'Visita por aprobar', s: 'N° 026297 · Transportes Andinos', k: 2, d: 1 },
    { ic: 'i-check-c', ok: true, t: 'Visita aprobada', s: 'N° 026297 · Jorge Salazar Ríos', k: 2, d: -1 }
  ];
  var kpis = heroApp ? $$('.kgrid strong[data-to]', heroApp) : [];
  var fi = 0, toastTimer = null, heroVisible = true;
  function bump(el, d) {
    if (!el) return;
    el.textContent = Math.max(0, (parseInt(el.textContent, 10) || 0) + d);
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }
  function pushToast() {
    var f = feed[fi++ % feed.length];
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<span class="toast__ic' + (f.ok ? '' : ' toast__ic--blue') + '"><svg class="ic"><use href="#' + f.ic + '"/></svg></span>' +
      '<div><b>' + f.t + '</b><small>' + f.s + '</small></div><time>Ahora</time>';
    toastBox.appendChild(el);
    if (f.k !== undefined) setTimeout(function () { bump(kpis[f.k], f.d); }, 350);
    var list = toastBox.children;
    if (list.length > 2) {
      var old = list[0];
      old.classList.add('out');
      setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, 450);
    }
  }
  function toastLoop() {
    clearTimeout(toastTimer);
    if (reduce || !heroVisible || document.hidden) return;
    pushToast();
    toastTimer = setTimeout(toastLoop, 3400);
  }
  if (toastBox && !reduce) {
    setTimeout(toastLoop, 4200);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) toastLoop(); });
    if (hasIO) {
      new IntersectionObserver(function (entries) {
        var was = heroVisible;
        heroVisible = entries[0].isIntersecting;
        if (heroVisible && !was) toastTimer = setTimeout(toastLoop, 800);
      }, { threshold: 0.2 }).observe($('#stage'));
    }
  }

  // ---------- Parallax suave con el mouse en el hero ----------
  var stage = $('#stage');
  var pars = $$('.par');
  if (stage && finePointer && !reduce) {
    var hero = $('.hero');
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      var px = ((e.clientX - r.left) / r.width - 0.5) * 2;
      var py = ((e.clientY - r.top) / r.height - 0.5) * 2;
      pars.forEach(function (p) { p.style.setProperty('--px', px.toFixed(3)); p.style.setProperty('--py', py.toFixed(3)); });
    });
    hero.addEventListener('pointerleave', function () {
      pars.forEach(function (p) { p.style.setProperty('--px', 0); p.style.setProperty('--py', 0); });
    });
  }

  // ---------- Luz que sigue al cursor en las tarjetas ----------
  if (finePointer && !reduce) {
    document.addEventListener('pointermove', function (e) {
      var s = e.target.closest && e.target.closest('.spot');
      if (!s) return;
      var r = s.getBoundingClientRect();
      s.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      s.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }

  // ---------- Cómo funciona: la pantalla cambia según el paso ----------
  var stepsList = $('.flow__steps');
  var steps = $$('.fstep');
  var flowScreens = $$('.flow__frame .screen');
  var flowN = $('#flow-n');
  var current = 0, flowSeen = false;

  function setStep(i) {
    if (i === current && flowSeen) return;
    current = i;
    steps.forEach(function (s, k) {
      s.classList.toggle('is-on', k === i);
      s.classList.toggle('is-past', k < i);
    });
    flowScreens.forEach(function (sc) {
      var on = +sc.getAttribute('data-step') === i;
      sc.classList.toggle('is-on', on);
      if (on && flowSeen) play(sc);
    });
    if (flowN) flowN.textContent = '0' + (i + 1);
  }
  steps.forEach(function (s, i) {
    s.addEventListener('click', function () {
      var b = s.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + b.top - window.innerHeight * 0.5 + 60, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
  if (hasIO && flowScreens.length) {
    var fo = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting && !flowSeen) {
        flowSeen = true;
        play(flowScreens[current]);
        fo.disconnect();
      }
    }, { threshold: 0.35 });
    fo.observe($('.flow__frame'));
  } else {
    flowSeen = true;
    flowScreens.forEach(function (s) { s.classList.add('play'); });
  }

  // ---------- Scroll: progreso, encabezado, inclinación del dashboard y pasos ----------
  var nav = $('#nav');
  var bar = $('.progress span');
  var tilt = $('#tilt');
  var ticking = false;

  function onScroll() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset;
    var vh = window.innerHeight;
    var h = root.scrollHeight - vh;

    bar.style.setProperty('--p', h > 0 ? (y / h).toFixed(4) : 0);
    nav.classList.toggle('is-scrolled', y > 12);

    if (tilt && !reduce) {
      var r = stage.getBoundingClientRect();
      var t = clamp(1 - (r.top - vh * 0.12) / (vh * 0.55), 0, 1);
      tilt.style.setProperty('--tilt', (16 * (1 - t)).toFixed(2) + 'deg');
      tilt.style.setProperty('--sc', (0.93 + 0.07 * t).toFixed(4));
      // Ya derecho: sin transformación, para que el dashboard se vea nítido
      tilt.classList.toggle('is-flat', t > 0.995);
    }

    if (steps.length) {
      var mid = vh * 0.55, best = 0, bestD = Infinity;
      steps.forEach(function (s, i) {
        var b = s.getBoundingClientRect();
        var d = Math.abs(b.top + Math.min(b.height, 160) / 2 - mid);
        if (d < bestD) { bestD = d; best = i; }
      });
      if (best !== current) setStep(best);
      var lr = stepsList.getBoundingClientRect();
      stepsList.style.setProperty('--fp', clamp((mid - lr.top - 28) / (lr.height - 56), 0, 1).toFixed(4));
    }
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  // ---------- Recorrido por módulos: pestañas que avanzan solas ----------
  var tour = $('#tour');
  if (tour) {
    var tabs = $$('[role="tab"]', tour);
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var tabList = $('.tour__tabs', tour);
    var tourIdx = 0, tourSeen = false;
    panels.forEach(function (p, i) { p.hidden = false; p.setAttribute('aria-hidden', String(i !== 0)); });

    function selectTab(i, focus) {
      tourIdx = (i + tabs.length) % tabs.length;
      tabs.forEach(function (t, k) {
        var on = k === tourIdx;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[k].classList.toggle('is-on', on);
        panels[k].setAttribute('aria-hidden', String(!on));
      });
      var tab = tabs[tourIdx];
      if (focus) tab.focus({ preventScroll: true });
      // En móvil las pestañas se desplazan de lado: centrar la activa sin mover la página
      if (tabList.scrollWidth > tabList.clientWidth) {
        tabList.scrollTo({ left: tab.offsetLeft - (tabList.clientWidth - tab.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
      }
      if (tourSeen) play(panels[tourIdx]);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { selectTab(i); });
      t.addEventListener('keydown', function (e) {
        var k = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (!k) return;
        e.preventDefault();
        selectTab(i + k, true);
      });
      // La barra de la pestaña activa marca el tiempo; al llenarse pasa a la siguiente
      $('.tour__bar', t).addEventListener('animationend', function (e) {
        if (e.animationName === 'tourBar' && i === tourIdx) selectTab(i + 1);
      });
    });
    tour.addEventListener('pointerenter', function () { tour.classList.add('is-paused'); });
    tour.addEventListener('pointerleave', function () { tour.classList.remove('is-paused'); });
    tour.addEventListener('focusin', function () { tour.classList.add('is-paused'); });
    tour.addEventListener('focusout', function () { tour.classList.remove('is-paused'); });

    if (hasIO) {
      new IntersectionObserver(function (entries) {
        var vis = entries[0].isIntersecting;
        if (vis && !tourSeen) { tourSeen = true; play(panels[tourIdx]); }
        tour.classList.toggle('is-running', vis && !reduce);
      }, { threshold: 0.3 }).observe(tour);
    } else {
      tourSeen = true;
      panels.forEach(function (p) { p.classList.add('play'); });
    }
  }

  // ---------- Calculadora de horas de revisión ----------
  var calc = $('#calc');
  if (calc) {
    var fmtH = function (n) { return fmt(Math.round(n)); };
    var lastSave = null;
    var updateCalc = function () {
      var v = {};
      $$('input[type="range"]', calc).forEach(function (r) {
        v[r.name] = +r.value;
        r.style.setProperty('--v', ((r.value - r.min) / (r.max - r.min) * 100) + '%');
        var out = $('output[data-for="' + r.name + '"]', calc);
        if (out) out.textContent = r.name === 'ia' ? r.value + ' %' : fmt(+r.value);
      });
      var now = v.prov * v.docs * v.min / 60;
      var save = now * v.ia / 100;
      $('#c-now').textContent = fmtH(now);
      $('#c-gp').textContent = fmtH(now - save);
      $('#c-save').textContent = fmtH(save);
      $('#c-year').textContent = fmtH(save * 12);
      if (lastSave !== null && Math.round(save) !== lastSave) {
        var big = $('.calc__big', calc);
        big.classList.remove('bump'); void big.offsetWidth; big.classList.add('bump');
      }
      lastSave = Math.round(save);
    };
    calc.addEventListener('input', updateCalc);
    updateCalc();
  }

  // ---------- Preguntas frecuentes: una abierta a la vez ----------
  var faqItems = $$('.faq__item');
  faqItems.forEach(function (item) {
    var btn = $('button', item);
    btn.addEventListener('click', function () {
      var open = !item.classList.contains('is-open');
      faqItems.forEach(function (o) {
        var on = o === item && open;
        o.classList.toggle('is-open', on);
        $('button', o).setAttribute('aria-expanded', String(on));
      });
    });
  });

  // ---------- Enlace activo del menú (con fondo que se desliza) ----------
  var links = $$('.nav__links a');
  var linksBox = $('.nav__links');
  var pill = document.createElement('span');
  pill.className = 'nav__pill';
  pill.setAttribute('aria-hidden', 'true');
  if (linksBox) linksBox.appendChild(pill);
  function movePill(a) {
    if (!a) { pill.style.opacity = 0; return; }
    pill.style.width = a.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + a.offsetLeft + 'px)';
    pill.style.opacity = 1;
  }
  if (hasIO) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var id = '#' + e.target.id;
        var link = null;
        links.forEach(function (a) {
          var on = a.getAttribute('href') === id;
          if (on) link = a;
          if (e.isIntersecting) a.classList.toggle('is-active', on);
        });
        if (e.isIntersecting) movePill(link);
        else if (link && link.classList.contains('is-active')) { link.classList.remove('is-active'); movePill(null); }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (a) {
      var sec = document.querySelector(a.getAttribute('href'));
      if (sec) so.observe(sec);
    });
  }

  // ---------- Menú móvil ----------
  var burger = $('.nav__burger');
  var mobile = $('#menu-movil');
  function closeMenu() { mobile.hidden = true; burger.setAttribute('aria-expanded', 'false'); }
  burger.addEventListener('click', function () {
    var open = mobile.hidden;
    mobile.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    if (open) nav.classList.add('is-scrolled');
  });
  mobile.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });

  // ---------- QR decorativos (patrón fijo por texto) ----------
  function qrSvg(seed) {
    var n = 25, h = 2166136261, cells = '';
    for (var c = 0; c < seed.length; c++) { h ^= seed.charCodeAt(c); h = Math.imul(h, 16777619); }
    function rnd() { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; }
    function finder(x, y) {
      return '<rect x="' + x + '" y="' + y + '" width="7" height="7" rx="1.4"/>' +
        '<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" rx=".8" fill="#fff"/>' +
        '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" rx=".5"/>';
    }
    function inFinder(x, y) { return (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9); }
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      if (!inFinder(x, y) && rnd() > 0.52) cells += 'M' + x + ' ' + y + 'h1v1h-1z';
    }
    return '<svg viewBox="0 0 ' + n + ' ' + n + '" fill="#0F172A" shape-rendering="crispEdges" aria-hidden="true">' +
      '<path d="' + cells + '"/>' + finder(0, 0) + finder(n - 7, 0) + finder(0, n - 7) + '</svg>';
  }
  $$('[data-qr]').forEach(function (el) { el.innerHTML = qrSvg(el.getAttribute('data-qr')); });

  // ---------- Botones «Pruébalo gratis» → Try Me GP ----------
  $$('[data-tryme]').forEach(function (a) { a.href = MYPER_GP.TRY_ME_URL; });

  // ---------- Formulario de demo ----------
  // 1) Guarda en el ERP (WebRegistro/Guardar), como la landing de SSOMA.
  // 2) Guarda una copia en Supabase (one.contacto_registrar). Si Supabase falla, la persona no lo nota;
  //    si el ERP falla, la copia igual se guarda, marcada, para no perder el contacto.
  function postJson(url, body, headers, ms) {
    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ms) : null;
    var h = { 'Content-Type': 'application/json' };
    for (var k in headers) h[k] = headers[k];
    return fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body), signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        if (timer) clearTimeout(timer);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text().then(function (t) { try { return JSON.parse(t); } catch (e) { return t; } });
      }, function (e) { if (timer) clearTimeout(timer); throw e; });
  }
  // El ERP puede devolver el id del lead como número o dentro de un objeto.
  function idDelErp(r) {
    if (typeof r === 'number' && r > 0 && r % 1 === 0) return r;
    if (r && typeof r === 'object') {
      for (var k in r) {
        var v = r[k];
        if (/lead|^id$/i.test(k) && typeof v === 'number' && v > 0 && v % 1 === 0) return v;
        if (v && typeof v === 'object' && /data|result|objeto/i.test(k)) { var n = idDelErp(v); if (n) return n; }
      }
    }
    return null;
  }
  function copiarLead(datos) {
    return postJson(MYPER_GP.SUPABASE_URL + '/rest/v1/rpc/contacto_registrar', { p: datos }, {
      apikey: MYPER_GP.SUPABASE_KEY,
      Authorization: 'Bearer ' + MYPER_GP.SUPABASE_KEY,
      'Content-Profile': 'one'
    }, 15000).then(function (r) { return !!(r && r.ok); }, function (e) {
      if (window.console) console.warn('No se pudo guardar la copia del contacto en Supabase:', e);
      return false;
    });
  }

  var form = $('#form-demo');
  var sending = false;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    var ok = true;
    ['nombre', 'empresa', 'correo', 'telefono'].forEach(function (name) {
      var f = form.elements[name];
      var bad = !f.value.trim() || (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()));
      f.classList.remove('bad');
      if (bad) { void f.offsetWidth; f.classList.add('bad'); ok = false; }
    });
    var priv = form.elements.privacidad;
    priv.parentNode.classList.toggle('bad', !priv.checked);
    if (!priv.checked) ok = false;
    var err = $('.form__err', form);
    err.textContent = 'Completa tu nombre, empresa, un correo válido y tu teléfono, y acepta la política de privacidad.';
    err.hidden = ok;
    if (!ok) return;

    var v = function (n) { return form.elements[n].value.trim(); };
    var prov = parseInt(form.elements.proveedores.value, 10) || null;
    var provTxt = form.elements.proveedores.options[form.elements.proveedores.selectedIndex].text;
    var erp = {
      coD_USUAR_REGIS: 'MYPER',
      noM_LEADS: v('nombre'),
      noM_EMPRE: v('empresa'),
      noM_CARGO: '',
      nuM_TELEF: v('telefono'),
      noM_DIREC_EMAIL: v('correo'),
      nuM_TRABA: null,
      // El ERP no tiene campo de proveedores: va en el mensaje para que no se pierda.
      deS_MENSA: 'N.º de proveedores: ' + provTxt,
      noM_CAMPA: MYPER_GP.CAMPANA,
      noM_PRODU: MYPER_GP.PRODUCTO
    };
    var copia = function (erpOk, erpId) {
      return copiarLead({
        nombre: erp.noM_LEADS, empresa: erp.noM_EMPRE, cargo: '', correo: erp.noM_DIREC_EMAIL,
        telefono: erp.nuM_TELEF, proveedores: prov, mensaje: '',
        campana: MYPER_GP.CAMPANA, producto: MYPER_GP.PRODUCTO, erp_ok: erpOk, erp_id: erpId
      });
    };

    var btn = $('button[type="submit"]', form);
    sending = true;
    btn.disabled = true;
    postJson(MYPER_GP.ERP_URL + 'WebRegistro/Guardar', erp, {}, 100000)
      .then(function (r) {
        return copia(true, idDelErp(r)).then(function () {
          $('.form__fields', form).hidden = true;
          $('.form__ok', form).hidden = false;
          form.reset();
        });
      }, function (e) {
        if (window.console) console.error('Error al enviar el formulario:', e);
        return copia(false, null).then(function () {
          err.textContent = 'Ocurrió un error. Revisa tu conexión e inténtalo nuevamente en unos minutos.';
          err.hidden = false;
        });
      })
      .then(function () { sending = false; btn.disabled = false; });
  });

  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
