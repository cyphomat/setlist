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
