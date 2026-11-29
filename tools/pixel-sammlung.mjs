// Pixelbilder fuer die Sammlungen Saiten und Poster.
//
// Ein Bogen, 24x24 je Bild, in dieser Reihenfolge:
//   0-5   Saiten: hohes e, H, G, D, A, tiefes E (duenn und blank bis dick und umsponnen)
//   6-11  Poster: Garage, Blitz, Totenkopf, Flamme, Arena, Krone
//   12-18 Hantelscheiben von vorn: 1,25 / 2,5 / 5 / 10 / 15 / 20 / 25 kg, Farbe und Groesse wie im Spiel
//
// Gezeichnet wird hier, nicht von Hand im PNG (siehe CLAUDE.md). Die Zahlen
// stehen auch in js/sammlung.js; tools/pixel.mjs bricht ab, wenn sie
// auseinanderlaufen.

export const KANTE = 24;

export const PALETTE = {
  L: 'd5dae0',   // Saite, blank
  D: '8d949c',   // Saite, Umspinnung und Wirbel
  K: '1b1a20',   // Kontur, Schrift
  P: 'efe6cf',   // Papier
  T: 'b9bec5',   // Klebeband
  R: 'd13b2a',
  O: 'ef7d1a',
  Y: 'f2c14e',
  B: '2f6fa3',
  G: '4a8a4b',
  V: '7a3b8c',
  W: 'f3f3f3'
};

const leer = '.'.repeat(KANTE);
const zeile = (text, x0 = 0) => '.'.repeat(x0) + text + '.'.repeat(KANTE - x0 - text.length);
const neu = () => Array(KANTE).fill(leer).map(z => [...z]);

/* ------------------------------- Saiten ------------------------------- */

// Dicke in Pixeln, ob umsponnen, Farbe des Kugelendes: jede Saite sieht anders aus.
const SAITEN = [
  { breite: 1, spinnung: false, kugel: 'R' },
  { breite: 1, spinnung: false, kugel: 'O' },
  { breite: 2, spinnung: false, kugel: 'Y' },
  { breite: 2, spinnung: true,  kugel: 'G' },
  { breite: 3, spinnung: true,  kugel: 'B' },
  { breite: 4, spinnung: true,  kugel: 'V' }
];

function saite(s) {
  const r = neu();
  const setze = (x, y, c) => { r[y][x] = c; };
  // Wirbel oben
  for (let x = 8; x < 16; x++) { setze(x, 1, 'D'); setze(x, 2, 'D'); }
  const x0 = 12 - Math.floor(s.breite / 2);
  for (let y = 3; y <= 16; y++) {
    for (let k = 0; k < s.breite; k++) setze(x0 + k, y, s.spinnung && y % 2 ? 'D' : 'L');
  }
  // Kugelende
  const KUGEL = [[10, 4], [9, 6], [9, 6], [10, 4]];
  KUGEL.forEach(([x, w], i) => { for (let k = 0; k < w; k++) setze(x + k, 17 + i, s.kugel); });
  setze(10, 18, 'Y' === s.kugel ? 'O' : 'Y');   // Glanzpunkt
  return r.map(z => z.join(''));
}

/* ------------------------------- Poster ------------------------------- */

const MOTIVE = {
  garage: [
    '....KKKK....',
    '..KKKKKKKK..',
    '.KKKKKKKKKK.',
    'KKKKKKKKKKKK',
    'K..........K',
    'KBBBBBBBBBBK',
    'K..........K',
    'KBBBBBBBBBBK',
    'K..........K',
    'KBBBBBBBBBBK',
    'K..........K',
    'KBBBBBBBBBBK'
  ],
  blitz: [
    '.......KKK..',
    '......KYYK..',
    '.....KYYK...',
    '....KYYK....',
    '...KYYYYYK..',
    '..KYYYYYK...',
    '.....KYYK...',
    '....KYYK....',
    '...KYYK.....',
    '..KYYK......',
    '..KYK.......',
    '..KK........'
  ],
  schaedel: [
    '...KKKKKK...',
    '..KKKKKKKK..',
    '.KKKKKKKKKK.',
    '.KKKKKKKKKK.',
    '.KPPKKKKPPK.',
    '.KPPKKKKPPK.',
    '.KKKKKKKKKK.',
    '..KKKPPKKK..',
    '..KKKKKKKK..',
    '...KPKPKPK..',
    '...KKKKKKK..',
    '............'
  ],
  flamme: [
    '.....R......',
    '....RR......',
    '....RRR..R..',
    '...RRRO..RR.',
    '..RRROOR.RR.',
    '..RROOYORRR.',
    '.RRROYYYORR.',
    '.RROOYYYOOR.',
    '.RROYYYYYOR.',
    '.RROYYYYYOR.',
    '..ROOYYYOO..',
    '...OOOOOO...'
  ],
  arena: [
    '.O........O.',
    '..O......O..',
    '...OO..OO...',
    '....OOOO....',
    '....OOOO....',
    '...OOOOOO...',
    '..OOOOOOOO..',
    '.OOOOOOOOOO.',
    'KKKKKKKKKKKK',
    'K.K.KK.K.K.K',
    'KKKKKKKKKKKK',
    'KKKKKKKKKKKK'
  ],
  krone: [
    '.Y....Y....Y',
    '.YY..YYY..YY',
    '.YY..YYY..YY',
    '.YYY.YYY.YYY',
    '.YYYYYYYYYYY',
    '.YYRYYYYRYYY',
    '.YYYYYYYYYYY',
    '.YYYYYYYYYYY',
    '.KKKKKKKKKKK',
    '............',
    '............',
    '............'
  ]
};
export const POSTER_IDS = Object.keys(MOTIVE);

function poster(id) {
  const r = neu();
  const setze = (x, y, c) => { if (c !== '.') r[y][x] = c; };
  // Blatt 20x22 mit Kontur, Klebeband an den oberen Ecken
  for (let y = 1; y <= 22; y++) for (let x = 2; x <= 21; x++) {
    setze(x, y, (x === 2 || x === 21 || y === 1 || y === 22) ? 'K' : 'P');
  }
  [[2, 0], [3, 0], [20, 0], [21, 0]].forEach(([x, y]) => setze(x, y, 'T'));
  // Motiv 12x12, mittig
  const m = MOTIVE[id];
  if (m.length !== 12 || m.some(z => z.length !== 12)) throw new Error(`Poster ${id}: Motiv muss 12x12 sein`);
  m.forEach((z, j) => [...z].forEach((c, i) => setze(6 + i, 4 + j, c)));
  // Zeilen fuer den Schriftzug
  for (let x = 6; x < 18; x++) setze(x, 18, 'K');
  for (let x = 8; x < 16; x++) setze(x, 20, 'K');
  return r.map(z => z.join(''));
}

/* ------------------------------ Hantelscheiben ------------------------------ */

// Von klein nach gross, wie SCHEIBEN in js/sammlung.js: Durchmesser in Pixeln und Farbe wie im Spiel.
export const SCHEIBEN_IDS = ['sch1_25', 'sch2_5', 'sch5', 'sch10', 'sch15', 'sch20', 'sch25'];
const SCHEIBEN = [
  { d: 8, c: 'D' }, { d: 10, c: 'O' }, { d: 13, c: 'W' }, { d: 16, c: 'G' }, { d: 18, c: 'Y' }, { d: 20, c: 'B' }, { d: 22, c: 'R' }
];

function scheibe({ d, c }) {
  const r = neu(), mitte = (KANTE - 1) / 2;
  for (let y = 0; y < KANTE; y++) for (let x = 0; x < KANTE; x++) {
    const abstand = Math.hypot(x - mitte, y - mitte);
    if (abstand > d / 2) continue;
    // Scheibe in ihrer Farbe, bei den grossen eine dunkle Rille nach innen, in der Mitte das Loch fuer die Stange
    r[y][x] = abstand <= 1.6 ? 'K' : (d >= 13 && Math.abs(abstand - (d / 2 - 2.5)) < 0.6) ? 'K' : c;
  }
  return r.map(z => z.join(''));
}

export const SAITEN_BILDER = SAITEN.length;
export const POSTER_BILDER = POSTER_IDS.length;
export const SCHEIBEN_BILDER = SCHEIBEN.length;

/** Alle Bilder des Bogens: erst die Saiten, dann die Poster, dann die Scheiben. */
export function sammlungRaster() {
  return [...SAITEN.map(saite), ...POSTER_IDS.map(poster), ...SCHEIBEN.map(scheibe)];
}
