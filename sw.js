// Nur die App-Huelle wird gecacht. Trainingsdaten laufen immer live ueber
// die GitHub-API — veraltete Gewichte im Studio waeren schlimmer als ein Ladebalken.
const CACHE = 'setlist-2026-12-24.1';
// Unter derselben Herkunft (github.io) liegen auch andere Apps, und alle teilen
// sich einen Cache-Speicher. Geloescht wird deshalb nur, was von Setlist stammt
// ('lifty-' ist der alte Name) — dieselbe Regel wie eigenerCache in js/aktualisierung.js.
const EIGEN = /^(setlist|lifty)-/;
const SHELL = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/program.js', 'js/store.js', 'js/intervals.js', 'js/coach.js', 'js/content.js', 'js/wod.js', 'js/stats.js', 'js/bibliothek.js', 'js/i18n.js', 'js/geraete.js', 'js/boot.js', 'js/sicher.js', 'js/aktualisierung.js', 'js/einrichten.js', 'js/katalog.js', 'js/bauen.js', 'js/persoenlich.js', 'js/unplugged.js', 'js/verletzung.js', 'js/physio.js', 'js/merch.js', 'js/wach.js', 'js/hilfs.js', 'js/export.js', 'js/strava.js', 'js/mobkurs.js', 'manifest.json', 'assets/fonts/oswald-latin-var.woff2', 'assets/fonts/anton-latin-400.woff2', 'assets/fonts/permanent-marker-latin-400.woff2', 'icons/icon-512.png', 'assets/pixel/logo.png', 'assets/pixel/aufnaeher.png', 'assets/pixel/gitarren.png', 'assets/pixel/raenge.png', 'assets/pixel/boss.png', 'assets/pixel/figuren.png', 'assets/pixel/shirts.png', 'assets/pixel/embleme.png', 'assets/pixel/platten.png', 'assets/pixel/anlaesse.png', 'js/feuer.js', 'js/lagerfeuer.js', 'assets/pixel/lagerfeuer.png', 'js/ansager.js', 'js/anlaesse.js', 'js/soundcheck.js', 'js/zusammen.js', 'js/gitarren.js', 'js/roadie.js', 'js/plektren.js', 'js/drops.js', 'js/drops-daten.js', 'js/advent.js', 'js/neu.js', 'js/quests.js', 'js/talente.js', 'js/punkte.js', 'assets/pixel/advent.png', 'js/kurs.js', 'js/signale.js', 'js/moshpit.js', 'js/curls.js', 'assets/pixel/curls.png', 'js/lokal.js', 'js/sicherung.js', 'js/ausgabe.js', 'js/album.js', 'js/aftershow.js', 'js/poster.js', 'js/backpatches.js', 'assets/pixel/backpatches.png', 'js/kuttenansicht.js', 'js/talentansicht.js', 'js/seltenheit.js', 'js/vitrine.js', 'js/fundbuch.js', 'js/akku.js', 'js/zwischenstand.js', 'js/riffspiel.js', 'js/gitarrenton.js', 'js/scheibenspiel.js', 'js/riffs.js', 'js/sammlung.js', 'assets/pixel/sammlung.png', 'assets/pixel/kutte.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks =>
    Promise.all(ks.filter(k => EIGEN.test(k) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;              // API-Aufrufe nie cachen
  // Die Versionsfrage traegt jedes Mal eine neue Adresse (?cb=…): im Cache waere
  // das bei jedem Start ein weiterer Eintrag, den nie wieder jemand liest.
  if (url.pathname.endsWith('/version.json')) return;
  // 'no-cache' erzwingt eine Rueckfrage beim Server (billig, meist 304).
  // Ohne das beantwortet der HTTP-Cache des Browsers die Anfrage selbst und
  // GitHub Pages' zehn Minuten Cache-Lebensdauer auf HTML verzoegern jedes
  // Update — der Netz-zuerst-Ansatz waere dann nur auf dem Papier vorhanden.
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(r => {
      // Eine Fehlerseite darf den guten Stand im Cache nicht ueberschreiben.
      if (r.ok) {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
