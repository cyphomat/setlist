// Ausfuehren: jsc --module-file=tests/talentansicht.test.js
import * as V from '../js/talentansicht.js';
import * as T from '../js/talente.js';
import { t, TEXTE } from '../js/i18n.js';

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);

const liste = T.aeste([]);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const lokal = (o, sp) => (o && (o[sp] || o.de)) || '';
const stand = (ids = [], frei = 0, pk = []) => {
  const haben = T.besitz(ids.map((id, i) => T.eintrag(id, `2026-11-${10 + i}`)), liste);
  return { liste, haben, w: T.wirkungen(haben, liste), pk: { gesamt: pk.reduce((s, p) => s + p.punkte, 0), liste: pk }, frei };
};
const c = (extra = {}) => ({ t, lokal, datum: d => d, esc, sp: 'de', ...extra });
const zaehle = (html, re) => (html.match(re) || []).length;

print('\n--- Punktequellen ---');
const pk = [{ art: 'quest', datum: '2026-11-01', punkte: 2 }, { art: 'advent', datum: '2026-12-02', punkte: 1 }, { art: 'quest', datum: '2026-11-09', punkte: 1 }, { art: 'glueck', datum: '2026-11-12', punkte: 1 }];
const q = V.quellen(pk);
eq('drei Quellen', q.length, 3);
eq('die ergiebigste zuerst', q[0].art, 'quest');
eq('Quests: zwei mal, drei Punkte', `${q[0].n}/${q[0].punkte}`, '2/3');
eq('ohne Punkte keine Quellen', V.quellen([]).length, 0);
eq('kaputte Eintraege stoeren nicht', V.quellen([null, {}, { art: 'quest', punkte: 1 }]).length, 1);

print('\n--- Zustand eines Knotens ---');
const k = id => liste.flatMap(a => a.knoten).find(x => x.id === id);
const basis = ['kraft-1', 'kraft-2', 'kraft-3'];
eq('frei mit Punkten', V.zustand(k('kraft-1'), stand([], 1)), 'kann');
eq('zu wenig Punkte', V.zustand(k('kraft-1'), stand([], 0)), 'punkte');
eq('Voraussetzung fehlt', V.zustand(k('kraft-3'), stand([], 9)), 'braucht');
eq('anderer Weg', V.zustand(k('kraft-g2'), stand([...basis, 'kraft-g1'], 9)), 'weg');

print('\n--- Seite ---');
const html = V.talenteHtml(stand([...basis, 'kraft-g1'], 3, pk), c());
const knoten = liste.flatMap(a => a.knoten).length;
eq('ein Knoten je Talent', zaehle(html, /class="tal-knoten[^"]*" data-knoten=/g), knoten);
eq('ein Kasten je Ast', zaehle(html, /class="tal-astbox"/g), liste.length);
eq('eine Weggabelung je Basis-Ast', zaehle(html, /class="tal-wahl"/g), T.BASIS.length);
eq('ein "oder" je Weggabelung', zaehle(html, /class="tal-oder"/g), T.BASIS.length);
eq('ein Meister je Basis-Ast', zaehle(html, /tal-knoten[^"]* meister/g), T.BASIS.length);
eq('Synergien: alle vier da', zaehle(html, /data-syn=/g), T.SYNERGIEN.length);
eq('drei Punktequellen in der Liste', zaehle(html, /<li><span>[^<]*· \d+×<\/span>/g), 3);
ok('gekaufte Knoten tragen "da"', /tal-knoten da[^"]*" data-knoten="kraft-g1"/.test(html));
ok('der andere Weg ist "weg"', /tal-knoten weg wahl" data-knoten="kraft-g2"/.test(html));
const reich = V.talenteHtml(stand([...basis, 'kraft-g1'], 9, pk), c());
ok('Kaufknopf nur bei freien Knoten', /data-talent="kraft-m"/.test(reich) && !/data-talent="kraft-g2"/.test(reich) && !/data-talent="kraft-1"/.test(reich));
ok('zu wenig Punkte: kein Kaufknopf fuer den Meister', !/data-talent="kraft-m"/.test(html));
eq('ein Kaufknopf je freiem Knoten', zaehle(html, /data-talent=/g), liste.flatMap(a => a.knoten).filter(x => V.zustand(x, stand([...basis, 'kraft-g1'], 3, pk)) === 'kann').length);
ok('Titel steht oben', html.includes(t('tal.titelZeile', { liste: '' }).split(':')[0] || ''));
ok('die Punkte stehen oben', html.includes('<b>3</b>'));
ok('ohne Hervorhebung kein "frisch"', !html.includes('frisch'));
ok('mit Hervorhebung genau ein "frisch"', zaehle(V.talenteHtml(stand([], 1), c({ frisch: 'kraft-1' })), /tal-knoten[^"]* frisch/g) === 1);
ok('englisch geht auch', V.talenteHtml(stand([], 1), c({ sp: 'en' })).includes('Iron master'));
ok('keine rohen Texte aus Daten ohne Escaping', !V.talenteHtml(stand([], 1), c({ lokal: () => '<b>x</b>' })).includes('<b>x</b>'));
ok('Ast-Stand: von zwei Wegen zaehlt einer', V.talenteHtml(stand([], 0), c()).includes(t('tal.astStand', { n: 0, gesamt: 5 })));
ok('ohne Punkte steht die Erklaerung', V.talenteHtml(stand([], 0), c()).includes(t('tal.keineQuelle')));

print('\n--- Texte ---');
const keys = ['tal.astStand', 'tal.wahlKopf', 'tal.quellen', 'tal.keineQuelle', 'tal.syn', 'tal.synFine', 'tal.synAn', 'tal.synAus', 'tal.oder', 'tal.weg', 'tal.meisterLbl'];
ok('alle Schluessel deutsch und englisch', keys.every(x => TEXTE.de[x] && TEXTE.en[x]));
ok('gleiche Platzhalter', keys.every(x => (TEXTE.de[x].match(/\{\w+\}/g) || []).sort().join() === (TEXTE.en[x].match(/\{\w+\}/g) || []).sort().join()));

print('\n--- Titelwahl ---');
{
  const mit = V.talenteHtml(stand(['kraft-1', 'kraft-2', 'kraft-3', 'kraft-g1', 'kraft-m'], 0, pk), c({ titelWahl: 'kraft-m' }));
  ok('Auswahl ist da', /<select data-titel/.test(mit));
  ok('"ohne Titel" ist die erste Option', /<option value="">ohne Titel<\/option>/.test(mit));
  ok('der gewaehlte Titel ist markiert', /<option value="kraft-m" selected>Eisenmeister<\/option>/.test(mit));
  ok('ohne Wahl nichts markiert', !/selected/.test(V.talenteHtml(stand(['kraft-1'], 0, pk), c())));
  ok('ohne Titel keine Auswahl', !/data-titel/.test(V.talenteHtml(stand([], 0, pk), c())));
  ok('kein rohes HTML aus Titeln', !V.talenteHtml(stand(['kraft-1'], 0, pk), c({ lokal: () => '<i>x</i>' })).includes('<i>x</i>'));
  ok('neue Texte zweisprachig', ['tal.titelWahl', 'tal.ohneTitel', 'tal.q.drop', 'tal.q.leiter'].every(x => TEXTE.de[x] && TEXTE.en[x]));
}

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
