// Der Zwischenstand einer laufenden Einheit: damit ein Absturz oder ein vom System beendeter Hintergrund-Tab
// nicht die ganze Einheit kostet. Bisher lag `session` nur im Arbeitsspeicher und wurde erst mit "Geschafft"
// geschrieben; stuerzte die App ab, waren alle abgehakten Saetze weg.
//
// Gesichert wird nach jedem Satz, jeder Gewichtsaenderung und jedem Haken, und wenn die Seite verborgen wird.
// Nur auf diesem Geraet (localStorage), nie im Datenrepo und nie im Abgleich: Es ist ein Zwischenstand, kein
// Log. Er verschwindet mit "Geschafft" und mit dem Verwerfen, und er verfaellt nach MAX_ALTER_H Stunden.
//
// Gesichert sind nur die Eingaben (Gewicht, Saetze, Haken). Den Plan rechnet die App beim Fortsetzen neu;
// passen die Uebungen nicht mehr zum gesicherten Stand, wird er verworfen statt untergemischt.
//
// Reine Funktionen und ein Speicher mit Schutz, kein Zugriff auf die Daten.

import { BEWERTUNGEN, WOCHEN, PRO_WOCHE, KUGEL_MAX } from './kurs.js';

export const SCHLUESSEL = 'setlist.einheit';
export const VERSION = 1;
export const MAX_ALTER_H = 18;
export const MAX_ZEICHEN = 20000;

const DATUM = /^\d{4}-\d{2}-\d{2}$/;
const zahl = (v, von, bis) => typeof v === 'number' && Number.isFinite(v) && v >= von && v <= bis;
const iso = v => typeof v === 'string' && !isNaN(Date.parse(v));
const text = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;

/**
 * Der Stand einer Einheit zum Speichern. `session` ist die laufende Einheit aus app.js, `wu` die Nummern der
 * abgehakten Zeilen des Soundchecks. Luecken in `done` (nicht gespielte Saetze) werden zu null.
 */
export function stand(session, { wu = [], jetzt = new Date() } = {}) {
  if (!session || !Array.isArray(session.lifts)) return null;
  return {
    v: VERSION,
    gespeichert: jetzt.toISOString(),
    date: session.date, started: session.started, workout: session.workout, angesagt: session.angesagt || null,
    lifts: session.lifts.map(l => ({
      lift: l.lift, weight: l.weight, sets: l.sets,
      done: Array.from({ length: l.sets }, (_, i) => (typeof l.done[i] === 'number' ? l.done[i] : null))
    })),
    zugabe: !!session.zugabe, mobility: session.mobility || null,
    hilfs: Array.isArray(session.hilfs) ? JSON.parse(JSON.stringify(session.hilfs)) : [],
    wu: [...new Set((wu || []).filter(i => Number.isInteger(i) && i >= 0 && i < 40))].sort((a, b) => a - b)
  };
}

/**
 * Prueft einen gelesenen Stand: { ok: true, stand } oder { ok: false, grund } mit grund 'form' | 'version' | 'alt'.
 * Nichts wird uebernommen, was nicht genau passt; die Zahlen sind begrenzt, Texte kurz.
 */
export function pruefe(roh, jetzt = new Date()) {
  const s = roh;
  if (!s || typeof s !== 'object' || Array.isArray(s)) return { ok: false, grund: 'form' };
  if (s.v !== VERSION) return { ok: false, grund: 'version' };
  if (!iso(s.gespeichert) || !iso(s.started) || !DATUM.test(String(s.date || '')) || !text(s.workout, 12)) return { ok: false, grund: 'form' };
  if (jetzt - Date.parse(s.gespeichert) > MAX_ALTER_H * 3600000 || Date.parse(s.gespeichert) - jetzt > 3600000) return { ok: false, grund: 'alt' };
  if (!Array.isArray(s.lifts) || !s.lifts.length || s.lifts.length > 10) return { ok: false, grund: 'form' };
  for (const l of s.lifts) {
    if (!l || !text(l.lift, 40) || !zahl(l.weight, 0, 1000) || !Number.isInteger(l.sets) || l.sets < 1 || l.sets > 20) return { ok: false, grund: 'form' };
    if (!Array.isArray(l.done) || l.done.length !== l.sets || !l.done.every(r => r === null || (Number.isInteger(r) && r >= 0 && r <= 99))) return { ok: false, grund: 'form' };
  }
  if (!Array.isArray(s.hilfs) || s.hilfs.length > 20 || !s.hilfs.every(h => h && text(h.id, 40) && Array.isArray(h.reps) && h.reps.length <= 40 && h.reps.every(r => Number.isInteger(r) && r >= 0 && r <= 99))) return { ok: false, grund: 'form' };
  if (!Array.isArray(s.wu) || s.wu.length > 40 || !s.wu.every(i => Number.isInteger(i) && i >= 0 && i < 40)) return { ok: false, grund: 'form' };
  if (s.mobility !== null && !text(s.mobility, 40)) return { ok: false, grund: 'form' };
  if (s.angesagt !== null && s.angesagt !== undefined && !text(s.angesagt, 40)) return { ok: false, grund: 'form' };
  return { ok: true, stand: { ...s, zugabe: !!s.zugabe, angesagt: s.angesagt || null } };
}

/** Wie weit die Einheit ist, fuer die Karte: { fertig, gesamt }. */
export function fortschritt(s) {
  const gesamt = s.lifts.reduce((n, l) => n + l.sets, 0);
  return { fertig: s.lifts.reduce((n, l) => n + l.done.filter(r => r !== null).length, 0), gesamt };
}

/** Passt der gesicherte Stand zu den Uebungen, die der Plan jetzt vorsieht? Nur dann wird er uebernommen. */
export const passtZu = (s, plan = []) =>
  s.lifts.length === plan.length && s.lifts.every((l, i) => plan[i] && plan[i].lift === l.lift && plan[i].sets === l.sets);

/** Die gesicherten Eingaben in die frisch geplante Einheit schreiben (`session` wird veraendert). */
export function uebernehme(s, session) {
  session.started = s.started;
  session.date = s.date;
  if (s.angesagt) session.angesagt = s.angesagt;
  s.lifts.forEach((x, i) => {
    const l = session.lifts[i];
    l.weight = x.weight;
    l.done = [];
    x.done.forEach((r, si) => { if (r !== null) l.done[si] = r; });
  });
  session.zugabe = s.zugabe;
  session.mobility = s.mobility;
  session.hilfs = JSON.parse(JSON.stringify(s.hilfs));
  return session;
}

// ----- Speicher: nur dieses Geraet, mit Schutz -----

/** Sichert einen Stand. Zu gross oder kaputt: nichts. Gibt zurueck, ob gesichert wurde. */
export function sichere(s) {
  if (!s) return false;
  try {
    const t = JSON.stringify(s);
    if (t.length > MAX_ZEICHEN) return false;
    localStorage.setItem(SCHLUESSEL, t);
    return true;
  } catch { return false; }
}

/** Liest und prueft den Stand: { ok, stand } oder { ok: false, grund }; 'leer' wenn nichts da ist. Verworfenes wird geloescht. */
export function lade(jetzt = new Date()) {
  let t = null;
  try { t = localStorage.getItem(SCHLUESSEL); } catch { return { ok: false, grund: 'leer' }; }
  if (t === null) return { ok: false, grund: 'leer' };
  let roh = null;
  try { roh = JSON.parse(t); } catch { roh = null; }
  const r = pruefe(roh, jetzt);
  if (!r.ok) loesche();
  return r;
}

export function loesche() {
  try { localStorage.removeItem(SCHLUESSEL); } catch { /* ohne Speicher gibt es nichts zu loeschen */ }
}

// ----- Weitere Einheiten: je Art ein eigener Stand (Kettlebell-Kurs, Mosh Pit, Curls, Unplugged, Mobility-Kurs, Jam) -----
//
// Das Krafttraining (oben) hat seinen eigenen Schluessel. Jede weitere Art liegt unter `setlist.einheit.<art>`
// in einer Huelle { v, art, gespeichert, daten }; `daten` pruefen die Pruefer unten, jeder mit festen Grenzen.
// Der Kurs wird nach Schritt gesichert: Gesichert sind Wochen und Tag der Einheit, der Schritt, die Zeit, die
// Kugeln und die Bewertung. Den Ablauf rechnet die App beim Fortsetzen neu; passt die Einheit nicht mehr, wird
// der Stand verworfen. Der laufende Schritt beginnt beim Fortsetzen von vorn.

export const ARTEN = ['kurs', 'mosh', 'curls', 'unplugged', 'mobkurs', 'jam'];
const schluesselArt = art => `${SCHLUESSEL}.${art}`;

const objekt = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const schluessel = (o, max, wert) => objekt(o) && Object.keys(o).length <= max &&
  Object.entries(o).every(([k, v]) => k.length > 0 && k.length <= 60 && wert(v));

/** Die Daten eines Kurs-Standes: phase 'lauf' oder 'ende'. */
export function pruefeKurs(d) {
  if (!objekt(d)) return false;
  if (d.phase !== 'lauf' && d.phase !== 'ende') return false;
  if (!Number.isInteger(d.woche) || d.woche < 1 || d.woche > WOCHEN) return false;
  if (typeof d.tag !== 'string' || !/^[A-Z]$/.test(d.tag) || d.tag.charCodeAt(0) - 64 > PRO_WOCHE) return false;   // der Tag ist ein Buchstabe: A, B, C
  if (!Number.isInteger(d.schritte) || d.schritte < 1 || d.schritte > 500) return false;
  if (!Number.isInteger(d.index) || d.index < 0 || d.index > d.schritte) return false;
  if (!Number.isInteger(d.gesamt) || d.gesamt < 0 || d.gesamt > 4 * 3600) return false;
  if (d.radWahl !== null && typeof d.radWahl !== 'boolean') return false;
  if (typeof d.geschafft !== 'boolean') return false;
  if (!schluessel(d.kugeln, 20, v => zahl(v, 0, 300))) return false;
  if (!schluessel(d.bew, 20, v => BEWERTUNGEN.includes(v))) return false;
  return true;
}

const gesamtZeit = g => Number.isInteger(g) && g >= 0 && g <= 4 * 3600;
const haken = (a, n = null) => Array.isArray(a) && a.length >= 1 && a.length <= 20 && (n === null || a.length === n) && a.every(x => typeof x === 'boolean');

/** Die Daten eines Mosh-Pit-Standes: Saetze je Lift, Kugel, Wiederholungen und die Haken. */
export function pruefeMosh(d) {
  if (!objekt(d) || !Number.isInteger(d.saetze) || d.saetze < 1 || d.saetze > 20 || !gesamtZeit(d.gesamt)) return false;
  return schluessel(d.werte, 6, w => objekt(w) && zahl(w.kg, 0, KUGEL_MAX) && Number.isInteger(w.reps) && w.reps >= 1 && w.reps <= 200 && haken(w.erledigt, d.saetze)) && Object.keys(d.werte).length >= 1;
}

/** Die Daten eines Curls-Standes: die Haken je Track. */
export function pruefeCurls(d) {
  if (!objekt(d) || !gesamtZeit(d.gesamt)) return false;
  return schluessel(d.tracks, 12, a => haken(a)) && Object.keys(d.tracks).length >= 1;
}

const seedOk = v => Number.isInteger(v) && v >= 0 && v <= 4294967295;
const abschnitt = d => Number.isInteger(d.gesamt) && d.gesamt >= 1 && d.gesamt <= 500 && Number.isInteger(d.index) && d.index >= 0 && d.index <= d.gesamt;

/** Unplugged: der Plan faellt aus Laenge, Seed und Leise-Wahl; gesichert ist dazu die Stelle im Ablauf. */
export function pruefeUnplugged(d) {
  return objekt(d) && seedOk(d.seed) && Number.isInteger(d.minuten) && d.minuten >= 1 && d.minuten <= 60 && typeof d.leise === 'boolean' && abschnitt(d);
}

/** Mobility-Kurs: der Plan faellt aus Datum und Seed; gesichert ist dazu die Stelle im Ablauf. */
export function pruefeMobkurs(d) {
  return objekt(d) && seedOk(d.seed) && typeof d.datum === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.datum) && abschnitt(d);
}

const WER = ['du', 'partner'];
const zaehler = v => Number.isInteger(v) && v >= 0 && v <= 999;

/** Jam: Seed und Uebungen (zum Wiedererkennen des Plans), die Laufzeit und, zu zweit, der Stand der beiden. */
export function pruefeJam(d) {
  if (!objekt(d) || !seedOk(d.seed) || !Number.isInteger(d.sek) || d.sek < 1 || d.sek > 4 * 3600) return false;
  if (!Array.isArray(d.teile) || d.teile.length < 1 || d.teile.length > 12 || !d.teile.every(x => typeof x === 'string' && x.length > 0 && x.length <= 60)) return false;
  if (d.zweier === null) return true;
  const z = d.zweier;
  return objekt(z) && WER.includes(z.start) && WER.includes(z.dran) && zaehler(z.du) && zaehler(z.partner) && zaehler(z.wechsel);
}

/** Wie weit ein Stand ist, fuer die Karte: { fertig, gesamt } (Mosh Pit und Curls zaehlen Saetze). */
export function saetze(art, d) {
  const listen = art === 'mosh' ? Object.values(d.werte).map(w => w.erledigt) : Object.values(d.tracks);
  return { fertig: listen.reduce((n, l) => n + l.filter(Boolean).length, 0), gesamt: listen.reduce((n, l) => n + l.length, 0) };
}

const PRUEFER = { kurs: pruefeKurs, mosh: pruefeMosh, curls: pruefeCurls, unplugged: pruefeUnplugged, mobkurs: pruefeMobkurs, jam: pruefeJam };

/** Prueft die Huelle einer Art: { ok: true, stand } oder { ok: false, grund } mit grund 'form' | 'version' | 'alt'. */
export function pruefeArt(art, roh, jetzt = new Date()) {
  if (!ARTEN.includes(art) || !objekt(roh)) return { ok: false, grund: 'form' };
  if (roh.v !== VERSION) return { ok: false, grund: 'version' };
  if (roh.art !== art || !iso(roh.gespeichert)) return { ok: false, grund: 'form' };
  if (jetzt - Date.parse(roh.gespeichert) > MAX_ALTER_H * 3600000 || Date.parse(roh.gespeichert) - jetzt > 3600000) return { ok: false, grund: 'alt' };
  if (!PRUEFER[art](roh.daten)) return { ok: false, grund: 'form' };
  return { ok: true, stand: roh };
}

/** Den Stand einer Art sichern. Gibt zurueck, ob es geklappt hat. */
export function sichereArt(art, daten, jetzt = new Date()) {
  if (!ARTEN.includes(art) || !PRUEFER[art](daten)) return false;
  try {
    const t = JSON.stringify({ v: VERSION, art, gespeichert: jetzt.toISOString(), daten });
    if (t.length > MAX_ZEICHEN) return false;
    localStorage.setItem(schluesselArt(art), t);
    return true;
  } catch { return false; }
}

/** Liest und prueft den Stand einer Art; 'leer', wenn nichts da ist. Verworfenes wird geloescht. */
export function ladeArt(art, jetzt = new Date()) {
  let t = null;
  try { t = localStorage.getItem(schluesselArt(art)); } catch { return { ok: false, grund: 'leer' }; }
  if (t === null) return { ok: false, grund: 'leer' };
  let roh = null;
  try { roh = JSON.parse(t); } catch { roh = null; }
  const r = pruefeArt(art, roh, jetzt);
  if (!r.ok) loescheArt(art);
  return r;
}

export function loescheArt(art) {
  try { localStorage.removeItem(schluesselArt(art)); } catch { /* ohne Speicher gibt es nichts zu loeschen */ }
}
