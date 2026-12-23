// Baut alle Pixel-Grafiken von Setlist.
//
//   node tools/pixel.mjs            baut alles neu
//   node tools/pixel.mjs --pruefe   prueft nur, ob die Bilder zu den Quellen
//                                   passen (Exit 1 sonst) — laeuft in der Action
//
// Quelle sind die Pixelbilder in tools/pixel/ und die Zeichnungen hier —
// eigene Pixel-Art, keine fremden Grafiken. Daraus entstehen:
//   assets/pixel/aufnaeher.png  je 24×24, Reihenfolge wie M.BILDER
//   assets/pixel/raenge.png     je 96×48, Reihenfolge wie M.RAENGE
//   assets/pixel/boss.png, shirts.png, embleme.png, platten.png
//   assets/pixel/lagerfeuer.png Tagesgegner (2 × 24×24) und Roadie (3 × 16×18), Quelle tools/pixel-lagerfeuer.mjs
//   assets/pixel/figuren.png    je 76×82, Reihenfolge wie FIGUREN in js/kurs.js (Winkel in tools/pixel-figur.mjs)
//   assets/pixel/anlaesse.png   je Motiv zwei Bilder 15×15, Reihenfolge wie MOTIVE in js/anlaesse.js
//   assets/pixel/advent.png     24 Tuerchen-Motive 15×15 nebeneinander (Quelle tools/pixel-advent.mjs, Zahl wie TUEREN in js/advent.js)
//   assets/pixel/kutte.png      Weste je Look vorne und hinten 130×150 (Quelle tools/pixel-kutte.mjs, Looks wie LOOKS in js/kuttenansicht.js)
//   assets/pixel/backpatches.png sechs Rueckenpatches 48×48 (Quelle tools/pixel-backpatches.mjs, Reihenfolge wie BACKPATCHES in js/backpatches.js)
//   assets/pixel/curls.png      fuenf Maehnen und zwei Flammen 24×24 (Quelle tools/pixel-curls.mjs, Zahlen wie in js/curls.js)
//   assets/pixel/logo.png       der Schriftzug fuer die Kopfzeile
//   icons/icon-*.png            das App-Icon, ganzzahlig vergroessert
//   assets/readme/*.png         Banner, Streifen und Icons fuers README
//
// Ein Aufnaeher ist Rahmen plus Symbol. Die Rahmenform zeigt die Kategorie
// (Buehne rund, Kraft Raute, Rad eckig, Comeback Wappen, Serie Stern), das
// Symbol kommt aus einem der Quellbilder und wird auf den Rahmen der
// Kategorie umgesetzt und umgefaerbt. Zwei Symbole gibt es nur hier
// (Klimmzug, Treppe); sie stehen unten als Zeichenraster.
//
// Kein Paket, keine Abhaengigkeit: PNG lesen und schreiben mit node:zlib.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { inflateSync, deflateSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BILDER, RAENGE, ADJ, NOMEN, PLATTEN, KUGEL_PLATTEN } from '../js/merch.js';
import { GITARREN as GITARREN_LISTE } from '../js/gitarren.js';
import { GITARREN as GITARREN_SPEC, gitarrenBilder } from './pixel-gitarren.mjs';
import { MOTIVE as ANLASS_MOTIVE, MOTIV_KANTE } from '../js/anlaesse.js';
import { KANTE as ADV_KANTE, ANZAHL as ADV_ANZAHL, PALETTE as ADV_FARBEN, RASTER as ADV_RASTER } from './pixel-advent.mjs';
import { TUEREN as ADV_TUEREN } from '../js/advent.js';
import { KANTE as ANLASS_KANTE, PALETTE as ANLASS_FARBEN, motivRaster } from './pixel-anlaesse.mjs';
import { FIGUREN } from '../js/kurs.js';
import { BILDER_SAITEN as SM_SAITEN, BILDER_POSTER as SM_POSTER, BILDER_SCHEIBEN as SM_SCHEIBEN, BILD_KANTE as SM_KANTE, POSTER as SM_POSTER_LISTE, SCHEIBEN as SM_SCHEIBEN_LISTE } from '../js/sammlung.js';
import { KANTE as SM_PX_KANTE, PALETTE as SM_FARBEN, SAITEN_BILDER as SM_PX_SAITEN, POSTER_BILDER as SM_PX_POSTER, SCHEIBEN_BILDER as SM_PX_SCHEIBEN, SCHEIBEN_IDS as SM_PX_SCHEIBEN_IDS, POSTER_IDS as SM_PX_IDS, sammlungRaster } from './pixel-sammlung.mjs';
import { B as KT_B, H as KT_H, LOOK_PALETTEN as KT_LOOKS, paletteFuer as ktPalette, raster as ktRaster } from './pixel-kutte.mjs';
import { LOOKS as KT_LOOK_IDS } from '../js/kuttenansicht.js';
import { BACKPATCHES } from '../js/backpatches.js';
import { KANTE as BP_KANTE, BILDER as BP_BILDER, raster as bpRaster, palette as bpPalette } from './pixel-backpatches.mjs';
import { MAEHNE_BILDER as CU_MAEHNE, FEUERZEUG_BILDER as CU_FEUERZEUG, BILD_KANTE as CU_KANTE } from '../js/curls.js';
import { KANTE as CU_PX_KANTE, PALETTE as CU_FARBEN, MAEHNE_BILDER as CU_PX_MAEHNE, FEUERZEUG_BILDER as CU_PX_FEUERZEUG, curlsRaster } from './pixel-curls.mjs';
import { HINGE, GETUP, SWING2, SWING1, GOBLET, PRESS, figurBilder, FIGUR_B, FIGUR_H } from './pixel-figur.mjs';
import { KANTE as LF_KANTE, FIGUR_B as LF_FIGUR_B, FIGUR_H as LF_FIGUR_H, BOGEN_B as LF_B, BOGEN_H as LF_H, GEGNER_FARBE, FIGUR_FARBE, GEGNER_LEBENDIG, GEGNER_BESIEGT, FIGUR_STEHT, FIGUR_JUBEL, FIGUR_SITZT } from './pixel-lagerfeuer.mjs';
import { feld as feuerFeld, schritt as feuerSchritt, PALETTE as FEUER } from '../js/feuer.js';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const QUELLE = join(WURZEL, 'tools', 'pixel');

/* ---------------- PNG (nur 8 Bit RGBA, wie die Quellen) ---------------- */

function lies(datei) {
  const b = readFileSync(datei);
  let pos = 8, w = 0, h = 0;
  const idat = [];
  while (pos < b.length) {
    const len = b.readUInt32BE(pos), typ = b.toString('ascii', pos + 4, pos + 8);
    const d = b.subarray(pos + 8, pos + 8 + len);
    if (typ === 'IHDR') {
      w = d.readUInt32BE(0); h = d.readUInt32BE(4);
      if (d[8] !== 8 || d[9] !== 6) throw new Error(`${datei}: nur 8-Bit-RGBA`);
    }
    if (typ === 'IDAT') idat.push(d);
    pos += 12 + len;
  }
  const roh = inflateSync(Buffer.concat(idat));
  const px = new Uint8Array(w * h * 4), zeile = w * 4;
  for (let y = 0; y < h; y++) {
    const f = roh[y * (zeile + 1)], quelle = roh.subarray(y * (zeile + 1) + 1, (y + 1) * (zeile + 1));
    for (let x = 0; x < zeile; x++) {
      const a = x >= 4 ? px[y * zeile + x - 4] : 0;
      const o = y > 0 ? px[(y - 1) * zeile + x] : 0;
      const ao = x >= 4 && y > 0 ? px[(y - 1) * zeile + x - 4] : 0;
      const pa = Math.abs(o - ao), pb = Math.abs(a - ao), pc = Math.abs(a + o - 2 * ao);
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? o : ao;
      const v = quelle[x];
      px[y * zeile + x] = (f === 0 ? v : f === 1 ? v + a : f === 2 ? v + o : f === 3 ? v + ((a + o) >> 1) : v + paeth) & 255;
    }
  }
  return { w, h, px };
}

const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = buf => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function stueck(typ, daten) {
  const kopf = Buffer.alloc(8); kopf.writeUInt32BE(daten.length, 0); kopf.write(typ, 4, 'ascii');
  const pruef = Buffer.alloc(4); pruef.writeUInt32BE(crc32(Buffer.concat([Buffer.from(typ, 'ascii'), daten])), 0);
  return Buffer.concat([kopf, daten, pruef]);
}
function kodiere({ w, h, px }) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const roh = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) Buffer.from(px.buffer, px.byteOffset + y * w * 4, w * 4).copy(roh, y * (w * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), stueck('IHDR', ihdr),
    stueck('IDAT', deflateSync(roh, { level: 9 })), stueck('IEND', Buffer.alloc(0))]);
}

/* ---------------- Bildhilfen ---------------- */

const leer = (w, h) => ({ w, h, px: new Uint8Array(w * h * 4) });
const farbe = (b, x, y) => { const i = (y * b.w + x) * 4; return b.px.slice(i, i + 4); };
const setze = (b, x, y, c) => { if (x < 0 || y < 0 || x >= b.w || y >= b.h) return; b.px.set(c, (y * b.w + x) * 4); };
const hex = c => [...c.slice(0, 3)].map(v => v.toString(16).padStart(2, '0')).join('');
const rgba = h => Uint8Array.from([parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 255]);
const kopie = b => ({ w: b.w, h: b.h, px: b.px.slice() });
function klebe(ziel, quelle, dx, dy, ausschnitt = { x: 0, y: 0, w: quelle.w, h: quelle.h }) {
  for (let y = 0; y < ausschnitt.h; y++) for (let x = 0; x < ausschnitt.w; x++) {
    const c = farbe(quelle, ausschnitt.x + x, ausschnitt.y + y);
    if (c[3] > 0) setze(ziel, dx + x, dy + y, c);
  }
}

/**
 * Ein Aufnaeher in Rahmen und Symbol zerlegen. Innen ist, was mindestens
 * drei Pixel vom Rand entfernt liegt — dort sitzen Naht und Kontur nie.
 * Die haeufigste Farbe innen ist der Grund, alles andere innen das Symbol.
 */
function zerlege(b) {
  const abstand = new Int32Array(b.w * b.h).fill(99);
  const warte = [];
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    if (farbe(b, x, y)[3] < 128) { abstand[y * b.w + x] = 0; warte.push([x, y]); }
  }
  for (let y = -1; y <= b.h; y++) for (let x = -1; x <= b.w; x++) {
    if (x < 0 || y < 0 || x >= b.w || y >= b.h) for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (nx >= 0 && ny >= 0 && nx < b.w && ny < b.h && abstand[ny * b.w + nx] > 1) { abstand[ny * b.w + nx] = 1; warte.push([nx, ny]); }
    }
  }
  while (warte.length) {
    const [x, y] = warte.shift();
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1], [x + 1, y + 1], [x - 1, y - 1], [x + 1, y - 1], [x - 1, y + 1]]) {
      if (nx < 0 || ny < 0 || nx >= b.w || ny >= b.h) continue;
      const d = abstand[y * b.w + x] + 1;
      if (d < abstand[ny * b.w + nx]) { abstand[ny * b.w + nx] = d; warte.push([nx, ny]); }
    }
  }
  const innen = (x, y) => abstand[y * b.w + x] >= 3;
  const zaehl = {};
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (innen(x, y)) { const k = hex(farbe(b, x, y)); zaehl[k] = (zaehl[k] || 0) + 1; }
  const grund = Object.entries(zaehl).sort((a, z) => z[1] - a[1])[0][0];
  const symbol = [], rahmen = kopie(b);
  let sx = 0, sy = 0, n = 0;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    if (!innen(x, y)) continue;
    sx += x; sy += y; n++;
    const c = farbe(b, x, y);
    if (hex(c) !== grund) { symbol.push({ x, y, f: hex(c) }); setze(rahmen, x, y, rgba(grund)); }
  }
  const anteile = {};
  for (const p of symbol) anteile[p.f] = (anteile[p.f] || 0) + 1;
  const farben = Object.entries(anteile).sort((a, z) => z[1] - a[1]).map(([f]) => f);
  return { rahmen, symbol, farben, grund, innen, mitte: { x: sx / n, y: sy / n } };
}

/* ---------------- Rahmen je Kategorie ---------------- */

const zerlegt = name => zerlege(lies(join(QUELLE, 'aufnaeher', `${name}.png`)));
/**
 * Achteck fuer die Kraft, in den Farben der Raute aus "eisen": Kontur,
 * darin eine Naht im Wechsel Orange/Grund, innen der Grund. Die Raute
 * selbst laesst oben und unten zu wenig Platz fuer eine Figur mit Hantel.
 */
function achteck() {
  const vorbild = zerlegt('eisen');
  const kontur = rgba('0a0a0a'), grund = rgba(vorbild.grund), naht = rgba('e04a1f');
  const b = leer(24, 24);
  const drin = (x, y) => { const dx = Math.abs(x - 11.5), dy = Math.abs(y - 11.5); return dx <= 11.5 && dy <= 11.5 && dx + dy <= 17; };
  const rand = (x, y, d) => { for (let i = -d; i <= d; i++) for (let j = -d; j <= d; j++) if (!drin(x + i, y + j)) return true; return false; };
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    if (!drin(x, y)) continue;
    setze(b, x, y, rand(x, y, 1) ? kontur : rand(x, y, 2) ? ((x + y) % 2 ? naht : grund) : grund);
  }
  // Ohne eigenes Symbol: die Symbolfarben kommen von der Raute
  // Figur hell wie die Raute, Stange und Scheiben in der Nahtfarbe — so zaehlt man sie
  return { ...zerlege(b), farben: [vorbild.farben[0], 'e04a1f'] };
}

const RAHMEN = {
  // rund, Navy mit Goldnaht; Akzent im Symbol ist das Gold der Naht
  buehne: (r => ({ ...r, farben: [r.farben[0], 'd8b44a'] }))(zerlegt('serie4')),
  kraft: achteck(),               // Achteck, Schwarz mit Orange
  rad: zerlegt('anker'),          // eckig, Gruen
  comeback: zerlegt('lehrmeister'), // Wappen, Weinrot
  serie: zerlegt('legende'),      // Stern, Gold
  tour: zerlegt('tourkomplett')   // Rechteck, Lila: Monats-Tour und Soundcheck
};

/* Eigene Zeichnungen, je hoechstens 13 breit. H = Hauptfarbe, A = Akzent. */
const EIGENE = {
  kr1: [                  // Kugel-Rang 1 Eisenkind: der erste Funke
    '.....A.....',
    '.....A.....',
    '..A..H..A..',
    '...AHHHA...',
    'AAAHHHHHAAA',
    '...AHHHA...',
    '..A..H..A..',
    '.....A.....',
    '.....A.....'
  ],
  kr2: [                  // Kugel-Rang 2 Lehrling: der Hammer
    '.HHHHHHHHH.',
    'HHHHHHHHHHH',
    'HHHHHHHHHHH',
    '.....A.....',
    '.....A.....',
    '.....A.....',
    '.....A.....',
    '.....A.....'
  ],
  kr3: [                  // Kugel-Rang 3 Schmied: der Amboss
    'HHHHHHHHHHHH.',
    '.HHHHHHHHH...',
    '..HHHHHH.....',
    '...HHHH......',
    '...HHHH......',
    '..AAAAAA.....',
    '.AAAAAAAA....'
  ],
  kr4: [                  // Kugel-Rang 4 Eisenmeister: Krone auf der Kugel
    'A...A...A',
    'AA.AAA.AA',
    'AAAAAAAAA',
    '.HHHHHHH.',
    'HHHHHHHHH',
    'HHHHHHHHH',
    '.HHHHHHH.'
  ],
  kursboss: [             // Kugel-Titan: gehoernte Kugel mit Augen
    'H.......H',
    'HH.....HH',
    '.HHHHHHH.',
    'HHHAHAHHH',
    'HHHAHAHHH',
    'HHHHHHHHH',
    '.HAAAAAH.',
    '..HHHHH..'
  ],
  kursduett: [            // Kurs zu zweit: zwei Kugeln nebeneinander
    '.HHH...HHH.',
    'H...H.H...H',
    '.HHH...HHH.',
    'HHHHH.HHHHH',
    'HHHHH.HHHHH',
    '.HHH...HHH.'
  ],
  checkduett: [           // Check zu zweit: zwei Haken
    '....H.....H',
    '...HH....HH',
    'H.HH..H.HH.',
    'HHH...HHH..',
    '.H.....H...',
    '...........',
    'A.........A'
  ],
  pitduett: [             // Mosh Pit zu zweit: zwei Hoerner-Haende
    'H.H...H.H',
    'HHH...HHH',
    '.H.....H.',
    'HHH...HHH',
    'HHH.A.HHH',
    '.H.....H.'
  ],
  kettlebell: [           // Kurs-Debuet: eine Kugel mit Henkel
    '...HHHHH...',
    '..H.....H..',
    '..HHHHHHH..',
    '.HHHHHHHHH.',
    'HHAAHHHHHHH',
    'HHAHHHHHHHH',
    'HHHHHHHHHHH',
    '.HHHHHHHHH.',
    '..HHHHHHH..'
  ],
  fundament: [            // Fundament: Mauerwerk auf einer Bodenplatte
    'HHHHHHHHHHHH',
    'H....H.....H',
    'HHHHHHHHHHHH',
    'H.....H....H',
    'HHHHHHHHHHHH',
    'AAAAAAAAAAAA'
  ],
  grundlage: [            // Grundlage: Kugel auf dem Sockel
    '..HHHHH..',
    '.H.....H.',
    '.HHHHHHH.',
    'HHHAAAHHH',
    'HHHAAAHHH',
    '.HHHHHHH.',
    'AAAAAAAAA'
  ],
  ausbau: [               // Ausbau: Pokal
    'HHHHHHHHHHH',
    'H.HHHHHHH.H',
    'H.HHHAHHH.H',
    '.H.HHHHH.H.',
    '...HHHHH...',
    '....HHH....',
    '....HHH....',
    '...AAAAA...'
  ],
  check1: [               // Check 1: Haken, ein Punkt
    '.........HH',
    '........HH.',
    'H......HH..',
    'HH....HH...',
    '.HH..HH....',
    '..HHHH.....',
    '...HH......',
    '...........',
    '.....A.....'
  ],
  check2: [               // Check 2: Haken, zwei Punkte
    '.........HH',
    '........HH.',
    'H......HH..',
    'HH....HH...',
    '.HH..HH....',
    '..HHHH.....',
    '...HH......',
    '...........',
    '...A...A...'
  ],
  check3: [               // Check 3: Haken, drei Punkte
    '.........HH',
    '........HH.',
    'H......HH..',
    'HH....HH...',
    '.HH..HH....',
    '..HHHH.....',
    '...HH......',
    '...........',
    '.A...A...A.'
  ],
  kugel1: [               // Schwerere Kugel: Pfeil nach oben ueber der Kugel
    '.....A.....',
    '....AAA....',
    '...AAAAA...',
    '.....A.....',
    '...HHHHH...',
    '.HHHHHHHHH.',
    'HHHHHHHHHHH',
    'HHHHHHHHHHH',
    '.HHHHHHHHH.',
    '..HHHHHHH..'
  ],
  kugel5: [               // Kugel x5: schwere Kugel mit Pluszeichen
    '...HHHHH...',
    '..H.....H..',
    '..HHHHHHH..',
    '.HHHHAHHHH.',
    'HHHHAAAHHHH',
    'HHHHHAHHHHH',
    'HHHHHHHHHHH',
    '.HHHHHHHHH.',
    '..HHHHHHH..'
  ],
  pitstart: [             // Mosh Pit: die Hoerner
    'H.......H',
    'HH.....HH',
    'HH.....HH',
    'HHH...HHH',
    '.HHHHHHH.',
    '..HHHHH..',
    '..HAAAH..',
    '..HAAAH..',
    '...HHH...'
  ],
  pitsprung: [            // Kugelsprung: Kugel ueber der Sprungfeder
    '...HHH...',
    '..HHHHH..',
    '.HHHHHHH.',
    '..AAAAA..',
    '.A.....A.',
    '..AAAAA..',
    '.A.....A.',
    '..AAAAA..'
  ],
  pitserie3: [            // Pit-Serie 3: drei Flammen
    '.A...A...A.',
    'AHA.AHA.AHA',
    'HHH.HHH.HHH',
    'HHH.HHH.HHH',
    '.H...H...H.'
  ],
  pitserie6: [            // Pit-Serie 6: sechs Flammen in zwei Reihen
    '.A...A...A.',
    'AHA.AHA.AHA',
    'HHH.HHH.HHH',
    '.A...A...A.',
    'AHA.AHA.AHA',
    'HHH.HHH.HHH'
  ],
  haarspray: [            // Hair Metal 1, Garagenband: die Dose mit Spruehnebel
    '..AA.....',
    '.HHHH..A.',
    '.HAAH.A..',
    '.HHHH..A.',
    '.HAAH.A.A',
    '.HHHH....',
    '.HHHH....',
    '.HHHH....'
  ],
  sunset: [               // Hair Metal 5, Sunset Strip: die Sonne ueber dem Horizont
    '...AAAAA...',
    '..AAAAAAA..',
    '.AAAAAAAAA.',
    'AAAAAAAAAAA',
    'HHHHHHHHHHH',
    '.AAAAAAAAA.',
    '..H.H.H.H..'
  ],
  arena: [                // Hair Metal 15, Arena: Traverse mit drei Scheinwerfern
    'HHHHHHHHHHH',
    '.H...H...H.',
    '.A...A...A.',
    'A.A.A.A.A.A',
    'A..A...A..A',
    '...A...A...'
  ],
  maehne: [               // Hair Metal 30, Heavy Rotation: die Maehne
    '..AAAAAAA..',
    '.AAAAAAAAA.',
    'AAAHHHHHAAA',
    'AAHHHHHHHAA',
    'AAHAAHAAHAA',
    'AAHHHHHHHAA',
    '.AAHHHHHAA.',
    '..AA...AA..'
  ],
  advent: [               // Adventskranz mit vier Kerzen
    '..A..A..A..',
    '..H..H..H..',
    '..H..H..H..',
    '.HHHHHHHHH.',
    'HH.......HH',
    'H.........H',
    'H.........H',
    'HH.......HH',
    '.HHHAAAHHH.',
    '..HHHHHHH..'
  ],
  weihnachtsgig: [        // Tannenbaum mit Stern und Kugeln
    '.....A.....',
    '.....H.....',
    '....HHH....',
    '...HHHAH...',
    '....HHH....',
    '...HHHHH...',
    '..HAHHHHH..',
    '.HHHHHAHHH.',
    '.....H.....',
    '.....H.....'
  ],
  eiersuche: [            // Ei mit Zickzackband
    '....HHH....',
    '...HHHHH...',
    '..HHHHHHH..',
    '..HHHHHHH..',
    '.HAHAHAHAH.',
    '.AHAHAHAHA.',
    '.HHHHHHHHH.',
    '.HHHHHHHHH.',
    '..HHHHHHH..',
    '...HHHHH...'
  ],
  geisterstunde: [        // Kuerbis mit ausgeschnittenem Gesicht
    '.....A.....',
    '....AA.....',
    '..HHHHHHH..',
    '.HHHHHHHHH.',
    'HHH.HHH.HHH',
    'HHH.HHH.HHH',
    'HHHHHHHHHHH',
    'HH.H.H.H.HH',
    '.HHHHHHHHH.',
    '..HHHHHHH..'
  ],
  kerze: [                // Eine Kerze, nur Hauptfarbe: kein Gold
    '.....H.....',
    '....HHH....',
    '....HHH....',
    '.....H.....',
    '...HHHHH...',
    '...HHHHH...',
    '...HH.HH...',
    '...HHHHH...',
    '..HHHHHHH..',
    '..HHHHHHH..'
  ],
  hangar: [               // Klimmzug: Stange, Haende, Koerper
    'AAAAAAAAAAA',
    '.A.......A.',
    '..H.....H..',
    '..H.HHH.H..',
    '...HHHHH...',
    '....HHH....',
    '....HHH....',
    '....H.H....',
    '....H.H....',
    '...HH.HH...'
  ],
  hoehe: [                // Stairway to Heaven: Treppe mit Stern oben
    '........A.A',
    '.........A.',
    '.......HHHA',
    '.......H...',
    '....HHHH...',
    '....H......',
    '.HHHH......',
    '.H.........',
    'HH.........'
  ],
  ticket: [               // 25 Gigs: Eintrittskarte mit Abriss
    'HHHHHHHHHHH',
    'H..A......H',
    '...A.AAAA..',
    'H..A......H',
    'HHHHHHHHHHH'
  ],
  plakat: [               // 50 Gigs: Konzertplakat mit Stern
    'HHHHHHHHH',
    'H...A...H',
    'H..AAA..H',
    'H.AAAAA.H',
    'H..A.A..H',
    'H.......H',
    'H.HHHHH.H',
    'H.......H',
    'H.HHH...H',
    'HHHHHHHHH'
  ],
  amp: [                  // 100 Gigs: Topteil auf der Box
    'HHHHHHHHHHH',
    'H.A.A.A.A.H',
    'HHHHHHHHHHH',
    'H.........H',
    'H.AAA.AAA.H',
    'H.A.A.A.A.H',
    'H.AAA.AAA.H',
    'H.........H',
    'HHHHHHHHHHH'
  ],
  feuerzeug: [            // 250 Gigs: Feuerzeuge hoch
    '....A....',
    '...AAA...',
    '...AHA...',
    '....A....',
    '..HHHHH..',
    '..H.H.H..',
    '..HHHHH..',
    '..H...H..',
    '..H...H..',
    '..HHHHH..'
  ],
  fahrrad: [              // 100 km
    '....HHH...HH.',
    '.....H....H..',
    '.AAA.HHH.AAA.',
    'A...AH..A...A',
    'A.H.A.H.A.H.A',
    'A...A...A...A',
    '.AAA.....AAA.'
  ],
  kettenblatt: [          // 500 km
    '....H.H....',
    '..HHHHHHH..',
    '.HH.....HH.',
    'HH..AAA..HH',
    '.H.A...A.H.',
    'HH.A.H.A.HH',
    '.H.A...A.H.',
    'HH..AAA..HH',
    '.HH.....HH.',
    '..HHHHHHH..',
    '....H.H....'
  ],
  strasse: [              // 2500 km: Strasse bis zum Horizont
    '....H...H....',
    '....H.A.H....',
    '...H..A..H...',
    '...H.....H...',
    '..H...A...H..',
    '..H...A...H..',
    '.H.........H.',
    '.H....A....H.',
    'H.....A.....H'
  ],
  globus: [               // 5000 km: einmal um die halbe Welt
    '...HHHHH...',
    '..H.AA..HH.',
    '.H.AAA...H.',
    'H..AAAA...H',
    'H...AA.AA.H',
    'H.....AAA.H',
    'H......AA.H',
    '.H.A.....H.',
    '..HAA...H..',
    '...HHHHH...'
  ],
  kalender: [             // 12 Wochen Serie
    '..H.....H..',
    'HHHHHHHHHHH',
    'HAAAAAAAAAH',
    'H.........H',
    'H.H.H.H.H.H',
    'H.........H',
    'H.H.H.H.H.H',
    'H.........H',
    'H.H.H.A.H.H',
    'HHHHHHHHHHH'
  ],
  bruecke: [              // Gelenkig 4: Bruecke, Haende und Fuesse am Boden
    '....HHHHHHH....',
    '..HH.......HH..',
    '.H...........H.',
    '.H...........H.',
    'H...........HHH',
    'H............HH',
    'AAAAAAAAAAAAAAA'
  ],
  spagat: [               // Gelenkig 12: Spagat, Arme hoch
    '..H.........H..',
    '...H..HHH..H...',
    '....H.HHH.H....',
    '.....HHHHH.....',
    '......HHH......',
    '......HHH......',
    '.....HHHHH.....',
    'HHHHHHHHHHHHHHH',
    'AAAAAAAAAAAAAAA'
  ],
  radhantel: [            // Crossover 10: Rad und Hantel
    '.AAA...H...H.',
    'A...A..H...H.',
    'A.H.AHHHHHHHH',
    'A...A..H...H.',
    '.AAA...H...H.'
  ],
  tourplakat: [           // Tour 3: Tourplakat, oben der Name, darunter drei Termine
    'HHHHHHHHHHH',
    'H.........H',
    'H.AAAAAAA.H',
    'H.........H',
    'H.HH.HHHH.H',
    'H.........H',
    'H.HH.HHHH.H',
    'H.........H',
    'H.HH.HHHH.H',
    'H.........H',
    'HHHHHHHHHHH'
  ],
  tourbus: [              // Tour 6: Nightliner mit Fenstern
    'HHHHHHHHHHHH.',
    'H.A.A.A.A.HHH',
    'H.A.A.A.A.H.H',
    'HHHHHHHHHHHHH',
    'HHHHHHHHHHHHH',
    '.AA.....AA...'
  ],
  lorbeer: [              // Tour 12: Lorbeerkranz um einen Stern
    'H...........H',
    'HH....A....HH',
    'HH...AAA...HH',
    'HHHAAAAAAAHHH',
    '.HH.AAAAA.HH.',
    '.HHHAA.AAHHH.',
    '..HHA...AHH..',
    '...HHH.HHH...',
    '.....HHH.....'
  ],
  mischpult: [            // Soundcheck 12: Mischpult, Fader auf verschiedener Hoehe
    'HHHHHHHHHHHHH',
    'H...........H',
    'H.H.A.H.H.H.H',
    'H.A.H.H.H.A.H',
    'H.H.H.A.H.H.H',
    'H.H.H.H.A.H.H',
    'H.H.H.H.H.H.H',
    'H...........H',
    'HHHHHHHHHHHHH'
  ],
  gaffa: [                // Physio 1: eine Rolle Gaffatape mit losem Ende
    '...HHHHH...',
    '.HHHHHHHHH.',
    'HHH.....HHH',
    'HH.......HH',
    'HH.......HH',
    'HHH.....HHH',
    '.HHHHHHHHH.',
    '...HHHHHAAA',
    '.........AA'
  ],
  buende: [               // Physio 4: Gitarrenhals mit neuen Buenden, daneben der Schraubenschluessel
    'HHHHH...A.A',
    'H.H.H...A.A',
    'AAAAA...AAA',
    'H.H.H....A.',
    'AAAAA....A.',
    'H.H.H....A.',
    'AAAAA....A.',
    'H.H.H...AAA',
    'HHHHH...A.A'
  ],
  ambosspflaster: [       // Physio 12: Amboss mit Pflaster
    '.HHHHHHHHHHH',
    'HHHHAAAAHHH.',
    '.HHHA..AHHH.',
    '..HHAAAAHH..',
    '....HHHH....',
    '....HHHH....',
    '...HHHHHH...',
    '.HHHHHHHHHH.'
  ],
  stimmgabel: [           // Stimmgeraet 1, Gestimmt: die Stimmgabel schwingt
    'A.H...H.A',
    '..H...H..',
    'A.H...H.A',
    '..H...H..',
    '..HHHHH..',
    '....H....',
    '....H....',
    '...AAA...'
  ],
  zeiger: [               // Stimmgeraet 4, Stimmstabil: die Nadel steht in der Mitte
    '....HHHHH....',
    '..HH..A..HH..',
    '.H....A....H.',
    'H.....A.....H',
    'H.....A.....H',
    'H....AAA....H',
    'HHHHHHHHHHHHH'
  ],
  kopfplatte: [           // Stimmgeraet 12, Absolutes Gehoer: sechs Wirbel, alle Saiten sitzen
    'A.HHHHH.A',
    '..HAHAH..',
    'A.HAHAH.A',
    '..HAHAH..',
    'A.HHHHH.A',
    '...HHH...',
    '...HHH...',
    '...HHH...'
  ],
  duett: [                // Duett: zwei Mikrofone auf Staendern
    '.HHH...HHH.',
    'HHAHH.HHAHH',
    '.HHH...HHH.',
    '..H.....H..',
    '..H.....H..',
    '..H.....H..',
    '.AAA...AAA.'
  ],
  faustgruss: [           // Faustgruss: zwei Faeuste, dazwischen der Funke
    '.HHHH...HHHH.',
    'HHHHH.A.HHHHH',
    'HHHHHAAAHHHHH',
    'HHHHH.A.HHHHH',
    'HHHHH...HHHHH',
    '.HHHH...HHHH.'
  ],
  tickets: [              // Tourpartner 5: zwei Eintrittskarten, uebereinander geschoben
    'HHHHHHHH...',
    'H.A....H...',
    'H.A.HHHHHHH',
    'HHHHH.A...H',
    '....H.A.A.H',
    '....HHHHHHH'
  ],
  backstage: [            // Tourpartner 15: Backstage-Pass am Band
    'H.......H',
    '.H.....H.',
    '..H...H..',
    '...HHH...',
    '..HHHHH..',
    '..HAAAH..',
    '..HAHAH..',
    '..HAAAH..',
    '..HHHHH..'
  ],
  allaccess: [            // Tourpartner 30: All-Access-Pass mit Stern
    'H.......H',
    '.H.....H.',
    '..H...H..',
    '..HHHHH..',
    '.HHHHHHH.',
    '.HHHAHHH.',
    '.HHAAAHH.',
    '.HAAAAAH.',
    '.HHA.AHH.',
    '.HHHHHHH.'
  ]
};

/*
 * Kalenderblatt mit acht Feldern, davon n gefuellt (der Rest bleibt leer): 2, 4, 8 Wochen in Folge.
 * Gezeichnet statt von Hand, damit die drei Stufen sich nur in der Zahl der
 * gefuellten Felder unterscheiden — genau das soll man sehen.
 */
const kalenderBlatt = n => {
  const zeile = (von) => 'H.' + [0, 1, 2, 3].map(i => (von + i < n ? 'A' : '.')).join('.') + '.H';
  return [
    '.H.......H.',
    'HHHHHHHHHHH',
    'H.........H',
    zeile(0),
    'H.........H',
    zeile(4),
    'H.........H',
    'HHHHHHHHHHH'
  ];
};
EIGENE.verabredung2 = kalenderBlatt(2);
EIGENE.verabredung4 = kalenderBlatt(4);
EIGENE.verabredung8 = kalenderBlatt(8);

/*
 * Lift-Figuren von vorn, 17 breit, kraeftig gezeichnet. B ist die Zeile der
 * Stange; woran man den Lift erkennt, ist vor allem, wo die Stange zur
 * Figur liegt: ueber dem Kopf (Druecken), im Nacken (Kniebeuge), an den
 * Schienbeinen (Kreuzheben), am Bauch mit Ellbogen raus (Rudern), ueber
 * der Brust auf der Bank (Bankdruecken).
 */
const POSE = {
  squat: [
    '.......HHH.......',
    '.......HHH.......',
    'B',
    '.....HH.H.HH.....',
    '......HHHHH......',
    '.......HHH.......',
    '......HH.HH......',
    '....HHH...HHH....',
    '...HH.......HH...',
    '....HH.....HH....',
    '.....HH...HH.....'
  ],
  bench: [
    'B',
    '.....HH...HH.....',
    '.....HH...HH.....',
    '.....HHHHHHH.....',
    '....HHHHHHHHH....',
    '.................',
    '..AAAAAAAAAAAAA..',
    '...A.........A...',
    '...A.........A...'
  ],
  row: [
    '.......HHH.......',
    '.....HHHHHHH.....',
    '...HHH.HHH.HHH...',
    '....HH.HHH.HH....',
    'B',
    '.......HHH.......',
    '......HH.HH......',
    '.....HH...HH.....',
    '.....HH...HH.....',
    '....HHH...HHH....'
  ],
  ohp: [
    'B',
    '.....HH...HH.....',
    '.....HH.H.HH.....',
    '.....HHHHHHH.....',
    '......HHHHH......',
    '.......HHH.......',
    '.......HHH.......',
    '......HH.HH......',
    '......HH.HH......',
    '.....HHH.HHH.....'
  ],
  deadlift: [
    '.......HHH.......',
    '.......HHH.......',
    '.....HHHHHHH.....',
    '.....H.HHH.H.....',
    '.....H.HHH.H.....',
    '.....H.H.H.H.....',
    '.....H.H.H.H.....',
    'B',
    '.....HH...HH.....',
    '....HHH...HHH....'
  ],
  figur: [
    '.......HHH.......',
    '.......HHH.......',
    '.....HHHHHHH.....',
    '.....H.HHH.H.....',
    '.....H.HHH.H.....',
    'B',
    '......HH.HH......',
    '......HH.HH......',
    '......HH.HH......',
    '.....HHH.HHH.....'
  ]
};
const BREIT = 17;

/**
 * Lift-Figur als Punkte. scheiben: 1–4 Scheiben je Seite (Plattenclub),
 * aussen beginnend, im Wechsel gross und klein, damit man sie zaehlen kann.
 * waage: kurze Stange ohne Scheiben, die Figur steht auf einer Waage
 * (Koerpergewicht-Marken).
 */
function figur(lift, { scheiben = 0, waage = false } = {}) {
  const pose = POSE[lift] || POSE.figur;
  const punkte = [];
  let stange = 0;
  pose.forEach((zeile, y) => {
    if (zeile === 'B') {
      stange = y;
      const von = waage ? 3 : 0, bis = waage ? BREIT - 4 : BREIT - 1;
      for (let x = von; x <= bis; x++) punkte.push({ x, y, rolle: 'A' });
      return;
    }
    [...zeile].forEach((z, x) => { if (z !== '.') punkte.push({ x, y, rolle: z }); });
  });
  for (let k = 0; k < scheiben; k++) {
    const hoch = k % 2 ? 2 : 3;
    for (const x of [k, BREIT - 1 - k]) for (let dy = -hoch; dy <= hoch; dy++) punkte.push({ x, y: stange + dy, rolle: 'A' });
  }
  if (waage) {
    const unten = Math.max(...punkte.map(p => p.y)) + 1;
    for (let x = 3; x <= BREIT - 4; x++) punkte.push({ x, y: unten, rolle: 'A' });
    for (const x of [7, 8, 9]) punkte.push({ x, y: unten + 1, rolle: 'H' });
  }
  return { punkte };
}

/* Welcher Aufnaeher welches Motiv bekommt: Quellbild (Name) oder Zeichnung (#Name). */
const MOTIV = {
  debuet: 'firstblood', jam: 'saitenhexer', unplugged: 'soundcheck', maxout: 'impressive',
  zugaben: 'gegoennt', tight: 'sitzt25', roadcrew: 'vorbereitet',
  'gigs-10': 'setlist', 'gigs-25': '#ticket', 'gigs-50': '#plakat', 'gigs-100': '#amp', 'gigs-250': '#feuerzeug',
  club: 'eisenhart', hangar: '#hangar',
  'km-100': '#fahrrad', 'km-500': '#kettenblatt', 'km-1000': 'tour10', 'km-2500': '#strasse', 'km-5000': '#globus',
  hoehe: '#hoehe', century: 'flawless', doom: 'boss1', openair: 'nacht',
  'crossover-1': 'kilometer', 'crossover-10': '#radhantel', 'crossover-26': 'boss3',
  comeback: 'metal', rueckweg: 'nachgefasst', reunion: 'stammtisch',
  'gelenkig-1': 'gelenkig', 'gelenkig-4': '#bruecke', 'gelenkig-12': '#spagat',
  'physio-1': '#gaffa', 'physio-4': '#buende', 'physio-12': '#ambosspflaster',
  'serie-4': 'serie4', 'serie-12': '#kalender', 'serie-26': 'trainingslager', 'serie-52': 'legende',
  'tour-1': 'tourkomplett', 'tour-3': '#tourplakat', 'tour-6': '#tourbus', 'tour-12': '#lorbeer',
  'soundcheck-4': 'soundcheck4', 'soundcheck-12': '#mischpult',
  'stimm-1': '#stimmgabel', 'stimm-4': '#zeiger', 'stimm-12': '#kopfplatte',
  duett: '#duett', faustgruss: '#faustgruss',
  'partner-5': '#tickets', 'partner-15': '#backstage', 'partner-30': '#allaccess',
  'verabredung-2': '#verabredung2', 'verabredung-4': '#verabredung4', 'verabredung-8': '#verabredung8',
  'kurs-start': '#kettlebell', 'kurs-fundament': '#fundament', 'kurs-grundlage': '#grundlage', 'kurs-ausbau': '#ausbau',
  'check-1': '#check1', 'check-2': '#check2', 'check-3': '#check3',
  'kugel-1': '#kugel1', 'kugel-5': '#kugel5',
  'pit-start': '#pitstart', 'pit-sprung': '#pitsprung', 'pit-serie-3': '#pitserie3', 'pit-serie-6': '#pitserie6',
  'kugelrang-1': '#kr1', 'kugelrang-2': '#kr2', 'kugelrang-3': '#kr3', 'kugelrang-4': '#kr4',
  kursboss: '#kursboss', 'kurs-duett': '#kursduett', 'check-duett': '#checkduett', 'pit-duett': '#pitduett',
  'hair-1': '#haarspray', 'hair-5': '#sunset', 'hair-15': '#arena', 'hair-30': '#maehne',
  advent: '#advent', weihnachtsgig: '#weihnachtsgig', eiersuche: '#eiersuche', geisterstunde: '#geisterstunde', kerze: '#kerze'
};
/* Symbole, deren Farbe die Aussage ist: Blut bleibt rot. */
const EIGENE_FARBE = new Set(['debuet']);

const KATEGORIE = {
  debuet: 'buehne', gigs: 'buehne', jam: 'buehne', unplugged: 'buehne', maxout: 'buehne', zugaben: 'buehne', tight: 'buehne', roadcrew: 'buehne',
  platten: 'kraft', club: 'kraft', hangar: 'kraft', koerper: 'kraft', gelenkig: 'kraft', physio: 'kraft',
  km: 'rad', hoehe: 'rad', century: 'rad', doom: 'rad', openair: 'rad', crossover: 'rad',
  comeback: 'comeback', rueckweg: 'comeback', reunion: 'comeback', serie: 'serie',
  tour: 'tour', soundcheck: 'tour', stimm: 'tour',
  duett: 'buehne', faustgruss: 'buehne', partner: 'buehne', verabredung: 'buehne',
  kurs: 'buehne', check: 'buehne', kugel: 'buehne', pit: 'buehne', kugelrang: 'buehne', kursboss: 'buehne', hair: 'buehne',
  advent: 'buehne', weihnachtsgig: 'buehne', eiersuche: 'buehne', geisterstunde: 'buehne', kerze: 'buehne'
};

const raster = zeilen => {
  const punkte = [];
  zeilen.forEach((zeile, y) => [...zeile].forEach((z, x) => { if (z !== '.') punkte.push({ x, y, rolle: z }); }));
  return { punkte };
};

function motiv(id) {
  const [gruppe, a, b] = id.split('-');
  if (gruppe === 'platten') return figur(a, { scheiben: Number(b) });
  if (gruppe === 'koerper') return figur(a, { waage: true });
  const quelle = MOTIV[id];
  if (!quelle) throw new Error(`Kein Motiv fuer ${id}`);
  if (quelle.startsWith('#')) return raster(EIGENE[quelle.slice(1)]);
  const s = zerlegt(quelle);
  return { punkte: s.symbol.map(p => ({ x: p.x, y: p.y, rolle: p.f === s.farben[0] ? 'H' : 'A',
    f: EIGENE_FARBE.has(id) ? rgba(p.f) : null })) };
}

function aufnaeher(id) {
  const r = RAHMEN[KATEGORIE[id.split('-')[0]]];
  if (!r) throw new Error(`Keine Kategorie fuer ${id}`);
  const bild = kopie(r.rahmen);
  const { punkte, anker } = motiv(id);
  // Mittig auf den Innenraum: am Anker, sonst an der Mitte des Motivs
  let mx, my;
  if (anker) ({ x: mx, y: my } = anker);
  else {
    const xs = punkte.map(p => p.x), ys = punkte.map(p => p.y);
    mx = (Math.min(...xs) + Math.max(...xs)) / 2; my = (Math.min(...ys) + Math.max(...ys)) / 2;
  }
  const dx = Math.round(r.mitte.x - mx), dy = Math.round(r.mitte.y - my);
  const haupt = rgba(r.farben[0]), akzent = rgba(r.farben[1] || r.farben[0]);
  for (const p of punkte) {
    const x = p.x + dx, y = p.y + dy;
    // Nie auf Naht oder Kontur: was ueber den Innenraum hinausragt, faellt weg
    if (x < 0 || y < 0 || x >= bild.w || y >= bild.h || !r.innen(x, y)) continue;
    setze(bild, x, y, p.f || (p.rolle === 'H' ? haupt : akzent));
  }
  return bild;
}

/* ---------------- Rangszenen ---------------- */

const szene = name => lies(join(QUELLE, 'szenen', `${name}.png`));

/**
 * Hall of Fame: aus Teilen der vorhandenen Szenen zusammengesetzt, damit
 * der Strich derselbe bleibt — Wand und Lichtkegel aus dem Klub, die
 * Gitarre aus dem Proberaum, davor eine Vitrine, an der Wand drei goldene
 * Schallplatten.
 */
function hallOfFame() {
  const klub = szene('klub'), probe = szene('proberaum');
  const b = leer(96, 48);
  const wand = farbe(klub, 2, 2), kegel = farbe(klub, 47, 6);
  // Wand, darueber der Lichtkegel des Klubs — nur seine Farbe, nicht das Schlagzeug
  for (let y = 0; y < 48; y++) for (let x = 0; x < 96; x++) {
    const c = farbe(klub, x, y);
    setze(b, x, y, y < 30 && hex(c) === hex(kegel) ? kegel : wand);
  }
  // Boden und Kante aus dem Klub, Publikum davor
  for (let y = 30; y < 48; y++) for (let x = 0; x < 96; x++) setze(b, x, y, farbe(klub, x, y));
  // Sockel mitten auf der Kante
  const sockel = rgba('1d1a16'), sockelLicht = rgba('3a332a');
  for (let y = 24; y < 31; y++) for (let x = 39; x < 57; x++) setze(b, x, y, y === 24 ? sockelLicht : sockel);
  // Vitrine aus Glas, darin die Gitarre aus dem Proberaum — ohne die Ziegel
  const ziegel = new Set();
  // Wandfarben aus der ganzen Ziegelflaeche links und rechts der Gitarre
  for (let y = 0; y < 34; y++) for (const x of [...Array(22).keys(), ...Array(20).keys()].map((v, i) => i < 22 ? v : 36 + v)) ziegel.add(hex(farbe(probe, x, y)));
  const glas = rgba('9fb6c8'), glanz = rgba('dbe8f2');
  for (let y = 5; y < 24; y++) { setze(b, 40, y, glas); setze(b, 55, y, glas); }
  for (let x = 40; x < 56; x++) setze(b, x, 5, glas);
  for (let i = 0; i < 4; i++) setze(b, 42 + i, 7 + i, glanz);
  for (let y = 0; y < 18; y++) for (let x = 0; x < 9; x++) {
    const c = farbe(probe, 24 + x, 18 + y);
    if (c[3] > 0 && !ziegel.has(hex(c))) setze(b, 44 + x, 6 + y, c);
  }
  // Vier goldene Schallplatten in schwarzen Rahmen: Rillen, rotes Etikett
  const rahmenF = rgba('0a0a0a'), grundF = rgba('1f1f2a'), goldF = rgba('f2c94c'), rille = rgba('a77a00'), etikett = rgba('b8261b');
  for (const ox of [7, 21, 65, 79]) {
    for (let y = 7; y < 19; y++) for (let x = ox; x < ox + 11; x++) {
      const rand = x === ox || x === ox + 10 || y === 7 || y === 18;
      setze(b, x, y, rand ? rahmenF : grundF);
    }
    const cx = ox + 5, cy = 12.5;
    for (let y = 8; y < 18; y++) for (let x = ox + 1; x < ox + 10; x++) {
      const r = Math.hypot(x - cx, y - cy);
      if (r > 4.3) continue;
      setze(b, x, y, r < 1.3 ? etikett : (r > 2.4 && r < 3.2) ? rille : goldF);
    }
    setze(b, cx, Math.floor(cy), rahmenF);
  }
  return b;
}

/* Welche Szene zu welchem Rang. */
const SZENE = {
  garage: () => szene('garage'), proberaum: () => szene('proberaum'), vorband: () => szene('klub'),
  support: () => szene('halle'), headliner: () => szene('arena'), festival: () => szene('goldbuehne'),
  halloffame: hallOfFame
};

/* ---------------- Endgegner der Monats-Tour ---------------- */

/*
 * Ein gehoernter Schaedel, 24×24. Zwei Bilder nebeneinander: lebendig mit
 * gluehenden Augen, besiegt mit Riss und erloschenen Augen.
 * K Kontur, H Horn, B Knochen, S Schatten, R Auge, D Dunkel.
 */
const BOSS = [
  'KK....................KK',
  'KHK..................KHK',
  'KHHK................KHHK',
  '.KHHK..............KHHK.',
  '.KHHHK..KKKKKKKK..KHHHK.',
  '..KHHHKKBBBBBBBBKKHHHK..',
  '...KHHKBBBBBBBBBBKHHK...',
  '....KKBBBBBBBBBBBBKK....',
  '.....KBBBBBBBBBBBBK.....',
  '....KBBBBBBBBBBBBBBK....',
  '....KBKKKKBBBBKKKKBK....',
  '....KBKRRKBBBBKRRKBK....',
  '....KBKRRKBBBBKRRKBK....',
  '....KBBKKBBBBBBKKBBK....',
  '....KSBBBBBKKBBBBBSK....',
  '.....KSBBBBKKBBBBSK.....',
  '......KSBBBBBBBBSK......',
  '......KBKBKBKBKBKK......',
  '......KBBBBBBBBBBK......',
  '.......KSBKBKBKSK.......',
  '........KKKKKKKK........'
];
const BOSS_FARBE = { K: '0a0a0a', H: '8a6a48', B: 'e8dcc0', S: 'b0a284', R: 'ff3b1f', D: '3a2e28' };
const BOSS_RISS = [[12, 5], [11, 6], [11, 7], [12, 8], [13, 9]];

/*
 * Der Kugel-Titan, Endgegner des Kurses: eine Kugel aus Eisen mit Henkel,
 * Augen und Zaehnen. Die linke Haelfte wird gespiegelt, so bleibt er
 * symmetrisch. K Kontur, E Eisen, S Schatten, G Glanz, R Auge, D Dunkel.
 */
const BOSS_KURS_HALB = [
  '........KKKK', '.......KGGGG', '......KGKKKK', '......KGK...', '......KGK...', '.....KGGKK..',
  '....KKEEEKKK', '...KEEEEEEEE', '..KEEEEEEEEE', '..KEEKKKKEEE', '.KEEEKRRKEEE', '.KEEEKRRKEEE',
  '.KEEEEKKEEEE', '.KEEEEEEEEEE', '.KEEEEEKKKKK', '.KEEEEEKGKGK', '..KSEEEEKKKK', '..KSSEEEEEEE',
  '...KSSSEEEEE', '....KKSSSSSS', '......KKKKKK'
];
const BOSS_KURS = BOSS_KURS_HALB.map(z => z + [...z].reverse().join(''));
const BOSS_KURS_FARBE = { K: '0a0a0a', E: '5b6573', S: '38404a', G: 'a9b3c2', R: 'ff3b1f', D: '2a2f36' };
const BOSS_KURS_RISS = [[12, 7], [11, 8], [11, 9], [12, 10], [13, 11]];

/** Vier Kacheln: Monats-Schaedel lebend und besiegt, dann der Kugel-Titan lebend und besiegt. */
function endgegner() {
  const b = leer(96, 24);
  const figuren = [
    { raster: BOSS, farbe: BOSS_FARBE, riss: BOSS_RISS },
    { raster: BOSS_KURS, farbe: BOSS_KURS_FARBE, riss: BOSS_KURS_RISS }
  ];
  figuren.forEach((f, i) => {
    const oben = 24 - f.raster.length;
    [false, true].forEach((besiegt, j) => {
      const ox = (i * 2 + j) * 24;
      f.raster.forEach((zeile, y) => [...zeile].forEach((z, x) => {
        if (z === '.') return;
        const rolle = besiegt && z === 'R' ? 'D' : z;
        setze(b, ox + x, oben + y, rgba(f.farbe[rolle]));
      }));
      if (besiegt) for (const [x, y] of f.riss) setze(b, ox + x, oben + y, rgba(f.farbe.K));
    });
  });
  return b;
}

/** Tagesgegner (lebendig, besiegt) und der Roadie (steht, jubelt, sitzt am Feuer), 96 × 24. */
function lagerfeuer() {
  const b = leer(LF_B, LF_H);
  const male = (raster, farben, ox, oy) => raster.forEach((zeile, y) => [...zeile].forEach((z, x) => {
    if (z === '.') return;
    if (!farben[z]) throw new Error(`Lagerfeuer: Farbe ${z} fehlt`);
    setze(b, ox + x, oy + y, rgba(farben[z]));
  }));
  male(GEGNER_LEBENDIG, GEGNER_FARBE, 0, 0);
  male(GEGNER_BESIEGT, GEGNER_FARBE, LF_KANTE, 0);
  [FIGUR_STEHT, FIGUR_JUBEL, FIGUR_SITZT].forEach((r, i) => {
    if (r.length !== LF_FIGUR_H || r.some(z => z.length !== LF_FIGUR_B)) throw new Error('Lagerfeuer: Figur hat die falsche Groesse');
    male(r, FIGUR_FARBE, 2 * LF_KANTE + i * LF_FIGUR_B, LF_H - LF_FIGUR_H);
  });
  return b;
}

/* ---------------- Tourshirts ---------------- */

/*
 * Ein T-Shirt, 64×60, flach hingelegt: Schultern, Aermel, Rippkragen,
 * Saeume, ein paar Falten. Vorne ein tiefer Halsausschnitt, hinten ein
 * flacher. Die Stofffarbe kommt vom ersten Wort des Tournamens (M.ADJ),
 * alle dunkel genug, dass der helle Siebdruck darauf lesbar bleibt.
 */
const STOFF = {
  Iron: '2c2c30', Steel: '28323d', Thunder: '2a2240', Heavy: '1b1a19', Black: '111113', Electric: '15264a',
  Molten: '4a1616', Savage: '27321d', Midnight: '141b33', Raw: '3a2d1d', Burning: '561f10', Chrome: '383c42'
};
const SHIRT_W = 64, SHIRT_H = 60;
const SHIRT_FORM = [[23, 1], [41, 1], [52, 5], [63, 19], [56, 27], [49, 22], [50, 59], [13, 59], [14, 22], [7, 27], [0, 19], [11, 5]];

function innen(poly, x, y) {
  let drin = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}
const mischen = (hexA, f) => { const c = rgba(hexA); return Uint8Array.from([...c.slice(0, 3)].map(v => Math.max(0, Math.min(255, Math.round(v * f)))).concat([255])); };
/** Abstand eines Punkts zur Strecke a–b. */
const zurStrecke = (x, y, [ax, ay], [bx, by]) => {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};

function shirt(stoff, hinten) {
  const b = leer(SHIRT_W, SHIRT_H);
  const hals = (x, y) => ((x - 31.5) / 9.5) ** 2 + (y / (hinten ? 3.2 : 6.5)) ** 2 <= 1;
  const drin = (x, y) => x >= 0 && y >= 0 && x < SHIRT_W && y < SHIRT_H && innen(SHIRT_FORM, x + .5, y + .5) && !hals(x, y);
  const kontur = rgba('0a0a0a');
  for (let y = 0; y < SHIRT_H; y++) for (let x = 0; x < SHIRT_W; x++) {
    if (!drin(x, y)) continue;
    const rand = !drin(x - 1, y) || !drin(x + 1, y) || !drin(x, y - 1) || !drin(x, y + 1);
    if (rand) { setze(b, x, y, kontur); continue; }
    let f = 1;
    // Rippkragen um den Ausschnitt
    if (((x - 31.5) / 11.5) ** 2 + (y / (hinten ? 5.2 : 8.5)) ** 2 <= 1) f = (x + y) % 2 ? 1.35 : 1.2;
    // Aermel- und Saumnaht
    else if (zurStrecke(x, y, [63, 19], [56, 27]) < 2.6 || zurStrecke(x, y, [0, 19], [7, 27]) < 2.6) f = 0.78;
    else if (y >= 56) f = 0.78;
    // Achselnaht und Falten
    else if (zurStrecke(x, y, [14, 22], [11, 6]) < 0.8 || zurStrecke(x, y, [49, 22], [52, 6]) < 0.8) f = 0.82;
    else if (zurStrecke(x, y, [19, 30], [24, 52]) < 0.6 || zurStrecke(x, y, [44, 34], [41, 50]) < 0.6) f = 0.86;
    // Licht von links oben, Schatten zur rechten Kante
    else if (x > 44 && y > 22) f = 0.9;
    else if (x < 22 && y < 30) f = 1.08;
    setze(b, x, y, mischen(stoff, f));
  }
  return b;
}

/*
 * Embleme fuer die Brust, 20×20, zweifarbig wie ein Siebdruck: C cremig,
 * A Glut. Je ein Motiv fuer das zweite Wort des Tournamens (M.NOMEN).
 */
const DRUCK = { C: rgba('ece3cb'), A: rgba('e0601f') };
const feld20 = f => { const z = []; for (let y = 0; y < 20; y++) { let r = ''; for (let x = 0; x < 20; x++) r += f(x + .5, y + .5) || '.'; z.push(r); } return z; };
const EMBLEM = {
  Barbell: [               // grosse Scheiben innen, kleine aussen
    '....CC........CC....',
    '...CCCC......CCCC...',
    '.C.CCCC......CCCC.C.',
    '.C.CCCC......CCCC.C.',
    'ACACCCCAAAAAACCCCACA',
    'ACACCCCAAAAAACCCCACA',
    '.C.CCCC......CCCC.C.',
    '.C.CCCC......CCCC.C.',
    '...CCCC......CCCC...',
    '....CC........CC....'
  ],
  Plates: feld20((x, y) => {
    const r = Math.hypot(x - 10, y - 10);
    if (r > 9.6) return null;
    if (r > 7.8) return 'C';
    if (r > 6.8) return null;
    if (r > 3.2) return (Math.atan2(y - 10, x - 10) * 4 / Math.PI + 8) % 2 < 0.25 ? null : 'A';
    if (r > 1.6) return 'C';
    return null;
  }),
  Chalk: [
    '......A...A.........',
    '...A....A....A..A...',
    '.....AAA.AAA.A......',
    '..A.AAAAAAAAAAA.A...',
    '....AAAAAAAAAAAA....',
    '...AAAAAAAAAAAAAA...',
    'CCCCCCCCCCCCCCCCCCCC',
    '.CCCCCCCCCCCCCCCCCC.',
    '.CCCCCCCCCCCCCCCCCC.',
    '..CCCCCCCCCCCCCCCC..',
    '...CCCCCCCCCCCCCC...',
    '....CCCCCCCCCCCC....',
    '......CCCCCCCC......',
    '.......CCCCCC.......',
    '......CCCCCCCC......'
  ],
  Anvil: [
    '..............A...A.',
    '...............A.A..',
    '............AA..A..A',
    '................A...',
    'CCCCCCCCCCCCCCCC....',
    '.CCCCCCCCCCCCCCCCCCC',
    '..CCCCCCCCCCCCCCCC..',
    '....CCCCCCCCCCCC....',
    '......CCCCCCCC......',
    '.......CCCCCC.......',
    '.......CCCCCC.......',
    '.....CCCCCCCCCC.....',
    '...CCCCCCCCCCCCCC...',
    '...CCCCCCCCCCCCCC...',
    '...AAAAAAAAAAAAAA...'
  ],
  Riffs: feld20((x, y) => {
    if (Math.hypot(x - 5.5, y - 14.5) < 4.6 || Math.hypot(x - 8.6, y - 11.2) < 3.2) {
      return Math.hypot(x - 6.6, y - 13.2) < 1.3 ? 'C' : 'A';
    }
    if (x > 16 && x < 19.5 && y > 0.5 && y < 4.5 && x + y > 18) return 'C';
    return zurStrecke(x, y, [8, 12], [17.5, 2.5]) < 0.95 ? 'C' : null;
  }),
  Hammer: [
    '....................',
    '..CCCCCCCCCCCCCC....',
    '.CCCCCCCCCCCCCCCCC..',
    '.CCCCCCCCCCCCCCCCCC.',
    '..CCCCCCCCCCCCCC....',
    '........AAA.........',
    '........AAA.........',
    '........AAA.........',
    '........AAA.........',
    '........AAA.........',
    '........AAA.........',
    '........AAA.........',
    '........AAA.........',
    '........AAA.........',
    '.......CCCCC........',
    '.......CCCCC........',
    '........CCC.........'
  ],
  Voltage: [
    '..........CCCCCC....',
    '.........CCCCCC.....',
    '........CCCCCC......',
    '.......CCCCCC.......',
    '......CCCCCC........',
    '.....CCCCCCCCCCCC...',
    '....CCCCCCCCCCCC....',
    '.........CCCCCC.....',
    '........CCCCCC......',
    '.......CCCCC........',
    '......CCCC....A.....',
    '.....CCC....A...A...',
    '....CC.....A..A.....',
    '...C..........A.....'
  ],
  Furnace: [
    '.........A..........',
    '........AA.....A....',
    '........AAA...AA....',
    '...A...AAAA..AAA....',
    '...AA.AAAAA.AAAA....',
    '..AAA.AACAAAAACAA...',
    '..AAAAAACCAAAACCAA..',
    '..AAAAACCCCAACCCAA..',
    '.AAAAACCCCCCCCCCAAA.',
    '.AAAACCCCCCCCCCCCAA.',
    '.AAAACCCCCCCCCCCCAA.',
    '..AAACCCCCCCCCCCAA..',
    '...AAACCCCCCCCCAA...',
    '.....AAAAAAAAAAA....'
  ],
  Amplifier: [
    'CCCCCCCCCCCCCCCCCCCC',
    'C.A.A.A.A......CC..C',
    'CCCCCCCCCCCCCCCCCCCC',
    'C.A.A.A.A.A.A.A.A..C',
    'C..A.A.A.A.A.A.A.A.C',
    'C.A.A.A.A.A.A.A.A..C',
    'C..A.A.A.A.A.A.A.A.C',
    'C.A.A.A.A.A.A.A.A..C',
    'C..A.A.A.A.A.A.A.A.C',
    'C.A.A.A.A.A.A.A.A..C',
    'C..A.A.A.A.A.A.A.A.C',
    'CCCCCCCCCCCCCCCCCCCC',
    '.CC..............CC.'
  ],
  Rust: feld20((x, y) => {
    const r = Math.hypot(x - 10, y - 10), w = Math.atan2(y - 10, x - 10);
    const zahn = Math.cos(w * 8) > 0.2;
    if (r > (zahn ? 9.6 : 7.4)) return null;
    if (r < 2.6) return null;
    // Rost frisst sich von oben rechts in die Zaehne
    return r > 6.2 && x > 9 && y < 11 ? 'A' : 'C';
  }),
  Rack: [
    '.CC..............CC.',
    '.CC..............CC.',
    '.CC..............CC.',
    '.CCA............ACC.',
    'AAAAAAAAAAAAAAAAAAAA',
    '.CCA............ACC.',
    '.CC..............CC.',
    '.CC..............CC.',
    '.CC..............CC.',
    '.CC..............CC.',
    '.CC..............CC.',
    '.CC..............CC.',
    '.CC..............CC.',
    'CCCC............CCCC'
  ],
  Reps: feld20((x, y) => {
    if (zurStrecke(x, y, [1, 14.5], [19, 3.5]) < 1.1) return 'A';
    return y > 1 && y < 18 && [3, 7, 11, 15].some(s => x > s && x < s + 2) ? 'C' : null;
  })
};

function emblem(name) {
  const zeilen = EMBLEM[name];
  if (!zeilen) throw new Error(`Kein Emblem fuer ${name}`);
  const b = leer(20, 20);
  const oben = Math.floor((20 - zeilen.length) / 2);
  zeilen.forEach((z, y) => [...z].forEach((r, x) => { if (DRUCK[r]) setze(b, x, oben + y, DRUCK[r]); }));
  return b;
}

/* ---------------- Gold und Platin ---------------- */

/*
 * Eine Auszeichnung wie an der Studiowand, 48×60: schwarzer Lackrahmen,
 * Samtgrund mit Zierleiste, die Scheibe mit Rillen, Lichtreflex und
 * farbigem Label, darunter ein Messingschild. Doppelplatin traegt zwei
 * Scheiben, Diamant einen Stein. Reihenfolge wie M.PLATTEN.
 */
const AWARD_W = 48, AWARD_H = 60;
const METALL = {
  gold: { basis: 'd4af37', dunkel: '9a7a1c', hell: 'f6e08a', label: 'b8261b', leiste: 'c9a43a' },
  platin: { basis: 'c9ccd1', dunkel: '8d929a', hell: 'f4f6f9', label: '27468a', leiste: 'b9bdc4' },
  doppelplatin: { basis: 'b3bcc7', dunkel: '6f7884', hell: 'e8eef4', label: '5b2a7a', leiste: 'b9bdc4' },
  diamant: { basis: 'bfe3ef', dunkel: '6aa6bd', hell: 'f6feff', label: '0f5d6e', leiste: 'a8dbe8' },
  adamant: { basis: 'c9a8e8', dunkel: '7a5aa8', hell: 'f3eaff', label: '3b1f6e', leiste: 'b49ad6' },
  eisen: { basis: 'a8745a', dunkel: '6e4a38', hell: 'e0b49a', label: '2c2c30', leiste: '9a6a52' },
  stahl: { basis: '9db0c4', dunkel: '5f7186', hell: 'e4edf6', label: '1b3a5c', leiste: '8fa3b8' },
  titan: { basis: '8f9bb0', dunkel: '4f5a70', hell: 'dfe6f3', label: '5a1f6e', leiste: '7f8ba2' },
  meteorit: { basis: 'd9803f', dunkel: '8a4416', hell: 'ffd9a0', label: '1a1a1c', leiste: 'c9732f' }
};

function scheibe(b, cx, cy, r, m) {
  for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
    const d = Math.hypot(x + .5 - cx, y + .5 - cy);
    if (d > r) continue;
    let c;
    if (d < 0.9) c = '0c0c0e';                                   // Loch
    else if (d < r * 0.3) c = m.label;                           // Label
    else if (d < r * 0.36) c = m.dunkel;
    else if (d > r - 1) c = m.dunkel;                            // Rand
    else c = Math.round(d) % 3 === 0 ? m.dunkel : m.basis;      // Rillen
    // Lichtreflex: ein schmaler Bogen oben links
    const w = Math.atan2(y + .5 - cy, x + .5 - cx);
    if (d > r * 0.55 && d < r * 0.85 && w > -2.55 && w < -2.0) c = m.hell;
    setze(b, x, y, rgba(c));
  }
}

function award(id) {
  const m = METALL[id];
  if (!m) throw new Error(`Keine Auszeichnung fuer ${id}`);
  const b = leer(AWARD_W, AWARD_H);
  const rahmen = rgba('121214'), lack = rgba('26262b'), glanz = rgba('3d3d44'), samt = rgba('17151b'), samt2 = rgba('1c1a21');
  for (let y = 0; y < AWARD_H; y++) for (let x = 0; x < AWARD_W; x++) {
    const rand = Math.min(x, y, AWARD_W - 1 - x, AWARD_H - 1 - y);
    let c;
    if (rand === 0) c = rgba('050506');
    else if (rand < 4) c = rand === 1 && (x === 1 || y === 1) ? glanz : rand === 3 ? rahmen : lack;
    else if (rand === 5) c = rgba(m.leiste);                    // Zierleiste
    else c = (x + y) % 2 ? samt : samt2;                        // Samt
    setze(b, x, y, c);
  }
  if (id === 'doppelplatin') { scheibe(b, 18, 21, 11, m); scheibe(b, 30, 25, 11, m); }
  else scheibe(b, 24, 22, 14.5, m);
  if (id === 'diamant' || id === 'adamant') {                   // Stein mit Funkeln
    const stein = ['..W..', '.WCW.', 'WCCCW', '.WCW.', '..W..'];
    stein.forEach((z, y) => [...z].forEach((r, x) => { if (r !== '.') setze(b, 33 + x, 8 + y, rgba(r === 'W' ? 'ffffff' : '7fd6ee')); }));
    for (const [x, y] of [[31, 7], [39, 9], [36, 14]]) setze(b, x, y, rgba('ffffff'));
  }
  // Messingschild mit gravierten Zeilen
  const messing = rgba('b48a3c'), messingHell = rgba('d8b76a'), gravur = rgba('6b5020');
  for (let y = 42; y < 51; y++) for (let x = 13; x < 35; x++) {
    const kante = y === 42 || x === 13;
    setze(b, x, y, kante ? messingHell : messing);
  }
  for (let x = 16; x < 32; x++) setze(b, x, 45, gravur);
  for (let x = 19; x < 29; x++) if (x % 3) setze(b, x, 48, gravur);
  return b;
}

/* ---------------- Logo, Icon, README ---------------- */

/* Der Schriftzug: Blockbuchstaben, 2 Pixel Strich, 11 hoch. Gefuellt in
   drei Baendern (hell, Bernstein, Rost) wie verchromtes Blech, mit
   schwarzer Kontur und einem Schatten nach unten rechts. */
const BUCHSTABE = {
  S: ['.SSSSS.', 'SSSSSSS', 'SS...SS', 'SS.....', 'SSSSSS.', '.SSSSSS', '.....SS', '.....SS', 'SS...SS', 'SSSSSSS', '.SSSSS.'],
  E: ['EEEEEEE', 'EEEEEEE', 'EE.....', 'EE.....', 'EEEEEE.', 'EEEEEE.', 'EE.....', 'EE.....', 'EE.....', 'EEEEEEE', 'EEEEEEE'],
  T: ['TTTTTTT', 'TTTTTTT', '..TTT..', '..TTT..', '..TTT..', '..TTT..', '..TTT..', '..TTT..', '..TTT..', '..TTT..', '..TTT..'],
  L: ['LL.....', 'LL.....', 'LL.....', 'LL.....', 'LL.....', 'LL.....', 'LL.....', 'LL.....', 'LL.....', 'LLLLLLL', 'LLLLLLL'],
  I: ['IIII', 'IIII', '.II.', '.II.', '.II.', '.II.', '.II.', '.II.', '.II.', 'IIII', 'IIII']
};
const BLECH = ['ffe2a0', 'f6c56a', 'f6c56a', 'e8a23d', 'e8a23d', 'e8a23d', 'e8a23d', 'd98a30', 'd98a30', 'c8763f', 'b5622e'];

function schriftzug(wort = 'SETLIST') {
  const zeichen = [...wort].map(c => BUCHSTABE[c]);
  const breite = zeichen.reduce((s, z) => s + z[0].length, 0) + zeichen.length - 1;
  const b = leer(breite + 3, 11 + 3);
  const voll = new Set();
  let ox = 1;
  for (const z of zeichen) {
    z.forEach((zeile, y) => [...zeile].forEach((c, x) => { if (c !== '.') voll.add(`${ox + x},${1 + y}`); }));
    ox += z[0].length + 1;
  }
  const hat = (x, y) => voll.has(`${x},${y}`);
  const kontur = rgba('0a0a0a'), schatten = rgba('3a1a08');
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    if (hat(x, y)) { setze(b, x, y, rgba(BLECH[y - 1])); continue; }
    if (hat(x - 1, y - 1) || hat(x - 2, y - 1) || hat(x - 1, y - 2)) setze(b, x, y, schatten);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      if (hat(x + dx, y + dy)) { setze(b, x, y, kontur); break; }
    }
  }
  return b;
}

/** Ein ruhiges Feuer: der Algorithmus aus js/feuer.js mit festem Zufall, eingefroren. */
function feuerbild(w, h, schritte = 60, saat = 7, kuehlung = 3) {
  let z = saat >>> 0;
  const zufall = () => { z = (z + 0x6d2b79f5) >>> 0; let t = z; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const f = feuerFeld(w, h);
  for (let i = 0; i < schritte; i++) feuerSchritt(f, true, kuehlung, zufall);
  const b = leer(w, h);
  for (let i = 0; i < f.px.length; i++) b.px.set(FEUER[f.px[i]], i * 4);
  return b;
}
/** Halbdurchsichtiges auf deckenden Grund legen. */
function legeAuf(ziel, quelle, dx, dy) {
  for (let y = 0; y < quelle.h; y++) for (let x = 0; x < quelle.w; x++) {
    const c = farbe(quelle, x, y), a = c[3] / 255;
    if (!a) continue;
    const tx = dx + x, ty = dy + y;
    if (tx < 0 || ty < 0 || tx >= ziel.w || ty >= ziel.h) continue;
    const u = farbe(ziel, tx, ty);
    setze(ziel, tx, ty, Uint8Array.from([0, 1, 2].map(k => Math.round(c[k] * a + u[k] * (1 - a))).concat([255])));
  }
}
/** Nach dem naechsten Nachbarn vergroessern — Pixel bleiben Pixel. */
function gross(b, f) {
  const g = leer(b.w * f, b.h * f);
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) setze(g, x, y, farbe(b, Math.floor(x / f), Math.floor(y / f)));
  return g;
}

/* Das App-Icon, 32×32: Hantel ueber Pixelfeuer auf dem Grund der App. */
const ICON_GRUND = '17161b';
function icon() {
  const b = leer(32, 32);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) setze(b, x, y, rgba(ICON_GRUND));
  legeAuf(b, feuerbild(32, 16, 50, 11, 5), 0, 16);
  const stange = rgba('d9d4c7'), stangeD = rgba('8d8a84'), platte = rgba('e8a23d'), platteH = rgba('ffd27a'), platteD = rgba('a9621f'), kontur = rgba('0a0a0a');
  const rechteck = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) setze(b, x, y, c); };
  rechteck(0, 12, 31, 15, kontur);                                   // Stange mit Kontur
  rechteck(1, 13, 30, 14, stange);
  for (let x = 1; x <= 30; x++) setze(b, x, 14, stangeD);
  // Wie an der echten Stange: die grossen Scheiben innen am Bund, die kleinen aussen
  const scheiben = [[7, 9, 5, 22], [22, 24, 5, 22], [4, 5, 8, 19], [26, 27, 8, 19]];
  for (const [x0, x1, y0, y1] of scheiben) rechteck(x0 - 1, y0 - 1, x1 + 1, y1 + 1, kontur);
  for (const [x0, x1, y0, y1] of scheiben) {
    rechteck(x0, y0, x1, y1, platte);
    for (let y = y0; y <= y1; y++) { setze(b, x0, y, platteH); setze(b, x1, y, platteD); }
    for (let x = x0; x <= x1; x++) setze(b, x, y1, platteD);
  }
  return b;
}
/** Icon in einer Zielgroesse: ganzzahlig vergroessert, Rest als Rand im Grundton. */
function iconIn(groesse) {
  const f = Math.floor(groesse / 32), g = gross(icon(), f);
  const b = leer(groesse, groesse);
  for (let y = 0; y < groesse; y++) for (let x = 0; x < groesse; x++) setze(b, x, y, rgba(ICON_GRUND));
  klebe(b, g, Math.floor((groesse - g.w) / 2), Math.floor((groesse - g.h) / 2));
  return b;
}

/* Das README-Banner, 192×48: Buehne bei Nacht, Lichtkegel, Stacks mit
   Pyro, das Publikum aus der Arena, in der Mitte der Schriftzug. */
function banner() {
  const W = 192, H = 48, b = leer(W, H);
  const arena = szene('arena');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = y / H;
    setze(b, x, y, Uint8Array.from([12 + 10 * t, 12 + 8 * t, 16 + 10 * t].map(Math.round).concat([255])));
  }
  // Lichtkegel von der Traverse
  const kegel = (cx, farbeH, breite) => {
    const c = rgba(farbeH);
    for (let y = 2; y < 34; y++) {
      const halb = 1 + y * breite;
      for (let x = Math.floor(cx - halb); x <= cx + halb; x++) {
        if (x < 0 || x >= W) continue;
        const u = farbe(b, x, y), a = 0.24 * (1 - y / 40);
        setze(b, x, y, Uint8Array.from([0, 1, 2].map(k => Math.round(c[k] * a + u[k] * (1 - a))).concat([255])));
      }
    }
  };
  // Scheinwerfer an der Traverse statt Kegeln: helle Punkte mit Hof
  for (const [x, c] of [[30, 'd2564e'], [58, 'e8a23d'], [134, 'e8a23d'], [162, '6f93ad']]) {
    for (let y = 3; y < 8; y++) for (let dx = -3; dx <= 3; dx++) {
      const u = farbe(b, x + dx, y), a = Math.max(0, 0.5 - Math.hypot(dx, y - 3) * 0.12), k = rgba(c);
      setze(b, x + dx, y, Uint8Array.from([0, 1, 2].map(i => Math.round(k[i] * a + u[i] * (1 - a))).concat([255])));
    }
    setze(b, x, 3, rgba('fff3d6')); setze(b, x - 1, 3, rgba(c)); setze(b, x + 1, 3, rgba(c));
  }
  // Traverse
  for (let x = 0; x < W; x++) { setze(b, x, 1, rgba(x % 4 < 2 ? '8d929a' : '4a4d52')); setze(b, x, 2, rgba('2a2b2f')); }
  // Publikum und Buehnenkante aus der Arena, zweimal nebeneinander
  for (let y = 31; y < H; y++) for (let x = 0; x < W; x++) setze(b, x, y, farbe(arena, (x + 24) % 96, y));
  // Stacks links und rechts, oben Pyro
  const stack = ox => {
    for (let y = 9; y < 31; y++) for (let x = ox; x < ox + 16; x++) {
      const rand = x === ox || x === ox + 15 || y === 9 || y === 30 || y === 20;
      const gitter = (x + y) % 2 === 0;
      setze(b, x, y, rgba(rand ? '0a0a0a' : gitter ? '2c2b30' : '1c1b20'));
    }
    for (let x = ox + 3; x < ox + 13; x++) { setze(b, x, 11, rgba('d9d4c7')); setze(b, x, 22, rgba('d9d4c7')); }
    legeAuf(b, feuerbild(16, 16, 60, ox + 3, 7), ox, -7);
  };
  stack(6); stack(170);
  // Buehnenkante, davor eine Feuerwand hinter dem Schriftzug
  for (let x = 0; x < W; x++) { setze(b, x, 30, rgba('5a5d63')); setze(b, x, 31, rgba('1c1b20')); }
  legeAuf(b, feuerbild(150, 34, 80, 5, 7), 21, -3);
  // Schriftzug, doppelt gross, mittig
  const logo = gross(schriftzug(), 2);
  legeAuf(b, logo, Math.floor((W - logo.w) / 2), 3);
  return b;
}

/* README-Icons: ein Emblem mit dunkler Kontur, damit es auf hellem und
   dunklem GitHub gleich gut steht. */
const SCHLOSS = [
  '.......CCCCCC.......',
  '......CC....CC......',
  '.....CC......CC.....',
  '.....CC......CC.....',
  '.....CC......CC.....',
  '.....CC......CC.....',
  '...CCCCCCCCCCCCCC...',
  '...CAAAAAAAAAAAAC...',
  '...CAAAAACCAAAAAC...',
  '...CAAAACCCCAAAAC...',
  '...CAAAAACCAAAAAC...',
  '...CAAAAACCAAAAAC...',
  '...CAAAAAAAAAAAAC...',
  '...CCCCCCCCCCCCCC...'
];
function mitKontur(b) {
  const o = leer(b.w + 2, b.h + 2);
  klebe(o, b, 1, 1);
  const k = rgba('0a0a0a');
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) {
    if (farbe(o, x, y)[3]) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < o.w && ny < o.h && farbe(o, nx, ny)[3] && hex(farbe(o, nx, ny)) !== '0a0a0a') { setze(o, x, y, k); break; }
    }
  }
  return o;
}
function readmeIcon(name) {
  if (name === 'Schloss') {
    const b = leer(20, 20);
    SCHLOSS.forEach((z, y) => [...z].forEach((r, x) => { if (DRUCK[r]) setze(b, x, 3 + y, DRUCK[r]); }));
    return gross(mitKontur(b), 2);
  }
  return gross(mitKontur(emblem(name)), 2);
}
const README_ICONS = { ansehen: 'Amplifier', funktionen: 'Barbell', einrichten: 'Hammer', sicherheit: 'Schloss', aufbau: 'Rack', tests: 'Reps', mitmachen: 'Riffs' };

/* Die sieben Rangszenen als Streifen: vier oben, drei unten mittig. */
function raengeStreifen() {
  const s = RAENGE.map(r => SZENE[r.id]()), L = 4, W = 4 * 96 + 3 * L, b = leer(W, 2 * 48 + L);
  s.forEach((bild, i) => {
    const reihe = i < 4 ? 0 : 1, n = reihe ? 3 : 4, start = Math.floor((W - (n * 96 + (n - 1) * L)) / 2);
    klebe(b, bild, start + (i - reihe * 4) * (96 + L), reihe * (48 + L));
  });
  return gross(b, 2);
}

/* Das Merch-Regal: vier Shirts mit Emblem, Gold und Platin, eine Reihe Aufnaeher. */
function merchStreifen() {
  const L = 4, W = 4 * 96 + 3 * L, b = leer(W, 60 + 8 + 24);
  const shirts = [['Molten', 'Plates'], ['Electric', 'Voltage'], ['Savage', 'Riffs'], ['Midnight', 'Anvil']];
  const breite = 4 * 64 + 3 * L + 8 + 2 * 48 + L;
  let x = Math.floor((W - breite) / 2);
  for (const [a, n] of shirts) {
    const s = shirt(STOFF[a], false);
    klebe(s, emblem(n), 22, 22);
    klebe(b, s, x, 0); x += 64 + L;
  }
  x += 8 - L;
  for (const id of ['gold', 'platin']) { klebe(b, award(id), x, 0); x += 48 + L; }
  const zeige = ['debuet', 'gigs-100', 'jam', 'tight', 'platten-squat-3', 'platten-deadlift-4', 'club', 'hangar',
    'gelenkig-1', 'km-1000', 'century', 'tour-1', 'soundcheck-4', 'serie-52'];
  const reihe = zeige.length * 24 + (zeige.length - 1) * L;
  zeige.forEach((id, i) => klebe(b, aufnaeher(id), Math.floor((W - reihe) / 2) + i * (24 + L), 68));
  return gross(b, 2);
}

/* ---------------- Bogen schreiben ---------------- */

function bogen(teile, w, h) {
  const b = leer(w * teile.length, h);
  teile.forEach((t, i) => klebe(b, t, i * w, 0));
  return b;
}

/** Keine zwei Kacheln duerfen gleich aussehen — sonst waere es wieder dasselbe Abzeichen. */
function eindeutig(teile, namen) {
  const gesehen = new Map();
  teile.forEach((t, i) => {
    const k = Buffer.from(t.px).toString('base64');
    if (gesehen.has(k)) throw new Error(`Gleiches Bild: ${gesehen.get(k)} und ${namen[i]}`);
    gesehen.set(k, namen[i]);
  });
  return teile;
}

// Die Gitarren im Bogen muessen genau die der App sein, in derselben Reihenfolge —
// sonst haengt im Rack das falsche Bild an der falschen Gitarre.
const gitarrenIds = GITARREN_LISTE.map(g => g.id);
if (GITARREN_SPEC.map(g => g.id).join() !== gitarrenIds.join()) {
  throw new Error(`Gitarren in tools/pixel-gitarren.mjs (${GITARREN_SPEC.map(g => g.id)}) und js/gitarren.js (${gitarrenIds}) passen nicht zusammen`);
}

/** Uebungsfiguren fuer die Hilfe im Kurs: je Uebung ein paar Bilder, Reihenfolge wie FIGUREN in js/kurs.js. */
const FIGUR_HALTUNGEN = { hinge: HINGE, getup: GETUP, swing2: SWING2, swing1: SWING1, goblet: GOBLET, press: PRESS };
if (FIGUREN.map(f => `${f.id}:${f.n}`).join() !== Object.entries(FIGUR_HALTUNGEN).map(([id, h]) => `${id}:${h.length}`).join()) {
  throw new Error('Figuren in tools/pixel-figur.mjs und FIGUREN in js/kurs.js passen nicht zusammen');
}
const figurenBogen = () => {
  const namen = Object.entries(FIGUR_HALTUNGEN).flatMap(([id, h]) => h.map(p => `${id} ${p.name}`));
  return bogen(eindeutig(Object.values(FIGUR_HALTUNGEN).flatMap(figurBilder), namen), FIGUR_B, FIGUR_H);
};

/** Die Banner-Motive der Anlaesse: je Motiv zwei Bilder nebeneinander, hintereinander im Bogen. */
if (ANLASS_KANTE !== MOTIV_KANTE) throw new Error('Kantenlaenge der Anlass-Motive in js/anlaesse.js und tools/pixel-anlaesse.mjs verschieden');
function anlassBogen() {
  const bilder = motivRaster(ANLASS_MOTIVE).flat();   // Motiv fuer Motiv, je zwei Bilder
  const b = leer(bilder.length * ANLASS_KANTE, ANLASS_KANTE);
  bilder.forEach((raster, i) => raster.forEach((zeile, y) => [...zeile].forEach((c, x) => {
    if (c === '.') return;
    if (!ANLASS_FARBEN[c]) throw new Error(`Anlass-Motiv: Farbe ${c} fehlt in der Palette`);
    setze(b, i * ANLASS_KANTE + x, y, rgba(ANLASS_FARBEN[c]));
  })));
  eindeutig(bilder.map((_, i) => { const t = leer(ANLASS_KANTE, ANLASS_KANTE); klebe(t, b, 0, 0, { x: i * ANLASS_KANTE, y: 0, w: ANLASS_KANTE, h: ANLASS_KANTE }); return t; }),
    ANLASS_MOTIVE.flatMap(m => [`${m} 1`, `${m} 2`]));
  return b;
}

/** Die 24 Tuerchen des Adventskalenders: je ein Bild 15×15, nebeneinander. */
if (ADV_ANZAHL !== ADV_TUEREN || ADV_RASTER.length !== ADV_TUEREN) throw new Error('Tuerchen in js/advent.js und tools/pixel-advent.mjs verschieden');
function adventBogen() {
  const b = leer(ADV_ANZAHL * ADV_KANTE, ADV_KANTE);
  ADV_RASTER.forEach((raster, i) => raster.forEach((zeile, y) => [...zeile].forEach((c, x) => {
    if (c === '.') return;
    if (!ADV_FARBEN[c]) throw new Error(`Advent-Motiv ${i + 1}: Farbe ${c} fehlt in der Palette`);
    setze(b, i * ADV_KANTE + x, y, rgba(ADV_FARBEN[c]));
  })));
  eindeutig(ADV_RASTER.map((_, i) => { const t = leer(ADV_KANTE, ADV_KANTE); klebe(t, b, 0, 0, { x: i * ADV_KANTE, y: 0, w: ADV_KANTE, h: ADV_KANTE }); return t; }),
    ADV_RASTER.map((_, i) => `Tuerchen ${i + 1}`));
  return b;
}

/** Curls for the Girls: Maehne des Haar-o-Meters (5 Stufen) und Feuerzeug (2 Flammen), nebeneinander. */
if (CU_KANTE !== CU_PX_KANTE || CU_MAEHNE !== CU_PX_MAEHNE || CU_FEUERZEUG !== CU_PX_FEUERZEUG) {
  throw new Error('Bildzahl oder Kantenlaenge in js/curls.js und tools/pixel-curls.mjs verschieden');
}
function curlsBogen() {
  const bilder = curlsRaster();
  const b = leer(bilder.length * CU_KANTE, CU_KANTE);
  bilder.forEach((raster, i) => raster.forEach((zeile, y) => [...zeile].forEach((c, x) => {
    if (c === '.') return;
    if (!CU_FARBEN[c]) throw new Error(`Curls-Bild: Farbe ${c} fehlt in der Palette`);
    setze(b, i * CU_KANTE + x, y, rgba(CU_FARBEN[c]));
  })));
  eindeutig(bilder.map((_, i) => { const t = leer(CU_KANTE, CU_KANTE); klebe(t, b, 0, 0, { x: i * CU_KANTE, y: 0, w: CU_KANTE, h: CU_KANTE }); return t; }),
    bilder.map((_, i) => i < CU_MAEHNE ? `Maehne ${i}` : `Feuerzeug ${i - CU_MAEHNE + 1}`));
  return b;
}

/** Saiten und Poster: sechs plus sechs Bilder, nebeneinander; die Poster in der Reihenfolge von js/sammlung.js. */
if (SM_KANTE !== SM_PX_KANTE || SM_SAITEN !== SM_PX_SAITEN || SM_POSTER !== SM_PX_POSTER || SM_SCHEIBEN !== SM_PX_SCHEIBEN || SM_POSTER_LISTE.map(p => p.id).join() !== SM_PX_IDS.join() || SM_SCHEIBEN_LISTE.map(s => s.id).join() !== SM_PX_SCHEIBEN_IDS.join()) {
  throw new Error('Saiten/Poster in js/sammlung.js und tools/pixel-sammlung.mjs verschieden');
}
function sammlungBogen() {
  const bilder = sammlungRaster();
  const b = leer(bilder.length * SM_KANTE, SM_KANTE);
  bilder.forEach((raster, i) => raster.forEach((zeile, y) => [...zeile].forEach((c, x) => {
    if (c === '.') return;
    if (!SM_FARBEN[c]) throw new Error(`Sammlung Bild ${i}: Farbe ${c} fehlt in der Palette`);
    setze(b, i * SM_KANTE + x, y, rgba(SM_FARBEN[c]));
  })));
  eindeutig(bilder.map((_, i) => { const t = leer(SM_KANTE, SM_KANTE); klebe(t, b, 0, 0, { x: i * SM_KANTE, y: 0, w: SM_KANTE, h: SM_KANTE }); return t; }),
    bilder.map((_, i) => i < SM_SAITEN ? `Saite ${i + 1}` : i < SM_SAITEN + SM_POSTER ? `Poster ${SM_PX_IDS[i - SM_SAITEN]}` : `Scheibe ${SM_PX_SCHEIBEN_IDS[i - SM_SAITEN - SM_POSTER]}`));
  return b;
}

function kutteBogen() {
  const ids = KT_LOOK_IDS.map(l => l.id);
  if (Object.keys(KT_LOOKS).join() !== ids.join()) {
    throw new Error(`Looks in tools/pixel-kutte.mjs (${Object.keys(KT_LOOKS)}) und js/kuttenansicht.js (${ids}) passen nicht zusammen`);
  }
  const bilder = [], namen = [];
  for (const id of ids) {
    const farben = ktPalette(id);
    ktRaster().forEach((zeilen, i) => {
      const k = leer(KT_B, KT_H);
      if (zeilen.length !== KT_H || zeilen.some(z => z.length !== KT_B)) throw new Error(`Kutte ${id} ${i}: Raster muss ${KT_B}×${KT_H} sein`);
      zeilen.forEach((zeile, y) => [...zeile].forEach((c, x) => {
        if (c === '.') return;
        if (!farben[c]) throw new Error(`Kutte ${id} ${i}: Farbe ${c} fehlt in der Palette`);
        setze(k, x, y, rgba(farben[c]));
      }));
      bilder.push(k); namen.push(`${id} ${i ? 'hinten' : 'vorne'}`);
    });
  }
  eindeutig(bilder, namen);
  return bogen(bilder, KT_B, KT_H);
}

function backpatchBogen() {
  if (BP_BILDER.map(b => b.id).join() !== BACKPATCHES.join()) {
    throw new Error(`Rueckenpatches in tools/pixel-backpatches.mjs (${BP_BILDER.map(b => b.id)}) und js/backpatches.js (${BACKPATCHES}) passen nicht zusammen`);
  }
  const kacheln = BP_BILDER.map(bild => {
    const farben = bpPalette(bild), k = leer(BP_KANTE, BP_KANTE);
    bpRaster(bild).forEach((zeile, y) => [...zeile].forEach((c, x) => {
      if (c === '.') return;
      if (!farben[c]) throw new Error(`Rueckenpatch ${bild.id}: Farbe ${c} fehlt in der Palette`);
      setze(k, x, y, rgba(farben[c]));
    }));
    return k;
  });
  eindeutig(kacheln, BACKPATCHES);
  return bogen(kacheln, BP_KANTE, BP_KANTE);
}

const ausgaben = {
  'assets/pixel/kutte.png': kutteBogen(),
  'assets/pixel/backpatches.png': backpatchBogen(),
  'assets/pixel/aufnaeher.png': bogen(eindeutig(BILDER.map(aufnaeher), BILDER), 24, 24),
  'assets/pixel/gitarren.png': bogen(eindeutig(gitarrenBilder(), gitarrenIds), 24, 56),
  'assets/pixel/boss.png': endgegner(),
  'assets/pixel/figuren.png': figurenBogen(),
  'assets/pixel/lagerfeuer.png': lagerfeuer(),
  'assets/pixel/logo.png': schriftzug(),
  'icons/icon-180.png': iconIn(180),
  'icons/icon-192.png': iconIn(192),
  'icons/icon-512.png': iconIn(512),
  'icons/icon-1024.png': iconIn(1024),
  'assets/readme/banner.png': gross(banner(), 4),
  'assets/readme/raenge.png': raengeStreifen(),
  'assets/readme/merch.png': merchStreifen(),
  ...Object.fromEntries(Object.entries(README_ICONS).map(([k, n]) => [`assets/readme/i-${k}.png`, readmeIcon(n)])),
  'assets/pixel/shirts.png': bogen(ADJ.flatMap(a => { if (!STOFF[a]) throw new Error(`Kein Stoff fuer ${a}`); return [shirt(STOFF[a], false), shirt(STOFF[a], true)]; }), SHIRT_W, SHIRT_H),
  'assets/pixel/anlaesse.png': anlassBogen(),
  'assets/pixel/advent.png': adventBogen(),
  'assets/pixel/curls.png': curlsBogen(),
  'assets/pixel/sammlung.png': sammlungBogen(),
  'assets/pixel/embleme.png': bogen(eindeutig(NOMEN.map(emblem), NOMEN), 20, 20),
  'assets/pixel/platten.png': bogen([...PLATTEN, ...KUGEL_PLATTEN].map(p => award(p.id)), AWARD_W, AWARD_H),
  'assets/pixel/raenge.png': bogen(RAENGE.map(r => { const f = SZENE[r.id]; if (!f) throw new Error(`Keine Szene fuer ${r.id}`); return f(); }), 96, 48)
};

if (process.argv.includes('--pruefe')) {
  // Verglichen werden die Pixel, nicht die Bytes: ein anderes zlib darf
  // anders packen, solange dasselbe Bild herauskommt.
  const abweichend = Object.entries(ausgaben).filter(([name, soll]) => {
    try {
      const ist = lies(join(WURZEL, name));
      return ist.w !== soll.w || ist.h !== soll.h || Buffer.compare(Buffer.from(ist.px), Buffer.from(soll.px)) !== 0;
    } catch { return true; }
  }).map(([name]) => name);
  if (abweichend.length) {
    console.log(`Pixel-Boegen veraltet: ${abweichend.join(', ')} — bitte "node tools/pixel.mjs" ausfuehren.`);
    process.exit(1);
  }
  console.log('Pixel-Boegen passen zu den Quellen.');
  process.exit(0);
}

for (const [name, b] of Object.entries(ausgaben)) {
  mkdirSync(dirname(join(WURZEL, name)), { recursive: true });
  writeFileSync(join(WURZEL, name), kodiere(b));
}
console.log(`assets/pixel/aufnaeher.png  ${BILDER.length} × 24×24, alle verschieden`);
console.log(`assets/pixel/raenge.png     ${RAENGE.length} × 96×48`);
console.log('assets/pixel/boss.png       4 × 24×24');
console.log(`assets/pixel/figuren.png    ${FIGUREN.reduce((a, f) => a + f.n, 0)} × ${FIGUR_B}×${FIGUR_H}`);
console.log('assets/pixel/lagerfeuer.png  2 × 24×24 Gegner, 3 × 16×18 Roadie');
console.log(`assets/pixel/gitarren.png ${gitarrenIds.length} × 24×56, alle verschieden`);
console.log(`assets/pixel/shirts.png     ${ADJ.length} × 2 × ${SHIRT_W}×${SHIRT_H}`);
console.log(`assets/pixel/embleme.png    ${NOMEN.length} × 20×20, alle verschieden`);
console.log(`assets/pixel/anlaesse.png  ${ANLASS_MOTIVE.length} × 2 × ${ANLASS_KANTE}×${ANLASS_KANTE}`);
console.log(`assets/pixel/advent.png   ${ADV_ANZAHL} × ${ADV_KANTE}×${ADV_KANTE}, alle verschieden`);
console.log(`assets/pixel/curls.png     ${CU_MAEHNE} Maehnen + ${CU_FEUERZEUG} Flammen × ${CU_KANTE}×${CU_KANTE}`);
console.log(`assets/pixel/sammlung.png  ${SM_SAITEN} Saiten + ${SM_POSTER} Poster + ${SM_SCHEIBEN} Scheiben × ${SM_KANTE}×${SM_KANTE}, alle verschieden`);
console.log(`assets/pixel/kutte.png         ${KT_LOOK_IDS.length} Looks × 2 × ${KT_B}×${KT_H} (vorne, hinten)`);
console.log(`assets/pixel/backpatches.png ${BACKPATCHES.length} × ${BP_KANTE}×${BP_KANTE}, alle verschieden`);
console.log(`assets/pixel/platten.png    ${PLATTEN.length + KUGEL_PLATTEN.length} × ${AWARD_W}×${AWARD_H}`);
console.log('assets/pixel/logo.png, icons/icon-*.png, assets/readme/*.png');
