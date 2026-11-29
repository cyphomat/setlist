// Die Talente-Seite als HTML: Aeste als Spalten, Knoten mit Zustand, Weggabelung,
// Meister, Synergien und die Liste "Woher die Punkte kommen".
//
// Nur das Zeichnen. Gerechnet wird in talente.js und punkte.js; hier kommt der fertige
// Stand (`ts`) hinein und ein String heraus. Texte, Escaping und Datum reicht app.js
// als `c` herein (t, lokal, datum, esc, sp), damit dieses Modul rein und testbar bleibt.
//
// Reine Funktionen, kein I/O. Die Texte stehen in i18n.js (tal.*).

import { sperre, stufen, SYNERGIEN, synergien } from './talente.js';

/** Punkte nach Quelle: [{ art, n, punkte }], die ergiebigste zuerst. */
export function quellen(liste = []) {
  const m = new Map();
  for (const p of liste) {
    if (!p || !p.art) continue;
    const x = m.get(p.art) || { art: p.art, n: 0, punkte: 0 };
    x.n++; x.punkte += p.punkte || 0;
    m.set(p.art, x);
  }
  return [...m.values()].sort((a, b) => b.punkte - a.punkte || a.art.localeCompare(b.art));
}

/** Der Zustand eines Knotens fuer die Anzeige: da | kann | punkte | braucht | weg. */
export function zustand(k, ts) {
  const s = sperre(k.id, ts.haben, ts.liste, ts.frei);
  return s === null ? 'kann' : s;
}

/**
 * Der ganze Inhalt der Seite. `ts`: { liste, haben, w, pk, frei } aus talentStand (app.js).
 * `c`: { t, lokal, datum, esc, sp, frisch, titelWahl } — `frisch` ist die Kennung des gerade gekauften Knotens,
 * `titelWahl` die des gewaehlten Titels (nur dieses Geraet kennt sie).
 */
export function talenteHtml(ts, c) {
  const { t, lokal, datum, esc, sp, frisch = null, titelWahl = null } = c;
  const alle = new Map(ts.liste.flatMap(a => a.knoten.map(k => [k.id, k])));
  const haben = new Map(ts.haben.map(h => [h.id, h]));
  const name = k => esc(lokal(k.name, sp));

  const knoten = k => {
    const h = haben.get(k.id), z = h ? 'da' : zustand(k, ts);
    const braucht = [].concat(k.braucht || []).map(id => alle.get(id)).filter(Boolean).map(x => lokal(x.name, sp)).join(` ${t('tal.oder')} `);
    const status = z === 'da' ? t('tal.da', { datum: datum(h.datum) })
      : z === 'weg' ? t('tal.weg')
      : z === 'braucht' ? t('tal.braucht', { name: braucht })
      : z === 'punkte' ? t('tal.zuWenig') : '';
    const marke = k.meister ? t('tal.meisterLbl') : '';
    const kosten = k.kosten || 1;
    const klasse = ['tal-knoten', z, k.meister ? 'meister' : '', k.wahl ? 'wahl' : '', frisch === k.id ? 'frisch' : ''].filter(Boolean).join(' ');
    return `<div class="${klasse}" data-knoten="${esc(k.id)}">
      ${marke ? `<span class="tal-marke">${esc(marke)}</span>` : ''}
      <b>${name(k)}</b>
      <p>${esc(lokal(k.text, sp))}</p>
      <span class="fine">${esc([z === 'da' ? '' : t('tal.kosten', { n: kosten }), status].filter(Boolean).join(' · '))}</span>
      ${z === 'kann' ? `<button class="btn small" data-talent="${esc(k.id)}">${esc(t('tal.freischalten', { n: kosten }))}</button>` : ''}
    </div>`;
  };

  const ast = (a, stand) => {
    const regulaer = a.knoten.filter(k => !k.wahl && !k.meister), wege = a.knoten.filter(k => k.wahl), meister = a.knoten.filter(k => k.meister);
    const anteil = stand.gesamt ? Math.round(stand.frei / stand.gesamt * 100) : 0;
    return `<section class="tal-astbox" data-ast="${esc(a.id)}">
      <header class="tal-asthead"><h2>${esc(lokal(a.name, sp))}</h2>
        <span class="fine">${esc(t('tal.astStand', { n: stand.frei, gesamt: stand.gesamt }))}</span>
        <span class="bar"><i style="width:${anteil}%"></i></span></header>
      <div class="tal-pfad">
        ${regulaer.map(knoten).join('')}
        ${wege.length > 1 ? `<div class="tal-wahl"><span class="tal-wahllbl">${esc(t('tal.wahlKopf'))}</span>
          <div class="tal-wahlrow">${wege.map(knoten).join(`<span class="tal-oder">${esc(t('tal.oder'))}</span>`)}</div></div>` : wege.map(knoten).join('')}
        ${meister.map(knoten).join('')}
      </div>
    </section>`;
  };

  const stand = stufen(ts.haben, ts.liste);
  const titel = ts.w.titel.map(n => lokal(n, sp));
  const q = quellen(ts.pk.liste);
  const aktiv = new Set(synergien(ts.haben).map(y => y.id));
  const syn = y => {
    const [a, b] = y.req.map(id => alle.get(id));
    const an = aktiv.has(y.id);
    return `<div class="tal-syn${an ? ' an' : ''}" data-syn="${esc(y.id)}">
      <b>${esc(lokal(y.name, sp))}</b>
      <span class="fine">${esc(a ? lokal(a.name, sp) : '?')} + ${esc(b ? lokal(b.name, sp) : '?')}</span>
      <p>${esc(lokal(y.text, sp))}</p>
      <span class="fine">${esc(an ? t('tal.synAn') : t('tal.synAus'))}</span>
    </div>`;
  };
  const letzte = ts.pk.liste.slice(-5).reverse();
  const wahl = (ts.w.titelListe || []).length
    ? `<label class="tal-titel"><span>${esc(t('tal.titelWahl'))}</span><select data-titel aria-label="${esc(t('tal.titelWahl'))}">
        <option value="">${esc(t('tal.ohneTitel'))}</option>
        ${ts.w.titelListe.map(x => `<option value="${esc(x.id)}"${x.id === titelWahl ? ' selected' : ''}>${esc(lokal(x.name, sp))}</option>`).join('')}
      </select></label>` : '';

  return `<div class="card talente">
    <div class="tal-zeile"><span class="tal-punkte"><b>${ts.frei}</b> ${esc(t('tal.frei'))}</span>
      <span class="fine">${esc(t('tal.verdient', { n: ts.pk.gesamt }))}</span></div>
    ${titel.length ? `<p class="fine">${esc(t('tal.titelZeile', { liste: titel.join(' · ') }))}</p>` : ''}
    ${wahl}
    <p class="fine">${esc(t('tal.fine'))}</p>
    <details class="tal-quellen"><summary>${esc(t('tal.quellen'))}</summary>
      ${q.length ? `<ul>${q.map(x => `<li><span>${esc(t(`tal.q.${x.art}`))} · ${x.n}×</span><span>+${x.punkte}</span></li>`).join('')}</ul>` : `<p class="fine">${esc(t('tal.keineQuelle'))}</p>`}
    </details>
    ${letzte.length ? `<ul>${letzte.map(p => `<li><span>${esc(datum(p.datum))} · ${esc(t(`tal.q.${p.art}`))}</span><span>+${p.punkte}</span></li>`).join('')}</ul>` : ''}
  </div>
  <div class="tal-baum">${ts.liste.map((a, i) => ast(a, stand[i])).join('')}</div>
  <h2>${esc(t('tal.syn'))}</h2>
  <p class="fine">${esc(t('tal.synFine'))}</p>
  <div class="tal-synraster">${SYNERGIEN.map(syn).join('')}</div>
  <p class="fine">${esc(t('tal.endgueltig'))}</p>`;
}
