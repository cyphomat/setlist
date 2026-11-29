// Ausfuehren: jsc --module-file=tests/seltenheit.test.js
import * as S from '../js/seltenheit.js';
import * as V from '../js/vitrine.js';
import * as D from '../js/drops.js';
import { DROPS } from '../js/drops-daten.js';
import { TEXTE } from '../js/i18n.js';

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);

print('\n--- Skala ---');
eq('sechs Stufen', S.SELTEN_STUFEN.length, 6);
eq('grau ist die unterste', S.rang('grau'), 0);
eq('gelb ist die oberste', S.rang('gelb'), 5);
eq('unbekannt: -1', S.rang('rosa'), -1);
eq('gewoehnlich: weiss', S.plektrum('g'), 'weiss');
eq('selten: blau', S.plektrum('s'), 'blau');
eq('episch: lila', S.plektrum('e'), 'lila');
eq('Zugabe: gelb', S.plektrum('z'), 'gelb');
eq('Quest-Lohn einer epischen Quest: lila', S.plektrum('q', 'e'), 'lila');
eq('Quest-Lohn einer legendaeren Quest: gelb', S.plektrum('q', 'l'), 'gelb');
eq('Quest-Lohn ohne Stufe: lila', S.plektrum('q'), 'lila');
eq('unbekannte Stufe: null', S.plektrum('x'), null);
eq('Quest episch', S.quest('e'), 'lila');
eq('Quest legendaer', S.quest('l'), 'gelb');
ok('jede Plektrum-Stufe der Drops ist abgedeckt', DROPS.flatMap(d => [...d.plektren, ...(d.zugabe ? [d.zugabe] : [])]).every(p => S.plektrum(p.stufe, 'e') !== null));
ok('alle Stufen stehen in der Skala', ['g', 's', 'e', 'z'].every(x => S.rang(S.plektrum(x)) >= 0));
ok('die Skala steigt: weiss < blau < lila < gelb', S.rang('weiss') < S.rang('blau') && S.rang('blau') < S.rang('lila') && S.rang('lila') < S.rang('gelb'));

print('\n--- Vitrine ---');
const einheit = date => ({ date, type: 'strength', lifts: [{ lift: 'squat', weight: 100, success: true }] });
const tage = (m, n) => Array.from({ length: n }, (_, i) => einheit(`${m}-${String(i + 1).padStart(2, '0')}`));
const heute = new Date('2027-01-20T12:00:00');
eq('ohne Einheiten leer', V.vitrine([], heute).length, 0);
const acht = V.vitrine(tage('2026-11', 8), heute);
ok('acht Tage: nur die Quest-Loehne, noch nichts Episches', acht.length > 0 && acht.every(x => x.p.stufe === 'q') && !acht.some(x => x.id === 'e-fuenfhundert'));
eq('Lohn einer legendaeren Quest ist gelb', acht.find(x => x.id === 'q-p-nov-pause').seltenheit, 'gelb');
eq('Lohn einer epischen Quest ist lila', acht.find(x => x.id === 'q-p-nov-fuenf').seltenheit, 'lila');
const vier = V.vitrine(tage('2026-11', 14), heute);
ok('vierzehn Tage: das epische Plektrum steht da', vier.some(x => x.id === 'e-fuenfhundert'));
ok('alle in der Vitrine sind lila oder gelb', vier.every(x => ['lila', 'gelb'].includes(x.seltenheit)));
ok('mit der Zugabe', V.vitrine([...tage('2026-11', 14)], heute).some(x => x.id === 'z-milo'));
eq('gelb vor lila', vier[0].seltenheit, 'gelb');
ok('jeder Eintrag nennt seinen Drop', vier.every(x => x.drop === '2026-11'));
const fav = V.vitrine(tage('2026-11', 14), heute, { fav: 'e-fuenfhundert' });
eq('das Lieblingsplektrum steht vorn', fav[0].id, 'e-fuenfhundert');
eq('gleiche Menge', fav.length, vier.length);
const gewoehnlich = V.vitrine(tage('2026-11', 14), heute, { fav: 'g-magnesia' });
eq('ein gewoehnliches Lieblingsplektrum steht auch drin, und vorn', gewoehnlich[0].id, 'g-magnesia');
eq('es kommt hinzu', gewoehnlich.length, vier.length + 1);
eq('es ist weiss', gewoehnlich[0].seltenheit, 'weiss');
eq('nicht verdient: nicht in der Vitrine', V.vitrine([], heute, { fav: 'g-magnesia' }).length, 0);
eq('ein unbekanntes Lieblingsplektrum aendert nichts', V.vitrine(tage('2026-11', 14), heute, { fav: 'quatsch' }).map(x => x.id).join(), vier.map(x => x.id).join());
ok('mehrere Monate: auch der Dezember', V.vitrine([...tage('2026-11', 14), ...tage('2026-12', 14)], heute).some(x => x.drop === '2026-12'));
ok('ein Monat in der Zukunft zaehlt nicht', !V.vitrine(tage('2027-01', 14), new Date('2026-12-05T12:00:00')).some(x => x.drop === '2027-01'));
const kopie = JSON.stringify(tage('2026-11', 14)); V.vitrine(tage('2026-11', 14), heute);
eq('Logs bleiben unveraendert', JSON.stringify(tage('2026-11', 14)), kopie);
ok('nur Verdientes', vier.every(x => x.p.verdient));

print('\n--- Texte ---');
const keys = ['merch.vitrine', 'vit.leer', 'vit.fine', 'plek.favMachen', 'plek.fav'];
ok('alle Schluessel deutsch und englisch', keys.every(x => TEXTE.de[x] && TEXTE.en[x]));
ok('gleiche Platzhalter', keys.every(x => (TEXTE.de[x].match(/\{\w+\}/g) || []).sort().join() === (TEXTE.en[x].match(/\{\w+\}/g) || []).sort().join()));

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
