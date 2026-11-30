// Ausfuehren: jsc --module-file=tests/ausgabe.test.js
import * as AU from '../js/ausgabe.js';

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);

const datei = { name: 'setlist-sicherung-2026-11-30.json' };
const fehler = name => () => Promise.reject(Object.assign(new Error(name), { name }));

function umgebung({ touch = true, nimmt = true, share, standalone, aktiv } = {}) {
  const u = { geladen: 0, geteilt: null };
  u.env = {
    win: { matchMedia: () => ({ matches: touch }) },
    nav: {
      standalone,
      userActivation: aktiv === undefined ? undefined : { isActive: aktiv },
      canShare: nimmt === null ? undefined : () => nimmt,
      share: d => { u.geteilt = d; return share ? share() : Promise.resolve(); }
    },
    laden: () => { u.geladen++; }
  };
  return u;
}
const gib = (u, opt) => AU.gibDatei(datei, opt, u.env);

print('\n--- Teilen oder laden ---');
let u = umgebung();
eq('Handy teilt', await gib(u), 'geteilt');
ok('nur die Datei, ohne Titel', Object.keys(u.geteilt).join(',') === 'files' && u.geteilt.files[0] === datei);
eq('nichts heruntergeladen', u.geladen, 0);
u = umgebung({ touch: false });
eq('Rechner laedt', await gib(u), 'geladen');
eq('einmal', u.geladen, 1);
eq('Home-Bildschirm-App teilt auch ohne Touch-Meldung', await gib(umgebung({ touch: false, standalone: true })), 'geteilt');
eq('Blatt nimmt die Datei nicht', await gib(umgebung({ nimmt: false })), 'geladen');
eq('kein Teilen vorhanden', await gib(umgebung({ nimmt: null })), 'geladen');

print('\n--- Abbrechen und Ablehnen ---');
u = umgebung({ share: fehler('AbortError') });
eq('geschlossen ist abgebrochen', await gib(u), 'abgebrochen');
eq('ohne Download', u.geladen, 0);
u = umgebung({ share: fehler('NotAllowedError'), aktiv: false });
eq('Tipp verfallen: nochmal', await gib(u, { nochmal: true }), 'nochmal');
eq('noch nichts geladen', u.geladen, 0);
eq('ohne zweiten Versuch: laden', await gib(umgebung({ share: fehler('NotAllowedError'), aktiv: false })), 'geladen');
eq('frischer Tipp abgelehnt: laden', await gib(umgebung({ share: fehler('NotAllowedError'), aktiv: true }), { nochmal: true }), 'geladen');
let geworfen = '';
try { await gib(umgebung({ share: fehler('NotAllowedError'), standalone: true, aktiv: true })); }
catch (e) { geworfen = e.name; }
eq('Home-Bildschirm-App meldet den Fehler', geworfen, 'NotAllowedError');

print(`\nGesamt: ${pass} bestanden, ${fail} fehlgeschlagen`);
