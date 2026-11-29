// Ausfuehren: jsc --module-file=tests/taktspiel.test.js
//
// Takt halten: Abweichung, Urteil, Einzaehlen, Serie und Bonus, Bestwert.
const T = await import('../js/taktspiel.js');

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);

eq('Takt bei 100 BPM sind 600 ms', T.TAKT_MS, 600);
eq('Genau auf dem Schlag: 0', T.abweichung(1200), 0);
eq('Kurz danach: positiv', T.abweichung(1250), 50);
eq('Kurz davor: negativ', T.abweichung(1150), -50);
eq('Genau halber Takt zaehlt als zu frueh', T.abweichung(900), 300);
eq('Knapp ueber halb: zum naechsten Schlag zu frueh', T.abweichung(1201 + 300), -299);
eq('Negative Zeit bricht nicht', T.abweichung(-50), -50);

eq('60 ms ist noch perfekt', T.urteil(60), 'perfekt');
eq('-60 ms ist noch perfekt', T.urteil(-60), 'perfekt');
eq('61 ms ist gut', T.urteil(61), 'gut');
eq('120 ms ist gut', T.urteil(120), 'gut');
eq('121 ms ist daneben', T.urteil(121), 'daneben');

let s = T.neu();
const r0 = T.tipp(s, 200);
eq('Einzaehlen: kein Urteil', r0.urteil, null);
ok('Einzaehlen: Stand unveraendert', r0.stand === s);

let r = T.tipp(s, 1200);
eq('Perfekter Tipp: 3 Punkte', r.stand.punkte, 3);
eq('Serie 1', r.stand.serie, 1);
eq('Alter Stand bleibt', s.punkte, 0);
r = T.tipp(r.stand, 1870);
eq('Guter Tipp: +1', r.stand.punkte, 4);
r = T.tipp(r.stand, 2100);   // 2100 % 600 = 300 -> daneben
eq('Daneben setzt die Serie zurueck', r.stand.serie, 0);
eq('Daneben gibt keine Punkte', r.stand.punkte, 4);
eq('Beste Serie bleibt', r.stand.besteSerie, 2);
eq('Daneben wird gezaehlt', r.stand.daneben, 1);

let x = T.neu();
for (let i = 1; i <= 5; i++) x = T.tipp(x, i * 600).stand;
eq('Fuenf perfekte: 5x3 + 1 Bonus', x.punkte, 16);
eq('Fuenf perfekte gezaehlt', x.perfekt, 5);

ok('Bestwert: 0 ist keiner', !T.istRekord(0, 0));
ok('Bestwert: mehr als vorher', T.istRekord(7, 5));
ok('Bestwert: gleich ist keiner', !T.istRekord(5, 5));
ok('Bestwert: kaputter alter Wert', T.istRekord(3, 'x'));

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
