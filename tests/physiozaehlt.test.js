// Ausfuehren: jsc --module-file=tests/physiozaehlt.test.js
import * as PH from '../js/physio.js';
import * as P from '../js/program.js';
import * as M from '../js/merch.js';
import * as C from '../js/coach.js';
import * as ST from '../js/stats.js';

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), `(${JSON.stringify(a)} != ${JSON.stringify(b)})`);

const ph = (date, extra = {}) => ({ date, type: 'physio', verletzung: 'a', uebungen: ['Band'], vollstaendig: true, ...extra });
const kraft = (date, success = true) => ({ date, type: 'strength', workout: 'A', lifts: [{ lift: 'squat', weight: 60, reps: [5, 5, 5, 5, 5], success }] });
const config = { week: { slots: [{ day: 1, type: 'strength' }, { day: 4, type: 'strength' }] } };
// Montag 2026-09-21 bis Sonntag 2026-09-27
const heute = new Date('2026-09-27T12:00:00');
const drei = [ph('2026-09-21'), ph('2026-09-22'), ph('2026-09-23')];

eq('halbe Runde zaehlt nicht', PH.physioTage([ph('2026-09-21', { vollstaendig: false })]), []);
eq('Fuss und Ruecken: ein Tag', PH.physioTage([ph('2026-09-21'), ph('2026-09-21', { verletzung: 'b' })]), ['2026-09-21']);
eq('zwei Tage: keine Woche', PH.physioWochen(['2026-09-21', '2026-09-22']), []);
eq('Woche am dritten Tag', PH.physioWochen(PH.physioTage(drei.concat([ph('2026-09-24')]))), ['2026-09-23']);
eq('sechs Tage: trotzdem ein Platz', M.wochenEinheiten(drei.concat([ph('2026-09-24'), ph('2026-09-25'), ph('2026-09-26')]), heute).map(e => e.art), ['physio']);

eq('nur Physio: fuenf', M.verstaerker(drei, config, heute).stufe, 5);
eq('Physio fuellt den Plan: zehn, nie elf', M.verstaerker(drei.concat([kraft('2026-09-24')]), config, heute).stufe, 10);
eq('Plan sauber ohne Physio: elf', M.verstaerker(drei.concat([kraft('2026-09-24'), kraft('2026-09-25')]), config, heute).stufe, 11);
eq('Physio am Krafttag zaehlt mit', M.wochenEinheiten([kraft('2026-09-21'), ...drei], heute).map(e => e.art), ['strength', 'physio']);
const voll = M.wochenStand(drei.concat([kraft('2026-09-24'), kraft('2026-09-25')]), config, heute);
eq('Plan voll: Physio ist Extra', [voll.plaetze.map(e => e.art), voll.extras.map(e => e.art)], [['strength', 'strength'], ['physio']]);
eq('Zwischenstand', M.wochenStand(drei.slice(0, 2), config, heute).physio, 2);

// Serie und Rang
eq('Rang zaehlt die Physio-Woche', M.rang(drei).wochen, 1);
eq('zwei Tage zaehlen nicht', M.rang(drei.slice(0, 2)).wochen, 0);
eq('Rekordserie ueber eine Physio-Woche', ST.laengsteSerie([kraft('2026-09-14'), ...drei, kraft('2026-09-28')]), 3);

const voreinstellung = { lifts: { squat: { name: 'Squat', start: 60, increment: 2.5 } }, workouts: { A: [{ lift: 'squat', sets: 5, reps: 5 }], B: [{ lift: 'squat', sets: 5, reps: 5 }] } };
const nurKraft = P.deriveState(voreinstellung, [kraft('2026-09-14')]);
const mit = P.deriveState(voreinstellung, [kraft('2026-09-14'), ...drei]);
eq('Physio aendert keine Gewichte', mit.lifts, nurKraft.lifts);
eq('und nicht die Historie', mit.history, nurKraft.history);
eq('Tage stehen im Zustand', mit.physioTage, ['2026-09-21', '2026-09-22', '2026-09-23']);
eq('Serie auf Heute', C.directive(mit, voreinstellung, heute).streak, 2);

// Monats-Tour: verletzt vom 8. bis 21. September = 14 Tage = 6 Physio-Tage
const verletzt = { ...config, injuries: [{ id: 'a', was: 'Fuss', art: 'akut', status: 'ruhend', seit: '2026-09-08', bis: '2026-09-21' }] };
const logs = [kraft('2026-09-01'), ...['08', '09', '10', '11', '14', '15'].map(t => ph(`2026-09-${t}`))];
const ende = new Date('2026-10-05T12:00:00');
const tour = M.monatsTour(logs, verletzt, '2026-09', { heute: ende });
const ziel = tour.ziele.find(z => z.id === 'physio');
eq('Physio-Ziel', [ziel.ist, ziel.soll, ziel.ok], [6, 6, true]);
ok('ohne Physio-Log bleibt die Tour wie sie war', !M.monatsTour([kraft('2026-09-01')], verletzt, '2026-09', { heute: ende }).ziele.some(z => z.id === 'physio'));
const ganz = { ...config, injuries: [{ id: 'a', was: 'Fuss', art: 'akut', status: 'ruhend', seit: '2026-09-01', bis: '2026-09-30' }] };
const krank = M.monatsTour([kraft('2026-08-03'), ...logs.slice(1)], ganz, '2026-09', { heute: ende });
eq('ganz verletzt: nur das Physio-Ziel', [krank.pause, krank.ziele.map(z => z.id)], [false, ['physio']]);


/* Verlauf: Stufe und Schmerz je Tag */
const v = PH.verlauf([ph('2026-09-21'), ph('2026-09-22', { stufe: 1, schmerz: 6, finished: '1' }),
  ph('2026-09-22', { stufe: 2, finished: '2' }), ph('2026-09-23', { stufe: 2, schmerz: 0 }), ph('2026-09-24', { verletzung: 'b', schmerz: 9 }),
  ph('2026-09-25', { schmerz: 11 })], 'a');
eq('Verlauf: je Tag die letzte Angabe, alte Logs ohne Werte fehlen', v,
  [{ date: '2026-09-22', stufe: 2, schmerz: 6 }, { date: '2026-09-23', stufe: 2, schmerz: 0 }]);

/* Aufnaeher nach Physio-Wochen */
const wochen = n => Array.from({ length: n }, (_, w) => [0, 1, 2].map(d =>
  ph(new Date(Date.UTC(2026, 0, 5 + 7 * w + d)).toISOString().slice(0, 10)))).flat();
const verdient = logs => M.aufnaeher(logs, { ...config, lifts: {} }, [], heute).filter(a => a.id.startsWith('physio-') && a.verdient).map(a => a.id);
eq('ohne Physio-Log keine leeren Kreise', M.aufnaeher([kraft('2026-09-24')], { ...config, lifts: {} }, [], heute).some(a => a.id.startsWith('physio-')), false);
eq('zwei Tage: noch nichts', verdient(wochen(1).slice(0, 2)), []);
eq('eine Woche', verdient(wochen(1)), ['physio-1']);
eq('vier Wochen', verdient(wochen(4)), ['physio-1', 'physio-4']);
eq('zwoelf Wochen', verdient(wochen(12)), ['physio-1', 'physio-4', 'physio-12']);
eq('Schmerz und Stufe aendern nichts', verdient(wochen(1).map(l => ({ ...l, stufe: 3, schmerz: 10 }))), ['physio-1']);

print(`\nGesamt: ${pass} bestanden, ${fail} fehlgeschlagen`);
