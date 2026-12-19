// Ausfuehren: jsc --module-file=tests/bauen.test.js
import * as B from '../js/bauen.js';
import * as K from '../js/katalog.js';
import * as E from '../js/einrichten.js';
import * as P from '../js/program.js';

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);
const wahl = (vs, slot) => vs.find(p => p.slot === slot);

print('\n--- Katalog ---');
ok('jede Variante hat Kennung, Namen, Platz, Geraete, Rueckenwert 1 bis 3',
  K.VARIANTEN.every(v => v.id && v.name && K.SLOTS.includes(v.ersetzt) && Array.isArray(v.braucht) && [1, 2, 3].includes(v.ruecken)));
ok('Kennungen sind eindeutig', new Set(K.VARIANTEN.map(v => v.id)).size === K.VARIANTEN.length);
ok('jeder Platz hat seine Grunduebung an erster Stelle',
  K.SLOTS.every(s => K.variantenFuer(s)[0].id === s));
ok('Geraetebedarf nennt nur bekannte Kennungen',
  K.VARIANTEN.every(v => v.braucht.every(g => K.GERAETE_BEDARF.includes(g))));
ok('Anteile und Schritte sind positiv', K.VARIANTEN.every(v => v.anteil > 0 && (!v.schritt || v.schritt > 0)));
ok('Hex-Bar zaehlt nicht zur Standardausstattung', !K.STANDARD_AUSSTATTUNG.includes('hexbar'));
ok('Modelle sind bekannt', K.MODELLE.every(m => ['linear', 'halten', 'doppelt', 'amrap'].includes(m.id)));

print('\n--- Auswahl der Variante ---');
let w = B.waehleVariante('row', 'gut', null);
eq('Rücken gut: Langhantelrudern bleibt', w.variante.id, 'row');
eq('Grund: bleibt', w.gruende[0], 'bleibt');
w = B.waehleVariante('row', 'zwickt', null);
eq('Rücken zwickt: brustgestützt statt Langhantel', w.variante.id, 'row_brust');
eq('Grund: Rücken', w.gruende[0], 'ruecken');
w = B.waehleVariante('row', 'zwickt', ['langhantel', 'kurzhantel']);
eq('ohne Brustrudern und Kabel: Einarm-Rudern', w.variante.id, 'row_einarm');
w = B.waehleVariante('row', 'zwickt', ['langhantel']);
eq('nur Langhantel: bleibt, aber über der Grenze', w.variante.id, 'row');
ok('Grund nennt die Überschreitung', w.gruende.includes('ueberGrenze'));
w = B.waehleVariante('deadlift', 'zwickt', null);
eq('Kreuzheben zwickt: Rack Pull', w.variante.id, 'deadlift_rack');
w = B.waehleVariante('deadlift', 'zwickt', ['langhantel', 'kurzhantel']);
eq('ohne Rack: Rumänisches mit Kurzhanteln', w.variante.id, 'deadlift_rdl');
w = B.waehleVariante('deadlift', 'zwickt', ['langhantel', 'hexbar']);
eq('Hex-Bar wird genommen, wenn sie eingerichtet ist', w.variante.id, 'deadlift_hex');
w = B.waehleVariante('deadlift', 'schonen', null);
eq('Kreuzheben schonen: Kettlebell', w.variante.id, 'deadlift_kb');
w = B.waehleVariante('squat', 'schonen', ['kurzhantel']);
eq('Kniebeuge schonen, nur Kurzhanteln: Goblet', w.variante.id, 'squat_goblet');
w = B.waehleVariante('deadlift', 'gut', ['kurzhantel']);
eq('ohne Langhantel kein Langhantel-Kreuzheben', w.variante.id, 'deadlift_rdl');
w = B.waehleVariante('deadlift', 'gut', []);
ok('ohne jedes Gerät: nichts machbar, ehrlich gemeldet', w.variante === null && w.gruende[0] === 'nichtsMachbar');
eq('Bank bleibt bei gutem Rücken die Langhantel-Bank', B.waehleVariante('bench', 'gut', null).variante.id, 'bench');

print('\n--- Der Vorschlag über alle Plätze ---');
for (const ruecken of Object.keys(B.RUECKEN)) {
  for (const tempo of B.TEMPOS) {
    const v5 = B.schlageVor({ ruecken, tempo, geraete: null });
    ok(`${ruecken}/${tempo}: fünf Plätze`, v5.length === 5);
    ok(`${ruecken}/${tempo}: nie ein Gerät ohne Ausstattung`,
      v5.every(p => K.variante(p.variante).braucht.every(g => K.STANDARD_AUSSTATTUNG.includes(g))));
    ok(`${ruecken}/${tempo}: Schrittgrößen und Sätze sinnvoll`,
      v5.every(p => p.increment > 0 && p.sets >= 1 && p.reps >= 1 && (!p.repsMax || p.repsMax > p.reps)));
  }
}
ok('Rücken schonen: nie Langhantelrudern', B.schlageVor({ ruecken: 'schonen', tempo: 'ruhig' }).every(p => p.variante !== 'row'));
ok('Rücken schonen: nie Kreuzheben vom Boden mit der Stange', B.schlageVor({ ruecken: 'schonen', tempo: 'ruhig' }).every(p => p.variante !== 'deadlift'));
ok('unbekannte Antworten fallen auf den Normalfall zurück',
  JSON.stringify(B.schlageVor({ ruecken: 'x', tempo: 'y' })) === JSON.stringify(B.schlageVor({ ruecken: 'gut', tempo: 'zuegig' })));
eq('ohne Antworten geht es auch', B.schlageVor().length, 5);
let vs = B.schlageVor({ ruecken: 'gut', tempo: 'zuegig', geraete: null });
eq('zügig: Kniebeuge 5x5 linear', `${wahl(vs, 'squat').sets}x${wahl(vs, 'squat').reps} ${wahl(vs, 'squat').modell}`, '5x5 linear');
eq('zügig: Kreuzheben 1x5, Schritt 5', `${wahl(vs, 'deadlift').sets}x${wahl(vs, 'deadlift').reps} ${wahl(vs, 'deadlift').increment}`, '1x5 5');
vs = B.schlageVor({ ruecken: 'gut', tempo: 'ruhig', geraete: null });
eq('ruhig: Bank 1,25 mit Halten 2', `${wahl(vs, 'bench').increment}/${wahl(vs, 'bench').rounding}/${wahl(vs, 'bench').halten}`, '1.25/1.25/2');
eq('ruhig: Rudern doppelt 3x8-12', `${wahl(vs, 'row').modell} ${wahl(vs, 'row').sets}x${wahl(vs, 'row').reps}-${wahl(vs, 'row').repsMax}`, 'doppelt 3x8-12');
eq('ruhig: Kreuzheben Schritt 2,5, Halten 2', `${wahl(vs, 'deadlift').increment}/${wahl(vs, 'deadlift').halten}`, '2.5/2');
vs = B.schlageVor({ ruecken: 'gut', tempo: 'sehr-ruhig', geraete: null });
eq('sehr ruhig: Kniebeuge doppelt', wahl(vs, 'squat').modell, 'doppelt');
eq('sehr ruhig: Kreuzheben Halten 3', wahl(vs, 'deadlift').halten, 3);
vs = B.schlageVor({ ruecken: 'zwickt', tempo: 'zuegig', geraete: ['langhantel', 'kurzhantel'] });
eq('Variante mit Hantel ist doppelt, auch bei zügigem Tempo', wahl(vs, 'row').modell, 'doppelt');
eq('und nimmt den Schritt der Hantel', wahl(vs, 'row').increment, 2);

print('\n--- Anwenden: Original bleibt, Ergebnis stimmt ---');
const basis = E.baueConfig(E.standardEntwurf());
const vorher = JSON.stringify(basis);
const aktuell = { squat: 80, bench: 60, row: 55, ohp: 40, deadlift: 100 };
let r = B.wendeVorschlagAn(basis, B.schlageVor({ ruecken: 'zwickt', tempo: 'ruhig' }), aktuell);
eq('Original unverändert', JSON.stringify(basis), vorher);
eq('Rudern: Brustrudern ersetzt', r.tausch.row, 'row_brust');
eq('Kreuzheben: Rack Pull ersetzt', r.tausch.deadlift, 'deadlift_rack');
eq('Bank bleibt Bank', r.tausch.bench, 'bench');
ok('Variante steht als eigene Übung in der Config', r.config.lifts.row_brust && r.config.lifts.row_brust.ersetzt === 'row');
eq('Startgewicht Brustrudern: 0,9 × 55 auf 5 gerundet', r.gewichte.row_brust, 50);
eq('Startgewicht Rack Pull: 0,9 × 100 auf 2,5 gerundet', r.gewichte.deadlift_rack, 90);
eq('Rack Pull steigt um 2,5 und hält 2', `${r.config.lifts.deadlift_rack.increment}/${r.config.lifts.deadlift_rack.halten}`, '2.5/2');
ok('Brustrudern: doppelte Progression, Schritt 5', r.config.lifts.row_brust.progression === 'doppelt' && r.config.lifts.row_brust.increment === 5);
ok('Workout-Platz trägt 3x8-12', r.config.workouts.A[2].sets === 3 && r.config.workouts.A[2].repsMax === 12);
eq('Startzustand der neuen Config baut sich', P.initialState(r.config).lifts.row_brust.weight, 50);
ok('Startgewichte plausibel (positiv, höchstens das Doppelte der Grundübung)',
  Object.entries(r.gewichte).every(([id, kg]) => kg > 0 && kg <= 2 * aktuell[r.config.lifts[id].ersetzt]));
r = B.wendeVorschlagAn(basis, B.schlageVor({ ruecken: 'gut', tempo: 'zuegig' }), aktuell);
ok('Klassisch: keine neuen Übungen, kein Tausch auf Varianten', Object.keys(r.gewichte).length === 0 && Object.keys(r.config.lifts).length === 5);
const ohneRudern = JSON.parse(vorher);
delete ohneRudern.lifts.row;
ohneRudern.workouts.A = ohneRudern.workouts.A.filter(s => s.lift !== 'row');
ok('fehlende Übung wird nicht angelegt', !B.wendeVorschlagAn(ohneRudern, B.schlageVor({ ruecken: 'zwickt', tempo: 'ruhig' })).config.lifts.row_brust);
r = B.wendeVorschlagAn(basis, B.schlageVor({ ruecken: 'zwickt', tempo: 'ruhig' }), {});
eq('ohne Zustand gilt das Startgewicht der Grundübung (30 × 0,9 auf 5)', r.gewichte.row_brust, 25);

print('\n--- Vorlagen und die Schalter aus Etappe 1 ---');
eq('Standard-Config ist Klassisch', B.istVorlage(basis), 'klassisch');
const alt = B.wendeVorschlagAn(basis, B.schlageVor(B.VORLAGEN.find(v => v.id === 'schonend').antworten)).config;
eq('Vorlage Schonend wird erkannt', B.istVorlage(alt), 'schonend');
ok('und der alte Schalter erkennt sie auch', E.istAltHerren(alt));
const aus = E.setzeAltHerren(E.baueConfig({ ...E.standardEntwurf(), altHerren: true }), false);
eq('Alter Schalter aus ist wieder Klassisch', B.istVorlage(aus), 'klassisch');
eq('Rückenfreundlich enthält Varianten und wird nicht aus der Config erkannt',
  B.istVorlage(B.wendeVorschlagAn(basis, B.schlageVor(B.VORLAGEN[2].antworten)).config), null);
const eigen = JSON.parse(vorher); eigen.lifts.bench.increment = 1;
eq('Eigene Werte sind keine Vorlage', B.istVorlage(eigen), null);
eq('Ohne Config kein Fehler', B.istVorlage(null), null);

print('\n--- Von der Tour bis zum Plan ---');
{
  const res = B.wendeVorschlagAn(basis, B.schlageVor({ ruecken: 'zwickt', tempo: 'ruhig' }), aktuell);
  let st = P.initialState(res.config);
  st = P.applyLog(st, res.config, { date: '2026-09-01', type: 'anpassung', grund: 'tausch', finished: '2026-09-01T10:00:00Z', tausch: res.tausch, gewichte: res.gewichte });
  const plan = P.planWorkout(st, res.config, 'A');
  eq('Plan A: Rudern ist Brustrudern', plan.lifts[2].lift, 'row_brust');
  eq('Plan A: Gewicht aus dem Anteil', plan.lifts[2].weight, 50);
  eq('Plan A: 3x8 mit Bereich bis 12', `${plan.lifts[2].sets}x${plan.lifts[2].reps}-${plan.lifts[2].repsMax}`, '3x8-12');
  eq('Plan B: Kreuzheben ist Rack Pull', P.planWorkout(st, res.config, 'B').lifts[2].lift, 'deadlift_rack');
  ok('Rack Pull bleibt eine Stangenuebung (keine art)', P.planWorkout(st, res.config, 'B').lifts[2].art === undefined);
  eq('Zurueck zur Grunduebung ueber denselben Weg', P.planWorkout(P.applyLog(st, res.config, { date: '2026-09-02', type: 'anpassung', grund: 'tausch', finished: '2026-09-02T10:00:00Z', tausch: { row: 'row', deadlift: 'deadlift' } }), res.config, 'A').lifts[2].lift, 'row');
}

print('\n--- Orte und Geraete ---');
{
  const ort = (id, name, geraete) => ({ id, name, geraete });
  const cfg = { ...basis, gyms: [ort('home', 'Homegym', ['kurzhantel', 'kettlebell']), ort('studio', 'Studio', ['langhantel', 'kurzhantel', 'rack', 'kabelzug', 'brustrudern'])] };
  eq('ohne Orte nichts zu filtern', B.geraeteFuerTour(basis, ''), null);
  eq('mit Orten zaehlt der gewaehlte', B.geraeteFuerTour(cfg, 'home').join(','), 'kurzhantel,kettlebell');
  const studio = B.schlageVor({ ruecken: 'zwickt', tempo: 'ruhig', geraete: B.geraeteFuerTour(cfg, 'studio') });
  eq('Studio: Rack Pull', studio.find(p => p.slot === 'deadlift').variante, 'deadlift_rack');
  eq('Studio: Brustrudern', studio.find(p => p.slot === 'row').variante, 'row_brust');
  const home = B.schlageVor({ ruecken: 'zwickt', tempo: 'ruhig', geraete: B.geraeteFuerTour(cfg, 'home') });
  ok('Homegym: kein Rack, kein Kabel, keine Langhantel', home.every(p => !p.variante || K.variante(p.variante).braucht.every(g => ['kurzhantel', 'kettlebell'].includes(g))));
  eq('Homegym: Kreuzheben als Rumaenisches mit Kurzhanteln', home.find(p => p.slot === 'deadlift').variante, 'deadlift_rdl');
  const fehlt = B.fehltAnderswo(cfg, studio, 'studio');
  ok('Hinweis: Rack Pull geht daheim nicht', fehlt.some(f => f.variante === 'deadlift_rack' && f.orte.includes('Homegym')));
  ok('Hinweis nennt nur Orte, an denen es fehlt', fehlt.every(f => !f.orte.includes('Studio')));
  eq('Vom Homegym aus fehlt nichts, was dort nicht schon ging', B.fehltAnderswo(cfg, home, 'home').filter(f => f.orte.includes('Homegym')).length, 0);
  eq('ohne Orte keine Hinweise', B.fehltAnderswo(basis, studio, '').length, 0);
}

print('\n--- Eigene Aenderungen an einer Zeile ---');
{
  const basisA = { ruecken: 'zwickt', tempo: 'ruhig', geraete: null };
  const ohne = B.schlageVor(basisA);
  eq('ohne eigene Wahl: Brustrudern', wahl(ohne, 'row').variante, 'row_brust');
  const mit = B.schlageVor({ ...basisA, eigene: { row: { variante: 'row_kabel' } } });
  eq('eigene Variante gewinnt', wahl(mit, 'row').variante, 'row_kabel');
  ok('Grund nennt die eigene Wahl', wahl(mit, 'row').gruende.includes('eigen'));
  eq('andere Plaetze bleiben', wahl(mit, 'deadlift').variante, wahl(ohne, 'deadlift').variante);
  const unmoeglich = B.schlageVor({ ...basisA, geraete: ['langhantel'], eigene: { row: { variante: 'row_kabel' } } });
  eq('eine Variante ohne Geraet wird nicht erzwungen', wahl(unmoeglich, 'row').variante, 'row');
  const fremd = B.schlageVor({ ...basisA, eigene: { row: { variante: 'ohp_kh' } } });
  eq('Variante eines anderen Platzes wird ignoriert', wahl(fremd, 'row').variante, 'row_brust');
  let m = B.schlageVor({ ruecken: 'gut', tempo: 'zuegig', eigene: { bench: { modell: 'doppelt' } } });
  eq('eigenes Modell doppelt: 3x8-12', `${wahl(m, 'bench').modell} ${wahl(m, 'bench').sets}x${wahl(m, 'bench').reps}-${wahl(m, 'bench').repsMax}`, 'doppelt 3x8-12');
  m = B.schlageVor({ ruecken: 'gut', tempo: 'sehr-ruhig', eigene: { squat: { modell: 'linear' } } });
  eq('eigenes Modell linear nimmt das 5x5 zurueck', `${wahl(m, 'squat').modell} ${wahl(m, 'squat').sets}x${wahl(m, 'squat').reps} ${wahl(m, 'squat').halten}`, 'linear 5x5 1');
  m = B.schlageVor({ ruecken: 'gut', tempo: 'zuegig', eigene: { deadlift: { modell: 'halten' } } });
  eq('eigenes Modell halten: zwei Einheiten, 1x5 bleibt', `${wahl(m, 'deadlift').halten} ${wahl(m, 'deadlift').sets}x${wahl(m, 'deadlift').reps}`, '2 1x5');
  m = B.schlageVor({ ruecken: 'gut', tempo: 'zuegig', eigene: { bench: { modell: 'quatsch' } } });
  eq('unbekanntes Modell wird ignoriert', wahl(m, 'bench').modell, 'linear');
  const r2 = B.wendeVorschlagAn(basis, mit, aktuell);
  ok('Anwenden nimmt die eigene Variante', r2.tausch.row === 'row_kabel' && r2.config.lifts.row_kabel.ersetzt === 'row');
}

print('\n--- Log-Eintrag fuer den Tausch ---');
{
  const log = B.tauschAnpassung({ row: 'row_brust' }, { row_brust: 50 }, new Date(2026, 11, 19, 10, 0, 0));
  eq('Datum', log.date, '2026-12-19');
  eq('Art', `${log.type}/${log.grund}`, 'anpassung/tausch');
  ok('traegt Tausch und Gewichte', log.tausch.row === 'row_brust' && log.gewichte.row_brust === 50);
  const mitVariante = B.wendeVorschlagAn(basis, B.schlageVor({ ruecken: 'zwickt', tempo: 'ruhig' }), aktuell).config;
  const st0 = P.initialState(basis);
  ok('neue Variante fehlt im alten Zustand', st0.lifts.row_brust === undefined);
  const st1 = P.ergaenzeLifts(st0, mitVariante);
  eq('ergaenzeLifts legt sie mit ihrem Start an', st1.lifts.row_brust.weight, mitVariante.lifts.row_brust.start);
  eq('bestehende bleiben unberuehrt', st1.lifts.squat.weight, st0.lifts.squat.weight);
  eq('Original-Zustand unveraendert', st0.lifts.row_brust, undefined);
  const st2 = P.applyLog(st1, mitVariante, log);
  eq('Anwenden setzt den Tausch', st2.tausch.row, 'row_brust');
  eq('und das Startgewicht', st2.lifts.row_brust.weight, 50);
}

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
