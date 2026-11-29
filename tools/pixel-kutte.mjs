// Pixelbilder fuer die Kuttenansicht im Merch-Stand: die Weste von vorne und von
// hinten, je 130x150. Je Look (LOOKS in js/kuttenansicht.js) zwei Bilder nebeneinander,
// vorne dann hinten; ein Look ist dieselbe Weste mit anderer Palette.
//
// Nur die Weste selbst: Jeans-Twill, Naht als Treppe, Nieten, vorn das Hemd in der
// Mitte, hinten das Band fuer den Rocker. Aufnaeher und Rueckenpatch kommen als
// eigene Bilder darueber (js/kuttenansicht.js, app.js) — hier ist nichts davon doppelt.
//
// Gezeichnet wird hier, nicht von Hand im PNG (siehe CLAUDE.md). Die Plaetze der
// Aufnaeher stehen in js/kuttenansicht.js und liegen alle auf dem Stoff.

export const B = 130;
export const H = 150;

/** Die Grundpalette (Look "denim"); die anderen Looks ueberschreiben einzelne Farben. */
export const PALETTE = {
  T: '4a6178',   // Jeans, ausgewaschen
  t: '55708a',   // Jeans, Twill
  O: '0b0f14',   // Kontur
  S: 'b4cfe0',   // Naht, hell
  K: '211f26',   // Hemd, vorne in der Mitte
  C: 'e6dfcd',   // Niete
  B: '0e0c09'    // Rockerband
};

const OBEN = 8, UNTEN = 144;

/** Aussenkante links: oben die Armausschnitte, dann gerade runter. */
const aussen = y => {
  if (y < OBEN) return null;
  const k = Math.max(0, 1 - (y - OBEN) / 40);
  let x = 6 + Math.round(16 * k * k);
  if (y > UNTEN - 5) x += 5 - (UNTEN - y);   // Saum: Ecken abgerundet
  return x;
};
/** Innenkante der linken Haelfte vorne: ein V-Ausschnitt, dann gerade. */
const innen = y => y < 40 ? Math.round(44 + (y - OBEN) * 14 / 32) : 58;

const gespiegelt = x => B - 1 - x;

const vorneIn = (x, y) => {
  if (y < OBEN || y > UNTEN) return false;
  const xo = aussen(y), xi = innen(y);
  return (x >= xo && x < xi) || (x > gespiegelt(xi) && x <= gespiegelt(xo));
};
const hintenIn = (x, y) => {
  if (y < OBEN || y > UNTEN) return false;
  const xo = aussen(y);
  if (x < xo || x > gespiegelt(xo)) return false;
  const m = Math.abs(x - (B - 1) / 2), tief = m < 19 ? Math.round(4 * (1 - (m / 19) ** 2)) : 0;
  return y >= OBEN + tief;
};

/** Das Band fuer den Rocker, quer ueber den Ruecken. */
const BAND = { x0: 22, x1: 107, y0: 14, y1: 31 };
const bandIn = (x, y) => {
  if (x < BAND.x0 || x > BAND.x1 || y < BAND.y0 || y > BAND.y1) return false;
  const ex = Math.min(x - BAND.x0, BAND.x1 - x), ey = Math.min(y - BAND.y0, BAND.y1 - y);
  return !(ex < 2 && ey < 2 - ex);   // Ecken abgeschnitten
};

function zeichne(seite) {
  const innenTest = seite === 'vorne' ? vorneIn : hintenIn;
  const raus = (f, x, y, d) => !f(x - d, y) || !f(x + d, y) || !f(x, y - d) || !f(x, y + d);
  const zeilen = [];
  for (let y = 0; y < H; y++) {
    let z = '';
    for (let x = 0; x < B; x++) {
      if (!innenTest(x, y)) {
        // Vorne scheint zwischen den Haelften das Hemd durch.
        const hemd = seite === 'vorne' && y >= OBEN && y <= UNTEN && x >= innen(y) && x <= gespiegelt(innen(y));
        z += hemd ? 'K' : '.';
        continue;
      }
      if (raus(innenTest, x, y, 1)) { z += 'O'; continue; }
      if (raus(innenTest, x, y, 3) && (x + y) % 4 < 2) { z += 'S'; continue; }
      if (seite === 'hinten' && bandIn(x, y)) {
        const rand = !bandIn(x - 1, y) || !bandIn(x + 1, y) || !bandIn(x, y - 1) || !bandIn(x, y + 1);
        const naht = !bandIn(x - 3, y) || !bandIn(x + 3, y) || !bandIn(x, y - 3) || !bandIn(x, y + 3);
        z += rand ? 'O' : naht && (x + y) % 4 < 2 ? 'S' : 'B';
        continue;
      }
      z += ((x + y) >> 1) % 3 === 0 ? 't' : 'T';
    }
    zeilen.push(z);
  }
  if (seite === 'vorne') {
    // Nieten an den Innenkanten, je 2x2
    const g = zeilen.map(z => [...z]);
    for (let y = 52; y < UNTEN - 4; y += 14) {
      const xl = innen(y) - 5, xr = gespiegelt(xl) - 1;
      for (const x0 of [xl, xr]) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) g[y + dy][x0 + dx] = 'C';
    }
    return g.map(z => z.join(''));
  }
  return zeilen;
}

/** Die beiden Raster: [vorne, hinten], je H Zeilen zu B Zeichen. */
export const raster = () => ['vorne', 'hinten'].map(zeichne);

/**
 * Paletten je Look. Reihenfolge und Kennungen wie LOOKS in js/kuttenansicht.js
 * (tools/pixel.mjs bricht ab, wenn sie auseinanderlaufen). Was nicht ueberschrieben
 * wird, bleibt wie im Denim.
 */
export const LOOK_PALETTEN = {
  denim: {},
  dunkel: { T: '26323f', t: '2d3b4a', S: '6f93ad', C: 'c0c6cc' },
  schwarz: { T: '1b1b20', t: '222228', O: '000000', S: '6e6a74', C: 'c0c6cc', K: '2a2830' },
  patina: { T: '4b5a43', t: '566750', S: 'b9c79a' },
  gold: { S: 'd8a24a', C: 'f0c46a' },
  chrom: { T: '39495a', t: '425468', S: 'e8eef4', C: 'ffffff' },
  goldkutte: { T: 'a8862a', t: 'bb9a38', O: '3a2c08', S: 'fff1b8', C: 'ffffff', K: '2a2008' },
  chromkutte: { T: 'a7b0b8', t: 'b6bec5', O: '2b3138', S: 'ffffff', C: 'ffffff', K: '1c2024' }
};

/** Die Palette eines Looks: Grundpalette plus Ueberschreibungen. */
export const paletteFuer = id => {
  if (!LOOK_PALETTEN[id]) throw new Error(`Kutte: Look ${id} hat keine Palette`);
  return { ...PALETTE, ...LOOK_PALETTEN[id] };
};
