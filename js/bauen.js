// "Bau dein Set": aus ein paar Antworten ein Vorschlag je Uebung.
//
// Reine Funktionen, kein I/O. Der Vorschlag ist deterministisch, damit man
// ihn testen kann und die Tour dasselbe sagt wie beim letzten Mal. Er
// schreibt nichts: Erst `wendeVorschlagAn` baut daraus eine neue Config, und
// geschrieben wird woanders. Die Begruendungen sind Kennungen, keine Saetze —
// die Formulierung gehoert in die Sprachschicht.

import { SLOTS, STANDARD_AUSSTATTUNG, variantenFuer, variante } from './katalog.js';
import { roundTo, ymd } from './program.js';
import * as G from './geraete.js';

/** Wie viel Rueckenbelastung die Antwort zulaesst (siehe katalog.js). */
export const RUECKEN = { gut: 3, zwickt: 2, schonen: 1 };
export const TEMPOS = ['zuegig', 'ruhig', 'sehr-ruhig'];

/** Wie die Einrichtung die Uebungen anlegt — davon geht der Vorschlag aus. */
const GRUND = {
  squat:    { sets: 5, reps: 5, increment: 2.5 },
  bench:    { sets: 5, reps: 5, increment: 2.5 },
  row:      { sets: 5, reps: 5, increment: 2.5 },
  ohp:      { sets: 5, reps: 5, increment: 2.5 },
  deadlift: { sets: 1, reps: 5, increment: 5.0 }
};

/** Eine Variante ist machbar, wenn alle ihre Geraete da sind. `null` heisst: nichts eingerichtet. */
export function machbar(v, geraete) {
  const da = Array.isArray(geraete) ? geraete : STANDARD_AUSSTATTUNG;
  return v.braucht.every(g => da.includes(g));
}

/**
 * Welche Variante besetzt den Platz? Die erste in der Vorliebe, die
 * machbar ist und zur Rueckenantwort passt. Gibt es keine, bleibt die
 * mit der geringsten Belastung unter den machbaren.
 */
export function waehleVariante(slot, ruecken, geraete) {
  const grenze = RUECKEN[ruecken] || RUECKEN.gut;
  const alle = variantenFuer(slot);
  const machbare = alle.filter(v => machbar(v, geraete));
  if (!machbare.length) return { variante: null, gruende: ['nichtsMachbar'] };

  const passend = machbare.filter(v => v.ruecken <= grenze);
  const wahl = passend[0] || [...machbare].sort((a, b) => a.ruecken - b.ruecken)[0];

  const gruende = [];
  const grund = alle.find(v => v.id === slot);
  if (wahl.id === slot) gruende.push('bleibt');
  else if (grund && !machbar(grund, geraete) && grund.ruecken <= grenze) gruende.push('geraeteFehlen');
  else gruende.push('ruecken');
  if (wahl.ruecken > grenze) gruende.push('ueberGrenze');
  return { variante: wahl, gruende };
}

/** Modell, Schritt und Satzschema fuer eine Variante bei einem Tempo. */
export function plane(slot, v, tempo) {
  const g = GRUND[slot];
  const p = {
    modell: 'linear', increment: g.increment, rounding: null, halten: 1,
    sets: g.sets, reps: g.reps, repsMax: null
  };

  if (v.schritt) { p.increment = v.schritt; p.rounding = v.rundung || null; }

  if (v.modell === 'doppelt') {
    // Hantel, Kabel und Kugel geben kleine Schritte nicht her: Fortschritt
    // ueber Wiederholungen, Gewicht erst an der Obergrenze.
    Object.assign(p, { modell: 'doppelt', sets: 3, reps: 8, repsMax: 12 });
    return p;
  }

  const ruhig = tempo === 'ruhig', sehr = tempo === 'sehr-ruhig';
  if (!ruhig && !sehr) return p;

  if (slot === 'bench' || slot === 'ohp') {
    p.increment = 1.25; p.rounding = 1.25;
    if (sehr) Object.assign(p, { modell: 'doppelt', sets: 3, reps: 8, repsMax: 12 });
    else p.halten = 2;
  } else if (slot === 'squat') {
    if (sehr) Object.assign(p, { modell: 'doppelt', sets: 3, reps: 8, repsMax: 12 });
    else p.halten = 2;
  } else if (slot === 'row') {
    Object.assign(p, { modell: 'doppelt', sets: 3, reps: 8, repsMax: 12 });
  } else if (slot === 'deadlift') {
    p.increment = 2.5;
    p.halten = sehr ? 3 : 2;
  }
  return p;
}

/** Fortschrittsmodelle, die man je Platz von Hand waehlen kann. */
export const EIGENE_MODELLE = ['linear', 'halten', 'doppelt'];

/** Eine eigene Modellwahl auf eine geplante Zeile legen. */
function ueberschreibeModell(p, slot, modell) {
  const g = GRUND[slot];
  if (modell === 'doppelt') return Object.assign(p, { modell: 'doppelt', halten: 1, sets: 3, reps: 8, repsMax: 12 });
  Object.assign(p, { modell: 'linear', halten: modell === 'halten' ? 2 : 1, sets: g.sets, reps: g.reps, repsMax: null });
  return p;
}

/**
 * Der Vorschlag: je Platz eine Zeile.
 * antworten: { ruecken: 'gut'|'zwickt'|'schonen', tempo: 'zuegig'|'ruhig'|'sehr-ruhig', geraete: [..]|null,
 *              eigene: { <platz>: { variante, modell } } }
 * `eigene` sind die Aenderungen, die jemand an einer Zeile vorgenommen hat;
 * sie schlagen den Vorschlag, solange die Variante machbar ist.
 */
export function schlageVor(antworten, slots = SLOTS) {
  const a = antworten || {};
  const tempo = TEMPOS.includes(a.tempo) ? a.tempo : 'zuegig';
  const ruecken = RUECKEN[a.ruecken] ? a.ruecken : 'gut';
  const out = [];
  for (const slot of slots) {
    let { variante: v, gruende } = waehleVariante(slot, ruecken, a.geraete);
    const eigen = (a.eigene && a.eigene[slot]) || {};
    const gewuenscht = eigen.variante && variantenFuer(slot).find(x => x.id === eigen.variante);
    if (gewuenscht && machbar(gewuenscht, a.geraete)) { v = gewuenscht; gruende = ['eigen']; }
    if (!v) { out.push({ slot, variante: null, gruende }); continue; }
    const p = { slot, variante: v.id, name: v.name, art: v.art, anteil: v.anteil, ...plane(slot, v, tempo), gruende };
    if (EIGENE_MODELLE.includes(eigen.modell)) { ueberschreibeModell(p, slot, eigen.modell); if (!gruende.includes('eigen')) gruende.push('eigen'); }
    out.push(p);
  }
  return out;
}

/**
 * Welche Geraete gelten fuer die Tour? Ist gar kein Ort eingerichtet, gibt
 * es nichts zu filtern ("alles an" ohne die seltene Hex-Bar), also `null`.
 * Sonst zaehlt, was am gewaehlten Ort steht.
 */
export function geraeteFuerTour(config, gymId) {
  return G.gyms(config).length ? G.aktiveGeraete(config, gymId) : null;
}

/**
 * Wo ein Vorschlag nicht aufgeht: je Platz die Orte, an denen die gewaehlte
 * Variante nicht machbar ist. Leere Liste, wenn ueberall alles da ist.
 */
export function fehltAnderswo(config, vorschlag, gymId) {
  const orte = G.gyms(config).filter(o => o.id !== gymId);
  const out = [];
  for (const p of vorschlag) {
    const v = p.variante && variante(p.variante);
    if (!v) continue;
    const fehlt = orte.filter(o => !machbar(v, o.geraete)).map(o => o.name);
    if (fehlt.length) out.push({ slot: p.slot, variante: p.variante, orte: fehlt });
  }
  return out;
}

/** Die Vorlagen — Abkuerzungen fuer ein paar Antworten. */
export const VORLAGEN = [
  { id: 'klassisch',         antworten: { ruecken: 'gut',     tempo: 'zuegig', geraete: null } },
  { id: 'schonend',          antworten: { ruecken: 'gut',     tempo: 'ruhig',  geraete: null } },
  { id: 'rueckenfreundlich', antworten: { ruecken: 'zwickt',  tempo: 'ruhig',  geraete: null } }
];

const kopie = x => JSON.parse(JSON.stringify(x));

/**
 * Den Vorschlag in eine neue Config schreiben; das Original bleibt stehen.
 *
 *   aktuell  Arbeitsgewichte je Lift (aus dem Zustand), damit eine Variante
 *            mit einem Anteil davon startet. Fehlt eins, gilt `start`.
 *
 * Gibt { config, tausch, gewichte } zurueck. `tausch` sagt, welche Variante
 * welchen Platz besetzt (die Grunduebung steht fuer "kein Tausch"), und
 * `gewichte` die Startgewichte der Varianten. Beides gehoert in den Zustand,
 * nicht in die Config, und wird vom Aufrufer als Anpassung ins Log geschrieben.
 */
export function wendeVorschlagAn(config, vorschlag, aktuell = {}) {
  const neu = kopie(config);
  const tausch = {}, gewichte = {};

  for (const p of vorschlag) {
    const grund = neu.lifts[p.slot];
    if (!p.variante || !grund) continue;
    const v = variante(p.variante);
    const ziel = p.variante;

    if (ziel !== p.slot) {
      const basis = aktuell[p.slot] > 0 ? aktuell[p.slot] : grund.start;
      const rnd = v.rundung || neu.rounding;
      neu.lifts[ziel] = {
        name: v.name, increment: p.increment, start: Math.max(rnd, roundTo(basis * v.anteil, rnd)),
        ersetzt: p.slot, art: v.art
      };
      gewichte[ziel] = neu.lifts[ziel].start;
    }
    tausch[p.slot] = ziel;

    const l = neu.lifts[ziel];
    l.increment = p.increment;
    for (const k of ['rounding', 'halten', 'progression']) delete l[k];
    if (p.rounding) l.rounding = p.rounding;
    if (p.halten > 1) l.halten = p.halten;
    if (p.modell === 'doppelt') l.progression = 'doppelt';

    for (const slots of Object.values(neu.workouts || {})) {
      for (const slot of slots) {
        if (slot.lift !== p.slot) continue;
        slot.sets = p.sets; slot.reps = p.reps;
        if (p.repsMax) slot.repsMax = p.repsMax; else delete slot.repsMax;
      }
    }
  }
  return { config: neu, tausch, gewichte };
}

/** Der Log-Eintrag, der Tausch und Startgewichte in den Zustand schreibt. */
export function tauschAnpassung(tausch, gewichte = {}, heute = new Date()) {
  return {
    date: ymd(heute),
    type: 'anpassung',
    grund: 'tausch',
    finished: heute.toISOString(),
    tausch: { ...tausch },
    gewichte: { ...gewichte }
  };
}

/** Was in der Config eines Platzes wirksam steht — fuer den Vergleich mit einer Vorlage. */
function wirksam(config, slot) {
  const l = config.lifts && config.lifts[slot];
  if (!l) return null;
  const eintrag = Object.values(config.workouts || {}).flat().find(s => s.lift === slot);
  if (!eintrag) return null;
  return {
    increment: l.increment, rounding: l.rounding || config.rounding, halten: l.halten || 1,
    progression: l.progression || null,
    sets: eintrag.sets, reps: eintrag.reps, repsMax: eintrag.repsMax || null
  };
}

/**
 * Welche Vorlage steht in dieser Config? `null`, wenn keine passt. Erkannt
 * werden nur Vorlagen, die alle Grunduebungen behalten — ob eine Variante
 * den Platz besetzt, steht nicht in der Config, sondern im Zustand.
 */
export function istVorlage(config) {
  if (!config || !config.lifts) return null;
  for (const vl of VORLAGEN) {
    const vs = schlageVor(vl.antworten);
    if (vs.some(p => p.variante !== p.slot)) continue;
    const ok = vs.every(p => {
      const ist = wirksam(config, p.slot);
      if (!ist) return true;           // Uebung nicht im Programm: egal
      const soll = {
        increment: p.increment, rounding: p.rounding || config.rounding, halten: p.halten,
        progression: p.modell === 'doppelt' ? 'doppelt' : null,
        sets: p.sets, reps: p.reps, repsMax: p.repsMax
      };
      return Object.keys(soll).every(k => ist[k] === soll[k]);
    });
    if (ok) return vl.id;
  }
  return null;
}
