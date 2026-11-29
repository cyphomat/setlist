// Eine Seltenheitsskala fuer alles, was selten sein kann (Vorbild: Backstage): sechs Stufen,
// grau, weiss, gruen, blau, lila, gelb, als CSS-Variablen `--sel-<stufe>` in css/style.css
// (in beiden Themen mit lesbarem Kontrast). Hier steht nur, welche Sache auf welche Stufe faellt.
//
// Plektren der Drops: gewoehnlich weiss, selten blau, episch lila, die Zugabe gelb. Der Lohn einer
// Quest steht fuer die Stufe der Quest: episch lila, legendaer gelb. Die Gurt-Plektren je Uebung
// kennen keine Seltenheit und bleiben ohne.
//
// Reine Funktionen, kein I/O. Die Texte stehen in i18n.js (selt.*).

export const SELTEN_STUFEN = ['grau', 'weiss', 'gruen', 'blau', 'lila', 'gelb'];

const PLEKTRUM = { g: 'weiss', s: 'blau', e: 'lila', z: 'gelb' };
const QUEST = { e: 'lila', l: 'gelb' };

/**
 * Die Seltenheit eines Drop-Plektrums: Kennung der Skala oder null. `questStufe` ist bei Quest-Lohn
 * (Stufe 'q') die Stufe der Quest ('e' oder 'l'); ohne sie bleibt ein Quest-Lohn lila, das Mindeste.
 */
export function plektrum(stufe, questStufe = null) {
  if (stufe === 'q') return QUEST[questStufe] || 'lila';
  return PLEKTRUM[stufe] || null;
}

/** Die Seltenheit einer Quest ('e' episch, 'l' legendaer). */
export const quest = stufe => QUEST[stufe] || null;

/** Wie selten: Platz in der Skala (0 = grau), -1 wenn unbekannt. Zum Sortieren. */
export const rang = id => SELTEN_STUFEN.indexOf(id);
