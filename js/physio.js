// Physio — deine eigenen Uebungen zu einem Eintrag im Injury Report.
//
// Wie der Injury Report: keine Diagnose, kein Vorschlag. Was hier steht,
// hat der Nutzer selbst eingetragen. Die App zeigt die Uebungen der
// gewaehlten Stufe und merkt sich, was abgehakt wurde.
//
// Eigene Datei (physio.json), damit die config unangetastet bleibt:
//   { plaene: { <verletzungs-id>: { stufe, uebungen: [{ stufe, name, dosis, takt }] } } }
//
// Reine Funktionen, kein I/O.

import { aktive } from './verletzung.js';

export const DATEI = 'physio.json';
export const STUFEN = [1, 2, 3];

const text = v => String(v ?? '').trim();
const stufe = v => STUFEN.includes(Number(v)) ? Number(v) : 1;

/** Textfeld: eine Uebung je Zeile, "Stufe; Name; Dosis; Takt; Hinweis". Ohne Stufe gilt 1. */
export function ausText(roh) {
  return String(roh ?? '').split('\n').map(zeile => {
    const teile = zeile.split(';').map(text);
    const s = /^[123]$/.test(teile[0]) ? Number(teile.shift()) : 1;
    const [name, dosis = '', takt = '', cue = ''] = teile;
    return name ? { stufe: s, name, dosis, takt, ...(cue ? { cue } : {}) } : null;
  }).filter(Boolean);
}

export function alsText(uebungen) {
  return (Array.isArray(uebungen) ? uebungen : [])
    .map(u => [stufe(u.stufe), u.name, u.dosis, u.takt, u.cue].map(text).join('; ').replace(/(; )+$/, ''))
    .join('\n');
}

/** Aus [{ id, stufe, text }] der Inhalt der physio.json. Ohne Uebungen kein Plan. */
export function bauePlaene(eintraege) {
  const plaene = {};
  for (const e of eintraege || []) {
    const uebungen = ausText(e.text);
    if (e.id && uebungen.length) plaene[e.id] = { stufe: stufe(e.stufe), uebungen };
  }
  return { plaene };
}

/** Was heute auf die Karte kommt: je aktiver Verletzung die Uebungen ihrer Stufe. */
export function heuteDran(config, physio) {
  const plaene = (physio && physio.plaene) || {};
  return aktive(config).map(v => {
    const p = plaene[v.id];
    const uebungen = p && Array.isArray(p.uebungen) ? p.uebungen.filter(u => stufe(u.stufe) === stufe(p.stufe)) : [];
    return uebungen.length ? { id: v.id, was: v.was, stufe: stufe(p.stufe), uebungen } : null;
  }).filter(Boolean);
}

/** Die heute schon eingetragenen Uebungen zu einer Verletzung. */
export function erledigt(logs, id, datum) {
  return new Set((logs || [])
    .filter(l => l && l.type === 'physio' && l.verletzung === id && l.date === datum)
    .flatMap(l => Array.isArray(l.uebungen) ? l.uebungen : []));
}

/** Ist mit diesem Eintrag die Runde voll, also jede Uebung der Karte heute
 * dabei? Steht im Log, weil sich die Uebungen mit der Stufe aendern und man
 * es spaeter nicht mehr nachrechnen koennte. */
export function rundeVoll(plan, logs, datum, neue) {
  if (!plan || !plan.uebungen.length) return false;
  const fertig = erledigt(logs, plan.id, datum);
  (neue || []).forEach(n => fertig.add(n));
  return plan.uebungen.every(u => fertig.has(u.name));
}

/* ---------- Was Physio zaehlt ---------- */

/** So viele Physio-Tage einer Woche fuellen einen Wochenplatz und halten Serie und Rang. */
export const WOCHE_AB = 3;

/** Die Tage mit mindestens einer vollen Runde, jeder einmal. `dazu`: schon bekannte Tage (state.physioTage). */
export function physioTage(logs = [], dazu = []) {
  const neu = (logs || []).filter(l => l && l.type === 'physio' && l.vollstaendig && l.date).map(l => l.date);
  return [...new Set([...(dazu || []), ...neu])].sort();
}

const montag = tag => {
  const d = new Date(`${tag}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};

/** Je Woche mit genug Physio-Tagen der Tag, an dem sie erreicht war. */
export function physioWochen(tage = []) {
  const je = new Map();
  for (const d of [...new Set(tage)].sort()) je.set(montag(d), [...(je.get(montag(d)) || []), d]);
  return [...je.values()].filter(w => w.length >= WOCHE_AB).map(w => w[WOCHE_AB - 1]);
}

/* ---------- Der gefuehrte Ablauf, in derselben Form wie mobkurs.js ---------- */

/** Sekunden je Wiederholung: langsam runter, kurz halten, hoch. */
export const JE_WDH = 4;

/** "3 × 15", "5 x 30 s", "3 × 8–12" → Saetze und Sekunden je Satz. Unlesbar: ein Satz, 45 s. */
export function dosis(roh) {
  const m = String(roh ?? '').match(/(\d+)\s*[×x]\s*(?:\d+\s*[–-]\s*)?(\d+)\s*(s\b|sek)?/i);
  if (!m) return { saetze: 1, sek: 45, halten: true };
  const halten = !!m[3];
  return { saetze: Math.min(10, Number(m[1]) || 1), sek: Math.min(300, Number(m[2]) * (halten ? 1 : JE_WDH)) || 45, halten };
}

export function baueKurs(uebungen = []) {
  const teile = uebungen.map(u => ({ id: u.name, name: u.name, dosis: u.dosis || '', cue: u.cue || u.dosis || '',
    warum: u.takt || '', seiten: false, ...dosis(u.dosis) }));
  const gesamtSekunden = ablauf({ teile }).reduce((s, a) => s + a.sekunden, 0);
  return { teile, gesamtSekunden, minuten: Math.max(1, Math.round(gesamtSekunden / 60)) };
}

/** Vor jeder Uebung 10 s zum Umsetzen, zwischen Saetzen 15 s nach kurzem Halten, sonst 60 s. */
export function ablauf(kurs) {
  const n = kurs.teile.length;
  return kurs.teile.flatMap((tl, i) => Array.from({ length: tl.saetze }, (_, k) => {
    const teil = { ...tl, satz: k + 1 };
    return [{ art: 'pause', sekunden: k === 0 ? 10 : tl.halten && tl.sek < 60 ? 15 : 60, nr: i + 1, gesamt: n, naechster: { teil, seite: 0 } },
      { art: 'arbeit', sekunden: tl.sek, nr: i + 1, gesamt: n, teil, seite: 0 }];
  }).flat());
}

/* ---------- Verlauf ---------- */

export const SCHMERZ_MAX = 10;
export const schmerzOk = v => Number.isInteger(v) && v >= 0 && v <= SCHMERZ_MAX;

/**
 * Je Tag die Stufe und der selbst angegebene Schmerz zu einer Verletzung,
 * aelteste zuerst. Bei mehreren Runden am Tag gilt je Feld die letzte Angabe.
 * Keine Bewertung: was die Zahlen heissen, weiss die App nicht.
 */
export function verlauf(logs = [], id) {
  const tage = new Map();
  const meine = (logs || []).filter(l => l && l.type === 'physio' && l.verletzung === id && l.date)
    .sort((a, b) => `${a.date} ${a.finished || ''}`.localeCompare(`${b.date} ${b.finished || ''}`));
  for (const l of meine) {
    const tag = tage.get(l.date) || { date: l.date, stufe: null, schmerz: null };
    if (STUFEN.includes(l.stufe)) tag.stufe = l.stufe;
    if (schmerzOk(l.schmerz)) tag.schmerz = l.schmerz;
    tage.set(l.date, tag);
  }
  return [...tage.values()].filter(t => t.stufe !== null || t.schmerz !== null);
}
