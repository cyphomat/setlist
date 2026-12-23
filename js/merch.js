// Der Merch-Stand: Kutte, Schallplatten, Rang, Tourshirts.
//
// Spiel, aber ehrlich. Alles hier wird aus den Logs abgeleitet und nirgends
// gespeichert — wie der Zustand selbst. Wer state.json neu berechnet, hat
// danach dieselbe Kutte.
//
// DIE LEITREGEL: belohnt wird Regelmaessigkeit und Qualitaet, nie Menge um
// jeden Preis. Deshalb gibt es hier keinen Aufnaeher fuers Trainieren trotz
// Verletzung, keinen fuer mehr Einheiten als geplant und keinen fuer zehn
// Max-Outs. Der Rang zaehlt Wochen, nicht Einheiten: eine fuenfte Einheit
// in derselben Woche bringt dort nichts. Und was nur mit Daten von
// intervals.icu geht, fehlt ohne sie — es steht dann nicht als verfehlt da.
//
// Reine Funktionen, kein I/O.

import { applyLog, initialState, ymd } from './program.js';
import { tonnage, gewichtsReihe, wochenSerie, intensitaetsAbgleich } from './stats.js';
import { pausenFenster } from './verletzung.js';
import { physioTage, physioWochen, WOCHE_AB } from './physio.js';
import { HILFS, bereinige } from './hilfs.js';
import { serienMarken } from './soundcheck.js';
import * as ZU from './zusammen.js';
import { kursLogs, TESTS, tests as kursTests } from './kurs.js';
import { moshLogs } from './moshpit.js';
import { curlsLogs } from './curls.js';
import * as AN from './anlaesse.js';
import { ersterKomplett } from './advent.js';

/** Was als Gig zaehlt: alles, wofuer man ins Studio gegangen ist — und jede Fahrt. */
export const GIG_TYPEN = ['strength', 'wod', 'unplugged', 'kurs', 'moshpit', 'maxout'];
const typ = l => l.type || 'strength';
const istGig = l => l && l.date && GIG_TYPEN.includes(typ(l));
const istKraft = l => typ(l) === 'strength' && Array.isArray(l.lifts);
/** Zaehlt in der Tour als Kraft-Einheit: 5x5, Kurs (Kettlebell), Mosh Pit, Max-out. */
const istKraftOderKurs = l => !!l && (istKraft(l) || ['kurs', 'moshpit', 'maxout'].includes(typ(l)));
/** Fahrten kommen von intervals.icu, nicht aus den Logs. Nur die mit Datum zaehlen. */
const mitDatum = (fahrten = []) => fahrten.filter(f => f && f.date);

const zeit = l => l.finished || l.started || '';
/** Dieselbe Reihenfolge wie deriveState — sonst rechnet die Kutte anders als das Programm. */
export function sortiert(logs = []) {
  return logs.filter(l => l && l.date)
    .sort((a, b) => a.date.localeCompare(b.date) || zeit(a).localeCompare(zeit(b)));
}

/**
 * Jeder Log mit dem Zustand davor und danach. So lassen sich Momente
 * erkennen, die im Endzustand nicht mehr zu sehen sind — etwa dass ein
 * Rueckweg erreicht wurde.
 */
export function zeitleiste(logs = [], config) {
  let s = initialState(config);
  const out = [];
  for (const log of sortiert(logs)) {
    // Ein kaputter Krafteintrag soll die Kutte nicht lahmlegen.
    if (typ(log) === 'strength' && !Array.isArray(log.lifts)) continue;
    const n = applyLog(s, config, log);
    out.push({ log, vorher: s, nachher: n });
    s = n;
  }
  return out;
}

/* ============================== Die Kutte ============================== */

const GIG_STUFEN = [10, 25, 50, 100, 250];
const SERIE_STUFEN = [4, 12, 26, 52];
/** Wochen mit mindestens dreimal Mobility — 1, 4, 12 solcher Wochen. */
export const GELENKIG_STUFEN = [1, 4, 12];
export const GELENKIG_TAGE = 3;
/** Wochen mit drei Physio-Tagen. Belohnt das Dranbleiben, nie Schmerzwert oder Stufe. */
export const PHYSIO_STUFEN = [1, 4, 12];
/** Stimmgeraet: Wochen mit mindestens dreimal Waage — 1, 4, 12 solcher Wochen. */
export const STIMM_STUFEN = [1, 4, 12];
export const STIMM_TAGE = 3;
const PLATTEN_STUFEN = [1, 2, 3, 4];
/** Besiegte Monats-Endgegner — 1, 3, 6, 12 Monate. */
export const TOUR_STUFEN = [1, 3, 6, 12];
/** Wochen-Soundcheck so viele Wochen in Folge. */
export const SOUNDCHECK_STUFEN = [4, 12];
/** Gemeinsame Trainingstage insgesamt: 5, 15, 30. Tage, nicht Saetze — wie beim Rang zaehlt Verlaesslichkeit. */
export const PARTNER_STUFEN = [5, 15, 30];
/** Wochen in Folge mit mindestens einer gemeinsamen Einheit. */
export const VERABREDUNG_STUFEN = [2, 4, 8];
/** Eine Platte = 20 kg je Seite, wie im Kraftsport ueblich. */
export const PLATTE_KG = 20;
/** 1000 lb in kg. */
export const CLUB_KG = 453.6;
const CLUB_LIFTS = ['squat', 'bench', 'deadlift'];
/** Koerpergewicht-Marken. Klassische Richtwerte, keine Normen. */
export const KOERPER_MARKEN = [
  { lift: 'bench', faktor: 1 },
  { lift: 'squat', faktor: 1.5 },
  { lift: 'deadlift', faktor: 2 },
  { lift: 'ohp', faktor: 0.75 }
];
/** So alt darf ein Waagenwert hoechstens sein, um fuer einen Tag zu gelten. */
const WAAGE_TAGE = 14;

const plattenKg = (bar, n) => bar + 2 * PLATTE_KG * n;

/* Das Rad. Kilometer und Hoehenmeter sind Summen wie die Tonnen beim
   Eisen; die uebrigen belohnen etwas anderes als Menge: eine lange Fahrt am
   Stueck, die Disziplin, locker zu bleiben, wenn locker geplant ist, und
   Wochen, in denen beides stattfand. Kraft und Rad am selben Tag gibt es
   hier bewusst nicht — davor warnt die App an anderer Stelle.          */
export const KM_STUFEN = [100, 500, 1000, 2500, 5000];
/** Einmal den Everest hoch. */
export const HOEHE_M = 8848;
export const CENTURY_KM = 100;
const DOOM_N = 10, OPENAIR_N = 10;
/* Hilfsuebungen: Regelmaessigkeit (Einheiten mit Hilfsarbeit) und ein
   Qualitaetsmerkmal (Klimmzuege am Stueck) — keine Wiederholungssummen. */
export const ROADCREW_N = 10, HANGAR_WDH = 10;
const ZUG = new Set(HILFS.filter(h => h.zug).map(h => h.id));
const CROSSOVER_STUFEN = [1, 10, 26];
/**
 * Aufnaeher zu den Anlaessen (js/anlaesse.js): eine Einheit im Zeitfenster
 * genuegt, keine Serie und keine Zahl. Das Fenster ist das des Banners.
 * Im Katalog stehen sie erst, wenn sie verdient sind: ein Kreis, der
 * monatelang nicht zu erreichen ist, waere nur Leere an der Wand.
 */
export const ANLASS_AUFNAEHER = {
  weihnachtsgig: ['weihnachten'], eiersuche: ['ostern'], geisterstunde: ['halloween'], kerze: ['lemmy', 'ozzy']
};
/** Je Anlass-Aufnaeher der erste Tag aus `tage` im Fenster. */
export function anlassAufnaeher(tage = []) {
  const sortiert = [...new Set(tage)].sort();
  const out = {};
  for (const [id, anlaesse] of Object.entries(ANLASS_AUFNAEHER)) {
    const gesucht = anlaesse.map(a => AN.finde(a)).filter(Boolean);
    const tag = sortiert.find(d => gesucht.some(a => AN.trifft(a, d)));
    if (tag) out[id] = tag;
  }
  return out;
}
/* Kettlebell: Phasen des Kurses (Einheiten), die drei Checks (in der Reihenfolge von TESTS),
   Erhoehungen der Kugel und Serien im Mosh Pit. */
export const KURS_PHASEN = [{ id: 'fundament', n: 12 }, { id: 'grundlage', n: 24 }, { id: 'ausbau', n: 36 }];
export const KUGEL_STUFEN = [1, 5];
/** Die Kugel-Leiter nach Wochen mit Kurs oder Mosh Pit (kugelRang). */
export const KUGEL_RAENGE = [
  { id: 'eisenkind', wochen: 1 },
  { id: 'lehrling', wochen: 4 },
  { id: 'schmied', wochen: 12 },
  { id: 'eisenmeister', wochen: 26 }
];
export const PIT_SERIE_STUFEN = [3, 6];
/** Curls for the Girls: so oft gespielt (Garagenband, Sunset Strip, Arena, Heavy Rotation). */
export const HAIR_STUFEN = [1, 5, 15, 30];
const CHECKS = Object.entries(TESTS).map(([woche, id]) => ({ woche: Number(woche), id }));

/**
 * Welche Aufnaeher es fuer diese Konfiguration ueberhaupt gibt.
 * `gruppe` ist die Leiter: an der Wand steht je Gruppe nur der naechste
 * fehlende, damit keine Weste voller leerer Kreise entsteht.
 */
export function katalog(config = {}, { mitGewicht = false, mitRad = false, mitHoehe = false, mitPlan = false, mitZusammen = false, mitKurs = false, mitPit = false, mitCurls = false, mitPhysio = false, mitKursZusammen = false, mitPitZusammen = false, anlaesse = [], advent = false } = {}) {
  const lifts = grund(config.lifts);
  const bar = config.bar || 20;
  const out = [];
  const p = (id, kategorie, gruppe, key, vars = {}) => out.push({ id, kategorie, gruppe, key, vars });

  p('debuet', 'buehne', 'debuet', 'merch.p.debuet');
  for (const n of GIG_STUFEN) p(`gigs-${n}`, 'buehne', 'gigs', 'merch.p.gigs', { n });
  p('jam', 'buehne', 'jam', 'merch.p.jam');
  p('unplugged', 'buehne', 'unplugged', 'merch.p.unplugged', { n: 10 });
  p('maxout', 'buehne', 'maxout', 'merch.p.maxout');
  p('zugaben', 'buehne', 'zugaben', 'merch.p.zugaben', { n: 10 });
  p('tight', 'buehne', 'tight', 'merch.p.tight', { n: 10 });
  p('roadcrew', 'buehne', 'roadcrew', 'merch.p.roadcrew', { n: ROADCREW_N });

  for (const [id, def] of Object.entries(lifts)) {
    for (const n of PLATTEN_STUFEN) {
      p(`platten-${id}-${n}`, 'kraft', `platten-${id}`, 'merch.p.platten',
        { name: def.name || id, n, kg: plattenKg(bar, n) });
    }
  }
  if (CLUB_LIFTS.every(id => lifts[id])) p('club', 'kraft', 'club', 'merch.p.club', { kg: CLUB_KG });
  p('hangar', 'kraft', 'hangar', 'merch.p.hangar', { n: HANGAR_WDH });
  for (const n of GELENKIG_STUFEN) p(`gelenkig-${n}`, 'kraft', 'gelenkig', 'merch.p.gelenkig', { n, tage: GELENKIG_TAGE });
  // Wer nie Physio eingetragen hat, bekommt keine leeren Kreise dafuer.
  if (mitPhysio) for (const n of PHYSIO_STUFEN) p(`physio-${n}`, 'kraft', 'physio', `merch.p.physio-${n}`, { n, tage: WOCHE_AB });
  if (mitGewicht) {
    for (const m of KOERPER_MARKEN) {
      if (!lifts[m.lift]) continue;
      p(`koerper-${m.lift}`, 'kraft', `koerper-${m.lift}`, 'merch.p.koerper',
        { name: lifts[m.lift].name || m.lift, f: m.faktor });
    }
  }

  if (mitRad) {
    for (const n of KM_STUFEN) p(`km-${n}`, 'rad', 'km', 'merch.p.km', { n });
    if (mitHoehe) p('hoehe', 'rad', 'hoehe', 'merch.p.hoehe', { m: HOEHE_M });
    p('century', 'rad', 'century', 'merch.p.century', { km: CENTURY_KM });
    if (mitPlan) p('doom', 'rad', 'doom', 'merch.p.doom', { n: DOOM_N });
    p('openair', 'rad', 'openair', 'merch.p.openair', { n: OPENAIR_N });
    for (const n of CROSSOVER_STUFEN) p(`crossover-${n}`, 'rad', 'crossover', 'merch.p.crossover', { n });
  }

  p('comeback', 'comeback', 'comeback', 'merch.p.comeback');
  p('rueckweg', 'comeback', 'rueckweg', 'merch.p.rueckweg');
  if (Object.values(lifts).some(d => d && d.reference)) p('reunion', 'comeback', 'reunion', 'merch.p.reunion');

  for (const n of SERIE_STUFEN) p(`serie-${n}`, 'serie', 'serie', 'merch.p.serie', { n });
  if (kraftGeplant(config)) for (const n of TOUR_STUFEN) p(`tour-${n}`, 'tour', 'tour', 'merch.p.tour', { n });
  for (const n of SOUNDCHECK_STUFEN) p(`soundcheck-${n}`, 'tour', 'soundcheck', 'merch.p.soundcheck', { n });
  // Ohne Waage gibt es nichts zu stimmen — und keine leeren Kreise dafuer.
  if (mitGewicht) for (const n of STIMM_STUFEN) p(`stimm-${n}`, 'tour', 'stimm', `merch.p.stimm-${n}`, { n, tage: STIMM_TAGE });
  // Wer nie mit jemandem verabredet war, bekommt keine leeren Kreise dafuer —
  // wie bei den Fahrten: was es ohne die Daten nicht gibt, fehlt nicht.
  if (mitZusammen) {
    p('duett', 'buehne', 'duett', 'merch.p.duett');
    p('faustgruss', 'buehne', 'faustgruss', 'merch.p.faustgruss');
    for (const n of PARTNER_STUFEN) p(`partner-${n}`, 'buehne', 'partner', 'merch.p.partner', { n });
    for (const n of VERABREDUNG_STUFEN) p(`verabredung-${n}`, 'buehne', 'verabredung', 'merch.p.verabredung', { n });
  }
  // Wer nie einen Kurs oder Mosh Pit gemacht hat, bekommt keine leeren Kreise dafuer.
  if (mitKurs) {
    p('kurs-start', 'buehne', 'kurs-start', 'merch.p.kurs-start');
    for (const k of KURS_PHASEN) p(`kurs-${k.id}`, 'buehne', 'kurs', `merch.p.kurs-${k.id}`);
    CHECKS.forEach((c, i) => p(`check-${i + 1}`, 'buehne', 'check', 'merch.p.check', { n: i + 1, woche: c.woche }));
    for (const n of KUGEL_STUFEN) p(`kugel-${n}`, 'buehne', 'kugel', 'merch.p.kugel', { n });
    KUGEL_RAENGE.forEach((r, k) => p(`kugelrang-${k + 1}`, 'buehne', 'kugelrang', `merch.p.kugelrang-${k + 1}`));
    p('kursboss', 'buehne', 'kursboss', 'merch.p.kursboss');
  }
  if (mitKursZusammen) {
    p('kurs-duett', 'buehne', 'kurs-duett', 'merch.p.kurs-duett');
    p('check-duett', 'buehne', 'check-duett', 'merch.p.check-duett');
  }
  if (mitPitZusammen) p('pit-duett', 'buehne', 'pit-duett', 'merch.p.pit-duett');
  if (mitPit) {
    p('pit-start', 'buehne', 'pit-start', 'merch.p.pit-start');
    p('pit-sprung', 'buehne', 'pit-sprung', 'merch.p.pit-sprung');
    for (const n of PIT_SERIE_STUFEN) p(`pit-serie-${n}`, 'buehne', 'pit-serie', 'merch.p.pit-serie', { n });
  }
  // Wer nie Curls gespielt hat, bekommt keine leeren Kreise dafuer.
  if (mitCurls) for (const n of HAIR_STUFEN) p(`hair-${n}`, 'buehne', 'hair', `merch.p.hair-${n}`, { n });
  for (const id of Object.keys(ANLASS_AUFNAEHER)) if (anlaesse.includes(id)) p(id, 'buehne', id, `merch.p.${id}`);
  // Advent: wie die Anlass-Aufnaeher erst da, wenn alle 24 Tuerchen erledigt sind (js/advent.js).
  if (advent) p('advent', 'buehne', 'advent', 'merch.p.advent');
  return out;
}

/**
 * Kurs und Mosh Pit. Alles aus den Logs: Einheiten zaehlen, Checks mit "geschafft",
 * Kugel nur dann "schwerer", wenn sie die hoechste bisherige im selben Baustein
 * uebertrifft (wer zurueckgeht und wieder hochkommt, bekommt nichts doppelt).
 */
function kettlebellAufnaeher(kl, ml, setze, gemDaten = new Set(), logs = []) {
  if (kl.length) setze('kurs-start', kl[0].date);
  for (const k of KURS_PHASEN) if (kl.length >= k.n) setze(`kurs-${k.id}`, kl[k.n - 1].date);
  CHECKS.forEach((c, i) => {
    const l = kl.find(x => x.test === c.id && x.geschafft === true);
    if (l) setze(`check-${i + 1}`, l.date);
  });
  const hoechste = {};
  let erhoeht = 0;
  for (const l of kl) {
    for (const [k, v] of Object.entries(l.kugeln || {})) {
      const kg = Number(v);
      if (!(kg > 0)) continue;
      if (hoechste[k] && kg > hoechste[k]) {
        erhoeht++;
        for (const n of KUGEL_STUFEN) if (erhoeht >= n) setze(`kugel-${n}`, l.date);
      }
      hoechste[k] = Math.max(hoechste[k] || 0, kg);
    }
  }
  const kr = kugelRang(logs);
  if (kr) kr.freigespielt.forEach((d, k) => { if (d) setze(`kugelrang-${k + 1}`, d); });
  const boss = kursBoss(logs);
  if (boss && boss.komplett) setze('kursboss', boss.besiegtAm);
  const duett = kl.find(l => gemDaten.has(l.date));
  if (duett) setze('kurs-duett', duett.date);
  const checkDuett = kl.find(l => l.test && l.geschafft === true && gemDaten.has(l.date));
  if (checkDuett) setze('check-duett', checkDuett.date);
  const pitDuett = ml.find(l => gemDaten.has(l.date));
  if (pitDuett) setze('pit-duett', pitDuett.date);
  if (ml.length) setze('pit-start', ml[0].date);
  const schwerste = {};
  let serie = 0;
  for (const l of ml) {
    const u = Array.isArray(l.uebungen) ? l.uebungen : [];
    for (const e of u) {
      const kg = Number(e && e.kg);
      if (!(kg > 0)) continue;
      if (schwerste[e.lift] && kg > schwerste[e.lift]) setze('pit-sprung', l.date);
      schwerste[e.lift] = Math.max(schwerste[e.lift] || 0, kg);
    }
    serie = u.length && u.every(x => x && x.geschafft === true) ? serie + 1 : 0;
    for (const n of PIT_SERIE_STUFEN) if (serie >= n) setze(`pit-serie-${n}`, l.date);
  }
}

/** Koerpergewicht an einem Tag: der juengste Wochenschnitt davor, nicht aelter als zwei Wochen. */
function waageFuer(reihe, datum) {
  let treffer = null;
  for (const p of reihe) {
    if (p.date > datum) break;
    treffer = p;
  }
  if (!treffer) return null;
  const alter = (Date.parse(datum) - Date.parse(treffer.date)) / 86400000;
  return alter <= WAAGE_TAGE ? treffer.schnitt : null;
}

/**
 * Alle Aufnaeher mit dem Tag, an dem sie verdient wurden (oder null).
 * "Gehoben" heisst: ein geschaffter Arbeitssatz oder ein Max-Out-Lift.
 */
export function aufnaeher(logs = [], config = {}, wellness = [], heute = new Date(), { fahrten = [], planFuer = null, soundchecks = [], zusammen = [] } = {}) {
  const reihe = gewichtsReihe(wellness);
  const rad = mitDatum(fahrten);
  const kl = kursLogs(logs), ml = moshLogs(logs), cl = curlsLogs(logs);
  // Gig-Tage vorab: ob ein Anlass-Aufnaeher im Katalog steht, haengt daran.
  const anlassTage = anlassAufnaeher([...logs.filter(istGig).map(l => l.date), ...rad.map(f => f.date)]);
  const adventTag = ersterKomplett(logs);
  const kat = katalog(config, {
    anlaesse: Object.keys(anlassTage),
    advent: !!adventTag,
    mitGewicht: reihe.length > 0,
    mitRad: rad.length > 0,
    mitHoehe: rad.some(f => f.hm != null),
    mitPlan: !!planFuer && radGeplant(config),
    mitZusammen: zusammen.length > 0,
    mitKurs: kl.length > 0,
    mitPit: ml.length > 0,
    mitCurls: cl.length > 0,
    mitPhysio: logs.some(l => l && l.type === 'physio'),
    mitKursZusammen: kl.length > 0 && zusammen.length > 0,
    mitPitZusammen: ml.length > 0 && zusammen.length > 0
  });
  const gibt = new Set(kat.map(k => k.id));
  const verdient = {};
  const setze = (id, datum) => { if (gibt.has(id) && !verdient[id]) verdient[id] = datum; };
  if (adventTag) setze('advent', adventTag);

  const lifts = grund(config.lifts);
  const bar = config.bar || 20;
  const refs = Object.entries(lifts).filter(([, d]) => d && d.reference);
  const best = {};
  const gigTage = new Set();
  let unplugged = 0, zugaben = 0, tight = 0, roadcrew = 0, comebackOffen = false;

  for (const { log, vorher, nachher } of zeitleiste(logs, config)) {
    const d = log.date;
    if (istGig(log)) gigTage.add(d);

    // Was an diesem Tag gehoben wurde, je Lift
    const heuteGehoben = {};
    const heb = (id, w) => {
      if (!(w > 0)) return;
      heuteGehoben[id] = Math.max(heuteGehoben[id] || 0, w);
      best[id] = Math.max(best[id] || 0, w);
    };

    switch (typ(log)) {
      case 'wod': setze('jam', d); break;
      case 'unplugged': if (++unplugged >= 10) setze('unplugged', d); break;
      case 'maxout':
        setze('maxout', d);
        if (log.lift && log.reps >= 1) heb(log.lift, log.weight);
        break;
      case 'anpassung':
        if (log.grund === 'pause') comebackOffen = true;
        break;
      case 'strength': {
        for (const e of log.lifts) {
          if (e.success) heb(e.lift, e.weight);
          // Rueckweg geschafft: vorher unterwegs, jetzt angekommen — und zwar
          // mit einem Erfolg. Ein Fehlversuch beendet den Rueckweg auch, aber
          // das ist kein Aufnaeher.
          const v = vorher.lifts[e.lift], n = nachher.lifts[e.lift];
          if (e.success && v && v.rueckweg && n && !n.rueckweg) setze('rueckweg', d);
        }
        if (log.lifts.length && log.lifts.every(e => e.success) && ++tight >= 10) setze('tight', d);
        if (log.zugabe && ++zugaben >= 10) setze('zugaben', d);
        const hilfs = bereinige(log.hilfs);
        if (hilfs.length && ++roadcrew >= ROADCREW_N) setze('roadcrew', d);
        if (hilfs.some(h => ZUG.has(h.id) && Math.max(...h.reps) >= HANGAR_WDH)) setze('hangar', d);
        if (comebackOffen) { setze('comeback', d); comebackOffen = false; }
        break;
      }
    }

    for (const id of Object.keys(lifts)) {
      for (const n of PLATTEN_STUFEN) if ((best[id] || 0) >= plattenKg(bar, n)) setze(`platten-${id}-${n}`, d);
    }
    if (CLUB_LIFTS.reduce((s, id) => s + (best[id] || 0), 0) >= CLUB_KG - 1e-9) setze('club', d);
    if (reihe.length) {
      const bw = waageFuer(reihe, d);
      if (bw) {
        for (const m of KOERPER_MARKEN) {
          if ((heuteGehoben[m.lift] || 0) >= m.faktor * bw - 1e-9) setze(`koerper-${m.lift}`, d);
        }
      }
    }
    if (refs.length && refs.every(([id, def]) => nachher.lifts[id] && nachher.lifts[id].weight >= def.reference)) {
      setze('reunion', d);
    }
  }

  // Gigs: Tage, an denen trainiert wurde — im Studio oder auf dem Rad.
  for (const f of rad) gigTage.add(f.date);
  const tage = [...gigTage].sort();
  if (tage.length) setze('debuet', tage[0]);
  for (const n of GIG_STUFEN) if (tage.length >= n) setze(`gigs-${n}`, tage[n - 1]);

  radAufnaeher(rad, logs, planFuer, setze);

  monatsTouren(logs, config, { fahrten: rad, heute }).filter(m => m.komplett).reverse()
    .forEach((m, i) => { for (const n of TOUR_STUFEN) if (i + 1 >= n) setze(`tour-${n}`, m.besiegtAm); });

  const marken = serienMarken(soundchecks, SOUNDCHECK_STUFEN);
  for (const n of SOUNDCHECK_STUFEN) if (marken[n]) setze(`soundcheck-${n}`, marken[n]);

  // Zusammen: Verabredung UND ein Gig-Log am selben Tag. Fahrten zaehlen nicht —
  // die kommen von intervals.icu, und niemand faehrt im Keller zu zweit.
  const gemTage = ZU.gemeinsameTage(zusammen, new Set(logs.filter(istGig).map(l => l.date)));
  if (gemTage.length) setze('duett', gemTage[0].datum);
  const faustgruss = gemTage.find(x => x.bestaetigt);
  if (faustgruss) setze('faustgruss', faustgruss.datum);
  const partner = ZU.tageMarken(gemTage, PARTNER_STUFEN);
  for (const n of PARTNER_STUFEN) if (partner[n]) setze(`partner-${n}`, partner[n]);
  const woche = serienMarken(ZU.wochen(gemTage), VERABREDUNG_STUFEN);
  for (const n of VERABREDUNG_STUFEN) if (woche[n]) setze(`verabredung-${n}`, woche[n]);

  for (const [id, tag] of Object.entries(anlassTage)) setze(id, tag);

  kettlebellAufnaeher(kl, ml, setze, new Set(gemTage.map(x => x.datum)), logs);
  // Curls for the Girls: der n-te Auftritt gibt die Stufe, am Tag dieses Auftritts.
  for (const n of HAIR_STUFEN) if (cl.length >= n) setze(`hair-${n}`, cl[n - 1].date);

  const gelenkig = gelenkigeWochen(logs);
  for (const n of GELENKIG_STUFEN) if (gelenkig.length >= n) setze(`gelenkig-${n}`, gelenkig[n - 1]);

  const physio = physioWochen(physioTage(logs));
  for (const n of PHYSIO_STUFEN) if (physio.length >= n) setze(`physio-${n}`, physio[n - 1]);

  // Stimmgeraet: belohnt das Messen, nie die Zahl. Gezaehlt wird ab der
  // ersten Einheit, wie bei den Fahrten — sonst hinge es am Abruffenster,
  // ob eine Woche von vor dem Start noch mitzaehlt.
  const ersterGig = logs.filter(istGig).map(l => l.date).sort()[0];
  if (ersterGig) {
    const gestimmt = wiegeWochen(reihe, ersterGig);
    for (const n of STIMM_STUFEN) if (gestimmt.length >= n) setze(`stimm-${n}`, gestimmt[n - 1]);
  }

  // Serien: dieselbe Rechnung wie der Rekord in der Tour, mit Verletzungspause.
  const fenster = pausenFenster(config, ymd(heute));
  const serienTage = [...new Set(tage.concat(physioWochen(physioTage(logs))))].sort();
  for (const w of wochenSerie(serienTage, fenster)) {
    for (const n of SERIE_STUFEN) {
      if (w.laufend >= n && w.trainiert) setze(`serie-${n}`, serienTage.find(t => t >= w.montag));
    }
  }

  return kat.map(k => ({ ...k, verdient: verdient[k.id] || null }));
}

/**
 * Tage mit Mobility: ein eigener Mobility-Log oder der Haken in einer
 * Krafteinheit. Je Tag einmal — dreimal am selben Abend ist kein Rhythmus.
 */
export function mobilityTage(logs = []) {
  const tage = new Set();
  for (const l of logs) {
    if (!l || !l.date) continue;
    if (l.type === 'mobility' || (typ(l) === 'strength' && l.mobility)) tage.add(l.date);
  }
  return [...tage].sort();
}

/**
 * Je Woche (Mo–So) mit mindestens STIMM_TAGE Wiegetagen der Tag, an dem
 * sie es wurde. Die Wochen muessen nicht am Stueck sein, und was auf der
 * Waage stand, spielt keine Rolle.
 */
export function wiegeWochen(reihe = [], ab = null) {
  const tage = [...new Set(reihe.filter(p => p && p.date && (!ab || p.date >= ab)).map(p => p.date))].sort();
  const zaehler = new Map(), out = [];
  for (const d of tage) {
    const k = montagKey(d);
    const n = (zaehler.get(k) || 0) + 1;
    zaehler.set(k, n);
    if (n === STIMM_TAGE) out.push(d);
  }
  return out;
}

/** Je Woche mit mindestens GELENKIG_TAGE Mobility-Tagen der Tag, an dem sie es wurde. */
/** Wie viele Mobility-Tage die laufende Woche (Mo–So) bisher hat. */
export function mobilityWoche(logs = [], heute = new Date()) {
  const tag = ymd(heute), montag = montagKey(tag);
  return mobilityTage(logs).filter(d => d <= tag && montagKey(d) === montag).length;
}

export function gelenkigeWochen(logs = []) {
  const zaehler = new Map(), out = [];
  for (const d of mobilityTage(logs)) {
    const k = montagKey(d);
    const n = (zaehler.get(k) || 0) + 1;
    zaehler.set(k, n);
    if (n === GELENKIG_TAGE) out.push(d);
  }
  return out;
}

/** Plant die config ueberhaupt Radeinheiten? Sonst gibt es nichts abzugleichen. */
function radGeplant(config) {
  const slots = (config.week && Array.isArray(config.week.slots)) ? config.week.slots : [];
  return Array.isArray(config.rides) && config.rides.length > 0 && slots.some(s => s && s.type === 'ride');
}

function radAufnaeher(rad, logs, planFuer, setze) {
  if (!rad.length) return;
  const sortiert = [...rad].sort((a, b) => String(a.zeit || a.date).localeCompare(String(b.zeit || b.date)));
  let km = 0, hm = 0, draussen = 0;
  for (const f of sortiert) {
    km += f.km || 0;
    hm += f.hm || 0;
    for (const n of KM_STUFEN) if (km >= n - 1e-9) setze(`km-${n}`, f.date);
    if (hm >= HOEHE_M) setze('hoehe', f.date);
    // Eine Fahrt am Stueck — zwei Fahrten zu je fuenfzig sind keine hundert.
    if ((f.km || 0) >= CENTURY_KM - 1e-9) setze('century', f.date);
    if (f.trainer === false && ++draussen >= OPENAIR_N) setze('openair', f.date);
  }

  if (planFuer) {
    const imZiel = intensitaetsAbgleich(sortiert, planFuer).filter(e => e.stufe === 'imZiel');
    if (imZiel.length >= DOOM_N) setze('doom', imZiel[DOOM_N - 1].date);
  }

  // Crossover: Wochen mit Kraft UND Rad. Verdient an dem Tag, an dem die
  // Woche beides hatte — also am spaeteren der beiden ersten Tage.
  const wochen = new Map();
  const merke = (datum, art) => {
    const k = montagKey(datum);
    const w = wochen.get(k) || {};
    if (!w[art] || datum < w[art]) w[art] = datum;
    wochen.set(k, w);
  };
  for (const l of logs) if (l && l.date && istKraft(l)) merke(l.date, 'kraft');
  for (const f of rad) merke(f.date, 'rad');
  const beide = [...wochen.entries()].filter(([, w]) => w.kraft && w.rad).sort((a, b) => a[0].localeCompare(b[0]));
  beide.forEach(([, w], i) => {
    for (const n of CROSSOVER_STUFEN) if (i + 1 >= n) setze(`crossover-${n}`, w.kraft > w.rad ? w.kraft : w.rad);
  });
}

/** Was an die Weste kommt: alles Verdiente und je Leiter der naechste Schritt. */
export function kutte(liste = []) {
  const verdient = liste.filter(a => a.verdient);
  const gesehen = new Set();
  const naechste = [];
  for (const a of liste) {
    if (a.verdient || gesehen.has(a.gruppe)) continue;
    gesehen.add(a.gruppe);
    naechste.push(a);
  }
  return { verdient, naechste };
}

/** Was eine neue Einheit an Aufnaehern gebracht hat. */
export function neueAufnaeher(vorherLogs = [], nachherLogs = [], config = {}, wellness = [], heute = new Date(), opts = {}) {
  const alt = new Set(aufnaeher(vorherLogs, config, wellness, heute, opts).filter(a => a.verdient).map(a => a.id));
  return aufnaeher(nachherLogs, config, wellness, heute, opts).filter(a => a.verdient && !alt.has(a.id));
}

/* =========================== Gold und Platin =========================== */

/** Tonnen bewegtes Gewicht. Platin gibt es auch nach einer Pause noch — es wird nie weniger. */
export const PLATTEN = [
  { id: 'gold', tonnen: 50 },
  { id: 'platin', tonnen: 100 },
  { id: 'doppelplatin', tonnen: 250 },
  { id: 'diamant', tonnen: 500 },
  { id: 'adamant', tonnen: 1000 }
];

/** Nur aus Kurs und Mosh Pit: die Kugel-Platten haengen an der Kettlebell, nicht am Gesamtgewicht. */
export const KUGEL_PLATTEN = [
  { id: 'eisen', tonnen: 10 },
  { id: 'stahl', tonnen: 25 },
  { id: 'titan', tonnen: 50 },
  { id: 'meteorit', tonnen: 100 }
];
const kugelTonnage = l => (l.type === 'kurs' || l.type === 'moshpit') ? tonnage(l) : 0;

export const schallplatten = (logs = []) => plattenLauf(PLATTEN, logs, tonnage);

/** Die Kugel-Platten: gleiche Rechnung, nur mit dem Gewicht aus Kurs und Mosh Pit. */
export const kugelPlatten = (logs = []) => plattenLauf(KUGEL_PLATTEN, logs, kugelTonnage);

function plattenLauf(liste, logs, gewicht) {
  let kg = 0;
  const verdient = {};
  for (const l of sortiert(logs)) {
    kg += gewicht(l);
    for (const p of liste) if (!verdient[p.id] && kg >= p.tonnen * 1000) verdient[p.id] = l.date;
  }
  const tonnen = Math.round(kg / 100) / 10;
  const stufen = liste.map(p => ({ ...p, verdient: verdient[p.id] || null }));
  const offen = liste.find(p => !verdient[p.id]);
  const vorige = [...liste].reverse().find(p => verdient[p.id]);
  const basis = vorige ? vorige.tonnen : 0;
  return {
    tonnen,
    stufen,
    naechste: offen ? {
      id: offen.id,
      tonnen: offen.tonnen,
      fehlt: Math.round((offen.tonnen - kg / 1000) * 10) / 10,
      anteil: Math.max(0, Math.min(1, (kg / 1000 - basis) / (offen.tonnen - basis)))
    } : null
  };
}

/* =============================== Der Rang =============================== */

/**
 * Wochen mit mindestens einem Gig — nicht Einheiten. Wer in einer Woche
 * fuenfmal trainiert, steigt nicht schneller auf als mit zweimal; wer
 * pausiert, steigt nicht ab. Der Rang faellt nie.
 */
/**
 * Reihenfolge der Bilder im Bogen assets/pixel/aufnaeher.png (je 24×24),
 * gebaut von tools/pixel.mjs. Jeder Aufnaeher hat sein eigenes Motiv —
 * auch jede Stufe einer Leiter. Fuer eigene Lift-IDs in der config gibt es
 * am Ende eine neutrale Figur je Stufe.
 */
/** Varianten (mit `ersetzt`) sind keine Grunduebungen: kein Aufnaeher, kein Rekordformular. */
const grund = lifts => Object.fromEntries(Object.entries(lifts || {}).filter(([, d]) => !(d && d.ersetzt)));
const STANDARD_LIFTS = ['squat', 'bench', 'row', 'ohp', 'deadlift'];
export const BILDER = [
  'debuet', ...GIG_STUFEN.map(n => `gigs-${n}`), 'jam', 'unplugged', 'maxout', 'zugaben', 'tight', 'roadcrew',
  ...STANDARD_LIFTS.flatMap(id => PLATTEN_STUFEN.map(n => `platten-${id}-${n}`)),
  'club', 'hangar', ...KOERPER_MARKEN.map(m => `koerper-${m.lift}`), ...GELENKIG_STUFEN.map(n => `gelenkig-${n}`),
  ...PHYSIO_STUFEN.map(n => `physio-${n}`),
  ...KM_STUFEN.map(n => `km-${n}`), 'hoehe', 'century', 'doom', 'openair', ...CROSSOVER_STUFEN.map(n => `crossover-${n}`),
  'comeback', 'rueckweg', 'reunion', ...SERIE_STUFEN.map(n => `serie-${n}`), ...TOUR_STUFEN.map(n => `tour-${n}`),
  ...SOUNDCHECK_STUFEN.map(n => `soundcheck-${n}`), ...STIMM_STUFEN.map(n => `stimm-${n}`),
  'duett', 'faustgruss', ...PARTNER_STUFEN.map(n => `partner-${n}`), ...VERABREDUNG_STUFEN.map(n => `verabredung-${n}`),
  'kurs-start', ...KURS_PHASEN.map(k => `kurs-${k.id}`), ...CHECKS.map((c, i) => `check-${i + 1}`), ...KUGEL_STUFEN.map(n => `kugel-${n}`),
  'pit-start', 'pit-sprung', ...PIT_SERIE_STUFEN.map(n => `pit-serie-${n}`),
  ...HAIR_STUFEN.map(n => `hair-${n}`),
  ...KUGEL_RAENGE.map((r, k) => `kugelrang-${k + 1}`), 'kursboss', 'kurs-duett', 'check-duett', 'pit-duett',
  ...Object.keys(ANLASS_AUFNAEHER), 'advent',
  ...PLATTEN_STUFEN.map(n => `platten-figur-${n}`), 'koerper-figur'
];

/**
 * Platz des Aufnaehers im Bogen, oder -1. Ein Lift, den der Bogen nicht
 * kennt (eigene ID in der config), bekommt die neutrale Figur derselben Stufe.
 */
export function bildIndex(a) {
  const id = String((a && a.id) || '');
  const i = BILDER.indexOf(id);
  if (i >= 0) return i;
  const platte = /^platten-.+-(\d+)$/.exec(id);
  if (platte) return BILDER.indexOf(`platten-figur-${platte[1]}`);
  if (/^koerper-./.test(id)) return BILDER.indexOf('koerper-figur');
  return -1;
}

export const RAENGE = [
  { id: 'garage', wochen: 0 },
  { id: 'proberaum', wochen: 4 },
  { id: 'vorband', wochen: 12 },
  { id: 'support', wochen: 26 },
  { id: 'headliner', wochen: 52 },
  { id: 'festival', wochen: 104 },
  { id: 'halloffame', wochen: 208 }
];

const montagKey = datum => {
  const d = new Date(datum + 'T12:00:00');
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return ymd(d);
};

export function rang(logs = [], fahrten = []) {
  // Je Rang der Tag, an dem er freigespielt wurde: der Gig, mit dem die
  // Zahl der Wochen die Schwelle erreichte. Die Garage gibt es ab dem ersten.
  const tage = [...new Set(logs.filter(istGig).map(l => l.date).concat(mitDatum(fahrten).map(f => f.date), physioWochen(physioTage(logs))))].sort();
  const gezaehlt = new Set();
  const freigespielt = RAENGE.map(() => null);
  for (const d of tage) {
    gezaehlt.add(montagKey(d));
    RAENGE.forEach((x, k) => { if (!freigespielt[k] && gezaehlt.size >= Math.max(1, x.wochen)) freigespielt[k] = d; });
  }
  const wochen = gezaehlt.size;
  let i = 0;
  while (i + 1 < RAENGE.length && wochen >= RAENGE[i + 1].wochen) i++;
  const r = RAENGE[i], n = RAENGE[i + 1] || null;
  return {
    id: r.id, stufe: i, wochen, freigespielt,
    naechste: n ? { id: n.id, wochen: n.wochen, fehlt: n.wochen - wochen } : null,
    anteil: n ? (wochen - r.wochen) / (n.wochen - r.wochen) : 1
  };
}

/* ============================ Kugel-Rang und Endgegner ============================ */

/**
 * Die Kugel-Leiter: Wochen mit mindestens einer Kurs- oder Mosh-Pit-Einheit,
 * wie beim Rang. Faellt nie; ohne Einheit gibt es sie nicht.
 */
export function kugelRang(logs = []) {
  const tage = [...new Set(kursLogs(logs).concat(moshLogs(logs)).map(l => l.date))].sort();
  if (!tage.length) return null;
  const gezaehlt = new Set();
  const freigespielt = KUGEL_RAENGE.map(() => null);
  for (const d of tage) {
    gezaehlt.add(montagKey(d));
    KUGEL_RAENGE.forEach((x, k) => { if (!freigespielt[k] && gezaehlt.size >= x.wochen) freigespielt[k] = d; });
  }
  const wochen = gezaehlt.size;
  let i = 0;
  while (i + 1 < KUGEL_RAENGE.length && wochen >= KUGEL_RAENGE[i + 1].wochen) i++;
  const n = KUGEL_RAENGE[i + 1] || null;
  return { id: KUGEL_RAENGE[i].id, stufe: i, wochen, freigespielt,
    naechste: n ? { id: n.id, wochen: n.wochen, fehlt: n.wochen - wochen } : null };
}

/**
 * Der Endgegner des Kurses: drei Ziele, die drei Checks (Woche 4, 8, 12).
 * Jeder geschaffte nimmt ein Drittel der Leiste; sind alle drei geschafft,
 * ist er besiegt. Ohne Kurs-Einheit gibt es ihn nicht.
 */
/**
 * Welche Endgegner sind mit dieser Einheit gefallen? Vorher stand er noch,
 * nachher liegt er am Boden. `fahrten` getrennt, weil sie zum jeweiligen
 * Stand der Logs gehoeren. Pausenmonate haben keinen Gegner.
 */
export function neueBosse(vorher = [], nachher = [], config = {}, monat, { fahrtenVorher = [], fahrtenNachher = [] } = {}) {
  const tVor = monatsTour(vorher, config, monat, { fahrten: fahrtenVorher });
  const tNach = monatsTour(nachher, config, monat, { fahrten: fahrtenNachher });
  const kVor = kursBoss(vorher), kNach = kursBoss(nachher);
  return {
    tour: !!(tNach && !tNach.pause && tNach.komplett && !(tVor && tVor.komplett)),
    kursBoss: !!(kNach && kNach.komplett && !(kVor && kVor.komplett))
  };
}

export function kursBoss(logs = []) {
  if (!kursLogs(logs).length) return null;
  const ziele = kursTests(logs).map(c => ({ id: c.id, woche: c.woche, ok: c.geschafft === true, am: c.geschafft === true ? c.datum : null }));
  const komplett = ziele.every(z => z.ok);
  return { ziele, komplett, besiegtAm: komplett ? ziele.map(z => z.am).sort().pop() : null };
}

/* ============================== Tourshirts ============================== */

/* Der Name macht das Shirt: das erste Wort die Stofffarbe, das zweite das
   Emblem auf der Brust (Bilder aus tools/pixel.mjs, gleiche Reihenfolge). */
export const ADJ = ['Iron', 'Steel', 'Thunder', 'Heavy', 'Black', 'Electric',
  'Molten', 'Savage', 'Midnight', 'Raw', 'Burning', 'Chrome'];
export const NOMEN = ['Barbell', 'Plates', 'Chalk', 'Anvil', 'Riffs', 'Hammer',
  'Voltage', 'Furnace', 'Amplifier', 'Rust', 'Rack', 'Reps'];

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Stofffarbe und Emblem eines Quartals: je ein Platz in ADJ und NOMEN. */
export function tourStil(jahr, quartal) {
  const h = hash(`${jahr}-Q${quartal}`);
  return { farbe: h % ADJ.length, motiv: (h >>> 8) % NOMEN.length };
}

/** Ein Tourname, der fuer dasselbe Quartal immer derselbe ist. */
export function tourName(jahr, quartal) {
  const { farbe, motiv } = tourStil(jahr, quartal);
  return `${ADJ[farbe]} ${NOMEN[motiv]} Tour`;
}

const quartalVon = datum => Math.floor((Number(datum.slice(5, 7)) - 1) / 3) + 1;
const ART = { strength: 'kraft', wod: 'jam', unplugged: 'unplugged', kurs: 'kurs', moshpit: 'moshpit', maxout: 'maxout', rad: 'rad' };

/**
 * Jedes Quartal mit mindestens einem Gig ist eine Tour, die neueste zuerst.
 * Ein Gig ist ein Tag — Kraft und Jam am selben Abend sind ein Konzert.
 */
export function touren(logs = [], heute = new Date(), liste = [], fahrten = []) {
  const jetzt = ymd(heute);
  const map = new Map();
  // Fahrten stehen als eigene Art auf dem Ruecken. An einem Tag mit Kraft
  // heisst es dann "Kraft + Rad" — ein Gig, zwei Sets.
  const eintraege = logs.filter(istGig)
    .concat(mitDatum(fahrten).map(f => ({ date: f.date, type: 'rad', km: f.km || 0 })))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.type === 'rad') - (b.type === 'rad'));
  for (const l of eintraege) {
    const jahr = Number(l.date.slice(0, 4)), q = quartalVon(l.date);
    const key = `${jahr}-Q${q}`;
    if (!map.has(key)) map.set(key, { jahr, quartal: q, tage: new Map(), kg: 0, km: 0 });
    const t = map.get(key);
    if (!t.tage.has(l.date)) t.tage.set(l.date, { date: l.date, arten: [], ort: null });
    const tag = t.tage.get(l.date);
    const art = ART[typ(l)];
    if (!tag.arten.includes(art)) tag.arten.push(art);
    if (!tag.ort && l.ort) tag.ort = String(l.ort);
    if (l.type === 'rad') t.km += l.km;
    else t.kg += tonnage(l);
  }
  return [...map.values()].reverse().map(t => {
    const key = `${t.jahr}-Q${t.quartal}`;
    return {
      jahr: t.jahr, quartal: t.quartal,
      name: tourName(t.jahr, t.quartal),
      ...tourStil(t.jahr, t.quartal),
      laufend: Number(jetzt.slice(0, 4)) === t.jahr && quartalVon(jetzt) === t.quartal,
      gigs: [...t.tage.values()],
      tonnen: Math.round(t.kg / 100) / 10,
      km: Math.round(t.km),
      aufnaeher: liste.filter(a => a.verdient && `${a.verdient.slice(0, 4)}-Q${quartalVon(a.verdient)}` === key).length
    };
  });
}

/**
 * Die Tour-Bilanz eines Jahres. Je Lift das Arbeitsgewicht vor dem ersten
 * und nach dem letzten Log des Jahres — beides aus dem nachgespielten
 * Zustand, damit ein Max-Out oder eine Anpassung richtig mitgerechnet wird.
 */
export function jahresBilanz(logs = [], config = {}, jahr, { heute = new Date(), liste = [], fahrten = [] } = {}) {
  const imJahr = l => l.date.slice(0, 4) === String(jahr);
  const schritte = zeitleiste(logs, config).filter(z => imJahr(z.log));
  const gigs = sortiert(logs).filter(l => istGig(l) && imJahr(l));
  const rad = mitDatum(fahrten).filter(imJahr);
  if (!gigs.length && !rad.length) return null;

  const tage = [...new Set(gigs.map(l => l.date).concat(rad.map(f => f.date)))].sort();
  const lifts = {};
  if (schritte.length) {
    const vorher = schritte[0].vorher, nachher = schritte[schritte.length - 1].nachher;
    for (const id of Object.keys(grund(config.lifts))) {
      // Ein Lift, der im Jahr nie vorkam, steht noch auf seinem Startwert —
      // das ist keine Aussage ueber das Jahr.
      const kam = schritte.some(z => (Array.isArray(z.log.lifts) && z.log.lifts.some(e => e.lift === id)) ||
        (z.log.gewichte && z.log.gewichte[id]) || z.log.lift === id);
      if (kam && vorher.lifts[id] && nachher.lifts[id]) {
        lifts[id] = { von: vorher.lifts[id].weight, bis: nachher.lifts[id].weight };
      }
    }
  }
  const fenster = pausenFenster(config, ymd(heute));
  return {
    jahr,
    gigs: tage.length,
    wochen: new Set(tage.map(montagKey)).size,
    tonnen: Math.round(gigs.reduce((s, l) => s + tonnage(l), 0) / 100) / 10,
    km: Math.round(rad.reduce((s, f) => s + (f.km || 0), 0)),
    serie: wochenSerie(tage.concat(physioWochen(physioTage(logs)).filter(d => d.startsWith(String(jahr)))), fenster).reduce((m, w) => Math.max(m, w.laufend), 0),
    lifts,
    aufnaeher: liste.filter(a => a.verdient && a.verdient.slice(0, 4) === String(jahr)).length
  };
}

/* ============================ Goes to eleven ============================ */

/** Was fuer den Wochenregler zaehlt, ausser 5x5 und Rad: Kurs (Kettlebell), Jam, Unplugged, Moshpit, Max-out. */
const REGLER_NEBEN = GIG_TYPEN.filter(a => a !== 'strength');
/** Wenn an einem Tag mehreres war, steht in der Liste das Erste aus dieser Reihe. */
const REGLER_ARTEN = ['strength', 'kurs', 'moshpit', 'wod', 'unplugged', 'maxout', 'rad'];

/**
 * Die Einheiten dieser Woche bis heute, hoechstens eine je Tag, nach Datum.
 * Eine Einheit ist ein Tag mit 5x5, Kurs, Fahrt, Jam, Unplugged, Moshpit oder
 * Max-out. Regler und Wochenliste zaehlen beide hieraus — nie getrennt, sonst
 * steht oben "2 von 2" und darunter nichts abgehakt.
 * Jeder Eintrag: { date, art, ... } — bei 5x5 `workout`, bei Rad `minutes`/`km`.
 */
export function wochenEinheiten(logs = [], heute = new Date(), history = [], fahrten = []) {
  const tag = ymd(heute), montag = montagKey(tag);
  const inWoche = d => d && montagKey(d) === montag && d <= tag;
  const alle = [];
  for (const l of logs) {
    if (!l || !inWoche(l.date)) continue;
    if (istKraft(l)) alle.push({ date: l.date, art: 'strength', workout: l.workout });
    else if (REGLER_NEBEN.includes(typ(l))) alle.push({ date: l.date, art: typ(l) });
  }
  for (const h of history) {
    if (!h || !inWoche(h.date)) continue;
    const art = h.type || 'strength';
    if (art === 'strength' || REGLER_NEBEN.includes(art)) alle.push({ date: h.date, art, workout: h.workout });
  }
  for (const f of mitDatum(fahrten)) if (inWoche(f.date)) alle.push({ date: f.date, art: 'rad', minutes: f.minutes || 0, km: f.km || 0 });
  const rang = e => REGLER_ARTEN.indexOf(e.art);
  const jeTag = new Map();
  for (const e of alle) {
    const alt = jeTag.get(e.date);
    // Bei gleicher Art gewinnt der reichere Eintrag (ein Log kennt das Workout, die Historie auch)
    if (!alt || rang(e) < rang(alt) || (rang(e) === rang(alt) && !alt.workout && e.workout)) jeTag.set(e.date, e);
  }
  // Was am selben Tag noch war, zaehlt nicht mit, wird aber genannt (`dazu`): eine Fahrt neben dem
  // Kurs ist keine zweite Einheit, soll aber nicht verschwiegen werden. Nur andere Arten — Log und
  // Historie desselben Tages sind dieselbe Einheit. Mehrere Fahrten eines Tages werden addiert.
  const dazu = new Map();
  for (const e of alle) {
    const gewinner = jeTag.get(e.date);
    if (e.art === gewinner.art) continue;
    const liste = dazu.get(e.date) || new Map();
    const da = liste.get(e.art);
    if (!da) liste.set(e.art, e.art === 'rad' ? { art: 'rad', minutes: e.minutes || 0, km: e.km || 0 } : { art: e.art });
    else if (e.art === 'rad') { da.minutes += e.minutes || 0; da.km = Math.round((da.km + (e.km || 0)) * 10) / 10; }
    dazu.set(e.date, liste);
  }
  const einheiten = [...jeTag.values()].sort((a, b) => a.date.localeCompare(b.date)).map(e => {
    const d = dazu.get(e.date);
    return d ? { ...e, dazu: [...d.values()].sort((a, b) => REGLER_ARTEN.indexOf(a.art) - REGLER_ARTEN.indexOf(b.art)) } : e;
  });
  // Drei Physio-Tage sind eine eigene Einheit, neben allem, was an den Tagen sonst war. Hoechstens eine je Woche.
  const erreicht = physioWochen(physioTage(logs).filter(inWoche))[0];
  return erreicht
    ? [...einheiten, { date: erreicht, art: 'physio' }].sort((a, b) => a.date.localeCompare(b.date))
    : einheiten;
}

/**
 * Der Wochenregler. 0 bis 10 fuer erledigte Einheiten gegen die geplanten
 * Krafteinheiten (siehe `wochenEinheiten`): Faellt 5x5 aus, springt der Kurs
 * oder das Rad ein. Auf ELF dreht er nur, wenn der Plan erfuellt ist UND alles
 * sauber war. Mehr Einheiten als geplant drehen ihn
 * nicht weiter — wer mehr trainiert als vorgesehen, bekommt dafuer keinen
 * Applaus. Sauber heisst: kein 5x5-Tag mit Fehlversuch, und mindestens ein
 * 5x5- oder Kurs-Tag; Rad und Jam geben keine Elf und stoeren sie nicht.
 * `fahrten` sind die entdoppelten Fahrten aus intervals.icu.
 */
export function verstaerker(logs = [], config = {}, heute = new Date(), history = [], { fahrten = [] } = {}) {
  const slots = (config.week && Array.isArray(config.week.slots)) ? config.week.slots : [];
  const geplant = slots.filter(s => s && s.type === 'strength').length;
  if (!geplant) return null;
  const tag = ymd(heute), montag = montagKey(tag);
  const inWoche = d => d && montagKey(d) === montag && d <= tag;
  const diese = logs.filter(l => istKraft(l) && inWoche(l.date));
  // Die Historie im Zustand weiss, DASS trainiert wurde, aber nicht, ob
  // sauber. Fehlt fuer einen ihrer Tage das Log, bleibt "sauber" offen —
  // und offen heisst: keine Elf. Lieber eine Stufe zu wenig als eine
  // geschenkte.
  const ausHistorie = history.filter(h => (h.type || 'strength') === 'strength' && inWoche(h.date)).map(h => h.date);
  // Ein Kurs hat keinen Satz, der scheitern kann: sein Log entsteht erst am
  // Ende der Einheit, und die Bewertung (leicht/passend/zaeh) misst das
  // Gefuehl, nicht einen Fehlversuch. Eine abgeschlossene Kurs-Einheit ist sauber.
  const kursTage = logs.filter(l => l && typ(l) === 'kurs' && inWoche(l.date)).map(l => l.date)
    .concat(history.filter(h => h && h.type === 'kurs' && inWoche(h.date)).map(h => h.date));
  const einheiten = wochenEinheiten(logs, heute, history, fahrten);
  const erledigt = Math.min(einheiten.length, geplant);
  // Physio fuellt bis 10. Die Elf gibt es nur, wenn der Plan auch ohne sie voll ist.
  const trainiert = einheiten.filter(e => e.art !== 'physio').length;
  const belegt = new Set(diese.map(l => l.date));
  const sauber = (diese.length > 0 || kursTage.length > 0) && ausHistorie.every(d => belegt.has(d)) &&
    diese.every(l => l.lifts.length && l.lifts.every(e => e.success));
  const stufe = erledigt >= geplant ? (sauber && trainiert >= geplant ? 11 : 10) : Math.round((10 * erledigt) / geplant);
  return { stufe, erledigt, geplant, sauber };
}

/**
 * Die Woche als Plaetze statt als Termine: so viele Plaetze wie der Regler
 * Soll hat. Jede Einheit fuellt den naechsten freien Platz, egal an welchem
 * Tag und womit; was darueber hinausgeht, steht als Extra. `tageUebrig`
 * zaehlt heute mit, solange heute noch nichts war. `knapp`: es sind nicht
 * mehr Tage uebrig als Plaetze offen.
 */
export function wochenStand(logs = [], config = {}, heute = new Date(), history = [], { fahrten = [] } = {}) {
  const slots = (config.week && Array.isArray(config.week.slots)) ? config.week.slots : [];
  const soll = slots.filter(s => s && s.type === 'strength').length;
  if (!soll) return null;
  const tag = ymd(heute), montag = montagKey(tag);
  const einheiten = wochenEinheiten(logs, heute, history, fahrten);
  // Ist der Plan ohne Physio schon voll, steht Physio hinten als Extra.
  const ohne = einheiten.filter(e => e.art !== 'physio');
  const reihe = ohne.length >= soll ? ohne.concat(einheiten.filter(e => e.art === 'physio')) : einheiten;
  const plaetze = reihe.slice(0, soll), extras = reihe.slice(soll);
  const offen = soll - plaetze.length;
  const sonntag = new Date(montag + 'T12:00:00'); sonntag.setDate(sonntag.getDate() + 6);
  const bisSonntag = Math.round((sonntag - new Date(tag + 'T12:00:00')) / 864e5) + 1;
  const heuteFrei = !ohne.some(e => e.date === tag);
  const tageUebrig = bisSonntag - (heuteFrei ? 0 : 1);
  const physio = physioTage(logs).filter(d => montagKey(d) === montag && d <= tag).length;
  return { soll, plaetze, extras, offen, tageUebrig, heuteFrei, knapp: offen > 0 && tageUebrig <= offen,
    physio: physio && physio < WOCHE_AB ? physio : 0 };
}

/* ============================ Monats-Tour ============================
   Jeden Monat drei Ziele, alle aus dem eigenen Wochenplan: die geplanten
   Krafteinheiten, die geplanten Fahrten (oder, ohne Rad, vier Tage Jam,
   Unplugged oder Mobility) und halb so viele saubere Einheiten. Sind alle
   drei erfuellt, ist der Endgegner des Monats besiegt.

   Tage vor der ersten Einheit und Tage in einer Verletzungspause zaehlen
   nicht zum Soll: wer Mitte des Monats anfaengt oder ausfaellt, bekommt
   ein kleineres Soll statt einer verlorenen Tour. Mehr als geplant bringt
   nichts — das Soll ist das Ziel, nicht der Anfang.                    */

/** Ersatzziel ohne geplante Fahrten: so viele Tage Jam, Unplugged oder Mobility. */
export const TOUR_ERSATZ = 4;
const NEBEN_TYPEN = ['wod', 'unplugged', 'kurs', 'moshpit'];
const wochentag = datum => (new Date(datum + 'T12:00:00').getDay() + 6) % 7 + 1;   // 1 = Mo … 7 = So
const slotTage = (config, art) => new Set(((config.week && Array.isArray(config.week.slots)) ? config.week.slots : [])
  .filter(s => s && s.type === art).map(s => s.day));
const kraftGeplant = config => slotTage(config, 'strength').size > 0;
const ersterGig = logs => sortiert(logs).find(istGig);
const einmal = daten => [...new Set(daten)].sort();

/**
 * Die Tour eines Monats ('JJJJ-MM'). null, wenn keine Krafttage geplant
 * sind oder der Monat vor der ersten Einheit liegt.
 * Jedes Ziel: { id, ist, soll, ok, am } — `am` ist der Tag, an dem es erfuellt war.
 */
export function monatsTour(logs = [], config = {}, monat, { fahrten = [], heute = new Date() } = {}) {
  if (!kraftGeplant(config) || !/^\d{4}-\d{2}$/.test(String(monat))) return null;
  const erster = ersterGig(logs);
  const start = erster ? erster.date : ymd(heute);
  const [j, m] = monat.split('-').map(Number);
  const tage = [];
  for (let d = new Date(j, m - 1, 1, 12); d.getMonth() === m - 1; d.setDate(d.getDate() + 1)) tage.push(ymd(d));
  if (tage[tage.length - 1] < start || tage[0] > ymd(heute)) return null;
  const fenster = pausenFenster(config, ymd(heute));
  const zaehlt = tage.filter(d => d >= start && !fenster.some(f => f.von <= d && f.bis >= d));
  const soll = art => { const s = slotTage(config, art); return zaehlt.filter(d => s.has(wochentag(d))).length; };
  const imMonat = d => d && d.slice(0, 7) === monat;
  const ziel = (id, daten, n) => ({ id, ist: daten.length, soll: n, ok: daten.length >= n, am: daten.length >= n ? daten[n - 1] || null : null });

  const sollKraft = soll('strength');
  // Der Kurs ersetzt 5x5, wenn der Ort es nicht hergibt: er zaehlt als Kraft-Einheit.
  const kraft = sortiert(logs).filter(l => istKraftOderKurs(l) && imMonat(l.date));
  const ziele = [ziel('kraft', einmal(kraft.map(l => l.date)), sollKraft)];
  const rad = mitDatum(fahrten).filter(f => imMonat(f.date));
  const sollRad = radGeplant(config) && mitDatum(fahrten).length ? soll('ride') : 0;
  if (sollRad) ziele.push(ziel('rad', einmal(rad.map(f => f.date)), sollRad));
  else {
    const neben = logs.filter(l => l && imMonat(l.date) && NEBEN_TYPEN.includes(typ(l))).map(l => l.date)
      .concat(mobilityTage(logs).filter(imMonat));
    // Anteilig wie das Kraft-Soll: wer am 20. anfaengt, braucht nicht vier.
    const anteil = sollKraft ? Math.max(1, Math.round(TOUR_ERSATZ * zaehlt.length / tage.length)) : 0;
    ziele.push(ziel('neben', einmal(neben), anteil));
  }
  // Sauber: 5x5 ohne Fehlversuch, oder ein abgeschlossener Kurs (siehe `verstaerker`).
  const sauber = kraft.filter(l => typ(l) === 'kurs' || (istKraft(l) && l.lifts.length && l.lifts.every(e => e.success))).map(l => l.date);
  ziele.push(ziel('sauber', einmal(sauber), Math.ceil(sollKraft / 2)));

  const physio = physioZiel(logs, config, monat, tage.filter(d => d >= start), heute);
  if (physio) {
    // Ganz verletzt: statt leerer Ziele zaehlt nur die Physio.
    if (!sollKraft) ziele.length = 0;
    ziele.push(ziel('physio', physio.daten, physio.soll));
  }

  // Ein Monat ganz in der Pause ohne Physio-Ziel hat keinen Gegner: nichts zu besiegen, nichts verloren.
  const pause = sollKraft === 0 && !physio;
  const komplett = !pause && ziele.every(z => z.ok);
  return {
    monat, ziele, pause, komplett,
    besiegtAm: komplett ? ziele.map(z => z.am).filter(Boolean).sort().pop() || null : null,
    laufend: monat === ymd(heute).slice(0, 7)
  };
}

/**
 * Das Physio-Ziel der Verletzungstage eines Monats: drei Physio-Tage je sieben.
 * Erst ab dem ersten Physio-Log, damit fruehere Monate bleiben, wie sie waren.
 * Eine laufende Verletzung rechnet bis Monatsende, damit das Soll nicht waechst.
 */
function physioZiel(logs, config, monat, tage, heute) {
  const erstes = logs.filter(l => l && l.type === 'physio' && l.date).map(l => l.date).sort()[0];
  if (!erstes || monat < erstes.slice(0, 7) || !tage.length) return null;
  const fenster = pausenFenster(config, monat === ymd(heute).slice(0, 7) ? tage[tage.length - 1] : ymd(heute));
  const verletzt = tage.filter(d => d >= erstes && fenster.some(f => f.von <= d && f.bis >= d));
  const soll = Math.round(WOCHE_AB * verletzt.length / 7);
  if (!soll) return null;
  const imFenster = new Set(verletzt);
  return { soll, daten: physioTage(logs).filter(d => imFenster.has(d)) };
}

/** Alle Monate seit der ersten Einheit, der juengste zuerst. */
export function monatsTouren(logs = [], config = {}, { fahrten = [], heute = new Date() } = {}) {
  const erster = ersterGig(logs);
  if (!erster || !kraftGeplant(config)) return [];
  const out = [];
  const bis = ymd(heute).slice(0, 7);
  for (let d = new Date(Number(erster.date.slice(0, 4)), Number(erster.date.slice(5, 7)) - 1, 1, 12);
    ymd(d).slice(0, 7) <= bis; d.setMonth(d.getMonth() + 1)) {
    const t = monatsTour(logs, config, ymd(d).slice(0, 7), { fahrten, heute });
    if (t) out.push(t);
  }
  return out.reverse();
}
