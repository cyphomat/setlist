// Eine Datei herausgeben: am Handy ueber das Teilen-Blatt, sonst als
// Download. Das Teilen-Blatt ist der Weg in iCloud Drive, Google Drive oder
// Dropbox, ohne dass die App einen davon kennt — und der einzige Weg aus der
// iOS-Home-Bildschirm-App, wo Download-Links verpuffen.
//
// Die Umgebung kommt als Parameter herein, damit die Regel pruefbar ist.

const browser = () => ({ nav: navigator, win: window, laden: herunterladen });

export const baueDatei = (text, name, typ) => new File([text], name, { type: `${typ};charset=utf-8` });

/** Touch-Geraet (oder Home-Bildschirm-App), dessen Teilen-Blatt die Datei nimmt. */
export function teilbar(datei, { nav, win } = browser()) {
  const anfassbar = nav.standalone === true || !!(win.matchMedia && win.matchMedia('(pointer: coarse)').matches);
  return anfassbar && !!(nav.canShare && nav.canShare({ files: [datei] }));
}

function herunterladen(datei) {
  const url = URL.createObjectURL(datei);
  const a = document.createElement('a');
  a.href = url; a.download = datei.name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/**
 * Gibt 'geteilt', 'geladen', 'abgebrochen' oder 'nochmal' zurueck.
 * iOS oeffnet das Blatt nur kurz nach einem Tipp. Hat das Sammeln laenger
 * gedauert, sagt 'nochmal' (nur mit nochmal: true): Datei behalten und beim
 * naechsten Tipp ohne Wartezeit erneut herausgeben. Lehnt das Geraet die
 * Datei ab (Android), wird heruntergeladen; in der Home-Bildschirm-App kommt
 * stattdessen der Fehler, weil ein Download dort nichts taete.
 */
export async function gibDatei(datei, { nochmal = false } = {}, env = browser()) {
  const { nav } = env;
  if (teilbar(datei, env)) {
    const frisch = !!(nav.userActivation && nav.userActivation.isActive);
    try {
      await nav.share({ files: [datei] });
      return 'geteilt';
    } catch (e) {
      if (e && e.name === 'AbortError') return 'abgebrochen';
      if (nochmal && !frisch && e && e.name === 'NotAllowedError') return 'nochmal';
      if (nav.standalone === true) throw e;
    }
  }
  env.laden(datei);
  return 'geladen';
}
