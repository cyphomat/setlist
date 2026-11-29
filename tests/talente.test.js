// Ausfuehren: jsc --module-file=tests/talente.test.js
import * as T from '../js/talente.js';
import { DROPS } from '../js/drops-daten.js';
import * as P from '../js/program.js';
import { LOOK_IDS } from '../js/kuttenansicht.js';

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);

const eintrag = (knoten, date = '2026-11-22', finished = '') => ({ date, type: 'talent', knoten, finished });
const liste = T.aeste([]);

print('\n--- Der Baum von Anfang an ---');
eq('fuenf Aeste: vier fuers Training, einer nur fuer die Optik', T.BASIS.length, 5);
ok('nur der Stil-Ast ist kosmetisch', T.BASIS.filter(a => a.kosmetik).map(a => a.id).join() === 'stil');
ok('die Basis besteht die Pruefung', T.pruefeAeste(T.BASIS).length === 0, T.pruefeAeste(T.BASIS).join('; '));
ok('jeder Knoten hat eine bekannte Wirkung', T.BASIS.flatMap(a => a.knoten).every(k => T.WIRKUNGEN.includes(k.wirkung.typ)));
ok('jeder Trainings-Ast faengt mit einem Titel an', T.BASIS.filter(a => !a.kosmetik).every(a => a.knoten[0].wirkung.typ === 'titel'));
ok('Kennungen eindeutig', new Set(T.BASIS.flatMap(a => a.knoten.map(k => k.id))).size === T.BASIS.flatMap(a => a.knoten).length);
ok('alle Texte zweisprachig', T.BASIS.flatMap(a => [a.name, ...a.knoten.flatMap(k => [k.name, k.text])]).every(o => o.de && o.en));

print('\n--- Aeste aus den Drops ---');
const alle = T.aeste(DROPS);
ok('mit den Drops kommen Knoten dazu', alle.flatMap(a => a.knoten).length > liste.flatMap(a => a.knoten).length);
ok('ein neuer Ast kann mitkommen', alle.some(a => a.id === 'winter') && !liste.some(a => a.id === 'winter'));
ok('ein bestehender Ast waechst', alle.find(a => a.id === 'disziplin').knoten.length > liste.find(a => a.id === 'disziplin').knoten.length);
eq('der angehaengte Knoten braucht den davor', alle.find(a => a.id === 'disziplin').knoten[3].braucht, 'disziplin-3');
eq('der erste Knoten braucht nichts', alle[0].knoten[0].braucht, null);
ok('alle Drops zusammen sind in sich stimmig', (() => { const v = new Set(T.BASIS.flatMap(a => a.knoten.map(k => k.id))); let f = []; for (const d of DROPS) { f = f.concat(T.pruefeAeste(d.aeste || [], v)); (d.aeste || []).forEach(a => a.knoten.forEach(k => v.add(k.id))); } return f.length === 0; })());
ok('Drop-Wirkungen sind bekannt', DROPS.flatMap(d => (d.aeste || []).flatMap(a => a.knoten)).every(k => T.WIRKUNGEN.includes(k.wirkung.typ)));
const nurNov = T.aeste(DROPS.filter(d => d.datum <= '2026-11-30'));
ok('ein Drop in der Zukunft bringt noch nichts', !nurNov.some(a => a.id === 'winter'));

print('\n--- Die Pruefung ---');
const g = () => ({ id: 'neu-1', name: { de: 'a', en: 'b' }, text: { de: 'a', en: 'b' }, wirkung: { typ: 'titel' } });
ok('guter Knoten besteht', T.pruefeKnoten(g()).length === 0);
ok('Kennung zu kurz', T.pruefeKnoten({ ...g(), id: 'x' }).length > 0);
ok('Kennung mit Grossbuchstaben', T.pruefeKnoten({ ...g(), id: 'Neu-1' }).length > 0);
ok('unbekannte Wirkung', T.pruefeKnoten({ ...g(), wirkung: { typ: 'zaubern' } }).length > 0);
ok('Zahl fehlt bei tonnenFaktor', T.pruefeKnoten({ ...g(), wirkung: { typ: 'tonnenFaktor' } }).length > 0);
ok('Text ohne Englisch', T.pruefeKnoten({ ...g(), text: { de: 'x' } }).length > 0);
ok('Kosten zu hoch', T.pruefeKnoten({ ...g(), kosten: 9 }).length > 0);
ok('Kennung doppelt', T.pruefeAeste([{ id: 'neu', knoten: [g(), g()] }]).length > 0);
ok('Kennung gibt es schon', T.pruefeAeste([{ id: 'neu', knoten: [{ ...g(), id: 'kraft-1' }] }], new Set(['kraft-1'])).length > 0);
ok('braucht einen unbekannten Knoten', T.pruefeAeste([{ id: 'neu', knoten: [{ ...g(), braucht: 'gibtsnicht' }] }]).length > 0);
ok('Ast ohne Knoten', T.pruefeAeste([{ id: 'neu', knoten: [] }]).length > 0);

print('\n--- Freigeschaltet ---');
eq('ohne Eintrag nichts', T.besitz([], liste).length, 0);
eq('ein Eintrag, ein Knoten', T.besitz([eintrag('kraft-1')], liste).length, 1);
eq('mit Datum', T.besitz([eintrag('kraft-1', '2026-11-25')], liste)[0].datum, '2026-11-25');
eq('ohne Voraussetzung zaehlt es nicht', T.besitz([eintrag('kraft-2')], liste).length, 0);
eq('mit Voraussetzung in der richtigen Reihenfolge', T.besitz([eintrag('kraft-1', '2026-11-22'), eintrag('kraft-2', '2026-11-23')], liste).length, 2);
eq('die falsche Reihenfolge (spaeter nachgeholt) zaehlt nicht', T.besitz([eintrag('kraft-2', '2026-11-22'), eintrag('kraft-1', '2026-11-23')], liste).length, 1);
eq('dasselbe zweimal zaehlt einmal', T.besitz([eintrag('kraft-1'), eintrag('kraft-1', '2026-11-23')], liste).length, 1);
eq('ein unbekannter Knoten wird ignoriert', T.besitz([eintrag('gibtsnicht')], liste).length, 0);
eq('ein Eintrag ohne Knoten wird ignoriert', T.besitz([{ date: '2026-11-22', type: 'talent' }], liste).length, 0);
eq('fremde Logs werden ignoriert', T.besitz([{ date: '2026-11-22', type: 'strength', knoten: 'kraft-1' }], liste).length, 0);
eq('Knoten eines Drops zaehlt, wenn der Drop gilt', T.besitz([eintrag('winter-1')], alle).length, 1);
eq('und nicht, solange er in der Zukunft liegt', T.besitz([eintrag('winter-1')], nurNov).length, 0);
eq('Reihenfolge am selben Tag nach finished', T.besitz([eintrag('kraft-2', '2026-11-22', '2026-11-22T10:00:00Z'), eintrag('kraft-1', '2026-11-22', '2026-11-22T09:00:00Z')], liste).length, 2);

print('\n--- Wirkungen ---');
const w0 = T.wirkungen([], liste);
ok('ohne Talente nichts', w0.tonnenFaktor === 1 && w0.liftMinus === 0 && !w0.kugelDoppelt && !w0.mobilitaetZaehlt && !w0.mobilitaetWoche && w0.lueckeWoche === 0 && !w0.vortag && w0.titel.length === 0);
const hab = ids => T.besitz(ids.map((id, i) => eintrag(id, `2026-11-${20 + i}`)), alle);
eq('Schwere Haende: Faktor 0,9', T.wirkungen(hab(['kraft-1', 'kraft-2']), alle).tonnenFaktor, 0.9);
eq('Faktoren multiplizieren (0,9 x 0,95 x 0,95 der Synergie)', T.wirkungen(hab(['kraft-1', 'kraft-2', 'kugel-1', 'kugel-2', 'kugel-3']), alle).tonnenFaktor, 0.812);
eq('Eisenherz: 2,5 kg', T.wirkungen(hab(['kraft-1', 'kraft-2', 'kraft-3']), alle).liftMinus, 2.5);
eq('Luecken addieren sich', T.wirkungen(hab(['disziplin-1', 'disziplin-2', 'disziplin-3', 'disziplin-4']), alle).lueckeWoche, 2);
eq('Mobility zaehlt', T.wirkungen(hab(['beweglich-1', 'beweglich-2']), alle).mobilitaetZaehlt, true);
eq('Mobility-Woche braucht den Knoten davor', T.wirkungen(hab(['beweglich-3']), alle).mobilitaetWoche, false);
eq('Vorlauf', T.wirkungen(hab(['disziplin-1', 'disziplin-2', 'disziplin-3']), alle).vortag, true);
eq('Titel sammeln sich', T.wirkungen(hab(['kraft-1', 'kugel-1']), alle).titel.length, 2);
eq('Doppelter Schwung', T.wirkungen(hab(['kugel-1', 'kugel-2']), alle).kugelDoppelt, true);

print('\n--- Kosten ---');
const kosten = id => alle.flatMap(x => x.knoten).find(k => k.id === id).kosten || 1;
eq('der erste Knoten kostet 1', kosten('kraft-1'), 1);
eq('der zweite kostet 2', kosten('kraft-2'), 2);
eq('der dritte kostet 3', kosten('kraft-3'), 3);
ok('in jedem Ast kostet ein Knoten mindestens so viel wie der davor', alle.every(a => a.knoten.every((k, i) => !i || (k.kosten || 1) >= (a.knoten[i - 1].kosten || 1))));
eq('Kosten stehen im Besitz', T.besitz([eintrag('kraft-1', '2026-11-20'), eintrag('kraft-2', '2026-11-21')], alle)[1].kosten, 2);
eq('zu wenig Punkte fuer den teuren Knoten', T.sperre('kraft-2', T.besitz([eintrag('kraft-1')], alle), alle, 1), 'punkte');
eq('mit genug Punkten frei', T.sperre('kraft-2', T.besitz([eintrag('kraft-1')], alle), alle, 2), null);

print('\n--- Stufen und Sperren ---');
const st = T.stufen(hab(['kraft-1', 'kraft-2']), alle);
eq('Kraft: zwei von drei', st.find(s => s.id === 'kraft').frei, 2);
eq('Kugel: keiner', st.find(s => s.id === 'kugel').frei, 0);
eq('frei', T.sperre('kraft-1', [], alle, 1), null);
eq('ohne Punkte gesperrt', T.sperre('kraft-1', [], alle, 0), 'punkte');
eq('ohne Voraussetzung gesperrt', T.sperre('kraft-2', [], alle, 5), 'braucht');
eq('schon da', T.sperre('kraft-1', hab(['kraft-1']), alle, 5), 'da');
eq('unbekannt', T.sperre('gibtsnicht', [], alle, 5), 'unbekannt');
const e = T.eintrag('kraft-1', '2026-11-22');
ok('der Eintrag hat Art, Knoten und Datum', e.type === 'talent' && e.knoten === 'kraft-1' && e.date === '2026-11-22' && !!e.finished);

print('\n--- Im Programm: kein Training ---');
ok('Talent ist kein Training', P.KEIN_TRAINING.includes('talent'));
eq('istTraining sagt nein', P.istTraining({ date: '2026-11-22', type: 'talent', knoten: 'kraft-1' }), false);
const cfg = { lifts: { squat: { name: 'Kniebeuge', start: 40, increment: 2.5, schema: 0 } }, workouts: { A: [{ lift: 'squat' }], B: [{ lift: 'squat' }] }, bar: 20, rounding: 2.5 };
const vorher = P.initialState(cfg);
const nachher = P.applyLog(vorher, cfg, { date: '2026-11-22', type: 'talent', knoten: 'kraft-1' });
eq('applyLog aendert die Historie nicht', (nachher.history || []).length, (vorher.history || []).length);
eq('und nicht den naechsten Tag A/B', nachher.next, vorher.next);

print('\n--- Weggabelung, Meister, Krone ---');
{
  const ast = id => liste.find(a => a.id === id);
  const ids = a => a.knoten.map(k => k.id);
  ok('jeder Basis-Ast hat zwei Wege und einen Meister', T.BASIS.every(a => a.knoten.filter(k => k.wahl).length === 2 && a.knoten.filter(k => k.meister).length === 1));
  ok('die Krone steht am Ende jedes Astes', liste.filter(a => T.BASIS.some(b => b.id === a.id)).every(a => { const i = a.knoten.findIndex(k => k.wahl || k.meister); return a.knoten.slice(i).every(k => k.wahl || k.meister); }));
  ok('der Winter hat keine Krone', !ast('winter') || ast('winter').knoten.every(k => !k.wahl && !k.meister));
  eq('Kraft: Gabel haengt am letzten Basis-Knoten', ast('kraft').knoten.find(k => k.id === 'kraft-g1').braucht, 'kraft-3');
  ok('der Meister braucht einen der beiden Wege', JSON.stringify(ast('kraft').knoten.find(k => k.id === 'kraft-m').braucht) === JSON.stringify(['kraft-g1', 'kraft-g2']));
  ok('die Basis besteht die Pruefung mit Krone', T.pruefeAeste(T.BASIS).length === 0, T.pruefeAeste(T.BASIS).join('; '));
  ok('Kosten steigen im Ast, auch mit Gabel und Meister', liste.every(a => a.knoten.every((k, i) => !i || (k.kosten || 1) >= (a.knoten[i - 1].kosten || 1))));
  ok('Kennungen bleiben eindeutig', new Set(liste.flatMap(ids)).size === liste.flatMap(ids).length);
  ok('alle Kronen-Texte zweisprachig', T.BASIS.flatMap(a => a.knoten).filter(k => k.wahl || k.meister).every(k => k.name.de && k.name.en && k.text.de && k.text.en));

  const hab = (...ks) => T.besitz(ks.map((id, i) => eintrag(id, `2026-1${Math.floor(i / 9)}-${String(10 + (i % 9)).padStart(2, '0')}`)), liste);
  const basis = ['kraft-1', 'kraft-2', 'kraft-3'];
  eq('Gabel gesperrt ohne den letzten Basis-Knoten', T.sperre('kraft-g1', hab('kraft-1', 'kraft-2'), liste, 99), 'braucht');
  eq('Gabel frei mit allen Basis-Knoten', T.sperre('kraft-g1', hab(...basis), liste, 99), null);
  eq('Gabel braucht Punkte', T.sperre('kraft-g1', hab(...basis), liste, 3), 'punkte');
  eq('Meister gesperrt vor der Gabel', T.sperre('kraft-m', hab(...basis), liste, 99), 'braucht');
  eq('Meister frei nach dem ersten Weg', T.sperre('kraft-m', hab(...basis, 'kraft-g1'), liste, 99), null);
  eq('Meister frei nach dem zweiten Weg', T.sperre('kraft-m', hab(...basis, 'kraft-g2'), liste, 99), null);
  eq('der andere Weg ist zu', T.sperre('kraft-g2', hab(...basis, 'kraft-g1'), liste, 99), 'weg');
  eq('ein Weg in einem anderen Ast bleibt frei', T.sperre('kugel-g1', hab(...basis, 'kraft-g1', 'kugel-1', 'kugel-2'), liste, 99), null);
  eq('gekaufter Knoten: da', T.sperre('kraft-g1', hab(...basis, 'kraft-g1'), liste, 99), 'da');
  ok('im Log zaehlt nur der erste Weg', !hab(...basis, 'kraft-g1', 'kraft-g2').some(h => h.id === 'kraft-g2'));
  ok('Meister ohne Weg im Log wird nicht gezaehlt', !hab(...basis, 'kraft-m').some(h => h.id === 'kraft-m'));
  eq('Stand je Ast: von zwei Wegen zaehlt einer', T.stufen([], liste).find(x => x.id === 'kraft').gesamt, 5);
  eq('Kugel: zwei Basis, ein Weg, ein Meister (ohne Drop)', T.stufen([], T.aeste([])).find(x => x.id === 'kugel').gesamt, 4);

  // Ein Drop schiebt sich vor die Krone, die Kette der Basis bleibt
  const drop = [{ datum: '2026-12-01', aeste: [{ id: 'kraft', knoten: [{ id: 'kraft-x', kosten: 3, name: { de: 'x', en: 'x' }, text: { de: 'x', en: 'x' }, wirkung: { typ: 'titel' } }] }] }];
  const mit = T.aeste(drop), k = mit.find(a => a.id === 'kraft').knoten.map(x => x.id);
  eq('Drop-Knoten steht vor der Gabel', k.indexOf('kraft-x') < k.indexOf('kraft-g1'), true);
  eq('der Drop-Knoten braucht den letzten Basis-Knoten', mit.find(a => a.id === 'kraft').knoten.find(x => x.id === 'kraft-x').braucht, 'kraft-3');
  eq('die Gabel braucht weiter nur den Basis-Knoten', mit.find(a => a.id === 'kraft').knoten.find(x => x.id === 'kraft-g1').braucht, 'kraft-3');
  const alt = T.besitz([...basis, 'kraft-g1', 'kraft-m'].map((id, i) => eintrag(id, `2026-11-${10 + i}`)), liste);
  const neu = T.besitz([...basis, 'kraft-g1', 'kraft-m'].map((id, i) => eintrag(id, `2026-11-${10 + i}`)), mit);
  eq('ein neuer Drop nimmt nichts Gekauftes weg', alt.length, neu.length);
}

print('\n--- Synergien ---');
{
  const hab = (...ks) => T.besitz(ks.map((id, i) => eintrag(id, `2026-11-${10 + i}`)), liste);
  ok('jede Synergie verbindet zwei verschiedene Aeste', T.SYNERGIEN.every(y => { const a = id => liste.find(x => x.knoten.some(k => k.id === id)).id; return a(y.req[0]) !== a(y.req[1]); }));
  ok('Synergien haengen nur an Basis-Knoten', T.SYNERGIEN.every(y => y.req.every(id => T.BASIS.some(a => a.knoten.some(k => k.id === id)))));
  ok('Synergien sind zweisprachig', T.SYNERGIEN.every(y => y.name.de && y.name.en && y.text.de && y.text.en && T.WIRKUNGEN.includes(y.wirkung.typ)));
  eq('ohne Knoten keine Synergie', T.synergien([]).length, 0);
  eq('ein Knoten allein reicht nicht', T.synergien(hab('kraft-1', 'kraft-2')).length, 0);
  eq('Schwerer Schwung: Kraft 2 und Kugel 2', T.synergien(hab('kraft-1', 'kraft-2', 'kugel-1', 'kugel-2')).map(y => y.id).join(), 'syn-schwer');
  const w = T.wirkungen(hab('kraft-1', 'kraft-2', 'kugel-1', 'kugel-2'), liste);
  eq('die Synergie wirkt (0,9 x 0,95)', w.tonnenFaktor, 0.855);
  eq('und steht in der Liste', w.syn.indexOf('syn-schwer') >= 0, true);
  ok('eine Titel-Synergie gibt einen Titel', T.wirkungen(hab('kugel-1', 'kugel-2', 'beweglich-1', 'beweglich-2'), liste).titel.some(n => n.de === 'Rundumschlag'));
  eq('Eiserner Wille: 1 kg weniger', T.wirkungen(hab('kraft-1', 'kraft-2', 'kraft-3', 'disziplin-1', 'disziplin-2', 'disziplin-3'), liste).liftMinus, 2.5 + 1);
}

print('\n--- Deckel ---');
{
  const hab = (...ks) => T.besitz(ks.map((id, i) => eintrag(id, `2026-11-${10 + i}`)), liste);
  const viel = T.wirkungen(hab('kraft-1', 'kraft-2', 'kraft-3', 'kraft-g1', 'kugel-1', 'kugel-2', 'kugel-g1', 'beweglich-1', 'beweglich-2', 'beweglich-3', 'beweglich-g2'), liste);
  ok('Tonnen-Faktor nie unter dem Deckel', viel.tonnenFaktor >= T.DECKEL.tonnenFaktor, String(viel.tonnenFaktor));
  const roh = 0.9 * 0.9 * 0.95 * 0.95 * 0.95 * 0.95;
  ok('der Deckel greift hier wirklich', roh < T.DECKEL.tonnenFaktor && viel.tonnenFaktor === T.DECKEL.tonnenFaktor, `${roh} ${viel.tonnenFaktor}`);
  const luecken = T.wirkungen([{ id: 'disziplin-g1' }, { id: 'kugel-g2' }, { id: 'beweglich-g1' }, { id: 'disziplin-2' }, { id: 'beweglich-2' }, { id: 'disziplin-3' }], liste);
  ok('Luecken nie ueber dem Deckel', luecken.lueckeWoche <= T.DECKEL.lueckeWoche, String(luecken.lueckeWoche));
}

print('\n--- Stil: nur Optik ---');
{
  const hab = (...ks) => T.besitz(ks.map((id, i) => eintrag(id, `2026-11-${10 + i}`)), liste);
  const stil = T.BASIS.find(a => a.id === 'stil');
  ok('alle Stil-Knoten sind Optik, nur der Meister gibt einen Titel', stil.knoten.every(k => k.meister ? k.wirkung.typ === 'titel' : k.wirkung.typ === 'optik'));
  ok('jede Optik ist ein bekannter Look', stil.knoten.filter(k => k.wirkung.typ === 'optik').every(k => LOOK_IDS.includes(k.wirkung.wert)));
  ok('Stil hat Weggabelung und Meister wie die anderen', stil.knoten.filter(k => k.wahl).length === 2 && stil.knoten.filter(k => k.meister).length === 1);
  ok('Optik mit unbekanntem Look faellt durch', T.pruefeKnoten({ id: 'x-1', name: { de: 'a', en: 'a' }, text: { de: 'a', en: 'a' }, wirkung: { typ: 'optik', wert: 'rosa' } }).length > 0);
  ok('Optik mit bekanntem Look besteht', T.pruefeKnoten({ id: 'x-1', name: { de: 'a', en: 'a' }, text: { de: 'a', en: 'a' }, wirkung: { typ: 'optik', wert: 'schwarz' } }).length === 0);
  eq('ohne Knoten: nur Denim', T.looks([], liste).join(), 'denim');
  eq('Dunkle Waesche schaltet den Look frei', T.looks(hab('stil-1'), liste).join(), 'denim,dunkel');
  eq('der Reihe nach', T.looks(hab('stil-1', 'stil-2', 'stil-3'), liste).join(), 'denim,dunkel,schwarz,patina');
  eq('Goldnaht: Look gold', T.looks(hab('stil-1', 'stil-2', 'stil-3', 'stil-g1'), liste).slice(-1)[0], 'gold');
  eq('der andere Weg ist zu: kein Chrom', T.looks(hab('stil-1', 'stil-2', 'stil-3', 'stil-g1', 'stil-g2'), liste).includes('chrom'), false);
  eq('Stilmeister nach Gold: Goldkutte', T.looks(hab('stil-1', 'stil-2', 'stil-3', 'stil-g1', 'stil-m'), liste).slice(-1)[0], 'goldkutte');
  eq('Stilmeister nach Chrom: Chromkutte', T.looks(hab('stil-1', 'stil-2', 'stil-3', 'stil-g2', 'stil-m'), liste).slice(-1)[0], 'chromkutte');
  eq('der Stilmeister gibt einen Titel', T.wirkungen(hab('stil-1', 'stil-2', 'stil-3', 'stil-g1', 'stil-m'), liste).titel.some(n => n.de === 'Stilmeister'), true);
  const alleStil = T.wirkungen(hab('stil-1', 'stil-2', 'stil-3', 'stil-g1', 'stil-m'), liste);
  ok('Stil aendert keine Quest-Wirkung', alleStil.tonnenFaktor === 1 && alleStil.liftMinus === 0 && alleStil.lueckeWoche === 0 && !alleStil.kugelDoppelt && !alleStil.mobilitaetZaehlt && !alleStil.mobilitaetWoche && !alleStil.vortag);
  ok('Looks stehen in den Wirkungen', alleStil.looks.join() === 'dunkel,schwarz,patina,gold');
  ok('Kosten steigen auch im Stil-Ast', stil.knoten.every((k, i) => !i || (k.kosten || 1) >= (stil.knoten[i - 1].kosten || 1)));
  eq('Stand je Ast: von zwei Wegen zaehlt einer', T.stufen([], liste).find(x => x.id === 'stil').gesamt, 5);
  eq('Meisterschaft kennt das Merkmal', T.meister([]).find(m => m.id === 'stil').kosmetik, true);
}

print('\n--- Titel ---');
{
  const hab = (...ks) => T.besitz(ks.map((id, i) => eintrag(id, `2026-11-${10 + i}`)), liste);
  const w = T.wirkungen(hab('kraft-1', 'kraft-2', 'kraft-3', 'kraft-g1', 'kraft-m'), liste);
  ok('die Titel haben Kennungen', w.titelListe.every(x => x.id && x.name && x.name.de));
  eq('so viele Eintraege wie Titel', w.titelListe.length, w.titel.length);
  ok('der Meister steht in der Liste', w.titelListe.some(x => x.id === 'kraft-m'));
  eq('gewaehlter Titel gefunden', T.titel(w, 'kraft-m').name.de, 'Eisenmeister');
  eq('unbekannter Titel: null', T.titel(w, 'quatsch'), null);
  eq('ohne Wahl: null', T.titel(w, null), null);
  eq('nicht freigeschaltet: null', T.titel(w, 'disziplin-m'), null);
  eq('Synergie-Titel haben ihre Kennung', T.wirkungen(hab('kugel-1', 'kugel-2', 'beweglich-1', 'beweglich-2'), liste).titelListe.some(x => x.id === 'syn-rund'), true);
  eq('ohne Knoten keine Titel', T.wirkungen([], liste).titelListe.length, 0);
}

print('\n--- Titel dazunehmen ---');
{
  const w = T.wirkungen([], liste);
  const vet = [{ id: 'veteran-2026', name: { de: 'Veteran 2026', en: 'Veteran 2026' } }];
  const mit = T.titelDazu(w, vet);
  eq('der Titel kommt dazu', mit.titelListe.map(x => x.id).join(), 'veteran-2026');
  eq('auch in der Namensliste', mit.titel.length, 1);
  eq('waehlbar', T.titel(mit, 'veteran-2026').name.de, 'Veteran 2026');
  eq('das Original bleibt unveraendert', w.titelListe.length, 0);
  eq('die anderen Wirkungen bleiben', mit.tonnenFaktor, w.tonnenFaktor);
  eq('doppelt kommt nichts dazu', T.titelDazu(mit, vet).titelListe.length, 1);
  eq('ohne Titel dasselbe', T.titelDazu(w, []).titelListe.length, 0);
  eq('kaputte Eintraege stoeren nicht', T.titelDazu(w, [null, {}, { id: 'x' }]).titelListe.length, 0);
  const hab = T.besitz(['kraft-1'].map(id => eintrag(id, '2026-11-10')), liste);
  eq('mit Talent-Titeln zusammen', T.titelDazu(T.wirkungen(hab, liste), vet).titelListe.map(x => x.id).join(), 'kraft-1,veteran-2026');
}

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
