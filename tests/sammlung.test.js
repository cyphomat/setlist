// Ausfuehren: jsc --module-file=tests/sammlung.test.js
//
// Saiten (aus dem Log) und Poster (aus dem Bestwert): Schwellen, Tage, Reihenfolge.
const SM = await import('../js/sammlung.js');

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);
const gleich = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), `(${JSON.stringify(a)} != ${JSON.stringify(b)})`);

eq('Sechs Saiten', SM.SAITEN.length, 6);
eq('Sechs Poster', SM.POSTER.length, 6);
ok('Saiten steigen', SM.SAITEN.every((s, i) => !i || s.tage > SM.SAITEN[i - 1].tage));
ok('Poster steigen', SM.POSTER.every((p, i) => !i || p.punkte > SM.POSTER[i - 1].punkte));
ok('Kennungen sind eindeutig', new Set([...SM.SAITEN, ...SM.POSTER].map(x => x.id)).size === 12);
ok('Kein Poster ohne Bild', SM.BILDER_POSTER === SM.POSTER.length && SM.BILDER_SAITEN === SM.SAITEN.length);

const tag = (i, extra = {}) => ({ date: `2026-01-${String(i).padStart(2, '0')}`, type: 'strength', ...extra });

let s = SM.saiten([]);
ok('Ohne Log keine Saite', s.every(x => x.verdient === null));
eq('Ohne Log ist 0', s[0].ist, 0);

s = SM.saiten([tag(1), tag(2)]);
eq('Zwei Tage: erste Saite noch offen', s[0].verdient, null);
eq('Zwei Tage: Stand 2', s[0].ist, 2);

s = SM.saiten([tag(3), tag(1), tag(2)]);
eq('Drei Tage: erste Saite am dritten Tag', s[0].verdient, '2026-01-03');
eq('Drei Tage: zweite Saite offen', s[1].verdient, null);

s = SM.saiten([tag(1), tag(1), tag(1), tag(1)]);
eq('Derselbe Tag mehrfach zaehlt einmal', s[0].ist, 1);

s = SM.saiten([tag(1), tag(2), tag(3, { type: 'checkin' })]);
eq('Check-in ist kein Training', s[0].ist, 2);

const viele = Array.from({ length: 12 }, (_, i) => tag(i + 1));
s = SM.saiten(viele);
eq('Zwoelf Tage: zweite Saite am zehnten', s[1].verdient, '2026-01-10');
eq('Stand wird gekappt', s[1].ist, 10);
gleich('Kaputter Log bricht nicht', SM.saiten(null).map(x => x.verdient), [null, null, null, null, null, null]);

ok('Poster: 0 Punkte, keins', SM.poster(0).every(p => !p.verdient));
ok('Poster: kaputter Wert', SM.poster('x').every(p => !p.verdient));
ok('Poster: 15 genau reicht', SM.poster(15)[0].verdient);
ok('Poster: 14 reicht nicht', !SM.poster(14)[0].verdient);
eq('Poster: 150 sind alle', SM.poster(150).filter(p => p.verdient).length, 6);
eq('Poster: Stand wird gekappt', SM.poster(20)[0].ist, 15);

gleich('Neue Poster bei 10 -> 35', SM.neuePoster(10, 35), ['garage', 'blitz']);
gleich('Neue Poster bei 35 -> 40', SM.neuePoster(35, 40), []);
gleich('Neue Poster bei 0 -> 200', SM.neuePoster(0, 200).length === 6, true);

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
