// Browserprobe · Aftershow: Knopf am Jahresalbum, alle Karten durchblaettern, Breiten, Themen, grosse Schrift.
// Aufruf ueber tools/proben.mjs.

import { readFileSync } from 'node:fs';

import { P, CONFIG, BILDER, verlauf, kontext, ueberlauf, kontraste } from './gemeinsam.mjs';

export default async function ({ browser, pruefe }) {
  const logs = verlauf('2026-12-14');
  const wellness = Array.from({ length: 60 }, (_, i) => {
    const d = new Date(2026, 9, 1 + i, 12);
    return { id: P.ymd(d), weight: Math.round((96 - i * 0.08) * 10) / 10 };
  });
  // Ab Silvester geht sie beim ersten Start von selbst auf, danach nicht mehr.
  {
    const { ctx, p, fehler } = await kontext(browser, { logs, config: CONFIG, heute: '2026-12-31', fahrten: [], wellness });
    const von = await p.waitForSelector('#as-dialog[open]', { timeout: 10000 }).then(() => true, () => false);
    pruefe('Silvester: Popup beim ersten Start', von);
    if (von) {
      await p.click('#as-zu');
      await p.reload();
      await p.waitForLoadState('networkidle');
      await p.waitForTimeout(1500);
      pruefe('Silvester: beim zweiten Start nicht mehr', !(await p.$('#as-dialog[open]')));
    }
    pruefe('Silvester: keine Seitenfehler', !fehler.length, fehler.join(' | '));
    await ctx.close();
  }
  for (const [breite, theme, schrift] of [[320, 'dunkel', 'sehrgross'], [390, 'hell', null], [390, 'dunkel', null], [1280, 'dunkel', null]]) {
    const name = `${breite} ${theme}${schrift ? ' sehr groß' : ''}`;
    const { ctx, p, fehler } = await kontext(browser, { logs, config: CONFIG, heute: '2026-12-20', breite, theme, schrift, fahrten: [], wellness });
    await p.click('#go-merch');
    await p.waitForSelector('#merch-album .as-start');
    // Die Waage kommt nach dem ersten Zeichnen; erst dann steht die Karte.
    await p.waitForLoadState('networkidle');
    await p.click('#merch-album .as-start');
    await p.waitForSelector('#as-dialog[open]');
    const arten = [];
    for (let i = 0; i < 12; i++) {
      const art = await p.getAttribute('#as-karte', 'data-art');
      arten.push(art);
      await p.waitForTimeout(600);
      const o = await ueberlauf(p);
      const quer = await p.$eval('#as-dialog', d => d.scrollWidth > d.clientWidth + 1);
      pruefe(`${name}: ${art} ohne Querlauf`, !o.scroll && !quer, JSON.stringify(o));
      await p.screenshot({ path: `${BILDER}as-${breite}-${theme}-${art}.png` });
      if (art === 'zugabe') break;
      await p.click('#as-weiter');
    }
    pruefe(`${name}: Intro bis Zugabe`, arten[0] === 'intro' && arten.at(-1) === 'zugabe', arten.join(','));
    pruefe(`${name}: Gewichtskarte dabei`, arten.includes('waage'), arten.join(','));
    pruefe(`${name}: Zugabe ohne Gewicht`, !/kg → /.test(await p.textContent('#as-karte')));
    const schwach = (await kontraste(p, '#as-karte p, #as-kicker, #as-weiter')).filter(k => k.wert < 4.5);
    pruefe(`${name}: Kontrast ab 4,5`, !schwach.length, JSON.stringify(schwach));
    // Das Poster: Knopf wird bereit, Datei kommt als PNG im Story-Format.
    await p.waitForSelector('#as-poster:not([disabled])');
    const [laden] = await Promise.all([p.waitForEvent('download'), p.click('#as-poster')]);
    const bild = `${BILDER}poster-${breite}-${theme}.png`;
    await laden.saveAs(bild);
    const kopf = readFileSync(bild);
    pruefe(`${name}: Poster 1080×1920`, kopf.readUInt32BE(16) === 1080 && kopf.readUInt32BE(20) === 1920, laden.suggestedFilename());
    await p.click('#as-weiter');
    pruefe(`${name}: am Ende zu`, !(await p.$('#as-dialog[open]')));
    pruefe(`${name}: keine Seitenfehler`, !fehler.length, fehler.join(' | '));
    await ctx.close();
  }
}
