// Der Katalog fuer "Bau dein Set": was es zu den fuenf Grunduebungen an
// Varianten und Progressionsmodellen gibt. Reine Daten, kein I/O.
//
// Die Rueckenwerte sind eine Faustregel zum Einordnen, kein Befund und kein
// Rat von Arzt oder Physio: 1 = bleibt mit dem Rumpf unter der Last
// abgestuetzt oder leicht, 2 = fordert den unteren Ruecken mittel, 3 = lange
// Hebel oder schwerer Zug vom Boden. Wer Schmerzen hat, fragt jemanden, der
// ihn untersuchen kann.

/** Die fuenf Grunduebungen — jede ist ein Platz im Programm, den eine Variante besetzt. */
export const SLOTS = ['squat', 'bench', 'row', 'ohp', 'deadlift'];

/**
 * Was eine Variante an Geraeten brauchen kann. Eine Kennung gehoert auch
 * dann hierher, wenn der Geraetekatalog (js/geraete.js) sie noch nicht kennt.
 */
export const GERAETE_BEDARF = [
  'langhantel', 'kurzhantel', 'kettlebell', 'kabelzug', 'rack', 'beinpresse', 'brustrudern', 'hexbar'
];

/**
 * Wovon man ausgeht, wenn kein Ort eingerichtet ist ("alles an"). Die
 * Hex-Bar fehlt mit Absicht: Sie ist selten, und ein Vorschlag, der sie
 * voraussetzt, waere in den meisten Studios keiner.
 */
export const STANDARD_AUSSTATTUNG = [
  'langhantel', 'kurzhantel', 'kettlebell', 'kabelzug', 'rack', 'beinpresse', 'brustrudern'
];

/** Progressionsmodelle, wie sie in config.lifts[id].progression / halten stehen. */
export const MODELLE = [
  { id: 'linear',  progression: null,      halten: 1 },   // jede geschaffte Einheit mehr
  { id: 'halten',  progression: null,      halten: 2 },   // ein Gewicht n Einheiten schaffen
  { id: 'doppelt', progression: 'doppelt', halten: 1 },   // erst Wiederholungen, dann Gewicht
  { id: 'amrap',   progression: 'amrap',   halten: 1 }    // letzter Satz offen
];

/**
 * Die Varianten je Platz. Die Reihenfolge ist die Vorliebe: Wer keinen
 * Grund zum Wechseln hat, bleibt bei der ersten (der Grunduebung).
 *
 *   ersetzt  Platz, den die Variante besetzt (die Grunduebung ersetzt sich selbst)
 *   braucht  Geraete, alle muessen da sein
 *   ruecken  1 bis 3, siehe oben
 *   art      'stange' | 'hantel' (Gewicht je Hand) | 'kabel' | 'kugel' — bestimmt,
 *            ob Stange und Scheiben eine Rolle spielen
 *   anteil   Startgewicht als Anteil des Arbeitsgewichts der Grunduebung.
 *            Ein Vorschlag, den die Tour zeigt und der sich aendern laesst.
 *   schritt, rundung  eigene Schrittgroesse, wo das Geraet sie vorgibt
 *   modell   'doppelt', wo Geraet oder Hantel feine Schritte nicht hergeben
 */
export const VARIANTEN = [
  { id: 'squat',      ersetzt: 'squat',    name: 'Back Squat',            braucht: ['langhantel'],             ruecken: 2, art: 'stange', anteil: 1 },
  { id: 'squat_front', ersetzt: 'squat',   name: 'Front Squat',           braucht: ['langhantel'],             ruecken: 2, art: 'stange', anteil: 0.7 },
  { id: 'squat_goblet', ersetzt: 'squat',  name: 'Goblet Squat',          braucht: ['kurzhantel'],             ruecken: 1, art: 'hantel', anteil: 0.3, schritt: 2, rundung: 2, modell: 'doppelt' },
  { id: 'squat_presse', ersetzt: 'squat',  name: 'Beinpresse',            braucht: ['beinpresse'],             ruecken: 1, art: 'kabel',  anteil: 1.5, schritt: 5, rundung: 5, modell: 'doppelt' },

  { id: 'bench',      ersetzt: 'bench',    name: 'Bench Press',           braucht: ['langhantel'],             ruecken: 1, art: 'stange', anteil: 1 },
  { id: 'bench_kh',   ersetzt: 'bench',    name: 'Kurzhantel-Bankdrücken', braucht: ['kurzhantel'],            ruecken: 1, art: 'hantel', anteil: 0.4, schritt: 2, rundung: 2, modell: 'doppelt' },

  { id: 'row',        ersetzt: 'row',      name: 'Barbell Row',           braucht: ['langhantel'],             ruecken: 3, art: 'stange', anteil: 1 },
  { id: 'row_brust',  ersetzt: 'row',      name: 'Brustgestütztes Rudern', braucht: ['brustrudern'],           ruecken: 1, art: 'kabel',  anteil: 0.9, schritt: 5, rundung: 5, modell: 'doppelt' },
  { id: 'row_kabel',  ersetzt: 'row',      name: 'Kabelrudern sitzend',   braucht: ['kabelzug'],               ruecken: 1, art: 'kabel',  anteil: 0.8, schritt: 2.5, rundung: 2.5, modell: 'doppelt' },
  { id: 'row_einarm', ersetzt: 'row',      name: 'Einarm-Rudern, abgestützt', braucht: ['kurzhantel'],         ruecken: 1, art: 'hantel', anteil: 0.4, schritt: 2, rundung: 2, modell: 'doppelt' },

  { id: 'ohp',        ersetzt: 'ohp',      name: 'Strict Press',          braucht: ['langhantel'],             ruecken: 2, art: 'stange', anteil: 1 },
  { id: 'ohp_kh',     ersetzt: 'ohp',      name: 'Kurzhantel-Schulterdrücken, sitzend', braucht: ['kurzhantel'], ruecken: 1, art: 'hantel', anteil: 0.4, schritt: 2, rundung: 2, modell: 'doppelt' },
  { id: 'ohp_landmine', ersetzt: 'ohp',    name: 'Landmine Press',        braucht: ['langhantel'],             ruecken: 1, art: 'stange', anteil: 0.6 },

  { id: 'deadlift',   ersetzt: 'deadlift', name: 'Deadlift',              braucht: ['langhantel'],             ruecken: 3, art: 'stange', anteil: 1 },
  { id: 'deadlift_hex', ersetzt: 'deadlift', name: 'Hex-Bar-Kreuzheben',  braucht: ['hexbar'],                 ruecken: 2, art: 'stange', anteil: 0.95 },
  { id: 'deadlift_rack', ersetzt: 'deadlift', name: 'Rack Pull',          braucht: ['langhantel', 'rack'],     ruecken: 2, art: 'stange', anteil: 0.9 },
  { id: 'deadlift_rdl', ersetzt: 'deadlift', name: 'Rumänisches Kreuzheben, Kurzhanteln', braucht: ['kurzhantel'], ruecken: 2, art: 'hantel', anteil: 0.35, schritt: 2, rundung: 2, modell: 'doppelt' },
  { id: 'deadlift_kb', ersetzt: 'deadlift', name: 'Kettlebell-Kreuzheben', braucht: ['kettlebell'],            ruecken: 1, art: 'kugel',  anteil: 0.3, schritt: 4, rundung: 4, modell: 'doppelt' }
];

export const variantenFuer = slot => VARIANTEN.filter(v => v.ersetzt === slot);
export const variante = id => VARIANTEN.find(v => v.id === id) || null;
