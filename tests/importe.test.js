// Ausfuehren: jsc --module-file=tests/importe.test.js
//
// Schutz gegen eine Fehlerart, die weder `node --check` noch die anderen Tests sehen: ein Modul-Kuerzel
// (`M.`, `DR.`, `TA.` ...) wird benutzt, aber nie importiert. Dann bricht die App beim Laden mit
// "X is not defined" ab (so geschehen mit js/debug.js). app.js wird in den Tests nicht ausgefuehrt,
// deshalb prueft dieser Test den Quelltext: jedes importierte Kuerzel muss benutzt werden, und jedes
// benutzte Kuerzel (1 bis 4 Grossbuchstaben, dann Punkt und Kleinbuchstabe) muss importiert sein.

import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

let pass = 0, fail = 0;
const ok = (n, c, x = '') => c ? (pass++, print(`  ok   ${n}`)) : (fail++, print(`  FAIL ${n} ${x}`));
const eq = (n, a, b) => ok(n, a === b, `(${a} != ${b})`);

const JS = join(dirname(fileURLToPath(import.meta.url)), '..', 'js');
const lies = f => readFileSync(join(JS, f), 'utf8');

/** Quelltext ohne Kommentare und ohne Zeichenketten, damit "T.a" in Texten nichts vortaeuscht. */
function ohneTexte(s) {
  return s
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1')
    .replace(/'(?:\\.|[^'\\\n])*'/g, "''")
    .replace(/"(?:\\.|[^"\\\n])*"/g, '""');
}

const NAMEN = /import\s+\*\s+as\s+([A-Za-z_$][\w$]*)\s+from\s+'(\.[^']+)'/g;

function pruefe(datei) {
  const q = lies(datei);
  const importiert = [...q.matchAll(NAMEN)].map(m => m[1]);
  const code = ohneTexte(q);
  const benutzt = new Set([...code.matchAll(/(?<![\w$.])([A-Z]{1,4})\.[a-z]/g)].map(m => m[1]));
  const lokal = new Set([...code.matchAll(/\b(?:const|let|var|function|class)\s+([A-Z]{1,4})\b/g)].map(m => m[1]));
  const bekannt = new Set(['JSON', 'URL', 'DOM']);
  return {
    importiert,
    fehlend: [...benutzt].filter(x => !importiert.includes(x) && !lokal.has(x) && !bekannt.has(x)),
    unbenutzt: importiert.filter(x => !new RegExp(`(?<![\\w$.])${x}\\.`).test(code))
  };
}

print('\n--- Importe in app.js ---');
const app = pruefe('app.js');
ok('app.js importiert Module', app.importiert.length > 20, String(app.importiert.length));
eq('kein benutztes Kuerzel ohne Import', app.fehlend.join(','), '');
eq('kein importiertes Kuerzel ungenutzt', app.unbenutzt.join(','), '');
ok('der Akku ist importiert (js/akku.js)', app.importiert.includes('AK'));

print('\n--- Importe in allen Modulen ---');
for (const f of readdirSync(JS).filter(x => x.endsWith('.js')).sort()) {
  if (f === 'app.js') continue;
  const r = pruefe(f);
  eq(`${f}: kein benutztes Kuerzel ohne Import`, r.fehlend.join(','), '');
}

print('\n--- Der Test erkennt den Fehler ---');
{
  const q = "import * as M from './merch.js';\nconst a = M.rang();\nconst b = DBG.tourDebug();\n";
  const code = ohneTexte(q);
  const benutzt = new Set([...code.matchAll(/(?<![\w$.])([A-Z]{1,4})\.[a-z]/g)].map(m => m[1]));
  ok('DBG wird als benutzt gefunden', benutzt.has('DBG'));
  ok('M wird als benutzt gefunden', benutzt.has('M'));
  const importiert = [...q.matchAll(NAMEN)].map(m => m[1]);
  eq('fehlend: genau DBG', [...benutzt].filter(x => !importiert.includes(x)).join(','), 'DBG');
  ok('Kuerzel in Texten zaehlen nicht', !ohneTexte("const t = 'X.foo und Y.bar';").includes('X.foo'));
  ok('Kuerzel in Kommentaren zaehlen nicht', !ohneTexte('// Z.zaehlt nicht\nconst a = 1;').includes('Z.z'));
}

print(`\n========== Gesamt: ${pass} bestanden, ${fail} fehlgeschlagen ==========\n`);
