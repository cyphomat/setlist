// Debug-Schalter, nur auf diesem Geraet und nur fuer den Monat, in dem er eingeschaltet wurde.
//
// Monats-Tour: Senkt das Soll der laufenden Monats-Tour, sodass eine saubere Krafteinheit den
// Endgegner faellt (merch.js, `setzeTourDebug`). Zum Ausprobieren der Siegkarte, der Ansage und der
// Aufnaeher. Gespeichert ist nur der Monat ('JJJJ-MM'); im naechsten Monat ist der Schalter aus.
// Die Tour-Karte sagt, solange er an ist, dass das Soll gesenkt ist — nichts geschieht still.
//
// Kein Zugriff auf die Daten, nur localStorage mit Schutz.

export const SCHLUESSEL = 'setlist.debug.tour';

const monatVon = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/** Der Monat ('JJJJ-MM'), fuer den der Debug-Schalter gilt, sonst null. Ein alter Monat zaehlt nicht mehr. */
export function tourDebug(heute = new Date()) {
  try { return localStorage.getItem(SCHLUESSEL) === monatVon(heute) ? monatVon(heute) : null; } catch { return null; }
}

/** Schalter setzen: an gilt fuer den laufenden Monat, aus loescht ihn. */
export function setzeTourDebug(an, heute = new Date()) {
  try { if (an) localStorage.setItem(SCHLUESSEL, monatVon(heute)); else localStorage.removeItem(SCHLUESSEL); } catch { /* ohne Speicher bleibt er aus */ }
}
