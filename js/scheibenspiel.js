// Scheiben laden: ein stilles Minispiel fuer die Satzpause und den Merch-Stand.
//
// Ein Zielgewicht steht oben, die Stange wiegt 20 kg. Du tippst Scheiben auf
// eine Seite, die andere zaehlt mit. Stimmt das Gewicht, kommt sofort die
// naechste Aufgabe; wer zu viel auflaedt, verliert fuenf Sekunden und sieht die
// richtige Beladung. Eine Runde dauert 60 Sekunden, gezaehlt werden die
// richtigen Aufgaben. Nichts hier geht in den Log: der Bestwert gehoert dem
// Geraet (app.js, localStorage), kein Abgleich, kein Zaehler. Kein Ton.
//
// Die richtige Beladung rechnet `platten()` aus program.js, dieselbe wie der
// Plattenrechner in der Einheit.
//
// Reine Funktionen, kein I/O, keine Uhr: die Zeit kommt als Argument, der Zufall
// auch, damit Tests feste Aufgaben vorgeben koennen.

import { platten, plattenText, STANDARD_SCHEIBEN } from './program.js';

export const ZEIT_MS = 60000;
export const STRAFE_MS = 5000;
export const STANGE_KG = 20;
export const SCHEIBEN = STANDARD_SCHEIBEN;   // 25, 20, 15, 10, 5, 2,5, 1,25
export const MAX_SEITE_KG = 70;              // mehr passt auf keine Stange, die ein Mensch bewegt

const hundert = kg => Math.round(kg * 100);   // ganze Zahlen statt Kommazahlen: 1,25 + 1,25 ist exakt 2,5

/** Summe der Scheiben einer Seite in kg. */
export const seite = scheiben => scheiben.reduce((a, b) => Math.round((a + b) * 100) / 100, 0);

/** Gewicht der beladenen Stange in kg (beide Seiten gleich). */
export const gewicht = scheiben => Math.round((STANGE_KG + 2 * seite(scheiben)) * 100) / 100;

/** Wie viele Scheiben je Seite die n-te Aufgabe hoechstens braucht: erst 2, alle drei Aufgaben eine mehr, bis 6. */
export const scheibenZahl = n => Math.min(6, 2 + Math.floor(n / 3));

/** Die n-te Aufgabe: ein Zielgewicht in kg, das aus `scheibenZahl(n)` Scheiben je Seite entsteht und nicht dem vorigen gleicht. */
export function aufgabe(n, zufall = Math.random, vorher = null) {
  const k = scheibenZahl(n);
  for (let versuch = 0; versuch < 50; versuch++) {
    const s = Array.from({ length: k }, () => SCHEIBEN[Math.min(SCHEIBEN.length - 1, Math.floor(zufall() * SCHEIBEN.length))]);
    const kg = gewicht(s);
    if (seite(s) <= MAX_SEITE_KG && kg !== vorher) return kg;
  }
  return vorher === 60 ? 70 : 60;   // Rueckfall, den ein fester Zufall nie braucht
}

/** Ein neues Spiel mit der ersten Aufgabe. */
export function neu(zufall = Math.random) {
  return { kg: aufgabe(0, zufall), beladen: [], richtig: 0, fehler: 0 };
}

/**
 * Eine Scheibe auf die Stange. Gibt { stand, ereignis, loesung } zurueck, der alte
 * Stand bleibt unveraendert:
 *   'weiter'   noch nicht am Ziel
 *   'richtig'  das Gewicht stimmt: die naechste Aufgabe steht, die Stange ist leer
 *   'zuviel'   ueber dem Ziel: ein Fehler, die Stange ist leer; `loesung` sagt, wie es richtig geht ("2×20 + 5")
 *   null       keine bekannte Scheibe
 */
export function tipp(stand, scheibe, zufall = Math.random) {
  if (!SCHEIBEN.includes(scheibe)) return { stand, ereignis: null };
  const beladen = [...stand.beladen, scheibe];
  const g = hundert(gewicht(beladen)), ziel = hundert(stand.kg);
  if (g === ziel) {
    const richtig = stand.richtig + 1;
    return { stand: { ...stand, beladen: [], richtig, kg: aufgabe(richtig, zufall, stand.kg) }, ereignis: 'richtig' };
  }
  if (g > ziel) return { stand: { ...stand, beladen: [], fehler: stand.fehler + 1 }, ereignis: 'zuviel', loesung: loesung(stand.kg) };
  return { stand: { ...stand, beladen }, ereignis: 'weiter' };
}

/** Die letzte Scheibe wieder abnehmen. */
export function zurueck(stand) {
  return stand.beladen.length ? { ...stand, beladen: stand.beladen.slice(0, -1) } : stand;
}

/** Die richtige Beladung je Seite als Text ("2×20 + 5"), oder null. */
export const loesung = kg => plattenText(kg);

/** Die richtige Beladung je Seite als Liste, absteigend. */
export const loesungListe = kg => platten(kg);

/** Wie viele Millisekunden noch bleiben, bei `vergangen` ms seit dem Start; jeder Fehler kostet STRAFE_MS. */
export const restMs = (stand, vergangen) => Math.max(0, ZEIT_MS - vergangen - stand.fehler * STRAFE_MS);

/** Ist `richtig` ein neuer Bestwert? (0 ist nie einer.) */
export const istRekord = (richtig, alt) => richtig > 0 && richtig > (Number(alt) || 0);
