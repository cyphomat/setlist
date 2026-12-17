// Ausfuehren: jsc --module-file=tests/aftershow.test.js
import * as AS from '../js/aftershow.js';

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);

const config = { bar: 20, rounding: 2.5, firstWorkout: 'A',
  lifts: { squat: { name: 'Kniebeuge', start: 60, increment: 2.5 }, deadlift: { name: 'Kreuzheben', start: 80, increment: 5 } },
  week: { slots: [{ type: 'strength', day: 1 }, { type: 'strength', day: 3 }] } };
const satz = (lift, weight, reps) => ({ lift, weight, reps, sets: reps.length, target: 5, success: true });
const kraft = (date, ...lifts) => ({ type: 'strength', date, workout: 'A', lifts });
const heute = new Date('2026-12-20T12:00:00');
const logs = [
  kraft('2026-09-28', satz('squat', 60, [5, 5, 5, 5, 5]), satz('deadlift', 100, [5])),
  kraft('2026-09-30', satz('squat', 62.5, [5, 5, 5, 5, 5])),
  kraft('2026-10-05', satz('squat', 65, [5, 5, 5, 5, 5])),
  { type: 'maxout', date: '2026-10-07', lift: 'deadlift', weight: 130, reps: 1 }
];
const karte = (a, art) => a.karten.find(k => k.art === art);

print('\n--- Karten ---');
const a = AS.aftershow(logs, config, 2026, { heute });
eq('Vorschau vor Silvester', a.status, 'vorschau');
eq('erst Intro', a.karten[0].art, 'intro');
eq('zuletzt Zugabe', a.karten[a.karten.length - 1].art, 'zugabe');
eq('Gigs sind Trainingstage', karte(a, 'tour').gigs, 4);
eq('Headliner ist der Lift mit den meisten Saetzen', karte(a, 'headliner').lift, 'squat');
eq('Saetze gezaehlt', karte(a, 'headliner').saetze, 15);
eq('Zuwachs von der ersten Einheit', karte(a, 'headliner').von, 60);
eq('bis zur letzten, nicht zum naechsten Gewicht', karte(a, 'headliner').bis, 65);
const eingemessen = [kraft('2026-08-28', satz('squat', 47.5, [5])), { type: 'anpassung', date: '2026-08-28', gewichte: { squat: 80 } }, ...logs.map(l => l)];
eingemessen.push(kraft('2026-08-30', satz('squat', 57.5, [5])));
eq('Einmess-Einheit ist kein Ausgangspunkt', karte(AS.aftershow(eingemessen, config, 2026, { heute }), 'headliner').von, 57.5);
eq('Hit ist das Schwerste (Max-Out)', karte(a, 'hit').weight, 130);
ok('ohne Waage keine Gewichtskarte', !karte(a, 'waage'));
ok('ohne Fahrten keine Kilometer', karte(a, 'tour').km === 0);
ok('ein Jahr ohne Einheit gibt nichts', AS.aftershow(logs, config, 2025, { heute }) === null);
ok('Zukunft zaehlt nicht', karte(AS.aftershow(logs, config, 2026, { heute: new Date('2026-10-01T12:00:00') }), 'tour').gigs === 2);
const tag = s => new Date(`${s}T12:00:00`);
eq('kein Popup vor Silvester', AS.popupJahr(tag('2026-12-30'), null), null);
eq('Popup an Silvester', AS.popupJahr(tag('2026-12-31'), null), 2026);
eq('Popup im Januar fuers alte Jahr', AS.popupJahr(tag('2027-01-15'), null), 2026);
eq('nur einmal', AS.popupJahr(tag('2027-01-01'), '2026'), null);
eq('naechstes Jahr wieder', AS.popupJahr(tag('2027-12-31'), '2026'), 2027);
eq('ab Februar Ruhe', AS.popupJahr(tag('2027-02-01'), null), null);
ok('keine Logs, keine Karten', AS.aftershow([], config, 2026, { heute }) === null);
eq('ab Silvester fertig', AS.aftershow(logs, config, 2026, { heute: new Date('2026-12-31T12:00:00') }).status, 'fertig');

print('\n--- Poster ---');
const po = a.poster;
eq('Monate mit Gig, in Reihenfolge', po.monate.map(m => m.monat).join(), '2026-09,2026-10');
eq('Gigs je Monat', po.monate.map(m => m.gigs).join(), '2,2');
eq('Summe passt zur Bilanz', po.monate.reduce((s, m) => s + m.gigs, 0), po.gigs);
eq('Headliner', po.headliner, 'squat');
eq('Hit', po.hit.weight, 130);
const mitRad = AS.aftershow(logs, config, 2026, { heute, fahrten: [{ date: '2026-09-28', km: 20 }, { date: '2026-11-01', km: 30 }] }).poster;
eq('Fahrt am Trainingstag zaehlt nicht doppelt', mitRad.monate.map(m => m.gigs).join(), '2,2,1');
ok('nichts von der Waage', !/waage|delta|schnitt/.test(JSON.stringify(po)));

print('\n--- Tonnage-Vergleich ---');
eq('84 t sind 17 Elefanten', AS.vergleich(84).n, 17);
eq('unter 10 t Kleinwagen', AS.vergleich(6).art, 'kleinwagen');
ok('zu wenig, kein Vergleich', AS.vergleich(1) === null);

print('\n--- Waage ---');
const tage = (n, f) => Array.from({ length: n }, (_, i) => {
  const d = new Date(2026, 9, 1 + i * 3, 12);
  return { date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, weight: f(i) };
});
const runter = AS.waage(tage(20, i => 95 - i * 0.2), '2026-09-28', '2026-12-20');
ok('Abnahme wird erzaehlt', runter && runter.delta < 0 && runter.bis < runter.von);
ok('Zunahme bleibt ungesagt', AS.waage(tage(20, i => 90 + i * 0.2), '2026-09-28', '2026-12-20') === null);
ok('zu wenige Messungen', AS.waage(tage(10, i => 95 - i), '2026-09-28', '2026-12-20') === null);
ok('Werte vor dem Start zaehlen nicht', AS.waage(tage(20, i => 95 - i * 0.2), '2026-11-20', '2026-12-20') === null);

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
