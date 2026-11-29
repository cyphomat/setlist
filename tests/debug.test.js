// Ausfuehren: jsc --module-file=tests/debug.test.js
import * as D from '../js/debug.js';

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);

const speicher = {};
globalThis.localStorage = {
  getItem: k => (k in speicher ? speicher[k] : null),
  setItem: (k, v) => { speicher[k] = String(v); },
  removeItem: k => { delete speicher[k]; }
};
const nov = new Date('2026-11-29T12:00:00'), dez = new Date('2026-12-01T12:00:00');

print('\n--- Debug-Schalter ---');
eq('anfangs aus', D.tourDebug(nov), null);
D.setzeTourDebug(true, nov);
eq('an: der Monat steht da', D.tourDebug(nov), '2026-11');
eq('gespeichert ist nur der Monat', speicher[D.SCHLUESSEL], '2026-11');
eq('am selben Monat noch an', D.tourDebug(new Date('2026-11-01T00:30:00')), '2026-11');
eq('im naechsten Monat von selbst aus', D.tourDebug(dez), null);
eq('der Schluessel bleibt, gilt aber nicht', speicher[D.SCHLUESSEL], '2026-11');
D.setzeTourDebug(false, nov);
eq('aus: nichts mehr gespeichert', D.SCHLUESSEL in speicher, false);
eq('aus: kein Monat', D.tourDebug(nov), null);
D.setzeTourDebug(true, dez);
eq('im Dezember eingeschaltet: Dezember', D.tourDebug(dez), '2026-12');
eq('und im November nicht', D.tourDebug(nov), null);
speicher[D.SCHLUESSEL] = 'quatsch';
eq('ein kaputter Wert schaltet nicht ein', D.tourDebug(nov), null);

print('\n--- Kaputter Speicher ---');
globalThis.localStorage = { getItem: () => { throw new Error('gesperrt'); }, setItem: () => { throw new Error('gesperrt'); }, removeItem: () => { throw new Error('gesperrt'); } };
eq('Lesen faellt nicht um: aus', D.tourDebug(nov), null);
let fehler = null; try { D.setzeTourDebug(true, nov); D.setzeTourDebug(false, nov); } catch (e) { fehler = e; }
eq('Schreiben faellt nicht um', fehler, null);
delete globalThis.localStorage;
eq('ganz ohne Speicher: aus', D.tourDebug(nov), null);

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
