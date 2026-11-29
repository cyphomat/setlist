// Takt halten: ein Minispiel fuer die Satzpause.
//
// Ein Ring pulsiert im Takt, du tippst im Rhythmus. Je naeher am Schlag, desto
// mehr Punkte; wer danebentippt, verliert die Serie. Das Spiel laeuft nur, solange
// die Pause laeuft, und endet mit ihr. Nichts hier geht in den Log: der Bestwert
// gehoert dem Geraet (app.js, localStorage), kein Abgleich, kein Zaehler.
//
// Reine Funktionen, kein I/O, keine Uhr: die Zeit kommt als Argument.

export const BPM = 100;
export const TAKT_MS = Math.round(60000 / BPM);
export const PERFEKT_MS = 60;
export const GUT_MS = 120;
export const PUNKTE = { perfekt: 3, gut: 1, daneben: 0 };

/** Abstand zum naechsten Schlag in ms (negativ: zu frueh), t = Zeit seit Spielbeginn. */
export function abweichung(t, takt = TAKT_MS) {
  let a = ((t % takt) + takt) % takt;
  if (a > takt / 2) a -= takt;
  return a;
}

/** 'perfekt', 'gut' oder 'daneben' fuer eine Abweichung in ms. */
export function urteil(abw) {
  const a = Math.abs(abw);
  return a <= PERFEKT_MS ? 'perfekt' : a <= GUT_MS ? 'gut' : 'daneben';
}

export const neu = () => ({ punkte: 0, serie: 0, besteSerie: 0, perfekt: 0, gut: 0, daneben: 0 });

/**
 * Ein Tipp zur Zeit t. Das Einzaehlen (die erste halbe Taktlaenge) zaehlt nicht:
 * dort gibt es noch keinen Schlag, an dem man sich messen koennte.
 * Gibt { stand, urteil } zurueck; der alte Stand bleibt unveraendert.
 */
export function tipp(stand, t, takt = TAKT_MS) {
  if (t < takt / 2) return { stand, urteil: null };
  const u = urteil(abweichung(t, takt));
  const serie = u === 'daneben' ? 0 : stand.serie + 1;
  return {
    urteil: u,
    stand: {
      ...stand,
      punkte: stand.punkte + PUNKTE[u] + (u === 'daneben' ? 0 : Math.floor(serie / 5)),   // alle 5 in Folge ein Bonuspunkt je Tipp
      serie,
      besteSerie: Math.max(stand.besteSerie, serie),
      [u]: stand[u] + 1
    }
  };
}

/** Ist `punkte` ein neuer Bestwert? (0 ist nie einer.) */
export const istRekord = (punkte, alt) => punkte > 0 && punkte > (Number(alt) || 0);
