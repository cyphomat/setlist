// Ausfuehren: jsc --module-file=tests/riffs.test.js
//
// Riffe (Daten) und die Umschaltung der Audio-Sitzung. Der Klang selbst
// (gitarrenton.js) entsteht im Browser und wird dort geprueft.
const R = await import('../js/riffs.js');
const G = await import('../js/gitarrenton.js');

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);

eq('Sieben Riffe', R.RIFFS.length, 7);
ok('Namen sind eindeutig', new Set(R.RIFFS.map(r => r.n)).size === R.RIFFS.length);
ok('Jeder Name ist Text', R.RIFFS.every(r => typeof r.n === 'string' && r.n.length > 2));
ok('Tempo plausibel (60 bis 220)', R.RIFFS.every(r => r.bpm >= 60 && r.bpm <= 220));
ok('Mindestens acht Noten', R.RIFFS.every(r => r.s.length >= 8));
ok('Bund 0 bis 12', R.RIFFS.every(r => r.s.every(([b]) => Number.isInteger(b) && b >= 0 && b <= 12)));
ok('Laenge groesser 0 bis 4', R.RIFFS.every(r => r.s.every(([, l]) => l > 0 && l <= 4)));
ok('Kein Riff ueber 12 Sekunden', R.RIFFS.every(r => R.dauer(r) <= 12), R.RIFFS.map(r => R.dauer(r).toFixed(1)).join(' '));
ok('Kein Riff unter 3 Sekunden', R.RIFFS.every(r => R.dauer(r) >= 3), R.RIFFS.map(r => R.dauer(r).toFixed(1)).join(' '));
ok('Keine zwei Riffe gleich', new Set(R.RIFFS.map(r => JSON.stringify(r.s))).size === R.RIFFS.length);

ok('Bund 0 ist E2', Math.abs(R.frequenz(0) - 82.41) < 0.01);
ok('Bund 12 ist eine Oktave hoeher', Math.abs(R.frequenz(12) - 164.82) < 0.01);
ok('Bund 7 ist die Quinte', Math.abs(R.frequenz(7) / R.frequenz(0) - 1.4983) < 0.001);
eq('Dauer: 4 Schlaege bei 120 BPM sind 2 s', R.dauer({ bpm: 120, s: [[0, 2], [0, 2]] }), 2);

eq('Riff zum Bestwert 0', R.riffFuer(0), R.RIFFS[0]);
eq('Riff zum Bestwert 7 beginnt wieder vorn', R.riffFuer(7), R.RIFFS[0]);
eq('Riff zum Bestwert 9', R.riffFuer(9), R.RIFFS[2]);
eq('Kaputter Bestwert bricht nicht', R.riffFuer('x'), R.RIFFS[0]);
eq('Negativer Bestwert bricht nicht', R.riffFuer(-3), R.RIFFS[0]);

// Audio-Sitzung
const nav = { audioSession: { type: 'auto' } };
ok('Umschalten auf playback meldet true', G.wiedergabeModus(true, nav));
eq('Typ ist playback', nav.audioSession.type, 'playback');
ok('Zurueck auf auto meldet true', G.wiedergabeModus(false, nav));
eq('Typ ist auto', nav.audioSession.type, 'auto');
ok('Ohne audioSession false', !G.wiedergabeModus(true, {}));
ok('Ohne navigator false', !G.wiedergabeModus(true, null));
ok('Werfender Setter bricht nicht', !G.wiedergabeModus(true, { audioSession: Object.defineProperty({}, 'type', { set() { throw new Error('x'); } }) }));
eq('Drei Oszillatoren je Note', G.AKKORD.length, 3);

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
