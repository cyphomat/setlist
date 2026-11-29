// Die Vitrine: die seltenen Plektren (episch, die Zugaben und der Lohn der Quests), die schon verdient
// sind, gross und an einem Ort — Drop fuer Drop, ueber alle Monate. Dazu das Lieblingsplektrum, das
// vorn steht. Nichts davon wird gespeichert, ausser welches Plektrum das Lieblingsplektrum ist:
// das gehoert nur dem Geraet (app.js).
//
// Reine Funktionen, kein I/O.

import { dropsBis, dropStand } from './drops.js';
import { plektrum as seltenheit, rang } from './seltenheit.js';

/** Ab dieser Seltenheit gehoert ein Plektrum in die Vitrine: lila ("episch") und gelb. */
export const AB = 'lila';

/**
 * Die Vitrine (das Lieblingsplektrum gehoert immer hinein, auch ein gewoehnliches): [{ id, p, drop, seltenheit }], das Lieblingsplektrum zuerst, dann das seltenste,
 * dann das juengste. `p` ist das Plektrum mit `verdient`; `drop` die Kennung des Drops.
 */
export function vitrine(logs = [], heute = new Date(), { fav = null, wirkungen = {}, drops = null } = {}) {
  const liste = [];
  for (const d of (drops || dropsBis(heute))) {
    const stand = dropStand(d, logs, { wirkungen });
    const qStufe = Object.fromEntries(stand.quests.map(q => [q.id, q.stufe]));
    for (const p of stand.plektren) {
      if (!p.verdient) continue;
      const s = seltenheit(p.stufe, p.quest ? qStufe[p.quest] : null);
      // Das Lieblingsplektrum steht immer drin, auch ein gewoehnliches
      if (s && (rang(s) >= rang(AB) || p.id === fav)) liste.push({ id: p.id, p, drop: d.id, seltenheit: s });
    }
  }
  return liste.sort((a, b) =>
    (b.id === fav) - (a.id === fav) || rang(b.seltenheit) - rang(a.seltenheit) || b.p.verdient.localeCompare(a.p.verdient) || a.id.localeCompare(b.id));
}
