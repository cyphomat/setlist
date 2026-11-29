// Gitarrenklang fuer das Riff-Spiel: verzerrte Power-Chords aus Web Audio, keine Dateien.
//
// Eine Note sind drei Saegezahn-Oszillatoren (Grundton, Quinte, Oktave), leicht
// gegeneinander verstimmt, durch eine harte Verzerrung, einen Hochpass (90 Hz)
// und einen Tiefpass (3200 Hz). Der Klang ist dem Zugabe-Knopf von Roadie
// nachgebaut. Die Obertoene tragen auch durch einen Handylautsprecher, ein
// Sinus der tiefen Saite taete das nicht.
//
// Kein eigener AudioContext: app.js legt genau einen an (nach einer Geste) und
// reicht ihn herein. Hier entstehen nur Knoten.
//
// Die Audio-Kette ist im Browser zu pruefen, nicht im Test. Getestet ist die
// Umschaltung der Audio-Sitzung (wiedergabeModus) und, in riffs.js, die Daten.

import { RIFFS, frequenz } from './riffs.js';

/** Obertoene je Note: [Frequenzfaktor, Verstimmung in Cent]. */
export const AKKORD = [[1, 0], [1.5, 4], [2, -3]];

/**
 * Die Verstaerkerkette: Eingang `ein` (verzerrt) und `aus` (der Pegel am Ende, an
 * dem auch Kick und Snare haengen), `aus` geht an `ziel`.
 */
export function stimme(ac, ziel = ac.destination, pegel = 0.22) {
  const aus = ac.createGain(); aus.gain.value = pegel; aus.connect(ziel);
  const ws = ac.createWaveShaper(), n = 1024, kurve = new Float32Array(n), k = 60;
  for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; kurve[i] = (1 + k) * x / (1 + k * Math.abs(x)); }
  ws.curve = kurve; ws.oversample = '4x';
  const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
  const amp = ac.createGain(); amp.gain.value = 0.5;
  ws.connect(hp); hp.connect(lp); lp.connect(amp); amp.connect(aus);
  return { ein: ws, aus };
}

/** Eine Note (Power-Chord) mit Anschlag und Ausklang: `hz`, `dauer` in Sekunden, `start` auf der Uhr des Kontexts. */
export function note(ac, st, hz, dauer, start = ac.currentTime) {
  for (const [mul, cent] of AKKORD) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = hz * mul; o.detune.value = cent;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(0.35, start + 0.008);
    g.gain.setValueAtTime(0.35, start + dauer * 0.6);
    g.gain.linearRampToValueAtTime(0, start + dauer);
    o.connect(g); g.connect(st.ein);
    o.start(start); o.stop(start + dauer + 0.02);
  }
}

function kick(ac, st, at) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(40, at + 0.12);
  g.gain.setValueAtTime(0.9, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
  o.connect(g); g.connect(st.aus); o.start(at); o.stop(at + 0.18);
}

function snare(ac, st, at) {
  const laenge = 0.14, b = ac.createBuffer(1, Math.round(ac.sampleRate * laenge), ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'highpass'; f.frequency.value = 1200; g.gain.value = 0.5;
  s.connect(f); f.connect(g); g.connect(st.aus); s.start(at);
}

/**
 * Ein Riff mit Kick und Snare und einem Schlussakkord. Gibt zurueck, wie viele
 * Sekunden es klingt (ab jetzt), damit der Aufrufer die Audio-Sitzung erst danach
 * zurueckstellt.
 */
export function riff(ac, st, r = RIFFS[0], start = ac.currentTime + 0.08) {
  const schlag = 60 / r.bpm;
  let t = start;
  for (const [bund, laenge] of r.s) { const d = laenge * schlag; note(ac, st, frequenz(bund), d, t); t += d; }
  for (let x = start, i = 0; x < t - 0.01; x += schlag / 2, i++) { if (i % 2 === 0) kick(ac, st, x); if (i % 4 === 2) snare(ac, st, x); }
  for (const [mul, cent] of AKKORD) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = frequenz(0) * mul; o.detune.value = cent;
    g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 2.4);
    o.connect(g); g.connect(st.ein); o.start(t); o.stop(t + 2.5);
  }
  kick(ac, st, t); snare(ac, st, t);
  return (t - start) + 2.5 + 0.08;
}

/**
 * Auf dem iPhone schaltet der Stumm-Schalter Web Audio ab. Mit der Audio-Sitzung
 * 'playback' hoert man das Spiel trotzdem; 'auto' stellt den Normalzustand wieder
 * her. Nur fuer das Spiel, die Signaltoene im Training bleiben beim Stumm-Schalter
 * leise und mischen sich neben Musik. Gibt zurueck, ob der Browser das kann.
 */
export function wiedergabeModus(an, nav = globalThis.navigator) {
  try {
    if (!nav || !nav.audioSession) return false;
    nav.audioSession.type = an ? 'playback' : 'auto';
    return true;
  } catch { return false; }
}
