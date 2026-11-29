// Riff nachspielen: ein Minispiel fuer die Satzpause und den Merch-Stand.
//
// Sechs Saiten leuchten und klingen in einer Folge auf, du tippst sie nach.
// Jede geschaffte Runde haengt eine Saite an die Folge; ein falscher Tipp
// beendet das Spiel. Gezaehlt wird die laengste Folge, die du ganz richtig
// nachgespielt hast. Nichts hier geht in den Log: der Bestwert gehoert dem
// Geraet (app.js, localStorage), kein Abgleich, kein Zaehler.
//
// Reine Funktionen, kein I/O, keine Uhr. Der Zufall kommt als Argument,
// damit Tests eine feste Folge vorgeben koennen.

export const SAITEN_ZAHL = 6;
export const START_LAENGE = 3;

/** Tonhoehen der sechs leeren Saiten, tief bis hoch (E2 A2 D3 G3 B3 e4). Der verzerrte Klang (gitarrenton.js) traegt durch einen Handylautsprecher. */
export const FREQUENZEN = [82.41, 110.0, 146.83, 196.0, 246.94, 329.63];
export const NAMEN = ['E', 'A', 'D', 'G', 'B', 'e'];

const zieh = zufall => Math.min(SAITEN_ZAHL - 1, Math.floor(zufall() * SAITEN_ZAHL));

/**
 * Ein neues Spiel: die erste Folge steht, `pos` ist die Stelle, die als
 * naechstes getippt wird, `geschafft` die laengste fertig gespielte Folge.
 */
export function neu(zufall = Math.random) {
  return { folge: Array.from({ length: START_LAENGE }, () => zieh(zufall)), pos: 0, geschafft: 0, aus: false };
}

/**
 * Ein Tipp auf eine Saite. Gibt { stand, ereignis } zurueck, der alte Stand
 * bleibt unveraendert:
 *   'richtig'  die Saite stimmt, die Folge ist noch nicht zu Ende
 *   'runde'    die Folge ist geschafft: eine Saite laenger, `pos` wieder 0
 *   'falsch'   Ende des Spiels
 *   null       nach dem Ende oder bei einer ungueltigen Saite: nichts passiert
 */
export function tipp(stand, saite, zufall = Math.random) {
  if (stand.aus || !Number.isInteger(saite) || saite < 0 || saite >= SAITEN_ZAHL) return { stand, ereignis: null };
  if (saite !== stand.folge[stand.pos]) return { stand: { ...stand, aus: true }, ereignis: 'falsch' };
  const pos = stand.pos + 1;
  if (pos < stand.folge.length) return { stand: { ...stand, pos }, ereignis: 'richtig' };
  return {
    stand: { ...stand, folge: [...stand.folge, zieh(zufall)], pos: 0, geschafft: stand.folge.length },
    ereignis: 'runde'
  };
}

/** Wie lange ein Schritt der Vorfuehrung dauert (ms): bei laengeren Folgen etwas schneller. */
export const schrittMs = laenge => Math.max(300, 620 - 20 * laenge);

/** Ist `punkte` ein neuer Bestwert? (0 ist nie einer.) */
export const istRekord = (punkte, alt) => punkte > 0 && punkte > (Number(alt) || 0);
