// Ausfuehren: jsc --module-file=tests/physio.test.js
import * as PH from '../js/physio.js';
import * as P from '../js/program.js';

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), `(${JSON.stringify(a)} != ${JSON.stringify(b)})`);

const roh = '1; Halten; 5 x 30 s; taeglich\n\n2; Band; 3 x 15\nOhne Stufe';
eq('Text zu Uebungen', PH.ausText(roh).map(u => [u.stufe, u.name]), [[1, 'Halten'], [2, 'Band'], [1, 'Ohne Stufe']]);
eq('hin und zurueck', PH.ausText(PH.alsText(PH.ausText(roh))), PH.ausText(roh));
const physio = PH.bauePlaene([{ id: 'a', stufe: '2', text: roh }, { id: 'b', stufe: 1, text: '' }]);
eq('ohne Uebungen kein Plan', Object.keys(physio.plaene), ['a']);
const config = { injuries: [{ id: 'a', was: 'Fuss', status: 'aktiv' }] };
eq('nur die gewaehlte Stufe', PH.heuteDran(config, physio)[0].uebungen.map(u => u.name), ['Band']);
eq('ruhend: keine Karte', PH.heuteDran({ injuries: [{ id: 'a', was: 'Fuss', status: 'ruhend' }] }, physio), []);
eq('ohne Datei: keine Karte', PH.heuteDran(config, null), []);
const log = { date: '2026-12-23', type: 'physio', verletzung: 'a', uebungen: ['Band'] };
ok('abgehakt', PH.erledigt([log], 'a', '2026-12-23').has('Band'));
ok('kein Training', !P.istTraining(log));
const runde = { id: 'a', uebungen: [{ name: 'Band' }, { name: 'Ball' }] };
ok('halbe Runde', !PH.rundeVoll(runde, [], '2026-12-23', ['Band']));
ok('Runde in zwei Schritten voll', PH.rundeVoll(runde, [log], '2026-12-23', ['Ball']));
ok('gestern zaehlt nicht mit', !PH.rundeVoll(runde, [log], '2026-12-24', ['Ball']));
ok('ohne Plan nie voll', !PH.rundeVoll(undefined, [], '2026-12-23', ['Band']));
eq('Halten', PH.dosis('5 × 30 s'), { saetze: 5, sek: 30, halten: true });
eq('Wiederholungen mit Spanne', PH.dosis('3 × 8–12'), { saetze: 3, sek: 48, halten: false });
const kurs = PH.baueKurs([{ name: 'Halten', dosis: '2 x 30 s', cue: 'ruhig' }]);
eq('Ablauf', PH.ablauf(kurs).map(a => a.sekunden), [10, 30, 15, 30]);
eq('lange Saetze: eine Minute Pause', PH.ablauf(PH.baueKurs([{ name: 'Band', dosis: '2 × 90 s' }])).map(a => a.sekunden), [10, 90, 60, 90]);
eq('Dauer', kurs.gesamtSekunden, 85);

print(`\nGesamt: ${pass} bestanden, ${fail} fehlgeschlagen`);
