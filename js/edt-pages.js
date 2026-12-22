/* MonTirSportif – École de tir : les huit outils. Chaque bloc ne démarre que sur sa page. */
(function () {
  'use strict';
  var E = window.EDT, $ = E.$, esc = E.esc, page = document.body.dataset.outil;
  function champ(f, n) { return f.elements[n]; }
  function valeurs(f) { var o = {}; [].forEach.call(f.elements, function (e) { if (!e.name) return; if (e.type === 'radio') { if (e.checked) o[e.name] = e.value; } else if (e.type === 'checkbox') o[e.name] = e.checked; else o[e.name] = e.value.trim(); }); return o; }
  function remplir(f, o) { [].forEach.call(f.elements, function (e) { if (!e.name) return; if (e.type === 'radio') e.checked = o[e.name] === e.value; else if (e.type === 'checkbox') e.checked = !!o[e.name]; else e.value = o[e.name] == null ? '' : o[e.name]; }); }
  function parDate(a, b) { return String(b.date).localeCompare(String(a.date)) || b.m - a.m; }
  function ligne(t, v) { return v ? '<p><b>' + t + ' :</b> ' + esc(v) + '</p>' : ''; }
  var nombre = function (s) { var n = parseFloat(String(s).replace(',', '.')); return isFinite(n) ? n : null; };
  var fmt = function (n) { return String(Math.round(n * 10) / 10).replace('.', ','); };

  /* formulaire + liste de fiches datées (carnet, fiches de séance) */
  function fiches(o) {
    var f = $('ed-form'), l = $('ed-liste'), st = null, id = null;
    function neuf() { id = null; f.reset(); champ(f, 'date').value = E.jour(); $('ed-ok').textContent = o.creer; $('ed-annul').hidden = true; }
    function rendre() {
      var d = st.liste().sort(parDate);
      l.innerHTML = d.length ? d.map(function (x) { return '<article class="ed-fiche"><h3>' + esc(E.date(x.date)) + '</h3>' + o.vue(x) + '<div class="ed-ligne">' + E.bEcouter('data-lire="1"') + '<button type="button" data-mod="' + esc(x.id) + '">Modifier</button><button type="button" class="ed-suppr" data-del="' + esc(x.id) + '">Supprimer</button></div></article>'; }).join('') : '<p>' + o.vide + '</p>';
      if ($('ed-csv')) $('ed-csv').hidden = !d.length; if (o.apres) o.apres(d);
    }
    f.addEventListener('submit', function (e) { e.preventDefault(); st.put(id || E.id(), valeurs(f)); neuf(); rendre(); $('ed-msg').textContent = 'C’est noté.'; setTimeout(function () { $('ed-msg').textContent = ''; }, 4000); });
    $('ed-annul').addEventListener('click', neuf);
    l.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.lire) E.ecouter(b, E.phrases(b.closest('.ed-fiche')));
      else if (b.dataset.mod) { id = b.dataset.mod; remplir(f, st.get(id) || {}); $('ed-ok').textContent = 'Enregistrer les changements'; $('ed-annul').hidden = false; f.scrollIntoView({ block: 'start' }); champ(f, 'date').focus({ preventScroll: true }); }
      else if (b.dataset.del) E.confirmer(b, function () { if (id === b.dataset.del) neuf(); st.del(b.dataset.del); rendre(); });
    });
    if ($('ed-csv')) $('ed-csv').addEventListener('click', function () { E.csv(o.fichier, [o.cols.map(function (c) { return c[1]; })].concat(st.liste().sort(parDate).map(function (x) { return o.cols.map(function (c) { return x[c[0]]; }); }))); });
    E.reglagesVoix($('ed-voix'), 'lecture');
    return function (cle) { E.taire(); if (st) st.fermer(); st = E.store(cle, rendre); neuf(); rendre(); st.sync(); };
  }

  /* ---- 1. carnet de tir ---- */
  if (page === 'carnet') {
    var HUM = { super: '😀 Super', bien: '🙂 Bien', moyen: '😐 Moyen', dur: '😕 Difficile' };
    var ouvrir = fiches({
      creer: 'Ajouter à mon carnet', vide: 'Le carnet est vide. Notez votre première séance juste au-dessus.', fichier: 'carnet-de-tir.csv',
      cols: [['date', 'Date'], ['type', 'Type'], ['disc', 'Discipline'], ['travail', 'Travaillé'], ['mots', 'Mots appris'], ['contrats', 'Contrats réussis'], ['score', 'Score'], ['humeur', 'Humeur'], ['suite', 'La prochaine fois']],
      vue: function (x) { return '<p>' + esc([x.type, x.disc, HUM[x.humeur]].filter(Boolean).join(' · ')) + '</p>' + ligne('J’ai travaillé', x.travail) + ligne('Mots appris', x.mots) + ligne('Contrats réussis', x.contrats) + ligne('Score', x.score) + ligne('La prochaine fois', x.suite); },
      apres: function (d) {
        var mois = E.jour().slice(0, 7);
        $('ed-kpi').innerHTML = '<div><b>' + d.length + '</b>séance' + (d.length > 1 ? 's' : '') + ' notée' + (d.length > 1 ? 's' : '') + '</div><div><b>' + d.filter(function (x) { return String(x.date).slice(0, 7) === mois; }).length + '</b>ce mois-ci</div><div><b>' + d.filter(function (x) { return x.contrats; }).length + '</b>avec contrat réussi</div>';
      }
    });
    E.enfants(function (id) { ouvrir('edt:carnet:' + id); });
  }

  /* ---- 2. cibles couleur ---- */
  if (page === 'cibles') {
    var CIB = [
      ['blanche', 'Blanche', '#ffffff', 'Découvrir', 'Le tir en sécurité, la carabine et le pistolet, le choix de sa discipline.'],
      ['jaune', 'Jaune', '#ffd84d', 'Les bases', 'Le haut du corps, le lâcher, la ligne de mire.'],
      ['orange', 'Orange', '#f08a24', 'Construire', 'La position, puis la séquence de tir complète, mémorisée et corrigée.'],
      ['verte', 'Verte', '#2e9e4f', 'Entrer en compétition', 'Le placement de l’arme, l’entrée en cible, le règlement, les premiers matchs.'],
      ['bleue', 'Bleue', '#2c6fb7', 'Se préparer', 'La préparation physique et mentale, les incidents de tir, plus d’autonomie.'],
      ['marron', 'Marron', '#7a4a2a', 'Devenir autonome', 'Son échauffement, sa séquence, la préparation de ses compétitions.'],
      ['arc', 'Arc-en-ciel', 'conic-gradient(#e5473d,#f08a24,#ffd84d,#2e9e4f,#2c6fb7,#7656d6,#e5473d)', 'Se perfectionner', 'La technique fine de sa discipline et de ses épreuves.']];
    var OBJ = [['c', 'Connaissances et comportements'], ['g', 'Gestes techniques'], ['r', 'Réussite au tir']], sc = null, lc = $('ed-liste');
    var rendreC = function () {
      var n = CIB.filter(function (c) { return (sc.get(c[0]) || {}).date; }).length, suiv = CIB.filter(function (c) { return !(sc.get(c[0]) || {}).date; })[0];
      $('ed-kpi').innerHTML = '<div><b>' + n + ' / 7</b>cibles obtenues</div><div><b>' + (suiv ? suiv[1] : 'Bravo !') + '</b>' + (suiv ? 'prochaine cible' : 'toutes les cibles') + '</div>';
      lc.innerHTML = CIB.map(function (c) {
        var v = sc.get(c[0]) || {};
        return '<div class="card"><h3><span class="ed-pastille" style="background:' + c[2] + '"></span>' + c[1] + ' · ' + c[3] + (v.date ? ' <span class="ed-ok">✓ obtenue</span>' : '') + '</h3><p>' + c[4] + '</p><fieldset><legend>Ce que je sais faire</legend>' +
          OBJ.map(function (o) { return '<label class="ed-coche"><input type="checkbox" data-c="' + c[0] + '" data-k="' + o[0] + '"' + (v[o[0]] ? ' checked' : '') + '> ' + o[1] + '</label>'; }).join('') +
          '</fieldset><label>Cible obtenue au club le<input type="date" data-c="' + c[0] + '" data-k="date" value="' + esc(v.date || '') + '"></label>' + E.bEcouter('data-lire="' + c[0] + '"') + '</div>';
      }).join('');
    };
    lc.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lire]'); if (!b) return; var c = CIB.filter(function (x) { return x[0] === b.dataset.lire; })[0], v = sc.get(c[0]) || {};
      var su = OBJ.filter(function (o) { return v[o[0]]; }), re = OBJ.filter(function (o) { return !v[o[0]]; }), nom = function (o) { return o[1].toLowerCase(); };
      E.ecouter(b, ['Cible ' + c[1].toLowerCase() + '. ' + c[3] + '.', c[4], su.length ? 'Réussi : ' + su.map(nom).join(', ') + '.' : '', v.date ? 'Cible obtenue le ' + E.date(v.date) + '. Bravo !' : re.length ? 'À travailler : ' + re.map(nom).join(', ') + '.' : 'Tout est coché : parlez-en à l’encadrant.']);
    });
    E.reglagesVoix($('ed-voix'), 'lecture');
    lc.addEventListener('change', function (e) {
      var d = e.target.dataset; if (!d.c) return; var v = sc.get(d.c) || {}, o = { c: !!v.c, g: !!v.g, r: !!v.r, date: v.date || '' };
      o[d.k] = d.k === 'date' ? e.target.value : e.target.checked; sc.put(d.c, o); rendreC(); var x = lc.querySelector('[data-c="' + d.c + '"][data-k="' + d.k + '"]'); if (x) x.focus();
    });
    E.enfants(function (id) { E.taire(); if (sc) sc.fermer(); sc = E.store('edt:cibles:' + id, rendreC); rendreC(); sc.sync(); });
  }

  /* ---- 3. séquence de tir ---- */
  if (page === 'sequence') {
    var ICO = [['i-stand', 'Position'], ['i-body', 'Corps'], ['i-finger', 'Doigt'], ['i-lungs', 'Respiration'], ['i-eye', 'Visée'], ['i-target', 'Cible'], ['i-brain', 'Tête'], ['i-clock', 'Temps'], ['i-megaphone', 'Annonce'], ['i-heart', 'Calme'], ['i-star', 'Autre']];
    var BASE = [['i-stand', 'Je place mes pieds et mon corps.'], ['i-body', 'Je prends mon arme, toujours vers les cibles.'], ['i-lungs', 'Je respire calmement.'], ['i-eye', 'Je monte et je regarde mes organes de visée.'], ['i-finger', 'Je viens au point dur, puis j’appuie doucement.'], ['i-clock', 'Le coup est parti : je tiens encore un peu.'], ['i-megaphone', 'J’annonce où est parti mon coup.']];
    var ss = null, pas = -1, ls = $('ed-liste'), ecran = $('ed-pas');
    var svg = function (i) { i = ICO.some(function (x) { return x[0] === i; }) ? i : 'i-star'; return '<svg aria-hidden="true"><use href="img/icones.svg#' + i + '"/></svg>'; };
    var et = function () { var v = ss.get('seq'); return v && Array.isArray(v.e) ? v.e.map(function (x) { return [String(x[0]), String(x[1])]; }) : BASE.slice(); };
    var sauver = function (e) { ss.put('seq', { e: e.slice(0, 15) }); rendreS(); };
    var rendreS = function () {
      var e = et(); if (ls.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
      ls.innerHTML = e.map(function (x, i) {
        return '<li>' + svg(x[0]) + '<div><label>Étape ' + (i + 1) + '<input type="text" maxlength="90" data-t="' + i + '" value="' + esc(x[1]) + '"></label><label>Dessin<select data-i="' + i + '">' + ICO.map(function (k) { return '<option value="' + k[0] + '"' + (k[0] === x[0] ? ' selected' : '') + '>' + k[1] + '</option>'; }).join('') + '</select></label></div><div class="ed-ligne"><button type="button" data-h="' + i + '" aria-label="Monter l’étape ' + (i + 1) + '"' + (i ? '' : ' disabled') + '>↑</button><button type="button" data-b="' + i + '" aria-label="Descendre l’étape ' + (i + 1) + '"' + (i < e.length - 1 ? '' : ' disabled') + '>↓</button><button type="button" class="ed-suppr" data-x="' + i + '">Retirer</button></div></li>';
      }).join('');
      $('ed-plus').disabled = e.length >= 15; $('ed-go').disabled = !e.length;
    };
    var ta = 0, auto = $('ed-auto'); auto.value = String(E.pref('auto') || 0);
    auto.addEventListener('change', function () { E.pref('auto', +auto.value); });
    var montrer = function () {
      clearTimeout(ta); E.taire(); var e = et(); if (pas < 0 || pas >= e.length) { pas = -1; ecran.hidden = true; $('ed-go').focus(); return; }
      ecran.hidden = false; $('ed-pas-c').innerHTML = svg(e[pas][0]) + '<p>' + esc(e[pas][1]) + '</p><p class="ed-note" style="font-size:1rem">Étape ' + (pas + 1) + ' sur ' + e.length + '</p>'; $('ed-suiv').textContent = pas === e.length - 1 ? 'Terminé' : 'Étape suivante →';
      var moi = pas; E.dire(e[pas][1] || 'Étape ' + (pas + 1), false, function () { var s = +E.pref('auto') || 0; if (s && pas === moi) ta = setTimeout(function () { if (pas === moi) { pas++; montrer(); } }, s * 1000); });
    };
    ls.addEventListener('change', function (ev) { var d = ev.target.dataset, e = et(), i; if (d.t !== undefined) { i = +d.t; e[i][1] = ev.target.value.trim(); } else if (d.i !== undefined) { i = +d.i; e[i][0] = ev.target.value; } else return; sauver(e); });
    ls.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return; var d = b.dataset, e = et(), i, t;
      if (d.h !== undefined) { i = +d.h; t = e[i]; e[i] = e[i - 1]; e[i - 1] = t; } else if (d.b !== undefined) { i = +d.b; t = e[i]; e[i] = e[i + 1]; e[i + 1] = t; } else if (d.x !== undefined) e.splice(+d.x, 1); else return; sauver(e);
    });
    $('ed-plus').addEventListener('click', function () { var e = et(); e.push(['i-star', '']); sauver(e); var c = ls.querySelectorAll('input'); c[c.length - 1].focus(); });
    $('ed-base').addEventListener('click', function () { E.confirmer(this, function () { sauver(BASE.slice()); }); });
    $('ed-go').addEventListener('click', function () { pas = 0; montrer(); ecran.scrollIntoView({ block: 'center' }); $('ed-suiv').focus({ preventScroll: true }); });
    $('ed-suiv').addEventListener('click', function () { pas++; montrer(); });
    $('ed-stop').addEventListener('click', function () { pas = 999; montrer(); });
    E.reglagesVoix($('ed-voix'), 'voix');
    E.enfants(function (id) { if (ss) ss.fermer(); clearTimeout(ta); E.taire(); pas = -1; ecran.hidden = true; ss = E.store('edt:sequence:' + id, rendreS); rendreS(); ss.sync(); });
  }

  /* ---- 4. Ras le cut : données lues sur le site Préparation (js/ras-le-cut-data.js) ---- */
  if (page === 'cut') {
    var R = (window.RLC_DATA || {})['École de tir'], CATL = window.RLC_CATL || {}, fe = $('ed-ep'), fc = $('ed-cat'), res = $('ed-res'), sk = null, fk = $('ed-form');
    if (!R) { res.innerHTML = '<p>Les scores ne sont pas accessibles pour le moment. Vérifiez votre connexion, puis rechargez la page.</p>'; [].forEach.call(document.querySelectorAll('#ed-choix select, #ed-form button, #ed-form input'), function (x) { x.disabled = true; }); }
    else {
      var EP = Object.keys(R).filter(function (e) { return !/HP|SH1|SH2|R11/.test(e); }), nomE = function (e) { return e.replace(/\s*Ecoles de Tir$/, '').replace(/10 mètres|10M/, '10 m'); };
      var dit = [];
      res.addEventListener('click', function (e) { var b = e.target.closest('[data-lire]'); if (b) E.ecouter(b, dit); });
      var choix = function () { return sk && sk.get('choix') || {}; };
      var remplirC = function (c) { var k = Object.keys(R[fe.value]); fc.innerHTML = k.map(function (x) { return '<option value="' + x + '">' + esc(CATL[x] || x) + '</option>'; }).join(''); if (k.indexOf(c) >= 0) fc.value = c; };
      fe.innerHTML = EP.map(function (e) { return '<option value="' + esc(e) + '">' + esc(nomE(e)) + '</option>'; }).join('');
      var rendreK = function () {
        var c = choix(); fe.value = EP.indexOf(c.e) >= 0 ? c.e : 'Carabine 10 mètres Ecoles de Tir'; if (!fe.value) fe.value = EP[0]; remplirC(c.c);
        var rows = R[fe.value][fc.value].filter(function (r) { return !r[7] && r[3] != null; }), der = rows[rows.length - 1];
        var ms = sk.liste().filter(function (x) { return x.id !== 'choix' && x.e === fe.value && x.c === fc.value; }).sort(parDate);
        var moy = ms.length ? ms.reduce(function (a, x) { return a + (+x.s || 0); }, 0) / ms.length : null, best = ms.length ? Math.max.apply(null, ms.map(function (x) { return +x.s || 0; })) : null;
        if (!der) { res.innerHTML = '<p>Aucun score connu pour cette catégorie.</p>'; return; }
        /* une saison dont le meilleur score est très différent n'avait pas le même nombre de plombs */
        var comp = function (r) { return !/^[PB]/.test(fc.value) || !/^(Pistolet 10M|Carabine 10)/.test(fe.value) || !r[5] || !der[5] || Math.abs(r[5] / der[5] - 1) < 0.2; };
        var h = '<div class="ed-kpi"><div><b>' + fmt(der[3]) + '</b>Ras le cut ' + der[0] + '</div><div><b>' + (moy == null ? '–' : fmt(moy)) + '</b>ma moyenne</div><div><b>' + (best == null ? '–' : fmt(best)) + '</b>mon meilleur score</div></div>';
        if (moy != null) { var d = Math.round((moy - der[3]) * 10) / 10; h += '<p class="' + (d >= 0 ? 'ed-ok' : 'ed-ko') + '">' + (d >= 0 ? '✓ Votre moyenne atteint le Ras le cut ' + der[0] + (d ? ', avec ' + fmt(d) + ' point' + (d >= 2 ? 's' : '') + ' d’avance' : '') + '.' : '→ Encore ' + fmt(-d) + ' point' + (-d >= 2 ? 's' : '') + ' pour atteindre le Ras le cut ' + der[0] + '. Un plomb après l’autre !') + '</p>'; }
        else h += '<p>Ajoutez un score de match ci-dessous pour vous situer.</p>';
        h += '<div class="ed-tab" tabindex="0" role="region" aria-label="Ras le cut par saison"><table><thead><tr><th scope="col">Saison</th><th scope="col">Ras le cut</th><th scope="col">Qualifiés</th>' + (moy == null ? '' : '<th scope="col">Mon écart</th>') + '</tr></thead><tbody>' + rows.slice().reverse().map(function (r) {
          var ok = comp(r), e = moy == null ? 0 : Math.round((moy - r[3]) * 10) / 10;
          return '<tr><th scope="row">' + r[0] + '</th><td>' + fmt(r[3]) + (ok ? '' : ' *') + '</td><td>' + (r[4] >= 100 ? 'tous' : fmt(r[4]) + ' %') + '</td>' + (moy == null ? '' : '<td>' + (ok ? (e > 0 ? '+' : e < 0 ? '−' : '') + fmt(Math.abs(e)) : 'non comparable') + '</td>') + '</tr>';
        }).join('') + '</tbody></table></div>' + (rows.every(comp) ? '' : '<p class="ed-note">* Les scores de cette saison sont d’un autre ordre de grandeur : le match n’avait sans doute pas le même nombre de plombs. Ne les comparez pas.</p>') + (der[4] >= 100 ? '<p class="ed-note">En ' + der[0] + ', tous les participants des régionaux entraient dans le quota : le score indiqué est le plus bas relevé.</p>' : '');
        res.innerHTML = h + E.bEcouter('data-lire="1"');
        dit = [nomE(fe.value) + ', ' + (CATL[fc.value] || fc.value) + '.', 'Le Ras le cut ' + der[0] + ' était de ' + fmt(der[3]) + ' points.'].concat(moy == null ? ['Ajoutez un score de match pour vous situer.'] : ['Votre moyenne est de ' + fmt(moy) + ' points, sur ' + ms.length + ' match' + (ms.length > 1 ? 's' : '') + '.', (res.querySelector('.ed-ok,.ed-ko') || {}).textContent || '']);
        $('ed-liste').innerHTML = ms.length ? ms.map(function (x) { return '<div class="ed-fiche"><h3>' + esc(E.date(x.date)) + ' : ' + fmt(+x.s || 0) + '</h3>' + (x.l ? '<p>' + esc(x.l) + '</p>' : '') + '<button type="button" class="ed-suppr" data-del="' + esc(x.id) + '">Supprimer</button></div>'; }).join('') : '<p>Aucun score pour cette épreuve et cette catégorie.</p>';
      };
      fe.addEventListener('change', function () { sk.put('choix', { e: fe.value, c: choix().c || '' }); rendreK(); });
      fc.addEventListener('change', function () { sk.put('choix', { e: fe.value, c: fc.value }); rendreK(); });
      fk.addEventListener('submit', function (e) {
        e.preventDefault(); var n = nombre(champ(fk, 's').value), er = $('ed-err'); if (n == null || n <= 0 || n > 654) { er.hidden = false; champ(fk, 's').focus(); return; } er.hidden = true;
        sk.put(E.id(), { e: fe.value, c: fc.value, s: n, date: champ(fk, 'date').value, l: champ(fk, 'l').value.trim() }); fk.reset(); champ(fk, 'date').value = E.jour(); rendreK();
      });
      $('ed-liste').addEventListener('click', function (e) { var b = e.target.closest('[data-del]'); if (b) E.confirmer(b, function () { sk.del(b.dataset.del); rendreK(); }); });
      champ(fk, 'date').value = E.jour();
      E.reglagesVoix($('ed-voix'), 'lecture');
      E.enfants(function (id) { E.taire(); if (sk) sk.fermer(); sk = E.store('edt:cut:' + id, rendreK); rendreK(); sk.sync(); });
    }
  }

  /* ---- affichage commun des deux timers ---- */
  function afficher(c, ph, tp, sv) { var x = $('ed-ecran'); x.dataset.c = c || ''; $('ed-ph').textContent = ph; $('ed-tp').textContent = tp; $('ed-sv').textContent = sv || ''; }

  /* ---- 5. timer de séance ---- */
  if (page === 'timer-seance') {
    var DIX = [['Préparer le matériel', 5], ['Prise en main', 5], ['Échauffement', 5], ['Exercice 1', 8], ['Exercice 2', 8], ['Exercice 3', 10], ['Partie ludique', 8], ['Bilan', 4], ['La prochaine séance', 2], ['Rangement', 5]];
    var sd = E.store('edt:timer-seance', function () { if (!Mt.marche && Mt.i < 0) liste(); }), lt = $('ed-phases');
    var duree = function () { var v = sd.get('durees'); return DIX.map(function (x, i) { var n = v && Array.isArray(v.d) ? +v.d[i] : x[1]; return isFinite(n) && n >= 0 && n <= 60 ? n : x[1]; }); };
    var liste = function () {
      var d = duree(), t = d.reduce(function (a, b) { return a + b; }, 0);
      lt.innerHTML = DIX.map(function (x, i) { return '<li data-n="' + i + '"><span>' + (i + 1) + '. ' + x[0] + '</span><label><input type="number" inputmode="numeric" min="0" max="60" value="' + d[i] + '" data-d="' + i + '" aria-label="' + x[0] + ', durée en minutes"> min</label></li>'; }).join('');
      $('ed-total').textContent = 'Durée totale : ' + (t >= 60 ? Math.floor(t / 60) + ' h ' + (t % 60 ? ('0' + t % 60).slice(-2) : '') : t + ' min') + '. Mettez 0 pour sauter un temps.'; marquer();
    };
    var phs = function () { return duree().map(function (m, i) { return { n: i, nom: DIX[i][0], s: m * 60 }; }).filter(function (p) { return p.s > 0; }); };
    var marquer = function () { var p = phs()[Mt.i]; [].forEach.call(lt.children, function (li) { if (p && +li.dataset.n === p.n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); }); };
    var bouton = function () { $('ed-go').textContent = Mt.marche ? '⏸ Pause' : Mt.i >= 0 && Mt.i < phs().length ? '▶ Reprendre' : '▶ Démarrer la séance'; var on = Mt.i >= 0 && Mt.i < phs().length; ['ed-prec', 'ed-suiv', 'ed-une', 'ed-zero'].forEach(function (k) { $(k).disabled = !on; }); [].forEach.call(lt.querySelectorAll('input'), function (x) { x.disabled = on; }); };
    var Mt = { i: -1, marche: false };
    var zero = function () { afficher('', 'Prêt', E.mmss(phs().reduce(function (a, p) { return a + p.s; }, 0)), 'Touchez « Démarrer la séance »'); liste(); bouton(); };
    Mt = E.minuteur({
      phases: phs,
      phase: function (M, p) { E.bip(2); E.dire(p.nom + '. ' + p.s / 60 + (p.s > 60 ? ' minutes.' : ' minute.')); marquer(); setTimeout(bouton, 0); },
      tic: function (M, s) { var P = phs(), p = P[M.i], q = P[M.i + 1]; afficher(s <= 60 && p.s > 60 ? 'fin' : '', p.nom, E.mmss(s), (s <= 60 && p.s > 60 ? 'Dernière minute. ' : '') + (q ? 'Ensuite : ' + q.nom : 'Dernier temps de la séance')); if (s === 60 && p.s > 60) { E.bip(1, 660); E.dire('Il reste une minute.'); } },
      fini: function () { E.bip(3); E.dire('La séance est terminée. Bravo à tous.'); afficher('', 'Séance terminée', '0:00', 'Bravo à tous !'); marquer(); bouton(); }
    });
    lt.addEventListener('change', function (e) { var k = e.target.dataset.d; if (k === undefined) return; var d = duree(), n = Math.round(+e.target.value); d[+k] = isFinite(n) ? Math.min(60, Math.max(0, n)) : DIX[+k][1]; sd.put('durees', { d: d }); zero(); });
    $('ed-go').addEventListener('click', function () { if (!phs().length) return; if (Mt.marche) Mt.pause(); else Mt.demarrer(); bouton(); });
    $('ed-suiv').addEventListener('click', function () { Mt.aller(Mt.i + 1); bouton(); });
    $('ed-prec').addEventListener('click', function () { Mt.aller(Mt.i - 1); bouton(); });
    $('ed-une').addEventListener('click', function () { Mt.ajouter(60); });
    $('ed-zero').addEventListener('click', function () { E.confirmer(this, function () { Mt.zero(); zero(); }); });
    E.reglagesVoix($('ed-voix')); zero(); sd.sync();
  }

  /* ---- 6. timer de tir ---- */
  if (page === 'timer-tir') {
    var DEF = { mode: 'court', mots: 'feu', charge: 20, feu: 6, repos: 15, rep: 5, essai: 5, match: 15 }, sr = E.store('edt:timer-tir', function () { if (!Mr.marche) { remplir(fr, regl()); vue(); pret2(); } }), fr = $('ed-form'), suite = [];
    var LIM = { charge: [5, 120], feu: [2, 60], repos: [5, 120], rep: [1, 20], essai: [0, 20], match: [1, 75] };
    var regl = function () { var v = sr.get('r') || {}, o = {}; Object.keys(DEF).forEach(function (k) { o[k] = v[k] == null ? DEF[k] : v[k]; }); if (o.mode !== 'match') o.mode = 'court'; if (o.mots !== 'tirez') o.mots = 'feu'; Object.keys(LIM).forEach(function (k) { var n = Math.round(+o[k]); o[k] = isFinite(n) ? Math.min(LIM[k][1], Math.max(LIM[k][0], n)) : DEF[k]; }); return o; };
    var vue = function () { var m = regl().mode; $('ed-court').hidden = m !== 'court'; $('ed-stop').textContent = '■ ' + (regl().mots === 'tirez' ? 'Stop' : 'Cessez le tir'); $('ed-match').hidden = m !== 'match'; };
    var faire = function () {
      var r = regl(), FEU = r.mots === 'tirez' ? 'Tirez' : 'Feu', STOP = r.mots === 'tirez' ? 'Stop' : 'Cessez le tir', L = [{ c: 'charge', nom: 'Préparez-vous', dire: 'Préparez-vous.', s: 10 }], i;
      var tir = function (nom, s, ch) { L.push({ c: 'charge', nom: 'Chargez', dire: 'Chargez', s: ch, i: nom }); L.push({ c: 'feu', nom: FEU, dire: FEU, s: s, i: nom }); };
      if (r.mode === 'court') for (i = 1; i <= r.rep; i++) { tir('Coup ' + i + ' sur ' + r.rep, r.feu, r.charge); L.push({ c: 'stop', nom: STOP, dire: STOP, s: i < r.rep ? r.repos : 5, i: i < r.rep ? 'Reposez l’arme' : 'C’était le dernier coup' }); }
      else { if (r.essai) { tir('Essais', r.essai * 60, 10); L.push({ c: 'stop', nom: STOP, dire: STOP + '. Fin des essais.', s: 30, i: 'Fin des essais, préparez le match' }); } tir('Match', r.match * 60, 10); L.push({ c: 'stop', nom: STOP, dire: STOP, s: 5, i: 'Fin du match' }); }
      return L;
    };
    var btn = function () { $('ed-go').hidden = Mr.marche; var pz = Mr.enPause; $('ed-go').hidden = Mr.marche || pz; $('ed-stop').hidden = !Mr.marche && !pz; $('ed-pause').hidden = !Mr.marche && !pz; $('ed-pause').textContent = pz ? '▶ Reprendre' : '⏸ Pause'; [].forEach.call(fr.elements, function (x) { x.disabled = Mr.marche || pz; }); };
    var pret2 = function () { var t = faire().reduce(function (a, p) { return a + p.s; }, 0); afficher('', 'Prêt', E.mmss(t), 'Durée totale'); };
    var Mr = { marche: false };
    Mr = E.minuteur({
      phases: function () { return suite; },
      phase: function (M, p) { E.bip(p.c === 'feu' ? 2 : 1, p.c === 'stop' ? 440 : 880); E.dire(p.dire); },
      tic: function (M, s) { var p = suite[M.i]; afficher(p.c === 'feu' && s <= 60 && p.s > 60 ? 'fin' : p.c, p.nom, E.mmss(s), p.i || ''); if (s === 60 && p.c === 'feu' && p.s > 60) { E.bip(1, 660); E.dire('Il reste une minute.'); } },
      fini: function () { afficher('stop', 'Terminé', '0:00', 'Attendez les consignes de l’encadrant'); E.dire('Terminé. Attendez les consignes de l’encadrant.'); setTimeout(btn, 0); }
    });
    fr.addEventListener('change', function () { sr.put('r', valeurs(fr)); remplir(fr, regl()); vue(); pret2(); });
    fr.addEventListener('submit', function (e) { e.preventDefault(); });
    $('ed-go').addEventListener('click', function () { suite = faire(); Mr.demarrer(); btn(); $('ed-ecran').scrollIntoView({ block: 'center' }); $('ed-stop').focus({ preventScroll: true }); });
    $('ed-pause').addEventListener('click', function () { if (Mr.marche) { Mr.pause(); Mr.enPause = true; } else { Mr.enPause = false; Mr.demarrer(); } btn(); });
    $('ed-stop').addEventListener('click', function () { Mr.enPause = false; Mr.zero(); E.bip(3, 440); var fin = regl().mots === 'tirez' ? 'Stop' : 'Cessez le tir'; E.dire(fin); afficher('stop', fin, '–', 'Exercice arrêté. Pour reprendre, recommencez au début.'); btn(); $('ed-go').focus(); });
    E.reglagesVoix($('ed-voix')); remplir(fr, regl()); vue(); pret2(); btn(); sr.sync();
  }

  /* ---- 7. fiche de séance ---- */
  if (page === 'fiche') {
    var EX = [['ex1', 'Exercice 1'], ['ex2', 'Exercice 2'], ['ex3', 'Exercice 3']];
    var ouvrirF = fiches({
      creer: 'Enregistrer la fiche', vide: 'Aucune fiche pour l’instant. Préparez votre prochaine séance juste au-dessus.', fichier: 'fiches-de-seance.csv',
      cols: [['date', 'Date'], ['groupe', 'Groupe'], ['theme', 'Thème'], ['objectif', 'Objectif'], ['ex1', 'Exercice 1'], ['ex2', 'Exercice 2'], ['ex3', 'Exercice 3'], ['jeu', 'Jeu'], ['materiel', 'Matériel'], ['bilan', 'Bilan'], ['suite', 'Prochaine séance']],
      vue: function (x) { return '<p>' + esc([x.groupe, x.theme].filter(Boolean).join(' · ')) + '</p>' + ligne('Objectif', x.objectif) + EX.map(function (k) { return ligne(k[1], x[k[0]]); }).join('') + ligne('Jeu', x.jeu) + ligne('Matériel', x.materiel) + ligne('Bilan', x.bilan) + ligne('Prochaine séance', x.suite); }
    });
    ouvrirF('edt:fiches');
    /* les exercices proposés viennent de la page Exercices du site */
    fetch('exercices.html').then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      var d = new DOMParser().parseFromString(t, 'text/html'), dl = $('ed-exos'), n = 0;
      ['ex-securite', 'ex-lacher', 'ex-visee', 'ex-position', 'ex-condition', 'ex-competition'].forEach(function (s) { [].forEach.call(d.querySelectorAll('#' + s + ' .card h3'), function (h) { if (/^Ce qu/.test(h.textContent.trim())) return; var o = document.createElement('option'); o.value = h.textContent.trim(); dl.appendChild(o); n++; }); });
      if (n) $('ed-exos-n').hidden = false;
    }).catch(function () {});
  }

  /* ---- 8. suivi du groupe ---- */
  if (page === 'groupe') {
    var COUL = ['Pas encore', 'Blanche', 'Jaune', 'Orange', 'Verte', 'Bleue', 'Marron', 'Arc-en-ciel'], jour = E.jour();
    var jeunes = function () { return sg.liste().filter(function (x) { return x.t === 'j'; }).sort(function (a, b) { return String(a.nom).localeCompare(String(b.nom), 'fr'); }); };
    var seances = function () { return sg.liste().filter(function (x) { return x.t === 's' && Array.isArray(x.p) && x.p.length; }).sort(parDate); };
    var rendreG = function () {
      var J = jeunes(), S = seances(), auj = sg.get('s-' + jour) || { p: [] };
      $('ed-presence').innerHTML = J.length ? '<fieldset><legend>Présents</legend>' + J.map(function (j) { return '<label class="ed-coche"><input type="checkbox" data-j="' + esc(j.id) + '"' + (auj.p.indexOf(j.id) >= 0 ? ' checked' : '') + '> ' + esc(j.nom) + '</label>'; }).join('') + '</fieldset><p><b>' + J.filter(function (j) { return auj.p.indexOf(j.id) >= 0; }).length + '</b> sur ' + J.length + '</p>' + (E.parle ? '<div class="ed-ligne"><button type="button" data-lire="appel">🔊 Faire l’appel</button><button type="button" data-lire="bilan">🔊 Écouter les présents</button></div>' : '') : '<p>Ajoutez d’abord les jeunes du groupe, un peu plus bas.</p>';
      $('ed-liste').innerHTML = J.length ? '<div class="ed-tab" tabindex="0" role="region" aria-label="Les jeunes du groupe"><table><thead><tr><th scope="col">Jeune</th><th scope="col">Dernière cible obtenue</th><th scope="col">Présences</th><th scope="col">Action</th></tr></thead><tbody>' + J.map(function (j) {
        return '<tr><th scope="row">' + esc(j.nom) + '</th><td><select data-coul="' + esc(j.id) + '" aria-label="Cible de ' + esc(j.nom) + '">' + COUL.map(function (c, i) { return '<option value="' + i + '"' + (+j.c === i ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></td><td>' + S.filter(function (s) { return s.p.indexOf(j.id) >= 0; }).length + ' / ' + S.length + '</td><td><button type="button" class="ed-suppr" data-del="' + esc(j.id) + '">Retirer</button></td></tr>';
      }).join('') + '</tbody></table></div>' : '<p>Le groupe est vide.</p>';
      $('ed-csv').hidden = $('ed-tout').hidden = !J.length;
    };
    var sg = E.store('edt:groupe', rendreG);
    $('ed-date').value = jour; $('ed-date').addEventListener('change', function () { jour = this.value || E.jour(); this.value = jour; rendreG(); });
    $('ed-presence').addEventListener('click', function (e) {
      var b = e.target.closest('[data-lire]'); if (!b) return; var J = jeunes(), P = (sg.get('s-' + jour) || { p: [] }).p, nom = function (j) { return j.nom; }, la = J.filter(function (j) { return P.indexOf(j.id) >= 0; }), non = J.filter(function (j) { return P.indexOf(j.id) < 0; });
      if (b.dataset.lire === 'appel') E.ecouter(b, J.map(nom), { pause: 2500 });
      else E.ecouter(b, [la.length ? la.length + ' présent' + (la.length > 1 ? 's' : '') + ' : ' + la.map(nom).join(', ') + '.' : 'Aucun présent.', la.length && non.length ? 'Non cochés : ' + non.map(nom).join(', ') + '.' : '']);
    });
    E.reglagesVoix($('ed-voix'), 'lecture');
    $('ed-presence').addEventListener('change', function (e) {
      var k = e.target.dataset.j; if (!k) return; var s = sg.get('s-' + jour), p = s ? s.p.filter(function (x) { return x !== k && sg.get(x); }) : []; if (e.target.checked) p.push(k);
      sg.put('s-' + jour, { t: 's', date: jour, p: p }); rendreG(); var x = $('ed-presence').querySelector('[data-j="' + k + '"]'); if (x) x.focus();
    });
    $('ed-form').addEventListener('submit', function (e) { e.preventDefault(); var i = champ(this, 'nom'), n = i.value.trim(); if (!n) return; sg.put(E.id(), { t: 'j', nom: n, c: 0 }); i.value = ''; i.focus(); rendreG(); });
    $('ed-liste').addEventListener('change', function (e) { var k = e.target.dataset.coul, j = k && sg.get(k); if (j) sg.put(k, { t: 'j', nom: j.nom, c: +e.target.value }); });
    $('ed-liste').addEventListener('click', function (e) { var b = e.target.closest('[data-del]'); if (b) E.confirmer(b, function () { sg.del(b.dataset.del); rendreG(); }); });
    $('ed-tout').addEventListener('click', function () { E.confirmer(this, function () { sg.vider(); rendreG(); }); });
    $('ed-csv').addEventListener('click', function () { var S = seances().reverse(); E.csv('suivi-du-groupe.csv', [['Jeune', 'Dernière cible obtenue'].concat(S.map(function (s) { return s.date; }))].concat(jeunes().map(function (j) { return [j.nom, COUL[+j.c] || ''].concat(S.map(function (s) { return s.p.indexOf(j.id) >= 0 ? 'présent' : ''; })); }))); });
    rendreG(); sg.sync();
  }
})();
