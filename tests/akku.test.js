// Ausfuehren: jsc --module-file=tests/akku.test.js
import * as A from '../js/akku.js';
import { TEXTE } from '../js/i18n.js';

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);

print('\n--- Tasten ---');
const tippe = s => [...s].reduce((p, z) => A.puffer(p, z), '');
eq('muede erkannt', A.getippt(tippe('muede')), true);
eq('müde erkannt', A.getippt(tippe('müde')), true);
eq('Grossbuchstaben zaehlen', A.getippt(tippe('MÜDE')), true);
eq('mitten im Text', A.getippt(tippe('ich bin so muede')), true);
eq('fast reicht nicht', A.getippt(tippe('mued')), false);
eq('anderes Wort', A.getippt(tippe('muede?')), false);
eq('Sondertasten aendern nichts', A.puffer('mu', 'Shift'), 'mu');
eq('Enter aendert nichts', A.puffer('mu', 'Enter'), 'mu');
eq('leere Taste aendert nichts', A.puffer('mu', ''), 'mu');
eq('keine Zeichenkette aendert nichts', A.puffer('mu', null), 'mu');
eq('der Puffer bleibt kurz', tippe('abcdefghijklmnop').length, A.PUFFER);
eq('leer erkannt: nein', A.getippt(''), false);
eq('undefined erkannt: nein', A.getippt(undefined), false);

print('\n--- Taps aufs Logo ---');
{
  let z = [];
  for (let i = 0; i < 4; i++) { const r = A.tipps(z, 1000 + i * 200); z = r.zeiten; eq(`Tap ${i + 1}: noch nicht`, r.ausgeloest, false); }
  const r5 = A.tipps(z, 1800);
  eq('der fuenfte Tap loest aus', r5.ausgeloest, true);
  eq('danach ist die Liste leer', r5.zeiten.length, 0);
  let l = [];
  for (let i = 0; i < 4; i++) l = A.tipps(l, 1000 + i * 1500).zeiten;
  eq('zu langsam: nichts', A.tipps(l, 1000 + 4 * 1500).ausgeloest, false);
  eq('alte Taps verfallen', A.tipps([0, 100, 200, 300], 10000).zeiten.length, 1);
  eq('genau am Rand zaehlt noch', A.tipps([1000, 1100, 1200, 1300], 1000 + A.TIPP_FENSTER).ausgeloest, true);
  eq('ohne Taps: einer', A.tipps([], 5).zeiten.length, 1);
  eq('die Eingabe bleibt unveraendert', (() => { const a = [1, 2]; A.tipps(a, 3); return a.length; })(), 2);
}

print('\n--- Laden ---');
{
  let p = A.START, n = 0;
  while (p < A.ZIEL && n < 200) { const q = A.schritt(p); ok(`Schritt ${n}: waechst`, q > p || p >= A.ZIEL); p = q; n++; if (n > 4) break; }
  p = A.START; n = 0;
  while (p < A.ZIEL && n < 200) { p = A.schritt(p); n++; }
  eq('er wird voll', p, A.ZIEL);
  ok('in vernuenftig vielen Schritten', n > 20 && n < 60, String(n));
  eq('nie ueber 100', A.schritt(99), 100);
  eq('bei 100 bleibt es 100', A.schritt(100), 100);
  eq('rot unter 20', A.stufe(10), 'rot');
  eq('gelb ab 20', A.stufe(20), 'gelb');
  eq('gelb bis 59', A.stufe(59), 'gelb');
  eq('gruen ab 60', A.stufe(60), 'gruen');
  eq('der Start ist rot', A.stufe(A.START), 'rot');
  eq('das Ziel ist gruen', A.stufe(A.ZIEL), 'gruen');
}

print('\n--- Satz des Tages ---');
{
  const d = new Date('2026-11-29T12:00:00');
  eq('derselbe Tag, derselbe Satz', A.satzNr(d), A.satzNr(new Date('2026-11-29T23:00:00')));
  ok('im Bereich', Array.from({ length: 60 }, (_, i) => A.satzNr(new Date(2026, 0, 1 + i))).every(n => n >= 1 && n <= A.SAETZE));
  ok('es kommen verschiedene vor', new Set(Array.from({ length: 60 }, (_, i) => A.satzNr(new Date(2026, 0, 1 + i)))).size > 1);
  const keys = ['akku.start', 'akku.mitte', ...Array.from({ length: A.SAETZE }, (_, i) => `akku.s.${i + 1}`)];
  ok('alle Saetze deutsch und englisch', keys.every(k => TEXTE.de[k] && TEXTE.en[k]));
  ok('keine Zusatztexte ueber die Zahl hinaus', !TEXTE.de[`akku.s.${A.SAETZE + 1}`]);
}

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
