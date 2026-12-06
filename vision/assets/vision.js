/* EAC Vision - dimostrazioni animate, calcolatore e ordine (il resto e' in ../../assets/app.js) */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var lang = (document.documentElement.lang || 'it').slice(0, 2);
  var T = {
    it: { detected: ' rilevato', now: ' · adesso', tap: ' · tocca per il live', motion: 'Movimento', person: 'Persona rilevata', animal: 'Animale rilevato', vehicle: 'Veicolo rilevato',
      places: ['Ingresso', 'Giardino', 'Cancello', 'Garage'], ask: 'Richiedi ', custom: 'Impianto su misura', quote: 'Chiedi un preventivo ',
      ph: function (w) { return 'Per ' + w + ': quante telecamere hai o vuoi, dove si trovano, se ti serve l\'installazione.'; } },
    en: { detected: ' detected', now: ' · now', tap: ' · tap for live view', motion: 'Motion', person: 'Person detected', animal: 'Animal detected', vehicle: 'Vehicle detected',
      places: ['Entrance', 'Garden', 'Gate', 'Garage'], ask: 'Request ', custom: 'Custom system', quote: 'Ask for a quote ',
      ph: function (w) { return 'For ' + w + ': how many cameras you have or want, where they are, whether you need installation.'; } },
    es: { detected: ' detectado', now: ' · ahora', tap: ' · toca para ver en directo', motion: 'Movimiento', person: 'Persona detectada', animal: 'Animal detectado', vehicle: 'Vehículo detectado',
      places: ['Entrada', 'Jardín', 'Portón', 'Garaje'], ask: 'Solicitar ', custom: 'Instalación a medida', quote: 'Pide un presupuesto ',
      ph: function (w) { return 'Para ' + w + ': cuántas cámaras tienes o quieres, dónde están, si necesitas instalación.'; } }
  };
  var L = T[lang] || T.it;

  // orologio REC nella griglia e nella registrazione
  var clocks = document.querySelectorAll('[data-clock]');
  var tickClock = function () {
    var d = new Date();
    var t = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    each(clocks, function (el) { el.textContent = t; });
  };
  if (clocks.length) { tickClock(); setInterval(tickClock, 1000); }

  // griglia dell'apertura: a turno una telecamera vede qualcosa e compare l'evento sotto
  var cams = document.querySelectorAll('.cam-grid .cam[data-label]');
  var foot = document.getElementById('camFoot');
  if (cams.length && foot) {
    var thumb = foot.querySelector('.thumb');
    var title = foot.querySelector('b');
    var sub = foot.querySelector('small');
    var tag = foot.querySelector('.tag');
    var idx = 0;
    var show = function () {
      each(cams, function (c) { c.classList.remove('hit'); });
      var cam = cams[idx % cams.length];
      cam.classList.add('hit');
      var kind = cam.getAttribute('data-kind');
      foot.className = 'cam-foot c-' + kind;
      thumb.className = 'thumb ' + cam.getAttribute('data-scene');
      var kind = cam.getAttribute('data-kind'); title.textContent = L[kind] || (cam.getAttribute('data-label') + L.detected);
      sub.textContent = cam.querySelector('.cam-name').textContent + L.now;
      tag.textContent = cam.querySelector('.box b').textContent;
      idx++;
    };
    show();
    if (!reduced) setInterval(show, 3200);
  }

  // telefono: le notifiche scendono una dopo l'altra
  var notif = document.getElementById('notif');
  if (notif) {
    var items = [
      { kind: 'person', scene: 's1', what: L.person, where: L.places[0] + L.tap },
      { kind: 'animal', scene: 's3', what: L.animal, where: L.places[1] + L.tap },
      { kind: 'vehicle', scene: 's2', what: L.vehicle, where: L.places[2] + L.tap },
      { kind: 'motion', scene: 's4', what: L.motion, where: L.places[3] + L.tap }
    ];
    var shot = notif.querySelector('.shot');
    var nb = notif.querySelector(':scope > div > b');
    var ns = notif.querySelector(':scope > div > span');
    var n = 0;
    var next = function () {
      var it = items[n % items.length];
      notif.className = 'notif c-' + it.kind;
      shot.className = 'shot ' + it.scene;
      nb.textContent = it.what;
      ns.textContent = it.where;
      requestAnimationFrame(function () { notif.classList.add('show'); });
      n++;
    };
    if (reduced) { next(); }
    else {
      next();
      setInterval(function () {
        notif.classList.remove('show');
        setTimeout(next, 650);
      }, 3600);
    }
  }

  // calcolatore: quale NVR e quanto spazio
  var calc = document.getElementById('calc');
  if (calc) {
    var camIn = document.getElementById('calcCams');
    var dayIn = document.getElementById('calcDays');
    var camOut = document.getElementById('calcCamsOut');
    var dayOut = document.getElementById('calcDaysOut');
    var res = document.getElementById('calcRes');
    var space = document.getElementById('calcSpace');
    var link = document.getElementById('calcLink');
    var gbDay = 8;
    var models = [
      { name: 'EAC NVR 4', cams: 4, gb: 1900 },
      { name: 'EAC NVR 8', cams: 8, gb: 3800 },
      { name: 'EAC NVR 16', cams: 16, gb: 7600 }
    ];
    var update = function () {
      var c = +camIn.value;
      var d = +dayIn.value;
      [camIn, dayIn].forEach(function (r) { r.style.setProperty('--fill', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); });
      camOut.textContent = c;
      dayOut.textContent = d;
      var gb = c * d * gbDay;
      var pick = null;
      for (var i = 0; i < models.length; i++) {
        if (c <= models[i].cams && gb <= models[i].gb) { pick = models[i]; break; }
      }
      space.textContent = gb >= 1000 ? (gb / 1000).toFixed(1).replace('.', ',') + ' TB' : gb + ' GB';
      if (pick) {
        res.textContent = pick.name;
        link.setAttribute('data-order', pick.name);
        link.firstChild.textContent = L.ask + pick.name + ' ';
      } else {
        res.textContent = L.custom;
        link.setAttribute('data-order', L.custom);
        link.firstChild.textContent = L.quote;
      }
    };
    each(calc.querySelectorAll('.seg button'), function (b) {
      b.addEventListener('click', function () {
        each(calc.querySelectorAll('.seg button'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        gbDay = +b.getAttribute('data-gb');
        update();
      });
    });
    camIn.addEventListener('input', update);
    dayIn.addEventListener('input', update);
    update();
  }

  // "Ordina" / "Richiedi": porta al modulo con il prodotto gia' scelto
  var product = document.getElementById('prodotto');
  document.addEventListener('click', function (event) {
    var a = event.target.closest('[data-order]');
    if (!a || !product) return;
    var wanted = a.getAttribute('data-order');
    each(product.options, function (o) { if (o.value === wanted || o.text === wanted) product.value = o.value; });
    var desc = document.getElementById('descrizione');
    if (desc && !desc.value) desc.placeholder = L.ph(wanted);
  });
})();

// Il logo in alto riporta all'inizio della pagina Vision.
(function () {
  var brand = document.querySelector('[data-top]');
  if (brand) brand.addEventListener('click', function (event) { event.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); if (history.replaceState) history.replaceState(null, '', location.pathname); });
})();
