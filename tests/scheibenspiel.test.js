// Ausfuehren: jsc --module-file=tests/scheibenspiel.test.js
//
// Scheiben laden: Gewicht, Aufgaben, Tipp, Fehler, Loesung, Zeit, Bestwert.
const S = await import('../js/scheibenspiel.js');

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);
const gleich = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), `(${JSON.stringify(a)} != ${JSON.stringify(b)})`);

// Zufall nach Drehbuch: Index in SCHEIBEN (0 = 25, 1 = 20, 2 = 15, 3 = 10, 4 = 5, 5 = 2,5, 6 = 1,25)
const drehbuch = idx => { let i = 0; return () => (idx[i++ % idx.length] + 0.5) / 7; };

gleich('Sieben Scheiben, gross nach klein', S.SCHEIBEN, [25, 20, 15, 10, 5, 2.5, 1.25]);
eq('Die Stange wiegt 20 kg', S.STANGE_KG, 20);

eq('Leere Stange', S.gewicht([]), 20);
eq('Eine 20er je Seite sind 60 kg', S.gewicht([20]), 60);
eq('20 + 5 + 2,5 je Seite sind 75 kg', S.gewicht([20, 5, 2.5]), 75);
eq('Drei Mal 1,25 sind exakt 3,75 je Seite', S.seite([1.25, 1.25, 1.25]), 3.75);
eq('Drei Mal 1,25: Stange 27,5 kg', S.gewicht([1.25, 1.25, 1.25]), 27.5);

eq('Aufgaben 0 bis 2: zwei Scheiben', [0, 1, 2].every(n => S.scheibenZahl(n) === 2), true);
eq('Aufgabe 3: drei Scheiben', S.scheibenZahl(3), 3);
eq('Aufgabe 12: sechs Scheiben', S.scheibenZahl(12), 6);
eq('Mehr als sechs nie', S.scheibenZahl(500), 6);

eq('Aufgabe aus 20 + 10 je Seite', S.aufgabe(0, drehbuch([1, 3])), 80);
eq('Nicht dieselbe Aufgabe zweimal hintereinander', S.aufgabe(0, drehbuch([1, 3, 0, 0]), 80), 120);
eq('Zu schwere Seite wird verworfen', S.aufgabe(3, drehbuch([0, 0, 0, 6, 6, 6])), 27.5);
ok('Zufallsaufgaben sind Vielfache von 2,5 kg', Array.from({ length: 300 }, (_, n) => S.aufgabe(n % 30)).every(kg => kg >= 22.5 && kg <= 160 && Math.round(kg * 100) % 250 === 0));
ok('Jede Aufgabe laesst sich laden', Array.from({ length: 300 }, (_, n) => S.aufgabe(n % 30)).every(kg => S.loesungListe(kg) !== null));
ok('Randwert 1.0 bleibt im Bereich', Number.isFinite(S.aufgabe(0, () => 1)));

let s = S.neu(drehbuch([1, 3]));
eq('Neues Spiel: Ziel 80 kg', s.kg, 80);
eq('Nichts richtig', s.richtig, 0);
eq('Keine Fehler', s.fehler, 0);
gleich('Leere Stange', s.beladen, []);

let r = S.tipp(s, 20);
eq('20er: weiter', r.ereignis, 'weiter');
gleich('20er liegt auf der Stange', r.stand.beladen, [20]);
gleich('Alter Stand bleibt', s.beladen, []);
r = S.tipp(r.stand, 10, () => 0.5);
eq('Zweite Scheibe trifft: richtig', r.ereignis, 'richtig');
eq('Eine Aufgabe gezaehlt', r.stand.richtig, 1);
gleich('Stange wieder leer', r.stand.beladen, []);
eq('Naechste Aufgabe nach festem Zufall: 2 x 10 = 60 kg', r.stand.kg, 60);

r = S.tipp(s, 25);
eq('25er: weiter', r.ereignis, 'weiter');
r = S.tipp(r.stand, 25);
eq('Zu viel', r.ereignis, 'zuviel');
eq('Ein Fehler', r.stand.fehler, 1);
gleich('Stange geleert', r.stand.beladen, []);
eq('Ziel bleibt dasselbe', r.stand.kg, 80);
eq('Die Loesung steht dabei', r.loesung, '25 + 5');
eq('Keine Aufgabe gezaehlt', r.stand.richtig, 0);

eq('Unbekannte Scheibe', S.tipp(s, 7).ereignis, null);
ok('Unbekannte Scheibe: Stand bleibt', S.tipp(s, 7).stand === s);
eq('Text als Scheibe', S.tipp(s, '20').ereignis, null);

let z = S.tipp(s, 20).stand;
z = S.tipp(z, 5).stand;
gleich('Zwei Scheiben liegen', z.beladen, [20, 5]);
gleich('Zurueck nimmt die letzte', S.zurueck(z).beladen, [20]);
ok('Zurueck auf leerer Stange tut nichts', S.zurueck(s) === s);

eq('Loesung 62,5 kg', S.loesung(62.5), '20 + 1.25');
eq('Loesung 20 kg ist die leere Stange', S.loesung(20), 'leere Stange');
eq('Loesung unter der Stange: null', S.loesung(10), null);

eq('Zeit: Start 60 s', S.restMs(s, 0), 60000);
eq('Zeit: nach einer Sekunde', S.restMs(s, 1000), 59000);
eq('Zeit: ein Fehler kostet 5 s', S.restMs({ ...s, fehler: 1 }, 1000), 54000);
eq('Zeit: zwei Fehler', S.restMs({ ...s, fehler: 2 }, 0), 50000);
eq('Zeit wird nie negativ', S.restMs({ ...s, fehler: 20 }, 0), 0);
eq('Zeit: nach 70 s ist Schluss', S.restMs(s, 70000), 0);

ok('Bestwert: 0 ist keiner', !S.istRekord(0, 0));
ok('Bestwert: mehr als vorher', S.istRekord(7, 5));
ok('Bestwert: gleich ist keiner', !S.istRekord(5, 5));
ok('Bestwert: kaputter alter Wert', S.istRekord(3, 'x'));

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
