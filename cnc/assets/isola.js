/* EAC CNC - isola cucina in 3D: gira, si apre, si costruisce fase per fase.
   Un solo disegno 3D per la pagina: si sposta fra l'apertura e la sezione «Un prodotto, 143 pezzi». */
(function () {
  'use strict';
  var posti = Array.prototype.slice.call(document.querySelectorAll('[data-isola]'));
  if (!posti.length) return;
  var qui = (document.currentScript && document.currentScript.src || 'assets/isola.js').replace(/isola\.js.*$/, '');
  var calma = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // altre lingue: le parole si traducono, le misure restano
  var lingua = (document.documentElement.lang || 'it').slice(0, 2), D = {};
  function L(x) { if (D[x]) return D[x]; var m = /^(.*?)( (?:Ø|M?\d).*)$/.exec(x); return m && D[m[1]] ? D[m[1]] + m[2] : x; }
  function kgt(t) { return lingua === 'en' ? t.replace(/(\d),(\d)/g, '$1.$2') : t; }

  // fasi di lavoro raccolte in passi: numeri delle fasi, titolo, macchina, testo
  var PASSI = [
    { f: [30, 40, 50], t: 'Telaio in acciaio', m: 'Laser, piega e saldatura', x: 'Le piastre escono dal laser, le staffe dalla piegatrice e i tubi dalla segatrice. Poi si salda tutto in squadro.' },
    { f: [70], t: 'Moduli in rovere', m: 'Pantografo CNC', x: 'Fianchi, fondi e traverse: fori per i ripiani, cave per le guide e fori per le staffe, con il programma scritto da AlphaPilot.' },
    { f: [80], t: 'Frontali cannettati', m: 'Centro di lavoro a 5 assi', x: 'Le cannette si fresano in passate parallele. Il programma si guarda in 3D prima di tagliare.' },
    { f: [60], t: 'Gambe e pomelli', m: 'Tornio CNC', x: 'Le gambe in massello e i pomelli in ottone. Il contapezzi arriva dal tornio.' },
    { f: [100], t: 'Cassetti e ripiani', m: 'Banco di montaggio', x: 'Sponde, fondi e guide. L’operatore apre il disegno e il 3D dalla sua postazione.' },
    { f: [90], t: 'Top e fianco in marmo', m: 'Fresa a ponte', x: 'Taglio, foro del lavello, foro del piano a induzione e lucidatura dei bordi.' },
    { f: [120, 170], t: 'Lavello, luci e collaudo', m: 'Montaggio finale', x: 'Vasca, piano a induzione, LED e piedini. Poi controllo qualità e spedizione.' }
  ];

  function carica(nomi, fatto) {
    var n = nomi.shift(); if (!n) return fatto();
    var s = document.createElement('script'); s.src = qui + n; s.onload = function () { carica(nomi, fatto); }; s.onerror = function () { document.documentElement.classList.add('senza3d'); }; document.head.appendChild(s);
  }
  function puo3d() { try { var c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
  if (!puo3d()) { document.documentElement.classList.add('senza3d'); return; }

  var partito = false;
  function parti() { if (partito) return; partito = true; carica((lingua === 'it' ? [] : ['isola-lingue.js']).concat(['three170.js', 'isola-dati.js', 'isola-scena.js']), avvia); }
  // il 3D si carica dopo la pagina, quando serve
  var io = new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { io.disconnect(); (window.requestIdleCallback || setTimeout)(parti, { timeout: 900 }); } }, { rootMargin: '300px' });
  function quando() { posti.forEach(function (p) { io.observe(p); }); }
  if (document.readyState === 'complete') quando(); else addEventListener('load', quando);

  function avvia() {
    D = (window.EAC_ISOLA_LINGUE || {})[lingua] || {};
    var T = window.THREE, ren;
    try { ren = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { document.documentElement.classList.add('senza3d'); return; }
    var tela = ren.domElement, tel = innerWidth < 760; tela.className = 'tela3d'; tela.setAttribute('aria-hidden', 'true');
    ren.outputColorSpace = T.SRGBColorSpace; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
    var sc = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 50, 40000); cam.up.set(0, 0, 1);
    var I = window.EacIsolaScena(ren, window.EAC_ISOLA); sc.add(I.gruppo);
    var lu = new T.DirectionalLight(0xfff3e2, 2.1); lu.position.set(-2600, -3600, 5200); lu.castShadow = true; lu.shadow.mapSize.set(tel ? 1024 : 2048, tel ? 1024 : 2048);
    Object.assign(lu.shadow.camera, { left: -3000, right: 3000, top: 3000, bottom: -3000, near: 100, far: 12000 }); lu.shadow.bias = -.0006; lu.shadow.radius = 6; sc.add(lu);
    var pav = new T.Mesh(new T.PlaneGeometry(30000, 30000), new T.ShadowMaterial({ opacity: .45 })); pav.receiveShadow = true; sc.add(pav);

    var passoDi = {}; PASSI.forEach(function (p, i) { p.f.forEach(function (f) { passoDi[f] = i; }); });
    var S = { ang: -.62, el: .30, apri: 0, apriV: 0, passo: -1, luce: -1, gira: !calma, vis: PASSI.map(function () { return 1; }), sel: null, sporco: true, lontano: 1 };
    var attivo = null, giu = null, ultimo = 0, w = 0, h = 0;

    function misura() {
      if (!attivo) return; var r = attivo.getBoundingClientRect(); if (!r.width) return;
      w = Math.round(r.width); h = Math.round(r.height); ren.setPixelRatio(Math.min(devicePixelRatio || 1, tel ? 1.75 : 2)); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); S.sporco = true;
    }
    function metti(dove) { if (attivo === dove) return; if (attivo) attivo.classList.remove('vivo'); attivo = dove; dove.insertBefore(tela, dove.querySelector('.isola-sopra')); dove.classList.add('vivo'); if (!dove.hasAttribute('data-passi')) { if (timer) ferma(); S.scelto = -1; S.gira = !calma; S.meta = null; intera(); }
      else if (!S.costruita && !calma) { S.costruita = true; costruisci(); }
      else intera();
      misura();
    }
    function intera() { tutti(1); S.luce = -1; S.sel = null; if (S.apri) apri(0); colora(); }

    function colora() {
      I.colora(function (p) {
        if (S.sel && p === S.sel) return '#7ff0ff';
        if (S.luce < 0) return null; return passoDi[p.fase] === S.luce ? null : '#707c8c';
      }); S.sporco = true;
    }
    var bers = PASSI.map(function () { return 1; });
    function tutti(v) { bers = PASSI.map(function () { return v; }); }

    // ---- comandi della sezione con i passi
    var pan = document.querySelector('[data-passi]'), lista = document.querySelector('#isola-passi'), info = document.querySelector('#isola-info'), timer = null;
    function kg(v) { return v.toFixed(v < 10 ? 1 : 0).replace('.', ','); }
    function conto(i) { var n = 0, k = 0, tipi = {}; I.pezzi.forEach(function (p) { if (passoDi[p.fase] === i) { n++; k += I.tipi[p.k].kg; tipi[p.k] = 1; } }); return { n: n, kg: k, t: Object.keys(tipi).length }; }
    function scrivi(i) { if (!info) return; var p = PASSI[i], c = conto(i); info.innerHTML = '<span class="ip-m"></span><h3></h3><p></p><dl><div><dt>' + L('Pezzi') + '</dt><dd>' + c.n + '</dd></div><div><dt>' + L('Tipi') + '</dt><dd>' + c.t + '</dd></div><div><dt>' + L('Peso') + '</dt><dd>' + kgt(kg(c.kg)) + ' kg</dd></div></dl>'; info.querySelector('.ip-m').textContent = L(p.m); info.querySelector('h3').textContent = L(p.t); info.querySelector('p').textContent = L(p.x); }
    function scegli(i, zitto) {
      S.scelto = i; S.sel = null; S.luce = S.costruisci ? -1 : i;
      // un passo scelto a mano: si vede l'isola com'è a quel punto, dal davanti, con i pezzi nuovi in evidenza
      if (!S.costruisci) { bers = PASSI.map(function (p, k) { return k <= i ? 1 : 0; }); S.gira = false; var g = Math.PI * 2; S.meta = -.62 + g * Math.round((S.ang + .62) / g); apri(i === 4 ? .6 : 0); }
      if (lista) Array.prototype.forEach.call(lista.children, function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); if (k === i && !zitto && lista.scrollWidth > lista.clientWidth) lista.scrollTo({ left: b.offsetLeft - 20, behavior: 'smooth' }); });
      scrivi(i); colora();
    }
    if (lista) PASSI.forEach(function (p, i) { var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<i>' + (i + 1) + '</i><span></span>'; b.lastChild.textContent = L(p.t); b.addEventListener('click', function () { ferma(); scegli(i); }); lista.appendChild(b); });
    function ferma() { clearInterval(timer); timer = null; S.costruisci = false; }
    Array.prototype.forEach.call(document.querySelectorAll('[data-costruisci]'), function (b) {
      b.disabled = false;
      b.addEventListener('click', function () { if (timer) { ferma(); intera(); } else costruisci(); });
    });
    function costruisci() {
      S.costruisci = true; S.costruita = true; S.gira = !calma; S.meta = null; apri(0); PASSI.forEach(function (p, i) { bers[i] = 0; S.vis[i] = 0; }); var k = 0;
      function uno() { if (k >= PASSI.length) { ferma(); return; } bers[k] = 1; scegli(k); k++; }
      uno(); timer = setInterval(uno, calma ? 900 : 1900);
    }
    function apri(v) { S.apri = v; Array.prototype.forEach.call(document.querySelectorAll('[data-apri]'), function (r) { r.value = Math.round(v * 100); r.style.setProperty('--p', v * 100 + '%'); }); S.sporco = true; }
    Array.prototype.forEach.call(document.querySelectorAll('[data-apri]'), function (r) { r.disabled = false; r.addEventListener('input', function () { S.tocca = true; apri(r.value / 100); }); });
    window.EacIsola = { apri: apri, scegli: scegli, stato: S, pronto: true };

    // ---- mouse e dita: gira; un clic su un pezzo dice cos'è
    tela.style.touchAction = 'pan-y';
    tela.addEventListener('pointerdown', function (e) { giu = { x: e.clientX, y: e.clientY, a: S.ang, e: S.el, m: 0 }; try { tela.setPointerCapture(e.pointerId); } catch (x) { } });
    tela.addEventListener('pointermove', function (e) { if (!giu) return; var dx = e.clientX - giu.x, dy = e.clientY - giu.y; giu.m = Math.max(giu.m, Math.abs(dx) + Math.abs(dy)); if (giu.m < 4) return; S.gira = false; S.meta = null; S.ang = giu.a - dx * .0075; if (e.pointerType === 'mouse') S.el = Math.min(1.35, Math.max(-.12, giu.e + dy * .005)); S.sporco = true; });
    function su(e) { if (giu && giu.m < 5 && e.type === 'pointerup') tocca(e); giu = null; }
    tela.addEventListener('pointerup', su); tela.addEventListener('pointercancel', su);
    var rg = new T.Raycaster(), mo = new T.Vector2();
    function tocca(e) {
      var r = tela.getBoundingClientRect(); mo.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); rg.setFromCamera(mo, cam);
      var ms = Object.keys(I.istanze).map(function (k) { return I.istanze[k]; }), x = rg.intersectObjects(ms, false)[0], et = attivo.querySelector('.isola-pezzo');
      S.sel = x ? I.pezzi[x.object.userData.p[x.instanceId]] : null; colora(); if (!et) return;
      if (!S.sel) { et.hidden = true; return; }
      var t = I.tipi[S.sel.k]; et.hidden = false; et.innerHTML = '<b></b><span></span>'; et.firstChild.textContent = kgt(L(t.n)); et.lastChild.textContent = L(t.mat) + ' · ' + kgt(t.mis + ' · ' + (t.kg < 1 ? String(t.kg).replace('.', ',') : kg(t.kg)) + ' kg');
    }

    // ---- disegno, solo quando si vede e quando qualcosa si muove
    function quadro(t) {
      requestAnimationFrame(quadro); if (!attivo || document.hidden || !S.visto) return;
      var dt = Math.min(.05, (t - ultimo) / 1000 || 0); ultimo = t;
      if (S.gira) { S.ang += dt * .16; S.sporco = true; }
      if (S.meta != null) { var da = S.meta - S.ang; if (Math.abs(da) < .003 || calma) { S.ang = S.meta; S.meta = null; } else S.ang += da * Math.min(1, dt * 4); S.sporco = true; }
      var muove = false, d = S.apri - S.apriV; if (Math.abs(d) > .0006) { S.apriV += calma ? d : d * Math.min(1, dt * 5.5); muove = true; } else S.apriV = S.apri;
      PASSI.forEach(function (p, i) { var q = bers[i] - S.vis[i]; if (Math.abs(q) > .002) { S.vis[i] += calma ? q : Math.sign(q) * Math.min(Math.abs(q), dt / .9); muove = true; } else S.vis[i] = bers[i]; });
      if (muove || S.primo !== true) { I.metti({ apri: S.apriV, visto: function (p) { return S.vis[passoDi[p.fase]]; } }); S.primo = true; S.sporco = true; }
      if (!S.sporco) return; S.sporco = false;
      var stretto = Math.max(1, 1.5 / cam.aspect), D = (4950 + 2850 * S.apriV) * stretto, cz = 420 + 70 * S.apriV, cx = 90, cy = -40 * S.apriV;
      pav.position.z = -8 - 380 * S.apriV;
      cam.position.set(cx + Math.sin(S.ang) * Math.cos(S.el) * D, cy - Math.cos(S.ang) * Math.cos(S.el) * D, cz + Math.sin(S.el) * D); cam.lookAt(cx, cy, cz); ren.render(sc, cam);
    }

    // ---- quale dei due riquadri si vede
    var visti = new Map(), o2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) { visti.set(e.target, e.intersectionRatio); });
      var m = null, v = 0; posti.forEach(function (p) { var x = visti.get(p) || 0; if (x > v) { v = x; m = p; } }); S.visto = v > 0; if (m && (m === attivo || v > .12 || !attivo)) metti(m); S.sporco = true;
    }, { threshold: [0, .02, .13, .3, .6, .9] });
    posti.forEach(function (p) { o2.observe(p); });
    if ('ResizeObserver' in window) { var ro = new ResizeObserver(misura); posti.forEach(function (p) { ro.observe(p); }); } else addEventListener('resize', misura);
    // l'apertura fa vedere da sola l'isola che si apre, una volta
    if (!calma) setTimeout(function () { if (S.tocca || !attivo || attivo.hasAttribute('data-passi')) return; apri(1); setTimeout(function () { if (!S.tocca && !(attivo && attivo.hasAttribute('data-passi'))) apri(0); }, 4200); }, 1800);
    if (pan) scrivi(0);
    document.documentElement.classList.add('con3d'); requestAnimationFrame(quadro);
  }
})();
