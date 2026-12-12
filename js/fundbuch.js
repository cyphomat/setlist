// Das Fundbuch: alles, was das Training freigeschaltet hat, an einem Ort — das Neueste zuerst.
//
// Hier wird nichts neu entschieden und nichts gespeichert: jede Quelle sagt selbst,
// wann etwas verdient war, das Fundbuch sammelt nur die Daten ein. Poster und
// Hantelscheiben fehlen mit Absicht, sie haengen am Bestwert des Geraets und haben
// keinen Tag.
//
// Reine Funktionen, kein I/O. Namen und Texte setzt app.js.

import { RAENGE, rang, schallplatten, kugelPlatten, kugelRang } from './merch.js';
import { gitarren } from './gitarren.js';
import { plektren } from './plektren.js';
import { saiten } from './sammlung.js';
import { dropsBis, dropStand } from './drops.js';

/** Reihenfolge innerhalb eines Tages: das Grosse zuerst. */
export const ARTEN = ['rang', 'rueckenpatch', 'platte', 'gitarre', 'aufnaeher', 'talent', 'drop', 'gurt', 'saite'];

/**
 * [{ datum, art, ref }], das Neueste zuerst. `ref` ist das Stueck aus der jeweiligen
 * Quelle (mit `id`). Aufnaeher und Rueckenpatches kommen fertig gerechnet herein,
 * die Talente als [{ id, datum, name }].
 */
export function fundbuch(logs = [], { heute = new Date(), fahrten = [], aufnaeher = [], rueckenpatches = [], talente = [], wirkungen = {} } = {}) {
  const funde = [];
  const nimm = (art, ref, datum) => { if (datum) funde.push({ datum, art, ref }); };

  rang(logs, fahrten).freigespielt.forEach((datum, i) => nimm('rang', RAENGE[i], datum));

  for (const a of aufnaeher) nimm('aufnaeher', a, a.verdient);
  for (const p of rueckenpatches) nimm('rueckenpatch', p, p.verdient);

  const platten = [...schallplatten(logs).stufen, ...(kugelRang(logs) ? kugelPlatten(logs).stufen : [])];
  for (const p of platten) nimm('platte', p, p.verdient);

  for (const g of gitarren(logs, fahrten)) nimm('gitarre', g, g.verdient);
  for (const p of plektren(logs, heute)) nimm('gurt', p, p.verdient);
  for (const s of saiten(logs)) nimm('saite', s, s.verdient);
  for (const d of dropsBis(heute)) {
    for (const p of dropStand(d, logs, { wirkungen }).plektren) nimm('drop', p, p.verdient);
  }
  for (const k of talente) nimm('talent', k, k.datum);

  return funde.sort((a, b) => b.datum.localeCompare(a.datum) || ARTEN.indexOf(a.art) - ARTEN.indexOf(b.art));
}

/** Nach Monaten: [{ monat: 'JJJJ-MM', funde }], in der Reihenfolge der Funde. */
export function nachMonaten(funde = []) {
  const out = [];
  for (const f of funde) {
    const monat = f.datum.slice(0, 7);
    if (!out.length || out[out.length - 1].monat !== monat) out.push({ monat, funde: [] });
    out[out.length - 1].funde.push(f);
  }
  return out;
}
