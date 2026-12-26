/* MonTirSportif – site École de tir : fonctionnement hors connexion (application installable).
   À chaque modification importante du site, augmenter VERSION pour que les téléphones récupèrent la nouvelle version. */
var VERSION = 'mts-edt-2026-12-24-mlaic-regl2-sans-activite-anciens';
var PARTAGE = [
  "https://pistol.montirsportif.com/css/mts-commun.css",
  "https://pistol.montirsportif.com/js/footer-commun.js",
  "https://pistol.montirsportif.com/js/voix-commune.js?v=1",
  "https://pistol.montirsportif.com/fonts/luciole-latin-400-normal.woff2",
  "https://pistol.montirsportif.com/fonts/luciole-latin-700-normal.woff2"
];
var PRECACHE = PARTAGE.concat([
  "js/timer-commun.js?v=1",
  "./",
  "a-propos.html",
  "adapter-a-l-age.html",
  "animer-une-seance.html",
  "annonce.html",
  "outils.html",
  "carnet-de-tir.html",
  "mes-cibles-couleur.html",
  "ma-sequence.html",
  "ras-le-cut.html",
  "timer-de-seance.html",
  "timer-de-tir.html",
  "fiche-de-seance.html",
  "suivi-du-groupe.html",
  "css/outils.css?v=20261222b",
  "js/edt-outils.js?v=20261223",
  "js/edt-pages.js?v=20261222t",
  "js/annonce-voix.js?v=20261222b",
  "c-est-nouveau.html",
  "epreuves.html",
  "epreuves/arbalete-field.html",
  "epreuves/carabine-3x20.html",
  "epreuves/carabine-precision.html",
  "epreuves/cible-mobile.html",
  "epreuves/pistolet-precision.html",
  "epreuves/pistolet-vitesse-3-7.html",
  "epreuves/pistolet-vitesse-5-cibles.html",
  "exercices.html",
  "index.html",
  "navigation.html",
  "parents-cibles-couleur.html",
  "parents-demarrer.html",
  "parents-accompagner.html",
  "parents-competitions.html",
  "parents-lexique-faq.html",
  "plan-du-site.html",
  "progression-pedagogique.html",
  "offline.html",
  "css/site.css?v=20261213stab2",
  "fonts/barlow-condensed-latin-600-normal.woff2",
  "fonts/barlow-condensed-latin-700-normal.woff2",
  "fonts/inter-latin-400-normal.woff2",
  "fonts/inter-latin-500-normal.woff2",
  "fonts/inter-latin-600-normal.woff2",
  "img/app/apple-touch-icon-v2.png",
  "img/app/icone-192-v2.png",
  "img/app/icone-512-v2.png",
  "img/coeur.png",
  "img/fftir-ecole-de-tir.webp",
  "img/logo.webp",
  "img/picto-actu.webp",
  "img/picto-carabine-fftir.webp",
  "img/picto-pistolet-fftir.webp",
  "img/picto-sq.webp",
  "img/picto-tar-fftir.webp",
  "img/picto-thot.webp",
  "img/sportquantum.webp",
  "js/listen.js",
  "js/nav.js?v=20261224mlaic",
  "img/icones.svg",
  "js/search.js?v=20261222a",
  "js/share.js?v=20261201bq14",
  "manifest.webmanifest"
]);

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return Promise.all(PRECACHE.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('mts-edt-') === 0 && k !== VERSION; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function fromCache(req) {
  return caches.match(req).then(function (r) { return r || caches.match(req, { ignoreSearch: true }); });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  /* Socle partagé des sites MonTirSportif (style, police, voix) : réseau d'abord, copie enregistrée au stand sans réseau */
  if (url.origin === 'https://pistol.montirsportif.com' && PARTAGE.indexOf(req.url) >= 0) {
    e.respondWith(fetch(req).catch(function () { return caches.match(req.url).then(function (r) { return r || Response.error(); }); }));
    return;
  }
  if (url.origin !== location.origin) return; /* Google, YouTube… : jamais interceptés */

  /* Pages : réseau d'abord (pour avoir la dernière version), sinon la copie enregistrée */
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () {
      return fromCache(req).then(function (r) { return r || caches.match('offline.html'); });
    }));
    return;
  }

  /* Fichiers (CSS, JS, images, polices) : la copie enregistrée tout de suite, mise à jour en arrière-plan */
  if (/\.(pdf|mp4)$/i.test(url.pathname)) return; /* gros documents : pas enregistrés */
  /* Une adresse exacte déjà enregistrée sert tout de suite. Une nouvelle adresse (ex. site.css?v=nouvelle)
     passe par le réseau : changer le ?v= d'un fichier le met donc à jour immédiatement. */
  e.respondWith(caches.match(req).then(function (cached) {
    var net = fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return res;
    });
    if (cached) { net.catch(function () {}); return cached; }
    return net.catch(function () { return caches.match(req, { ignoreSearch: true }); });
  }));
});
