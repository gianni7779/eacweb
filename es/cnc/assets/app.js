/* EAC AlphaPilot - comportamento del sito (index.html e privacy.html) */
(function () {
  'use strict';
  var doc = document.documentElement;
  var calma = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var anno = $('#year');
  if (anno) anno.textContent = new Date().getFullYear();

  // barra in alto, barra di avanzamento, torna su
  var top = $('#top'), prog = $('#progress'), su = $('#toTop');
  function scorri() {
    var y = window.scrollY || 0, h = doc.scrollHeight - innerHeight;
    if (top) top.classList.toggle('scrolled', y > 10);
    if (prog) prog.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
    if (su) su.classList.toggle('show', y > 900);
  }
  addEventListener('scroll', scorri, { passive: true });
  scorri();

  // menu del telefono
  var burger = $('#burger'), links = $('#links');
  function chiudiMenu() { doc.classList.remove('menu-open'); if (burger) { burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Abrir el menú'); } }
  if (burger && links) {
    burger.addEventListener('click', function () {
      var aperto = doc.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', aperto ? 'true' : 'false');
      burger.setAttribute('aria-label', aperto ? 'Cerrar el menú' : 'Abrir el menú');
    });
    $$('a', links).forEach(function (a) { a.addEventListener('click', chiudiMenu); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') chiudiMenu(); });
  }

  // sezione attiva nel menu
  var voci = $$('.links a[href^="#"]:not(.btn)');
  if ('IntersectionObserver' in window && voci.length) {
    var oss = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        voci.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    voci.forEach(function (a) { var s = $(a.getAttribute('href')); if (s) oss.observe(s); });
  }

  // comparsa allo scorrimento
  var daMostrare = $$('.reveal, .compare');
  if ('IntersectionObserver' in window && !calma) {
    var rv = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    daMostrare.forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 70 + 'ms'; rv.observe(el); });
  } else {
    daMostrare.forEach(function (el) { el.classList.add('in'); });
  }

  // registro animato nella finestra dell'hero
  var log = $('#log');
  var righe = [
    'Leyendo STEP… pieza 2725 × 447 × 40 mm',
    'Comparando ARD con STEP: contorno correcto, sin reflejar',
    '51 cajeras cerradas a 4 profundidades (-10 -20 -30 -35)',
    '15 agujeros pasantes, 3 ranuras, pasadores como islas',
    'Reverso: 2 cajeras R15 · pieza volteada de derecha a izquierda',
    '12 agujeros laterales → ficha _FORI_LATERALI.pdf',
    'Fresas: D20 · D16 · D12 · D10 repasos R5 · D6',
    '436 trayectorias creadas, ninguna fresa supera su alcance',
    'Simulación del tablero: sin muescas',
    '<i class="ok">✓</i> Part3_08.xxl generado para la máquina SCM + tarjeta de trabajo'
  ];
  if (log && !calma) {
    var i = 1;
    setInterval(function () {
      var p = document.createElement('p');
      p.innerHTML = '<span>›</span>' + righe[i % righe.length];
      log.appendChild(p);
      while (log.children.length > 4) log.removeChild(log.firstChild);
      i++;
    }, 1500);
  }

  // schede del caso reale
  var schede = $$('.tabs [role=tab]');
  function apri(t) {
    schede.forEach(function (b) {
      var sel = b === t;
      b.setAttribute('aria-selected', sel ? 'true' : 'false');
      b.tabIndex = sel ? 0 : -1;
      $('#' + b.getAttribute('aria-controls')).hidden = !sel;
    });
  }
  schede.forEach(function (b, k) {
    b.addEventListener('click', function () { apri(b); });
    b.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var n = schede[(k + (e.key === 'ArrowRight' ? 1 : schede.length - 1)) % schede.length];
      apri(n); n.focus();
    });
  });

  // calcolatore del risparmio
  var rn = $('#r-n'), rh = $('#r-h'), rc = $('#r-c');
  // punto delle migliaia anche sotto 10.000 (toLocaleString scrive 2250, non 2.250)
  var mig = function (v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var euro = function (v) { return mig(v) + ' €'; };
  function riempi(r) { r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); }
  function calcola() {
    var n = +rn.value, h = +rh.value, c = +rc.value;
    var ore = n * Math.max(h - 0.5, 0);
    $('#o-n').textContent = n; $('#o-h').textContent = h; $('#o-c').textContent = c;
    $('#c-ore').textContent = mig(ore);
    $('#c-mese').textContent = euro(ore * c);
    $('#c-anno').textContent = euro(ore * c * 12);
    [rn, rh, rc].forEach(riempi);
  }
  if (rn && rh && rc) { [rn, rh, rc].forEach(function (r) { r.addEventListener('input', calcola); }); calcola(); }

  // i pulsanti dei prezzi scelgono la voce nel modulo
  var tipo = $('#tipo');
  $$('[data-tipo]').forEach(function (a) {
    a.addEventListener('click', function () { if (tipo) tipo.value = a.getAttribute('data-tipo'); });
  });

  // Il modulo spedisce dal server tramite invia.php.
  var form = $('#form'), msg = $('#form-msg');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var manca = false;
      $$('[required]', form).forEach(function (c) {
        var vuoto = c.type === 'checkbox' ? !c.checked : !c.value.trim() || (c.type === 'email' && !/^\S+@\S+\.\S+$/.test(c.value));
        c.classList.toggle('bad', vuoto);
        if (vuoto) manca = true;
      });
      if (manca) { msg.className = 'form-msg err'; msg.textContent = 'Completa los campos marcados con * (correo válido y privacidad).'; return; }
      var dati = new FormData(form), btn = $('button[type=submit]', form);
      btn.disabled = true; msg.className = 'form-msg'; msg.textContent = 'Enviando…';
      function errore() {
        msg.className = 'form-msg err';
        msg.textContent = 'No se pudo enviar. Inténtalo de nuevo, escribe a info@eactechnologies.it o llama al 339 174 9658.';
      }
      fetch(form.action, { method: 'POST', body: dati, headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.ok ? r.json() : { ok: false }; })
        .then(function (j) {
          if (j && j.ok) { form.reset(); msg.className = 'form-msg ok'; msg.textContent = '¡Solicitud enviada! Te responderemos pronto.'; }
          else errore();
        })
        .catch(errore)
        .then(function () { btn.disabled = false; });
    });
    $$('input, textarea', form).forEach(function (c) { c.addEventListener('input', function () { c.classList.remove('bad'); }); });
  }
})();
