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
  function chiudiMenu() { doc.classList.remove('menu-open'); if (burger) { burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Apri il menu'); } }
  if (burger && links) {
    burger.addEventListener('click', function () {
      var aperto = doc.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', aperto ? 'true' : 'false');
      burger.setAttribute('aria-label', aperto ? 'Chiudi il menu' : 'Apri il menu');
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

  // schede: sezioni di Enterprise e pezzi d'esempio di Pro
  $$('[role=tablist]').forEach(function (lista) {
    var schede = $$('[role=tab]', lista);
    function apri(t) {
      schede.forEach(function (b) {
        var sel = b === t, p = $('#' + b.getAttribute('aria-controls'));
        b.setAttribute('aria-selected', sel ? 'true' : 'false'); b.tabIndex = sel ? 0 : -1; if (p) p.hidden = !sel;
      });
      if (lista.scrollWidth > lista.clientWidth) lista.scrollTo({ left: t.offsetLeft - lista.offsetLeft - 20, behavior: calma ? 'auto' : 'smooth' });
      filmati();
    }
    schede.forEach(function (b, k) {
      b.addEventListener('click', function () { apri(b); });
      b.addEventListener('keydown', function (e) {
        var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!d) return;
        e.preventDefault(); var n = schede[(k + d + schede.length) % schede.length]; apri(n); n.focus();
      });
    });
  });

  // filmati brevi: si caricano e partono solo quando si vedono
  var corti = $$('video.clip'), visibili = [];
  function filmati() {
    corti.forEach(function (v) {
      var vede = visibili.indexOf(v) >= 0 && v.offsetParent !== null;
      if (vede && !calma) { if (!v.src) v.src = v.getAttribute('data-src'); var p = v.play(); if (p && p.catch) p.catch(function () { }); }
      else if (!v.paused) v.pause();
    });
  }
  if (calma) corti.forEach(function (v) { v.controls = true; v.src = v.getAttribute('data-src'); });
  if ('IntersectionObserver' in window) {
    var ov = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var i = visibili.indexOf(e.target); if (e.isIntersecting && i < 0) visibili.push(e.target); if (!e.isIntersecting && i >= 0) visibili.splice(i, 1); });
      filmati();
    }, { rootMargin: '80px 0px' });
    corti.forEach(function (v) { ov.observe(v); });
  }

  // immagini ingrandite
  var luce = $('#luce');
  if (luce && luce.showModal) {
    $$('.ingr').forEach(function (b) {
      b.addEventListener('click', function () { var i = $('img', b), g = $('img', luce); g.src = i.currentSrc || i.src; g.alt = i.alt; $('p', luce).textContent = i.alt; luce.showModal(); });
    });
    luce.addEventListener('click', function (e) { if (e.target.tagName !== 'IMG') luce.close(); });
  }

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
      if (manca) { msg.className = 'form-msg err'; msg.textContent = 'Completa i campi segnati con * (email valida e privacy).'; return; }
      var dati = new FormData(form), btn = $('button[type=submit]', form);
      btn.disabled = true; msg.className = 'form-msg'; msg.textContent = 'Invio in corso…';
      function errore() {
        msg.className = 'form-msg err';
        msg.textContent = 'Invio non riuscito. Riprova oppure scrivici a info@eactechnologies.it o chiama il 339 174 9658.';
      }
      fetch(form.action, { method: 'POST', body: dati, headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.ok ? r.json() : { ok: false }; })
        .then(function (j) {
          if (j && j.ok) { form.reset(); msg.className = 'form-msg ok'; msg.textContent = 'Richiesta inviata! Ti rispondiamo al più presto.'; }
          else errore();
        })
        .catch(errore)
        .then(function () { btn.disabled = false; });
    });
    $$('input, textarea', form).forEach(function (c) { c.addEventListener('input', function () { c.classList.remove('bad'); }); });
  }
})();
// sito aperto dal PC con un doppio clic
if (window.location.protocol === 'file:') Array.prototype.forEach.call(document.querySelectorAll('a[href]'), function (a) {
  var h = a.getAttribute('href');
  if (!/^[a-z]+:/i.test(h) && /\/(#.*)?$/.test(h)) a.setAttribute('href', h.replace(/\/(#.*)?$/, '/index.html$1'));
});
