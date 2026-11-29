// Talente: ein Baum aus Aesten und Knoten, den man mit Punkten freischaltet.
//
// Die Punkte kommen aus dem Log (punkte.js). Ausgegeben wird mit einem Log-Eintrag
// `type: 'talent'` — append-only wie jeder andere, ohne Einfluss auf Serie, Rang
// oder Plan (KEIN_TRAINING). Ein Knoten wirkt nur auf die Quests, nie auf das
// Training: er macht ein Ziel erreichbarer oder gibt einen Titel.
//
// Neue Aeste und Knoten kommen mit den Drops (Feld `aeste`): ein Eintrag mit
// bekannter Kennung haengt Knoten an einen bestehenden Ast, ein neuer legt einen
// Ast an. Die Wirkungen sind eine feste Liste (WIRKUNGEN); ein Drop verweist nur
// mit Typ und Zahl darauf und kann nichts ausfuehren.
//
// Stufen (Vorbild: Backstage): Jeder Ast läuft von seinen Basis-Knoten in eine Weggabelung
// (zwei Knoten, nur einer von beiden) und endet in einem Meister-Knoten. Gabel und Meister
// nennen ihre Voraussetzung ausdrücklich (`braucht`, bei mehreren: einer davon genügt) und
// hängen am letzten *Basis*-Knoten, nicht am letzten Knoten überhaupt: Knoten, die später mit
// einem Drop dazukommen, schieben sich davor und sind freiwillig. So bricht nichts weg, was
// schon gekauft ist. Dazu Synergien (zwei Knoten aus verschiedenen Ästen, kostenlos, von selbst).
//
// Der Ast "Stil" ist rein optisch: seine Knoten schalten Looks der Kutte frei (Wirkung `optik`,
// js/kuttenansicht.js) und wirken auf nichts sonst. Er hat dieselbe Form wie die anderen Aeste.
//
// Reine Funktionen, kein I/O.

import { LOOK_IDS } from './kuttenansicht.js';

export const SELTEN = 12;   // jeder wievielte Trainingstag gibt (ueber einen Hash des Datums) einen Punkt
export const WIRKUNGEN = ['optik', 'titel', 'tonnenFaktor', 'liftMinus', 'kugelDoppelt', 'mobilitaetZaehlt', 'mobilitaetWoche', 'lueckeWoche', 'vortag'];
const ZAHL = ['tonnenFaktor', 'liftMinus', 'lueckeWoche'];

const t = (de, en) => ({ de, en });

/** Die Aeste von Anfang an. Weitere kommen mit den Drops. Ein Knoten kostet so viele Punkte, wie er in seinem Ast steht (1, 2, 3 …). */
export const BASIS = [
  { id: 'kraft', name: t('Kraft', 'Strength'), knoten: [
    { id: 'kraft-1', name: t('Eisenträger', 'Iron bearer'), text: t('Der erste Schritt am Eisen.', 'The first step at the iron.'), wirkung: { typ: 'titel' } },
    { id: 'kraft-2', kosten: 2, name: t('Schwere Hände', 'Heavy hands'), text: t('Tonnen-Quests brauchen 10 % weniger.', 'Tonnage quests need 10 % less.'), wirkung: { typ: 'tonnenFaktor', wert: 0.9 } },
    { id: 'kraft-3', kosten: 3, name: t('Eisenherz', 'Iron heart'), text: t('Lift-Quests akzeptieren 2,5 kg weniger.', 'Lift quests accept 2.5 kg less.'), wirkung: { typ: 'liftMinus', wert: 2.5 } },
    { id: 'kraft-g1', kosten: 4, wahl: true, braucht: 'kraft-3', name: t('Schwere Kost', 'Heavy fare'), text: t('Tonnen-Quests brauchen weitere 10 % weniger.', 'Tonnage quests need a further 10 % less.'), wirkung: { typ: 'tonnenFaktor', wert: 0.9 } },
    { id: 'kraft-g2', kosten: 4, wahl: true, braucht: 'kraft-3', name: t('Sauberer Strich', 'Clean line'), text: t('Lift-Quests akzeptieren weitere 2,5 kg weniger.', 'Lift quests accept a further 2.5 kg less.'), wirkung: { typ: 'liftMinus', wert: 2.5 } },
    { id: 'kraft-m', kosten: 5, meister: true, braucht: ['kraft-g1', 'kraft-g2'], name: t('Eisenmeister', 'Iron master'), text: t('Meister der Kraft: der Ast ist zu Ende gegangen.', 'Master of strength: the branch is walked to its end.'), wirkung: { typ: 'titel' } }
  ] },
  { id: 'kugel', name: t('Kugel', 'Bell'), knoten: [
    { id: 'kugel-1', name: t('Kugelwerfer', 'Bell thrower'), text: t('Die Kugel kennt dich.', 'The bell knows you.'), wirkung: { typ: 'titel' } },
    { id: 'kugel-2', kosten: 2, name: t('Doppelter Schwung', 'Double swing'), text: t('Die Tonnen aus Kurs und Mosh Pit zählen in Tonnen-Quests doppelt.', 'Tonnes from course and Mosh Pit count double in tonnage quests.'), wirkung: { typ: 'kugelDoppelt' } },
    { id: 'kugel-g1', kosten: 4, wahl: true, braucht: 'kugel-2', name: t('Schwungrad', 'Flywheel'), text: t('Tonnen-Quests brauchen weitere 5 % weniger.', 'Tonnage quests need a further 5 % less.'), wirkung: { typ: 'tonnenFaktor', wert: 0.95 } },
    { id: 'kugel-g2', kosten: 4, wahl: true, braucht: 'kugel-2', name: t('Rundlauf', 'Smooth run'), text: t('Eine weitere Lücke in einer Wochen-Folge wird verziehen.', 'One more gap in a weeks-in-a-row quest is forgiven.'), wirkung: { typ: 'lueckeWoche', wert: 1 } },
    { id: 'kugel-m', kosten: 5, meister: true, braucht: ['kugel-g1', 'kugel-g2'], name: t('Kugelmeister', 'Bell master'), text: t('Meister der Kugel: der Ast ist zu Ende gegangen.', 'Master of the bell: the branch is walked to its end.'), wirkung: { typ: 'titel' } }
  ] },
  { id: 'beweglich', name: t('Beweglichkeit', 'Mobility'), knoten: [
    { id: 'beweglich-1', name: t('Gelenkig', 'Supple'), text: t('Wer sich dehnt, bricht nicht.', 'Who stretches does not break.'), wirkung: { typ: 'titel' } },
    { id: 'beweglich-2', kosten: 2, name: t('Beweglicher Tag', 'Supple day'), text: t('Mobility-Tage zählen in Quests als Trainingstage.', 'Mobility days count as training days in quests.'), wirkung: { typ: 'mobilitaetZaehlt' } },
    { id: 'beweglich-3', kosten: 3, name: t('Beweglichkeits-Woche', 'Supple week'), text: t('Zwei Mobility-Tage halten in einer Woche die Folge von Wochen-Quests.', 'Two mobility days keep a week in a weeks-in-a-row quest.'), wirkung: { typ: 'mobilitaetWoche' } },
    { id: 'beweglich-g1', kosten: 4, wahl: true, braucht: 'beweglich-3', name: t('Dehnbarer Plan', 'Stretchy plan'), text: t('Eine weitere Lücke in einer Wochen-Folge wird verziehen.', 'One more gap in a weeks-in-a-row quest is forgiven.'), wirkung: { typ: 'lueckeWoche', wert: 1 } },
    { id: 'beweglich-g2', kosten: 4, wahl: true, braucht: 'beweglich-3', name: t('Leichter Gang', 'Easy stride'), text: t('Tonnen-Quests brauchen weitere 5 % weniger.', 'Tonnage quests need a further 5 % less.'), wirkung: { typ: 'tonnenFaktor', wert: 0.95 } },
    { id: 'beweglich-m', kosten: 5, meister: true, braucht: ['beweglich-g1', 'beweglich-g2'], name: t('Gelenkmeister', 'Joint master'), text: t('Meister der Beweglichkeit: der Ast ist zu Ende gegangen.', 'Master of mobility: the branch is walked to its end.'), wirkung: { typ: 'titel' } }
  ] },
  { id: 'disziplin', name: t('Disziplin', 'Discipline'), knoten: [
    { id: 'disziplin-1', name: t('Stehaufmann', 'Roly-poly'), text: t('Hinfallen gehört dazu.', 'Falling is part of it.'), wirkung: { typ: 'titel' } },
    { id: 'disziplin-2', kosten: 2, name: t('Ruhetag', 'Rest day'), text: t('Eine Lücke in einer Wochen-Folge wird verziehen.', 'One gap in a weeks-in-a-row quest is forgiven.'), wirkung: { typ: 'lueckeWoche', wert: 1 } },
    { id: 'disziplin-3', kosten: 3, name: t('Vorlauf', 'Run-up'), text: t('Der letzte Tag des Vormonats zählt für Quests mit.', 'The last day of the previous month counts for quests.'), wirkung: { typ: 'vortag' } },
    { id: 'disziplin-g1', kosten: 4, wahl: true, braucht: 'disziplin-3', name: t('Durchhalter', 'Stayer'), text: t('Eine weitere Lücke in einer Wochen-Folge wird verziehen.', 'One more gap in a weeks-in-a-row quest is forgiven.'), wirkung: { typ: 'lueckeWoche', wert: 1 } },
    { id: 'disziplin-g2', kosten: 4, wahl: true, braucht: 'disziplin-3', name: t('Aufholjagd', 'Catch-up'), text: t('Lift-Quests akzeptieren weitere 2,5 kg weniger.', 'Lift quests accept a further 2.5 kg less.'), wirkung: { typ: 'liftMinus', wert: 2.5 } },
    { id: 'disziplin-m', kosten: 5, meister: true, braucht: ['disziplin-g1', 'disziplin-g2'], name: t('Disziplinmeister', 'Discipline master'), text: t('Meister der Disziplin: der Ast ist zu Ende gegangen.', 'Master of discipline: the branch is walked to its end.'), wirkung: { typ: 'titel' } }
  ] },
  { id: 'stil', kosmetik: true, name: t('Stil', 'Style'), knoten: [
    { id: 'stil-1', name: t('Dunkle Wäsche', 'Dark wash'), text: t('Die Kutte gibt es in dunklem Denim. Nur Optik.', 'The vest comes in dark denim. Looks only.'), wirkung: { typ: 'optik', wert: 'dunkel' } },
    { id: 'stil-2', kosten: 2, name: t('Schwarzes Leder', 'Black leather'), text: t('Die Kutte gibt es in Schwarz. Nur Optik.', 'The vest comes in black. Looks only.'), wirkung: { typ: 'optik', wert: 'schwarz' } },
    { id: 'stil-3', kosten: 3, name: t('Feldjacke', 'Field jacket'), text: t('Die Kutte gibt es in Oliv. Nur Optik.', 'The vest comes in olive. Looks only.'), wirkung: { typ: 'optik', wert: 'patina' } },
    { id: 'stil-g1', kosten: 4, wahl: true, braucht: 'stil-3', name: t('Goldnaht', 'Gold stitching'), text: t('Goldene Nähte und Nieten. Nur Optik.', 'Golden stitching and studs. Looks only.'), wirkung: { typ: 'optik', wert: 'gold' } },
    { id: 'stil-g2', kosten: 4, wahl: true, braucht: 'stil-3', name: t('Chromnieten', 'Chrome studs'), text: t('Silberne Nähte und Chromnieten. Nur Optik.', 'Silver stitching and chrome studs. Looks only.'), wirkung: { typ: 'optik', wert: 'chrom' } },
    { id: 'stil-m', kosten: 5, meister: true, braucht: ['stil-g1', 'stil-g2'], name: t('Stilmeister', 'Style master'), text: t('Meister des Stils: Die Kutte wird ganz golden, wenn du die Goldnaht gewählt hast, sonst chromsilbern.', 'Master of style: the vest turns all gold if you chose the gold stitching, otherwise chrome silver.'), wirkung: { typ: 'titel' } }
  ] }
];

/** Was an einem Knoten nicht stimmt: leere Liste = in Ordnung. */
export function pruefeKnoten(k) {
  const f = [];
  const text = (o, n) => { if (!o || !o.de || !o.en) f.push(`${k && k.id}.${n}: de und en noetig`); };
  if (!k || !/^[a-z0-9-]{3,40}$/.test(k.id || '')) return [`knoten: Kennung a-z, 0-9, Bindestrich, 3 bis 40 Zeichen (${k && k.id})`];
  text(k.name, 'name'); text(k.text, 'text');
  if (!k.wirkung || !WIRKUNGEN.includes(k.wirkung.typ)) f.push(`${k.id}: unbekannte Wirkung`);
  else if (ZAHL.includes(k.wirkung.typ) && !(k.wirkung.wert > 0)) f.push(`${k.id}: Wirkung braucht eine Zahl > 0`);
  else if (k.wirkung.typ === 'optik' && !LOOK_IDS.includes(k.wirkung.wert)) f.push(`${k.id}: optik braucht einen bekannten Look (${LOOK_IDS.join(', ')})`);
  if (k.kosten !== undefined && !(Number.isInteger(k.kosten) && k.kosten >= 1 && k.kosten <= 5)) f.push(`${k.id}: kosten 1 bis 5`);
  return f;
}

/** Aeste pruefen (BASIS oder `aeste` eines Drops). `vorhanden`: Knoten-Kennungen, die es schon gibt. */
export function pruefeAeste(aeste = [], vorhanden = new Set()) {
  const f = [], ids = new Set(vorhanden);
  for (const a of aeste) {
    if (!a || !/^[a-z0-9-]{2,24}$/.test(a.id || '')) { f.push(`ast: Kennung (${a && a.id})`); continue; }
    if (!Array.isArray(a.knoten) || !a.knoten.length) f.push(`${a.id}: keine Knoten`);
    if (a.name !== undefined && (!a.name.de || !a.name.en)) f.push(`${a.id}.name: de und en noetig`);
    for (const k of a.knoten || []) {
      f.push(...pruefeKnoten(k));
      if (ids.has(k.id)) f.push(`${k.id}: Kennung doppelt`);
      ids.add(k.id);
      for (const b of [].concat(k.braucht === undefined || k.braucht === null ? [] : k.braucht)) if (!ids.has(b)) f.push(`${k.id}: braucht ${b}, den es noch nicht gibt`);
    }
  }
  return f;
}

/** Gabel und Meister bilden die "Krone" eines Astes: sie stehen immer ganz am Ende. */
const krone = k => !!(k.wahl || k.meister);

/**
 * Alle Aeste, die heute gelten: BASIS plus die `aeste` der Drops bis heute,
 * aelteste zuerst. Ein regulaerer Knoten braucht standardmaessig den davor im selben Ast.
 * Knoten aus Drops reihen sich hinter die regulaeren der BASIS und *vor* die Krone
 * (Gabel, Meister); deren Voraussetzung steht fest in der BASIS und aendert sich nicht.
 */
export function aeste(drops = []) {
  const out = BASIS.map(a => ({ ...a, regulaer: a.knoten.filter(k => !krone(k)).map(k => ({ ...k })), krone: a.knoten.filter(krone).map(k => ({ ...k })) }));
  for (const d of [...drops].sort((a, b) => a.datum.localeCompare(b.datum))) {
    for (const neu of d.aeste || []) {
      let ast = out.find(a => a.id === neu.id);
      if (!ast) { ast = { id: neu.id, name: neu.name, regulaer: [], krone: [] }; out.push(ast); }
      for (const k of neu.knoten || []) ast.regulaer.push({ ...k });
    }
  }
  return out.map(({ regulaer, krone: kr, ...ast }) => {
    regulaer.forEach((k, i) => { k.ast = ast.id; if (k.braucht === undefined) k.braucht = i ? regulaer[i - 1].id : null; });
    kr.forEach(k => { k.ast = ast.id; });
    return { ...ast, knoten: regulaer.concat(kr) };
  });
}

const alleKnoten = liste => liste.flatMap(a => a.knoten);

/** Kennung -> { k, ast }. Ein BASIS-Knoten ohne `aeste()` kennt seinen Ast nicht, deshalb von hier. */
const knotenInfo = liste => new Map(liste.flatMap(a => a.knoten.map(k => [k.id, { k, ast: a.id }])));

/** Ist die Voraussetzung erfuellt? `braucht` ist eine Kennung oder eine Liste (einer davon genuegt). */
const vorausgesetzt = (braucht, da) => braucht === undefined || braucht === null || [].concat(braucht).some(id => da.some(d => d.id === id));

/**
 * Was bisher freigeschaltet ist: die `talent`-Eintraege im Log, in zeitlicher
 * Reihenfolge, mit Voraussetzung. Ein Eintrag, dessen Knoten es nicht gibt, der
 * schon da ist, dessen Voraussetzung fehlt oder der der zweite Weg einer
 * Weggabelung waere, zaehlt nicht. [{ id, datum, kosten }]
 */
export function besitz(logs = [], liste = BASIS) {
  const info = knotenInfo(liste);
  const eintraege = logs.filter(l => l && l.type === 'talent' && l.date && typeof l.knoten === 'string')
    .sort((a, b) => a.date.localeCompare(b.date) || String(a.finished || '').localeCompare(String(b.finished || '')));
  const out = [];
  for (const e of eintraege) {
    const i = info.get(e.knoten);
    if (!i || out.some(o => o.id === i.k.id)) continue;
    if (!vorausgesetzt(i.k.braucht, out)) continue;
    if (i.k.wahl && out.some(o => { const x = info.get(o.id); return x && x.k.wahl && x.ast === i.ast; })) continue;
    out.push({ id: i.k.id, datum: e.date, kosten: i.k.kosten || 1 });
  }
  return out;
}

/**
 * Synergien: zwei Knoten aus *verschiedenen* Aesten schalten gemeinsam eine Wirkung frei.
 * Kostenlos, von selbst, nur aus Basis-Knoten (sonst hinge eine Synergie an einem Drop).
 */
export const SYNERGIEN = [
  { id: 'syn-schwer', req: ['kraft-2', 'kugel-2'], name: t('Schwerer Schwung', 'Heavy swing'),
    text: t('Tonnen-Quests brauchen weitere 5 % weniger.', 'Tonnage quests need a further 5 % less.'), wirkung: { typ: 'tonnenFaktor', wert: 0.95 } },
  { id: 'syn-folge', req: ['beweglich-2', 'disziplin-2'], name: t('Geschmeidige Folge', 'Supple streak'),
    text: t('Eine weitere Lücke in einer Wochen-Folge wird verziehen.', 'One more gap in a weeks-in-a-row quest is forgiven.'), wirkung: { typ: 'lueckeWoche', wert: 1 } },
  { id: 'syn-wille', req: ['kraft-3', 'disziplin-3'], name: t('Eiserner Wille', 'Iron will'),
    text: t('Lift-Quests akzeptieren weitere 1 kg weniger.', 'Lift quests accept a further 1 kg less.'), wirkung: { typ: 'liftMinus', wert: 1 } },
  { id: 'syn-rund', req: ['kugel-2', 'beweglich-2'], name: t('Rundumschlag', 'All-rounder'),
    text: t('Ein Titel für alle, die Kugel und Beweglichkeit zusammenbringen.', 'A title for those who bring bell and mobility together.'), wirkung: { typ: 'titel' } }
];

/** Die Synergien, deren beide Knoten da sind. */
export const synergien = (haben = []) => SYNERGIEN.filter(y => y.req.every(id => haben.some(h => h.id === id)));

/** Obergrenzen, damit viele Wirkungen zusammen die Quests nicht aushoehlen. */
export const DECKEL = { tonnenFaktor: 0.7, liftMinus: 7.5, lueckeWoche: 3 };

/** Die Summe der Wirkungen aller freigeschalteten Knoten und aktiven Synergien, mit Deckel. */
export function wirkungen(haben = [], liste = BASIS) {
  const knoten = new Map(alleKnoten(liste).map(k => [k.id, k]));
  const w = { titel: [], tonnenFaktor: 1, liftMinus: 0, kugelDoppelt: false, mobilitaetZaehlt: false, mobilitaetWoche: false, lueckeWoche: 0, vortag: false, syn: [], looks: [], titelListe: [] };
  const anwenden = (wirkung, name, id) => {
    const { typ, wert } = wirkung;
    if (typ === 'titel') { w.titel.push(name); w.titelListe.push({ id, name }); }
    else if (typ === 'tonnenFaktor') w.tonnenFaktor *= wert;
    else if (typ === 'liftMinus') w.liftMinus += wert;
    else if (typ === 'lueckeWoche') w.lueckeWoche += wert;
    else if (typ === 'optik') { if (!w.looks.includes(wert)) w.looks.push(wert); }
    else w[typ] = true;
  };
  for (const h of haben) {
    const k = knoten.get(h.id);
    if (k) anwenden(k.wirkung, k.name, k.id);
  }
  for (const y of synergien(haben)) { anwenden(y.wirkung, y.name, y.id); w.syn.push(y.id); }
  w.tonnenFaktor = Math.max(DECKEL.tonnenFaktor, Math.round(w.tonnenFaktor * 1000) / 1000);
  w.liftMinus = Math.min(DECKEL.liftMinus, w.liftMinus);
  w.lueckeWoche = Math.min(DECKEL.lueckeWoche, w.lueckeWoche);
  return w;
}

/**
 * Die Meisterschaft: ein Ast ist gemeistert, wenn sein Meister-Knoten freigeschaltet ist.
 * Nur die vier Basis-Aeste. [{ id, name, titel, fertig, datum }] — `titel` ist der Name des Meister-Knotens.
 */
export function meister(haben = []) {
  return BASIS.map(a => {
    const k = a.knoten.find(x => x.meister), h = k && haben.find(x => x.id === k.id);
    return { id: a.id, name: a.name, kosmetik: !!a.kosmetik, titel: k ? k.name : t(a.name.de, a.name.en), fertig: !!h, datum: h ? h.datum : null };
  });
}

/**
 * Die Looks der Kutte, die freigeschaltet sind: Denim gehoert jedem, dazu die Knoten des
 * Stil-Astes; mit dem Stilmeister kommt die ganze Kutte hinzu, golden oder chrom je nach Weg.
 */
export function looks(haben = [], liste = BASIS) {
  const frei = ['denim', ...wirkungen(haben, liste).looks];
  if (haben.some(h => h.id === 'stil-m')) frei.push(haben.some(h => h.id === 'stil-g1') ? 'goldkutte' : 'chromkutte');
  return frei;
}

/** Je Ast: wie viele Knoten sind frei, von wie vielen erreichbar (von zwei Wegen zaehlt einer). */
export function stufen(haben = [], liste = BASIS) {
  return liste.map(a => {
    const wege = a.knoten.filter(k => k.wahl).length;
    return { id: a.id, name: a.name, frei: a.knoten.filter(k => haben.some(h => h.id === k.id)).length, gesamt: a.knoten.length - Math.max(0, wege - 1) };
  });
}

/** Kann dieser Knoten jetzt freigeschaltet werden? Gruende: 'da', 'unbekannt', 'weg', 'braucht', 'punkte' oder null. */
export function sperre(knotenId, haben = [], liste = BASIS, verfuegbar = 0) {
  const info = knotenInfo(liste), i = info.get(knotenId);
  if (!i) return 'unbekannt';
  if (haben.some(h => h.id === i.k.id)) return 'da';
  if (i.k.wahl && haben.some(h => { const x = info.get(h.id); return x && x.k.wahl && x.ast === i.ast; })) return 'weg';
  if (!vorausgesetzt(i.k.braucht, haben)) return 'braucht';
  if (verfuegbar < (i.k.kosten || 1)) return 'punkte';
  return null;
}

/**
 * Weitere Titel zu den Wirkungen dazunehmen (etwa "Veteran 2026" aus dem Jahresalbum, album.js): neue
 * Wirkungen, `w` bleibt unveraendert. Ein Titel mit schon bekannter Kennung kommt nicht doppelt.
 */
export function titelDazu(w, extra = []) {
  const neu = (extra || []).filter(x => x && x.id && x.name && !(w.titelListe || []).some(y => y.id === x.id));
  return { ...w, titel: [...(w.titel || []), ...neu.map(x => x.name)], titelListe: [...(w.titelListe || []), ...neu.map(x => ({ id: x.id, name: x.name }))] };
}

/** Der gewaehlte Titel als { id, name }, wenn er freigeschaltet ist, sonst null. */
export const titel = (w, wahl) => (wahl && (w.titelListe || []).find(x => x.id === wahl)) || null;

/** Der Log-Eintrag, der einen Knoten freischaltet. */
export const eintrag = (knotenId, datum) => ({ date: datum, type: 'talent', knoten: knotenId, finished: new Date().toISOString() });
