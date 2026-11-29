// Ausfuehren: jsc --module-file=tests/zwischenstand.test.js
import * as Z from '../js/zwischenstand.js';
import { TEXTE } from '../js/i18n.js';

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);

const speicher = {};
globalThis.localStorage = {
  getItem: k => (k in speicher ? speicher[k] : null),
  setItem: (k, v) => { speicher[k] = String(v); },
  removeItem: k => { delete speicher[k]; }
};
const jetzt = new Date('2026-11-29T10:30:00Z');
const einheit = () => {
  const squat = { lift: 'squat', name: 'Back Squat', sets: 5, reps: 5, weight: 72.5, planWeight: 70, done: [] };
  squat.done[0] = 5; squat.done[1] = 5; squat.done[3] = 4;   // Luecke bei Satz 3
  const bench = { lift: 'bench', name: 'Bench', sets: 5, reps: 5, weight: 40, planWeight: 40, done: [] };
  return { date: '2026-11-29', started: '2026-11-29T10:12:00Z', workout: 'B', angesagt: 'SOLIDE', lifts: [squat, bench], zugabe: true, mobility: 'couch', hilfs: [{ id: 'klimmzug', reps: [8, 7] }] };
};

print('\n--- Stand bauen ---');
const s = Z.stand(einheit(), { wu: [2, 0, 2], jetzt });
eq('Version', s.v, Z.VERSION);
eq('Zeitpunkt', s.gespeichert, jetzt.toISOString());
eq('Luecken werden zu null', JSON.stringify(s.lifts[0].done), '[5,5,null,4,null]');
eq('Laenge je Uebung = Saetze', s.lifts[0].done.length, 5);
eq('nur Eingaben, kein Plan', Object.keys(s.lifts[0]).sort().join(), 'done,lift,sets,weight');
eq('Gewicht steht drin', s.lifts[0].weight, 72.5);
eq('Haken sortiert und einmalig', s.wu.join(), '0,2');
eq('Zugabe', s.zugabe, true);
eq('Mobility', s.mobility, 'couch');
eq('Aftershow kopiert', s.hilfs[0].reps.join(), '8,7');
ok('Aftershow ist eine Kopie', (() => { const e = einheit(); const x = Z.stand(e); e.hilfs[0].reps.push(9); return x.hilfs[0].reps.length === 2; })());
eq('ohne Einheit nichts', Z.stand(null), null);
eq('ohne Uebungen nichts', Z.stand({}), null);
ok('JSON-sicher', JSON.parse(JSON.stringify(s)).lifts[0].done[2] === null);

print('\n--- Pruefen ---');
const roundtrip = Z.pruefe(JSON.parse(JSON.stringify(s)), jetzt);
ok('ein gesunder Stand besteht', roundtrip.ok);
eq('Fortschritt: 3 von 10', (() => { const f = Z.fortschritt(roundtrip.stand); return `${f.fertig}/${f.gesamt}`; })(), '3/10');
const mit = f => { const x = JSON.parse(JSON.stringify(s)); f(x); return Z.pruefe(x, jetzt); };
eq('kein Objekt', Z.pruefe(null, jetzt).grund, 'form');
eq('Liste statt Objekt', Z.pruefe([], jetzt).grund, 'form');
eq('falsche Version', mit(x => { x.v = 2; }).grund, 'version');
eq('18 Stunden alt: noch gut', Z.pruefe(JSON.parse(JSON.stringify(s)), new Date(jetzt.getTime() + 17.9 * 3600000)).ok, true);
eq('ueber 18 Stunden: zu alt', Z.pruefe(JSON.parse(JSON.stringify(s)), new Date(jetzt.getTime() + 19 * 3600000)).grund, 'alt');
eq('aus der Zukunft: verworfen', Z.pruefe(JSON.parse(JSON.stringify(s)), new Date(jetzt.getTime() - 5 * 3600000)).grund, 'alt');
eq('kaputtes Datum', mit(x => { x.date = 'gestern'; }).grund, 'form');
eq('kaputter Start', mit(x => { x.started = 'nie'; }).grund, 'form');
eq('Workout fehlt', mit(x => { x.workout = ''; }).grund, 'form');
eq('keine Uebungen', mit(x => { x.lifts = []; }).grund, 'form');
eq('zu viele Uebungen', mit(x => { x.lifts = Array.from({ length: 11 }, () => x.lifts[0]); }).grund, 'form');
eq('Gewicht negativ', mit(x => { x.lifts[0].weight = -5; }).grund, 'form');
eq('Gewicht unsinnig gross', mit(x => { x.lifts[0].weight = 5000; }).grund, 'form');
eq('Gewicht keine Zahl', mit(x => { x.lifts[0].weight = '72'; }).grund, 'form');
eq('Gewicht NaN', mit(x => { x.lifts[0].weight = NaN; }).grund, 'form');
eq('Wiederholungen unsinnig', mit(x => { x.lifts[0].done[0] = 500; }).grund, 'form');
eq('Wiederholungen keine ganze Zahl', mit(x => { x.lifts[0].done[0] = 4.5; }).grund, 'form');
eq('Wiederholungen negativ', mit(x => { x.lifts[0].done[0] = -1; }).grund, 'form');
eq('Satzliste zu kurz', mit(x => { x.lifts[0].done.pop(); }).grund, 'form');
eq('Satzzahl unsinnig', mit(x => { x.lifts[0].sets = 0; }).grund, 'form');
eq('Aftershow kaputt', mit(x => { x.hilfs = [{ id: 'x', reps: 'viel' }]; }).grund, 'form');
eq('Aftershow keine Liste', mit(x => { x.hilfs = 'ja'; }).grund, 'form');
eq('Haken kaputt', mit(x => { x.wu = ['a']; }).grund, 'form');
eq('Mobility kaputt', mit(x => { x.mobility = 5; }).grund, 'form');
eq('ohne Mobility ist gut', mit(x => { x.mobility = null; }).ok, true);
eq('ohne Ansage ist gut', mit(x => { delete x.angesagt; }).ok, true);
eq('zugabe wird zu Wahrheitswert', mit(x => { x.zugabe = 'ja'; }).stand.zugabe, true);

print('\n--- Passt der Plan? ---');
const plan = [{ lift: 'squat', sets: 5 }, { lift: 'bench', sets: 5 }];
eq('gleiche Uebungen: passt', Z.passtZu(s, plan), true);
eq('andere Reihenfolge: passt nicht', Z.passtZu(s, [plan[1], plan[0]]), false);
eq('andere Uebung: passt nicht', Z.passtZu(s, [plan[0], { lift: 'row', sets: 5 }]), false);
eq('andere Satzzahl: passt nicht', Z.passtZu(s, [plan[0], { lift: 'bench', sets: 3 }]), false);
eq('weniger Uebungen: passt nicht', Z.passtZu(s, [plan[0]]), false);
eq('leerer Plan: passt nicht', Z.passtZu(s, []), false);

print('\n--- Uebernehmen ---');
{
  const frisch = () => ({ date: '2026-11-29', started: '2026-11-29T11:00:00Z', workout: 'B', angesagt: 'HART',
    lifts: [{ lift: 'squat', sets: 5, reps: 5, weight: 70, planWeight: 70, done: [] }, { lift: 'bench', sets: 5, reps: 5, weight: 40, planWeight: 40, done: [] }], hilfs: [], zugabe: false, mobility: null });
  const g = Z.uebernehme(Z.pruefe(JSON.parse(JSON.stringify(s)), jetzt).stand, frisch());
  eq('Start bleibt der urspruengliche', g.started, '2026-11-29T10:12:00Z');
  eq('Gewicht uebernommen', g.lifts[0].weight, 72.5);
  eq('der Plan-Wert bleibt stehen', g.lifts[0].planWeight, 70);
  eq('Satz 1', g.lifts[0].done[0], 5);
  eq('Satz 3 bleibt offen', g.lifts[0].done[2], undefined);
  eq('Satz 4', g.lifts[0].done[3], 4);
  eq('so viele Eintraege wie gespielt', Object.keys(g.lifts[0].done).length, 3);
  eq('zweite Uebung noch leer', Object.keys(g.lifts[1].done).length, 0);
  eq('Zugabe', g.zugabe, true);
  eq('Mobility', g.mobility, 'couch');
  eq('Aftershow', g.hilfs[0].reps.join(), '8,7');
  eq('Ansage bleibt die gesicherte', g.angesagt, 'SOLIDE');
}

print('\n--- Speicher ---');
{
  for (const k of Object.keys(speicher)) delete speicher[k];
  eq('anfangs leer', Z.lade(jetzt).grund, 'leer');
  eq('sichern klappt', Z.sichere(s), true);
  ok('es steht unter dem Schluessel', Z.SCHLUESSEL in speicher);
  const r = Z.lade(jetzt);
  ok('lesen klappt', r.ok);
  eq('Roundtrip: Gewicht', r.stand.lifts[0].weight, 72.5);
  eq('Roundtrip: Luecke bleibt', r.stand.lifts[0].done[2], null);
  Z.loesche();
  eq('geloescht: leer', Z.lade(jetzt).grund, 'leer');
  speicher[Z.SCHLUESSEL] = '{kaputt';
  eq('kaputtes JSON: Form', Z.lade(jetzt).grund, 'form');
  eq('und wird geloescht', Z.SCHLUESSEL in speicher, false);
  Z.sichere(s);
  eq('zu alt: verworfen', Z.lade(new Date(jetzt.getTime() + 24 * 3600000)).grund, 'alt');
  eq('und geloescht', Z.SCHLUESSEL in speicher, false);
  const gross = JSON.parse(JSON.stringify(s)); gross.hilfs = Array.from({ length: 20 }, (_, i) => ({ id: 'x'.repeat(40) + i, reps: [1] }));
  eq('zu gross: nicht gesichert', Z.sichere({ ...gross, junk: 'x'.repeat(Z.MAX_ZEICHEN) }), false);
  eq('ohne Stand nichts', Z.sichere(null), false);
}

print('\n--- Kaputter Speicher ---');
globalThis.localStorage = { getItem: () => { throw new Error('gesperrt'); }, setItem: () => { throw new Error('voll'); }, removeItem: () => { throw new Error('gesperrt'); } };
eq('Lesen faellt nicht um', Z.lade(jetzt).grund, 'leer');
eq('Sichern faellt nicht um', Z.sichere(s), false);
let fehler = null; try { Z.loesche(); } catch (e) { fehler = e; }
eq('Loeschen faellt nicht um', fehler, null);
delete globalThis.localStorage;
eq('ganz ohne Speicher', Z.lade(jetzt).grund, 'leer');

print('\n--- Kurs: Pruefen ---');
{
  const kurs = () => ({ phase: 'lauf', woche: 3, tag: 'B', index: 7, schritte: 24, gesamt: 750, kugeln: { 'swing': 12, 'goblet': 16 }, radWahl: null, geschafft: true, bew: {} });
  const mit = f => { const d = kurs(); f(d); return Z.pruefeKurs(d); };
  eq('ein gesunder Stand', Z.pruefeKurs(kurs()), true);
  eq('Phase Ende', mit(d => { d.phase = 'ende'; d.index = 24; d.bew = { swing: 'passend', goblet: 'zaeh' }; }), true);
  eq('mit Radwahl', mit(d => { d.radWahl = true; }), true);
  eq('Radwahl falsch', mit(d => { d.radWahl = 'ja'; }), false);
  eq('kein Objekt', Z.pruefeKurs(null), false);
  eq('Liste', Z.pruefeKurs([]), false);
  eq('Phase unbekannt', mit(d => { d.phase = 'pause'; }), false);
  eq('Woche 0', mit(d => { d.woche = 0; }), false);
  eq('Woche 13', mit(d => { d.woche = 13; }), false);
  eq('Woche 12 ist gut', mit(d => { d.woche = 12; }), true);
  eq('Tag D gibt es nicht (nur A bis C)', mit(d => { d.tag = 'D'; }), false);
  eq('Tag C ist gut', mit(d => { d.tag = 'C'; }), true);
  eq('Tag als Zahl: nein', mit(d => { d.tag = 2; }), false);
  eq('Tag klein geschrieben: nein', mit(d => { d.tag = 'a'; }), false);
  eq('Tag leer: nein', mit(d => { d.tag = ''; }), false);
  eq('Tag zwei Buchstaben: nein', mit(d => { d.tag = 'AB'; }), false);
  eq('keine Schritte', mit(d => { d.schritte = 0; }), false);
  eq('zu viele Schritte', mit(d => { d.schritte = 501; }), false);
  eq('Index ueber den Schritten', mit(d => { d.index = 25; }), false);
  eq('Index gleich Schritte (Ende)', mit(d => { d.index = 24; }), true);
  eq('Index negativ', mit(d => { d.index = -1; }), false);
  eq('Zeit negativ', mit(d => { d.gesamt = -1; }), false);
  eq('Zeit unsinnig lang', mit(d => { d.gesamt = 99999; }), false);
  eq('Zeit keine ganze Zahl', mit(d => { d.gesamt = 12.5; }), false);
  eq('Kugel zu schwer', mit(d => { d.kugeln.swing = 999; }), false);
  eq('Kugel negativ', mit(d => { d.kugeln.swing = -4; }), false);
  eq('Kugel kein Zahlenwert', mit(d => { d.kugeln.swing = 'viel'; }), false);
  eq('Kugel-Schluessel leer', mit(d => { d.kugeln[''] = 8; }), false);
  eq('zu viele Kugeln', mit(d => { for (let i = 0; i < 25; i++) d.kugeln[`k${i}`] = 8; }), false);
  eq('Bewertung unbekannt', mit(d => { d.bew = { swing: 'super' }; }), false);
  eq('Bewertung leicht', mit(d => { d.bew = { swing: 'leicht' }; }), true);
  eq('geschafft fehlt', mit(d => { delete d.geschafft; }), false);
  eq('geschafft keine Zahl', mit(d => { d.geschafft = 1; }), false);
}

print('\n--- Kurs: der echte Plan passt zum Pruefer ---');
{
  const KU = await import('../js/kurs.js');
  for (const rad of [false, true]) {
    const e = KU.naechste([], { rad }), a = KU.ablauf(e, { kugeln: {} });
    const d = { phase: 'lauf', woche: e.woche, tag: e.tag, index: 0, schritte: a.length, gesamt: 0, kugeln: {}, radWahl: rad, geschafft: true, bew: {} };
    ok(`Woche 1, Tag A (Rad ${rad}): Pruefer nimmt den echten Stand`, Z.pruefeKurs(d), JSON.stringify([e.woche, e.tag, a.length]));
  }
  let alle = true, n = 0;
  for (let woche = 1; woche <= KU.WOCHEN; woche++) for (let t = 0; t < KU.PRO_WOCHE; t++) {
    const logs = Array.from({ length: (woche - 1) * KU.PRO_WOCHE + t }, (_, i) => ({ date: `2026-01-${String(1 + (i % 28)).padStart(2, '0')}`, type: 'kurs', kurs: KU.KURS_ID, woche: Math.floor(i / KU.PRO_WOCHE) + 1, tag: String.fromCharCode(65 + (i % KU.PRO_WOCHE)), einheit: i + 1 }));
    const e = KU.naechste(logs, {}); if (!e) continue;
    const a = KU.ablauf(e, { kugeln: {} });
    const d = { phase: 'lauf', woche: e.woche, tag: e.tag, index: a.length, schritte: a.length, gesamt: 3600, kugeln: {}, radWahl: null, geschafft: true, bew: {} };
    n++; if (!Z.pruefeKurs(d)) alle = false;
  }
  ok(`alle ${n} Einheiten des Kurses (12 Wochen x 3 Tage) bestehen den Pruefer`, alle && n >= 30, String(n));
}

print('\n--- Kurs: Speicher ---');
{
  globalThis.localStorage = { getItem: k => (k in speicher ? speicher[k] : null), setItem: (k, v) => { speicher[k] = String(v); }, removeItem: k => { delete speicher[k]; } };
  for (const k of Object.keys(speicher)) delete speicher[k];
  const daten = { phase: 'lauf', woche: 1, tag: 'A', index: 3, schritte: 20, gesamt: 300, kugeln: { swing: 12 }, radWahl: false, geschafft: true, bew: {} };
  eq('Arten: sechs', Z.ARTEN.join(), 'kurs,mosh,curls,unplugged,mobkurs,jam');
  eq('anfangs leer', Z.ladeArt('kurs', jetzt).grund, 'leer');
  eq('sichern klappt', Z.sichereArt('kurs', daten, jetzt), true);
  ok('eigener Schluessel, nicht der des Krafttrainings', 'setlist.einheit.kurs' in speicher && !(Z.SCHLUESSEL in speicher));
  const r = Z.ladeArt('kurs', jetzt);
  ok('lesen klappt', r.ok);
  eq('Roundtrip: Index', r.stand.daten.index, 3);
  eq('Roundtrip: Kugel', r.stand.daten.kugeln.swing, 12);
  eq('Roundtrip: Radwahl false bleibt false', r.stand.daten.radWahl, false);
  eq('das Krafttraining ist unberuehrt', Z.lade(jetzt).grund, 'leer');
  eq('unbekannte Art: nicht sichern', Z.sichereArt('jam', daten, jetzt), false);
  eq('unbekannte Art: nichts da', Z.ladeArt('jam', jetzt).grund, 'leer');
  eq('kaputte Daten: nicht sichern', Z.sichereArt('kurs', { ...daten, woche: 99 }, jetzt), false);
  eq('18 Stunden: noch gut', Z.ladeArt('kurs', new Date(jetzt.getTime() + 17 * 3600000)).ok, true);
  eq('zu alt: verworfen', Z.ladeArt('kurs', new Date(jetzt.getTime() + 20 * 3600000)).grund, 'alt');
  eq('und geloescht', 'setlist.einheit.kurs' in speicher, false);
  Z.sichereArt('kurs', daten, jetzt);
  speicher['setlist.einheit.kurs'] = '{kaputt';
  eq('kaputtes JSON: Form', Z.ladeArt('kurs', jetzt).grund, 'form');
  eq('und geloescht', 'setlist.einheit.kurs' in speicher, false);
  speicher['setlist.einheit.kurs'] = JSON.stringify({ v: 1, art: 'kurs', gespeichert: jetzt.toISOString(), daten: { ...daten, index: 999 } });
  eq('Daten ausser Grenzen: Form', Z.ladeArt('kurs', jetzt).grund, 'form');
  speicher['setlist.einheit.kurs'] = JSON.stringify({ v: 1, art: 'mosh', gespeichert: jetzt.toISOString(), daten });
  eq('falsche Art in der Huelle: Form', Z.ladeArt('kurs', jetzt).grund, 'form');
  speicher['setlist.einheit.kurs'] = JSON.stringify({ v: 2, art: 'kurs', gespeichert: jetzt.toISOString(), daten });
  eq('falsche Version', Z.ladeArt('kurs', jetzt).grund, 'version');
  Z.sichereArt('kurs', daten, jetzt);
  Z.loescheArt('kurs');
  eq('geloescht', Z.ladeArt('kurs', jetzt).grund, 'leer');
  globalThis.localStorage = { getItem: () => { throw new Error('gesperrt'); }, setItem: () => { throw new Error('voll'); }, removeItem: () => { throw new Error('gesperrt'); } };
  eq('kaputter Speicher: Lesen', Z.ladeArt('kurs', jetzt).grund, 'leer');
  eq('kaputter Speicher: Sichern', Z.sichereArt('kurs', daten, jetzt), false);
  let fehler = null; try { Z.loescheArt('kurs'); } catch (e) { fehler = e; }
  eq('kaputter Speicher: Loeschen', fehler, null);
  delete globalThis.localStorage;
}

print('\n--- Mosh Pit ---');
{
  const MP = await import('../js/moshpit.js');
  const echt = MP.naechste([]);
  const werte = () => Object.fromEntries(echt.lifts.map(l => [l.id, { kg: l.kg || 0, reps: l.reps, erledigt: Array(echt.saetze).fill(false) }]));
  const mosh = () => ({ saetze: echt.saetze, gesamt: 120, werte: werte() });
  const mit = f => { const d = mosh(); f(d); return Z.pruefeMosh(d); };
  ok('der echte Plan besteht den Pruefer', Z.pruefeMosh(mosh()), JSON.stringify(echt));
  eq('mit abgehakten Saetzen', mit(d => { Object.values(d.werte)[0].erledigt[0] = true; }), true);
  eq('mit Kugel', mit(d => { Object.values(d.werte)[0].kg = 16; }), true);
  eq('Kugel zu schwer', mit(d => { Object.values(d.werte)[0].kg = 500; }), false);
  eq('Kugel negativ', mit(d => { Object.values(d.werte)[0].kg = -2; }), false);
  eq('Wiederholungen 0', mit(d => { Object.values(d.werte)[0].reps = 0; }), false);
  eq('Wiederholungen 201', mit(d => { Object.values(d.werte)[0].reps = 201; }), false);
  eq('Wiederholungen keine ganze Zahl', mit(d => { Object.values(d.werte)[0].reps = 4.5; }), false);
  eq('Haken: falsche Laenge', mit(d => { Object.values(d.werte)[0].erledigt.pop(); }), false);
  eq('Haken: keine Wahrheitswerte', mit(d => { Object.values(d.werte)[0].erledigt[0] = 1; }), false);
  eq('Saetze 0', mit(d => { d.saetze = 0; }), false);
  eq('Saetze 21', mit(d => { d.saetze = 21; }), false);
  eq('keine Lifts', mit(d => { d.werte = {}; }), false);
  eq('zu viele Lifts', mit(d => { d.werte = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`l${i}`, { kg: 8, reps: 5, erledigt: Array(d.saetze).fill(false) }])); }), false);
  eq('Zeit negativ', mit(d => { d.gesamt = -1; }), false);
  eq('Zeit unsinnig', mit(d => { d.gesamt = 99999; }), false);
  eq('kein Objekt', Z.pruefeMosh(null), false);
  eq('Fortschritt: 0 von allen', (() => { const f = Z.saetze('mosh', mosh()); return `${f.fertig}/${f.gesamt}`; })(), `0/${echt.lifts.length * echt.saetze}`);
  eq('Fortschritt: ein Satz', (() => { const d = mosh(); Object.values(d.werte)[0].erledigt[1] = true; return Z.saetze('mosh', d).fertig; })(), 1);
  const speicher2 = {};
  globalThis.localStorage = { getItem: k => (k in speicher2 ? speicher2[k] : null), setItem: (k, v) => { speicher2[k] = String(v); }, removeItem: k => { delete speicher2[k]; } };
  eq('sichern', Z.sichereArt('mosh', mosh(), jetzt), true);
  ok('eigener Schluessel', 'setlist.einheit.mosh' in speicher2 && !('setlist.einheit.kurs' in speicher2));
  eq('laden', Z.ladeArt('mosh', jetzt).ok, true);
  eq('Roundtrip', Z.ladeArt('mosh', jetzt).stand.daten.saetze, echt.saetze);
  eq('kaputte Daten: nicht sichern', Z.sichereArt('mosh', { ...mosh(), saetze: 99 }, jetzt), false);
  delete globalThis.localStorage;
}

print('\n--- Curls ---');
{
  const CU = await import('../js/curls.js');
  for (const geraete of [null, ['kurzhantel'], []]) {
    const e = CU.einheit(geraete);
    const d = { gesamt: 0, tracks: Object.fromEntries(e.tracks.map(tr => [tr.id, Array(tr.saetze).fill(false)])) };
    ok(`der echte Plan besteht den Pruefer (Geraete ${JSON.stringify(geraete)}, ${e.tracks.length} Tracks)`, Z.pruefeCurls(d));
  }
  const e = CU.einheit(null);
  const curls = () => ({ gesamt: 300, tracks: Object.fromEntries(e.tracks.map(tr => [tr.id, Array(tr.saetze).fill(false)])) });
  const mit = f => { const d = curls(); f(d); return Z.pruefeCurls(d); };
  eq('mit Haken', mit(d => { Object.values(d.tracks)[0][0] = true; }), true);
  eq('Haken keine Wahrheitswerte', mit(d => { Object.values(d.tracks)[0][0] = 1; }), false);
  eq('Haken leer', mit(d => { Object.values(d.tracks)[0].length = 0; }), false);
  eq('Haken zu viele', mit(d => { Object.values(d.tracks)[0] = Array(21).fill(false); d.tracks[Object.keys(d.tracks)[0]] = Array(21).fill(false); }), false);
  eq('keine Tracks', mit(d => { d.tracks = {}; }), false);
  eq('zu viele Tracks', mit(d => { d.tracks = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`t${i}`, [false]])); }), false);
  eq('Zeit negativ', mit(d => { d.gesamt = -5; }), false);
  eq('keine Liste als Track', mit(d => { d.tracks.ballade = 'ja'; }), false);
  eq('kein Objekt', Z.pruefeCurls([]), false);
  eq('Fortschritt', (() => { const d = curls(); Object.values(d.tracks)[0][0] = true; Object.values(d.tracks)[1][0] = true; return Z.saetze('curls', d).fertig; })(), 2);
  eq('Gesamt: alle Saetze', Z.saetze('curls', curls()).gesamt, e.tracks.reduce((n, tr) => n + tr.saetze, 0));
  const speicher3 = {};
  globalThis.localStorage = { getItem: k => (k in speicher3 ? speicher3[k] : null), setItem: (k, v) => { speicher3[k] = String(v); }, removeItem: k => { delete speicher3[k]; } };
  eq('sichern', Z.sichereArt('curls', curls(), jetzt), true);
  eq('laden', Z.ladeArt('curls', jetzt).ok, true);
  Z.loescheArt('curls');
  eq('geloescht', Z.ladeArt('curls', jetzt).grund, 'leer');
  delete globalThis.localStorage;
}

print('\n--- Unplugged, Mobility-Kurs, Jam ---');
{
  const UP = await import('../js/unplugged.js');
  const MK = await import('../js/mobkurs.js');
  const WOD = await import('../js/wod.js');
  const { MOBILITY } = await import('../js/content.js');
  for (const l of UP.LAENGEN) for (const leise of [true, false]) {
    const ab = UP.ablauf(UP.baueSession({ minuten: l.minuten, seed: 7, leise, config: {} }));
    ok(`Unplugged ${l.minuten} min, leise ${leise}: echter Plan besteht (${ab.length} Abschnitte)`, Z.pruefeUnplugged({ seed: 7, minuten: l.minuten, leise, index: ab.length - 1, gesamt: ab.length }));
  }
  const u = (f = {}) => ({ seed: 7, minuten: 15, leise: true, index: 3, gesamt: 16, ...f });
  eq('Unplugged: gut', Z.pruefeUnplugged(u()), true);
  eq('Unplugged: Seed negativ', Z.pruefeUnplugged(u({ seed: -1 })), false);
  eq('Unplugged: Seed zu gross', Z.pruefeUnplugged(u({ seed: 4294967296 })), false);
  eq('Unplugged: Seed keine ganze Zahl', Z.pruefeUnplugged(u({ seed: 1.5 })), false);
  eq('Unplugged: Minuten 0', Z.pruefeUnplugged(u({ minuten: 0 })), false);
  eq('Unplugged: Leise kein Wahrheitswert', Z.pruefeUnplugged(u({ leise: 1 })), false);
  eq('Unplugged: Index hinter dem Ende', Z.pruefeUnplugged(u({ index: 17 })), false);
  eq('Unplugged: Index negativ', Z.pruefeUnplugged(u({ index: -1 })), false);
  eq('Unplugged: Gesamt 0', Z.pruefeUnplugged(u({ gesamt: 0, index: 0 })), false);
  eq('Unplugged: kein Objekt', Z.pruefeUnplugged(null), false);

  const datum = '2026-11-29';
  const kurs = MK.baueKurs({ uebungen: MOBILITY, datum, seed: 0 });
  const mab = MK.ablauf(kurs);
  ok('Mobility-Kurs: echter Plan besteht (' + mab.length + ' Abschnitte)', Z.pruefeMobkurs({ seed: 0, datum, index: mab.length - 1, gesamt: mab.length }));
  const m = (f = {}) => ({ seed: 2, datum, index: 1, gesamt: 12, ...f });
  eq('Mobility-Kurs: gut', Z.pruefeMobkurs(m()), true);
  eq('Mobility-Kurs: Datum kaputt', Z.pruefeMobkurs(m({ datum: 'heute' })), false);
  eq('Mobility-Kurs: Seed negativ', Z.pruefeMobkurs(m({ seed: -3 })), false);
  eq('Mobility-Kurs: Index hinter dem Ende', Z.pruefeMobkurs(m({ index: 13 })), false);
  eq('Mobility-Kurs: Gesamt zu gross', Z.pruefeMobkurs(m({ gesamt: 501 })), false);
  eq('Mobility-Kurs: gleicher Plan bei gleichem Datum und Seed', MK.ablauf(MK.baueKurs({ uebungen: MOBILITY, datum, seed: 0 })).length, mab.length);

  const st = { lifts: { squat: { weight: 80 }, bench: { weight: 60 }, row: { weight: 55 }, ohp: { weight: 40 }, deadlift: { weight: 100 } } };
  const wod = WOD.generateWod(st, 5, {}, null);
  const ids = wod.teile.map(x => x.id);
  const j = (f = {}) => ({ seed: 5, teile: ids, sek: 125, zweier: null, ...f });
  ok('Jam: echter Plan besteht (' + ids.length + ' Teile)', Z.pruefeJam(j()));
  eq('Jam: derselbe Seed gibt dieselben Teile', WOD.generateWod(st, 5, {}, null).teile.map(x => x.id).join(), ids.join());
  eq('Jam: zu zweit', Z.pruefeJam(j({ zweier: WOD.zweierWechsel(WOD.zweierNeu('partner')) })), true);
  eq('Jam: Zeit 0 (noch nicht gestartet)', Z.pruefeJam(j({ sek: 0 })), false);
  eq('Jam: Zeit unsinnig', Z.pruefeJam(j({ sek: 99999 })), false);
  eq('Jam: keine Teile', Z.pruefeJam(j({ teile: [] })), false);
  eq('Jam: Teile keine Strings', Z.pruefeJam(j({ teile: [1, 2] })), false);
  eq('Jam: Zweier ohne Spieler', Z.pruefeJam(j({ zweier: { start: 'wer', dran: 'du', du: 0, partner: 0, wechsel: 0 } })), false);
  eq('Jam: Zweier-Zaehler zu gross', Z.pruefeJam(j({ zweier: { start: 'du', dran: 'du', du: 1000, partner: 0, wechsel: 0 } })), false);
  eq('Jam: Zweier fehlt', Z.pruefeJam(j({ zweier: undefined })), false);

  const sp = {};
  globalThis.localStorage = { getItem: k => (k in sp ? sp[k] : null), setItem: (k, v) => { sp[k] = String(v); }, removeItem: k => { delete sp[k]; } };
  for (const [art, daten] of [['unplugged', u()], ['mobkurs', m()], ['jam', j()]]) {
    eq(`${art}: sichern`, Z.sichereArt(art, daten, jetzt), true);
    ok(`${art}: eigener Schluessel`, `setlist.einheit.${art}` in sp);
    eq(`${art}: laden`, Z.ladeArt(art, jetzt).ok, true);
    eq(`${art}: falsche Art in der Huelle`, (() => { sp['setlist.einheit.' + art] = JSON.stringify({ v: 1, art: 'curls', gespeichert: jetzt.toISOString(), daten }); return Z.ladeArt(art, jetzt).grund; })(), 'form');
    Z.loescheArt(art);
    eq(`${art}: geloescht`, Z.ladeArt(art, jetzt).grund, 'leer');
  }
  eq('Unplugged: kaputte Daten nicht sichern', Z.sichereArt('unplugged', u({ seed: -1 }), jetzt), false);
  delete globalThis.localStorage;
}

print('\n--- Texte ---');
{
  const keys = ['zw.titel', 'zw.stand', 'zw.fortsetzen', 'zw.verwerfen', 'zw.weg', 'zw.passtNicht', 'zw.fortgesetzt', 'zw.kursStand', 'zw.kursEnde', 'zw.kursFortgesetzt', 'zw.moshStand', 'zw.curlsStand', 'zw.moshFortgesetzt', 'zw.curlsFortgesetzt', 'zw.unpluggedStand', 'zw.mobkursStand', 'zw.jamStand', 'zw.unpluggedFortgesetzt', 'zw.mobkursFortgesetzt', 'zw.jamFortgesetzt'];
  ok('alle Schluessel deutsch und englisch', keys.every(k => TEXTE.de[k] && TEXTE.en[k]));
  ok('gleiche Platzhalter', keys.every(k => (TEXTE.de[k].match(/\{\w+\}/g) || []).sort().join() === (TEXTE.en[k].match(/\{\w+\}/g) || []).sort().join()));
}

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
