// Ausfuehren: jsc --module-file=tests/riffspiel.test.js
//
// Riff nachspielen: Folge, Tipp, Runde, Ende, Tempo, Bestwert.
const R = await import('../js/riffspiel.js');

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);
const gleich = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), `(${JSON.stringify(a)} != ${JSON.stringify(b)})`);

// Zufall nach Drehbuch: der Reihe nach 0, 1, 2, ... je Saite (Wert = (Saite + 0.5) / 6)
const drehbuch = saiten => { let i = 0; return () => (saiten[i++ % saiten.length] + 0.5) / 6; };

eq('Sechs Saiten', R.SAITEN_ZAHL, 6);
eq('Sechs Tonhoehen', R.FREQUENZEN.length, 6);
eq('Sechs Namen', R.NAMEN.length, 6);
ok('Tonhoehen steigen', R.FREQUENZEN.every((f, i) => !i || f > R.FREQUENZEN[i - 1]));

let s = R.neu(drehbuch([0, 3, 5]));
gleich('Erste Folge nach Drehbuch', s.folge, [0, 3, 5]);
eq('Start bei Stelle 0', s.pos, 0);
eq('Nichts geschafft', s.geschafft, 0);
ok('Nicht aus', !s.aus);
ok('Echter Zufall bleibt im Bereich', Array.from({ length: 50 }, () => R.neu()).every(x => x.folge.every(f => f >= 0 && f < 6) && x.folge.length === 3));
ok('Randwert 1.0 bleibt im Bereich', R.neu(() => 1).folge.every(f => f === 5));

let r = R.tipp(s, 0);
eq('Richtige Saite', r.ereignis, 'richtig');
eq('Stelle rueckt vor', r.stand.pos, 1);
eq('Alter Stand bleibt', s.pos, 0);
r = R.tipp(r.stand, 3);
eq('Zweite richtig', r.ereignis, 'richtig');
r = R.tipp(r.stand, 5, drehbuch([2]));
eq('Dritte schliesst die Runde', r.ereignis, 'runde');
eq('Folge ist eine Saite laenger', r.stand.folge.length, 4);
gleich('Die alte Folge bleibt vorne', r.stand.folge.slice(0, 3), [0, 3, 5]);
eq('Neue Saite nach Drehbuch', r.stand.folge[3], 2);
eq('Stelle wieder 0', r.stand.pos, 0);
eq('Geschafft: 3', r.stand.geschafft, 3);

const falsch = R.tipp(s, 4);
eq('Falsche Saite beendet', falsch.ereignis, 'falsch');
ok('Stand ist aus', falsch.stand.aus);
eq('Falsch: nichts geschafft', falsch.stand.geschafft, 0);
const danach = R.tipp(falsch.stand, 0);
eq('Nach dem Ende passiert nichts', danach.ereignis, null);
ok('Nach dem Ende bleibt der Stand', danach.stand === falsch.stand);

eq('Saite -1 ist ungueltig', R.tipp(s, -1).ereignis, null);
eq('Saite 6 ist ungueltig', R.tipp(s, 6).ereignis, null);
eq('Saite 1.5 ist ungueltig', R.tipp(s, 1.5).ereignis, null);
eq('Text ist ungueltig', R.tipp(s, '0').ereignis, null);

// Zwei Runden ganz durchspielen: 3 + 4 Saiten
let x = R.neu(drehbuch([1, 1, 1, 4]));
for (let i = 0; i < 3; i++) x = R.tipp(x, 1, drehbuch([4])).stand;
eq('Runde 1 geschafft', x.geschafft, 3);
gleich('Folge Runde 2', x.folge, [1, 1, 1, 4]);
for (const sa of [1, 1, 1, 4]) x = R.tipp(x, sa, drehbuch([0])).stand;
eq('Runde 2 geschafft', x.geschafft, 4);
eq('Folge Runde 3 ist 5 lang', x.folge.length, 5);

eq('Tempo bei Folge 3', R.schrittMs(3), 560);
eq('Tempo wird schneller', R.schrittMs(8) < R.schrittMs(3), true);
eq('Tempo hat eine Untergrenze', R.schrittMs(100), 300);

ok('Bestwert: 0 ist keiner', !R.istRekord(0, 0));
ok('Bestwert: mehr als vorher', R.istRekord(7, 5));
ok('Bestwert: gleich ist keiner', !R.istRekord(5, 5));
ok('Bestwert: kaputter alter Wert', R.istRekord(3, 'x'));

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
