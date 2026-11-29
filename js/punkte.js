// Talentpunkte: woher sie kommen und wie viele noch frei sind.
//
// Alles aus dem Log, nichts gespeichert. Quellen:
//   Quest      erfuellte epische Quest 1 Punkt, legendaere 2 (drops.js, quests.js)
//   Advent     jedes Fundstueck-Tuerchen 1 Punkt, der komplette Kalender 3 (advent.js)
//   Plektren   ein ganzer Drop (alle Plektren, dazu die Zugabe) 2 Punkte, einmal je Drop
//   Leiter     eine komplett erreichte Aufnaeher-Leiter (mindestens LEITER_MIN Stufen) 1 Punkt
//   Glueckstag selten nach einem Training: jeder SELTEN-te Trainingstag, gewaehlt
//              ueber einen Hash des Datums — nicht gewuerfelt, auf jedem Geraet gleich
//
// Reine Funktionen, kein I/O.

import { istTraining } from './program.js';
import { hash } from './roadie.js';
import { SELTEN } from './talente.js';
import { dropsBis, dropStand } from './drops.js';
import { erledigt as adventErledigt, komplettAm, FUND_TUEREN } from './advent.js';

export const PUNKTE_QUEST = { e: 1, l: 2 };
export const PUNKTE_ADVENT_FUND = 1;
export const PUNKTE_ADVENT_KOMPLETT = 3;
export const PUNKTE_DROP = 2;
export const PUNKTE_LEITER = 1;
/** Ab so vielen Stufen zaehlt eine Aufnaeher-Reihe als Leiter (die Reihen mit einem oder zwei Aufnaehern sind keine). */
export const LEITER_MIN = 3;

/**
 * Ein ganzer Drop: alle Plektren verdient, und wenn es eine Zugabe gibt, ist auch sie da.
 * Gibt den Tag des letzten Plektrums zurueck, sonst null. `stand` kommt aus `dropStand`.
 */
export function dropKomplett(drop, stand) {
  if (!stand || !stand.plektren || !stand.plektren.length) return null;
  if (!stand.plektren.every(p => p.verdient)) return null;
  if (drop && drop.zugabe && !stand.zugabeDa) return null;
  return stand.plektren.map(p => p.verdient).sort().pop();
}

/**
 * Komplett erreichte Aufnaeher-Leitern: [{ gruppe, datum }]. Eine Leiter ist eine Gruppe mit mindestens
 * LEITER_MIN Aufnaehern, und komplett ist sie, wenn alle verdient sind; `datum` ist der Tag des letzten.
 * `aufnaeher` ist die Liste aus merch.js (Felder `gruppe`, `verdient`); nichts davon wird veraendert.
 */
export function leitern(aufnaeher = []) {
  const m = new Map();
  for (const a of aufnaeher) {
    if (!a || !a.gruppe) continue;
    (m.get(a.gruppe) || m.set(a.gruppe, []).get(a.gruppe)).push(a);
  }
  return [...m.entries()]
    .filter(([, l]) => l.length >= LEITER_MIN && l.every(a => a.verdient))
    .map(([gruppe, l]) => ({ gruppe, datum: l.map(a => a.verdient).sort().pop() }))
    .sort((a, b) => a.datum.localeCompare(b.datum) || a.gruppe.localeCompare(b.gruppe));
}

/** Trainingstage, an denen es einen Punkt gab. */
export function glueckstage(logs = []) {
  const tage = [...new Set(logs.filter(istTraining).map(l => l.date))].sort();
  return tage.filter(d => hash(`talent-${d}`) % SELTEN === 0);
}

/**
 * Alle Punkte bis heute: { gesamt, liste: [{ art, datum, punkte, ref }] }, nach Datum.
 * `wirkungen` geht an die Quests (ein Talent kann ein Ziel erleichtern).
 */
export function punkte(logs = [], heute = new Date(), wirkungen = {}, { aufnaeher = [] } = {}) {
  const liste = [];
  for (const d of dropsBis(heute)) {
    const stand = dropStand(d, logs, { wirkungen });
    for (const q of stand.quests) {
      if (q.erledigt) liste.push({ art: 'quest', datum: q.erledigt, punkte: PUNKTE_QUEST[q.stufe] || 1, ref: q.id });
    }
    const fertig = dropKomplett(d, stand);
    if (fertig) liste.push({ art: 'drop', datum: fertig, punkte: PUNKTE_DROP, ref: d.id });
  }
  for (const l of leitern(aufnaeher)) liste.push({ art: 'leiter', datum: l.datum, punkte: PUNKTE_LEITER, ref: l.gruppe });
  const jahre = new Set(logs.filter(l => l && l.date && l.date.slice(5, 7) === '12').map(l => +l.date.slice(0, 4)));
  for (const j of jahre) {
    const e = adventErledigt(logs, j);
    for (const n of FUND_TUEREN) if (e[n]) liste.push({ art: 'advent', datum: e[n], punkte: PUNKTE_ADVENT_FUND, ref: `tuer-${n}` });
    const k = komplettAm(logs, j);
    if (k) liste.push({ art: 'advent', datum: k, punkte: PUNKTE_ADVENT_KOMPLETT, ref: `komplett-${j}` });
  }
  for (const d of glueckstage(logs)) liste.push({ art: 'glueck', datum: d, punkte: 1, ref: d });
  liste.sort((a, b) => a.datum.localeCompare(b.datum) || a.art.localeCompare(b.art));
  return { gesamt: liste.reduce((s, p) => s + p.punkte, 0), liste };
}

/** Frei verfuegbar: verdient minus ausgegeben (nie unter null). */
export const verfuegbar = (gesamt, haben = []) => Math.max(0, gesamt - haben.reduce((s, h) => s + (h.kosten || 1), 0));
