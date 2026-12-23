/* EAC - isola cucina «Aria 240», prodotto inventato. Scena 3D usata nella pagina e nel video. */
(function () {
  'use strict';
  var T = window.THREE;
  function dec(s, C) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new C(u.buffer); }
  // numeri a caso sempre uguali
  function caso(n) { return function () { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; }; }
  function tela(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; }
  function rovere(base, scuro) {
    return tela(512, 1024, function (g, w, h) {
      var r = caso(77), i, y; g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (i = 0; i < 260; i++) {
        var x = r() * w, a = 3 + r() * 16, f = r() * 6.28, l = .4 + r() * 2.2;
        g.strokeStyle = scuro; g.globalAlpha = .05 + r() * .17; g.lineWidth = l; g.beginPath();
        for (y = -20; y <= h + 20; y += 32) g.lineTo(x + Math.sin(y / h * 6.283 + f) * a * .5, y); g.stroke();
      }
      for (i = 0; i < 900; i++) { g.globalAlpha = .08 + r() * .16; g.fillStyle = scuro; g.fillRect(r() * w, r() * h, 1, 8 + r() * 34); }
      g.globalAlpha = 1;
    });
  }
  function marmo() {
    return tela(2048, 1024, function (g, w, h) {
      var r = caso(4021), i, k; g.fillStyle = '#f1efeb'; g.fillRect(0, 0, w, h);
      for (i = 0; i < 90; i++) { var x = r() * w, y = r() * h, q = 80 + r() * 260, d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, 'rgba(176,180,186,.13)'); d.addColorStop(1, 'rgba(176,180,186,0)'); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2); }
      function vena(x, y, a, l, s, al) {
        g.beginPath(); g.moveTo(x, y); var n = Math.floor(l / 14);
        for (k = 0; k < n; k++) { a += (r() - .5) * .34; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); if (s > 1.2 && r() < .05) { g.lineWidth = s; g.strokeStyle = 'rgba(112,118,128,' + al + ')'; g.stroke(); vena(x, y, a + (r() - .5) * 1.7, l * .35, s * .45, al * .8); g.beginPath(); g.moveTo(x, y); } }
        g.lineWidth = s; g.lineCap = 'round'; g.strokeStyle = 'rgba(112,118,128,' + al + ')'; g.stroke();
      }
      for (i = 0; i < 13; i++) vena(r() * w, r() * h * .5 - 60, .5 + r() * .5, 900 + r() * 1000, 1.8 + r() * 5.2, .34 + r() * .26);
      for (i = 0; i < 26; i++) vena(r() * w, r() * h, .3 + r() * 1.2, 260 + r() * 520, .7 + r() * 1.2, .32);
    });
  }
  // stanza di luci per i riflessi
  function ambiente(ren) {
    var s = new T.Scene(), p = new T.PMREMGenerator(ren); s.background = new T.Color(0x10161f);
    function luce(x, y, z, w, h, c, k) { var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
    luce(0, 0, 9, 11, 11, 0xffffff, 3.1); luce(-9, -4, 4, 5, 9, 0xfff0dc, 3.4); luce(9, -5, 3, 4, 8, 0xbfe6ff, 2.7); luce(0, 10, 3, 12, 4, 0x9fdcff, 1.7); luce(3, -10, 1.5, 9, 2.2, 0xffffff, 1.6);
    var f = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshBasicMaterial({ color: 0x141d29 })); f.position.z = -4; s.add(f);
    var t = p.fromScene(s, .03).texture; p.dispose(); return t;
  }
  // dove va ogni pezzo quando l'isola si apre: x, y, z in mm e ritardo
  var VIA = {
    TOP: [0, 0, 760, 0], VC: [0, 0, 1010, 0], LA: [0, 0, 420, .05], FMA: [-620, 0, 0, .05], LE: [0, -720, 330, .1], DF: [0, -860, 250, .12],
    TT: [0, 0, 130, .16], TL: [0, 0, -60, .16], PG: [330, 0, 150, .1], GA: [560, 0, 0, .08], PP: [760, 0, 0, .08], FZ: [130, 0, 190, .12], PB: [0, 0, -190, .18], PI: [0, 0, -330, .16], VI: [330, 0, 60, .12]
  };
  var MOD = { FI: [0, 0, 0], FO: [0, 0, -120], TV: [0, 0, 110], SC: [0, 820, 0], ST: [0, 0, 190], F1: [0, -760, 0], F2: [0, -760, 0], F3: [0, -760, 0], PO: [0, -1010, 0], RI: [0, -330, 0], G2: [0, -420, 0], G3: [0, -420, 0], H2: [0, -420, 0], H3: [0, -420, 0], FC: [0, -420, -60], GU: [0, -160, 0] };
  function liscia(x) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }

  window.EacIsolaScena = function (ren, D) {
    var g = new T.Group(), M = {}, env = ambiente(ren), tr = rovere('#c79e6b', '#7d5630'), tm = rovere('#b98753', '#6b4524'), tw = marmo(), pezzi = [], gruppi = D.gruppi, istanze = {};
    function mat(k, o) { M[k] = new T.MeshStandardMaterial(Object.assign({ envMap: env, side: T.DoubleSide }, o)); }
    mat('Rovere listellare', { map: tr, roughness: .62, metalness: 0, envMapIntensity: .55 }); mat('Rovere massello', { map: tm, roughness: .5, metalness: 0, envMapIntensity: .6 });
    mat('Acciaio S235 verniciato nero', { color: 0x23272d, roughness: .5, metalness: .35, envMapIntensity: .95 }); mat('Marmo bianco di cava', { map: tw, roughness: .17, metalness: 0, envMapIntensity: .62 });
    mat('Ottone OT58', { color: 0xd8a64c, roughness: .22, metalness: 1, envMapIntensity: 1.25 }); mat('Inox AISI 304', { color: 0xc9d2da, roughness: .27, metalness: 1 }); mat('Alluminio 6060', { color: 0xc3ccd4, roughness: .36, metalness: .95 });
    mat('Plexiglass opalino', { color: 0xffffff, emissive: 0xffd9a0, emissiveIntensity: 1.5, roughness: .6, metalness: 0 }); mat('Vetroceramica', { color: 0x0a0c10, roughness: .08, metalness: .1, envMapIntensity: 1.1 }); mat('Acciaio 8.8 zincato', { color: 0xb4bec8, roughness: .35, metalness: 1 });
    var conta = {}; D.pezzi.forEach(function (p) { conta[p[0]] = (conta[p[0]] || 0) + 1; });
    Object.keys(D.tipi).forEach(function (k) {
      if (!conta[k]) return;
      var t = D.tipi[k], q = dec(t.v, Uint16Array), pos = new Float32Array(q.length), i, G = new T.BufferGeometry();
      for (i = 0; i < q.length; i++) pos[i] = q[i] * t.s + t.o[i % 3];
      G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setIndex(new T.BufferAttribute(dec(t.i, Uint16Array), 1)); G.computeVertexNormals(); G.computeBoundingBox();
      var n = G.attributes.normal, b = G.boundingBox, L = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z], uv = new Float32Array(n.count * 2), lungo = L[0] >= L[1] && L[0] >= L[2] ? 0 : L[1] >= L[2] ? 1 : 2;
      if (k === 'F3' || k === 'F2') lungo = 2;
      for (i = 0; i < n.count; i++) {
        var a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], x = a[0] > a[1] && a[0] > a[2] ? 0 : a[1] > a[2] ? 1 : 2, P = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], o = [0, 1, 2].filter(function (z) { return z !== x; });
        if (t.m === 'marmo') { uv[i * 2] = k === 'TOP' ? (x === 0 ? P[2] : P[0]) / 2048 + .02 : -P[1] / 2048 + .02; uv[i * 2 + 1] = k === 'TOP' ? P[1] / 1024 : P[0] / 1024; }
        else { var u = o[0], v = o[1]; if (u === lungo) { u = o[1]; v = o[0]; } uv[i * 2] = P[u] / 420 + .13; uv[i * 2 + 1] = P[v] / 840; }
      }
      G.setAttribute('uv', new T.BufferAttribute(uv, 2));
      var m = new T.InstancedMesh(G, M[t.mat], conta[k]); m.castShadow = k !== 'DF'; m.receiveShadow = true; m.frustumCulled = false; m.userData.k = k; m.userData.p = []; istanze[k] = m; g.add(m);
    });
    D.pezzi.forEach(function (p, n) {
      var m = istanze[p[0]], r = p[3], x = new T.Matrix4().set(r[0], r[1], r[2], p[4][0], r[3], r[4], r[5], p[4][1], r[6], r[7], r[8], p[4][2], 0, 0, 0, 1), v = VIA[p[0]], mod = gruppi[p[1]].indexOf('Modulo') === 0;
      var idx = mod ? ['Modulo lavello', 'Modulo cassetti', 'Modulo cottura'].indexOf(gruppi[p[1]]) : 0;
      if (mod) { var q = MOD[p[0]] || [0, 0, 0]; v = [q[0], q[1], q[2], .1 + idx * .05]; if (p[0] === 'PI' || p[0] === 'VC') v = VIA[p[0]]; }
      if (!v) v = [0, 0, 0, 0];
      pezzi.push({ n: n + 1, k: p[0], g: p[1], fase: p[2], m: m, i: m.userData.p.length, base: x, via: v, vis: 1 }); m.userData.p.push(n);
    });
    var tmp = new T.Matrix4(), sc = new T.Matrix4(), ultimo = '';
    /* o.apri 0..1 = esploso; o.visto(p) = 0..1 presenza del pezzo (0 nascosto), sopra c'è la discesa */
    function metti(o) {
      pezzi.forEach(function (p) {
        var e = liscia((o.apri - p.via[3] * .6) / .82) * 1, v = o.visto ? o.visto(p) : 1, z = (1 - liscia(v)) * 460;
        tmp.copy(p.base); tmp.elements[12] += p.via[0] * e; tmp.elements[13] += p.via[1] * e; tmp.elements[14] += p.via[2] * e + z;
        if (v <= 0) { sc.makeScale(0, 0, 0); tmp.multiply(sc); }
        p.m.setMatrixAt(p.i, tmp);
      });
      Object.keys(istanze).forEach(function (k) { istanze[k].instanceMatrix.needsUpdate = true; istanze[k].boundingSphere = null; });
    }
    function colora(f) { // f(p) -> colore o null
      var c = new T.Color(); pezzi.forEach(function (p) { p.m.setColorAt(p.i, c.set(f && f(p) || 0xffffff)); }); Object.keys(istanze).forEach(function (k) { if (istanze[k].instanceColor) istanze[k].instanceColor.needsUpdate = true; });
    }
    metti({ apri: 0 });
    return { gruppo: g, metti: metti, colora: colora, pezzi: pezzi, tipi: D.tipi, gruppi: gruppi, materiali: M, env: env, istanze: istanze };
  };
  window.EacIsolaScena.liscia = liscia;
})();
