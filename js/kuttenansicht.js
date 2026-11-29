// Die Kuttenansicht im Merch-Stand: die Weste zum Umdrehen. Vorne die zuletzt
// verdienten Aufnaeher, hinten der Rocker und der getragene Rueckenpatch.
//
// Nur die Auswahl und die Plaetze stehen hier; gerechnet wird alles aus den
// Logs (merch.js, backpatches.js) und nirgends gespeichert. Die Weste selbst ist
// ein Pixelbild (assets/pixel/kutte.png, tools/pixel-kutte.mjs), die Plaetze
// liegen in dessen Pixeln: 130x150, die Anzeige verdoppelt.
//
// Reine Funktionen, kein I/O. Texte stehen in i18n.js (kv.*).

/**
 * Die Looks der Weste. Reihenfolge = Platz im Bogen assets/pixel/kutte.png (je Look vorne, hinten);
 * tools/pixel.mjs bricht ab, wenn tools/pixel-kutte.mjs andere Kennungen hat. Nur "denim" gehoert
 * jedem; die anderen schaltet der Stil-Ast im Talentbaum frei (talente.js, Wirkung `optik`).
 */
export const LOOKS = [{ id: 'denim' }, { id: 'dunkel' }, { id: 'schwarz' }, { id: 'patina' }, { id: 'gold' }, { id: 'chrom' }, { id: 'goldkutte' }, { id: 'chromkutte' }];
export const LOOK_IDS = LOOKS.map(l => l.id);
export const lookIndex = id => Math.max(0, LOOK_IDS.indexOf(id));

/** Der Look, der hängt: die Wahl, wenn sie freigeschaltet ist, sonst Denim. */
export const look = (frei = [], wahl = null) => (wahl && frei.includes(wahl) ? wahl : 'denim');

/** Kantenlaenge der Weste im Bild, in Pixeln. Die Anzeige zeigt sie doppelt. */
export const BREITE = 130, HOEHE = 150;
/** Ein Aufnaeher im Bogen ist 24x24; angezeigt 48x48 (ganzzahlig, scharf). */
export const PATCH = 24;
/** So viele Aufnaeher haengen vorne. Setlist hat weit mehr: es sind die neuesten. */
export const MAX_VORNE = 12;

// Zwei Spalten links, zwei rechts, drei Reihen. Die Reihenfolge ist die der
// Belegung: aussen links, aussen rechts, innen links, innen rechts.
const SPALTEN = [8, 98, 32, 74];
const REIHEN = [40, 70, 100];
export const PLAETZE = REIHEN.flatMap(y => SPALTEN.map(x => ({ x, y })));

/** Hinten: der Rocker oben, der Rueckenpatch in der Mitte des Stoffs. Lage im Bild. */
export const HINTEN = {
  rocker: { x: 22, y: 14, b: 86, h: 18 },
  patch: { x: 41, y: 66, kante: 48 }
};

/**
 * Die Aufnaeher fuer vorne: die zuletzt verdienten, die neuesten zuerst, hoechstens `max`.
 * `hatBild` sagt, ob ein Aufnaeher ein Pixelbild hat; einer ohne Bild bleibt weg.
 * Gleicher Tag: nach Kennung, damit jedes Geraet dieselbe Weste zeigt.
 * Gibt { ids, gesamt, plaetze } zurueck; `gesamt` ist die Zahl aller verdienten.
 */
export function vorne(liste = [], hatBild = () => true, max = MAX_VORNE) {
  const da = liste.filter(a => a && a.verdient && hatBild(a));
  const neueste = da.slice().sort((a, b) => String(b.verdient).localeCompare(String(a.verdient)) || String(a.id).localeCompare(String(b.id)))
    .slice(0, Math.min(max, PLAETZE.length));
  return { ids: neueste.map(a => a.id), gesamt: da.length, plaetze: neueste.map((a, i) => ({ id: a.id, ...PLAETZE[i] })) };
}
