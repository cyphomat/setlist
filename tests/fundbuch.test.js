// Ausfuehren: jsc --module-file=tests/fundbuch.test.js
//
// Das Fundbuch: nur Verdientes, das Neueste zuerst, nach Monaten gruppiert.
const FB = await import('../js/fundbuch.js');
const SM = await import('../js/sammlung.js');

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);

const heute = new Date('2026-03-20T12:00:00');
const tag = (m, d) => ({ date: `2026-${m}-${String(d).padStart(2, '0')}`, type: 'strength', lifts: [] });
const logs = [tag('01', 5), tag('01', 12), tag('01', 19), tag('02', 2), tag('02', 9), tag('03', 2)];

eq('Ohne Log kein Fund', FB.fundbuch([], { heute }).length, 0);

const funde = FB.fundbuch(logs, { heute });
ok('Mit Logs gibt es Funde', funde.length > 0);
ok('Jeder Fund hat Datum, Art und Kennung', funde.every(f => /^\d{4}-\d{2}-\d{2}$/.test(f.datum) && FB.ARTEN.includes(f.art) && f.ref.id));
ok('Das Neueste zuerst', funde.every((f, i) => !i || funde[i - 1].datum >= f.datum));
ok('Kein Fund aus der Zukunft', funde.every(f => logs.some(l => l.date === f.datum)));
ok('Die erste Saite ist dabei', funde.some(f => f.art === 'saite' && f.ref.id === SM.SAITEN[0].id));
ok('Die Garage ist der erste Rang', funde.some(f => f.art === 'rang' && f.datum === '2026-01-05'));
ok('Aus der Sammlung nur Saiten, keine Poster und Scheiben', funde.filter(f => f.art === 'saite').every(f => SM.SAITEN.some(x => x.id === f.ref.id)));

const mit = FB.fundbuch(logs, {
  heute,
  aufnaeher: [{ id: 'a', verdient: '2026-02-09' }, { id: 'offen', verdient: null }],
  rueckenpatches: [{ id: 'bp', verdient: '2026-02-09' }],
  talente: [{ id: 't', datum: '2026-03-02', name: 'x' }]
});
ok('Offene Aufnaeher bleiben draussen', !mit.some(f => f.ref.id === 'offen'));
eq('Aufnaeher, Rueckenpatch und Talent kommen dazu', mit.length, funde.length + 3);
const am = mit.filter(f => f.datum === '2026-02-09').map(f => FB.ARTEN.indexOf(f.art));
ok('Am selben Tag nach Rang der Art', am.every((a, i) => !i || am[i - 1] <= a));

const monate = FB.nachMonaten(funde);
eq('Alle Funde bleiben in den Monaten', monate.reduce((s, m) => s + m.funde.length, 0), funde.length);
ok('Jeder Monat einmal, neu nach alt', monate.every((m, i) => !i || monate[i - 1].monat > m.monat));

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
