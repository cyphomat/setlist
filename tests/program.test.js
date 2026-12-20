// Ausfuehren:  /System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc --module-file=tests/program.test.js
// Kein Node, kein Framework — die Regeln des Programms als ausfuehrbare Doku.
import * as P from '../js/program.js';

let pass = 0, fail = 0;
function ok(name, cond, extra = '') {
  if (cond) { pass++; print(`  ok   ${name}`); }
  else { fail++; print(`  FAIL ${name} ${extra}`); }
}
function eq(name, a, b) { ok(name, a === b, `(${a} != ${b})`); }

const config = {
  bar: 20, rounding: 2.5,
  deload: { afterFails: 3, factor: 0.9 },
  lifts: {
    squat:    { name: 'Kniebeuge',       increment: 2.5, start: 47.5 },
    bench:    { name: 'Bankdrücken',     increment: 2.5, start: 35.0 },
    row:      { name: 'Rudern',          increment: 2.5, start: 32.5 },
    ohp:      { name: 'Schulterdrücken', increment: 2.5, start: 25.0 },
    deadlift: { name: 'Kreuzheben',      increment: 5.0, start: 60.0 }
  },
  workouts: {
    A: [{ lift: 'squat', sets: 5, reps: 5 }, { lift: 'bench', sets: 5, reps: 5 }, { lift: 'row', sets: 5, reps: 5 }],
    B: [{ lift: 'squat', sets: 5, reps: 5 }, { lift: 'ohp', sets: 5, reps: 5 }, { lift: 'deadlift', sets: 1, reps: 5 }]
  },
  firstWorkout: 'A',
  week: { slots: [{ day: 1, type: 'strength' }, { day: 2, type: 'ride' }, { day: 4, type: 'strength' }, { day: 6, type: 'ride' }] },
  rides: [{ label: 'Z2', detail: 'ruhig' }, { label: 'SST', detail: 'zaeh' }]
};

const win  = (lift, weight, sets = 5) => ({ lift, weight, sets, target: 5, reps: Array(sets).fill(5), success: true });
const lose = (lift, weight)          => ({ lift, weight, sets: 5, target: 5, reps: [5,5,5,4,3], success: false });

print('\n--- Startzustand ---');
let s = P.initialState(config);
eq('Kniebeuge startet bei 47,5', s.lifts.squat.weight, 47.5);
eq('erste Einheit ist A', s.next, 'A');

print('\n--- Erfolg steigert ---');
s = P.applyLog(s, config, { date: '2026-09-01', workout: 'A',
  lifts: [win('squat', 47.5), win('bench', 35), win('row', 32.5)] });
eq('Kniebeuge +2,5', s.lifts.squat.weight, 50);
eq('Bank +2,5', s.lifts.bench.weight, 37.5);
eq('danach kommt B', s.next, 'B');

print('\n--- Kreuzheben steigt in 5er-Schritten, 1x5 ---');
s = P.applyLog(s, config, { date: '2026-09-04', workout: 'B',
  lifts: [win('squat', 50), win('ohp', 25), win('deadlift', 60, 1)] });
eq('Kreuzheben +5', s.lifts.deadlift.weight, 65);
eq('Schulterdruecken +2,5', s.lifts.ohp.weight, 27.5);
eq('danach wieder A', s.next, 'A');
eq('Kniebeuge steigt in beiden Workouts', s.lifts.squat.weight, 52.5);

print('\n--- Fehlversuche zaehlen, Gewicht bleibt ---');
let f = P.initialState(config);
for (let i = 1; i <= 2; i++) {
  f = P.applyLog(f, config, { date: `2026-09-0${i}`, workout: 'A', lifts: [lose('squat', 47.5)] });
  eq(`nach ${i}. Fehlversuch weiter 47,5`, f.lifts.squat.weight, 47.5);
  eq(`Fehlerzaehler = ${i}`, f.lifts.squat.fails, i);
}

print('\n--- Dritter Fehlversuch loest Deload aus ---');
f = P.applyLog(f, config, { date: '2026-09-03', workout: 'A', lifts: [lose('squat', 47.5)] });
eq('Deload auf 90 %, auf 2,5 gerundet', f.lifts.squat.weight, 42.5);
eq('Fehlerzaehler zurueckgesetzt', f.lifts.squat.fails, 0);

print('\n--- Erfolg setzt den Zaehler zurueck ---');
let g = P.initialState(config);
g = P.applyLog(g, config, { date: '2026-09-01', workout: 'A', lifts: [lose('bench', 35)] });
eq('ein Fehlversuch', g.lifts.bench.fails, 1);
g = P.applyLog(g, config, { date: '2026-09-03', workout: 'A', lifts: [win('bench', 35)] });
eq('Zaehler wieder 0', g.lifts.bench.fails, 0);
eq('und Steigerung', g.lifts.bench.weight, 37.5);

print('\n--- Die tragende Invariante: state ist aus den Logs ableitbar ---');
const logs = [
  { date: '2026-09-01', workout: 'A', lifts: [win('squat', 47.5), win('bench', 35), win('row', 32.5)] },
  { date: '2026-09-04', workout: 'B', lifts: [win('squat', 50), win('ohp', 25), win('deadlift', 60, 1)] },
  { date: '2026-09-08', workout: 'A', lifts: [lose('squat', 52.5), win('bench', 37.5), win('row', 35)] }
];
const sequential = logs.reduce((st, l) => P.applyLog(st, config, l), P.initialState(config));
const derived = P.deriveState(config, logs);
eq('Neuberechnung == schrittweise Anwendung', JSON.stringify(derived.lifts), JSON.stringify(sequential.lifts));
const shuffled = P.deriveState(config, [logs[2], logs[0], logs[1]]);
eq('Reihenfolge der Dateien egal (wird sortiert)', JSON.stringify(shuffled.lifts), JSON.stringify(derived.lifts));

print('\n--- Wochenplan ---');
const week = P.planWeek(P.initialState(config), config, new Date(2026, 8, 2));
eq('vier Slots', week.length, 4);
eq('Montag Kraft A', week[0].workout, 'A');
eq('Donnerstag Kraft B', week[2].workout, 'B');
eq('Dienstag ist Rad', week[1].type, 'ride');
eq('Wochentage stimmen', week.map(w => w.day).join(','), 'Mo,Di,Do,Sa');

print('\n--- Abgehakt wird nur, was zum Slot passt ---');
// Regression: eine Krafteinheit am Dienstag hat frueher die Radeinheit
// desselben Tages als erledigt markiert.
const MI = new Date(2026, 8, 2);                    // Mi, 02.09.2026
const mitKraftAmDi = { ...P.initialState(config), history: [{ date: '2026-09-01', workout: 'A' }] };
const w2 = P.planWeek(mitKraftAmDi, config, MI);
eq('Dienstag ist der Rad-Slot', w2[1].type, 'ride');
eq('Krafteinheit hakt die Radeinheit NICHT ab', w2[1].done, false);
const mitKraftAmMo = { ...P.initialState(config), history: [{ date: '2026-08-31', workout: 'A' }] };
eq('Krafteinheit hakt den Kraft-Slot ab', P.planWeek(mitKraftAmMo, config, MI)[0].done, true);

print('\n--- Rundung ---');
eq('42,3 -> 42,5', P.roundTo(42.3, 2.5), 42.5);
eq('41,1 -> 40', P.roundTo(41.1, 2.5), 40);

print(`\n========== ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);

print('\n--- Ein WOD darf die Progression nicht anfassen ---');
let wodState = P.initialState(config);
wodState = P.applyLog(wodState, config, {
  date: '2026-09-02', type: 'wod', label: 'AMRAP 12', lifts: []
});
eq('Kniebeuge unveraendert', wodState.lifts.squat.weight, 47.5);
eq('A/B-Wechsel unveraendert', wodState.next, 'A');
eq('taucht trotzdem in der Historie auf', wodState.history.length, 1);
eq('und ist als WOD markiert', wodState.history[0].type, 'wod');

wodState = P.applyLog(wodState, config, {
  date: '2026-09-03', workout: 'A', type: 'strength',
  lifts: [win('squat', 47.5), win('bench', 35), win('row', 32.5)]
});
eq('Krafteinheit danach steigert normal', wodState.lifts.squat.weight, 50);
eq('und dreht den Wechsel weiter', wodState.next, 'B');

print('\n--- Ein WOD hakt keinen Kraft-Slot ab ---');
const MI2 = new Date(2026, 8, 2);
const nurWod = { ...P.initialState(config), history: [{ date: '2026-08-31', type: 'wod', label: 'AMRAP' }] };
eq('Montag bleibt offen', P.planWeek(nurWod, config, MI2)[0].done, false);

print('\n--- Unvollstaendige Konfiguration kippt die Woche nicht ---');
// Eine von Hand geschriebene config.json ist selten vollstaendig. Frueher
// starb der ganze Startbildschirm an einem fehlenden week-Block, ohne dass
// irgendwo stand, warum.
{
  const basis = {
    bar: 20, rounding: 2.5, deload: { afterFails: 3, factor: 0.9 },
    lifts: { squat: { name: 'Back Squat', increment: 2.5, start: 40 } },
    workouts: { A: [{ lift: 'squat', sets: 5, reps: 5 }], B: [{ lift: 'squat', sets: 5, reps: 5 }] },
    firstWorkout: 'A', rest: { normal: 90, afterFail: 180 }, plates: [25, 20, 10, 5, 2.5]
  };
  const haelt = (name, cfg, erwartet) => {
    try {
      const w = P.planWeek(P.initialState(cfg), cfg, new Date(2026, 8, 2));
      ok(name, w.length === erwartet, `(${w.length} statt ${erwartet} Slots)`);
    } catch (e) { ok(name, false, e.message); }
  };
  haelt('ohne week-Block', { ...basis }, 0);
  haelt('week ohne slots', { ...basis, week: {} }, 0);
  haelt('slots ist kein Array', { ...basis, week: { slots: 'nein' } }, 0);
  haelt('Radslot ohne rides', { ...basis, week: { slots: [{ day: 1, type: 'ride' }] } }, 0);
  haelt('Radslot mit leerem rides', { ...basis, week: { slots: [{ day: 1, type: 'ride' }] }, rides: [] }, 0);
  haelt('Krafttag bleibt, Radtag faellt weg',
    { ...basis, week: { slots: [{ day: 1, type: 'strength' }, { day: 2, type: 'ride' }] } }, 1);
  haelt('leerer Slot in der Liste',
    { ...basis, week: { slots: [null, { day: 1, type: 'strength' }] } }, 1);
  haelt('vollstaendig bleibt vollstaendig',
    { ...basis, week: { slots: [{ day: 1, type: 'strength' }, { day: 4, type: 'strength' }] } }, 2);

  // Mit Radeinheiten im Vorrat kommt der Radslot ganz normal durch.
  const mitRad = { ...basis, week: { slots: [{ day: 2, type: 'ride' }] },
                   rides: [{ label: 'Z2', detail: '60 Min ruhig' }] };
  const w = P.planWeek(P.initialState(mitRad), mitRad, new Date(2026, 8, 2));
  eq('Radslot mit Vorrat kommt durch', w.length, 1);
  eq('und traegt seine Beschriftung', w[0].label, 'Z2');
}

print('\n--- Abgewaehlter Satz hinterlaesst ein Loch ---');
// Der Fehler aus dem Studio: alle fuenf Saetze abgehakt, dann einen wieder
// abgewaehlt. `delete` hinterlaesst ein Loch, ohne die Laenge zu aendern —
// und `every`/`map` ueberspringen Loecher stillschweigend. Die Uebung galt
// dadurch als fertig, das Loch landete als null im Log und ging dort als
// erfuellt durch: das Gewicht stieg fuer einen Satz, den man gerade
// ausdruecklich zurueckgenommen hatte.
{
  const voll = [5, 5, 5, 5, 5];
  ok('fuenf erfasste Saetze sind vollstaendig', P.saetzeVollstaendig(voll, 5));

  const mitLoch = [5, 5, 5, 5, 5];
  delete mitLoch[2];
  ok('mit Loch NICHT vollstaendig', !P.saetzeVollstaendig(mitLoch, 5));
  // Zur Erinnerung, warum es die Funktion ueberhaupt gibt:
  ok('die alte Pruefung waere hier faelschlich gruen gewesen',
    mitLoch.length === 5 && mitLoch.every(v => v !== undefined));

  ok('zu wenige Saetze sind nicht vollstaendig', !P.saetzeVollstaendig([5, 5, 5], 5));
  ok('leer ist nicht vollstaendig', !P.saetzeVollstaendig([], 5));
  ok('undefined am Ende zaehlt nicht', !P.saetzeVollstaendig([5, 5, 5, 5, undefined], 5));
  ok('null zaehlt ebenfalls nicht', !P.saetzeVollstaendig([5, 5, null, 5, 5], 5));
  ok('eine Null als Wiederholungszahl ist erfasst', P.saetzeVollstaendig([0, 0, 0, 0, 0], 5));
  ok('kein Array ist nicht vollstaendig', !P.saetzeVollstaendig(null, 5));
  ok('ohne Satzzahl nicht vollstaendig', !P.saetzeVollstaendig([5], 0));
  ok('mehr erfasst als gefordert reicht', P.saetzeVollstaendig([5, 5, 5, 5, 5, 5], 5));
  ok('Einzelsatz-Uebung wie Deadlift', P.saetzeVollstaendig([5], 1));
}

print('\n--- Und was daraus ins Log geht ---');
{
  const mitLoch = [5, 5, 5, 5, 5];
  delete mitLoch[2];
  const liste = P.saetzeAlsListe(mitLoch, 5);
  eq('das Loch wird eine echte Null', JSON.stringify(liste), '[5,5,0,5,5]');
  ok('und faellt damit als Fehlversuch auf',
    !P.isSuccess({ reps: liste, sets: 5 }, 5));
  // Vorher blieb das Loch erhalten und wurde stillschweigend uebersprungen.
  const alt = mitLoch.slice(0, 5).map(r => r ?? 0);
  ok('die alte Zeile haette den Fehlversuch verschluckt',
    alt.length === 5 && alt.every(r => r >= 5));

  eq('fehlende Saetze am Ende werden Nullen',
    JSON.stringify(P.saetzeAlsListe([5, 5], 5)), '[5,5,0,0,0]');
  eq('null wird zur Null', JSON.stringify(P.saetzeAlsListe([5, null, 5], 3)), '[5,0,5]');
  eq('kein Array ergibt lauter Nullen',
    JSON.stringify(P.saetzeAlsListe(undefined, 3)), '[0,0,0]');
  eq('ueberzaehlige Saetze werden abgeschnitten',
    JSON.stringify(P.saetzeAlsListe([5, 5, 5, 5, 5, 5, 5], 5)), '[5,5,5,5,5]');
  eq('mehr Wiederholungen als Ziel bleiben stehen',
    JSON.stringify(P.saetzeAlsListe([5, 8, 5], 3)), '[5,8,5]');
}

print('\n--- Max-Out ist ein Test, kein Programmschritt ---');
let mo = P.initialState(config);
mo = P.applyLog(mo, config, { date:'2026-09-10', type:'maxout', lift:'squat', weight:90, reps:1 });
eq('A/B-Wechsel unberuehrt', mo.next, 'A');
eq('Arbeitsgewicht unveraendert ohne Uebernahme', mo.lifts.squat.weight, 47.5);
eq('steht aber in der Historie', mo.history[0].type, 'maxout');

print('\n--- ... ausser du uebernimmst das Ergebnis ---');
let mo2 = P.initialState(config);
mo2.lifts.squat.fails = 2;
mo2 = P.applyLog(mo2, config, { date:'2026-09-10', type:'maxout', lift:'squat', weight:90, reps:1, newWorking:72 });
eq('neues Arbeitsgewicht auf 2,5 gerundet', mo2.lifts.squat.weight, 72.5);
eq('Fehlerzaehler zurueckgesetzt', mo2.lifts.squat.fails, 0);
eq('A/B trotzdem unberuehrt', mo2.next, 'A');
const mo3 = P.applyLog(P.initialState(config), config,
  { date:'2026-09-10', type:'maxout', lift:'squat', weight:90, reps:1, newWorking:5 });
eq('nie unter Hantelgewicht', mo3.lifts.squat.weight, 20);

print('\n--- Und die Ableitbarkeit bleibt ---');
const gemischt = [
  { date:'2026-09-01', workout:'A', type:'strength', lifts:[win('squat',47.5),win('bench',35),win('row',32.5)] },
  { date:'2026-09-05', type:'maxout', lift:'squat', weight:90, reps:1, newWorking:72 },
  { date:'2026-09-08', workout:'B', type:'strength', lifts:[win('squat',72.5),win('ohp',25),win('deadlift',60,1)] }
];
const abgeleitet = P.deriveState(config, gemischt);
eq('Kniebeuge nach Uebernahme und einer Einheit', abgeleitet.lifts.squat.weight, 75);
eq('nur die Krafteinheiten drehen den Wechsel', abgeleitet.next, 'A');

print('\n--- Geschaetztes Einer-Maximum ---');
eq('eine Wiederholung ist gemessen', P.e1rm(100, 1), 100);
eq('Formel bei 1 Wiederholung', P.e1rmFormel(1), 'gemessen');
eq('bis 6 Wiederholungen Brzycki', P.e1rmFormel(5), 'Brzycki');
eq('darueber Epley', P.e1rmFormel(8), 'Epley');
eq('Platten mit Ortsstange 10 kg: 30 kg = 10 je Seite', P.plattenText(30, { bar: 10 }), '10');
eq('Platten mit Ortsstange 20 kg: 30 kg = 5 je Seite', P.plattenText(30, { bar: 20 }), '5');
ok('Gewicht unter der Ortsstange ist nicht ladbar', P.platten(15, { bar: 20 }) === null);
ok('5 Wiederholungen mit 100 kg ergeben rund 112,5', Math.abs(P.e1rm(100,5) - 112.5) < 0.6, P.e1rm(100,5));
ok('8 Wiederholungen mit 100 kg ergeben rund 126,7', Math.abs(P.e1rm(100,8) - 126.7) < 0.6, P.e1rm(100,8));
ok('mehr Wiederholungen ergeben mehr Maximum', P.e1rm(100,6) > P.e1rm(100,3));
eq('ueber 12 Wiederholungen keine Schaetzung', P.e1rm(100,15), null);
eq('ohne Gewicht keine Schaetzung', P.e1rm(0,5), null);

print('\n--- Arbeitsgewicht aus dem Maximum ---');
eq('80 % von 100, gerundet', P.arbeitsgewichtAus(100), 80);
eq('nie unter der Hantel', P.arbeitsgewichtAus(10), 20);
eq('ohne Maximum nichts', P.arbeitsgewichtAus(null), null);

print('\n--- Plattenrechner ---');
const cfg = { bar: 20, rounding: 2.5, plates: P.STANDARD_SCHEIBEN };
eq('leere Stange hat keine Scheiben', JSON.stringify(P.platten(20, cfg)), '[]');
eq('60 kg sind 20 pro Seite', JSON.stringify(P.platten(60, cfg)), '[20]');
eq('100 kg sind 25+15 pro Seite', JSON.stringify(P.platten(100, cfg)), '[25,15]');
eq('47,5 kg sind 10+2,5+1,25', JSON.stringify(P.platten(47.5, cfg)), '[10,2.5,1.25]');
eq('unter Hantelgewicht nicht ladbar', P.platten(15, cfg), null);
eq('krummes Gewicht nicht ladbar', P.platten(21, cfg), null);
eq('Text fuer 100 kg', P.plattenText(100, cfg), '25 + 15');
eq('Text fuer 60 kg', P.plattenText(60, cfg), '20');
eq('Text fuer die leere Stange', P.plattenText(20, cfg), 'leere Stange');
eq('110 kg sind 25 + 20 pro Seite', P.plattenText(110, cfg), '25 + 20');
eq('doppelte Scheiben werden gezaehlt', P.plattenText(120, cfg), '2×25');
// Gegenprobe: Summe muss stimmen
let summenFehler = 0;
for (let w = 20; w <= 200; w += 2.5) {
  const p = P.platten(w, cfg);
  if (p && Math.abs(20 + 2 * p.reduce((a, b) => a + b, 0) - w) > 1e-6) summenFehler++;
}
eq('jede Aufteilung ergibt wieder das Gewicht', summenFehler, 0);

print('\n--- Aufwaermsaetze ---');
const ws = P.waermsaetze(80, cfg);
eq('beginnt mit der leeren Stange', ws[0].weight, 20);
eq('und zwar zweimal', ws[0].saetze, 2);
ok('steigen an', ws.every((s, i) => i === 0 || s.weight > ws[i-1].weight), JSON.stringify(ws.map(s=>s.weight)));
ok('bleiben unter dem Arbeitsgewicht', ws.every(s => s.weight < 80));
ok('Wiederholungen sinken bei steigender Last', ws[ws.length-1].reps <= ws[1].reps);
ok('alle sind ladbar', ws.every(s => P.platten(s.weight, cfg) !== null), JSON.stringify(ws.map(s=>s.weight)));
eq('bei fast leerer Stange nur die Stange', P.waermsaetze(22.5, cfg).length, 1);
const ws2 = P.waermsaetze(47.5, cfg);
ok('keine doppelten Gewichte', new Set(ws2.map(s=>s.weight)).size === ws2.length, JSON.stringify(ws2.map(s=>s.weight)));

print('\n--- Wattziele aus der FTP ---');
eq('88 bis 93 Prozent von 240', P.wattBereich([0.88, 0.93], 240), '211–223 W');
eq('gleiche Grenzen ergeben einen Wert', P.wattBereich([0.7, 0.7], 200), '140 W');
eq('ohne FTP kein Ziel', P.wattBereich([0.88, 0.93], null), null);
eq('ohne Bereich kein Ziel', P.wattBereich(null, 240), null);
eq('unvollstaendiger Bereich ergibt nichts', P.wattBereich([0.88], 240), null);

print('\n--- Anpassung der Arbeitsgewichte ---');
let ang = P.initialState(config);
ang.lifts.squat.fails = 2;
ang = P.applyLog(ang, config, {
  date:'2026-08-28', type:'anpassung', grund:'Wiedereinstieg war zu vorsichtig',
  gewichte:{ squat:65, bench:47.5, deadlift:80 }
});
eq('Kniebeuge gesetzt', ang.lifts.squat.weight, 65);
eq('Bank gesetzt', ang.lifts.bench.weight, 47.5);
eq('Kreuzheben gesetzt', ang.lifts.deadlift.weight, 80);
eq('Fehlerzaehler zurueckgesetzt', ang.lifts.squat.fails, 0);
eq('nicht genannte Uebung unveraendert', ang.lifts.row.weight, 32.5);
eq('A/B-Wechsel unberuehrt', ang.next, 'A');
eq('steht in der Historie', ang.history[0].type, 'anpassung');
eq('mit Begruendung', ang.history[0].grund, 'Wiedereinstieg war zu vorsichtig');
eq('krumme Werte werden gerundet',
   P.applyLog(P.initialState(config), config, { date:'x', type:'anpassung', gewichte:{ squat:63.9 } }).lifts.squat.weight, 65);
eq('nie unter Hantelgewicht',
   P.applyLog(P.initialState(config), config, { date:'x', type:'anpassung', gewichte:{ squat:5 } }).lifts.squat.weight, 20);

print('\n--- Und danach laeuft die Progression normal weiter ---');
const kette = [
  { date:'2026-08-28', type:'anpassung', gewichte:{ squat:65, bench:47.5, row:45 } },
  { date:'2026-08-31', workout:'A', type:'strength',
    lifts:[win('squat',65), win('bench',47.5), win('row',45)] }
];
const nachher = P.deriveState(config, kette);
eq('Kniebeuge steigt von der neuen Basis', nachher.lifts.squat.weight, 67.5);
eq('nur die Krafteinheit dreht den Wechsel', nachher.next, 'B');
eq('und alles bleibt ableitbar',
   JSON.stringify(P.deriveState(config, [kette[1], kette[0]]).lifts), JSON.stringify(nachher.lifts));

print('\n--- Zwei Logs am selben Tag: die Uhrzeit entscheidet ---');
const einheitFrueh = { date:'2026-08-28', workout:'A', type:'strength',
  started:'2026-08-28T08:02:27.632Z', finished:'2026-08-28T08:02:56.120Z',
  lifts:[win('squat',47.5), win('bench',35), win('row',32.5)] };
const anpassungSpaet = { date:'2026-08-28', type:'anpassung',
  finished:'2026-08-28T14:00:00.000Z', gewichte:{ squat:65, bench:47.5, row:45 } };

const reihenfolgeA = P.deriveState(config, [einheitFrueh, anpassungSpaet]);
const reihenfolgeB = P.deriveState(config, [anpassungSpaet, einheitFrueh]);
eq('Anpassung am Nachmittag gewinnt', reihenfolgeA.lifts.squat.weight, 65);
eq('unabhaengig von der Dateireihenfolge', reihenfolgeB.lifts.squat.weight, 65);
eq('vollstaendig identisch', JSON.stringify(reihenfolgeA.lifts), JSON.stringify(reihenfolgeB.lifts));

const anpassungFrueh = { ...anpassungSpaet, finished:'2026-08-28T06:00:00.000Z' };
eq('umgekehrt gewinnt die Einheit', P.deriveState(config, [anpassungFrueh, einheitFrueh]).lifts.squat.weight, 50);

print('\n--- Die Radeinheit haengt am Kalender, nicht an der Historie ---');
// Frueher zaehlte state.history.length mit: jede geloggte Krafteinheit
// verschob die Radeinheit desselben Dienstags. Der Plan fuer ein festes
// Datum muss aber stehenbleiben, sonst legt "Plan in Kalender" doppelt an.
const DI = new Date(2026, 8, 1);
const leer = P.initialState(config);
const radLabel = st => P.planWeek(st, config, DI).filter(s => s.type === 'ride').map(s => s.label).join('/');
const ohneHistorie = radLabel(leer);
eq('eine Krafteinheit mehr aendert nichts',
   radLabel({ ...leer, history: [{ date:'2026-08-30', type:'strength' }] }), ohneHistorie);
eq('auch fuenf weitere Logs aendern nichts',
   radLabel({ ...leer, history: Array.from({ length: 5 }, (_, i) =>
     ({ date: `2026-08-2${i}`, type: i % 2 ? 'wod' : 'strength' })) }), ohneHistorie);
ok('zweimal aufgerufen dasselbe', radLabel(leer) === ohneHistorie);

ok('beide Rad-Slots einer Woche sind verschieden',
   ohneHistorie.split('/')[0] !== ohneHistorie.split('/')[1], ohneHistorie);
eq('bei zwei Einheiten und zwei Slots ist der Vorrat jede Woche durch',
   radLabel(leer), P.planWeek(leer, config, new Date(2026, 8, 8))
     .filter(s => s.type === 'ride').map(s => s.label).join('/'));

// Rotation ueber Wochen zeigt sich erst bei mehr Einheiten als Slots —
// Die Config des Autors hat vier Radeinheiten auf zwei Slots, also einen
// Zweiwochen-Zyklus.
const vier = { ...config, rides: [
  { label:'Z2', detail:'ruhig' }, { label:'SST', detail:'zaeh' },
  { label:'Z2 lang', detail:'sehr ruhig' }, { label:'VO2', detail:'kurz und boese' }] };
const woche = d => P.planWeek(leer, vier, d).filter(s => s.type === 'ride').map(s => s.label).join('/');
ok('naechste Woche stehen die anderen zwei dran',
   woche(new Date(2026, 8, 8)) !== woche(DI), `${woche(DI)} vs ${woche(new Date(2026, 8, 8))}`);
eq('nach zwei Wochen ist der Vorrat einmal durch',
   woche(new Date(2026, 8, 15)), woche(DI));
eq('alle vier kommen in zwei Wochen vor',
   [...new Set((woche(DI) + '/' + woche(new Date(2026, 8, 8))).split('/'))].length, 4);
// Ueber die Sommerzeitumstellung hinweg darf die Rotation nicht springen:
// die Wochen vor und nach dem 25.10.2026 muessen sauber weiterzaehlen.
eq('Sommerzeit verschiebt die Rotation nicht',
   woche(new Date(2026, 9, 20)), woche(new Date(2026, 10, 3)));


/* Die zweite Scheibenzeile.

   Anlass: die App zeigte oft "25 + 15", und an der Stange liegen in
   vielen Studios nur 20er, 10er und 5er. Statt das je Studio einstellbar
   zu machen — was niemand pflegt — steht die Alternative daneben.       */
print('\n--- Scheiben: die gaengige Alternative ---');
{
  const cfg = { bar: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25] };

  eq('100 kg sind 25+15 …', P.plattenText(100, cfg), '25 + 15');
  eq('… oder eben zweimal 20', P.plattenGaengigText(100, cfg), '2×20');
  eq('70 kg: 25 …', P.plattenText(70, cfg), '25');
  eq('… oder 20+5', P.plattenGaengigText(70, cfg), '20 + 5');
  eq('50 kg: der 15er laesst sich auch teilen', P.plattenGaengigText(50, cfg), '10 + 5');

  // Kein Schwellenwert noetig: kommt die Hauptloesung ohnehin ohne 25er
  // und 15er aus, ist die Alternative dieselbe Zeile — und entfaellt.
  eq('40 kg braucht nur einen 10er, also keine zweite Zeile',
     P.plattenGaengig(40, cfg), null);
  eq('60 kg mit einem 20er ebenso', P.plattenGaengig(60, cfg), null);
  eq('die leere Stange erst recht', P.plattenGaengig(20, cfg), null);
  eq('und ein unmoegliches Gewicht auch', P.plattenGaengig(21, cfg), null);

  // Die Reihe bleibt halbierbar: nie 25er oder 15er in der Alternative.
  let geprueft = 0, verstoss = [];
  for (let w = 22.5; w <= 200; w += 2.5) {
    const a = P.plattenGaengig(w, cfg);
    if (!a) continue;
    geprueft++;
    if (a.some(x => !P.GAENGIGE_SCHEIBEN.includes(x))) verstoss.push(w);
  }
  ok(`ueber ${geprueft} Gewichte nur gaengige Scheiben`, verstoss.length === 0, verstoss.join());

  // Und sie ergibt immer dasselbe Gewicht wie die Hauptloesung.
  let falsch = [];
  for (let w = 22.5; w <= 200; w += 2.5) {
    const a = P.plattenGaengig(w, cfg);
    if (!a) continue;
    const summe = cfg.bar + a.reduce((s2, x) => s2 + x, 0) * 2;
    if (Math.abs(summe - w) > 1e-9) falsch.push(`${w}→${summe}`);
  }
  ok('und trifft jedes Mal genau das Gewicht', falsch.length === 0, falsch.join());
}

print('\n--- Scheiben: eigene Vorraete ---');
{
  // Wer keine gaengigen Scheiben eingetragen hat, bekommt auch keine
  // Alternative — statt einer, die er nicht laden kann.
  eq('ohne 20/10/5 im Vorrat keine Alternative',
     P.plattenGaengig(100, { bar: 20, plates: [25, 15] }), null);
  // Ein Vorrat ganz ohne 25er liefert schon als Hauptloesung nur
  // Gaengiges — dann gibt es nichts danebenzustellen.
  eq('ein Vorrat ohne Spezialscheiben braucht keine zweite Zeile',
     P.plattenGaengig(100, { bar: 20, plates: [20, 10, 5, 2.5, 1.25] }), null);
  eq('eine 15er-Stange rechnet trotzdem',
     P.plattenGaengigText(95, { bar: 15, plates: [25, 20, 15, 10, 5, 2.5, 1.25] }), '2×20');
}



/* Deload nach einer Pause.

   Anlass: ein eingequetschter Finger, zwei Wochen raus. Bisher passierte
   dabei nichts mit den Gewichten — man stand danach mit derselben Last
   unter der Stange, und der Deload nach drei Fehlversuchen haette erst
   nach drei verlorenen Einheiten gegriffen.                              */
print('\n--- Pause: die Stufen ---');
{
  const cfg = { bar: 20, rounding: 2.5, deload: { afterFails: 3, factor: 0.9 }, firstWorkout: 'A',
    lifts: { squat: { increment: 2.5, start: 20 }, bench: { increment: 2.5, start: 20 }, deadlift: { increment: 5, start: 40 } },
    workouts: { A: [{ lift: 'squat', sets: 5, reps: 5 }, { lift: 'bench', sets: 5, reps: 5 }],
                B: [{ lift: 'squat', sets: 5, reps: 5 }, { lift: 'deadlift', sets: 1, reps: 5 }] } };
  const st = { next: 'A', lifts: { squat: { weight: 82.5, fails: 1 }, bench: { weight: 47.5, fails: 0 }, deadlift: { weight: 105, fails: 0 } },
    history: [{ date: '2026-09-01', type: 'strength', workout: 'A' }] };
  const am = d => P.pausenDeload(st, cfg, new Date(`${d}T09:00:00`));

  eq('13 Tage: kein Vorschlag', am('2026-09-14'), null);
  eq('14 Tage: -10 %', am('2026-09-15').prozent, 10);
  eq('20 Tage: noch -10 %', am('2026-09-21').prozent, 10);
  eq('21 Tage: -20 %', am('2026-09-22').prozent, 20);
  eq('41 Tage: noch -20 %', am('2026-10-12').prozent, 20);
  eq('42 Tage: -30 %', am('2026-10-13').prozent, 30);
  eq('die Tage stehen im Vorschlag', am('2026-09-18').tage, 17);

  // Abwaerts gerundet: 82,5 x 0,9 = 74,25 — nicht auf 75 auf-, sondern auf
  // 72,5 abrunden. Ein Deload, der durch Rundung kleiner ausfaellt als
  // angesagt, ist keiner.
  eq('abwaerts gerundet', am('2026-09-18').gewichte.squat.nachher, 72.5);
  eq('das Gewicht vorher steht dabei', am('2026-09-18').gewichte.squat.vorher, 82.5);

  const leer = { ...st, lifts: { squat: { weight: 20, fails: 0 }, bench: { weight: 20, fails: 0 }, deadlift: { weight: 20, fails: 0 } } };
  eq('an der leeren Stange gibt es nichts zurueckzunehmen',
     P.pausenDeload(leer, cfg, new Date('2026-09-20T09:00:00')), null);
  const knapp = { ...st, lifts: { squat: { weight: 22.5, fails: 0 } } };
  eq('nie unter die Stange', P.pausenDeload(knapp, cfg, new Date('2026-10-20T09:00:00')).gewichte.squat.nachher, 20);

  // Jam, Unplugged und Max-Out setzen keinen Reiz, der das 5x5-Gewicht haelt.
  const mitJam = { ...st, history: [...st.history,
    { date: '2026-09-10', type: 'wod' }, { date: '2026-09-12', type: 'unplugged' },
    { date: '2026-09-13', type: 'maxout', check: 'pullup' }] };
  eq('Jam, Unplugged und Max-Out verkuerzen die Pause nicht',
     P.pausenDeload(mitJam, cfg, new Date('2026-09-18T09:00:00')).tage, 17);

  eq('ohne jede Krafteinheit kein Vorschlag — die Ersteinrichtung ist keine Pause',
     P.pausenDeload({ ...st, history: [] }, cfg, new Date('2026-12-01T09:00:00')), null);
  eq('ohne Historie ueberhaupt auch nicht',
     P.pausenDeload({ lifts: st.lifts }, cfg, new Date('2026-12-01T09:00:00')), null);
}

print('\n--- Pause: nur einmal je Pause ---');
{
  const cfg = { bar: 20, rounding: 2.5, deload: { afterFails: 3, factor: 0.9 }, firstWorkout: 'A',
    lifts: { squat: { increment: 2.5, start: 20 } },
    workouts: { A: [{ lift: 'squat', sets: 5, reps: 5 }], B: [{ lift: 'squat', sets: 5, reps: 5 }] } };
  const st = { next: 'A', lifts: { squat: { weight: 82.5, fails: 0 } },
    history: [{ date: '2026-09-01', type: 'strength', workout: 'A' }] };
  const heute = new Date('2026-09-18T09:00:00');
  const v = P.pausenDeload(st, cfg, heute);
  const nach = P.applyLog(st, cfg, P.pausenAnpassung(v, heute));
  // Wer uebernimmt und die Einheit abbricht, steht beim naechsten Start vor
  // derselben Pause — ohne diese Regel gaebe es ein zweites Mal -10 %.
  eq('nach dem Uebernehmen kein zweiter Vorschlag', P.pausenDeload(nach, cfg, heute), null);
  eq('auch nicht Tage spaeter', P.pausenDeload(nach, cfg, new Date('2026-09-25T09:00:00')), null);
  const nachEinheit = P.applyLog(nach, cfg, { date: '2026-09-18', workout: 'A',
    lifts: [{ lift: 'squat', weight: 72.5, success: true }] });
  ok('nach der naechsten echten Pause wieder', !!P.pausenDeload(nachEinheit, cfg, new Date('2026-10-10T09:00:00')));
}

print('\n--- Pause: der Rueckweg ---');
{
  const cfg = { bar: 20, rounding: 2.5, deload: { afterFails: 3, factor: 0.9 }, firstWorkout: 'A',
    lifts: { squat: { increment: 2.5, start: 20 }, deadlift: { increment: 5, start: 40 } },
    workouts: { A: [{ lift: 'squat', sets: 5, reps: 5 }], B: [{ lift: 'deadlift', sets: 1, reps: 5 }] } };
  const anp = { date: '2026-09-18', type: 'anpassung', grund: 'pause', tage: 17, faktor: 0.9,
    gewichte: { squat: 72.5, deadlift: 92.5 }, ziele: { squat: 82.5, deadlift: 105 } };
  const start = { next: 'A', lifts: { squat: { weight: 82.5, fails: 2 }, deadlift: { weight: 105, fails: 0 } }, history: [] };
  const a = P.applyLog(start, cfg, anp);
  eq('die Anpassung setzt das neue Gewicht', a.lifts.squat.weight, 72.5);
  eq('und merkt sich das Ziel', a.lifts.squat.rueckweg, 82.5);
  eq('offene Fehlversuche sind weg', a.lifts.squat.fails, 0);

  const ok1 = w => ({ date: 'x', workout: 'A', lifts: [{ lift: 'squat', weight: w, success: true }] });
  const b = P.applyLog(a, cfg, ok1(72.5));
  eq('auf dem Rueckweg der doppelte Schritt', b.lifts.squat.weight, 77.5);
  ok('der Rueckweg laeuft weiter', b.lifts.squat.rueckweg === 82.5);
  const c = P.applyLog(b, cfg, ok1(77.5));
  eq('am Ziel angekommen', c.lifts.squat.weight, 82.5);
  ok('dort endet der Rueckweg', !('rueckweg' in c.lifts.squat));
  eq('danach wieder der normale Schritt', P.applyLog(c, cfg, ok1(82.5)).lifts.squat.weight, 85);

  // Nie ueber das Ziel hinaus: 80 + 5 waeren 85, das Ziel ist 82,5.
  eq('gedeckelt am Ziel', P.applyLog(a, cfg, ok1(80)).lifts.squat.weight, 82.5);
  // Aber auch nie weniger als der normale Schritt.
  eq('nie weniger als normal', P.applyLog(a, cfg, ok1(85)).lifts.squat.weight, 87.5);

  const kreuz = P.applyLog(a, cfg, { date: 'x', workout: 'B', lifts: [{ lift: 'deadlift', weight: 92.5, success: true }] });
  eq('beim Kreuzheben +10 statt +5', kreuz.lifts.deadlift.weight, 102.5);

  const fehl = P.applyLog(a, cfg, { date: 'x', workout: 'A', lifts: [{ lift: 'squat', weight: 72.5, success: false }] });
  ok('ein Fehlversuch beendet den Rueckweg', !('rueckweg' in fehl.lifts.squat));
  eq('und zaehlt ganz normal', fehl.lifts.squat.fails, 1);
  eq('danach wieder der normale Schritt', P.applyLog(fehl, cfg, ok1(72.5)).lifts.squat.weight, 75);

  const mo = P.applyLog(a, cfg, { date: 'x', type: 'maxout', lift: 'squat', weight: 90, reps: 1, newWorking: 77.5 });
  ok('eine Max-Out-Uebernahme beendet ihn', !('rueckweg' in mo.lifts.squat));

  const ohneZiel = P.applyLog(a, cfg, { date: 'x', type: 'anpassung', gewichte: { squat: 70 } });
  ok('eine Anpassung ohne Ziel beendet ihn', !('rueckweg' in ohneZiel.lifts.squat));
  const zielDrunter = P.applyLog(start, cfg, { ...anp, ziele: { squat: 70 } });
  ok('ein Ziel unter dem neuen Gewicht eroeffnet keinen', !('rueckweg' in zielDrunter.lifts.squat));
}

print('\n--- Pause: ableitbar aus den Logs ---');
{
  // Die tragende Invariante: state.json muss sich jederzeit aus den Logs neu
  // berechnen lassen. Der Rueckweg darf deshalb nie nur im Zustand leben.
  const cfg = { bar: 20, rounding: 2.5, deload: { afterFails: 3, factor: 0.9 }, firstWorkout: 'A',
    lifts: { squat: { increment: 2.5, start: 60 }, bench: { increment: 2.5, start: 40 } },
    workouts: { A: [{ lift: 'squat', sets: 5, reps: 5 }, { lift: 'bench', sets: 5, reps: 5 }],
                B: [{ lift: 'squat', sets: 5, reps: 5 }, { lift: 'bench', sets: 5, reps: 5 }] } };
  const logs = [
    { date: '2026-08-01', workout: 'A', finished: '2026-08-01T10:00:00Z', lifts: [{ lift: 'squat', weight: 60, success: true }, { lift: 'bench', weight: 40, success: true }] },
    { date: '2026-08-04', workout: 'B', finished: '2026-08-04T10:00:00Z', lifts: [{ lift: 'squat', weight: 62.5, success: true }, { lift: 'bench', weight: 42.5, success: true }] }
  ];
  let s = P.deriveState(cfg, logs);
  const heute = new Date('2026-08-25T09:00:00');
  const v = P.pausenDeload(s, cfg, heute);
  eq('21 Tage nach der letzten Einheit: -20 %', v.prozent, 20);
  logs.push(P.pausenAnpassung(v, heute));
  s = P.deriveState(cfg, logs);
  logs.push({ date: '2026-08-25', workout: 'A', finished: '2026-08-25T11:00:00Z',
    lifts: [{ lift: 'squat', weight: s.lifts.squat.weight, success: true }, { lift: 'bench', weight: s.lifts.bench.weight, success: false }] });
  s = P.deriveState(cfg, logs);
  logs.push({ date: '2026-08-28', workout: 'B', finished: '2026-08-28T10:00:00Z',
    lifts: [{ lift: 'squat', weight: s.lifts.squat.weight, success: true }, { lift: 'bench', weight: s.lifts.bench.weight, success: true }] });

  // Schrittweise und am Stueck muessen dasselbe ergeben.
  let schritt = P.initialState(cfg);
  for (const l of logs) schritt = P.applyLog(schritt, cfg, l);
  const neu = P.deriveState(cfg, [...logs].reverse());
  eq('Squat stimmt', neu.lifts.squat.weight, schritt.lifts.squat.weight);
  eq('Bench stimmt', neu.lifts.bench.weight, schritt.lifts.bench.weight);
  eq('der Rueckweg stimmt', JSON.stringify(neu.lifts.squat.rueckweg), JSON.stringify(schritt.lifts.squat.rueckweg));
  // 65 x 0,8 = 52 -> 50; dann +5 -> 55, +5 -> 60 (noch unter 65).
  eq('Squat: 50 -> 55 -> 60', neu.lifts.squat.weight, 60);
  ok('und ist noch auf dem Rueckweg', neu.lifts.squat.rueckweg === 65);
  // Bench: 45 x 0,8 = 36 -> 35; Fehlversuch beendet den Rueckweg; dann +2,5.
  eq('Bench: Fehlversuch, danach normal', neu.lifts.bench.weight, 37.5);
  ok('ohne Rueckweg', !('rueckweg' in neu.lifts.bench));
}


print('\n--- Nach 5x5: die Stufen ---');
{
  const st = P.schemaStufen({ lift: 'squat', sets: 5, reps: 5 }).map(P.schemaText).join(' ');
  eq('5x5 -> 3x5 -> 3x3', st, '5×5 3×5 3×3');
  const dl = P.schemaStufen({ lift: 'deadlift', sets: 1, reps: 5 }).map(P.schemaText).join(' ');
  eq('Kreuzheben: 1x5 -> 1x3, keine doppelte Stufe', dl, '1×5 1×3');
  eq('3x3 bleibt eine Stufe', P.schemaStufen({ sets: 3, reps: 3 }).length, 1);
  eq('ueber die letzte Stufe hinaus bleibt die letzte', P.schemaText(P.schemaFuer({ sets: 5, reps: 5 }, 9)), '3×3');
  eq('ohne Stufe: das eigene Schema', P.schemaText(P.schemaFuer({ sets: 5, reps: 5 })), '5×5');
  eq('Kniebeuge hat drei Stufen', P.stufenAnzahl(config, 'squat'), 3);
  eq('Kreuzheben hat zwei', P.stufenAnzahl(config, 'deadlift'), 2);
}

// Drei Fehlversuche am Gewicht w: ein Deload.
const deloadAm = (st, lift, w, tag) => {
  for (let i = 0; i < 3; i++)
    st = P.applyLog(st, config, { date: `2026-10-${String(tag + i).padStart(2, '0')}`, workout: 'B', lifts: [lose(lift, w)] });
  return st;
};

print('\n--- Nach 5x5: wann ein Lift feststeckt ---');
{
  let s = P.initialState(config);
  s.lifts.ohp.weight = 45;
  s = deloadAm(s, 'ohp', 45, 1);
  eq('erster Deload: auf 40', s.lifts.ohp.weight, 40);
  eq('ein Deload gezaehlt', s.lifts.ohp.deloads, 1);
  eq('am Gewicht 45', s.lifts.ohp.deloadBei, 45);
  eq('ein Deload: noch kein Vorschlag', P.schemaVorschlaege(s, config).length, 0);

  // Zurueck bis 45, dort wieder dreimal gescheitert
  s.lifts.ohp.weight = 45;
  s = deloadAm(s, 'ohp', 45, 10);
  eq('zweiter Deload am selben Gewicht: zwei', s.lifts.ohp.deloads, 2);
  const v = P.schemaVorschlaege(s, config);
  eq('jetzt ein Vorschlag', v.length, 1);
  eq('fuer das Schulterdruecken', v[0].lift, 'ohp');
  eq('von 5x5', P.schemaText(v[0].von), '5×5');
  eq('nach 3x5', P.schemaText(v[0].nach), '3×5');
  eq('auf Stufe 1', v[0].stufe, 1);
}
{
  let s = P.initialState(config);
  s.lifts.ohp.weight = 45;
  s = deloadAm(s, 'ohp', 45, 1);
  s.lifts.ohp.weight = 47.5;            // dazwischen ein neues Hoch
  s = deloadAm(s, 'ohp', 47.5, 10);
  eq('Deload ueber dem alten: wieder der erste', s.lifts.ohp.deloads, 1);
  eq('kein Vorschlag, es ging ja voran', P.schemaVorschlaege(s, config).length, 0);
}
{
  let s = P.initialState(config);
  s.lifts.ohp.weight = 45;
  s = deloadAm(s, 'ohp', 45, 1);
  s.lifts.ohp.weight = 42.5;
  s = deloadAm(s, 'ohp', 42.5, 10);
  eq('Deload unter dem alten: zaehlt weiter', s.lifts.ohp.deloads, 2);
}
{
  let s = P.initialState(config);
  s.lifts.ohp.weight = 45;
  s = deloadAm(s, 'ohp', 45, 1);
  s = P.applyLog(s, config, { date: '2026-10-05', type: 'maxout', lift: 'ohp', weight: 55, reps: 1, newWorking: 45 });
  ok('Max-Out mit neuem Arbeitsgewicht: Zaehlung neu', !('deloads' in s.lifts.ohp) && !('deloadBei' in s.lifts.ohp));
}

print('\n--- Nach 5x5: der Wechsel ---');
{
  let s = P.initialState(config);
  s.lifts.ohp.weight = 45;
  s = deloadAm(s, 'ohp', 45, 1);
  s.lifts.ohp.weight = 45;
  s = deloadAm(s, 'ohp', 45, 10);
  const vorher = s.lifts.ohp.weight;
  const log = P.schemaAnpassung({ ohp: 1 }, new Date(2026, 9, 20, 9));
  eq('Log: Anpassung', log.type, 'anpassung');
  eq('Log: Grund schema', log.grund, 'schema');
  eq('Log: Datum', log.date, '2026-10-20');
  s = P.applyLog(s, config, log);
  eq('Stufe 1 im Zustand', s.lifts.ohp.schema, 1);
  eq('Gewicht bleibt', s.lifts.ohp.weight, vorher);
  ok('Zaehlung neu', !('deloads' in s.lifts.ohp) && !('deloadBei' in s.lifts.ohp));
  eq('Fehlerzaehler auf 0', s.lifts.ohp.fails, 0);
  eq('A/B-Wechsel unberuehrt', s.next, 'A');
  eq('kein Vorschlag mehr', P.schemaVorschlaege(s, config).length, 0);

  const plan = P.planWorkout(s, config, 'B');
  const ohp = plan.lifts.find(l => l.lift === 'ohp');
  eq('Plan: 3 Saetze', ohp.sets, 3);
  eq('Plan: 5 Wiederholungen', ohp.reps, 5);
  const sq = plan.lifts.find(l => l.lift === 'squat');
  eq('andere Lifts bleiben 5x5', `${sq.sets}x${sq.reps}`, '5x5');

  // Auf 3x5 geht es normal weiter
  s = P.applyLog(s, config, { date: '2026-10-22', workout: 'B',
    lifts: [{ lift: 'ohp', weight: vorher, sets: 3, target: 5, reps: [5, 5, 5], success: true }] });
  eq('3x5 geschafft: +2,5', s.lifts.ohp.weight, vorher + 2.5);

  // Zweimal auf 3x5 festgefahren -> 3x3
  const w = s.lifts.ohp.weight;
  s = deloadAm(s, 'ohp', w, 23); s.lifts.ohp.weight = w; s = deloadAm(s, 'ohp', w, 26);
  const v2 = P.schemaVorschlaege(s, config);
  eq('auf 3x5 festgefahren: Vorschlag 3x3', v2.length && P.schemaText(v2[0].nach), '3×3');
  s = P.applyLog(s, config, P.schemaAnpassung({ ohp: 2 }, new Date(2026, 9, 30)));
  s.lifts.ohp.weight = w; s = deloadAm(s, 'ohp', w, 1); s.lifts.ohp.weight = w; s = deloadAm(s, 'ohp', w, 5);
  eq('auf der letzten Stufe: kein Vorschlag mehr', P.schemaVorschlaege(s, config).length, 0);

  s = P.applyLog(s, config, P.schemaAnpassung({ ohp: 0 }, new Date(2026, 10, 2)));
  ok('zurueck auf 5x5: Stufe geloescht', !('schema' in s.lifts.ohp));
  eq('Plan wieder 5 Saetze', P.planWorkout(s, config, 'B').lifts.find(l => l.lift === 'ohp').sets, 5);
}
{
  let s = P.initialState(config);
  s = P.applyLog(s, config, P.schemaAnpassung({ deadlift: 1 }, new Date(2026, 9, 1)));
  const dl = P.planWorkout(s, config, 'B').lifts.find(l => l.lift === 'deadlift');
  eq('Kreuzheben Stufe 1: 1x3', `${dl.sets}x${dl.reps}`, '1x3');
  s = P.applyLog(s, config, P.schemaAnpassung({ gibtsnicht: 1 }, new Date(2026, 9, 2)));
  ok('unbekannter Lift: nichts passiert', !('gibtsnicht' in s.lifts));
}

print('\n--- Nach 5x5: ableitbar und ohne Folgen fuer die Pause ---');
{
  const logs = [
    { date: '2026-09-01', workout: 'A', lifts: [win('squat', 47.5)], finished: '2026-09-01T18:00:00Z' },
    P.schemaAnpassung({ bench: 1 }, new Date('2026-09-02T10:00:00Z'))
  ];
  const s = P.deriveState(config, logs);
  eq('aus den Logs: Bank auf Stufe 1', s.lifts.bench.schema, 1);
  const v = P.pausenDeload(s, config, new Date(2026, 8, 25));
  ok('Schemawechsel verschluckt den Pausenvorschlag nicht', v && v.tage >= 14, JSON.stringify(v));
  const mitPause = P.applyLog(s, config, P.pausenAnpassung(v, new Date(2026, 8, 25)));
  eq('nach der Pausen-Anpassung: kein zweiter Vorschlag', P.pausenDeload(mitPause, config, new Date(2026, 8, 25)), null);
  eq('die Stufe ueberlebt die Pausen-Anpassung', mitPause.lifts.bench.schema, 1);
}


print('\n--- Abend-Check-in ---');
{
  const vor = P.initialState(config);
  const nach = P.applyLog(vor, config, { date: '2026-09-10', type: 'checkin', ja: true, finished: '2026-09-10T20:00:00.000Z' });
  eq('Check-in steht in der Historie', nach.history[nach.history.length - 1].type, 'checkin');
  eq('mit seiner Antwort', nach.history[nach.history.length - 1].ja, true);
  eq('und ohne WOD-Etikett', nach.history[nach.history.length - 1].label, undefined);
  eq('laesst Arbeitsgewichte unberuehrt', JSON.stringify(nach.lifts), JSON.stringify(vor.lifts));
  eq('und den A/B-Wechsel', nach.next, vor.next);
  eq('ein Nein bleibt ein Nein', P.applyLog(vor, config, { date: '2026-09-10', type: 'checkin', ja: false }).history[0].ja, false);
  eq('ist kein Training', P.istTraining({ date: '2026-09-10', type: 'checkin' }), false);
}

print('\n--- Offene Radtermine fuer den Kalender ---');
{
  // Woche ab Mo 28.09.2026: Rad-Slots Di 29.09. und Sa 03.10.
  const st = P.initialState(config);
  const offen = (gefahren, heuteFrei, d) => P.offeneRadTermine(st, config, { gefahren, heuteFrei }, d);
  const MO = new Date(2026, 8, 28), DO = new Date(2026, 9, 1), SA = new Date(2026, 9, 3), SO = new Date(2026, 9, 4);
  const tage = l => l.map(e => e.date).join(',');
  eq('Montag: beide stehen auf ihrem Tag', tage(offen(0, true, MO)), '2026-09-29,2026-10-03');
  eq('keine verschoben am Montag', offen(0, true, MO).some(e => e.verschoben), false);
  eq('Donnerstag, nichts gefahren: Di rutscht auf heute, Sa bleibt', tage(offen(0, true, DO)), '2026-10-01,2026-10-03');
  eq('das verschobene ist markiert', offen(0, true, DO)[0].verschoben, true);
  eq('heute schon trainiert: Di rutscht auf Freitag', tage(offen(0, false, DO)), '2026-10-02,2026-10-03');
  eq('eine gefahren: nur die zweite Einheit bleibt offen', offen(1, true, DO).map(e => e.label).join(), 'SST');
  eq('und sie bleibt auf Samstag', tage(offen(1, true, DO)), '2026-10-03');
  eq('beide gefahren: nichts offen', offen(2, true, DO).length, 0);
  eq('mehr gefahren als geplant: nichts offen', offen(5, true, DO).length, 0);
  eq('Samstag: Di rutscht auf den Sonntag, Sa bleibt', tage(offen(0, true, SA)), '2026-10-03,2026-10-04');
  eq('Samstag nach dem Training: Sa rutscht auf Sonntag, die andere entfaellt', tage(offen(0, false, SA)), '2026-10-04');
  eq('Sonntag ohne Training: nur eine Einheit passt', offen(0, true, SO).length, 1);
  eq('Sonntag nach dem Training: nichts mehr', offen(0, false, SO).length, 0);
  eq('Kennung bleibt Datum plus ride', offen(0, true, MO)[0].type, 'ride');
  const ohneRad = { ...config, rides: [] };
  eq('ohne Radeinheiten im Vorrat nichts', P.offeneRadTermine(st, ohneRad, {}, MO).length, 0);
  eq('Kraft kommt nie dazu', offen(0, true, MO).some(e => e.type === 'strength'), false);
}

{
  print('\n--- Progressionsmodelle ---');
  const slot = { sets: 3, reps: 8, repsMax: 12 };
  const dopp = { progression: 'doppelt' };
  eq('Doppelt: alle auf Obergrenze steigt', P.bewerte(dopp, slot, [12, 12, 12]), 'steigen');
  eq('Doppelt: dazwischen haelt', P.bewerte(dopp, slot, [12, 10, 9]), 'halten');
  eq('Doppelt: unter Untergrenze ist Fehler', P.bewerte(dopp, slot, [12, 8, 7]), 'fehler');
  eq('Doppelt: fehlender Satz ist Fehler', P.bewerte(dopp, slot, [12, 12]), 'fehler');
  eq('ohne Modell wie bisher: geschafft', P.bewerte({}, { sets: 5, reps: 5 }, [5, 5, 5, 5, 5]), 'steigen');
  eq('ohne Modell wie bisher: verfehlt', P.bewerte({}, { sets: 5, reps: 5 }, [5, 5, 5, 4, 3]), 'fehler');
  const amrap = { progression: 'amrap' };
  eq('AMRAP: Ziel im letzten Satz steigt normal', P.bewerte(amrap, { sets: 3, reps: 5 }, [5, 5, 7]), 'steigen');
  eq('AMRAP: 10 im letzten Satz doppelter Schritt', P.bewerte(amrap, { sets: 3, reps: 5 }, [5, 5, 10]), 'steigen2');
  eq('AMRAP: letzter Satz unter Ziel ist Fehler', P.bewerte(amrap, { sets: 3, reps: 5 }, [5, 5, 4]), 'fehler');

  const cfg = JSON.parse(JSON.stringify(config));
  cfg.lifts.row = { name: 'Rudern', increment: 2.5, start: 30, progression: 'doppelt' };
  cfg.workouts.A[2] = { lift: 'row', sets: 3, reps: 8, repsMax: 12 };
  cfg.lifts.bench = { name: 'Bank', increment: 1.25, rounding: 1.25, halten: 2, start: 35 };
  cfg.lifts.deadlift = { name: 'KH', increment: 5, start: 60, progression: 'amrap' };
  let st = P.initialState(cfg);
  const log = (e, extra = {}) => ({ date: '2026-09-01', workout: 'A', type: 'strength', lifts: e, ...extra });
  const eintrag = (lift, weight, sets, reps, bewertung) => ({ lift, weight, sets, target: 5, reps, success: reps.every(r => r >= 5), bewertung });

  st = P.applyLog(st, cfg, log([eintrag('row', 30, 3, [10, 9, 8], 'halten')]));
  eq('Doppelt halten: Gewicht bleibt', st.lifts.row.weight, 30);
  eq('Doppelt halten: kein Fehler gezaehlt', st.lifts.row.fails, 0);
  st = P.applyLog(st, cfg, log([eintrag('row', 30, 3, [12, 12, 12], 'steigen')]));
  eq('Doppelt steigen: Gewicht + Schritt', st.lifts.row.weight, 32.5);

  st = P.applyLog(st, cfg, log([eintrag('bench', 35, 5, [5, 5, 5, 5, 5], 'steigen')]));
  eq('halten 2: erste Einheit bleibt bei 35', st.lifts.bench.weight, 35);
  eq('halten 2: Zaehler steht auf 1', st.lifts.bench.gehalten, 1);
  st = P.applyLog(st, cfg, log([eintrag('bench', 35, 5, [5, 5, 5, 5, 5], 'steigen')]));
  eq('halten 2: zweite Einheit steigt um 1,25', st.lifts.bench.weight, 36.25);
  ok('halten 2: Zaehler wieder weg', st.lifts.bench.gehalten === undefined);
  st = P.applyLog(st, cfg, log([eintrag('bench', 36.25, 5, [5, 5, 5, 4, 3], 'fehler')]));
  eq('Fehler: Gewicht bleibt', st.lifts.bench.weight, 36.25);
  eq('Fehler: Fehlerzaehler 1', st.lifts.bench.fails, 1);

  st = P.applyLog(st, cfg, log([eintrag('deadlift', 60, 1, [10], 'steigen2')]));
  eq('AMRAP 10: doppelter Schritt', st.lifts.deadlift.weight, 70);

  print('\n--- Alte Logs, gleicher Zustand ---');
  const alt = [
    { date: '2026-09-01', workout: 'A', lifts: [win('squat', 47.5), win('bench', 35), win('row', 32.5)] },
    { date: '2026-09-03', workout: 'B', lifts: [win('squat', 50), win('ohp', 25), win('deadlift', 60, 1)] },
    { date: '2026-09-05', workout: 'A', lifts: [lose('squat', 52.5), win('bench', 37.5), win('row', 35)] }
  ];
  const mit = alt.map(l => ({ ...l, lifts: l.lifts.map(e => ({ ...e, bewertung: e.success ? 'steigen' : 'fehler' })) }));
  eq('Zustand ohne Bewertung == mit Bewertung', JSON.stringify(P.deriveState(config, alt).lifts), JSON.stringify(P.deriveState(config, mit).lifts));
  eq('alter Log: Kniebeuge nach Fehler bleibt', P.deriveState(config, alt).lifts.squat.weight, 52.5);

  print('\n--- Rundung je Lift ---');
  const kl = JSON.parse(JSON.stringify(config));
  kl.lifts.bench.increment = 1.25;
  const ohneRnd = P.applyLog(P.initialState(kl), kl, log([eintrag('bench', 35, 5, [5, 5, 5, 5, 5], 'steigen')]));
  eq('global gerundet: 1,25 wird zu 37,5', ohneRnd.lifts.bench.weight, 37.5);
  kl.lifts.bench.rounding = 1.25;
  const mitRnd = P.applyLog(P.initialState(kl), kl, log([eintrag('bench', 35, 5, [5, 5, 5, 5, 5], 'steigen')]));
  eq('Rundung je Lift: 1,25 wird zu 36,25', mitRnd.lifts.bench.weight, 36.25);

  print('\n--- Plan zeigt den Wiederholungsbereich ---');
  const plan = P.planWorkout(P.initialState(cfg), cfg, 'A');
  eq('Rudern im Plan: 3 Saetze', plan.lifts[2].sets, 3);
  eq('Rudern im Plan: repsMax 12', plan.lifts[2].repsMax, 12);
  ok('Kniebeuge ohne repsMax', plan.lifts[0].repsMax === undefined);
  eq('Anzeige Bereich', P.repsText(plan.lifts[2]), '8–12');
  eq('Anzeige ohne Bereich', P.repsText(plan.lifts[0]), '5');
  eq('Doppelt: nur eine Schemastufe', P.schemaStufen(cfg.workouts.A[2]).length, 1);
}

{
  print('\n--- Varianten im Zustand ---');
  const cfg = JSON.parse(JSON.stringify(config));
  cfg.lifts.row_brust = { name: 'Brustrudern', increment: 5, rounding: 5, start: 50, ersetzt: 'row', art: 'kabel', progression: 'doppelt' };
  cfg.lifts.ohp_kh = { name: 'KH-Druecken', increment: 2, rounding: 2, start: 14, ersetzt: 'ohp', art: 'hantel' };
  const tausch = (t, g = {}) => ({ date: '2026-09-02', type: 'anpassung', grund: 'tausch', tausch: t, gewichte: g });
  let st = P.initialState(cfg);
  eq('ohne Tausch besetzt die Grunduebung den Platz', P.aktivFuer(st, 'row', cfg), 'row');
  eq('Plan ohne Tausch wie bisher', P.planWorkout(st, cfg, 'A').lifts[2].lift, 'row');
  ok('Plan ohne Tausch: keine neuen Felder', P.planWorkout(st, cfg, 'A').lifts[2].slot === undefined && P.planWorkout(st, cfg, 'A').lifts[2].art === undefined);
  eq('ohne Tausch sieht man fuenf Uebungen, keine Variante', P.sichtbareLifts(st, cfg).join(','), 'squat,bench,row,ohp,deadlift');

  st = P.applyLog(st, cfg, tausch({ row: 'row_brust' }, { row_brust: 45 }));
  eq('Tausch gesetzt', st.tausch.row, 'row_brust');
  eq('Startgewicht der Variante', st.lifts.row_brust.weight, 45);
  eq('Rudern steht auf der Variante', P.aktivFuer(st, 'row', cfg), 'row_brust');
  const plan = P.planWorkout(st, cfg, 'A').lifts[2];
  eq('Plan: Lift ist die Variante', plan.lift, 'row_brust');
  eq('Plan: Platz bleibt row', plan.slot, 'row');
  eq('Plan: Art kabel', plan.art, 'kabel');
  eq('Plan: Gewicht der Variante', plan.weight, 45);
  eq('Wochenplan nennt die Variante', P.planWeek(st, cfg, new Date(2026, 8, 7)).find(x => x.type === 'strength').detail.includes('Brustrudern'), true);
  eq('sichtbar: Variante statt Grunduebung', P.sichtbareLifts(st, cfg).join(','), 'squat,bench,row_brust,ohp,deadlift');
  eq('Grunduebung behaelt ihr Gewicht', st.lifts.row.weight, 32.5);

  const e = (lift, weight, reps) => ({ lift, weight, sets: 3, target: 8, reps, success: reps.every(r => r >= 8), bewertung: reps.every(r => r >= 12) ? 'steigen' : reps.every(r => r >= 8) ? 'halten' : 'fehler' });
  st = P.applyLog(st, cfg, { date: '2026-09-03', workout: 'A', type: 'strength', lifts: [e('row_brust', 45, [12, 12, 12])] });
  eq('Variante steigt um ihren Schritt', st.lifts.row_brust.weight, 50);
  eq('Grunduebung bleibt dabei stehen', st.lifts.row.weight, 32.5);

  print('\n--- Untergrenze ohne Stange ---');
  let sf = P.applyLog(P.initialState(cfg), cfg, tausch({ ohp: 'ohp_kh' }, { ohp_kh: 14 }));
  for (let i = 0; i < 3; i++) sf = P.applyLog(sf, cfg, { date: `2026-09-0${4 + i}`, workout: 'B', type: 'strength', lifts: [{ lift: 'ohp_kh', weight: sf.lifts.ohp_kh.weight, sets: 5, target: 5, reps: [5, 4, 3, 3, 2], success: false, bewertung: 'fehler' }] });
  eq('Deload einer Hantel-Variante faellt nicht auf die Stange (20)', sf.lifts.ohp_kh.weight, 12);
  const mini = P.applyLog(P.initialState(cfg), cfg, tausch({ ohp: 'ohp_kh' }, { ohp_kh: 1 }));
  eq('Gewicht unter dem Schritt wird auf den Schritt gehoben', mini.lifts.ohp_kh.weight, 2);
  eq('Untergrenze an der Stange bleibt die Stange', P.untergrenze(cfg, cfg.lifts.squat), 20);

  print('\n--- Zurueck und ungueltige Tausche ---');
  let z = P.applyLog(st, cfg, tausch({ row: 'row' }));
  ok('Tausch zurueck loescht den Eintrag', z.tausch === undefined);
  eq('Grunduebung besetzt den Platz wieder', P.aktivFuer(z, 'row', cfg), 'row');
  eq('Die Variante behaelt ihr Gewicht fuers naechste Mal', z.lifts.row_brust.weight, 50);
  z = P.applyLog(st, cfg, tausch({ row: 'ohp_kh' }));
  eq('Variante eines anderen Platzes wird ignoriert', z.tausch.row, 'row_brust');
  z = P.applyLog(st, cfg, tausch({ row: 'gibt_es_nicht' }));
  eq('unbekannte Uebung wird ignoriert', z.tausch.row, 'row_brust');
  ok('Zustand wird aus Logs abgeleitet', JSON.stringify(P.deriveState(cfg, [tausch({ row: 'row_brust' }, { row_brust: 45 }), { date: '2026-09-03', workout: 'A', type: 'strength', lifts: [e('row_brust', 45, [12, 12, 12])] }]).lifts.row_brust) === JSON.stringify(st.lifts.row_brust));
  eq('Config ohne die Variante: Tausch greift nicht', P.aktivFuer({ tausch: { row: 'weg' }, lifts: { row: {} } }, 'row', config), 'row');
  eq('Rueckweg nach dem Tausch: Zaehler der Variante frisch', st.lifts.row_brust.fails, 0);

  print('\n--- Alte Logs: nichts aendert sich ---');
  const alt = [{ date: '2026-09-01', workout: 'A', lifts: [win('squat', 47.5), win('bench', 35), win('row', 32.5)] }];
  eq('ohne Variante in der Config derselbe Zustand', JSON.stringify(P.deriveState(config, alt).lifts), JSON.stringify(P.deriveState(cfg, alt).lifts.squat ? Object.fromEntries(Object.entries(P.deriveState(cfg, alt).lifts).filter(([k]) => config.lifts[k])) : {}));
}

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
