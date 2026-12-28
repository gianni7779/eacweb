/* EAC - Orion in 3D: il robot che gira e la stazione che lo ricarica e gli cambia la batteria.
   Tela, luci, pedana e trascinamento servono anche alle pagine Tank e Isolanti (window.EAC_GIRO, usato da aree3d.js).
   Script classico: funziona anche aprendo il sito dal PC con un doppio clic. */
(function () {
  'use strict';
  var fermo = window.matchMedia('(prefers-reduced-motion: reduce)').matches, fine = window.matchMedia('(pointer: fine)').matches, T, promesse = {}, PI = Math.PI;
  function morbida(t, a, b) { var x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * x * (x * (x * 6 - 15) + 10); }
  function limita(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function script(src) { return promesse[src] || (promesse[src] = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); })); }

  /* ---------- forme: dati compressi -> geometrie ---------- */
  function apri(nome) {
    var k = 'dati ' + nome; if (promesse[k]) return promesse[k];
    return (promesse[k] = Promise.resolve().then(function () {
      var D = window[nome], s = atob(D.dati), u = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
      return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then(function (b) { return leggi(D, new Uint8Array(b)); });
    }));
  }
  function leggi(D, b) {
    var p = 0, tinte = D.colori.map(function (c) { return new T.Color(c); });
    function due(n) { var o = new Int32Array(n), a = 0, i, v; for (i = 0; i < n; i++) { v = b[p + i] | b[p + n + i] << 8; a += (v >>> 1) ^ -(v & 1); o[i] = a; } p += 2 * n; return o; }
    return D.pezzi.map(function (q) {
      var n = q[3], ni = q[4], x = [due(n), due(n), due(n)], e = [due(n), due(n)], pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), ao = new Float32Array(n), i, j, u, v, w, l;
      for (i = 0; i < n; i++) {
        for (j = 0; j < 3; j++) pos[i * 3 + j] = (x[j][i] + q[5][j]) * D.passo * .001;
        u = e[0][i] / 2047; v = e[1][i] / 2047; w = 1 - Math.abs(u) - Math.abs(v); if (w < 0) { l = u; u = (1 - Math.abs(v)) * (l >= 0 ? 1 : -1); v = (1 - Math.abs(l)) * (v >= 0 ? 1 : -1); }
        l = Math.hypot(u, v, w) || 1; nor[i * 3] = u / l; nor[i * 3 + 1] = v / l; nor[i * 3 + 2] = w / l; ao[i] = b[p + i] / 255; l = tinte[b[p + n + i]]; col[i * 3] = l.r; col[i * 3 + 1] = l.g; col[i * 3 + 2] = l.b;
      }
      p += 2 * n; var ix = n < 65536 ? new Uint16Array(ni) : new Uint32Array(ni), alto = 0;
      for (i = 0; i < ni; i++) { v = alto - (b[p + i] | b[p + ni + i] << 8 | b[p + 2 * ni + i] << 16); ix[i] = v; if (v >= alto) alto = v + 1; } p += 3 * ni;
      return { nodo: q[0], v: q[1], cl: q[2], pos: pos, nor: nor, col: col, ao: ao, ix: ix };
    });
  }
  function geometria(f) { var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(f.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(f.nor, 3)); g.setAttribute('color', new T.BufferAttribute(f.col, 3)); g.setAttribute('ao', new T.BufferAttribute(f.ao, 1)); g.setIndex(new T.BufferAttribute(f.ix, 1)); return g; }

  /* ---------- luce e materiali ---------- */
  function tono() {                                      /* AgX con un filo di contrasto in piu, come nelle immagini della pagina */
    if (T.ShaderChunk.eac) return; T.ShaderChunk.eac = '1';
    T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
      'vec3 CustomToneMapping( vec3 color ) { vec3 c = AgXToneMapping( color ); c = pow( max( c, vec3( 0. ) ), vec3( 1.16 ) ) * 1.1; float l = dot( c, vec3( .2126, .7152, .0722 ) ); return clamp( mix( vec3( l ), c, 1.14 ), 0., 1. ); }');
  }
  function ambiente(ren, forza) {
    var s = new T.Scene(), p = new T.PMREMGenerator(ren); s.background = new T.Color(.43, .53, .64).multiplyScalar(.42 * forza);
    function l(x, y, z, w, h, c, k) { var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c[0], c[1], c[2]).multiplyScalar(k * forza), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
    l(1.1, -1.9, 1.9, 1.4, 2, [1, .961, .92], 10); l(-1.35, 1.38, 1.07, .6, 2.5, [.68, .865, 1], 26); l(.74, 2.3, .88, 1.3, 2.1, [.8, .904, 1], 8); l(-.34, -.25, 2.06, 1.75, 1.1, [1, 1, 1], 13); l(-.53, -1.54, .09, .3, 2, [.67, .88, 1], 24);
    l(2.6, .5, .3, .5, 2.6, [.7, .88, 1], 6); l(0, 0, -2.2, 5, 5, [.1, .16, .24], 1);
    var t = p.fromScene(s, .025, .1, 20).texture; p.dispose(); return t;
  }
  function conAo(m) {
    m.vertexColors = true; m.onBeforeCompile = function (s) {
      s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float ao; varying float vOmbra;\nvoid main() { vOmbra = ao;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vOmbra;\nvoid main() {').replace('#include <aomap_fragment>',
        'reflectedLight.indirectDiffuse *= vOmbra; reflectedLight.directDiffuse *= mix( 1., vOmbra, .45 );\nfloat oS = clamp( pow( saturate( dot( geometryNormal, geometryViewDir ) ) + vOmbra, exp2( - 16. * material.roughness - 1. ) ) - 1. + vOmbra, 0., 1. ); reflectedLight.indirectSpecular *= oS;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect *= oS;\n#endif');
    }; m.customProgramCacheKey = function () { return 'eac-ao'; }; return m;
  }
  function materiali(env) {
    function m(o, fis) { return conAo(new (fis ? T.MeshPhysicalMaterial : T.MeshStandardMaterial)(Object.assign({ envMap: env }, o))); }
    return { guscio: m({ metalness: .16, roughness: .3, clearcoat: .4, clearcoatRoughness: .12 }, true), vetro: m({ metalness: .6, roughness: .13, clearcoat: .6, clearcoatRoughness: .06 }, true), scuro: m({ metalness: .12, roughness: .46, envMapIntensity: .62 }), metallo: m({ metalness: .6, roughness: .34, envMapIntensity: .85 }), luce: m({ metalness: .1, roughness: .25, emissive: 0x18c8ff, emissiveIntensity: 1.7 }) };
  }
  function ombraTonda(rx, ry, forza) {
    var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(0,4,10,' + forza + ')'); r.addColorStop(.45, 'rgba(0,4,10,' + forza * .55 + ')'); r.addColorStop(1, 'rgba(0,4,10,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    var m = new T.Mesh(new T.PlaneGeometry(rx * 2, ry * 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); return m;
  }

  function pedana(colore) {
    var p = new T.Group(), base = new T.Mesh(new T.CylinderGeometry(.4, .42, .022, 96), new T.MeshLambertMaterial({ color: 0x0c2133 })), anello = new T.Mesh(new T.TorusGeometry(.392, .0032, 10, 128), new T.MeshBasicMaterial({ color: colore })), i; base.rotation.x = PI / 2; base.position.z = -.0112; base.receiveShadow = true; anello.position.z = .001; p.add(base, anello);
    for (i = 0; i < 48; i++) { var g = new T.Mesh(new T.PlaneGeometry(i % 12 ? .014 : .04, .0035), new T.MeshBasicMaterial({ color: colore, transparent: true, opacity: i % 12 ? .35 : .9 })); g.position.set(Math.cos(i / 24 * PI) * .355, Math.sin(i / 24 * PI) * .355, .0008); g.rotation.z = i / 24 * PI; p.add(g); }
    return p;
  }

  /* ---------- il robot, con i suoi giunti ---------- */
  var GIUNTI = { neck: ['corpo', [-8, 0, 1255], [0, 0, 1]], head: ['neck', [-8, 0, 1310], [0, 1, 0]] };
  [['L', 1], ['R', -1]].forEach(function (q) {
    var s = q[0], y = q[1]; GIUNTI['spalla_' + s] = ['corpo', [-3, 177 * y, 1185], [0, -1, 0]]; GIUNTI['arm_' + s] = ['spalla_' + s, [-3, 177 * y, 1185], [y, 0, 0]]; GIUNTI['elbow_' + s] = ['arm_' + s, [-13, 202 * y, 944], [0, -1, 0]]; GIUNTI['fore_' + s] = ['elbow_' + s, [-13, 202 * y, 944], [0, 0, 1]]; GIUNTI['palm_' + s] = ['fore_' + s, [22, 207 * y, 750], [0, -1, 0]];
  });
  function robot(forme, M, filtro) {
    var R = { tutto: new T.Group(), nodi: {}, maglie: [] }, N = R.nodi; N.corpo = new T.Group(); N.corpo.position.set(-.008, 0, .084); N.interno = new T.Group(); N.interno.position.set(.008, 0, -.084); N.corpo.add(N.interno); R.tutto.add(N.corpo);
    function nodo(k) {
      if (k === 'corpo') return N.interno; if (k.slice(0, 4) === 'foot') { if (!N[k]) { N[k] = new T.Group(); R.tutto.add(N[k]); } return N[k]; }
      if (N[k + '.i']) return N[k + '.i']; var g = GIUNTI[k], p = nodo(g[0]), o = new T.Group(), i = new T.Group(); o.position.set(g[1][0] * .001, g[1][1] * .001, g[1][2] * .001); i.position.copy(o.position).negate(); o.add(i); p.add(o); N[k] = o; N[k + '.i'] = i; return i;
    }
    forme.forEach(function (f) { if (f.nodo === 'cart' || !filtro(f)) return; var m = new T.Mesh(f.g || (f.g = geometria(f)), M[f.cl]); m.castShadow = f.cl !== 'luce'; m.receiveShadow = true; m.userData.v = f.v; nodo(f.nodo).add(m); R.maglie.push(m); });
    var asse = {}; Object.keys(GIUNTI).forEach(function (k) { asse[k] = new T.Vector3().fromArray(GIUNTI[k][2]); });
    R.posa = function (a) { Object.keys(a).forEach(function (k) { if (N[k]) N[k].quaternion.setFromAxisAngle(asse[k], a[k] * PI / 180); }); };
    R.pendi = function (g) { N.corpo.rotation.y = g * PI / 180; }; return R;
  }
  function cartuccia(forme, M) { var g = new T.Group(); forme.forEach(function (f) { if (f.nodo !== 'cart') return; var m = new T.Mesh(f.g || (f.g = geometria(f)), M[f.cl]); m.castShadow = m.receiveShadow = true; g.add(m); }); return g; }

  /* ---------- tela, dimensioni e ritmo: la qualita si adatta al dispositivo, il movimento no ---------- */
  function tela(box, conf) {
    var c = document.createElement('canvas'), ren, S = { scena: new T.Scene(), cam: new T.PerspectiveCamera(conf.fov, 1, .2, 30), visto: false, corre: false }, ultimo = 0, conta = 0, somma = 0, turno = false, dens = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0;
    c.setAttribute('aria-hidden', 'true'); ren = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, powerPreference: 'high-performance' }); tono(); ren.toneMapping = T.CustomToneMapping; ren.toneMappingExposure = conf.luce || 1; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; S.ren = ren; S.cam.up.set(0, 0, 1);
    var sole = new T.DirectionalLight(0xfff5ea, conf.sole || 2.4), o = sole.shadow.camera, r = conf.ombra; sole.castShadow = true; sole.shadow.mapSize.set(fine ? 2048 : 1024, fine ? 2048 : 1024); o.left = o.bottom = -r; o.right = o.top = r; o.near = .3; o.far = conf.lontano || 9; sole.shadow.bias = -.0012; sole.shadow.normalBias = conf.scarto || .012; sole.shadow.radius = 5; S.sole = sole; S.scena.add(sole, sole.target);
    S.misura = function () { var w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; W = w; H = h; ren.setPixelRatio(dens); ren.setSize(w, h, false); S.cam.aspect = w / h; if (conf.misura) conf.misura(S.cam, w, h); S.cam.updateProjectionMatrix(); };
    function giro(t) {
      if (!S.visto || document.hidden) { S.corre = false; return; }
      var dt = Math.min(.05, Math.max(0, (t - ultimo) / 1000)); ultimo = t; S.passo(dt, t / 1000); if (!ren.shadowMap.autoUpdate) ren.shadowMap.needsUpdate = (turno = !turno); ren.render(S.scena, S.cam); requestAnimationFrame(giro);
      if (dt < .05) { somma += dt; if (++conta === 45) { var m = somma / 45; if (m > .0225) { if (dens > .85) { dens = Math.max(.8, dens * .82); S.misura(); } else ren.shadowMap.autoUpdate = false; } conta = somma = 0; } }
    }
    S.sveglia = function () { if (S.pronto && !S.corre && S.visto && !document.hidden) { S.corre = true; ultimo = performance.now(); conta = somma = 0; requestAnimationFrame(giro); } };
    S.parti = function () {
      S.misura(); S.passo(0, 0); return ren.compileAsync(S.scena, S.cam).then(function () { ren.render(S.scena, S.cam); box.appendChild(c); S.pronto = true; requestAnimationFrame(function () { box.classList.add('pronto'); });
        if ('ResizeObserver' in window) new ResizeObserver(function () { if (box.clientWidth !== W || box.clientHeight !== H) { S.misura(); S.passo(0, performance.now() / 1000); ren.render(S.scena, S.cam); } }).observe(box);
        document.addEventListener('visibilitychange', S.sveglia); S.sveglia(); });
    };
    return S;
  }
  /* trascinamento con inerzia: il dito da la meta, il modello la raggiunge in modo continuo */
  function trascina(box, stato, tilt) {
    var tocco = null;
    box.addEventListener('pointerdown', function (e) { if (e.button || e.target.closest && e.target.closest('button')) return; tocco = { x: e.clientX, y: e.clientY, a: stato.meta, e: stato.metaEl, ux: e.clientX, t: performance.now() }; stato.vel = 0; stato.preso = true; box.classList.add('preso'); try { box.setPointerCapture(e.pointerId); } catch (err) { /* puntatore gia chiuso */ } });
    box.addEventListener('pointermove', function (e) {
      if (!tocco) return; var t = performance.now(), d = Math.max(6, t - tocco.t), k = 5.4 / Math.max(300, box.clientWidth); stato.meta = tocco.a + (e.clientX - tocco.x) * k; if (e.pointerType !== 'touch') stato.metaEl = limita(tocco.e + (e.clientY - tocco.y) * .004, tilt[0], tilt[1]);
      stato.vel += (limita((e.clientX - tocco.ux) * k / d * 1000, -7, 7) - stato.vel) * .45; tocco.ux = e.clientX; tocco.t = t; stato.toccato = true;
    });
    function lascia() { if (!tocco) return; if (performance.now() - tocco.t > 90) stato.vel = 0; tocco = null; stato.preso = false; box.classList.remove('preso'); }
    box.addEventListener('pointerup', lascia); box.addEventListener('pointercancel', lascia); box.addEventListener('lostpointercapture', lascia);
    box.addEventListener('keydown', function (e) { var k = { ArrowLeft: -.3, ArrowRight: .3 }[e.key]; if (!k || e.target !== box) return; e.preventDefault(); stato.toccato = true; stato.vel = 0; stato.meta += k; });
    stato.passo = function (dt, auto) { if (!stato.preso) { stato.meta += stato.vel * dt; stato.vel *= Math.exp(-2.4 * dt); stato.auto += ((Math.abs(stato.vel) < .25 ? auto : 0) - stato.auto) * (1 - Math.exp(-1.6 * dt)); stato.meta += stato.auto * dt; } else stato.auto = 0; var k = dt ? 1 - Math.exp(-16 * dt) : 1; stato.ang += (stato.meta - stato.ang) * k; stato.el += (stato.metaEl - stato.el) * k; };
    return stato;
  }
  function osserva(box, prendi, S) {
    if (!('IntersectionObserver' in window)) { prendi(); return; }
    new IntersectionObserver(function (v, o) { if (v[0].isIntersecting) { o.disconnect(); if (document.readyState === 'complete') prendi(); else window.addEventListener('load', prendi); } }, { rootMargin: '700px 0px' }).observe(box);
    new IntersectionObserver(function (v) { S.visto = v[0].isIntersecting; if (S.t) S.t.visto = S.visto, S.t.sveglia(); }).observe(box);
  }
  var POSA = { neck: 0, head: 0, spalla_L: 0, spalla_R: 5, arm_L: 6, arm_R: 6, elbow_L: 13, elbow_R: 11, fore_L: 6, fore_R: -6, palm_L: 0, palm_R: 0 };

  /* ---------- apertura: Orion sulla pedana ---------- */
  function eroe(box) {
    var stato = { ang: -.07, meta: -.07, el: .04, metaEl: .04, vel: 0, auto: 0 }, S = {}, mira = { x: 0, y: 0, a: 0, b: 0 }, inizio = 0;
    function avvia() {
      T = window.THREE; return apri('EAC_ORION').then(function (forme) {
        var t = S.t = tela(box, { fov: 25, ombra: 1.05, sole: 2.5, luce: 1.02 }), M = materiali(ambiente(t.ren, 1)), R = robot(forme, M, function (f) { return f.v !== 'D2'; }), piatto = new T.Group(), i; t.visto = S.visto;
        R.nodi.interno.add(cartuccia(forme, M)); piatto.add(R.tutto); t.scena.add(piatto); R.posa(POSA);
        var o = ombraTonda(.27, .24, .85); o.position.set(.03, 0, .0014); piatto.add(pedana(0x35d6ff), o);
        t.sole.position.set(1.5, -2.5, 3.5); t.sole.target.position.set(0, 0, .75); trascina(box, stato, [-.1, .55]);
        window.addEventListener('pointermove', function (e) { if (!fine) return; var r = box.getBoundingClientRect(); mira.x = limita((e.clientX - r.left - r.width / 2) / 700, -1, 1); mira.y = limita((e.clientY - r.top - r.height * .2) / 600, -1, 1); }, { passive: true });
        t.passo = function (dt, ora) {
          inizio += dt; stato.passo(dt, fermo || stato.fermo || inizio < 2.2 ? 0 : .32); piatto.rotation.z = stato.ang; var d = 4.05, e = stato.el, c = -.62; t.cam.position.set(Math.cos(c) * Math.cos(e) * d, Math.sin(c) * Math.cos(e) * d, .765 + Math.sin(e) * d); t.cam.lookAt(0, 0, .765);
          var a = fermo ? 0 : 1, k = 1 - Math.exp(-3.5 * dt), davanti = Math.max(0, Math.cos(stato.ang + .62)); mira.a += (mira.x * 26 * davanti - mira.a) * k; mira.b += (mira.y * 9 * davanti - mira.b) * k; var s = Math.sin(ora * 1.25) * a, q = Math.sin(ora * .8 + 1) * a;
          R.posa({ neck: mira.a + q * 2.2, head: mira.b + s * .7, spalla_L: 1 + s * .8, spalla_R: 5 - s * .8, arm_L: 6 + q * .5, arm_R: 6 + q * .5, elbow_L: 13 + s * 1.3, elbow_R: 11 + q * 1.3, fore_L: 6, fore_R: -6 });
        };
        if (box.dataset.foto) { stato.fermo = true; }
        return t.parti();
      });
    }
    window.EAC_ORION_GIRO = function () { return { ang: stato.ang, meta: stato.meta, vel: stato.vel }; };
    osserva(box, function () { script(box.dataset.three).then(function () { return script(box.dataset.dati); }).then(avvia).catch(function () { box.classList.add('senza'); }); }, S);
  }

  /* ---------- la stazione: ricarica, cambio della batteria, spinotto ---------- */
  function stazione(sez) {
    var box = sez.querySelector('.v3d'), X = window.EAC_ORION_TESTI, info = sez.querySelector('.v3d-info'), tasti = [].slice.call(sez.querySelectorAll('[data-scena]')), play = sez.querySelector('[data-fai="play"]'), en = sez.querySelector('.carica'), tags = [].slice.call(sez.querySelectorAll('.etichetta')), S = {};
    var st = { sc: 0, t: .5, suona: !fermo, passo: -1 }, stato = { ang: 0, meta: 0, el: 0, metaEl: 0, vel: 0, auto: 0 }, applica, avviato = false;
    /* camera: secondo, direzione dal punto guardato, punto guardato, altezza inquadrata in metri */
    var SCENE = [
      { dur: 19, passi: [0, 3.1, 6.6, 15.4], cam: [[0, [1.67, -2.36, 1.0], [-.2, 0, .74], 1.86], [2.6, [1.4, -2.5, .85], [-.2, 0, .76], 1.8], [4.4, [-.55, -2.3, .75], [-.15, 0, .84], .56], [6.3, [-.45, -2.3, .7], [-.14, 0, .85], .6], [8.8, [1.7, -1.75, .42], [-.04, 0, 1.0], 1.24], [14.8, [2.1, -1.2, .4], [-.04, 0, 1.0], 1.2], [17, [1.67, -2.36, 1.0], [-.2, 0, .74], 1.86], [19, [1.67, -2.36, 1.0], [-.2, 0, .74], 1.86]] },
      { dur: 25, passi: [0, 2.2, 5.2, 8.2, 10.8, 14, 17.4], cam: [[0, [-1.1, -2.2, 1.0], [-.24, 0, .84], 1.72], [2.4, [-1.0, -2.1, 1.25], [-.27, .02, 1.12], .98], [8, [-.75, -2.1, 1.3], [-.27, .02, 1.12], .98], [11, [-1.05, -2.0, 1.45], [-.27, 0, 1.12], 1.0], [14, [-1.25, -1.9, 1.1], [-.22, 0, 1.12], .92], [17, [-1.3, -1.9, 1.0], [-.22, 0, 1.1], 1.02], [19.4, [-.2, -2.2, 1.25], [-.26, -.12, 1.08], .86], [23.6, [.1, -2.2, 1.25], [-.26, -.12, 1.08], .84], [25, [-1.1, -2.2, 1.0], [-.24, 0, .84], 1.72]] },
      { dur: 15, passi: [0, 2.6, 5.4, 12.4], cam: [[0, [-1.2, -2.2, .8], [-.17, 0, .8], 1.86], [2.8, [-1.0, -1.95, .5], [-.12, -.05, 1.07], .66], [5.2, [-.85, -1.95, .5], [-.1, -.05, 1.07], .62], [8, [-.9, -2.1, .55], [-.09, 0, 1.03], 1.05], [12, [-.75, -2.1, .55], [-.09, 0, 1.03], 1.08], [15, [-1.2, -2.2, .8], [-.17, 0, .8], 1.86]] }
    ];
    function camera(sc, t, cam) {
      var c = SCENE[sc].cam, i = 0; while (i < c.length - 2 && t > c[i + 1][0]) i++; var a = c[i], b = c[i + 1], k = morbida(t, a[0], b[0]);
      function m(x, y) { return x + (y - x) * k; } function sf(d) { var r = Math.hypot(d[0], d[1], d[2]); return [Math.atan2(d[1], d[0]), Math.asin(d[2] / r)]; }
      var p = sf(a[1]), q = sf(b[1]), az = m(p[0], q[0]) + stato.ang, el = limita(m(p[1], q[1]) + stato.el, -.05, 1.35), h = m(a[3], b[3]), f = Math.max(h, h * .86 / cam.aspect), d = f / 2 / Math.tan(cam.fov * PI / 360); stato.scala = f;
      var x = m(a[2][0], b[2][0]), y = m(a[2][1], b[2][1]), z = m(a[2][2], b[2][2]); cam.position.set(x + Math.cos(az) * Math.cos(el) * d, y + Math.sin(az) * Math.cos(el) * d, z + Math.sin(el) * d); cam.lookAt(x, y, z);
    }
    function costruisci(forme, base) {
      var t = S.t = tela(box, { fov: 26, ombra: 1.25, scarto: .03, sole: 2.5, luce: 1.02, misura: function (cam, w, h) { cam.setViewOffset(w, h, 0, w < 620 ? h * .1 : h * .045, w, h); } }), env = ambiente(t.ren, 1), M = materiali(env), MR = materiali(env), R = robot(forme, MR, function () { return true; }), N = {}, i; t.visto = S.visto; t.scena.add(R.tutto); R.posa(POSA);
      /* luci di stato: ognuna ha il suo materiale */
      function luce(c, k) { var m = conAo(new T.MeshStandardMaterial({ emissive: c, emissiveIntensity: k, roughness: .3, envMap: env })); return m; }
      var LS = { base: luce(0x18c8ff, 1.3), spina: luce(0x18c8ff, 1.3), portale: luce(0x18c8ff, 1.3), rotaia: luce(0x18c8ff, 1.3) };
      base.forEach(function (f) {
        var g = f.g || (f.g = geometria(f)), k = f.nodo; function metti(dove, y) { var G = N[dove]; if (!G) { G = N[dove] = new T.Group(); t.scena.add(G); } var m = new T.Mesh(g, f.cl === 'luce' && LS[k] || M[f.cl]); m.position.y = y; m.castShadow = f.cl !== 'luce'; m.receiveShadow = true; m.userData.v = f.v; G.add(m); }
        if (f.nodo === 'corpo') { var m = new T.Mesh(g, MR[f.cl]); m.castShadow = m.receiveShadow = true; m.userData.v = f.v; R.nodi.interno.add(m); R.maglie.push(m); return; }
        if (k === 'rotaia') { metti('rotaia', 0); if (f.cl !== 'scuro' || true) metti('rotaia', .26); } else if (k === 'testaA') { metti('testaA', 0); metti('testaB', .26); } else metti(k, 0);
      });
      /* due cartucce: quella in uso e quella pronta in baia */
      function cart(c) { var m = Object.assign({}, M); m.guscio = M.guscio.clone(); conAo(m.guscio); m.guscio.color.set(c); m.guscio.emissive = new T.Color(c); m.guscio.emissiveIntensity = 0; var g = cartuccia(forme, m); g.userData.m = m.guscio; t.scena.add(g); return g; }
      var A = cart(0xffffff), B = cart(0xffffff), ambra = new T.Color(0xff8a1c), ciano = new T.Color(0x1cc4ff), bianco = new T.Color(0xffffff), verde = new T.Color(0x3cf0a0), tmp = new T.Color(), v = new T.Vector3();
      /* gruppi di batterie, in forma di blocchi: si riempiono mentre Orion si ricarica */
      var liv = { value: 0 }, vis = { value: 0 }, ore = { value: 0 }, blocchi = new T.Group();
      [[-39, -43, 1117, 40, 70, 146], [-39, 43, 1117, 40, 70, 146], [-12, -66, 832, 120, 92, 66], [-12, 66, 832, 120, 92, 66], [-5, -54, 955, 108, 76, 46], [-5, 54, 955, 108, 76, 46], [41, -96, 1098, 40, 36, 118], [41, 96, 1098, 40, 36, 118]].forEach(function (b, n) {
        var m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { liv: liv, vis: vis, ore: ore, n: { value: Math.floor(n / 2) }, h: { value: b[5] * .001 } }, vertexShader: 'varying vec3 p; varying vec3 q; varying vec3 e; void main() { p = position; q = normalMatrix * normal; vec4 m = modelViewMatrix * vec4( position, 1. ); e = - m.xyz; gl_Position = projectionMatrix * m; }',
          fragmentShader: 'uniform float liv, vis, ore, n, h; varying vec3 p; varying vec3 q; varying vec3 e; void main() { float z = p.z / h + .5, f = 1. - smoothstep( liv - .015, liv + .015, z ), b = pow( 1. - abs( dot( normalize( q ), normalize( e ) ) ), 1.6 ); vec3 c = mix( vec3( .16, .75, 1. ), vec3( .24, 1., .62 ), smoothstep( .55, 1., liv ) ); float o = .5 + .5 * sin( z * 26. - ore * 5. + n * 1.3 ); float a = f * ( .7 + .14 * o + .4 * b ) + ( 1. - f ) * ( .2 + .6 * b ); a += .8 * exp( - abs( z - liv ) * 42. ) * step( .01, liv ) * step( liv, .99 ); gl_FragColor = vec4( c * ( 1. + .5 * b ), clamp( a, 0., 1. ) * vis ); }' });
        var o = new T.Mesh(new T.BoxGeometry(b[3] * .001, b[4] * .001, b[5] * .001), m); o.position.set(b[0] * .001, b[1] * .001, b[2] * .001); o.renderOrder = 5; blocchi.add(o);
      }); R.nodi.interno.add(blocchi);
      /* corpo in trasparenza: prima la profondita, poi il colore, cosi si vede solo la superficie davanti */
      var prof = new T.MeshBasicMaterial({ colorWrite: false, transparent: true }), alone = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { vis: vis }, vertexShader: 'varying vec3 q; varying vec3 e; void main() { q = normalMatrix * normal; vec4 m = modelViewMatrix * vec4( position, 1. ); e = - m.xyz; gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform float vis; varying vec3 q; varying vec3 e; void main() { float b = pow( 1. - abs( dot( normalize( q ), normalize( e ) ) ), 2.4 ); gl_FragColor = vec4( vec3( .22, .72, 1. ), b * .62 * vis ); }' }), veli = R.maglie.map(function (m) { var o = new T.Mesh(m.geometry, prof); o.visible = false; o.renderOrder = 6; o.userData.v = m.userData.v; m.parent.add(o); var a = new T.Mesh(m.geometry, alone); a.visible = false; a.renderOrder = 8; a.userData.v = m.userData.v; m.parent.add(a); o.userData.alone = a; return o; });
      /* scintille di energia lungo due percorsi */
      function via(p) { return new T.CatmullRomCurve3(p.map(function (q) { return new T.Vector3(q[0] * .001, q[1] * .001, q[2] * .001); })); }
      var vie = { D1: [via([[-114, 0, 815], [-85, 0, 818], [-50, -20, 850], [-30, -45, 960], [-38, -43, 1120]]), via([[-114, 0, 815], [-85, 0, 818], [-50, 20, 850], [-30, 45, 960], [-38, 43, 1120]]), via([[-114, 22, 815], [-80, 40, 822], [-10, 66, 832]]), via([[-114, -22, 815], [-80, -40, 822], [-10, -66, 832]])], D2: [via([[-77, -111, 1076], [-40, -105, 1076], [-38, -43, 1110]]), via([[-77, -111, 1076], [-20, -108, 1076], [38, -96, 1100]]), via([[-77, -111, 1076], [-35, -90, 1050], [-10, -50, 955], [-10, -60, 840]])] };
      var nS = 56, pS = new Float32Array(nS * 3), gS = new T.BufferGeometry(); gS.setAttribute('position', new T.BufferAttribute(pS, 3)); var mS = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { k: { value: 0 }, d: { value: 1 } }, vertexShader: 'uniform float d; void main() { vec4 m = modelViewMatrix * vec4( position, 1. ); gl_Position = projectionMatrix * m; gl_PointSize = d / - m.z; }', fragmentShader: 'uniform float k; void main() { float r = length( gl_PointCoord - .5 ) * 2.; float a = exp( - r * r * 5. ) - .007; if ( a <= 0. ) discard; gl_FragColor = vec4( mix( vec3( .1, .75, 1. ), vec3( 1. ), a * a * .8 ), a * k ); }' }), punti = new T.Points(gS, mS); punti.frustumCulled = false; punti.renderOrder = 9; t.scena.add(punti);
      /* onde fra la testina e il bacino */
      var onde = [], fA1 = M.scuro.clone(); conAo(fA1); fA1.transparent = true; N.appoggio.traverse(function (m) { if (m.isMesh) m.material = fA1; }); for (i = 0; i < 3; i++) { var a = new T.Mesh(new T.TorusGeometry(.036, .0016, 8, 64), new T.MeshBasicMaterial({ color: 0x6fe6ff, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); a.rotation.y = PI / 2; a.renderOrder = 8; t.scena.add(a); onde.push(a); }
      var pav = new T.Mesh(new T.CircleGeometry(1.5, 64), new T.ShadowMaterial({ opacity: .42 })), o1 = ombraTonda(.95, .75, .6); pav.position.z = -.037; pav.receiveShadow = true; o1.position.set(-.17, 0, -.0365); t.scena.add(o1, pav);
      t.sole.position.set(.9, -2.6, 3.7); t.sole.target.position.set(-.18, 0, .72); trascina(box, stato, [-.5, .6]);
      function variante(d2) { [t.scena].forEach(function (g) { g.traverse(function (m) { if (m.userData.v === 'D1') m.userData.no = d2; else if (m.userData.v === 'D2') m.userData.no = !d2; if (m.isMesh && m.userData.v && m.userData.v !== 'both' && m.material !== prof && m.material !== alone) m.visible = !m.userData.no; }); }); }
      function tinta(g, c, k) { g.userData.m.color.copy(bianco).lerp(c, k * .93); g.userData.m.emissive.copy(c); g.userData.m.emissiveIntensity = k * .3; }
      function stadio(m, c, k) { m.emissive.copy(c); m.emissiveIntensity = k; }
      var ultimaVar = null;
      applica = function (sc, s, ora) {
        var d2 = sc === 2, pend = 0, spina = 1, ghost = 0, livello = 0, flusso = 0, aX = 0, bX = 0, rY = 0, cont = 0, tA = 0, tB = 0, lA = 12, lB = 100, tag = 0, testa = 0, f = morbida, cs = ciano; if (ultimaVar !== d2) { variante(d2); ultimaVar = d2; } ['portale', 'rotaia', 'testaA', 'testaB', 'contatto'].forEach(function (k) { N[k].visible = sc === 1; }); B.visible = sc === 1; fA1.opacity = sc ? 1 : 1 - .93 * f(s, 3, 4.2) * (1 - f(s, 6.6, 8)); fA1.depthWrite = fA1.opacity > .9;
        if (sc === 0) { pend = 7.5 * (1 - f(s, .7, 2.9)) + 7.5 * f(s, 16.8, 18.8); spina = f(s, 4, 5.8) * (1 - f(s, 15.6, 16.7)); ghost = f(s, 6.4, 7.8) * (1 - f(s, 14.8, 15.8)); flusso = f(s, 6.1, 7) * (1 - f(s, 14.2, 14.9)); livello = .18 + .82 * (f(s, 7, 14.4) * .55 + limita((s - 7) / 7.4, 0, 1) * .45); testa = 8 * f(s, 2, 3.6) * (1 - f(s, 15.4, 16.8)); cs = livello > .995 ? verde : ciano; }
        if (sc === 1) { spina = 1 - f(s, .5, 1.9); aX = f(s, 2.3, 4) - f(s, 5.4, 7.6); rY = f(s, 8.3, 10.3); bX = f(s, 11, 13.2) - f(s, 15, 16.6); tA = f(s, 2.6, 3.8); tB = f(s, 8.4, 9.8) * (1 - .75 * f(s, 17, 18.6)); pend = 7.5 * f(s, 17.4, 19.2); cont = f(s, 19.2, 20.4) * (1 - f(s, 24.3, 25)); lA = 12 + 88 * limita((s - 20.4) / 3.6, 0, 1); tag = f(s, 2.6, 3.4) * (1 - f(s, 24.3, 24.9)); testa = 8 * (1 - f(s, 16.4, 17.8)); tA *= 1 - f(s, 24.4, 25); livello = s < 5.6 ? .12 : s < 13 ? 0 : 1; cs = s > 2 && s < 16.6 ? ambra : ciano; }
        if (sc === 2) { pend = 7.5 * (1 - f(s, .4, 2)) + 7.5 * f(s, 13.6, 14.9); spina = f(s, 3.1, 5) * (1 - f(s, 12.4, 13.5)); ghost = f(s, 5.6, 7) * (1 - f(s, 11.8, 12.8)); flusso = f(s, 5.2, 6) * (1 - f(s, 11.4, 12)); livello = .18 + .82 * (f(s, 6, 11.6) * .55 + limita((s - 6) / 5.6, 0, 1) * .45); testa = 8 * f(s, 1.6, 3) * (1 - f(s, 12.4, 13.4)); cs = livello > .995 ? verde : ciano; }
        var q = ora * 1.1, fuori = d2 ? 1 : 0; R.pendi(pend); R.posa({ neck: Math.sin(q * .6) * (fermo ? 0 : 1.2), head: testa, spalla_L: 0, spalla_R: d2 ? 26 : 0, arm_L: 5, arm_R: 5 + 34 * fuori, elbow_L: 8, elbow_R: 8 + 22 * fuori });
        N.spina.position.x = -.036 * (1 - spina); N.rotaia.position.y = -.26 * rY; N.testaA.position.set(.21 * aX, -.26 * rY, 0); N.testaB.position.set(.21 * bX, -.26 * rY, 0); N.contatto.position.x = -.028 * cont;
        /* cartuccia in uso: segue il robot finche la presa non la porta via; il ricambio fa il contrario */
        var fA = sc === 1 && s > 5.3, fB = sc === 1 && s > 14.4; function attacca(g, suRobot) { var p = suRobot ? R.nodi.interno : t.scena; if (g.parent !== p) p.add(g); } attacca(A, !fA); attacca(B, fB);
        A.position.set(fA ? .21 * (aX - 1) : 0, fA ? -.26 * rY : 0, 0); if (fB) B.position.set(0, 0, 0); else B.position.set(-.21 + .21 * bX, .26 - .26 * rY, 0); var caricaA = limita((lA - 12) / 88, 0, 1); tmp.copy(ambra).lerp(verde, caricaA); tinta(A, tmp, tA); tinta(B, ciano, d2 ? 0 : tB);
        var g = 1 - .84 * ghost, tr = ghost > .004; ['guscio', 'vetro', 'scuro', 'metallo', 'luce'].forEach(function (k) { var m = MR[k]; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = k === 'scuro' ? 1 - .87 * ghost : g; }); R.maglie.forEach(function (m) { m.renderOrder = tr ? 7 : 0; }); veli.forEach(function (o) { o.visible = o.userData.alone.visible = tr && !o.userData.no; }); if (A.parent === R.nodi.interno && !d2 && sc === 0 || d2) { A.visible = !tr || ghost < .5; } else A.visible = true;
        blocchi.visible = tr; liv.value = livello; vis.value = ghost; ore.value = ora;
        punti.visible = flusso > .01; if (punti.visible) { var W = vie[d2 ? 'D2' : 'D1'], n; mS.uniforms.k.value = flusso; mS.uniforms.d.value = t.cam.projectionMatrix.elements[5] * t.ren.domElement.height * .5 * .034; for (n = 0; n < nS; n++) { W[n % W.length].getPoint((ora * .42 + n / nS * 3.7) % 1, v); pS[n * 3] = v.x; pS[n * 3 + 1] = v.y; pS[n * 3 + 2] = v.z; } gS.attributes.position.needsUpdate = true; }
        onde.forEach(function (o, n) { var k = (ora * .7 + n / 3) % 1; o.visible = !d2 && flusso > .01; o.position.set(-.109 + k * .05, 0, .815); o.scale.setScalar(.6 + k * .55); o.material.opacity = flusso * Math.sin(k * PI) * .9; });
        var batte = 1.2 + .9 * (.5 + .5 * Math.sin(ora * 3.4)) * Math.max(flusso, .15); stadio(LS.base, cs, batte); stadio(LS.spina, cs, .5 + spina * 1.6 + flusso * .8); stadio(LS.portale, cs, 1.4); stadio(LS.rotaia, ciano, 1.3);
        /* strumenti sopra la scena */
        var perc = Math.round(livello * 100), senza = sc === 1 && s > 5.6 && s < 13, segno = (sc === 1 ? 'c' : 'e') + perc + senza; if (en.dataset.v !== segno) { en.dataset.v = segno; en.style.setProperty('--l', perc / 100); en.querySelector('b').textContent = senza ? X.tolta : perc + '%'; en.querySelector('span').textContent = sc === 1 ? X.bordo : X.energia; } en.classList.toggle('va', flusso > .3); en.classList.toggle('bassa', perc < 20); en.classList.toggle('piena', perc > 99);
        [[A, lA, lA < 60], [B, lB, false]].forEach(function (x, n) { var e = tags[n], k = n ? tag * (1 - f(s, 17.2, 18)) : tag; if (sc !== 1) k = 0; e.style.opacity = k; if (k < .01) return; v.set(-.085, 0, 1.235); x[0].localToWorld(v).project(t.cam); e.style.transform = 'translate(' + ((v.x * .5 + .5) * box.clientWidth).toFixed(1) + 'px,' + ((.5 - v.y * .5) * box.clientHeight).toFixed(1) + 'px) translate(-50%,-100%)'; var w = Math.round(x[1]) + '%'; if (e.lastElementChild.textContent !== w) e.lastElementChild.textContent = w; e.classList.toggle('scarica', x[2]); });
      };
      t.passo = function (dt, ora) {
        if (st.suona) { st.t += dt; if (st.t >= SCENE[st.sc].dur) { scena((st.sc + 1) % 3, true); } }
        stato.passo(dt, 0); if (!stato.preso && st.suona && Math.abs(stato.vel) < .05 && stato.toccato && (stato.attesa = (stato.attesa || 0) + dt) > 2.5) { stato.meta *= Math.exp(-1.2 * dt); stato.metaEl *= Math.exp(-1.2 * dt); } if (stato.preso) stato.attesa = 0;
        t.ren.domElement.style.opacity = limita(Math.min(st.t / .45, (SCENE[st.sc].dur - st.t) / .35), 0, 1).toFixed(3); camera(st.sc, st.t, t.cam); t.cam.updateMatrixWorld(); applica(st.sc, st.t, ora); racconta();
      };
      return t.parti();
    }
    function racconta() {
      var P = SCENE[st.sc].passi, i = P.length - 1; while (i && st.t < P[i]) i--; if (i !== st.passo) { st.passo = i; scrivi(X.scene[st.sc][i]); }
      tasti.forEach(function (b, n) { b.style.setProperty('--p', n === st.sc ? (st.t / SCENE[n].dur).toFixed(4) : 0); });
    }
    function scrivi(x) { info.innerHTML = ''; var b = document.createElement('b'), s = document.createElement('span'); b.textContent = x[0]; s.textContent = x[1]; info.appendChild(b); info.appendChild(s); info.classList.remove('nuovo'); void info.offsetWidth; info.classList.add('nuovo'); }
    // senza 3D resta la foto: i passi si leggono tutti insieme
    function ferma() { sez.classList.add('senza'); scrivi([tasti[st.sc].querySelector('b').textContent, X.scene[st.sc].map(function (x) { return x[0]; }).join(' → ')]); }
    function scena(n, suona) { st.sc = n; st.t = suona ? 0 : .5; st.passo = -1; st.suona = suona; stato.meta = stato.meta - Math.round(stato.ang / (2 * PI)) * 2 * PI; stato.ang = stato.meta; stato.vel = 0; segna(); }
    function segna() { tasti.forEach(function (b, n) { b.classList.toggle('on', n === st.sc); b.setAttribute('aria-pressed', String(n === st.sc)); }); play.setAttribute('aria-pressed', String(st.suona)); play.lastElementChild.textContent = st.suona ? X.pausa : X.avvia; play.classList.toggle('va', st.suona); }
    tasti.forEach(function (b, n) { b.addEventListener('click', function () { scena(n, true); if (sez.classList.contains('senza')) ferma(); else prendi(); }); });
    play.addEventListener('click', function () { st.suona = !st.suona; segna(); prendi(); });
    function prendi() { if (avviato) return; avviato = true; script(box.dataset.three).then(function () { return Promise.all([script(box.dataset.robot), script(box.dataset.dati)]); }).then(function () { T = window.THREE; return Promise.all([apri('EAC_ORION'), apri('EAC_STAZIONE')]); }).then(function (f) { return costruisci(f[0], f[1]); }).catch(function (e) { ferma(); if (window.console) console.warn('3D non disponibile', e); }); }
    window.EAC_STAZIONE_STATO = function (sc, t) { if (sc !== undefined) { scena(sc, false); st.t = t; stato.ang = stato.meta = stato.el = stato.metaEl = 0; } return { scena: st.sc, t: st.t, suona: st.suona, passo: st.passo, pronto: !!(S.t && S.t.pronto) }; };
    segna(); osserva(box, prendi, S);
  }

  window.EAC_GIRO = { inizia: function () { T = window.THREE; }, script: script, tela: tela, ambiente: ambiente, pedana: pedana, ombra: ombraTonda, trascina: trascina, osserva: osserva, limita: limita, morbida: morbida };
  [].forEach.call(document.querySelectorAll('.giro:not([data-vista])'), eroe);
  [].forEach.call(document.querySelectorAll('[data-stazione]'), stazione);
})();
