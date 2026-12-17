// Das Tourposter zur Aftershow: ein Hochkant-Bild im Story-Format. Zeichnet nur,
// was es fertig beschriftet bekommt — Zahlen kommen aus aftershow.js, Worte aus i18n.js.
//
// Feste Farben statt Thema: das Bild soll auf jedem Telefon gleich aussehen.

export const BREITE = 1080, HOEHE = 1920;
const FARBE = { bg: '#0c0c0e', fg: '#f2f0ec', muted: '#a7a3ab', line: '#3a373f', akzent: '#e8a23d', rost: '#c8763f' };
const ANTON = 'Anton, Impact, sans-serif';
const OSWALD = 'Oswald, "Arial Narrow", sans-serif';
const EDDING = '"Permanent Marker", cursive';
const RAND = 80, INNEN = BREITE - 2 * RAND;

export async function ladeSchriften(fonts = document.fonts) {
  // Ohne Ladung zeichnet der Canvas still in der Ersatzschrift.
  await Promise.all([`40px Anton`, `600 40px Oswald`, `40px "Permanent Marker"`].map(f => fonts.load(f).catch(() => {})));
}

/** Text in die Breite einpassen: erst kleiner, notfalls gestaucht. */
function schreibe(g, text, x, y, { groesse, schrift, farbe = FARBE.fg, breite = INNEN, aus = 'center', gewicht = '' }) {
  let px = groesse;
  const setze = () => { g.font = `${gewicht} ${px}px ${schrift}`; };
  setze();
  while (g.measureText(text).width > breite && px > groesse / 2) { px -= 2; setze(); }
  g.fillStyle = farbe;
  g.textAlign = aus;
  g.fillText(text, x, y, breite);
}

function linie(g, y) {
  g.fillStyle = FARBE.line;
  g.fillRect(RAND, y, INNEN, 3);
}

/**
 * inhalt: { kicker, ueber, titel, kopf, daten: [{ monat, gigs, boss }], zahlen: [{ wert, wort }],
 *           hit: { wort, text } | null, fuss }
 */
export function zeichnePoster(canvas, inhalt) {
  canvas.width = BREITE; canvas.height = HOEHE;
  const g = canvas.getContext('2d');
  const mitte = BREITE / 2;
  g.fillStyle = FARBE.bg;
  g.fillRect(0, 0, BREITE, HOEHE);
  g.strokeStyle = FARBE.akzent;
  g.lineWidth = 6;
  g.strokeRect(32, 32, BREITE - 64, HOEHE - 64);
  g.textBaseline = 'alphabetic';

  schreibe(g, inhalt.kicker.toUpperCase(), mitte, 150, { groesse: 56, schrift: OSWALD, gewicht: '600', farbe: FARBE.muted });
  schreibe(g, inhalt.ueber, mitte, 250, { groesse: 52, schrift: EDDING, farbe: FARBE.rost });
  schreibe(g, inhalt.titel.toUpperCase(), mitte, 450, { groesse: 170, schrift: ANTON, farbe: FARBE.akzent });

  linie(g, 500);
  schreibe(g, inhalt.kopf.toUpperCase(), mitte, 580, { groesse: 46, schrift: ANTON });

  // Die Tourdaten stehen mittig im freien Feld, egal ob ein Monat oder zwoelf.
  const oben = 620, unten = 1390, n = inhalt.daten.length;
  const hoehe = Math.min(90, (unten - oben) / Math.max(1, n));
  const start = oben + (unten - oben - n * hoehe) / 2;
  const px = Math.round(hoehe * 0.62);
  inhalt.daten.forEach((d, i) => {
    const y = start + i * hoehe + hoehe * 0.72;
    schreibe(g, d.monat.toUpperCase(), RAND, y, { groesse: px, schrift: ANTON, aus: 'left', breite: 260 });
    if (d.boss) schreibe(g, d.boss, mitte, y, { groesse: Math.round(px * 0.7), schrift: EDDING, farbe: FARBE.rost, breite: 440 });
    schreibe(g, d.gigs, BREITE - RAND, y, { groesse: px, schrift: OSWALD, gewicht: '600', farbe: FARBE.muted, aus: 'right', breite: 250 });
  });

  linie(g, 1420);
  const spalte = INNEN / Math.max(1, inhalt.zahlen.length);
  inhalt.zahlen.forEach((z, i) => {
    const x = RAND + spalte * (i + 0.5);
    schreibe(g, z.wert, x, 1560, { groesse: 110, schrift: ANTON, farbe: FARBE.akzent, breite: spalte - 30 });
    schreibe(g, z.wort.toUpperCase(), x, 1615, { groesse: 38, schrift: OSWALD, gewicht: '600', farbe: FARBE.muted, breite: spalte - 30 });
  });

  if (inhalt.hit) {
    schreibe(g, inhalt.hit.wort, mitte, 1715, { groesse: 40, schrift: EDDING, farbe: FARBE.rost });
    schreibe(g, inhalt.hit.text, mitte, 1785, { groesse: 58, schrift: OSWALD, gewicht: '600' });
  }
  schreibe(g, inhalt.fuss, mitte, 1850, { groesse: 30, schrift: OSWALD, gewicht: '600', farbe: FARBE.muted });
}

/** Das Poster als PNG-Datei. */
export async function posterDatei(inhalt, name) {
  await ladeSchriften();
  const canvas = document.createElement('canvas');
  zeichnePoster(canvas, inhalt);
  const blob = await new Promise(ok => canvas.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('canvas.toBlob');
  return new File([blob], name, { type: 'image/png' });
}
