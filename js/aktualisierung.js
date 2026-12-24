// Laeuft dieser Fork noch auf einem alten Stand?
//
// Wer die App selbst betreibt, hat das Repo geforkt. Ein Fork bekommt von
// sich aus nie mit, dass am Original weitergearbeitet wurde — er bleibt
// stehen, wo er abgezweigt ist, und niemand merkt es. Deshalb vergleicht
// die App ihre eigene Version mit der des Originals und sagt Bescheid.
//
// Bewusst nur ein Hinweis: aktualisiert wird von Hand ueber GitHub
// ("Sync fork"). Ein Fork, der sich selbst ueberschreibt, waere eine
// Fernsteuerung fremder Repos.

// Das Original, von dem alle Forks abstammen.
export const URSPRUNG = { owner: 'cyphomat', repo: 'setlist' };

/**
 * Versionen haben die Form JJJJ-MM-TT.N — Datum plus laufende Nummer am Tag.
 * Zerlegt in beides, damit .100 nicht vor .75 einsortiert wird, wie es ein
 * reiner Zeichenkettenvergleich taete.
 */
function zerlege(v) {
  const m = /^(\d{4}-\d{2}-\d{2})(?:\.(\d+))?$/.exec(String(v ?? '').trim());
  return m ? { datum: m[1], nummer: m[2] ? Number(m[2]) : 0 } : null;
}

/**
 * -1, 0, 1 — wie ein ueblicher Vergleich. Ist eine der beiden Angaben
 * unbrauchbar, kommt 0 zurueck: unbekannt heisst nicht "veraltet".
 */
export function vergleiche(a, b) {
  const x = zerlege(a), y = zerlege(b);
  if (!x || !y) return 0;
  if (x.datum !== y.datum) return x.datum < y.datum ? -1 : 1;
  if (x.nummer !== y.nummer) return x.nummer < y.nummer ? -1 : 1;
  return 0;
}

/** Gibt es oben etwas Neueres als hier? */
export function istVeraltet(laufend, oben) {
  return vergleiche(laufend, oben) === -1;
}

/**
 * Laeuft die App ueberhaupt als Fork? Auf der Seite des Originals waere der
 * Hinweis sinnlos — dort ist man selbst die Quelle. Erkannt an der Adresse:
 * GitHub Pages eines Nutzers liegen unter <nutzer>.github.io.
 */
export function istFork(host, owner = URSPRUNG.owner) {
  const h = String(host ?? '').toLowerCase();
  if (!h.endsWith('.github.io')) return false;          // lokal oder woanders
  return h !== `${String(owner).toLowerCase()}.github.io`;
}

/* ---------- Wer, wo, wohin mit Feedback ---------- */

const GITHUB = 'https://github.com';

/** Der Autor — nur als GitHub-Handle, ohne Klarnamen. */
export const AUTOR = { name: '@cyphomat', url: `${GITHUB}/cyphomat` };

/** Fehler und Wuensche gehen immer ans Original, auch aus einem Fork. */
export const ISSUES = `${GITHUB}/${URSPRUNG.owner}/${URSPRUNG.repo}/issues`;

/**
 * Die Formulare unter .github/ISSUE_TEMPLATE/. Der Link fuellt die Fassung
 * vor, damit sie im Fehlerbericht nicht fehlt. Nur die Datumsversion geht
 * mit — nichts aus den Daten. Ist keine bekannt (oder sieht der Wert nicht
 * nach einer Version aus), bleibt das Feld leer.
 */
export const issueFehler = (version) => {
  const v = String(version ?? '');
  const fassung = /^\d{4}-\d{2}-\d{2}(\.\d+)?$/.test(v) ? `&version=${encodeURIComponent(v)}` : '';
  return `${ISSUES}/new?template=fehler.yml${fassung}`;
};
export const issueIdee = () => `${ISSUES}/new?template=idee.yml`;

/**
 * Wo der Quelltext dieser laufenden Fassung liegt. Im Fork ist das der
 * Fork — wer dort etwas aendert, soll seinen eigenen Code finden. Erkannt
 * wie bei istFork an der Pages-Adresse: <nutzer>.github.io/<repo>/, bei
 * einer Nutzerseite direkt auf der Wurzel heisst das Repo <nutzer>.github.io.
 * Lokal oder unter fremder Domain gibt es nichts zu erkennen: das Original.
 */
export function quelltext(host, pfad = '/') {
  const original = `${GITHUB}/${URSPRUNG.owner}/${URSPRUNG.repo}`;
  if (!istFork(host)) return original;
  const h = String(host).toLowerCase();
  const nutzer = h.slice(0, -'.github.io'.length);
  // Nur was in GitHub-Namen vorkommen darf — sonst lieber das Original.
  if (!/^[a-z0-9-]+$/.test(nutzer)) return original;
  const erstes = String(pfad ?? '/').split('/').filter(Boolean)[0] || '';
  const repo = erstes && !/\.[a-z0-9]+$/i.test(erstes) ? erstes : h;
  if (!/^[A-Za-z0-9._-]+$/.test(repo)) return original;
  return `${GITHUB}/${nutzer}/${repo}`;
}

/** Die Lizenzdatei neben dem Quelltext. */
export const lizenz = (host, pfad) => `${quelltext(host, pfad)}/blob/main/LICENSE`;

/**
 * Ob ein Cache von Setlist stammt. Alle Apps unter derselben Herkunft teilen sich
 * den Cache-Speicher; fremde bleiben liegen. 'lifty-' ist der alte Name.
 * sw.js ist kein Modul und fuehrt dieselbe Regel selbst (tests/sw.test.js vergleicht).
 */
export const eigenerCache = name => /^(setlist|lifty)-/.test(String(name));
