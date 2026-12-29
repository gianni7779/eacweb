/* EAC - Orion in 3D: il robot sulla pedana, la stazione che gli cambia la batteria, la spina automatica e le due batterie.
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
  function tono() {                                      /* per Tank e Isolanti: AgX con un filo di contrasto in piu. Orion usa la resa neutra: i bianchi restano bianchi */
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
  function ombraTonda(rx, ry, forza) {
    var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(0,4,10,' + forza + ')'); r.addColorStop(.45, 'rgba(0,4,10,' + forza * .55 + ')'); r.addColorStop(1, 'rgba(0,4,10,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    var m = new T.Mesh(new T.PlaneGeometry(rx * 2, ry * 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); return m;
  }

  function pedana(colore) {
    var p = new T.Group(), base = new T.Mesh(new T.CylinderGeometry(.4, .42, .022, 96), new T.MeshLambertMaterial({ color: 0x0c2133 })), anello = new T.Mesh(new T.TorusGeometry(.392, .0032, 10, 128), new T.MeshBasicMaterial({ color: colore })), i; base.rotation.x = PI / 2; base.position.z = -.0112; base.receiveShadow = true; anello.position.z = .001; p.add(base, anello);
    for (i = 0; i < 48; i++) { var g = new T.Mesh(new T.PlaneGeometry(i % 12 ? .014 : .04, .0035), new T.MeshBasicMaterial({ color: colore, transparent: true, opacity: i % 12 ? .35 : .9 })); g.position.set(Math.cos(i / 24 * PI) * .355, Math.sin(i / 24 * PI) * .355, .0008); g.rotation.z = i / 24 * PI; p.add(g); }
    return p;
  }

  /* ---------- tela, dimensioni e ritmo: la qualita si adatta al dispositivo, il movimento no ---------- */
  function tela(box, conf) {
    var c = document.createElement('canvas'), ren, S = { scena: new T.Scene(), cam: new T.PerspectiveCamera(conf.fov, 1, .2, 30), visto: false, corre: false }, ultimo = 0, conta = 0, somma = 0, turno = false, dens = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0;
    c.setAttribute('aria-hidden', 'true'); ren = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, powerPreference: 'high-performance' }); tono(); ren.toneMapping = conf.neutro ? T.NeutralToneMapping : T.CustomToneMapping; ren.toneMappingExposure = conf.luce || 1; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; S.ren = ren; S.cam.up.set(0, 0, 1);
    var sole = new T.DirectionalLight(0xfff5ea, conf.sole || 2.4), o = sole.shadow.camera, r = conf.ombra; sole.castShadow = true; sole.shadow.mapSize.set(fine ? 2048 : 1024, fine ? 2048 : 1024); o.left = o.bottom = -r; o.right = o.top = r; o.near = .3; o.far = conf.lontano || 9; sole.shadow.bias = conf.bias || -.0012; sole.shadow.normalBias = conf.scarto || .012; sole.shadow.radius = 5; S.sole = sole; S.scena.add(sole, sole.target);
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
    function lascia(e) { if (!tocco) return; if (e.type === 'pointerup' && stato.tocco && Math.abs(e.clientX - tocco.x) + Math.abs(e.clientY - tocco.y) < 6) stato.tocco(); if (performance.now() - tocco.t > 90) stato.vel = 0; tocco = null; stato.preso = false; box.classList.remove('preso'); }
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

  /* ---------- Orion: vernice lucida, vetro e riflessi netti da studio ---------- */
  function studio(ren) {
    var s = new T.Scene(), p = new T.PMREMGenerator(ren), cielo = new T.Mesh(new T.SphereGeometry(12, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'varying vec3 p; void main() { float z = normalize( p ).z; vec3 c = mix( vec3( .035, .05, .07 ), vec3( .17, .22, .28 ), smoothstep( -.5, .15, z ) ); c = mix( c, vec3( .42, .47, .53 ), smoothstep( .1, 1., z ) ); gl_FragColor = vec4( c, 1. ); }' })); s.add(cielo);
    /* pannelli di luce attorno al robot: direzione (gradi dalla camera), altezza, distanza, misure, colore, forza */
    function l(az, z, d, w, h, c, k) { var a = -.62 + az * PI / 180, m = new T.Mesh(new T.PlaneGeometry(w, h), new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { c: { value: new T.Color(c).multiplyScalar(k) }, m: { value: new T.Vector2(w, h) } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'uniform vec3 c; uniform vec2 m; varying vec2 u; void main() { vec2 d = ( .5 - abs( u - .5 ) ) * m; float s = min( m.x, m.y ); float a = smoothstep( 0., s * .34, d.x ) * smoothstep( 0., s * .34, d.y ); gl_FragColor = vec4( c, a ); }' })); m.position.set(Math.cos(a) * d, Math.sin(a) * d, z); m.up.set(0, 0, 1); m.lookAt(0, 0, z * .35); s.add(m); }
    l(-44, 2.1, 3.4, 1.7, 2.3, 0xfffbf5, 7.6); l(56, .7, 3.6, .5, 3.6, 0xeaf5ff, 10); l(-88, .5, 3.6, .34, 3.4, 0xeef7ff, 11); l(12, 3.2, 1.7, 2.6, 1.5, 0xffffff, 5.6); l(142, .9, 3.4, .55, 3.6, 0xdcf1ff, 13); l(-140, .9, 3.4, .55, 3.6, 0xe2f4ff, 13); l(180, 3.0, 2.2, 3, 1.1, 0xe8f4ff, 5);
    var t = p.fromScene(s, .008, .1, 30).texture; p.dispose(); return t;
  }
  /* luce morbida dalla parte di chi guarda: schiarisce i bianchi in ombra */
  function luceDavanti(sc, x, y, z) { var l = new T.HemisphereLight(0xf4f9ff, 0x9fb0bf, .55); l.position.set(x, y, z); sc.add(l); }
  function vernici(env) {
    function m(o, fis) { return conAo(new (fis ? T.MeshPhysicalMaterial : T.MeshStandardMaterial)(Object.assign({ envMap: env }, o))); }
    return {
      visieraNera: new T.ShaderMaterial({
        uniforms: { opacita: { value: 1 } },
        vertexShader: `varying vec3 vista,n;
          varying float alto;
          void main(){
            vec4 p=modelViewMatrix*vec4(position,1.);
            vista=-p.xyz; n=normalMatrix*normal; alto=normal.z;
            gl_Position=projectionMatrix*p;
          }`,
        fragmentShader: `varying vec3 vista,n;
          varying float alto;
          uniform float opacita;
          float banda(float x,float centro,float r){
            float q=(x-centro)/r; return exp(-q*q);
          }
          void main(){
            float d=max(dot(normalize(n),normalize(vista)),0.);
            float luce=1.85*banda(d,.365,.058)+.095*banda(d,.34,.165)+.04*banda(d,.03,.13);
            luce+=.115*pow(max(alto,0.),2.1);
            gl_FragColor=vec4(vec3(.85,.915,1.)*luce,opacita);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`
      }),
      bottone: new T.MeshStandardMaterial({color:0x101419,roughness:.36,metalness:.1,envMap:env}),
      fianco: m({ metalness: 0, roughness: .34, clearcoat: 1, clearcoatRoughness: .035, transparent: true }, true),
      frontale: m({ metalness: 0, roughness: .25, clearcoat: 1, clearcoatRoughness: .025, transparent: true }, true),
      tessuto: new T.MeshStandardMaterial({ color:0x15191e, side:T.DoubleSide, roughness:.84, envMap:env, envMapIntensity:.7 }),
      guscio: m({ metalness: 0, roughness: .34, clearcoat: 1, clearcoatRoughness: .035, envMapIntensity: 1.02 }, true), lucido: m({ metalness: 0, roughness: .36, clearcoat: 1, clearcoatRoughness: .045, envMapIntensity: 1.1 }, true), vetro: m({ metalness: 0, roughness: .11, clearcoat: .64, clearcoatRoughness: .054, envMapIntensity: .65 }, true),
      grafite: m({ metalness: .45, roughness: .36, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.05 }, true), metallo: m({ metalness: .82, roughness: .32, clearcoat: .7, clearcoatRoughness: .1 }, true), gomma: m({ metalness: 0, roughness: .62, envMapIntensity: .8 }), mano: m({ metalness: .3, roughness: .4, clearcoat: .5, clearcoatRoughness: .16 }, true), luce: m({ metalness: 0, roughness: .3, emissive: 0x18c4ff, emissiveIntensity: 1.5 }),
      fume: m({ metalness: 0, roughness: .03, clearcoat: 1, clearcoatRoughness: .01, transparent: true, opacity: .2, depthWrite: false, envMapIntensity: .8 }, true)
    };
  }
  /* Emblema sul nero. Un millimetro ha la stessa scala sui due assi locali della testa. */
  var tramaViso;
  function viso(f) {
    var P=f.pos, N=f.nor, I=f.ix, p=[], i, j, a, est;
    for (i=0;i<I.length;i+=3) {
      est=true;
      for(j=0;j<3;j++) {
        a=I[i+j]*3;
        if(N[a]*(P[a]-.020)+N[a+1]*P[a+1]<.012 || P[a]<.012) est=false;
      }
      if(!est) continue;
      for(j=0;j<3;j++) {
        a=I[i+j]*3;
        p.push(P[a]+N[a]*.0003,P[a+1]+N[a+1]*.0003,P[a+2]+N[a+2]*.0003);
      }
    }
    var ge=new T.BufferGeometry(); ge.setAttribute('position',new T.Float32BufferAttribute(p,3));
    if(!tramaViso) {
      tramaViso=new T.TextureLoader().load('data:image/webp;base64,'+window.EAC_ORION.viso);
      tramaViso.colorSpace=T.SRGBColorSpace; tramaViso.anisotropy=8;
    }
    var m=new T.Mesh(ge,new T.ShaderMaterial({
      uniforms:{ t:{value:tramaViso}, forza:{value:1} },
      transparent:true, depthWrite:false, blending:T.AdditiveBlending, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2,
      vertexShader:'varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 p;
        uniform sampler2D t;
        uniform float forza;
        void main(){
          vec2 u=vec2(p.y/.1627+.5,(p.z-1.548)/.122+.5);
          if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) discard;
          gl_FragColor=vec4(texture2D(t,u).rgb*1.50*forza,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }));
    m.renderOrder=11; return m;
  }
  // Guaina in neoprene fra due parti mobili. Coordinate in mm nello spazio locale della parte superiore.
// La convenzione di uscita è YZX (visore) oppure XYZ (sito), in metri. Non richiede Three.js.
function preparaTelo(t,s=1,passoM=2,sub=5,xyz=false){
 const lato=s<0?-1:1, K=t.A.length, M0=t.A[0].p.length/3, ch=!!t.ch;
 if((ch?M0:M0-1)%passoM) passoM=1;
 const M=Math.ceil(M0/passoM), R=(K-1)*sub+1, B=3*M;
 const P=new Float64Array(K*B), L=new Float64Array(K-1);
 for(let k=0;k<K;k++){
  const p=t.A[k].p;
  for(let j=0;j<M;j++){
   const a=j*3*passoM, b=k*B+3*j;
   P[b]=p[a]; P[b+1]=lato*p[a+1]; P[b+2]=p[a+2];
   if(k) L[k-1]+=Math.hypot(P[b]-P[b-B],P[b+1]-P[b-B+1],P[b+2]-P[b-B+2])/M;
  }
 }
 // Coefficienti della curva di Hermite. Si calcolano una sola volta, usando le distanze iniziali.
 const W=[], I=new Uint32Array(6*(ch?M:M-1)*(R-1)); let n=0;
 for(let r=0;r<R;r++){
  const k=Math.min(K-2,Math.floor(r/sub)), u=r/sub-k, a=u*u, b=a*u, l=L[k], weights=new Float64Array(K);
  weights[k]=2*b-3*a+1; weights[k+1]=3*a-2*b;
  const derivata=(j,v)=>{
   const h=L[j-1]||0, g=L[j]||0;
   if(h){ const f=v*(g?g/(g+h):1)/h; weights[j-1]-=f; weights[j]+=f; }
   if(g){ const f=v*(h?h/(g+h):1)/g; weights[j]-=f; weights[j+1]+=f; }
  };
  derivata(k,l*(b-2*a+u)); derivata(k+1,l*(b-a));
  const w=[]; for(let j=0;j<K;j++) if(weights[j]) w.push([j*B,weights[j]]);
  W.push(w);
  if(r<R-1) for(let j=0;j<(ch?M:M-1);j++){
   const x=r*M+j,y=r*M+(j+1)%M;
   if(lato>0) I.set([x,y,y+M,x,y+M,x+M],n);
   else I.set([x,y+M,y,x,x+M,y+M],n);
   n+=6;
  }
 }
 const tubi=(t.tubi||[]).map(h=>({...h,c:[h.c[0],h.c[1]*lato]}));
 const q={K,M,R,B,P,W,tubi,ch,lato,sf:t.sf,g:[t.g[0],t.g[1]*lato,t.g[2]],a:t.A.map(h=>h.w),xyz,
  X:new Float64Array(P.length),V:new Float64Array(R*B),D:new Float64Array(12).fill(NaN),
  p:new Float32Array(R*B),n:new Float32Array(R*B),i:I};
 tendiTelo(q,[1,0,0,0,0,1,0,0,0,0,1,0]);
 return q;
}
function tendiTelo(q,D){
 let nuovo=false;
 for(let i=0;i<12;i++) if(!(Math.abs(q.D[i]-D[i])<(i%4===3?.02:.0002))){ nuovo=true; break; }
 if(!nuovo) return false;
 q.D.set(D);
 const {K,M,R,B,P,W,X,V,ch,lato}=q;
 if(q.sf){
  const [cx,cy,cz]=q.g, angle=Math.acos(Math.max(-1,Math.min(1,(D[0]+D[5]+D[10]-1)*.5)));
  let ax=D[9]-D[6],ay=D[2]-D[8],az=D[4]-D[1]; const f=1/(Math.hypot(ax,ay,az)+1e-12); ax*=f; ay*=f; az*=f;
  for(let k=0;k<K;k++){
   const a=angle*q.a[k], c=Math.cos(a),s=Math.sin(a);
   for(let i=k*B;i<(k+1)*B;i+=3){
    const x=P[i]-cx,y=P[i+1]-cy,z=P[i+2]-cz,u=(ax*x+ay*y+az*z)*(1-c);
    X[i]=cx+c*x+s*(ay*z-az*y)+ax*u;
    X[i+1]=cy+c*y+s*(az*x-ax*z)+ay*u;
    X[i+2]=cz+c*z+s*(ax*y-ay*x)+az*u;
   }
  }
 } else for(let k=0;k<K;k++){
  const w=q.a[k];
  for(let i=k*B;i<(k+1)*B;i+=3){
   const x=P[i],y=P[i+1],z=P[i+2];
   X[i]=x+w*(D[0]*x+D[1]*y+D[2]*z+D[3]-x);
   X[i+1]=y+w*(D[4]*x+D[5]*y+D[6]*z+D[7]-y);
   X[i+2]=z+w*(D[8]*x+D[9]*y+D[10]*z+D[11]-z);
  }
 }
 V.fill(0);
 for(let r=0;r<R;r++) for(const [a,w] of W[r]) for(let j=0;j<B;j++) V[r*B+j]+=w*X[a+j];
 // Due volumi di rispetto del gomito. Uno è fisso, l'altro segue l'avambraccio.
 for(let k=0;k<3;k++) for(const t of q.tubi) for(let i=0;i<V.length;i+=3){
  let x=V[i],y=V[i+1],z=V[i+2];
  if(t.l){
   const a=x-D[3],b=y-D[7],c=z-D[11];
   z=a*D[2]+b*D[6]+c*D[10];
   if(z<t.z[0]||z>t.z[1]) continue;
   x=a*D[0]+b*D[4]+c*D[8]; y=a*D[1]+b*D[5]+c*D[9];
  } else if(z<t.z[0]||z>t.z[1]) continue;
  x-=t.c[0]; y-=t.c[1];
  const f=(Math.abs(x)/(x>=0?t.a:t.a2))**t.n+(Math.abs(y)/t.b)**t.n;
  if(f>=1) continue;
  const g=1/Math.max(.45,f**(1/t.n))-1; x*=g; y*=g;
  if(t.l){ V[i]+=D[0]*x+D[1]*y; V[i+1]+=D[4]*x+D[5]*y; V[i+2]+=D[8]*x+D[9]*y; }
  else { V[i]+=x; V[i+1]+=y; }
 }
 const A=q.xyz?0:2,C=q.xyz?1:0,E=q.xyz?2:1;
 for(let r=0;r<R;r++) for(let j=0;j<M;j++){
  const i=B*r+3*j,l=j?i-3:ch?i+B-3:i,h=j+1<M?i+3:ch?i-B+3:i,a=r?i-B:i,b=r+1<R?i+B:i;
  const x=V[h]-V[l],y=V[h+1]-V[l+1],z=V[h+2]-V[l+2],u=V[b]-V[a],v=V[b+1]-V[a+1],w=V[b+2]-V[a+2];
  const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u,m=lato/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-20);
  q.p[i+A]=V[i]*.001; q.p[i+C]=V[i+1]*.001; q.p[i+E]=V[i+2]*.001;
  q.n[i+A]=nx*m; q.n[i+C]=ny*m; q.n[i+E]=nz*m;
 }
 return true;
}

  function vesti(R,M) {
    var guaine=[], dita=[], d=new T.Matrix4(), asse=new T.Quaternion(), geo=new T.Matrix4();
    window.EAC_ORION.teli.forEach(function (t) {
      [1,-1].forEach(function (s) {
        var l=s<0?'_R':'_L', a=R.n[t.l+l]||R.n[t.l], b=R.n[t.l2+l]||R.n[t.l2], q=preparaTelo(t,s,1,4,true);
        var g=new T.BufferGeometry();
        g.setAttribute('position',new T.BufferAttribute(q.p,3).setUsage(T.DynamicDrawUsage));
        g.setAttribute('normal',new T.BufferAttribute(q.n,3).setUsage(T.DynamicDrawUsage));
        g.setIndex(new T.BufferAttribute(q.i,1));
        var m=new T.Mesh(g,M.tessuto); m.castShadow=m.receiveShadow=true; m.frustumCulled=false; a.add(m);
        R.maglie.push(m); guaine.push({a:a,b:b,q:q,g:g});
      });
    });
    Object.keys(window.EAC_ORION.dita).forEach(function(k) {
      var dati=window.EAC_ORION.dita[k], r=dati[2];
      geo.set(r[0],-r[1],r[2],0,-r[3],r[4],-r[5],0,r[6],-r[7],r[8],0,0,0,0,1);
      var p=new T.Vector3().fromArray(dati[0]), q=new T.Vector3().fromArray(dati[1]); p.y*=-1; q.y*=-1;
      dita.push({o:R.n[k+'_R'],p:p,q:q,a:new T.Quaternion().setFromRotationMatrix(geo)});
    });
    var pos=new T.Vector3();
    R.vesti=function(aperta) {
      dita.forEach(function(v) {
        v.o.quaternion.slerpQuaternions(asse,v.a,aperta);
        v.o.position.copy(v.p).lerp(v.q,aperta).sub(pos.copy(v.p).applyQuaternion(v.o.quaternion));
      });
      R.tutto.updateWorldMatrix(true,true);
      guaine.forEach(function(v){
        var e=d.copy(v.a.matrixWorld).invert().multiply(v.b.matrixWorld).elements;
        if(tendiTelo(v.q,[e[0],e[4],e[8],e[12]*1000,e[1],e[5],e[9],e[13]*1000,e[2],e[6],e[10],e[14]*1000])) {
          v.g.attributes.position.needsUpdate=v.g.attributes.normal.needsUpdate=true;
          v.g.computeBoundingSphere();
        }
      });
    };
  }
  function pedanaLucida(env) {
    var p = new T.Group(), base = new T.Mesh(new T.CylinderGeometry(.43, .445, .02, 128), new T.MeshPhysicalMaterial({ color: 0x0a1522, metalness: .2, roughness: .38, clearcoat: 1, clearcoatRoughness: .08, envMap: env, envMapIntensity: .55 })), i, g; base.rotation.x = PI / 2; base.position.z = -.0102; base.receiveShadow = true; p.add(base);
    function anello(r, s, z, o) { var a = new T.Mesh(new T.RingGeometry(r, r + s, 160), new T.MeshBasicMaterial({ color: 0x46dcff, transparent: o < 1, opacity: o, toneMapped: false, depthWrite: false })); a.position.z = z; p.add(a); } anello(.418, .0045, .0008, 1); anello(.33, .0014, .0007, .28);
    for (i = 0; i < 72; i++) { g = new T.Mesh(new T.PlaneGeometry(i % 6 ? .009 : .02, .0022), new T.MeshBasicMaterial({ color: 0x46dcff, transparent: true, opacity: i % 6 ? .3 : .8, toneMapped: false, depthWrite: false })); g.position.set(Math.cos(i / 36 * PI) * .396, Math.sin(i / 36 * PI) * .396, .0008); g.rotation.z = i / 36 * PI; p.add(g); }
    return p;
  }

  /* ---------- il robot, con i suoi giunti: nome, da chi dipende, perno in mm, 1 = c'e anche a destra ---------- */
  var PERNI = [['busto', 'bacino', -9, 0, 0], ['collo', 'busto', -8, 0, 0], ['testa', 'collo', -8, 0, 1444.3], ['batteria', 'busto', 0, 0, 0], ['anca', 'bacino', -9, 94.6, 832.7, 1], ['coscia0', 'anca', -9, 94.6, 832.7, 1], ['coscia', 'coscia0', -9, 94.6, 0, 1], ['stinco', 'coscia', 4, 95.6, 478.5, 1], ['caviglia', 'stinco', -8, 110.6, 92.4, 1], ['piede', 'caviglia', -8, 110.6, 92.4, 1], ['punta', 'piede', 81.4, 0, 8.6, 1], ['spalla', 'busto', -3, 0, 1303.5, 1], ['braccio0', 'spalla', -3, 197.6, 1303.5, 1], ['braccio', 'braccio0', -8, 213.6, 0, 1], ['avamb', 'braccio', -13, 226.6, 1038.4, 1], ['polso0', 'avamb', -13, 226.6, 0, 1], ['polso1', 'polso0', -13, 226.6, 880, 1], ['mano', 'polso1', -13, 226.6, 827, 1]];
  function robot(forme, M, senza) {
    var R = { tutto: new T.Group(), n: {}, g: {}, maglie: [] }, n = R.n, g = R.g, G = PI / 180;
    function nodo(k, padre, x, y, z) { var o = new T.Group(), i = new T.Group(); o.position.set(x * .001, y * .001, z * .001); i.position.copy(o.position).negate(); o.add(i); padre.add(o); g[k] = o; n[k] = i; }
    nodo('bacino', R.tutto, -9, 0, 832.7); PERNI.forEach(function (p) { if (!p[5]) nodo(p[0], n[p[1]], p[2], p[3], p[4]); else [['_L', 1], ['_R', -1]].forEach(function (q) { nodo(p[0] + q[0], n[p[1] + q[0]] || n[p[1]], p[2], p[3] * q[1], p[4]); }); });
    nodo('maniglia', n.batteria, 0, 0, 0);
    Object.keys(window.EAC_ORION.dita).forEach(function (k) {
      ['_L','_R'].forEach(function (l) { nodo(k+l,n['mano'+l],0,0,0); });
    });
    forme.forEach(function (f) {
      if (senza && (f.nodo === senza || f.nodo === 'maniglia')) return; function metti(k, s) { var m = new T.Mesh(f.g || (f.g = geometria(f)), (f.nodo==='testa' && f.cl==='vetro') ? M.visieraNera : M[f.cl]); m.scale.y = s; m.castShadow = f.cl !== 'luce'; m.receiveShadow = true; n[k].add(m); R.maglie.push(m); }
      if (!f.v) metti(f.nodo, 1); else if (n[f.nodo]) { metti(f.nodo, 1); metti(f.nodo, -1); } else { metti(f.nodo + '_L', 1); metti(f.nodo + '_R', -1); }
      if (f.nodo === 'testa' && f.cl === 'vetro') n.testa.add(R.viso = viso(f));
    });
    R.radice = function (x, y, z, yaw, pitch, roll) { g.bacino.position.set((x - 9) * .001, y * .001, (832.7 + z) * .001); g.bacino.rotation.set(roll * G, pitch * G, yaw * G, 'ZYX'); };
    R.tronco = function (vy, ny, np) { g.busto.rotation.z = vy * G; g.collo.rotation.z = ny * G; g.testa.rotation.y = np * G; };
    R.gamba = function (c, hp, hr, hy, k, cp, cr, t) { var s = c === '_L' ? G : -G; g['anca' + c].rotation.y = -hp * G; g['coscia0' + c].rotation.x = hr * s; g['coscia' + c].rotation.z = hy * s; g['stinco' + c].rotation.y = k * G; g['caviglia' + c].rotation.y = -cp * G; g['piede' + c].rotation.x = cr * s; g['punta' + c].rotation.y = -t * G; };
    R.braccio = function (c, sp, sr, sy, e, fy, wp, wr) { var s = c === '_L' ? G : -G; g['spalla' + c].rotation.y = -sp * G; g['braccio0' + c].rotation.x = sr * s; g['braccio' + c].rotation.z = sy * s; g['avamb' + c].rotation.y = -(10.2 + e) * G; g['polso0' + c].rotation.z = fy * s; g['polso1' + c].rotation.y = -wp * G; g['mano' + c].rotation.x = wr * s; };
    /* Il pulsante nero chiude il foro del collare. */
    [[.0088,.0022,-.0671],[.0068,.0015,-.0677]].forEach(function(b) {
      var m=new T.Mesh(new T.CylinderGeometry(b[0],b[0],b[1],32),M.bottone);
      m.rotation.z=PI*.5; m.position.set(b[2],0,1.3948);
      m.castShadow=m.receiveShadow=true; n.busto.add(m); R.maglie.push(m);
    });
    vesti(R,M); return R;
  }
  /* movimenti veri, registrati dal programma del robot: 37 valori (bacino, busto, testa, gambe, braccia) dieci volte al secondo, uniti con una curva continua */
  var MOTO = {"hz":10,"n":210,"c":[[0],[0,0,0,0,0,0,0,0,0,0,0,0,0,25,35,27,18,11,6,4,2,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-25,-35,-27,-18,-13,-7,-3,-1,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-25,-35,-27,-18,-11,-6,-4,-2,-1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,25,35,27,18,11,6,4,2,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[-53,0,-1,0,0,-1,0,-1,0,-1,-1,0,0,-2,-2,-2,-2,0,-1,0,0,1,0,1,1,0,1,1,1,0,1,0,1,0,1,0,0,0,0,0,0,-1,0,0,-1,-1,0,1,1,1,0,1,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-1,0,-1,0,1,0,0,1,0,1,0,0,1,0,-1,-1,-1,0,-1,0,-1,0,-1,0,-1,0,-1,0,-1,-1,-1,0,-1,-1,0,-1,0,-1,0,0,0,0,1,0,1,0,1,1,1,0,1,1,1,0,1,0,0,1,0,0,0,0,1,1,1,1,0,0,0,-1,0,-1,0,-1,0,-1,0,-1,0,0,0,0,0,0,0,1,0,1,0,1,0,1,0,1,0,0,1,0,0,0,0,0,0,0,0,0,0],[0],[0],[0,0,0,0,0,0,0,0,0,0,0,0,0,1,2,2,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-1,-2,-2,-1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-1,-2,-2,-1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,2,2,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,-5,-7,-7,-6,-3,-3,-2,-1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,4,8,7,5,4,2,2,1,1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,7,12,10,8,6,3,3,1,1,1,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-10,-15,-14,-10,-8,-5,-3,-2,-1,-1,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-5,-6,-6,-5,-3,-2,-2,-1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,6,11,9,8,5,3,2,2,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,-20,-29,-25,-18,-13,-8,-5,-3,-2,-1,0,-1,0,0,0,0,0,0,0,0,0,0,17,29,26,19,13,8,5,3,2,1,0,1,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,29,44,38,28,18,12,7,5,2,2,1,0,0,0,1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,-1,-39,-58,-51,-37,-24,-16,-10,-6,-3,-2,-1,-1,0,0,-1,0,0,0,0,0,0,0,0,0,0,0,-17,-25,-22,-16,-11,-7,-4,-3,-1,-1,-1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,27,40,35,25,17,11,6,4,3,1,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0],[-1,0,0,0,0,0,0,0,0,0,0,3,5,4,3,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-3,-5,-3,-3,-2,-1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,8,6,4,3,2,0,1,0,1,0,0,0,0,0,0,-1,0,-1,0,0,-1,0,0,0,0,0,0,0,0,-10,-14,-12,-8,-5,-3,-2,-1,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,12,18,15,10,7,4,2,1,1,0,0,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,-7,-10,-9,-5,-4,-2,-2,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[54,0,1,0,0,0,1,0,0,1,0,0,1,0,-1,0,0,0,0,0,0,-1,0,0,-1,0,-1,0,-1,0,-1,0,0,-1,0,0,0,0,0,0,0,0,1,0,0,1,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,-1,0,0,0,-1,0,0,0,-1,0,2,2,1,1,1,0,1,0,0,1,0,0,1,0,0,1,0,1,0,0,1,0,0,1,0,0,0,-1,0,0,0,-1,0,-1,0,0,-1,0,-1,0,0,0,-1,0,0,0,0,0,-1,-2,-2,-1,0,-1,0,0,1,0,0,1,0,0,1,0,0,0,0,0,0,0,0,0,-1,0,0,-1,0,0,-1,0,0,0,-1,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,-3,-5,-3,-3,-1,-1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,5,3,3,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,5,3,3,1,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-3,-5,-3,-3,-1,-1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,1,0,0,0,0,0,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-1,0,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-1,-1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[104,0,1,0,1,0,1,1,0,1,0,1,0,0,0,0,0,0,0,-1,0,-1,-1,0,-1,-1,-1,-1,-1,-1,-1,0,-1,0,-1,0,0,0,0,0,0,1,0,1,0,1,1,1,2,2,1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,-1,0,-1,0,-1,0,-1,0,3,3,3,2,2,1,0,1,0,1,1,0,1,1,0,1,1,1,1,0,1,1,0,0,1,0,0,-1,0,-1,0,-1,-1,0,-1,-1,-1,-1,0,-1,-1,0,-1,0,0,0,0,0,-3,-4,-3,-2,-1,0,0,0,1,0,1,0,1,1,0,1,0,0,0,0,0,0,0,-1,0,-1,0,-1,-1,0,-1,0,-1,0,-1,0,0,0,0,0,0,0,0,0,0],[50,0,0,0,1,0,0,0,1,0,0,1,0,0,0,-1,0,0,0,0,0,0,-1,0,0,-1,0,-1,0,-1,0,0,-1,0,0,0,0,0,0,0,0,0,0,1,0,0,1,0,1,1,1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,-1,0,0,0,-1,0,0,0,1,2,1,1,1,0,1,0,0,0,1,0,0,1,0,0,1,0,1,0,0,1,0,0,0,0,0,0,0,-1,0,0,-1,0,0,-1,0,0,-1,0,0,-1,0,0,0,0,0,0,-1,-2,-2,-1,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,0,0,0,0,0,-1,0,0,-1,0,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,2,3,2,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-2,-2,-3,-1,-1,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-2,-3,-2,-1,-1,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,3,1,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0],[54,0,1,0,0,0,1,0,0,1,0,0,1,2,2,2,2,0,1,0,0,0,-1,0,0,-1,0,-1,0,0,-1,0,0,-1,0,0,0,0,0,0,0,0,1,0,0,1,0,-1,-2,-2,-1,-1,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,-1,0,0,0,-1,0,0,0,-1,0,-1,-1,0,-1,0,0,0,0,0,1,0,0,1,0,1,0,1,0,1,0,1,0,0,0,0,0,0,0,0,0,-1,0,-1,0,0,-1,0,-1,0,-1,0,0,-1,0,0,0,0,0,1,1,0,1,0,1,0,0,1,0,0,1,0,0,1,0,0,0,0,0,0,0,0,0,-1,0,0,-1,0,0,-1,0,0,0,-1,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,3,5,3,3,1,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-3,-5,-3,-3,-1,-1,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-3,-5,-3,-3,-1,-1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,5,3,3,1,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,-1,0,-1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,-1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[104,0,1,0,1,0,1,1,0,1,0,1,1,3,5,4,3,1,1,0,0,0,-1,0,-1,-1,-1,-1,0,-1,-1,-1,0,0,-1,0,0,0,0,0,0,1,0,0,1,1,0,-2,-3,-3,-2,-2,-2,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,-1,0,-1,0,-1,0,-1,0,-2,-2,-1,-1,0,0,0,0,1,0,1,0,1,1,1,1,1,1,1,1,0,1,0,1,0,0,0,0,-1,0,-1,-1,-1,-1,-1,-1,0,-1,-1,-1,-1,0,-1,0,0,0,0,0,1,2,1,1,1,1,0,1,1,0,1,0,1,1,0,1,0,0,0,0,0,0,0,-1,0,-1,0,-1,-1,0,-1,0,-1,0,-1,0,0,0,0,0,0,0,0,0,0],[50,0,0,0,1,0,0,0,1,0,0,1,0,2,2,2,1,1,0,0,0,0,0,0,-1,0,-1,0,0,-1,0,0,-1,0,0,0,0,0,0,0,0,0,0,1,0,0,1,-2,-1,-2,0,-2,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,-1,0,0,0,-1,0,0,0,-1,-1,-1,0,0,0,0,0,0,0,1,0,0,1,0,1,0,1,0,0,1,0,0,1,0,0,0,-1,0,0,0,-1,0,-1,0,-1,0,0,-1,0,0,-1,0,0,0,0,0,0,0,1,1,0,1,0,0,1,0,0,1,0,0,0,1,0,0,0,0,0,0,0,0,0,0,-1,0,0,-1,0,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,-2,-3,-2,-1,-1,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,3,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,3,2,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-2,-2,-3,-1,-1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0],[4,-1,-1,0,-1,-1,-1,-1,-1,0,-1,-1,0,0,-1,0,0,0,1,0,1,0,1,1,0,1,1,1,1,1,0,1,1,0,0,1,0,0,0,-1,0,-1,0,-1,-1,0,-1,-1,-1,-1,-1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-1,-1,0,0,0,1,1,0,1,1,1,1,0,1,0,1,0,0,0,0,-1,0,-1,0,-1,-1,-1,0,-1,-1,-1,-1,-1,0,-1,0,-1,0,0,0,0,1,0,1,0,1,1,1,1,0,1,1,1,1,0,1,0,1,0,0,0,0,-1,0,-1,0,-1,-1,-1,-1,0,-1,-1,-1,-1,0,-1,0,-1,0,0,0,0,1,0,1,0,1,1,1,1,1,0,1,1,1,0,1,0,0,0,0,-1,0,0,0,0],[24,0,0,-1,0,-1,0,0,-1,0,0,0,-1,0,0,0,0,0,0,0,1,0,0,0,1,0,1,0,0,1,0,0,0,1,0,0,0,0,0,0,0,-1,0,0,-1,0,0,-1,0,0,-1,0,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,1,0,0,1,0,0,1,0,0,0,1,0,0,0,0,0,0,0,-1,0,0,-1,0,0,-1,0,0,-1,0,0,0,-1,0,0,0,0,0,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,0,0,0,0,0,0,-1,0,0,-1,0,0,-1,0,0,-1,0,0,-1,0,0,0,0,0,0,0,1,0,0,0,1,0,0,1,0,0,1,0,0,0,1,0,-1,0,0,0,0,0,0],[0],[50],[0],[0],[0],[4,-1,-1,0,-1,-1,-1,-1,-1,0,-1,-1,0,0,-1,0,0,0,1,0,1,0,1,1,0,1,1,1,1,1,0,1,1,0,0,1,0,0,0,-1,0,-1,0,-1,-1,0,-1,-1,-1,-1,-1,2,2,6,13,20,28,33,37,37,35,30,23,15,8,3,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-1,-4,-12,-22,-30,-37,-42,-40,-37,-29,-20,-10,-4,-2,-2,0,0,0,1,1,0,1,1,1,1,0,1,0,1,0,0,0,0,-1,0,-1,0,-1,-1,-1,0,-1,-1,-1,-1,-1,0,-1,0,-1,0,0,0,0,1,0,1,0,1,1,1,1,0,1,1,1,1,0,1,0,1,0,0,0,0,-1,0,-1,0,-1,-1,-1,-1,0,-1,-1,-1,-1,0,-1,0,-1,0,0,0,0,1,0,1,0,1,1,1,1,1,0,1,1,1,0,1,0,0,0,0,-1,0,0,0,0],[24,0,0,-1,0,-1,0,0,-1,0,0,0,-1,0,0,0,0,0,0,0,1,0,0,0,1,0,1,0,0,1,0,0,0,1,0,0,0,0,0,0,0,-1,0,0,-1,0,0,-1,0,0,-1,0,3,13,27,45,61,73,81,82,77,66,50,36,23,10,-3,-11,-9,-3,6,11,12,7,-2,-10,-12,-10,-2,7,11,12,6,-3,-9,-12,-7,2,6,3,0,-10,-26,-47,-67,-83,-91,-90,-80,-64,-44,-23,-9,-3,0,0,0,1,0,0,1,0,0,1,0,0,0,1,0,0,0,0,0,0,0,-1,0,0,-1,0,0,-1,0,0,-1,0,0,0,-1,0,0,0,0,0,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,0,0,0,0,0,0,-1,0,0,-1,0,0,-1,0,0,-1,0,0,-1,0,0,0,0,0,0,0,1,0,0,0,1,0,0,1,0,0,1,0,0,0,1,0,-1,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,12,26,41,57,69,76,77,72,62,47,31,17,6,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-2,-9,-25,-44,-63,-77,-85,-85,-75,-60,-41,-22,-8,-3,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[50,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,7,27,55,86,112,127,130,119,95,66,35,22,38,33,-14,-56,-63,-36,9,50,68,53,13,-33,-63,-64,-34,12,52,68,51,10,-35,-63,-49,-3,24,19,7,-5,-26,-55,-86,-112,-127,-130,-119,-95,-66,-35,-14,-4,-2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],[0],[0],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,-1,-18,-35,-16,20,46,49,27,-7,-37,-51,-40,-10,25,48,47,26,-10,-39,-51,-38,-7,27,42,25,-3,-11,-5,-2,-1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]]};
  function movimento() {
    var n = MOTO.n, C = MOTO.c.map(function (c) { if (c.length === 1) return c[0] / 10; var o = new Float32Array(n), a = 0; c.forEach(function (d, i) { a += d; o[i] = a / 10; }); return o; });
    return function (t, o) { var x = (t * MOTO.hz) % n, i, u, k, c, a, b, d, e; if (x < 0) x += n; i = Math.floor(x); u = x - i; for (k = 0; k < C.length; k++) { c = C[k]; if (typeof c === 'number') { o[k] = c; continue; } a = c[(i + n - 1) % n]; b = c[i]; d = c[(i + 1) % n]; e = c[(i + 2) % n]; o[k] = b + .5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a))); } return o; };
  }

  /* ---------- apertura: Orion sulla pedana ---------- */
  function eroe(box) {
    var stato = { ang: -.16, meta: -.16, el: .05, metaEl: .05, vel: 0, auto: 0 }, S = {}, mira = { x: 0, y: 0, a: 0, b: 0 }, inizio = 0;
    function avvia() {
      T = window.THREE; return apri('EAC_ORION').then(function (forme) {
        var t = S.t = tela(box, { fov: 25, ombra: 1.1, sole: 1.75, luce: 1.0, neutro: true, bias: -.0006, scarto: .008 }), env = studio(t.ren), M = vernici(env), R = robot(forme, M), piatto = new T.Group(), leggiMoto = movimento(), Q = new Float32Array(37), Q0 = new Float32Array(37), tempo = 2.2, misto = 1; t.visto = S.visto;
        piatto.add(R.tutto, pedanaLucida(env)); [1, -1].forEach(function (s) { var o = ombraTonda(.17, .095, .9); o.position.set(.04, .112 * s, .0012); piatto.add(o); }); t.scena.add(piatto);
        t.sole.position.set(1.2, -2.7, 3.6); t.sole.target.position.set(0, 0, .8); t.sole.color.set(0xfffaf4); luceDavanti(t.scena, 2.6, -1.7, .7); trascina(box, stato, [-.08, .5]);
        stato.tocco = function () { if (misto < 1) return; Q0.set(Q); misto = 0; tempo = 4.95; S.saluto = true; };        /* un tocco e saluta */
        box.addEventListener('keydown', function(e){ if(e.key==='Enter'||e.key===' '){e.preventDefault();stato.tocco();} });
        window.addEventListener('pointermove', function (e) { if (!fine) return; var r = box.getBoundingClientRect(); mira.x = limita((e.clientX - r.left - r.width / 2) / 700, -1, 1); mira.y = limita((e.clientY - r.top - r.height * .16) / 600, -1, 1); }, { passive: true });
        t.passo = function (dt, ora) {
          inizio += dt; stato.passo(dt, fermo || stato.fermo || inizio < 6.4 ? 0 : .3); piatto.rotation.z = stato.ang; var d = 4.36 * Math.max(1, .675/t.cam.aspect), e = stato.el, c = -.62; t.cam.position.set(Math.cos(c) * Math.cos(e) * d, Math.sin(c) * Math.cos(e) * d, .806 + Math.sin(e) * d); t.cam.lookAt(0, 0, .806);
          if (!fermo || S.saluto) tempo += dt; if (S.saluto && tempo>10.9) S.saluto=false; leggiMoto(fermo && !S.saluto ? 0 : tempo, Q); if (misto < 1) { misto = Math.min(1, misto + dt / .7); var x = morbida(misto, 0, 1), i; for (i = 0; i < 37; i++) Q[i] = Q0[i] + (Q[i] - Q0[i]) * x; }
          var k = fermo ? 0 : 1 - Math.exp(-3.5 * dt), davanti = Math.max(0, Math.cos(stato.ang + .62)); mira.a += (mira.x * 30 * davanti - mira.a) * k; mira.b += (mira.y * 10 * davanti - mira.b) * k;
          R.radice(Q[0], Q[1], Q[2], Q[3], Q[4], Q[5]); R.tronco(Q[6] + mira.a * .16, limita(Q[7] + mira.a * .84, -58, 58), limita(Q[8] + mira.b, -18, 22)); R.gamba('_L', Q[9], Q[10], Q[11], Q[12], Q[13], Q[14], Q[15]); R.gamba('_R', Q[16], Q[17], Q[18], Q[19], Q[20], Q[21], Q[22]); R.braccio('_L', Q[23], Q[24], Q[25], Q[26], Q[27], Q[28], Q[29]); R.braccio('_R', Q[30], Q[31], Q[32], Q[33], Q[34], Q[35], Q[36]); R.viso.material.uniforms.forza.value = fermo ? 1 : .96 + .04 * Math.sin(ora * 1.7); R.vesti(morbida(Q[31],4,65));
        };
        S.R = R; S.M = M; if (box.dataset.foto) { stato.fermo = true; }
        return t.parti();
      });
    }
    window.EAC_ORION_GIRO = function (a) { if (a !== undefined) { stato.ang = stato.meta = a; stato.vel = 0; stato.fermo = true; } return { ang: stato.ang, meta: stato.meta, vel: stato.vel }; };
    window.EAC_ORION_GIRO.s = S;
    osserva(box, function () { script(box.dataset.three).then(function () { return script(box.dataset.dati); }).then(avvia).catch(function (e) { box.classList.add('senza'); if (window.console) console.warn('3D non disponibile', e); }); }, S);
  }

  /* ---------- la stazione: cambio, aggancio della spina automatica e autonomia ---------- */
  function stazione(sez) {
    var box = sez.querySelector('.v3d'), X = window.EAC_ORION_TESTI, info = sez.querySelector('.v3d-info'), tasti = [].slice.call(sez.querySelectorAll('[data-scena]')), play = sez.querySelector('[data-fai="play"]'), en = sez.querySelector('.carica'), tags = [].slice.call(sez.querySelectorAll('.etichetta')), S = {};
    var st = { sc: 0, t: .5, suona: !fermo, passo: -1 }, stato = { ang: 0, meta: 0, el: 0, metaEl: 0, vel: 0, auto: 0 }, applica, avviato = false;
    /* camera: secondo, direzione dal punto guardato, punto guardato, altezza inquadrata in metri */
    var SCENE = [
      { dur: 22.5, passi: [0, 1.9, 4.7, 9.3, 13, 16.9, 19.3], cam: [[0, [.62, -2.4, .62], [-.17, 0, .82], 1.98], [2.2, [-.5, -2.3, .85], [-.21, -.02, 1.17], .98], [4.6, [-.7, -2.2, .8], [-.17, 0, 1.18], .78], [8.4, [-.95, -2.1, .95], [-.25, 0, 1.19], .86], [12.6, [-1.15, -2.0, 1.2], [-.25, 0, 1.18], .92], [16.4, [-.75, -2.15, .8], [-.17, 0, 1.18], .82], [18.6, [-.2, -2.35, .7], [-.19, 0, 1.1], 1.2], [21, [.62, -2.4, .62], [-.17, 0, .82], 1.98], [22.5, [.62, -2.4, .62], [-.17, 0, .82], 1.98]] },
      { dur: 16.5, passi: [0, 3.35, 6, 12.8], cam: [
        [0, [.35,-2.4,.55],[-.15,0,.84],1.96],
        [2.4, [-.1,-2.3,.28],[-.22,-.03,1.103],.56],
        [3.7, [-.12,-2.25,.03],[-.155,-.034,1.08],.34],
        [5.4, [-.10,-2.25,.10],[-.101,-.034,1.077],.187],
        [6.3, [-.12,-2.25,.10],[-.101,-.034,1.077],.187],
        [8.6, [.36,-2.35,.35],[-.06,0,1.127],.89],
        [11.4, [.68,-2.3,.37],[-.06,0,1.127],.9],
        [12.95, [-.04,-2.35,.2],[-.145,-.034,1.077],.34],
        [14.2, [.04,-2.35,.3],[-.21,-.034,1.106],.63],
        [16, [.35,-2.4,.55],[-.15,0,.84],1.96],
        [16.5, [.35,-2.4,.55],[-.15,0,.84],1.96]
      ] },
      { dur: 18, passi: [0, 3, 6.8, 10.4], cam: [[0, [1.9, -1.4, .3], [0, 0, .84], 1.96], [3, [1.5, -1.8, .4], [0, 0, 1.17], .92], [6.4, [.2, -2.35, .42], [0, 0, 1.17], .86], [10.4, [-1.2, -2.0, .45], [0, 0, 1.17], .88], [14.4, [-1.9, -1.2, .4], [0, 0, 1.15], 1.0], [18, [-1.2, -2.05, .3], [0, 0, .84], 1.96]] }
    ];
    function camera(sc, t, cam) {
      var c = SCENE[sc].cam, i = 0; while (i < c.length - 2 && t > c[i + 1][0]) i++; var a = c[i], b = c[i + 1], k = morbida(t, a[0], b[0]);
      function m(x, y) { return x + (y - x) * k; } function sf(d) { var r = Math.hypot(d[0], d[1], d[2]); return [Math.atan2(d[1], d[0]), Math.asin(d[2] / r)]; }
      var p = sf(a[1]), q = sf(b[1]), az = m(p[0], q[0]) + stato.ang, el = limita(m(p[1], q[1]) + stato.el, -.02, 1.35), h = m(a[3], b[3]), f = Math.max(h, h * .86 / cam.aspect, h * (1+.36*morbida(h,1.15,1.9)*(1-morbida(cam.aspect,.86,1.1)))), d = f / 2 / Math.tan(cam.fov * PI / 360);
      var x = m(a[2][0], b[2][0]), y = m(a[2][1], b[2][1]), z = m(a[2][2], b[2][2]); cam.position.set(x + Math.cos(az) * Math.cos(el) * d, y + Math.sin(az) * Math.cos(el) * d, z + Math.sin(el) * d); cam.lookAt(x, y, z);
    }
    function costruisci(forme, base) {
      var t = S.t = tela(box, { fov: 26, ombra: 1.3, bias: -.0008, scarto: .012, sole: 1.75, luce: 1.0, neutro: true, misura: function (cam, w, h) { cam.setViewOffset(w, h, 0, w < 620 ? h * .072 : h * .045, w, h); } }), env = studio(t.ren), M = vernici(env), MR = vernici(env), R = robot(forme, MR, 'batteria'), N = {}, i; Object.keys(MR).forEach(function (k) { MR[k].transparent = true; }); t.visto = S.visto; t.cam.near=.04; t.scena.add(R.tutto); R.radice(0, 0, 0, 0, 0, 0); R.gamba('_L', 0, 0, 0, 0, 0, 0, 0); R.gamba('_R', 0, 0, 0, 0, 0, 0, 0);
      var ambra = new T.Color(0xff8a1c), ciano = new T.Color(0x18c4ff), verde = new T.Color(0x35f0a0), tmp = new T.Color(), v = new T.Vector3(), tutta = new T.Group(); t.scena.add(tutta);
      function luce() { return conAo(new T.MeshStandardMaterial({ emissive: 0x18c4ff, emissiveIntensity: 1.5, roughness: .3, envMap: env })); }
      var LS = luce();
      base.forEach(function (f) {
        var k = f.nodo, G = N[k], m; if (!G) { G = N[k] = new T.Group(); G.userData.d = new T.Group(); G.add(G.userData.d); if (k === 'gancio') { G.position.set(-.118, 0, 1.139); G.userData.d.position.copy(G.position).negate(); } tutta.add(G); }
        m = new T.Mesh(geometria(f), f.cl === 'luce' && k === 'st' ? LS : M[f.cl]); m.castShadow = f.cl !== 'luce' && f.cl !== 'fume'; m.receiveShadow = true; if (f.cl === 'fianco' || f.cl === 'frontale') { m.renderOrder = 4; m.userData.pannello=true; } G.userData.d.add(m);
      });
      /* due batterie: quella nel robot e quella pronta nel cassetto, ognuna con le sue luci */
      function pacco() { var g = new T.Group(), l = luce(); forme.forEach(function (f) { if (f.nodo !== 'batteria' && f.nodo !== 'maniglia') return; var m = new T.Mesh(f.g || (f.g = geometria(f)), f.cl === 'luce' ? l : M[f.cl]); m.castShadow = m.receiveShadow = true; if(f.nodo==='maniglia') g.userData.barra=m; g.add(m); }); g.userData.l = l; t.scena.add(g); return g; }
      var A = pacco(), B = pacco();
      /* Il cassetto e il secondo pacco si alleggeriscono durante il cambio:
         la vista laterale mostra anche la batteria che sta dietro. */
      [N.cassetto,B].forEach(function(gr){
        var materiali=gr.userData.velo=[];
        gr.traverse(function(o) {
          if(!o.isMesh) return;
          var mat=o.material;
          if(mat!==gr.userData.l) {
            var copia=mat.clone();
            copia.onBeforeCompile=mat.onBeforeCompile; copia.customProgramCacheKey=mat.customProgramCacheKey;
            o.material=copia;
          }
          o.material.transparent=true; materiali.push(o.material);
        });
      });
      function sfuma(gr,op) {
        gr.userData.velo.forEach(function (x) { x.opacity=op; x.depthWrite=op>.985; });
        gr.traverse(function(o){ if(o.isMesh){ o.castShadow=op>.5; o.renderOrder=op>.985?0:2; } });
      }
      /* La catena segue la slitta, dalla base verso la spina. Ogni maglia rimane rigida. */
      var catena = new T.InstancedMesh(new T.BoxGeometry(.019,.0165,.014),new T.MeshStandardMaterial({color:0x15191e,roughness:.5,envMap:env}),12);
      catena.frustumCulled=false; catena.castShadow=catena.receiveShadow=true; tutta.add(catena);
      var maglia=new T.Matrix4(), gPrima=Infinity;
      function muoviCatena(g){
        if (gPrima===g) return; gPrima=g;
        var xm=g-92, xb=(-305+xm+PI*28-240)*.5, l=-305-xb;
        function punto(u) {
          if(u<=l) return [-305-u,1017.5];
          if(u<=l+PI*28){var a=(u-l)/28; return [xb-28*Math.sin(a),1045.5-28*Math.cos(a)];}
          return [xb+u-l-PI*28,1073.5];
        }
        var a=punto(0);
        for(var j=0;j<12;j++){
          var b=punto((j+1)*20);
          maglia.makeRotationY(-Math.atan2(b[1]-a[1],b[0]-a[0]));
          maglia.setPosition((a[0]+b[0])*.0005,-.06875,(a[1]+b[1])*.0005);
          catena.setMatrixAt(j,maglia); a=b;
        }
        catena.instanceMatrix.needsUpdate=true;
      }
      /* Il comando della leva ruota il gancio intorno al perno della slitta. */
      function angoloGancio(apri) {
        var rad=PI/180, a=(35-29.5*apri)*rad;
        var qx=-151+12*Math.cos(a),qz=1083.5+12*Math.sin(a),lung=Math.hypot(-11+12*Math.cos(35*rad),-61+12*Math.sin(35*rad));
        var b=0;
        while(b<30*rad && Math.hypot(qx+118+22*Math.cos(b)+5.5*Math.sin(b),qz-1139+22*Math.sin(b)-5.5*Math.cos(b))>lung+.02) b+=.05*rad;
        return -b;
      }
      /* Con la spina inserita l'indicatore luminoso segue il percorso verso il pacco batterie. */
      var curva = new T.CubicBezierCurve3(new T.Vector3(-.171,-.069,1.074),new T.Vector3(-.098,-.087,1.064),new T.Vector3(-.034,-.087,1.062),new T.Vector3(-.030,-.081,1.173));
      /* le batterie in forma di blocchi: 0 = quella che si sfila, 1 = quella fissa attorno */
      var vis = { value: 0 }, ore = { value: 0 }, liv = [{ value: 0 }, { value: 0 }], acc = [{ value: 1 }, { value: 1 }], blocchi = new T.Group();
      [[0, -6, 0, 1184.5, 142, 130, 135], [1, 0, 81.5, 1182, 142, 21.5, 130], [1, 0, -81.5, 1182, 142, 21.5, 130], [1, 88, 0, 1236, 21.5, 142, 21.5]].forEach(function (b) {
        var m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { liv: liv[b[0]], acc: acc[b[0]], vis: vis, ore: ore, z0: { value: 1.117 }, z1: { value: 1.252 }, c: { value: new T.Color(b[0] ? 0x3cf0a6 : 0x29c4ff) }, m: { value: new T.Vector3(b[4], b[5], b[6]).multiplyScalar(.0005) } }, vertexShader: 'varying vec3 p; varying vec3 o; varying vec3 q; varying vec3 e; void main() { o = position; p = ( modelMatrix * vec4( position, 1. ) ).xyz; q = normalMatrix * normal; vec4 m = modelViewMatrix * vec4( position, 1. ); e = - m.xyz; gl_Position = projectionMatrix * m; }',
          fragmentShader: 'uniform float liv, vis, ore, z0, z1, acc; uniform vec3 c, m; varying vec3 p; varying vec3 o; varying vec3 q; varying vec3 e; void main() { float z = ( p.z - z0 ) / ( z1 - z0 ), f = 1. - smoothstep( liv - .012, liv + .012, z ), b = pow( 1. - abs( dot( normalize( q ), normalize( e ) ) ), 1.6 ); vec3 d = m - abs( o ); float s = d.x + d.y + d.z - min( d.x, min( d.y, d.z ) ) - max( d.x, max( d.y, d.z ) ); float filo = 1. - smoothstep( .0008, .0022, s ); float onda = .5 + .5 * sin( z * 24. - ore * 4. ); float a = f * ( .5 + .1 * onda + .3 * b ) + ( 1. - f ) * ( .1 + .35 * b ); a += .7 * exp( - abs( z - liv ) * 40. ) * step( .01, liv ) * step( liv, .99 ); a = max( a, filo * .95 ); gl_FragColor = vec4( c * ( .85 + .5 * b + .8 * filo ), clamp( a, 0., 1. ) * vis * acc ); }' });
        var o = new T.Mesh(new T.BoxGeometry(b[4] * .001, b[5] * .001, b[6] * .001), m); o.position.set(b[1] * .001, b[2] * .001, b[3] * .001); o.renderOrder = 5 + b[0]; blocchi.add(o);
      }); R.n.busto.add(blocchi);
      /* corpo in trasparenza: prima la profondita, poi il bordo luminoso, cosi si vede solo la superficie davanti */
      var prof = new T.MeshBasicMaterial({ side:T.DoubleSide, colorWrite: false, transparent: true }), alone = new T.ShaderMaterial({ side:T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { vis: vis }, vertexShader: 'varying vec3 q; varying vec3 e; void main() { q = normalMatrix * normal; vec4 m = modelViewMatrix * vec4( position, 1. ); e = - m.xyz; gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform float vis; varying vec3 q; varying vec3 e; void main() { float b = pow( 1. - abs( dot( normalize( q ), normalize( e ) ) ), 2.2 ); gl_FragColor = vec4( vec3( .2, .7, 1. ), b * .7 * vis ); }' }), veli = [], TRONCO = { bacino: 1, busto: 1 };
      R.maglie.forEach(function (m) { var k = '', n; for (n in R.n) if (R.n[n] === m.parent) k = n; if (m.material === MR.gomma && (k === 'busto' || k === 'bacino')) { m.userData.dentro = true; return; } [prof, alone].forEach(function (x, n) { var o = new T.Mesh(m.geometry, x); o.scale.copy(m.scale); o.position.copy(m.position); o.quaternion.copy(m.quaternion); o.visible = false; o.renderOrder = n ? 9 : 7; m.parent.add(o); veli.push(o); }); });
      /* scintille di energia lungo il cavo */
      var nS = 40, pS = new Float32Array(nS * 3), gS = new T.BufferGeometry(); gS.setAttribute('position', new T.BufferAttribute(pS, 3)); var mS = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 0 }, d: { value: 1 } }, vertexShader: 'uniform float d; void main() { vec4 m = modelViewMatrix * vec4( position, 1. ); gl_Position = projectionMatrix * m; gl_PointSize = d / - m.z; }', fragmentShader: 'uniform float k; void main() { float r = length( gl_PointCoord - .5 ) * 2.; float a = exp( - r * r * 5. ) - .007; if ( a <= 0. ) discard; gl_FragColor = vec4( mix( vec3( .1, .75, 1. ), vec3( 1. ), a * a * .8 ), a * k ); }' }), punti = new T.Points(gS, mS); punti.frustumCulled = false; punti.renderOrder = 10; t.scena.add(punti);
      var pav = new T.Mesh(new T.CircleGeometry(1.7, 64), new T.ShadowMaterial({ opacity: .4 })), o1 = ombraTonda(.95, .72, .62), o2 = ombraTonda(.3, .27, .8); pav.receiveShadow = true; t.scena.add(o1, o2, pav);
      t.sole.position.set(.7, -2.8, 3.6); t.sole.target.position.set(-.16, 0, .75); t.sole.color.set(0xfffaf4); luceDavanti(t.scena, .2, -3, .9); trascina(box, stato, [-.5, .6]);
      function stadio(m, c, k) { m.emissive.copy(c); m.emissiveIntensity = k; }
      applica = function (sc, s, ora) {
        var f = morbida, g = -345, apri = 1, bA = 0, bB = 215, cy = -75, presa = 0, aggA = 0, aggB = 0, trasparenza = 0, ghost = 0, livello = .21, flusso = 0, cs = ciano, tag = 0, l0 = 1, l1 = 1, braccio = 0, sola = sc === 2, fuoriA = false;
        if (sc === 0) {
          trasparenza=f(s,.65,2.1)*(1-f(s,18.3,20.2));
          braccio=trasparenza*.8;
          g=-345+259*f(s,1.7,3.8); apri=1-f(s,3.8,4.3);
          aggA=10*f(s,4.3,4.8)*(1-f(s,8,8.35));
          if(s>4.3){ bA=229*f(s,4.8,8)-14*f(s,8.35,8.85); g=-86-bA-aggA; }
          if(s>8.85){ apri=f(s,8.85,9.23); g=-301-44*f(s,9.23,9.75); }
          cy=-75+150*f(s,9.75,12);
          if(s>12){ g=-345+44*f(s,12,12.55); apri=1-f(s,12.55,13); }
          if(s>13){ aggB=10*f(s,13,13.3)*(1-f(s,13.63,13.92)); bB=215+14*f(s,13.3,13.63)-229*f(s,13.92,16.6); g=-86-bB-aggB; }
          if(s>16.7){ apri=f(s,16.7,17.1); g=-86-259*f(s,17.1,19); }
          fuoriA = s > 4.9 && s < 16.5; livello = s < 10 ? .21 : 1; tag = f(s, 2.6, 3.4) * (1 - f(s, 19, 19.8)); cs = s > 1.5 && s < 19 ? ambra : s >= 19 ? verde : ciano;
        }
        if (sc === 1) {
          presa=f(s,2.15,5.55)*(1-f(s,12.95,14.95));
          g=-345+259*presa;
          trasparenza=f(s,.75,2.1)*(1-f(s,14.1,15.7));
          braccio=trasparenza;
          ghost=f(s,6.35,8)*(1-f(s,11.38,12.67));
          flusso=f(s,5.65,6.35)*(1-f(s,12.1,12.7));
          livello=.10+.90*(f(s,6,12)*.55+limita((s-6)/6,0,1)*.45);
          cs=livello>.995?verde:ciano; liv[0].value=liv[1].value=livello;
        }
        if (sc === 2) { ghost = f(s, 1, 2.8) * (1 - f(s, 15.6, 17.2)); liv[0].value = f(s, 2.8, 5); liv[1].value = f(s, 6.6, 8.8); l0 = 1 - .72 * f(s, 6.2, 7) * (1 - f(s, 10, 11)); l1 = .22 + .78 * f(s, 6.2, 7); tag = 1; }
        ora = st.t; var q = ora * .66, m = fermo ? 0 : 1; R.tronco(0, Math.sin(q) * 5 * m, 2 + Math.sin(q * 1.3 + 1) * 2 * m); R.braccio('_L', 0, 3, 0, 5, 0, 0, 0); R.braccio('_R', 14 * braccio, 3 + 33 * braccio, 0, 5 + 34 * braccio, 0, 0, 0); R.viso.material.uniforms.forza.value = (.96 + .04 * Math.sin(ora * 1.7)) * (1 - .65 * ghost); R.vesti(0);
        tutta.visible = !sola; o1.visible = !sola; o2.visible = sola; o1.position.set(-.165, 0, -.0125); o2.position.set(.03, 0, .001); pav.position.z = sola ? 0 : -.013;
        N.slitta.position.x=(g+86)*.001;
        N.spina.position.x=(g+86+limita(-86-g,0,3.5))*.001;
        N.gancio.position.x=(g-32)*.001; N.gancio.rotation.y=angoloGancio(apri);
        N.cassetto.position.y=cy*.001;
        A.userData.barra.position.x=-aggA*.001; B.userData.barra.position.x=-aggB*.001;
        muoviCatena(g);
        A.position.set(-bA * .001, sc === 0 && s > 8 ? (75 + cy) * .001 : 0, 0); B.position.set(-bB * .001, sc === 0 && s > 13 ? 0 : (cy - 75) * .001, 0); B.visible = !sola; tmp.copy(ambra).lerp(verde, 0); stadio(A.userData.l, sc === 0 ? tmp : ciano, sc === 0 ? 1.7 : 1.4); stadio(B.userData.l, sc === 0 && s < 19 ? verde : ciano, 1.6);
        /* In sezione si leggono il carrello e la spina, senza mostrare dettagli costruttivi. */
        [M.frontale,M.fianco].forEach(function(x){
          x.opacity=1-.94*trasparenza;
          x.depthWrite=trasparenza<.02;
        });
        N.st.traverse(function(o){ if(o.userData.pannello) o.castShadow=trasparenza<.25; });
        var mostraA = sc===0 ? f(s,.85,2.38)*(1-f(s,9.12,10.05)) : trasparenza;
        sfuma(B,1-.94*mostraA);
        sfuma(N.cassetto,1-.91*trasparenza);
        var tr = ghost > .004, op = 1 - .87 * ghost; Object.keys(MR).forEach(function (k) { var x = MR[k]; if (k === 'fume') return; x.opacity = op; }); MR.visieraNera.uniforms.opacita.value=op; R.maglie.forEach(function (o) { o.renderOrder = tr ? 8 : 0; if (o.userData.dentro) o.visible = !tr; o.castShadow = o.material !== MR.luce && ghost < .5; }); veli.forEach(function (o) { o.visible = tr; }); A.visible = !tr; blocchi.visible = tr; vis.value = ghost; ore.value = ora; acc[0].value = l0; acc[1].value = l1;
        punti.visible = flusso > .01; if (punti.visible) { mS.uniforms.k.value = flusso; mS.uniforms.d.value = t.cam.projectionMatrix.elements[5] * t.ren.domElement.height * .5 * .03; for (i = 0; i < nS; i++) { curva.getPoint((ora * .34 + i / nS) % 1, v); pS[i * 3] = v.x; pS[i * 3 + 1] = v.y; pS[i * 3 + 2] = v.z; } gS.attributes.position.needsUpdate = true; }
        stadio(LS, cs, 1.35 + .35 * Math.sin(ora * 2.6) * (cs === ambra || flusso > .1 ? 1 : .3));
        /* strumenti sopra la scena */
        var perc = Math.round(livello * 100), testo = sc === 2 ? X.durata : fuoriA ? X.fissa : [X.energia, perc + '%'], segno = testo.join('|'); if (en.dataset.v !== segno) { en.dataset.v = segno; en.style.setProperty('--l', sc === 2 || fuoriA ? 1 : perc / 100); en.querySelector('span').textContent = testo[0]; en.querySelector('b').textContent = testo[1]; } en.classList.toggle('va', flusso > .3); en.classList.toggle('bassa', sc !== 2 && !fuoriA && perc < 25); en.classList.toggle('piena', sc === 2 || perc > 99);
        tags.forEach(function (e, n) {
          var k = 0, w = X.tag[sc === 2 ? 2 + n : n]; if (sc === 0) { k = tag * (n ? f(s, 9.2, 10) * (1 - f(s, 17.6, 18.4)) : 1 - .999 * f(s, 9.7, 10.6)); v.set(-.09, 0, 1.3).add((n ? B : A).position); } else if (sc === 2) { k = n ? f(s, 6.8, 7.6) : f(s, 3, 3.8) * (1 - f(s, 6, 6.6) * (1 - f(s, 10.2, 11))); k *= 1 - f(s, 15.2, 16); v.set(n ? .02 : -.02, n ? -.1 : 0, n ? 1.1 : 1.275); }
          e.style.opacity = k.toFixed(3); if (k < .01) return; v.project(t.cam); e.style.transform = 'translate(' + limita((v.x*.5+.5)*box.clientWidth,e.offsetWidth*.5+8,box.clientWidth-e.offsetWidth*.5-8).toFixed(1) + 'px,' + limita((.5-v.y*.5)*box.clientHeight,en.offsetHeight+e.offsetHeight+24,box.clientHeight-info.offsetHeight-e.offsetHeight-25).toFixed(1) + 'px) translate(-50%,' + (sc === 2 && n ? '20%' : '-100%') + ')'; if (e.lastElementChild.textContent !== w[1]) { e.firstElementChild.textContent = w[0]; e.lastElementChild.textContent = w[1]; } e.classList.toggle('scarica', sc === 0 && !n);
        });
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
    function ferma() { sez.classList.add('senza'); scrivi([tasti[st.sc].querySelector('.lunga').textContent, X.scene[st.sc].map(function (x) { return x[0]; }).join(' → ')]); }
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
