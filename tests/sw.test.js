// Ausfuehren: node tools/tests.mjs
//
// Der Service Worker, in einer nachgebauten Umgebung ausgefuehrt. Unter
// github.io teilen sich alle Apps einer Herkunft den Cache-Speicher: Setlist
// darf beim Aufraeumen nur eigene Caches loeschen, sonst startet die andere
// App ohne Netz nicht mehr.

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { eigenerCache } from '../js/aktualisierung.js';

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const quelle = readFileSync(join(WURZEL, 'sw.js'), 'utf8');
const { version } = JSON.parse(readFileSync(join(WURZEL, 'version.json'), 'utf8'));
const AKTUELL = `setlist-${version}`;

/** sw.js mit eigenen caches, fetch und self laufen lassen. */
function lade(namen, antwort) {
  const lager = new Map(namen.map(n => [n, new Map()]));
  const hoerer = {};
  const caches = {
    keys: async () => [...lager.keys()],
    delete: async n => lager.delete(n),
    open: async n => {
      if (!lager.has(n)) lager.set(n, new Map());
      return { put: async (r, a) => { lager.get(n).set(r.url, a); }, addAll: async () => {} };
    },
    match: async () => undefined
  };
  const self = {
    addEventListener: (art, f) => { hoerer[art] = f; },
    skipWaiting: async () => {}, clients: { claim: async () => {} }
  };
  new Function('self', 'caches', 'fetch', 'location', quelle)(
    self, caches, async () => antwort, { origin: 'https://x.example' });
  return { lager, hoerer };
}

async function hole(sw, url) {
  let p = null;
  sw.hoerer.fetch({ request: { url }, respondWith: x => { p = x; } });
  if (p) await p;
  await new Promise(r => setTimeout(r, 0));
  return p !== null;
}
const gut = () => ({ ok: true, clone: () => 'kopie' });

print('\n--- Aufraeumen ---');
{
  const sw = lade([AKTUELL, 'setlist-2026-01-01.1', 'lifty-1', 'mga-2026-10-21.4', 'fremd'], gut());
  let p;
  sw.hoerer.activate({ waitUntil: x => { p = x; } });
  await p;
  eq('eigene alte weg, aktueller und fremde bleiben', [...sw.lager.keys()].join(), `${AKTUELL},mga-2026-10-21.4,fremd`);
}

print('\n--- Ablegen ---');
{
  const sw = lade([], gut());
  ok('eine normale Datei wird beantwortet', await hole(sw, 'https://x.example/setlist/js/app.js'));
  eq('und liegt im Cache', sw.lager.get(AKTUELL)?.size, 1);
  ok('version.json geht am Worker vorbei', !(await hole(sw, 'https://x.example/setlist/version.json?cb=1')));
  eq('und legt nichts ab', sw.lager.get(AKTUELL)?.size, 1);
  ok('fremde Adressen gehen vorbei', !(await hole(sw, 'https://api.github.com/x')));
  const kaputt = lade([], { ok: false, clone: () => 'fehler' });
  await hole(kaputt, 'https://x.example/setlist/js/app.js');
  eq('eine Fehlerseite wird nicht abgelegt', kaputt.lager.size, 0);
}

print('\n--- Dieselbe Regel in der App ---');
for (const [n, soll] of [[AKTUELL, true], ['lifty-1', true], ['mga-2026-10-21.4', false], ['meine-setlist-1', false]]) {
  eq(`eigenerCache(${n})`, eigenerCache(n), soll);
}

print(`\nGesamt: ${pass} bestanden, ${fail} fehlgeschlagen`);
