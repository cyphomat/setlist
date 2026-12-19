// Ausfuehren: jsc --module-file=tests/einrichten.test.js
import * as E from '../js/einrichten.js';
import * as P from '../js/program.js';

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);

print('\n--- Entwurf ---');
const e = E.standardEntwurf();
eq('fuenf Uebungen', e.lifts.length, 5);
eq('zwei Krafttage', e.krafttage.length, 2);
eq('Montag und Donnerstag', e.krafttage.join(','), '1,4');
eq('keine Radtage', e.radtage.length, 0);
eq('Standardstange', e.bar, 20);
ok('jeder Aufruf liefert einen eigenen Entwurf', E.standardEntwurf().lifts !== e.lifts);
E.standardEntwurf().lifts[0].name = 'kaputt';
eq('und veraendert die Vorlage nicht', E.standardEntwurf().lifts[0].name, 'Back Squat');

print('\n--- Pruefung ---');
const fehlerVon = ab => E.pruefeEntwurf({ ...E.standardEntwurf(), ...ab });
eq('sauberer Entwurf hat keine Fehler', fehlerVon({}).length, 0);
ok('ohne Krafttage', fehlerVon({ krafttage: [] }).includes('keineKrafttage'));
ok('ohne Uebungen', fehlerVon({ lifts: [] }).includes('keineUebungen'));
ok('leerer Name', fehlerVon({ lifts: [{ id: 'x', name: '  ', start: 40, increment: 2.5 }] }).includes('nameFehlt'));
ok('Startgewicht null', fehlerVon({ lifts: [{ id: 'x', name: 'X', start: 0, increment: 2.5 }] }).includes('gewichtFehlt'));
ok('Startgewicht leer', fehlerVon({ lifts: [{ id: 'x', name: 'X', start: '', increment: 2.5 }] }).includes('gewichtFehlt'));
ok('Stange null', fehlerVon({ bar: 0 }).includes('stangeFehlt'));
ok('Tag doppelt belegt', fehlerVon({ krafttage: [1, 4], radtage: [4] }).includes('tagDoppelt'));
ok('getrennte Tage sind in Ordnung', !fehlerVon({ krafttage: [1, 4], radtage: [2, 6] }).includes('tagDoppelt'));

print('\n--- Gebaute Konfiguration ---');
const c = E.baueConfig(E.standardEntwurf());
eq('Stange uebernommen', c.bar, 20);
eq('fuenf Uebungen', Object.keys(c.lifts).length, 5);
eq('Name uebernommen', c.lifts.squat.name, 'Back Squat');
eq('Startgewicht wird zur Zahl', typeof c.lifts.squat.start, 'number');
eq('Deadlift steigt in Fuenferschritten', c.lifts.deadlift.increment, 5);
eq('zwei Slots', c.week.slots.length, 2);
eq('beide Kraft', c.week.slots.every(s => s.type === 'strength'), true);
ok('rides fehlt ganz, wenn keine Radtage', c.rides === undefined);
eq('Workout A hat drei Uebungen', c.workouts.A.length, 3);
eq('Deadlift nur ein Satz', c.workouts.B[2].sets, 1);
ok('Scheiben dabei', Array.isArray(c.plates) && c.plates.length > 0);

print('\n--- Slots stehen in Wochenreihenfolge ---');
const gemischt = E.baueConfig({ ...E.standardEntwurf(), krafttage: [4, 1], radtage: [6, 2] });
eq('nach Wochentag sortiert', gemischt.week.slots.map(s => s.day).join(','), '1,2,4,6');
eq('Typen bleiben zugeordnet',
  gemischt.week.slots.map(s => s.type[0]).join(''), 'srsr');
ok('mit Radtagen kommen auch Radeinheiten', Array.isArray(gemischt.rides) && gemischt.rides.length > 0);

print('\n--- Text aus den Feldern wird nicht blind uebernommen ---');
const getippt = E.baueConfig({
  ...E.standardEntwurf(),
  lifts: [{ id: 'squat', name: '  Kniebeuge  ', start: '42.5', increment: '2.5' }],
  krafttage: ['1']
});
eq('Leerraum am Namen faellt weg', getippt.lifts.squat.name, 'Kniebeuge');
eq('Gewicht als Zahl', getippt.lifts.squat.start, 42.5);
eq('Steigerung als Zahl', getippt.lifts.squat.increment, 2.5);
eq('Wochentag als Zahl', getippt.week.slots[0].day, 1);

print('\n--- Das Ergebnis traegt die App wirklich ---');
// Der eigentliche Zweck: was hier herauskommt, muss ohne Nacharbeit durch
// initialState und planWeek gehen. Genau daran ist die handgeschriebene
// config.json regelmaessig gescheitert.
for (const [name, entwurf] of Object.entries({
  'nur Kraft': E.standardEntwurf(),
  'Kraft und Rad': { ...E.standardEntwurf(), radtage: [2, 6] },
  'ein einziger Tag': { ...E.standardEntwurf(), krafttage: [3], radtage: [] },
  'sieben Tage': { ...E.standardEntwurf(), krafttage: [1, 2, 3, 4, 5, 6, 7], radtage: [] }
})) {
  const cfg = E.baueConfig(entwurf);
  try {
    const st = P.initialState(cfg);
    const woche = P.planWeek(st, cfg, new Date(2026, 8, 2));
    const soll = entwurf.krafttage.length + entwurf.radtage.length;
    ok(`${name}: Woche baut sich (${woche.length} Slots)`, woche.length === soll,
      `(${woche.length} statt ${soll})`);
    ok(`${name}: jeder Slot hat eine Beschriftung`, woche.every(s => s.label && s.detail));
    P.planWorkout(st, cfg);
  } catch (err) {
    ok(`${name}: Woche baut sich`, false, err.message);
  }
}

print('\n--- Leichte Stange (10 kg) ---');
const leicht = E.baueConfig({ ...E.standardEntwurf(), bar: 10 });
eq('Config uebernimmt 10 kg', leicht.bar, 10);
eq('Entwurf mit 10 kg ist gueltig', E.pruefeEntwurf({ ...E.standardEntwurf(), bar: 10 }).length, 0);
eq('leere 10-kg-Stange', P.plattenText(10, leicht), 'leere Stange');
eq('20 kg = eine 5er je Seite', P.plattenText(20, leicht), '5');
ok('unter der Stange laesst sich nichts laden', P.platten(7.5, leicht) === null);
eq('Aufwaermen beginnt mit 10 kg', P.waermsaetze(40, leicht)[0].weight, 10);

print('\n--- Stange spaeter aendern ---');
const basis = E.baueConfig(E.standardEntwurf());
eq('10 kg wird gesetzt', E.setzeStange(basis, 10).bar, 10);
eq('Zahl als Text geht', E.setzeStange(basis, '15').bar, 15);
eq('unbekannter Wert aendert nichts', E.setzeStange(basis, 12).bar, 20);
eq('Null aendert nichts', E.setzeStange(basis, 0).bar, 20);
ok('Rest der Config bleibt', E.setzeStange(basis, 10).week === basis.week && E.setzeStange(basis, 10).lifts === basis.lifts);
ok('Original bleibt unveraendert', (E.setzeStange(basis, 10), basis.bar === 20));
ok('alle Einrichtungs-Stangen sind erlaubt', [20, 15, 10].every(k => E.STANGEN.includes(k)));

print('\n--- Alt-Herren-Modus ---');
{
  const normal = E.baueConfig(E.standardEntwurf());
  ok('ohne Schalter bleibt alles wie vorher', !normal.lifts.row.progression && !normal.lifts.bench.halten && normal.workouts.A[2].repsMax === undefined);
  const alt = E.baueConfig({ ...E.standardEntwurf(), altHerren: true });
  eq('Bank steigt um 1,25', alt.lifts.bench.increment, 1.25);
  eq('Bank rundet auf 1,25', alt.lifts.bench.rounding, 1.25);
  eq('Rudern: Doppelte Progression', alt.lifts.row.progression, 'doppelt');
  eq('Rudern im Workout: 3 Saetze', alt.workouts.A[2].sets, 3);
  eq('Rudern im Workout: 8 bis 12', `${alt.workouts.A[2].reps}-${alt.workouts.A[2].repsMax}`, '8-12');
  eq('Kreuzheben bleibt 1x5', `${alt.workouts.B[2].sets}x${alt.workouts.B[2].reps}`, '1x5');
  eq('Kreuzheben haelt zwei Einheiten', alt.lifts.deadlift.halten, 2);
  ok('Standard-Config bleibt unveraendert (keine geteilte Referenz)', normal.workouts.A[2].reps === 5 && E.WORKOUTS.A[2].reps === 5);
  const ohneRudern = E.standardEntwurf();
  ohneRudern.lifts = ohneRudern.lifts.filter(l => l.id !== 'row');
  ohneRudern.altHerren = true;
  const c = E.baueConfig(ohneRudern);
  ok('fehlende Uebung wird nicht angelegt', !c.lifts.row);
  const st = P.initialState(alt);
  eq('Startzustand baut sich aus der Alt-Herren-Config', st.lifts.bench.weight, 30);
}

print('\n--- Modus an bestehender Config ---');
{
  const normal = E.baueConfig(E.standardEntwurf());
  ok('normale Config ist nicht Alt-Herren', !E.istAltHerren(normal));
  const an = E.setzeAltHerren(normal, true);
  ok('danach erkannt', E.istAltHerren(an));
  ok('Original bleibt unveraendert', !E.istAltHerren(normal) && normal.lifts.bench.increment === 2.5);
  eq('Bank 1,25', an.lifts.bench.increment, 1.25);
  const aus = E.setzeAltHerren(an, false);
  ok('Ausschalten: nicht mehr erkannt', !E.istAltHerren(aus));
  eq('Ausschalten: Bank wieder 2,5', aus.lifts.bench.increment, 2.5);
  eq('Ausschalten: Kreuzheben wieder 5', aus.lifts.deadlift.increment, 5);
  eq('Ausschalten: Rudern wieder 5x5', `${aus.workouts.A[2].sets}x${aus.workouts.A[2].reps}`, '5x5');
  ok('Ausschalten: keine Reste', aus.lifts.row.progression === undefined && aus.lifts.bench.halten === undefined && aus.lifts.bench.rounding === undefined && aus.workouts.A[2].repsMax === undefined);
  eq('Hin und zurueck ergibt die Ausgangs-Config', JSON.stringify(aus), JSON.stringify(normal));
  const eigen = JSON.parse(JSON.stringify(an));
  eigen.workouts.A[2].reps = 6;
  ok('eigenes Rudern-Schema bleibt beim Ausschalten', E.setzeAltHerren(eigen, false).workouts.A[2].reps === 6);
  ok('Config ohne Lifts bricht nicht', E.istAltHerren({ lifts: {} }) === false);
}

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
