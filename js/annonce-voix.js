/* MonTirSportif – École de tir : la voix de « Mon annonce ». Lit le résultat de chaque coup (annoncé, réel, écart). */
(function () {
  'use strict';
  var E = window.EDT, L = document.getElementById('anLast'), K = document.getElementById('anKpi'), box = document.getElementById('ed-voix'); if (!E || !L || !K || !box) return;
  E.reglagesVoix(box, 'lecture'); if (!E.parle) return;
  var c = document.getElementById('ed-an-auto'); c.disabled = false; c.checked = !!E.pref('annonce');
  c.addEventListener('change', function () { E.pref('annonce', c.checked); if (!c.checked) E.taire(); });
  function nb() { var b = K.querySelector('b'); return b ? parseInt(b.textContent, 10) || 0 : 0; }
  function phrases() { var v = L.querySelector('.verdict'); return v ? v.textContent.replace(/mm\b/g, 'millimètres').split(/\s—\s|\s·\s(?=réel|écart)/) : []; }
  var b = document.createElement('button'); b.type = 'button'; b.textContent = '🔊 Écouter le résultat'; b.hidden = !nb(); L.insertAdjacentElement('afterend', b);
  b.addEventListener('click', function () { E.ecouter(b, phrases()); });
  var n = nb();
  new MutationObserver(function () { var m = nb(); b.hidden = !m; if (m > n && c.checked) E.lire(phrases()); else if (m < n) E.taire(); n = m; }).observe(K, { childList: true, subtree: true });
})();
