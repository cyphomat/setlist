// Der Akku: ein kleines Versteck fuer muede Tage (Vorbild: Backstage, "Akku leer").
//
// Wer auf Heute "muede" tippt (am Rechner) oder das Logo fuenfmal schnell antippt (am Handy), sieht einen
// Akku, der sich auflaedt, waehrend der Roadie einen Espresso bringt, und bekommt einen Satz zum Durchhalten.
// Nichts wird gezaehlt, gebucht oder gespeichert, und es gibt nichts zu holen; nie in einer Einheit, nur auf
// Heute. Bei "Bewegung reduzieren" laedt er nicht, er steht sofort voll da.
//
// Hier steht nur die Rechnung (Erkennung, Schritte, Satz des Tages). Gezeichnet wird in app.js.
// Reine Funktionen, kein I/O. Die Texte stehen in i18n.js (akku.*).

import { hash } from './roadie.js';
import { ymd } from './program.js';

export const PUFFER = 5;           // so viele Zeichen merkt sich die Tastenerkennung
export const TIPPS = 5;            // so viele Taps auf das Logo ...
export const TIPP_FENSTER = 3000;  // ... innerhalb dieser Millisekunden
export const START = 3, ZIEL = 100;
export const SAETZE = 5;           // akku.s.1 ... akku.s.5

/** Die letzten Tasten, hoechstens PUFFER Zeichen. Sondertasten ("Enter", "Shift") aendern nichts. */
export function puffer(alt = '', taste = '') {
  if (typeof taste !== 'string' || taste.length !== 1) return alt;
  return (alt + taste.toLowerCase()).slice(-PUFFER);
}

/** Endet der Puffer auf "muede" oder "müde"? */
export const getippt = p => /(müde|muede)$/.test(String(p || ''));

/**
 * Logo-Taps: `zeiten` sind die Zeitpunkte der letzten Taps (ms). Gibt die neuen Zeiten zurueck und ob jetzt
 * ausgeloest wird; nach dem Ausloesen ist die Liste leer. Taps ausserhalb des Fensters verfallen.
 */
export function tipps(zeiten = [], jetzt = Date.now()) {
  const neu = zeiten.filter(z => jetzt - z <= TIPP_FENSTER).concat(jetzt);
  return neu.length >= TIPPS ? { zeiten: [], ausgeloest: true } : { zeiten: neu, ausgeloest: false };
}

/** Der Akku laedt zuerst schnell, dann langsamer: 3 → 100 in etwa 30 Schritten. */
export const schritt = p => Math.min(ZIEL, p + (p < 40 ? 3 : p < 80 ? 5 : 2));

/** Farbe des Akkus: rot, gelb, gruen. */
export const stufe = p => (p < 20 ? 'rot' : p < 60 ? 'gelb' : 'gruen');

/** Der Satz des Tages (1 bis SAETZE): ein Hash des Datums, nicht gewuerfelt, auf jedem Geraet gleich. */
export const satzNr = (datum = new Date()) => (hash(`akku-${ymd(datum)}`) % SAETZE) + 1;
