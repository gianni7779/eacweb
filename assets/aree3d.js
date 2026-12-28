/* EAC - modelli 3D delle pagine Tank e Isolanti: quello che gira accanto al titolo e quello da montare.
   Va caricato dopo orion3d.js, che contiene tela, luci e trascinamento.
   Script classico: funziona anche aprendo il sito dal PC con un doppio clic. */
(function () {
  'use strict';
  var fermo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches, X = window.EAC_GIRO, T, D, pronte;
  function liscia(x) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }

  function dec(s, C) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new C(u.buffer); }
  function caso(n) { return function () { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; }; }
  function legno(base, scuro, forte) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 512; var g = c.getContext('2d'), r = caso(91), i, y; g.fillStyle = base; g.fillRect(0, 0, 256, 512);
    for (i = 0; i < 150; i++) { var x = r() * 256, a = 2 + r() * 6, f = r() * 6.28; g.strokeStyle = scuro; g.globalAlpha = (.05 + r() * .16) * forte; g.lineWidth = .4 + r() * 2; g.beginPath(); for (y = -20; y <= 540; y += 26) g.lineTo(x + Math.sin(y / 512 * 6.283 + f) * a * .5, y); g.stroke(); }
    g.globalAlpha = 1; var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
  }
  function ambiente(ren) {
    var s = new T.Scene(), p = new T.PMREMGenerator(ren); s.background = new T.Color(0x16202c);
    function l(x, y, z, w, h, c, k) { var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
    l(0, 0, 9, 10, 10, 0xffffff, 2.5); l(-9, -5, 4, 5, 8, 0xfff2e4, 2.8); l(9, -5, 3, 3.5, 8, 0xb6dcff, 2.4); l(0, 10, 3, 12, 4, 0x9fd4ff, 1.6); l(3, -10, 1.5, 8, 2, 0xffffff, 1.1);
    var t = p.fromScene(s, .03).texture; p.dispose(); return t;
  }
  function materiali(env) {
    function m(o) { return new T.MeshStandardMaterial(Object.assign({ envMap: env, roughness: .5, metalness: 0 }, o)); }
    return {
      'Lamiera verniciata': m({ color: 0xb6c5d3, metalness: .2, roughness: .38, envMapIntensity: .95 }), 'Verniciato blu': m({ color: 0x23507f, metalness: .2, roughness: .36 }), 'Acciaio zincato': m({ color: 0xc4ccd3, metalness: .95, roughness: .3 }),
      'Gomma': m({ color: 0x14181d, roughness: .7 }), 'Acciaio scuro': m({ color: 0x5b6875, metalness: .6, roughness: .4 }), 'Luce EAC': m({ color: 0x9fe9ff, emissive: 0x9fe9ff, emissiveIntensity: .75, roughness: .4 }),
      'Vetro spia': m({ color: 0x0a1420, roughness: .08 }), 'Ottone': m({ color: 0xd3a553, metalness: 1, roughness: .28 }),
      'Cartogeno': m({ map: legno('#d8c49b', '#a98d5c', .8), roughness: .78, envMapIntensity: .55 }), 'Cartogeno sagomato': m({ map: legno('#c9b184', '#93764a', .8), roughness: .76, envMapIntensity: .55 }),
      'Legno lamellare densificato': m({ map: legno('#8a5f39', '#3f2814', 2.1), roughness: .5, envMapIntensity: .7 }), 'Vetroresina': m({ color: 0xe4ebe6, roughness: .4 })
    };
  }
  /* i pezzi arrivano compressi e servono a tutti e due i modelli della pagina: si aprono una volta sola */
  function forme() {
    if (pronte) return pronte; var i;
    return (pronte = D.tipi.map(function (t) {
      var q = dec(t.v, Uint16Array), no = dec(t.q, Int8Array), pos = new Float32Array(q.length), nor = new Float32Array(q.length), n = q.length / 3, uv = new Float32Array(n * 2), max = [0, 0, 0];
      for (i = 0; i < q.length; i++) { pos[i] = (q[i] * t.s + t.o[i % 3]) * .001; nor[i] = no[i] / 127; if (q[i] > max[i % 3]) max[i % 3] = q[i]; }
      var lungo = max[0] >= max[1] && max[0] >= max[2] ? 0 : max[1] >= max[2] ? 1 : 2;
      for (i = 0; i < n; i++) {
        var a = Math.abs(nor[i * 3]), b = Math.abs(nor[i * 3 + 1]), c = Math.abs(nor[i * 3 + 2]), x = a > b && a > c ? 0 : b > c ? 1 : 2, o = [0, 1, 2].filter(function (z) { return z !== x; }), u = o[0], w = o[1];
        if (u === lungo) { u = o[1]; w = o[0]; } uv[i * 2] = pos[i * 3 + u] * 2.6 + .13; uv[i * 2 + 1] = pos[i * 3 + w] * 1.3;
      }
      var G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('normal', new T.BufferAttribute(nor, 3)); G.setAttribute('uv', new T.BufferAttribute(uv, 2)); G.setIndex(new T.BufferAttribute(dec(t.i, Uint16Array), 1));
      return { g: G, mat: t.mat };
    }));
  }

  /* ---------- accanto al titolo: il modello intero sulla pedana ---------- */
  function eroe(box) {
    var V = JSON.parse(box.dataset.vista), S = {}, stato = { ang: V.ang, meta: V.ang, el: V.el, metaEl: V.el, vel: 0, auto: 0 }, note = [].slice.call(box.querySelectorAll('.nota')), W = 0, H = 0, inizio = 0;
    function avvia() {
      T = window.THREE; D = window.EAC_3D; X.inizia(); note.forEach(function (n) { n.style.animation = 'none'; n.style.opacity = 0; n.style.left = n.style.top = '0'; });
      var t = S.t = X.tela(box, { fov: 25, ombra: V.r * 1.28, sole: V.sole, luce: V.luce, lontano: 20, scarto: .02, misura: function (c, w, h) { W = w; H = h; note.forEach(function (n) { n.largo = n.offsetWidth; }); } });
      var M = materiali(X.ambiente(t.ren, V.env)), piatto = new T.Group(), base = X.pedana(new T.Color(V.acc)), o = X.ombra(V.piede[0], V.piede[1], .9), conta = {}, posto = {}, q = new T.Vector3(), z = new T.Matrix4(), maglie; t.visto = S.visto; M['Cartogeno'].color.set(0xffe6bf); M['Cartogeno sagomato'].color.set(0xffe2b8); M['Acciaio scuro'].color.set(0x93a1af); M['Acciaio scuro'].metalness = .3;
      D.pezzi.forEach(function (p) { conta[p[0]] = (conta[p[0]] || 0) + 1; });
      maglie = forme().map(function (f, k) { var m = new T.InstancedMesh(f.g, M[f.mat] || M['Acciaio scuro'], conta[k]); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; piatto.add(m); return m; });
      D.pezzi.forEach(function (p) { var r = p[2], x = p[3], j = posto[p[0]] = (posto[p[0]] || 0) + 1; maglie[p[0]].setMatrixAt(j - 1, z.set(r[0], r[1], r[2], x[0] * .001, r[3], r[4], r[5], x[1] * .001, r[6], r[7], r[8], x[2] * .001, 0, 0, 0, 1)); });
      base.scale.setScalar(V.r / .4); o.position.set(V.piede[2], V.piede[3], .004); maglie.forEach(function (m) { m.position.set(-V.piede[2], -V.piede[3], V.su || 0); }); o.position.set(0, 0, .004); piatto.add(base, o); t.scena.add(piatto);
      t.sole.position.set(-2.4, -5.2, 7.4); t.sole.target.position.set(0, 0, V.z); X.trascina(box, stato, [-.02, .75]);
      t.passo = function (dt) {
        inizio += dt; stato.passo(dt, fermo || stato.fermo || inizio < 1.6 ? 0 : .3); piatto.rotation.z = stato.ang; var d = V.d * Math.max(1, V.formato / t.cam.aspect), e = stato.el; t.cam.position.set(0, -Math.cos(e) * d, V.z + Math.sin(e) * d); t.cam.lookAt(0, 0, V.z); t.cam.updateMatrixWorld(); piatto.updateMatrixWorld();
        /* ogni etichetta sta sull'estremo di destra del suo pezzo e sparisce mentre passa dall'uno all'altro */
        note.forEach(function (n, i) {
          var P = V.punti[i], x = -9, y = 0, a, k; P.forEach(function (c) { q.set(c[0] - V.piede[2], c[1] - V.piede[3], c[2] + (V.su || 0)).applyMatrix4(piatto.matrixWorld).project(t.cam); if (q.x > x) { x = q.x; y = q.y; } });
          k = Math.abs(P[0][0] - P[1][0]) * .5 / V.r; a = liscia((x / k * V.passo_x - .34) / .3); x = Math.min((x + 1) / 2 * W, W - n.largo + 4); y = (1 - y) / 2 * H; n.style.opacity = (a * Math.min(1, inizio / .5 + (fermo ? 1 : 0))).toFixed(3); n.style.translate = (x - 5).toFixed(2) + 'px calc(' + y.toFixed(2) + 'px - 50%)';
        });
      };
      if (box.dataset.foto) stato.fermo = true;
      return t.parti();
    }
    window.EAC_GIRO_STATO = function () { return { ang: stato.ang, meta: stato.meta, vel: stato.vel, note: note.map(function (n) { return n.style.translate + ' ' + n.style.opacity; }) }; };
    X.osserva(box, function () { X.script(box.dataset.three).then(function () { return X.script(box.dataset.dati); }).then(avvia).catch(function (e) { box.classList.add('senza'); note.forEach(function (n) { n.style.cssText = n.dataset.fisso; }); if (window.console) console.warn('3D non disponibile', e); }); }, S);
  }

  /* ---------- modello 3D a pezzi ---------- */
  function modello(sez) {
    var box = sez.querySelector('.v3d'), info = sez.querySelector('.v3d-info'), V = JSON.parse(box.dataset.vista), testi = window.EAC_3D_TESTI || {}, avviato = false;
    var bottoni = [].slice.call(sez.querySelectorAll('[data-fase]')), azioni = [].slice.call(sez.querySelectorAll('[data-fai]')), nFasi = bottoni.length;
    var ren, scena, cam, gruppo, luce, istanze = [], pezzi = [], ambra, scelto = -1, visto = false, corre = false, sporco = true, ultimo = 0;
    var ang = V.ang === undefined ? -.62 : V.ang, el = .3, st = { fase: nFasi, apri: 0, vApri: 0, luceFase: 0, suona: false, prossimo: 0, gira: !fermo, vel: 0, tempo: 0 }, tocco = null;

    function tr(s) { return testi[s] || s; }
    function costruisci() {
      var env = ambiente(ren), M = materiali(env), conta = {}; D.pezzi.forEach(function (p) { conta[p[0]] = (conta[p[0]] || 0) + 1; });
      gruppo = new T.Group(); scena.add(gruppo);
      forme().forEach(function (f, k) {
        var m = new T.InstancedMesh(f.g, M[f.mat] || M['Acciaio scuro'], conta[k]); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.p = []; istanze.push(m); gruppo.add(m);
      });
      var perFase = {}, posto = {};
      D.pezzi.forEach(function (p) { perFase[p[1]] = (perFase[p[1]] || 0) + 1; });
      D.pezzi.forEach(function (p, n) {
        var r = p[2], x = p[3], m = istanze[p[0]], j = posto[p[1]] = (posto[p[1]] || 0) + 1;
        pezzi.push({ t: p[0], f: p[1], m: m, i: m.userData.p.length, base: new T.Matrix4().set(r[0], r[1], r[2], x[0] * .001, r[3], r[4], r[5], x[1] * .001, r[6], r[7], r[8], x[2] * .001, 0, 0, 0, 1), via: [p[4][0] * .001, p[4][1] * .001, p[4][2] * .001], rit: p[5], coda: j / perFase[p[1]] * .55, vis: 1, att: 0 }); m.userData.p.push(n);
      });
      ambra = new T.Color(V.acc || '#7fdcff');
    }
    var tmp, zero;
    function metti() {
      var e = st.apri;
      pezzi.forEach(function (p) {
        var a = liscia((e - p.rit) / Math.max(.2, 1 - p.rit)), v = liscia(p.vis), k = a + (1 - v) * .32; tmp.copy(p.base);
        tmp.elements[12] += p.via[0] * k; tmp.elements[13] += p.via[1] * k; tmp.elements[14] += p.via[2] * k; if (p.vis <= 0) tmp.multiply(zero);
        p.m.setMatrixAt(p.i, tmp);
      });
      istanze.forEach(function (m) { m.instanceMatrix.needsUpdate = true; m.boundingSphere = null; });
    }
    var bianco, scuro;
    function colora() {
      pezzi.forEach(function (p, n) {
        var c = bianco; if (scelto >= 0) c = p.t === pezzi[scelto].t ? ambra : scuro; else if (st.luceFase && p.f === st.luceFase) c = ambra; else if (st.luceFase) c = scuro;
        p.m.setColorAt(p.i, c);
      });
      istanze.forEach(function (m) { if (m.instanceColor) m.instanceColor.needsUpdate = true; }); sporco = true;
    }
    function dici(t, s) { if (!info) return; info.innerHTML = ''; var b = document.createElement('b'), k = document.createElement('span'); b.textContent = t; k.textContent = s || ''; info.appendChild(b); info.appendChild(k); }
    function bottone() {
      bottoni.forEach(function (b) { var f = +b.dataset.fase; b.classList.toggle('on', st.luceFase === f); b.classList.toggle('fatto', f <= st.fase && st.fase < nFasi || st.luceFase > f); b.setAttribute('aria-pressed', String(st.luceFase === f)); });
      azioni.forEach(function (b) { if (b.dataset.fai === 'apri') b.setAttribute('aria-pressed', String(st.vApri === 1)); if (b.dataset.fai === 'monta') b.classList.toggle('on', st.suona); });
    }
    function vai(f, suona) {
      st.suona = !!suona; st.fase = f; st.luceFase = f; st.vApri = 0; scelto = -1; st.tempo = 0; var ora = performance.now();
      pezzi.forEach(function (p) { p.att = p.f === f ? p.coda : 0; if (p.f === f && p.vis > 0 && !fermo) p.vis = 0; });
      st.prossimo = ora + 1900; var b = bottoni[f - 1]; if (b) dici(b.querySelector('b').textContent, b.querySelector('small') ? b.querySelector('small').textContent : ''); colora(); bottone(); sveglia();
    }
    function intero() { st.suona = false; st.fase = nFasi; st.luceFase = 0; scelto = -1; pezzi.forEach(function (p) { p.att = 0; }); dici(box.dataset.titolo, box.dataset.aiuto); colora(); bottone(); sveglia(); }
    function fai(c) {
      if (c === 'apri') { var a = st.vApri ? 0 : 1; intero(); st.vApri = a; bottone(); }
      else if (c === 'monta') { if (st.suona) intero(); else { pezzi.forEach(function (p) { p.vis = 0; }); st.apri = 0; vai(1, true); } }
      else { st.vApri = 0; intero(); }
    }
    function misura() { var w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); ren.setSize(w, h, false); cam.aspect = w / h; if (w < 620) cam.setViewOffset(w, h, 0, h * .055, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); sporco = true; }
    function inquadra() {
      var k = liscia(st.apri), largo = Math.max(1, (V.formato || 1.28) / cam.aspect), d = (V.d + (V.dA - V.d) * k) * largo, c = [0, 1, 2].map(function (i) { return V.c[i] + (V.cA[i] - V.c[i]) * k; });
      cam.position.set(c[0] + Math.sin(ang) * Math.cos(el) * d, c[1] - Math.cos(ang) * Math.cos(el) * d, c[2] + Math.sin(el) * d); cam.lookAt(c[0], c[1], c[2]);
      luce.position.set(c[0] + Math.sin(ang - .5) * 5, c[1] - Math.cos(ang - .5) * 5, c[2] + 6.5); luce.target.position.set(c[0], c[1], c[2]);
    }
    function giraTempo(t) {
      if (!visto || document.hidden) { corre = false; return; }
      var dt = Math.min(50, t - ultimo) / 1000, mosso = false; ultimo = t;
      if (Math.abs(st.vApri - st.apri) > .0005) { st.apri = fermo ? st.vApri : st.apri + Math.sign(st.vApri - st.apri) * Math.min(Math.abs(st.vApri - st.apri), dt / 1.5); mosso = true; }
      pezzi.forEach(function (p) { var q = p.f <= st.fase ? 1 : 0; if (p.vis === q) return; mosso = true; if (fermo) { p.vis = q; return; } if (p.att > 0) { p.att -= dt; return; } p.vis += (q > p.vis ? 1 : -1) * dt / .55; if (p.vis > 1) p.vis = 1; if (p.vis < 0) p.vis = 0; });
      if (st.suona && t > st.prossimo) { if (st.fase < nFasi) vai(st.fase + 1, true); else intero(); }
      if (!tocco) { if (Math.abs(st.vel) > .02) { ang += st.vel * dt; st.vel *= Math.pow(.05, dt); sporco = true; } else if (st.gira) { ang += dt * .16; sporco = true; } }
      if (mosso) { metti(); sporco = true; }
      if (sporco) { inquadra(); ren.render(scena, cam); sporco = false; }
      if (mosso || st.suona || st.gira || tocco || Math.abs(st.vel) > .02 || Math.abs(st.vApri - st.apri) > .0005) requestAnimationFrame(giraTempo); else corre = false;
    }
    function sveglia() { sporco = true; if (!corre && visto && ren) { corre = true; ultimo = performance.now(); requestAnimationFrame(giraTempo); } }
    function tocca(e) {
      var r = box.getBoundingClientRect(), p = new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), raggio = new T.Raycaster(); raggio.setFromCamera(p, cam);
      istanze.forEach(function (m) { m.computeBoundingSphere(); });
      var c = raggio.intersectObjects(istanze, false)[0]; if (st.suona) { st.suona = false; st.fase = nFasi; }
      if (!c) { intero(); return; }
      scelto = c.object.userData.p[c.instanceId]; st.luceFase = 0; var t = D.tipi[pezzi[scelto].t], n = c.object.count; dici(tr(t.n), [tr(t.mat), t.mis, n > 1 ? n + ' ' + box.dataset.pezzi : ''].filter(Boolean).join(' · ')); colora(); bottone(); sveglia();
    }
    function avvia() {
      T = window.THREE; D = window.EAC_3D; tmp = new T.Matrix4(); zero = new T.Matrix4().makeScale(0, 0, 0); bianco = new T.Color(0xffffff); scuro = new T.Color(0x8f9aa8);
      var tela = document.createElement('canvas'); tela.setAttribute('aria-hidden', 'true');
      try { ren = new T.WebGLRenderer({ canvas: tela, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (err) { return; }
      ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = V.luce || .95; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
      scena = new T.Scene(); cam = new T.PerspectiveCamera(28, 1, .3, 60); cam.up.set(0, 0, 1);
      luce = new T.DirectionalLight(0xfff4e6, 1.7); luce.castShadow = true; luce.shadow.mapSize.set(fine ? 2048 : 1024, fine ? 2048 : 1024); var o = luce.shadow.camera, R = V.ombra || 2.6; o.left = o.bottom = -R; o.right = o.top = R; o.near = .5; o.far = 20; luce.shadow.bias = -.0004; luce.shadow.normalBias = .012; scena.add(luce, luce.target);
      costruisci(); metti(); colora(); misura(); inquadra(); ren.render(scena, cam);
      box.appendChild(tela); box.classList.add('pronto');
      if ('ResizeObserver' in window) new ResizeObserver(function () { misura(); sveglia(); }).observe(box); else window.addEventListener('resize', function () { misura(); sveglia(); });
      box.addEventListener('pointerdown', function (e) { if (e.button) return; tocco = { x: e.clientX, y: e.clientY, a: ang, e: el, ux: e.clientX, t: performance.now(), mosso: false }; st.vel = 0; });
      window.addEventListener('pointermove', function (e) {
        if (!tocco) return; var dx = e.clientX - tocco.x, dy = e.clientY - tocco.y; if (!tocco.mosso && Math.abs(dx) + Math.abs(dy) < 6) return;
        var t = performance.now(), d = Math.max(8, t - tocco.t); tocco.mosso = true; st.gira = false; ang = tocco.a - dx * .0075; if (e.pointerType !== 'touch') el = Math.min(1.2, Math.max(-.12, tocco.e + dy * .005)); st.vel = Math.max(-5, Math.min(5, -(e.clientX - tocco.ux) * .0075 / d * 1000)); tocco.ux = e.clientX; tocco.t = t; box.classList.add('preso'); sveglia();
      });
      window.addEventListener('pointerup', function (e) { if (!tocco) return; var m = tocco.mosso; tocco = null; box.classList.remove('preso'); if (performance.now() - ultimo > 120) st.vel = 0; if (!m && box.contains(e.target)) tocca(e); sveglia(); });
      window.addEventListener('pointercancel', function () { tocco = null; box.classList.remove('preso'); });
      box.addEventListener('keydown', function (e) { var k = { ArrowLeft: -.12, ArrowRight: .12 }[e.key]; if (!k) return; e.preventDefault(); st.gira = false; ang += k; sveglia(); });
      document.addEventListener('visibilitychange', sveglia); intero();
      window.EAC_3D_STATO = function () { return { fase: st.fase, apri: st.apri, pezzi: pezzi.length, visibili: pezzi.filter(function (p) { return p.vis > 0; }).length, scelto: scelto }; };
    }
    function prendi() { if (avviato) return; avviato = true; var err = function () { box.classList.add('senza'); }; X.script(box.dataset.three).then(function () { return X.script(box.dataset.dati); }).then(function () { requestAnimationFrame(avvia); }, err); }
    function quando(f) { return function () { if (ren) f(); else { prendi(); var n = 0, t = setInterval(function () { if (ren && corre || ++n > 80) { clearInterval(t); if (ren) f(); } }, 100); } }; }
    bottoni.forEach(function (b) { b.addEventListener('click', quando(function () { vai(+b.dataset.fase, false); })); });
    azioni.forEach(function (b) { b.addEventListener('click', quando(function () { fai(b.dataset.fai); })); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (v) { if (v[0].isIntersecting) prendi(); }, { rootMargin: '900px 0px' }).observe(box);
      new IntersectionObserver(function (v) { visto = v[0].isIntersecting; sveglia(); }).observe(box);
    } else { visto = true; prendi(); }
  }

  [].forEach.call(document.querySelectorAll('.giro[data-vista]'), eroe);
  [].forEach.call(document.querySelectorAll('[data-modello]'), modello);
})();
