// Saiten und Poster: zwei Sammlungen, sechs Stueck je Reihe.
//
// Saiten kommen aus dem Training und fallen aus dem Log: die n-te verschiedene
// Trainingstag (`istTraining`) schaltet die naechste Saite frei, auf jedem Geraet
// gleich. Nichts wird gespeichert.
//
// Poster kommen aus dem Minispiel (riffspiel.js). Der Bestwert gehoert nur dem
// Geraet, also auch die Poster: sie fallen aus ihm und gehen nie in den Log oder
// den Abgleich.
//
// Hantelscheiben kommen aus dem zweiten Minispiel (scheibenspiel.js), ebenfalls aus
// dem Bestwert, der nur dem Geraet gehoert. Sieben Stueck, vom kleinen zum grossen Gewicht.
//
// Die Reihenfolge ist die der Bilder in assets/pixel/sammlung.png
// (tools/pixel-sammlung.mjs): erst die Saiten, dann die Poster, dann die Scheiben. tools/pixel.mjs
// bricht ab, wenn die Zahlen auseinanderlaufen.
//
// Reine Funktionen, kein I/O. Namen und Texte stehen in i18n.js (sm.*).

import { istTraining } from './program.js';

/** Hoechste Saite zuerst: Tage, an denen sie frei wird. */
export const SAITEN = [
  { id: 'e1', tage: 3 },
  { id: 'h2', tage: 10 },
  { id: 'g3', tage: 25 },
  { id: 'd4', tage: 50 },
  { id: 'a5', tage: 100 },
  { id: 'e6', tage: 200 }
];

/** Bestwert bei „Riff nachspielen“ (laengste Folge in Saiten), ab dem ein Poster an der Wand haengt. */
export const POSTER = [
  { id: 'garage', punkte: 4 },
  { id: 'blitz', punkte: 6 },
  { id: 'schaedel', punkte: 8 },
  { id: 'flamme', punkte: 10 },
  { id: 'arena', punkte: 13 },
  { id: 'krone', punkte: 16 }
];

/** Bestwert bei „Scheiben laden“ (richtige Aufgaben), ab dem eine Hantelscheibe an der Wand liegt; `kg` ist ihr Gewicht. */
export const SCHEIBEN = [
  { id: 'sch1_25', aufgaben: 3, kg: 1.25 },
  { id: 'sch2_5', aufgaben: 5, kg: 2.5 },
  { id: 'sch5', aufgaben: 8, kg: 5 },
  { id: 'sch10', aufgaben: 11, kg: 10 },
  { id: 'sch15', aufgaben: 14, kg: 15 },
  { id: 'sch20', aufgaben: 18, kg: 20 },
  { id: 'sch25', aufgaben: 22, kg: 25 }
];

export const BILDER_SAITEN = SAITEN.length;
export const BILDER_POSTER = POSTER.length;
export const BILDER_SCHEIBEN = SCHEIBEN.length;
export const BILD_KANTE = 24;

/** Die Saiten: [{ id, ziel, ist, verdient }] — `verdient` ist der Tag, an dem sie frei wurde, oder null. */
export function saiten(logs = []) {
  const tage = [...new Set((Array.isArray(logs) ? logs : []).filter(istTraining).map(l => l.date))].sort();
  return SAITEN.map(s => ({ id: s.id, ziel: s.tage, ist: Math.min(tage.length, s.tage), verdient: tage[s.tage - 1] || null }));
}

/** Die Poster: [{ id, ziel, ist, verdient }] — `verdient` ist true, sobald der Bestwert reicht. */
export function poster(bestwert = 0) {
  const b = Math.max(0, Math.floor(Number(bestwert) || 0));
  return POSTER.map(p => ({ id: p.id, ziel: p.punkte, ist: Math.min(b, p.punkte), verdient: b >= p.punkte }));
}

/** Kennungen der Poster, die mit einem neuen Bestwert dazukommen. */
export function neuePoster(alt = 0, neu = 0) {
  const vorher = new Set(poster(alt).filter(p => p.verdient).map(p => p.id));
  return poster(neu).filter(p => p.verdient && !vorher.has(p.id)).map(p => p.id);
}

/** Die Hantelscheiben: [{ id, kg, ziel, ist, verdient }] — `verdient` ist true, sobald der Bestwert reicht. */
export function scheiben(bestwert = 0) {
  const b = Math.max(0, Math.floor(Number(bestwert) || 0));
  return SCHEIBEN.map(x => ({ id: x.id, kg: x.kg, ziel: x.aufgaben, ist: Math.min(b, x.aufgaben), verdient: b >= x.aufgaben }));
}

/** Kennungen der Hantelscheiben, die mit einem neuen Bestwert dazukommen. */
export function neueScheiben(alt = 0, neu = 0) {
  const vorher = new Set(scheiben(alt).filter(x => x.verdient).map(x => x.id));
  return scheiben(neu).filter(x => x.verdient && !vorher.has(x.id)).map(x => x.id);
}
