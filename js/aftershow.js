// Die Aftershow: das Trainingsjahr als Karten zum Durchtippen — der Tourfilm zum
// Jahresalbum (album.js). Gerechnet, nicht gespeichert.
//
// LEITREGEL wie im Merch-Stand: keine Verlierer-Statistik. Eine Karte ohne Daten
// faellt weg, statt eine Null vorzuhalten; verpasste Wochen kommen nicht vor, und
// die Waage nur, wenn es nach unten ging.
//
// Reine Funktionen, kein I/O. Die Texte stehen in i18n.js (as.*).

import { ymd } from './program.js';
import { gewichtsReihe } from './stats.js';
import { jahresBilanz, monatsTouren, GIG_TYPEN } from './merch.js';
import { album } from './album.js';

const ELEFANT = 5;      // Tonnen
const KLEINWAGEN = 1.2;

/** Ab so vielen Messungen und Tagen ist ein Gewichtstrend mehr als Wasser. */
export const WAAGE_MIN = 14, WAAGE_TAGE = 28, WAAGE_DELTA = 0.5;

/** Die Tonnage als Bild: { art: 'elefant' | 'kleinwagen', n } oder null. */
export function vergleich(tonnen) {
  if (tonnen >= 2 * ELEFANT) return { art: 'elefant', n: Math.round(tonnen / ELEFANT) };
  if (tonnen >= 2 * KLEINWAGEN) return { art: 'kleinwagen', n: Math.round(tonnen / KLEINWAGEN) };
  return null;
}

/** Der Lift mit den meisten Arbeitssaetzen: { lift, saetze } oder null. */
function headliner(logs) {
  const saetze = new Map();
  for (const l of logs) {
    if ((l.type || 'strength') !== 'strength' || !Array.isArray(l.lifts)) continue;
    for (const e of l.lifts) {
      const n = (e.reps || []).filter(r => r > 0).length;
      if (n) saetze.set(e.lift, (saetze.get(e.lift) || 0) + n);
    }
  }
  let beste = null;
  for (const [lift, n] of saetze) if (!beste || n > beste.saetze) beste = { lift, saetze: n };
  return beste;
}

const EINMESSEN = 14;   // Tage

/**
 * Arbeitsgewicht eines Lifts von der ersten bis zur letzten Einheit, nur was wirklich
 * auf der Stange lag. Eine Anpassung in den ersten zwei Wochen ist Einmessen: was
 * davor oder am selben Tag lief, ist kein Ausgangspunkt. Ein Rueckschritt bleibt ungesagt.
 */
function zuwachs(logs, lift) {
  const nachDatum = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  if (!nachDatum.length) return null;
  const grenze = new Date(`${nachDatum[0].date}T12:00:00`);
  grenze.setDate(grenze.getDate() + EINMESSEN);
  const einmessen = nachDatum.filter(l => l.type === 'anpassung' && l.date <= ymd(grenze)).map(l => l.date).pop();
  const gewichte = nachDatum
    .filter(l => (l.type || 'strength') === 'strength' && Array.isArray(l.lifts) && !(einmessen && l.date <= einmessen))
    .flatMap(l => l.lifts.filter(e => e.lift === lift && e.weight > 0 && (e.reps || []).some(r => r > 0)).map(e => e.weight));
  const von = gewichte[0], bis = gewichte[gewichte.length - 1];
  return bis > von ? { von, bis } : null;
}

/** Das Schwerste, das im Jahr wirklich oben war (Arbeitssatz oder Max-Out), mit Wiederholungen. */
function hit(logs) {
  let beste = null;
  const merke = (lift, weight, reps, date) => {
    if (!(weight > 0) || !(reps > 0)) return;
    if (!beste || weight > beste.weight || (weight === beste.weight && reps > beste.reps)) beste = { lift, weight, reps, date };
  };
  for (const l of logs) {
    if (l.type === 'maxout') merke(l.lift, l.weight, l.reps || 1, l.date);
    else if ((l.type || 'strength') === 'strength' && Array.isArray(l.lifts)) {
      for (const e of l.lifts) merke(e.lift, e.weight, Math.max(0, ...(e.reps || [])), e.date || l.date);
    }
  }
  return beste;
}

/** 7-Messungen-Schnitt vom Anfang zum Ende, nur wenn es belastbar nach unten ging. */
export function waage(wellness = [], von, bis) {
  const reihe = gewichtsReihe(wellness.filter(w => w && w.date >= von && w.date <= bis)).filter(p => p.n >= 7);
  // Der erste volle Schnitt steht erst ab der siebten Messung.
  if (reihe.length < WAAGE_MIN - 6) return null;
  const a = reihe[0], b = reihe[reihe.length - 1];
  const tage = (Date.parse(b.date) - Date.parse(a.date)) / 864e5;
  const delta = Math.round((b.schnitt - a.schnitt) * 10) / 10;
  if (tage < WAAGE_TAGE || delta > -WAAGE_DELTA) return null;
  return { von: Math.round(a.schnitt * 10) / 10, bis: Math.round(b.schnitt * 10) / 10, delta };
}

/**
 * Die Tourdaten fuers Poster: je Monat mit Gig die Zahl der Tage, gezaehlt wie in
 * der Jahresbilanz. Monate ohne Gig kommen nicht vor.
 */
function tourdaten(logs, rad, bosse) {
  const tage = new Set(logs.filter(l => GIG_TYPEN.includes(l.type || 'strength')).map(l => l.date)
    .concat(rad.map(f => f.date)));
  const monate = new Map();
  for (const tag of [...tage].sort()) monate.set(tag.slice(0, 7), (monate.get(tag.slice(0, 7)) || 0) + 1);
  return [...monate].map(([monat, gigs]) => ({ monat, gigs, boss: bosse.includes(monat) }));
}

/**
 * Welches Jahr beim App-Start von selbst aufgeht: ab Silvester das laufende,
 * den Januar ueber das alte. Sonst, oder schon gesehen: null.
 */
export function popupJahr(heute, gesehen) {
  const j = heute.getFullYear(), m = heute.getMonth();
  const jahr = m === 11 && heute.getDate() === 31 ? j : m === 0 ? j - 1 : null;
  return jahr && Number(gesehen) !== jahr ? jahr : null;
}

/**
 * Die Karten eines Jahres, oder null ohne eine einzige Einheit darin.
 * Jede Karte: { art, ... }; `art` ist intro, tour, tonnage, headliner, hit, bosse, waage, zugabe.
 */
export function aftershow(alleLogs = [], config = {}, jahr, { heute = new Date(), fahrten = [], wellness = [], soundchecks = [] } = {}) {
  const heuteTag = ymd(heute);
  const imJahr = d => !!d && d.slice(0, 4) === String(jahr) && d <= heuteTag;
  const logs = alleLogs.filter(l => l && l.date && l.date <= heuteTag);
  const rad = fahrten.filter(f => f && imJahr(f.date));
  const platte = album(logs, config, jahr, { heute, fahrten: rad, soundchecks });
  const bilanz = jahresBilanz(logs, config, jahr, { heute, fahrten: rad });
  if (!platte || !bilanz) return null;
  const jahresLogs = logs.filter(l => imJahr(l.date));

  const karten = [{ art: 'intro' }];
  karten.push({ art: 'tour', gigs: bilanz.gigs, wochen: platte.liner.wochen, encores: platte.liner.encores, km: bilanz.km });
  if (bilanz.tonnen > 0) karten.push({ art: 'tonnage', tonnen: bilanz.tonnen, vergleich: vergleich(bilanz.tonnen) });

  const h = headliner(jahresLogs);
  if (h) {
    karten.push({ art: 'headliner', ...h, von: null, bis: null, ...zuwachs(jahresLogs, h.lift) });
  }
  const schwerstes = hit(jahresLogs);
  if (schwerstes) karten.push({ art: 'hit', ...schwerstes });

  const bosse = monatsTouren(logs, config, { fahrten: rad, heute })
    .filter(m => m.komplett && m.monat.slice(0, 4) === String(jahr)).map(m => m.monat).reverse();
  if (bosse.length) karten.push({ art: 'bosse', monate: bosse });

  // Die Waage zaehlt ab der ersten Einheit, nicht ab dem, was davor war.
  const start = jahresLogs.filter(l => GIG_TYPEN.includes(l.type || 'strength')).map(l => l.date)
    .concat(rad.map(f => f.date)).sort()[0];
  const w = start ? waage(wellness, start, heuteTag) : null;
  if (w) karten.push({ art: 'waage', ...w });

  // Die Zugabe wiederholt die Zahlen zum Angeben — ohne Waage.
  karten.push({ art: 'zugabe', gigs: bilanz.gigs, tonnen: bilanz.tonnen, aufstieg: h, hit: schwerstes, bosse: bosse.length });
  // Alles, was aufs Poster darf — es wird herumgezeigt, also ohne Gewicht auf der Waage.
  const poster = { monate: tourdaten(jahresLogs, rad, bosse), gigs: bilanz.gigs, tonnen: bilanz.tonnen,
    km: bilanz.km, headliner: h && h.lift, hit: schwerstes };
  return { jahr, status: platte.status, karten, poster };
}
