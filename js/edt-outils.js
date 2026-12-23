/* MonTirSportif – École de tir : socle des outils (carnet, cibles couleur, séquence, timers, fiche, groupe).
   Enregistrement : d'abord sur l'appareil (localStorage « edt-outils »), puis, par le pont du guide
   (guide.montirsportif.com/donnees-pont.html), sur le compte MonTirSportif s'il est connecté.
   Une donnée = une clé « edt:… » contenant des fiches { id: { m: date de modification, … } }.
   Les fiches de deux appareils sont réunies une par une ; une fiche supprimée ne garde que { m, x: 1 }. */
(function () {
  'use strict';
  var GUIDE = 'https://guide.montirsportif.com', KEY = 'edt-outils', MAX = 48000;
  var E = window.EDT = {};
  E.$ = function (id) { return document.getElementById(id); };
  E.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  E.id = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
  E.jour = function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  E.date = function (s) { if (!/^\d{4}-\d\d-\d\d$/.test(s || '')) return ''; return new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); };
  function lire(k) { try { var v = JSON.parse(localStorage.getItem(k) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } }
  function ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  E.pref = function (k, v) { var o = lire(KEY + '-prefs'); if (v === undefined) return o[k]; o[k] = v; ecrire(KEY + '-prefs', o); };

  /* ---- pont vers le compte ---- */
  var cadre = null, pret = null, attente = {}, num = 0;
  function pont() {
    if (pret) return pret;
    pret = new Promise(function (ok, non) {
      var t = setTimeout(function () { pret = null; if (cadre) cadre.remove(); non(new Error('pont')); }, 10000);
      window.addEventListener('message', function f(e) {
        if (e.origin !== GUIDE || !cadre || e.source !== cadre.contentWindow || !e.data || e.data.mts !== 'don') return;
        if (e.data.op === 'pret') { clearTimeout(t); ok(); }
        else if (e.data.op === 'rep' && attente[e.data.id]) { attente[e.data.id](e.data); delete attente[e.data.id]; }
      });
      cadre = document.createElement('iframe');
      cadre.src = GUIDE + '/donnees-pont.html'; cadre.hidden = true; cadre.title = 'Enregistrement sur le compte'; cadre.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cadre);
    });
    return pret;
  }
  function demander(m) {
    return pont().then(function () {
      return new Promise(function (ok, non) {
        var id = 'edt' + (++num); m.mts = 'don'; m.op = 'sync'; m.id = id;
        var t = setTimeout(function () { delete attente[id]; non(new Error('délai')); }, 12000);
        attente[id] = function (r) { clearTimeout(t); ok(r); };
        cadre.contentWindow.postMessage(m, GUIDE);
      });
    });
  }

  /* ---- état affiché ---- */
  var ETATS = {
    att: ['…', 'Enregistrement en cours…'],
    ok: ['✓', 'Enregistré sur votre compte MonTirSportif.'],
    local: ['📱', 'Enregistré sur cet appareil. <a href="' + GUIDE + '/mon-espace.html">Connectez-vous à votre compte</a> pour le retrouver partout.'],
    hors: ['📱', 'Enregistré sur cet appareil. Le compte est injoignable pour le moment : nouvel essai à la prochaine ouverture.'],
    plein: ['⚠', 'Cet outil est plein : supprimez d’anciennes fiches pour continuer à enregistrer sur le compte.'],
    err: ['⚠', 'Impossible d’enregistrer sur cet appareil (navigation privée ou mémoire pleine).']
  };
  function etat(k) {
    var b = E.$('ed-etat'); if (!b || b.dataset.e === k) return; b.dataset.e = k;
    b.innerHTML = '<span aria-hidden="true">' + ETATS[k][0] + '</span> ' + ETATS[k][1];
  }

  /* ---- une donnée ---- */
  E.store = function (cle, change) {
    var S = {}, tout = lire(KEY), v = tout[cle] && typeof tout[cle] === 'object' ? tout[cle] : {}, minut = 0, encours = false, encore = false;
    function garder() { var o = lire(KEY); reunir(o[cle]); o[cle] = v; return ecrire(KEY, o); }
    function reunir(r) {
      var bouge = false; if (!r || typeof r !== 'object') return false;
      Object.keys(r).forEach(function (id) { var a = r[id]; if (a && typeof a === 'object' && (!v[id] || (+a.m || 0) > (+v[id].m || 0))) { v[id] = a; bouge = true; } });
      return bouge;
    }
    function manque(r) { r = r || {}; return Object.keys(v).some(function (id) { return !r[id] || (+v[id].m || 0) > (+r[id].m || 0); }); }
    S.sync = function () {
      if (encours) { encore = true; return Promise.resolve(); }
      encours = true; etat('att');
      return demander({ cle: cle }).then(function (r) {
        if (reunir(r.v)) { garder(); if (change) change(true); }
        if (!manque(r.v)) return r;
        if (JSON.stringify(v).length > MAX) return { etat: 'plein' };
        return demander({ cle: cle, v: v, maj: new Date(Math.max(Date.now(), (Date.parse(r.maj || '') || 0) + 1)).toISOString() });
      }).then(function (r) { etat(r.etat === 'ok' ? 'ok' : r.etat === 'local' ? 'local' : r.etat === 'plein' ? 'plein' : 'hors'); },
        function () { etat('hors'); }).then(function () { encours = false; if (encore) { encore = false; return S.sync(); } });
    };
    function modif() { var bon = garder(); if (!bon) { etat('err'); return; } etat('att'); clearTimeout(minut); minut = setTimeout(S.sync, 1200); }
    S.get = function (id) { return v[id] && !v[id].x ? v[id] : null; };
    S.liste = function () { return Object.keys(v).filter(function (k) { return !v[k].x; }).map(function (k) { var o = {}; Object.keys(v[k]).forEach(function (p) { o[p] = v[k][p]; }); o.id = k; return o; }); };
    S.put = function (id, o) { var n = {}; Object.keys(o).forEach(function (p) { if (p !== 'id') n[p] = o[p]; }); n.m = Math.max(Date.now(), v[id] ? (+v[id].m || 0) + 1 : 0); delete n.x; v[id] = n; modif(); };
    S.del = function (id) { v[id] = { m: Math.max(Date.now(), (v[id] ? +v[id].m || 0 : 0) + 1), x: 1 }; modif(); };
    S.vider = function () { S.liste().forEach(function (o) { S.del(o.id); }); };
    S.fermer = function () { if (minut) { clearTimeout(minut); S.sync(); } change = null; };
    return S;
  };

  /* ---- un carnet par enfant ---- */
  E.enfants = function (choisi) {
    var box = E.$('ed-enfants'), st, cur = E.pref('enfant') || 'moi';
    function liste() {
      var l = st.liste().filter(function (o) { return o.id !== 'moi'; }).sort(function (a, b) { return String(a.nom).localeCompare(String(b.nom), 'fr'); });
      return [{ id: 'moi', nom: (st.get('moi') || {}).nom || 'Mon carnet' }].concat(l);
    }
    function rendre() {
      var l = liste(); if (!l.some(function (o) { return o.id === cur; })) { cur = 'moi'; E.pref('enfant', cur); choisi(cur, l[0].nom); }
      box.innerHTML = '<div class="ed-ligne"><label>Le carnet de<select id="ed-qui">' + l.map(function (o) { return '<option value="' + E.esc(o.id) + '"' + (o.id === cur ? ' selected' : '') + '>' + E.esc(o.nom) + '</option>'; }).join('') + '</select></label>' +
        '<button type="button" data-a="plus">＋ Ajouter un enfant</button></div>' +
        '<details><summary>Renommer ou supprimer ce carnet</summary><div class="ed-ligne"><button type="button" data-a="nom">Renommer</button><button type="button" class="ed-suppr" data-a="suppr">' + (cur === 'moi' ? 'Vider ce carnet' : 'Supprimer ce carnet') + '</button></div></details>' +
        '<form id="ed-qform" hidden><label for="ed-qnom">Prénom ou surnom (pas de nom de famille)</label><div class="ed-ligne"><input id="ed-qnom" type="text" maxlength="20" autocomplete="off" required><button type="submit" class="ed-pri">Enregistrer</button></div></form>';
    }
    st = E.store('edt:enfants', rendre); rendre();
    var mode = 'plus';
    box.addEventListener('change', function (e) { if (e.target.id === 'ed-qui') { cur = e.target.value; E.pref('enfant', cur); rendre(); choisi(cur, E.$('ed-qui').selectedOptions[0].textContent); } });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-a]'); if (!b) return; var f = E.$('ed-qform'), a = b.dataset.a;
      if (a === 'suppr') {
        E.confirmer(b, function () {
          ['carnet', 'cibles', 'sequence', 'cut'].forEach(function (n) { var s = E.store('edt:' + n + ':' + cur); s.vider(); s.sync().then(function () { s.vider(); s.fermer(); }); });
          if (cur !== 'moi') { st.del(cur); cur = 'moi'; E.pref('enfant', cur); }
          rendre(); setTimeout(function () { choisi(cur, liste()[0].nom); }, 50);
        }); return;
      }
      mode = a; f.hidden = false; E.$('ed-qnom').value = a === 'nom' ? E.$('ed-qui').selectedOptions[0].textContent : ''; E.$('ed-qnom').focus();
    });
    box.addEventListener('submit', function (e) {
      e.preventDefault(); var n = E.$('ed-qnom').value.trim(); if (!n) return;
      var id = mode === 'plus' ? E.id() : cur; st.put(id, { nom: n }); cur = id; E.pref('enfant', cur); rendre(); choisi(cur, n);
    });
    choisi(cur, (liste().filter(function (o) { return o.id === cur; })[0] || { nom: '' }).nom); st.sync();
  };

  /* un deuxième appui confirme une suppression */
  E.confirmer = function (b, f) {
    if (b.dataset.arme) { clearTimeout(+b.dataset.arme); b.dataset.arme = ''; b.textContent = b.dataset.txt; f(); return; }
    b.dataset.txt = b.textContent; b.textContent = 'Confirmer ?';
    b.dataset.arme = setTimeout(function () { b.dataset.arme = ''; b.textContent = b.dataset.txt; }, 4000);
  };
  E.csv = function (nom, lignes) {
    var t = '\ufeff' + lignes.map(function (l) { return l.map(function (c) { c = String(c == null ? '' : c); if (/^[=+\-@\t\r]/.test(c)) c = "'" + c; return /[;"\n\r]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(';'); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })); a.download = nom; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };

  /* ---- voix et signaux ---- */
  var ac = null, PHRASE = 'Bonjour, ceci est la voix de Mon Tir Sportif, elle me guide dans mon entraînement. Mon Tir Sportif vous remercie de votre confiance.';
  function p(k, d) { var v = E.pref(k); return v === undefined ? d : v; }
  E.debloquer = function () { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} };
  E.bip = function (n, f) {
    if (!p('son', true) || !ac) return;
    for (var i = 0; i < (n || 1); i++) { var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.3; o.frequency.value = f || 880; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.001, 0.4 * p('vol', 1)), t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.25); }
  };
  E.parle = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  var lecture = 0, bouton = null, tl = 0, courant = null;
  function relacher() { if (bouton) { bouton.textContent = bouton.dataset.lib; bouton.setAttribute('aria-pressed', 'false'); bouton = null; } }
  E.taire = function () { lecture++; clearTimeout(tl); relacher(); try { speechSynthesis.cancel(); } catch (e) {} };
  /* lit une liste de phrases l'une après l'autre (courtes : Chrome coupe les textes longs) */
  E.lire = function (phrases, o) {
    o = o || {}; E.taire(); var n = lecture, i = 0;
    phrases = phrases.map(function (t) { return String(t).replace(/[\u2190-\u2bff\ufe0f]|[\ud83c-\ud83e][\udc00-\udfff]/g, ' ').replace(/ · /g, ', ').replace(/\s+/g, ' ').trim(); }).filter(Boolean);
    function suite() {
      if (n !== lecture) return; clearTimeout(tl);
      if (i >= phrases.length) { relacher(); if (o.fin) o.fin(); return; }
      var t = phrases[i++], fait = false, apres = function () { if (fait || n !== lecture) return; fait = true; clearTimeout(tl); if (o.pause && i < phrases.length) tl = setTimeout(suite, o.pause); else suite(); };
      try {
        var u = courant = new SpeechSynthesisUtterance(t), vs = speechSynthesis.getVoices().filter(function (x) { return /^fr/i.test(x.lang); });
        u.lang = 'fr-FR'; u.voice = vs.filter(function (x) { return /fr[-_]FR/i.test(x.lang); })[0] || vs[0] || null; u.rate = p('vit', 1); u.volume = p('vol', 1); u.onend = u.onerror = apres;
        speechSynthesis.speak(u); tl = setTimeout(apres, 4000 + t.length * 160 / p('vit', 1)); /* secours si l'appareil ne signale pas la fin */
      } catch (e) { apres(); }
    }
    suite();
  };
  E.dire = function (t, force, fin) { if (!E.parle || (!force && !p('voix', true))) { if (fin) fin(); return; } E.lire([t], { fin: fin }); };
  /* bouton Écouter / Arrêter */
  E.ecouter = function (b, phrases, o) {
    if (bouton === b) { E.taire(); return; }
    E.lire(phrases, o); if (!b.dataset.lib) b.dataset.lib = b.textContent; bouton = b; b.textContent = '■ Arrêter la lecture'; b.setAttribute('aria-pressed', 'true');
  };
  E.phrases = function (el) { return [].map.call(el.querySelectorAll('h3,p'), function (x) { return x.textContent; }).reduce(function (a, t) { return a.concat(t.replace(/([.!?])\s+/g, '$1\n').split('\n')); }, []); };
  E.bEcouter = function (attr) { return E.parle ? '<button type="button" ' + attr + '>🔊 Écouter</button>' : ''; };
  window.addEventListener('pagehide', function () { E.taire(); });
  /* quoi : « tout » (signaux et voix), « voix » (voix automatique seule), « lecture » (boutons Écouter seulement) */
  E.reglagesVoix = function (box, quoi) {
    quoi = quoi || 'tout'; if (!E.parle && quoi !== 'tout') { box.innerHTML = '<p>Ce navigateur ne propose pas de voix. Tout reste affiché à l’écran.</p>'; return; }
    box.innerHTML = (quoi === 'lecture' ? '' : '<div class="ed-ligne">' + (quoi === 'tout' ? '<label class="ed-coche"><input type="checkbox" data-p="son"' + (p('son', true) ? ' checked' : '') + '> Signaux sonores</label>' : '') + '<label class="ed-coche"><input type="checkbox" data-p="voix"' + (p('voix', true) ? ' checked' : '') + '> Voix</label></div>') +
      '<div class="ed-grille"><label>Vitesse de la voix<input type="range" min="0.7" max="1.3" step="0.1" data-p="vit" value="' + p('vit', 1) + '"></label><label>Volume<input type="range" min="0.1" max="1" step="0.1" data-p="vol" value="' + p('vol', 1) + '"></label></div>' +
      '<div class="ed-ligne"><button type="button" id="ed-test">🔊 Tester la voix</button></div><p class="ed-note">' + (quoi === 'lecture' ? '' : 'Pour une écoute confortable, testez avec une enceinte Bluetooth. ') + 'Sur iPhone, désactivez le mode silencieux.</p>';
    box.addEventListener('input', function (e) { var k = e.target.dataset.p; if (!k) return; E.pref(k, e.target.type === 'checkbox' ? e.target.checked : +e.target.value); if (k === 'voix' && !e.target.checked) E.taire(); });
    E.$('ed-test').addEventListener('click', function () { E.debloquer(); E.dire(PHRASE, true); });
  };

  /* ---- minuteur : phases [{ s: secondes, … }], calé sur l'horloge ---- */
  E.mmss = function (s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
  E.minuteur = function (o) {
    var M = { i: -1, marche: false, reste: 0 }, fin = 0, t = 0, dernier = null, verrou = null;
    function veille(on) { if (window.MTS_TIMER) { MTS_TIMER.marche(on); return; } try { if (on && navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { if (M.marche) verrou = w; else w.release(); }, function () {}); else if (verrou) { verrou.release(); verrou = null; } } catch (e) {} }
    function tic() {
      if (!M.marche) return; M.reste = (fin - Date.now()) / 1000;
      if (M.reste <= 0) { aller(M.i + 1, fin); return; }
      var s = Math.ceil(M.reste); if (s !== dernier) { dernier = s; o.tic(M, s); }
    }
    function aller(i, depuis) {
      var ph = o.phases(); if (i >= ph.length) { M.i = ph.length; arret(); o.fini(M); return; }
      if (!depuis || Date.now() - depuis > 5000) depuis = Date.now();
      M.i = i; M.reste = ph[i].s; fin = depuis + ph[i].s * 1000; dernier = Math.ceil(ph[i].s); o.phase(M, ph[i]); o.tic(M, dernier);
    }
    function arret() { M.marche = false; clearInterval(t); veille(false); }
    M.demarrer = function () { if (M.marche) return; E.debloquer(); M.marche = true; if (window.MTS_TIMER) MTS_TIMER.pause(false); veille(true); if (M.i < 0 || M.i >= o.phases().length) aller(0); else { fin = Date.now() + M.reste * 1000; } clearInterval(t); t = setInterval(tic, 100); };
    M.pause = function () { if (M.marche) M.reste = Math.max(0, (fin - Date.now()) / 1000); arret(); E.taire(); if (window.MTS_TIMER) MTS_TIMER.pause(true); };
    M.aller = function (i) { aller(Math.max(0, i)); };
    M.ajouter = function (s) { if (M.i < 0) return; M.reste += s; fin += s * 1000; dernier = Math.ceil(M.marche ? (fin - Date.now()) / 1000 : M.reste); o.tic(M, dernier); };
    M.zero = function () { arret(); E.taire(); M.i = -1; M.reste = 0; };
    document.addEventListener('visibilitychange', function () { if (!document.hidden && M.marche) veille(true); });
    return M;
  };
})();
