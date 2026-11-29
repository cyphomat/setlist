// Sieben Riffe als Daten: Melodien fuer die Belohnung im Riff-Spiel.
//
// Eine Note ist [Bund, Laenge in Schlaegen] auf der tiefen E-Saite, die Laenge in
// Vierteln. Bund 0 ist E2 (82,41 Hz). Gespielt wird mit dem Klang aus
// gitarrenton.js; hier steht nur, was gespielt wird. Die Riffe sind eigene
// Uebungen im Stil von Power-Chord-Riffs, keine Nachbildung bestehender Stuecke.
//
// Reine Daten und Rechnung, kein I/O. Die Pruefung steht in tests/riffs.test.js.

export const E_HZ = 82.41;

export const RIFFS = [
  { n: 'Erste Wiederholung', bpm: 160, s: [[0, 1], [0, .5], [0, .5], [3, 1], [0, .5], [0, .5], [5, 1], [3, .5], [0, .5], [6, 1], [5, 1], [0, .5], [0, .5], [3, .5], [5, .5], [7, 2]] },
  { n: 'Satzpause Thrash', bpm: 190, s: [[0, .5], [0, .5], [0, .5], [0, .5], [1, 1], [0, .5], [0, .5], [0, .5], [0, .5], [3, 1], [0, .5], [0, .5], [5, .5], [3, .5], [1, .5], [0, .5], [7, 2]] },
  { n: 'Deload Doom', bpm: 84, s: [[0, 2], [3, 1], [5, 1], [0, 2], [6, 2], [5, 1], [3, 1], [0, 3]] },
  { n: 'Beinetag Blues', bpm: 140, s: [[0, .5], [0, .5], [12, 1], [0, .5], [0, .5], [10, 1], [0, .5], [0, .5], [7, 1], [5, 1], [3, 1], [0, 2]] },
  { n: 'Hydra-Sprint', bpm: 172, s: [[0, .5], [0, .5], [12, .5], [0, .5], [0, .5], [10, .5], [0, .5], [0, .5], [8, .5], [0, .5], [0, .5], [7, .5], [0, .5], [0, .5], [6, .5], [5, .5], [0, .5], [0, .5], [12, .5], [0, .5], [0, .5], [10, .5], [0, .5], [0, .5], [8, 1], [7, 1], [6, 2]] },
  { n: 'Pump Inferno', bpm: 180, s: [[0, .25], [0, .25], [0, .5], [1, .5], [0, .25], [0, .25], [0, .5], [3, .5], [0, .25], [0, .25], [0, .5], [4, .5], [3, .5], [1, .5], [0, .25], [0, .25], [0, .5], [1, .5], [0, .25], [0, .25], [0, .5], [6, 1], [5, .5], [4, .5], [3, 1], [0, 2]] },
  { n: 'Kriechgang', bpm: 150, s: [[0, .5], [0, .5], [2, .5], [0, .5], [3, .5], [0, .5], [4, .5], [0, .5], [5, .5], [0, .5], [6, .5], [0, .5], [7, 1], [6, .5], [5, .5], [7, 1], [6, .5], [5, .5], [0, 2]] }
];

/** Tonhoehe eines Bundes auf der tiefen E-Saite in Hz. */
export const frequenz = bund => E_HZ * Math.pow(2, bund / 12);

/** Wie lange ein Riff dauert, ohne den Nachklang des Schlussakkords, in Sekunden. */
export const dauer = riff => riff.s.reduce((a, [, laenge]) => a + laenge, 0) * 60 / riff.bpm;

/** Das Riff zu einem Bestwert: derselbe Wert gibt auf jedem Geraet dasselbe Riff, ohne Zufall. */
export const riffFuer = punkte => RIFFS[Math.max(0, Math.floor(Number(punkte) || 0)) % RIFFS.length];
