import * as P from './program.js';
import * as S from './store.js';
import * as ICU from './intervals.js';
import * as C from './coach.js';
import { LIFT_INFO, WARMUP, SKILL, MOBILITY, FINISHER, RIDE_INFO, QUELLEN } from './content.js';
import * as VL from './verletzung.js';
import * as PH from './physio.js';
import * as WOD from './wod.js';
import * as ST from './stats.js';
import * as B from './bibliothek.js';
import { t, tn, locale, dez, sprache, setSprache, uebersetzeStatisch } from './i18n.js';
import * as G from './geraete.js';
import { escHtml, sicherLink } from './sicher.js';
import * as A from './aktualisierung.js';
import * as E from './einrichten.js';
import * as BAU from './bauen.js';
import * as KAT from './katalog.js';
import * as PS from './persoenlich.js';
import * as UP from './unplugged.js';
import * as KU from './kurs.js';
import * as MP from './moshpit.js';
import * as CU from './curls.js';
import * as M from './merch.js';
import * as W from './wach.js';
import * as HL from './hilfs.js';
import * as SV from './strava.js';
import * as MK from './mobkurs.js';
import * as X from './export.js';
import * as F from './feuer.js';
import * as ANS from './ansager.js';
import * as LF from './lagerfeuer.js';
import * as SG from './signale.js';
import * as ANL from './anlaesse.js';
import * as SC from './soundcheck.js';
import * as ZU from './zusammen.js';
import * as GT from './gitarren.js';
import * as PL from './plektren.js';
import * as RS from './riffspiel.js';
import * as GK from './gitarrenton.js';
import * as RF from './riffs.js';
import * as SL from './scheibenspiel.js';
import * as SM from './sammlung.js';
import * as DR from './drops.js';
import * as RD from './roadie.js';
import * as AD from './advent.js';
import * as NEU from './neu.js';
import * as TA from './talente.js';
import * as PK from './punkte.js';
import * as AL from './album.js';
import * as AF from './aftershow.js';
import * as PO from './poster.js';
import * as BP from './backpatches.js';
import * as KV from './kuttenansicht.js';
import * as TV from './talentansicht.js';
import * as SEL from './seltenheit.js';
import * as VI from './vitrine.js';
import * as AK from './akku.js';
import * as FB from './fundbuch.js';
import * as ZW from './zwischenstand.js';
import * as SI from './sicherung.js';
import * as AU from './ausgabe.js';

// Eingebettet in eine fremde Seite (siehe boot.js) startet die App gar nicht
// erst — kein Laden, kein Token-Gebrauch. Der throw beendet das Modul hier.
if (document.documentElement.hasAttribute('data-eingebettet')) throw new Error('Setlist: eingebettet, nicht gestartet');

let config = null, state = null, stateSha = null, session = null;
let ridesByDate = new Map(), letzterLog = null, trend = null;
// Sichtbarer Zustand der intervals.icu-Anbindung. Vorher verschwanden
// Fehler in der Konsole, und man konnte nicht unterscheiden zwischen
// "nicht verbunden", "kaputt" und "diese Woche einfach nichts gefahren".
let icu = { stand: 'aus', text: '', letzte: null, anzahl: 0 };
// Woher die angezeigten Daten wirklich stammen. Eine gruene Kachel, die nur
// den Zwischenspeicher meint, waere eine Luege.
let datenQuelle = 'keine';
// null = noch nicht geprueft oder nicht feststellbar. Nur ein echtes true
// loest die Warnung aus — eine geratene Warnung waere schlimmer als keine.
let repoOeffentlich = null;
let restTimer = null, restLeft = 0;
// Gegner des Tages und Lagerfeuer (lagerfeuer.js): nur Beiwerk, nichts davon wird gespeichert.
let combo = 0, gegnerVorher = null, lagerFeuer = null, letzterPunkt = { x: 0, y: 0 };
// Manuell gewaehltes Workout. Nur fuer diese eine Einheit — der Automat
// bleibt die Wahrheit darueber, was eigentlich dran waere.
let workoutOverride = null;
let wod = null, wodSeed = 0, swTimer = null, swSek = 0, swLaeuft = false;
let jamZweier = null;           // I go, you go im Jam: Stand der beiden, nur solange die Ansicht lebt
let alleLogs = [];              // zuletzt geladene Einheiten, fuer Bestwerte
let mo = { lift: 'squat' };     // laufender Krafttest
let form = null;                // Form aus intervals.icu (ctl - atl)
let erholung = null;            // HRV/Schlaf aus intervals.icu, gegen die eigene Basis
let alleFahrten = [];           // Radfahrten der letzten 90 Tage
let stoerung = null;            // Interferenz Rad -> Eisen
let stimme = null;              // deine eigenen Zeilen aus stimme.json
let physio = null;              // deine Physio-Uebungen aus physio.json
let mkPhysio = null;            // id der Verletzung, wenn der gefuehrte Ablauf Physio ist
let gewichtsPunkte = [];        // Rohwerte fuer die Gewichtskurve
let wkgPunkte = [];             // Watt pro Kilogramm, aus eFTP und Gewicht
let gewichtsReihe = [];         // geglaetteter Gewichtsverlauf
let abnehmen = null;            // Tempo, Preis und Minierfolge
let formPunkte = [];            // Fitness und Ermuedung ueber die Zeit
let eftp = null;                // geschaetzte FTP, fuer Wattziele
let bibliothek = {};            // eigene Notizen/Videos je Uebung, aus bibliothek.json
let bibZufall = null, bibKategorie = null;
let soundchecks = [];           // Wochen mit Soundcheck ('JJJJ-Www'), aus soundcheck/
let zusammen = [];              // Verabredungen zum gemeinsamen Training, aus zusammen/
const OFFEN_KEY = 'setlist.zusammen';   // eine noch nicht verarbeitete Einladung (steht VOR dem Start, deshalb hier oben)
let scVorsaetze = null;         // { woche, vorsaetze } des juengsten Soundchecks

const $ = id => document.getElementById(id);
// Feste Beschriftungen sofort in der gewaehlten Sprache — vor dem ersten
// Rendern, damit nichts kurz auf Deutsch aufblitzt.
uebersetzeStatisch();
const VERSION_KEY = 'setlist.version';
let laufendeVersion = localStorage.getItem(VERSION_KEY) || '—';
const VIEWS = ['setup', 'einrichten', 'home', 'session', 'wod', 'unplugged', 'mobkurs', 'kurs', 'mosh', 'curls', 'maxout', 'done', 'history', 'bibliothek', 'merch', 'talente', 'backstage', 'soundcheck', 'bauen'];
// Waehrend Einheit, Jam, Unplugged und Max-Out bleibt der Bildschirm an —
// am Ansichtswechsel festgemacht, damit kein Ausgang (Fertig, Abbrechen,
// Zurueck) das Freigeben vergessen kann.
const wach = W.wachHalter();
// Die Einheit, die auf dem Geschafft-Screen gerade fuer Strava bereitsteht.
// Wer den Screen verlaesst, nimmt sie mit: so zeigt ein Abschluss ohne
// Export (Curls, Unplugged) nie den Knopf der Einheit davor.
let stravaLog = null;
const show = n => {
  if (n !== 'done') stravaLog = null;
  else $('done-strava').hidden = !stravaTextJetzt();
  VIEWS.forEach(v => $('view-' + v).hidden = v !== n);
  window.scrollTo(0, 0);
  wach.setze(W.wachFuerAnsicht(n));
  if (config) renderOrtKnopf();   // (vor dem Laden gibt es keinen Ort) jeder Kopf mit Ortsknopf zeigt den aktuellen Ort
};

let bannerTimer = null;
function banner(msg, kind = '', ms = 3500) {
  const b = $('banner');
  b.textContent = msg; b.className = 'banner ' + kind; b.hidden = false;
  document.body.classList.add('has-banner');
  clearTimeout(bannerTimer);
  if (ms) bannerTimer = setTimeout(() => {
    b.hidden = true;
    document.body.classList.remove('has-banner');
  }, ms);
}

/* ============================ Laden ============================ */

async function load() {
  try {
    const [c, st, sti, bib, phy] = await Promise.all([
      S.readFile('config.json'), S.readFile('state.json'), S.readFile('stimme.json'), S.readFile('bibliothek.json'), S.readFile(PH.DATEI)
    ]);
    stimme = sti ? sti.data : null;
    physio = phy ? phy.data : null;
    // Kein Programm im Repo? Dann ist das kein Fehler, sondern der Anfang.
    if (!c) { zeigeEinrichten(); return; }
    config = c.data;
    state = P.ergaenzeLifts(st ? st.data : P.initialState(config), config);
    stateSha = st ? st.sha : null;
    bibliothek = bib ? bib.data : {};
    datenQuelle = 'netz';
    // Ein Entwurf, der vor dieser Konfiguration entstanden ist, ist veraltet
    // — im schlimmsten Fall leer, weil er aus gar keiner Konfiguration kam.
    // Er wird verworfen statt weitergeschleppt.
    gymEntwurf = null; gymGeaendert = false;
    S.cache({ config, state, stimme, bibliothek, physio });
    S.repoOeffentlich().then(oeff => {
      repoOeffentlich = oeff;
      // Kurz im Banner — die ganze Erklaerung samt Weg zur Einstellung
      // steht unter Verbindungen, wo man sie in Ruhe lesen kann.
      if (oeff) banner(t('conn.gh.oeffentlichKurz', { repo: S.getRepo() }), 'err', 12000);
      renderConnections();
    });
  } catch (e) {
    const c = S.cached();
    if (c.config) {
      config = c.config; state = c.state; stimme = c.stimme || null; stateSha = null;
      bibliothek = c.bibliothek || {};
      physio = c.physio || null;
      datenQuelle = 'cache';
      gymEntwurf = null; gymGeaendert = false;
      banner(t('msg.offline'), '', 4000);
    } else {
      banner(e.message, 'err', 9000);
      return show('setup');
    }
  }
  // Fahrten und Form aus dem Zwischenspeicher, damit Interferenz und
  // Formhinweis auch ohne Netz stehen. Beides wird gleich aufgefrischt,
  // aber ein leerer Bildschirm im Funkloch waere die schlechtere Antwort.
  const zwischen = S.cached();
  if (zwischen.fahrten && zwischen.fahrten.length) {
    // Auch hier entdoppeln: der Zwischenspeicher kann noch aus einer
    // Fassung stammen, die Doppel nicht kannte.
    alleFahrten = ICU.entdoppeln(ICU.normalisiere(zwischen.fahrten));
    stoerung = C.interferenz(alleFahrten);
  }
  if (zwischen.form) form = zwischen.form;
  if (zwischen.erholung) erholung = zwischen.erholung;
  if (zwischen.gewicht) gewichtsPunkte = zwischen.gewicht;
  if (zwischen.formVerlauf) formPunkte = zwischen.formVerlauf;
  if (zwischen.wkg) wkgPunkte = zwischen.wkg;
  if (zwischen.gewichtsReihe) { gewichtsReihe = zwischen.gewichtsReihe; berechneAbnehmen(); }
  if (zwischen.eftp) eftp = zwischen.eftp;
  if (Array.isArray(zwischen.soundchecks)) soundchecks = zwischen.soundchecks.filter(SC.istKey);
  if (Array.isArray(zwischen.zusammen)) zusammen = zwischen.zusammen.map(ZU.ausDatei).filter(Boolean);
  if (zwischen.scVorsaetze) scVorsaetze = zwischen.scVorsaetze;

  await flushQueue();
  renderOrtKnopf();
  renderHome();
  // Wer waehrend des Ladens schon in die Tour getippt hat, sieht dort sonst
  // dauerhaft den Stand von vorher — inklusive einer leeren Ortsliste. Er
  // wird dann aufgefrischt, aber nicht herausgerissen: ihn ungefragt auf den
  // Startbildschirm zu werfen waere schlimmer als ein Moment Warten.
  if (!$('view-backstage').hidden) zeigeBackstage();
  else if ($('view-history').hidden) show('home');
  loadIntervals().finally(aftershowPopup);   // erst danach stehen Rad und Waage
  pruefeUrsprung();
  // Ohne Zwischenspeicher (neues Geraet) die Einheiten einmal im
  // Hintergrund holen — fuer die Monats-Tour im Wochenkopf.
  if (!geladeneLogs().length) {
    S.readAllLogs().then(logs => { if (!alleLogs.length) { alleLogs = logs; S.cacheLogs(logs); } renderAmp(); }).catch(() => {});
  }
  ladeSoundchecks();
  ladeZusammen().then(pruefeEinladung);
}

/** Nur Beiwerk: Fehler hier duerfen die App nie blockieren — aber sichtbar sein. */
async function loadIntervals() {
  if (!ICU.isConfigured()) {
    icu = { stand: 'aus', text: t('conn.icu.aus') };
    renderIcuStatus();
    return;
  }
  icu = { stand: 'laedt', text: t('tour.laedt') };
  renderIcuStatus();
  await verarbeiteIcuQueue();

  try {
    // Bewusst 90 Tage statt nur der laufenden Woche: sonst sieht man bei
    // einer Trainingspause gar nichts und haelt die Anbindung fuer kaputt.
    const bis = new Date(), von = new Date();
    von.setDate(von.getDate() - 90);
    const alle = await ICU.rides(P.ymd(von), P.ymd(bis));
    alleFahrten = alle;
    stoerung = C.interferenz(alle);
    S.cache({ fahrten: alle });

    const monday = P.mondayOf(new Date());
    const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
    const vonK = P.ymd(monday), bisK = P.ymd(sunday);
    ridesByDate = new Map(alle.filter(r => r.date >= vonK && r.date <= bisK).map(r => [r.date, r]));

    const sortiert = [...alle].sort((a, b) => b.date.localeCompare(a.date));
    icu = {
      stand: 'ok',
      text: '',
      letzte: sortiert[0] || null,
      anzahl: alle.length,
      // Zusammengefasste Doppel werden benannt, nicht verschwiegen: sonst
      // ist "eine Fahrt weniger als erwartet" von einem Fehler nicht zu
      // unterscheiden — und in intervals.icu selbst zaehlen sie weiter.
      doppel: alle.reduce((n, r) => n + (r.doppel ? r.doppel.length : 0), 0)
    };
    renderWeek();
  } catch (e) {
    icu = { stand: 'fehler', text: e.message };
  }
  renderIcuStatus();

  try {
    const bis = new Date(), von = new Date(); von.setDate(von.getDate() - 90);
    const roh = await ICU.wellness(P.ymd(von), P.ymd(bis));
    gewichtsPunkte = roh.filter(w => w.weight).map(w => ({ date: w.date, weight: w.weight }));
    S.cache({ gewicht: gewichtsPunkte });
    formPunkte = ST.formVerlauf(roh);
    S.cache({ formVerlauf: formPunkte });
    // Beide Haelften liegen schon hier: eFTP und Gewicht kommen aus
    // derselben Abfrage. Es braucht nur die Division.
    wkgPunkte = ST.wattProKg(roh);
    S.cache({ wkg: wkgPunkte });
    gewichtsReihe = ST.gewichtsReihe(roh);
    S.cache({ gewichtsReihe });
    berechneAbnehmen();
    trend = C.gewichtsTrend(roh);
    form = C.formLage(ICU.letzteForm(roh));
    erholung = C.erholung(roh);
    const mitFtp = [...roh].filter(w => w.eftp).sort((a, b) => b.date.localeCompare(a.date))[0];
    eftp = mitFtp ? Math.round(mitFtp.eftp) : null;
    S.cache({ form, erholung, eftp });
    renderBodyTrend();
    renderHome();
  } catch (e) {
    console.warn('intervals.icu wellness:', e.message);
  }
}

/** Was von intervals.icu tatsaechlich ankommt — oder warum nicht. */
function renderIcuStatus() {
  const el = $('icu-status');
  if (!el) return;

  if (icu.stand === 'aus') {
    el.innerHTML = `<p class="fine">${t('icu.aus')}</p>`;
    return;
  }
  if (icu.stand === 'laedt') { el.innerHTML = `<p class="fine">${t('icu.laedt')}</p>`; return; }
  if (icu.stand === 'fehler') {
    el.innerHTML = `<p class="fine" style="color:var(--rot)">intervals.icu: ${escHtml(icu.text)}</p>`;
    return;
  }

  if (!icu.letzte) {
    el.innerHTML = `<p class="fine">${t('icu.keineFahrten')}</p>`;
    return;
  }
  const tage = C.daysSince(icu.letzte.date, new Date());
  const lange = tage > 21;
  // Laeuft alles, steht hier nichts: die Radzeile der Woche zeigt schon, was
  // gefahren wurde, und die volle Uebersicht liegt unter ≡. Gesprochen wird
  // nur, wenn das Rad ruht oder Doppel zusammengefasst wurden.
  if (!lange && !icu.doppel) { el.innerHTML = ''; return; }
  const wann = tage === 0 ? t('icu.heute') : tage === 1 ? t('icu.einTag') : t('icu.tage', { n: tage });
  el.innerHTML = `<p class="fine">
    ${tage === 0 ? t('icu.zuletzt') : t('icu.davor')} <b class="num" style="color:${lange ? 'var(--rost)' : 'var(--akzent)'}">${wann}</b>
    — ${escHtml(icu.letzte.name)} · ${escHtml(icu.letzte.minutes)} Min · ${escHtml(icu.letzte.km)} km.
    ${t(icu.anzahl === 1 ? 'icu.fahrtenIn90' : 'icu.fahrtenIn90.mehr', { n: icu.anzahl })}
    ${lange ? `<br>${t('icu.radRuht')}` : ''}
  </p>
  ${icu.doppel ? `<p class="fine" style="color:var(--rost)">${
    t(icu.doppel === 1 ? 'icu.doppel' : 'icu.doppel.mehr', { n: icu.doppel })}</p>` : ''}`;
}

/** Verbindungsuebersicht unter ≡. */
function renderConnections() {
  const box = $('conn-box');
  if (!box) return;
  const zeile = (name, stand, text) => `<div class="conn">
      <span class="dot ${stand}"></span>
      <span class="b"><span class="n">${escHtml(name)}</span><span class="s">${escHtml(text)}</span></span>
    </div>`;
  const gh = repoOeffentlich === true
    ? ['fehler', t('conn.gh.oeffentlich', { repo: S.getRepo() })]
    : datenQuelle === 'netz'
    ? ['ok', t('conn.gh.ok', { repo: S.getRepo() })]
    : datenQuelle === 'cache'
      ? ['aus', t('conn.gh.cache')]
      : ['fehler', t('conn.gh.fehler')];

  const n = icu.anzahl;
  const push = ICU.pushAktiv();
  box.innerHTML =
    (S.istLokal() ? zeile(t('conn.lokal.name'), 'ok', t('conn.lokal')) : zeile('GitHub', gh[0], gh[1])) +
    zeile('intervals.icu', icu.stand === 'laedt' ? 'aus' : (icu.stand === 'ok' ? 'ok' : icu.stand),
      icu.stand === 'ok'
        ? `${t(n === 1 ? 'conn.icu.ok' : 'conn.icu.ok.mehr', { n })}${icu.letzte ? t('conn.icu.zuletzt', { datum: icu.letzte.date }) : ''}.`
        : icu.stand === 'fehler' ? icu.text : t('conn.icu.aus')) +
    `<div class="conn">
       <span class="dot ${push && icu.stand === 'ok' ? 'ok' : 'aus'}"></span>
       <span class="b">
         <span class="n">${t('conn.push.name')}</span>
         <span class="s">${icu.stand === 'ok'
           ? (push ? t('conn.push.an') : t('conn.push.aus'))
           : t('conn.push.ohne')}</span>
         <label class="schalter">
           <input type="checkbox" id="icu-push" ${push ? 'checked' : ''} ${icu.stand === 'ok' ? '' : 'disabled'}>
           <span>${t('conn.push.schalter')}</span>
         </label>
       </span>
     </div>`;
  const cb = $('icu-push');
  if (cb) cb.onchange = () => {
    ICU.setPushAktiv(cb.checked);
    banner(t(cb.checked ? 'conn.push.an.banner' : 'conn.push.aus.banner'), 'ok');
    renderConnections();
  };
}

/* ============================ Home ============================ */

function renderHome() {
  renderOrtKnopf();
  renderFortsetzen();
  const d = C.directive(mitPhysio(), config, new Date(), letzterLog, stimme, erholung, radFuerMerch());

  const gewaehlt = workoutOverride || state.next;
  const plan = P.planWorkout(state, config, gewaehlt);
  $('swap-workout').textContent = `Workout ${gewaehlt === 'A' ? 'B' : 'A'}`;
  $('today').className = `plakat ton-${d.intensitaet.stufe}`;
  $('today').innerHTML = plakatHtml(d, plan);
  plakatGlut();
  renderAnlass();
  renderNeuKarte();
  renderDropKarte();
  renderAdventKarte();
  renderCheckin();
  renderPhysio();
  $('start').onclick = startMitPausenCheck;
  renderInstrumente();
  $('zitat').innerHTML = `${meilensteinKarte()}${zitatHtml(d)}`;

  const motto = config.motto;
  $('motto').innerHTML = motto ? `<p class="motto">${escHtml(motto)}</p>` : '';
  serienKopf = { streak: d.streak, pause: d.streakPausiert };
  renderAmp();
  renderWeek();
  renderIcuStatus();
  renderWeights(d.fortschritt);
}

/**
 * Abend-Check-in auf Heute. Ohne eigene Frage in `ziele.checkin` bleibt die
 * Karte leer. Die Antwort steht bewusst neutral da: Ja ist hervorgehoben,
 * Nein ist nur gewaehlt, nicht geruegt — und beides laesst sich korrigieren.
 */
function renderCheckin() {
  const box = $('checkin');
  if (!box) return;
  const frage = config && config.ziele && config.ziele.checkin;
  if (!frage) { box.innerHTML = ''; return; }
  const c = ST.checkinWoche(geladeneLogs(), new Date());
  const zeilen = [];
  if (c.ja > 0) zeilen.push(tn('ci.woche', c.tage, { ja: c.ja, tage: c.tage }));
  if (c.serie >= 2) zeilen.push(t('ci.serie', { n: c.serie }));
  box.innerHTML = `<div class="checkin">
    <span class="kicker">${escHtml(t('ci.kicker'))}</span>
    <p class="frage">${escHtml(frage)}</p>
    <div class="actions">
      <button class="btn small" data-ci="1" aria-pressed="${c.heute === true}">${escHtml(t('ci.ja'))}</button>
      <button class="btn ghost small" data-ci="0" aria-pressed="${c.heute === false}">${escHtml(t('ci.nein'))}</button>
    </div>
    ${zeilen.length ? `<p class="fine">${escHtml(zeilen.join(' '))}</p>` : ''}
  </div>`;
  box.querySelectorAll('button[data-ci]').forEach(b => { b.onclick = () => antwortCheckin(b.dataset.ci === '1'); });
}

async function antwortCheckin(ja) {
  if (!config) return;
  const heute = P.ymd(new Date());
  const log = { date: heute, type: 'checkin', ja, finished: new Date().toISOString() };
  const nachher = geladeneLogs().concat([log]);
  alleLogs = nachher;
  S.cacheLogs(nachher);
  state = P.applyLog(state, config, log);
  S.cache({ state });
  renderCheckin();
  try { await commit(log); banner(t('ci.erledigt'), 'ok', 2500); }
  catch { S.queue(log); banner(t('ci.keinNetz'), '', 5000); }
}

/** Die laufende Serie, fuer den Kopf der Wochenkarte. Gesetzt in renderHome. */
let serienKopf = { streak: 0, pause: null };

function serienZeile() {
  const { streak, pause } = serienKopf;
  // Verletzt: die Serie steht still, statt zu reissen.
  if (streak > 0 && pause) return `<p class="serie pausiert">${escHtml(tn('home.fortschritt.pausiert', streak, { was: pause.was }))}</p>`;
  if (streak > 0) return `<p class="serie">${t(streak === 1 ? 'home.fortschritt.serie' : 'home.fortschritt.serien', { n: streak })}</p>`;
  return `<p class="serie leer">${t('home.fortschritt.keineSerie')}</p>`;
}

/* ============================ Goes to eleven ============================
   Der Wochenregler. Zehn heisst: Plan erfuellt. Elf gibt es nur, wenn
   dabei auch jeder Satz sauber war — mehr Einheiten drehen ihn nicht
   weiter. Die Logs kommen aus dem letzten Laden; fehlen sie fuer einen
   Tag, bleibt es ehrlich bei zehn (merch.js).                          */
/** Die Monats-Tour als eine Zeile im Wochenkopf — nur mit geladenen Einheiten. */
function tourZeile(logs) {
  if (!logs.length) return '';
  const m = M.monatsTour(logs, config, P.ymd(new Date()).slice(0, 7), { fahrten: radFuerMerch(logs) });
  if (!m || m.pause) return '';
  const titel = tourTitel(m.monat);
  // Der Sieg bleibt bis Monatsende sichtbar: mit dem Boss-Bild statt nur als Zeile.
  if (m.komplett) {
    const boss = bossName(m.monat);
    return `<div class="sieg-home"><span class="boss tot" role="img" aria-label="${escHtml(boss)}"></span>
      <p class="serie monat sieg">${escHtml(t('mt.homeSieg', { titel, boss }))} · ${escHtml(datumKurz(m.besiegtAm))}</p></div>`;
  }
  const text = t('mt.home', { titel, n: m.ziele.filter(z => z.ok).length, gesamt: m.ziele.length });
  return `<p class="serie monat${m.komplett ? ' sieg' : ''}">${escHtml(text)}</p>`;
}

function renderAmp() {
  renderKursKnopf();
  const box = $('amp');
  if (!box || !config || !state) return;
  const logs = alleLogs.length ? alleLogs : ((S.cachedLogs() || {}).logs || []);
  const v = M.verstaerker(logs, config, new Date(), state.history || [], { fahrten: radFuerMerch(logs) });
  if (!v) { box.innerHTML = `<div class="woche-kopf">${serienZeile()}</div>${soundcheckZeile()}${sicherungZeile(logs)}`; bindeSoundcheck(); return; }
  const punkt = (grad, r) => {
    const a = grad * Math.PI / 180;
    return [Math.round(Math.sin(a) * r * 100) / 100, Math.round(-Math.cos(a) * r * 100) / 100];
  };
  const winkel = n => -135 + n * (270 / 11);
  const striche = Array.from({ length: 12 }, (_, n) => {
    const [x1, y1] = punkt(winkel(n), 27), [x2, y2] = punkt(winkel(n), n === 11 ? 35 : 32);
    return `<line class="strich${n <= v.stufe && v.stufe > 0 ? ' an' : ''}${n === 11 ? ' elf' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  }).join('');
  const [zx, zy] = punkt(winkel(v.stufe), 17);
  box.innerHTML = `
    <div class="woche-kopf amp${v.stufe === 11 ? ' elf' : ''}">
      <svg viewBox="-40 -40 80 80" role="img" aria-label="${escHtml(t('amp.aria', { n: v.stufe }))}">
        ${striche}
        <circle class="knopf" r="21"/>
        <line class="zeiger" x1="0" y1="0" x2="${zx}" y2="${zy}"/>
      </svg>
      <div class="amp-txt">
        <div class="amp-zeile"><span class="amp-zahl">${v.stufe}</span>
          <span class="amp-was">${escHtml(t('amp.text', { e: v.erledigt, g: v.geplant }))}</span></div>
        ${v.stufe === 11 ? `<p class="fine">${t('amp.elf')}</p>` : v.stufe === 10 ? `<p class="fine">${t('amp.zehn')}</p>` : ''}
        ${serienZeile()}
        ${tourZeile(logs)}
      </div>
    </div>${soundcheckZeile()}${sicherungZeile(logs)}`;
  bindeSoundcheck();
}

/**
 * Arbeitsgewichte als eine Liste. Der Weg zurueck (Reunion-Tour) steht als
 * Kopf darueber, aber nur, solange er noch nicht geschafft ist — danach war
 * "100 %" jeden Tag dieselbe Karte, und gefeiert wurde es schon beim Erreichen.
 */
function renderWeights(f) {
  const pct = Math.round(f.gesamt * 100);
  const unterwegs = Object.keys(f.perLift).length > 0 && pct < 100;
  const kopf = unterwegs ? `<div class="reunion-kopf">
      <div class="rk-zeile"><span class="kicker">${t('home.kurs')}</span><span class="rk-p">${pct} %</span></div>
      <div class="bar gruen"><i style="width:${pct}%"></i></div>
    </div>` : '';
  $('weights').innerHTML = kopf + P.sichtbareLifts(state, config).map(id => [id, config.lifts[id]]).map(([id, def]) => {
    const s = state.lifts[id];
    const r = f.perLift[id];
    const anteil = r && r.anteil < 1 ? Math.round(r.anteil * 100) : null;
    const sch = s.schema ? P.liftSchema(config, id, s.schema) : null;
    return `<div class="gw">
      <span class="gn">${escHtml(def.name)}${sch ? ` <span class="gsch">${P.schemaText(sch)}</span>` : ''}</span>
      ${s.fails ? `<span class="go">${t('home.offen', { n: s.fails })}</span>` : ''}
      <span class="gv">${P.fmtWeight(s.weight)}</span>
      ${anteil !== null ? `<span class="gs" title="${escHtml(t('home.vonReferenz', { p: anteil, kg: def.reference }))}"><i style="width:${anteil}%"></i></span>` : ''}
    </div>`;
  }).join('');
}

function renderWeek() {
  if (!config || !state) return;
  const logs = alleLogs.length ? alleLogs : ((S.cachedLogs() || {}).logs || []);
  const w = M.wochenStand(logs, config, new Date(), state.history || [], { fahrten: radFuerMerch(logs) });
  const plan = P.planWeek(state, config);
  // Ohne Krafttage im Plan gibt es keine Plaetze: dann bleibt es bei der Terminliste.
  if (!w) { $('week').innerHTML = plan.map(wochenZeileTermin).join(''); return; }

  const tagName = datum => t('tag.' + new Date(datum + 'T12:00:00').getDay());
  const artName = e => e.art === 'strength' ? (e.workout ? `Workout ${e.workout}` : t('merch.art.kraft'))
    : t({ kurs: 'ku.titel', moshpit: 'home.mosh', wod: 'home.jam', unplugged: 'home.unplugged', maxout: 'merch.art.maxout', rad: 'merch.art.rad', physio: 'wk.physio' }[e.art]);
  const feinheit = e => e.art === 'rad' && (e.minutes || e.km)
    ? `<span class="ride-done">${escHtml(e.minutes)} MIN · ${escHtml(e.km)} KM</span>` : '';
  // Was am selben Tag noch war (z. B. eine Fahrt neben dem Kurs): zaehlt nicht mit, wird aber genannt.
  const dazuZeile = e => (e.dazu || []).map(d => `<span class="ride-done">+ ${escHtml(artName(d))}${d.minutes || d.km ? ` · ${escHtml(d.minutes)} MIN · ${escHtml(d.km)} KM` : ''}</span>`).join(' ');
  const details = e => [feinheit(e), dazuZeile(e)].filter(Boolean).join(' · ');
  const zeile = (klasse, nr, was, detail) => `<div class="tag ${klasse}">
        <span class="day">${escHtml(nr)}</span>
        <span class="what">${was}<span class="detail">${detail}</span></span></div>`;

  // Kopf: wo steht die Woche, und wie viel Luft ist noch?
  let hinweis = '';
  if (w.offen && !w.tageUebrig) hinweis = t('wk.vorbei');
  else if (w.knapp) hinweis = t('wk.knapp');
  const kopf = `<div class="wk-kopf"><b>${escHtml(w.offen ? t('wk.offen', { n: w.offen }) : t('wk.komplett'))}</b>
      ${w.offen && w.tageUebrig ? `<span>${escHtml(tn('wk.tage', w.tageUebrig))}</span>` : ''}
      ${hinweis ? `<span class="wk-hinweis">${escHtml(hinweis)}</span>` : ''}
      ${w.knapp && w.heuteFrei ? `<button type="button" id="wk-unplugged" class="btn ghost small wk-mini">${escHtml(t('wk.unplugged'))}</button>` : ''}</div>`;

  // Plaetze: erledigte zuerst, dann die offenen mit dem, was als Naechstes dran waere.
  let workout = state.next, heuteOffen = w.heuteFrei;
  const plaetze = [];
  for (let i = 0; i < w.soll; i++) {
    const e = w.plaetze[i];
    if (e) {
      plaetze.push(zeile('erledigt', i + 1, `✓ ${escHtml(artName(e))} · ${escHtml(tagName(e.date))}`, details(e)));
    } else {
      const uebungen = config.workouts[workout].map(s => config.lifts[P.aktivFuer(state, s.lift, config)].name).join(' · ');
      plaetze.push(zeile(heuteOffen ? 'heute' : '', i + 1, escHtml(`Workout ${workout}`),
        `${escHtml(uebungen)} · ${escHtml(t('wk.oder'))}`));
      workout = workout === 'A' ? 'B' : 'A';
      heuteOffen = false;
    }
  }
  const extras = w.extras.map(e => zeile('extra', '+', `✓ ${escHtml(artName(e))} · ${escHtml(tagName(e.date))}`,
    `${details(e)}${details(e) ? ' · ' : ''}${escHtml(t('wk.extra'))}`));

  // Rad-Tipps: was der Plan fuer die Woche vorschlaegt, ohne Haken und ohne Tag.
  const tipps = plan.filter(s => s.type === 'ride').map(s => {
    const info = RIDE_INFO[s.label];
    const inhalt = `<span class="day">·</span>
        <span class="what">${escHtml(s.label)}<span class="detail">${escHtml(t('wk.tipp'))} · ${escHtml(s.detail)}${wattZiel(s.label)}</span></span>`;
    return info
      ? `<details class="tag tipp"><summary>${inhalt}</summary>
        <div class="tag-info"><p>${info.warum}</p>
        <div class="kv"><span class="k">${t('home.achtung')}</span><span class="v">${info.achtung}</span></div></div></details>`
      : `<div class="tag tipp">${inhalt}</div>`;
  });
  const physio = w.physio ? `<p class="fine">${escHtml(t('wk.physioStand', { n: w.physio }))}</p>` : '';
  $('week').innerHTML = kopf + plaetze.join('') + extras.join('') + physio + tipps.join('');
  // Die kurze Einheit steht schon auf Home: derselbe Start, nur naeher dran.
  if ($('wk-unplugged')) $('wk-unplugged').onclick = () => $('go-unplugged').click();
}

/** Die alte Terminzeile, nur noch fuer Plaene ohne Krafttage. */
function wochenZeileTermin(s) {
  const ride = s.type === 'ride' ? ridesByDate.get(s.date) : null;
  const done = s.done || !!ride;
  return `<div class="tag ${s.isToday ? 'heute' : ''} ${done ? 'erledigt' : ''}">
        <span class="day">${escHtml(s.tagNr === undefined ? s.day : t('tag.' + s.tagNr))}</span>
        <span class="what">${done ? '✓ ' : ''}${escHtml(s.label)}<span class="detail">${escHtml(s.detail)}</span></span></div>`;
}

/**
 * Abnehmen ist sein erklärter Hauptfokus. Die App kannte beide Hälften der
 * Antwort — das Gewicht aus intervals.icu und die Arbeitsgewichte aus dem
 * eigenen Protokoll — und hat sie nie zusammengebracht. Genau das steht in
 * seinen eigenen Zielen: "Fett runter, Muskeln halten. Solange die Gewichte
 * auf der Stange steigen, stimmt die Richtung."
 */
function berechneAbnehmen() {
  const rate = ST.abnehmRate(gewichtsReihe);
  const kraft = ST.kraftRichtung(logsFuerAnzeige());
  abnehmen = {
    rate, kraft,
    lage: ST.abnehmLage(rate, kraft),
    alter: ST.waageAlter(gewichtsReihe),
    rueckkehr: ST.waageRueckkehr(gewichtsReihe),
    erfolge: ST.gewichtsErfolge(gewichtsReihe, (config && config.ziele && config.ziele.zielGewicht) || null)
  };
}

/**
 * Die Logs fuer eine Anzeige, die vor dem ersten Tour-Besuch schon etwas
 * sagen soll. `alleLogs` fuellt sich erst dort; bis dahin liefert der
 * Zwischenspeicher den letzten bekannten Stand — besser ein Tag alt als
 * gar nicht da.
 */
// Bewusst eine Deklaration und keine const-Zuweisung: der erste Aufrufer
// steht weiter oben in der Datei, und eine const waere dort noch nicht
// initialisiert, falls die umgebende Funktion einmal frueher laeuft.
function logsFuerAnzeige() {
  return alleLogs.length ? alleLogs : ((S.cachedLogs() || {}).logs || []);
}

/**
 * Deine eigene Behandlung als abhakbarer Punkt im Soundcheck.
 *
 * Bewusst am Ende und nicht oben: das Allgemeine waermt den Koerper, das
 * hier ist der Zusatz fuer die Stelle, die zwickt. Und bewusst abhakbar —
 * eine Erinnerung, die man nicht wegklicken kann, liest man nach drei Mal
 * nicht mehr. Der Text kommt aus dem Injury Report, nicht von der App.
 */
function verletzungsWarmup() {
  return VL.aktive(config)
    .filter(v => v.behandlung)
    // Maskiert: die Aufwaermliste setzt ihre Felder als HTML ein (die
    // mitgelieferten Eintraege tragen eigenes Markup), und diese beiden
    // kommen aus dem Injury Report, also von dir und nicht aus dem Code.
    .map(v => ({ t: t('inj.vorher'), was: escHtml(v.was), detail: escHtml(v.behandlung) }));
}

/** Eine Zeile, nicht mehr — auf Home zählt, was heute anders wird. */
function abnehmZeile() {
  if (!abnehmen || !abnehmen.lage) return '';
  const { lage, rate, alter } = abnehmen;
  const farbe = abnehmFarbe();
  const kg = dez(rate.proWoche, 2, true);
  // Eine alte Waage wird benannt: die Zeile gilt fuer den letzten Wiegetag.
  const alt = alter != null && alter >= ST.WAAGE_ALT_AB
    ? ` · ${t('abn.letzte')} ${t('abn.vorTagen', { n: alter })}` : '';
  return `<p class="formzeile" style="border-top-color:${farbe}">
    <span class="fw" style="color:${farbe}">${t('abn.stufe.' + lage.stufe)}</span>
    <span class="ft">${t('abn.text.' + lage.stufe)}</span>
    <span class="fd">${t('abn.zeile', { kg, prozent: dez(rate.prozentProWoche, 1), jetzt: dez(rate.aktuell, 1) })}${alt}</span>
  </p>`;
}

/**
 * Der ausführliche Block in der Tour: geglättete Kurve, Tempo, Preis.
 *
 * Was hier bewusst NICHT steht: ein Kalorienziel. Die App weiß weder, was
 * er isst, noch was er verbraucht — eine Zahl dafür wäre erfunden, und eine
 * erfundene Zahl ist an dieser Stelle schlimmer als keine.
 */
function renderAbnehmen() {
  const box = $('hist-abnehmen');
  if (!box) return;
  if (!abnehmen || !abnehmen.lage || gewichtsReihe.length < 4) {
    box.innerHTML = `<p class="fine">${t('abn.leer')}</p>`;
    return;
  }
  const { lage, rate, kraft, erfolge, alter } = abnehmen;
  const breite = 300, hoehe = 74, rand = 5;
  const p = gewichtsReihe.slice(-90);
  const werte = p.flatMap(x => [x.schnitt, x.roh]);
  const min = Math.min(...werte), max = Math.max(...werte);
  const spanne = max - min || 1;
  const n = p.length;
  const x = i => rand + (i / (n - 1)) * (breite - 2 * rand);
  const y = v => rand + (1 - (v - min) / spanne) * (hoehe - 2 * rand);
  const pfad = feld => p.map((q, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(q[feld]).toFixed(1)}`).join(' ');

  const farbe = { fenster: 'var(--gruen)', haltend: 'var(--akzent)', traege: 'var(--muted)',
                  schnell: 'var(--rost)', teuer: 'var(--rot)', rauf: 'var(--rost)' }[lage.stufe];
  const kg = dez(rate.proWoche, 2, true);

  box.innerHTML = `
    <div class="radbar">
      <div class="h"><span class="t">${t('abn.titel')}</span>
        <span class="r" style="color:${farbe}">${kg} ${t('abn.proWoche')}</span></div>
      <svg viewBox="0 0 ${breite} ${hoehe}" preserveAspectRatio="none" aria-hidden="true">
        <path d="${pfad('roh')}" fill="none" stroke="var(--line)" stroke-width="1"/>
        <path d="${pfad('schnitt')}" fill="none" stroke="${farbe}" stroke-width="2" stroke-linejoin="round"/>
      </svg>
      <div class="h" style="margin:7px 0 0">
        <span class="t">${t('abn.jetzt', { kg: dez(rate.aktuell, 1) })}</span>
        <span class="t">${t('abn.duenn')}</span>
      </div>
      <p class="ks" style="margin:10px 0 0"><b>${t('abn.stufe.' + lage.stufe)}</b> ${t('abn.text.' + lage.stufe)}</p>
      <div class="kv"><span class="k">${t('abn.tempo')}</span><span class="v">${
        t('abn.tempoWert', { prozent: rate.prozentProWoche, von: lage.spanne[0], bis: lage.spanne[1] })}</span></div>
      ${alter != null && alter >= ST.WAAGE_ALT_AB ? `<div class="kv"><span class="k">${t('abn.letzte')}</span><span class="v">${
        t('abn.vorTagen', { n: alter })}</span></div>` : ''}
      ${kraft ? `<div class="kv"><span class="k">${t('abn.stange')}</span><span class="v">${
        t('abn.stangeWert', { rauf: kraft.gestiegen, gesamt: kraft.uebungen, n: kraft.einheiten })}</span></div>` : ''}
      ${erfolge ? `<div class="kv"><span class="k">${t('abn.seitStart')}</span><span class="v">${
        t('abn.seitStartWert', { runter: dez(erfolge.runter, 1), start: dez(erfolge.start, 1),
                                 tief: dez(erfolge.tief, 1) })}</span></div>
      <div class="kv"><span class="k">${t('abn.naechstes')}</span><span class="v">${
        t('abn.naechstesWert', { kg: erfolge.naechstes, rest: dez(erfolge.tief - erfolge.naechstes, 1) })}${
        erfolge.bisZiel != null ? ' · ' + t('abn.bisZiel', { kg: dez(erfolge.bisZiel, 1) }) : ''}</span></div>` : ''}
      <p class="fine" style="margin:8px 0 0">${t('abn.faustregel')}</p>
    </div>`;
}

function renderBodyTrend() {
  if (!trend) { $('body-trend').innerHTML = ''; return; }
  const runter = trend.delta !== null && trend.delta < 0;

  // Eine Zahl sagt, wo du stehst. Eine Kurve sagt, wohin es geht — und bei
  // Koerpergewicht ist ausschliesslich Letzteres interessant.
  const punkte = gewichtsPunkte.length > 1
    ? ST.sparkline([...gewichtsPunkte].sort((a, b) => a.date.localeCompare(b.date)), 300, 56)
    : null;

  $('body-trend').innerHTML = `
    <h2>${t('tour.koerpergewicht')}</h2>
    <div class="card">
      <div class="kicker">${t('gew.kicker', { n: trend.n })}</div>
      <div class="name">${trend.aktuell}<span style="font-size:1.25rem"> kg</span></div>
      ${punkte ? `<svg viewBox="0 0 300 56" preserveAspectRatio="none" aria-hidden="true"
            style="display:block;width:100%;height:56px;margin-top:10px;overflow:visible">
          <path d="${punkte.flaeche}" fill="${runter ? 'var(--tint-gruen)' : 'var(--tint-rost)'}"/>
          <path d="${punkte.linie}" fill="none" stroke="${runter ? 'var(--gruen)' : 'var(--rost)'}"
                stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        </svg>
        <div style="display:flex;justify-content:space-between;margin-top:5px">
          <span class="kicker">${punkte.min} kg</span><span class="kicker">${punkte.max} kg</span>
        </div>` : ''}
      ${trend.delta !== null ? `<p class="fine" style="color:${runter ? 'var(--gruen)' : 'var(--rost)'}">
        ${t('gew.delta', { d: `${trend.delta > 0 ? '+' : ''}${trend.delta}` })}
        ${t(runter ? 'gew.runter' : 'gew.hoch')}</p>` : ''}
    </div>`;
}

/* ============================ Einheit ============================ */

/* ================= Deload nach einer Pause =================
   Die Regeln stehen in program.js (pausenDeload). Hier nur die Frage an
   den Nutzer: ein Vorschlag vor dem Start, nie eine stille Aenderung — er
   koennte woanders trainiert haben, ohne es einzutragen.               */

const PAUSE_KEY = 'setlist.pause.abgelehnt';

/** Der offene Vorschlag, oder null — auch null, wenn schon abgelehnt. */
function pausenVorschlag() {
  if (!config || !state) return null;
  const v = P.pausenDeload(state, config, new Date());
  if (!v) return null;
  // Die Ablehnung gilt fuer diese Pause UND diese Stufe: wer bei 15 Tagen
  // "wie vorher" sagt und dann doch noch eine Woche raus ist, wird bei der
  // naechsten Stufe noch einmal gefragt — das ist eine andere Lage.
  if (localStorage.getItem(PAUSE_KEY) === `${v.seit}|${v.prozent}`) return null;
  return v;
}

function startMitPausenCheck() {
  const v = pausenVorschlag();
  if (!v) return startMitSchemaCheck();
  oeffnePauseDialog(v);
}

function oeffnePauseDialog(v) {
  const dlg = $('pause-dialog');
  // Eine aktive Verletzung, die waehrend der Pause begann, gehoert auf die
  // Karte: dann erzaehlen Injury Report und Deload dieselbe Geschichte.
  const grund = VL.aktive(config).filter(x => x.seit && x.seit >= v.seit);
  $('pause-body').innerHTML = `
    <p class="pause-kopf">${escHtml(t('pause.kopf', { tage: v.tage }))}</p>
    ${grund.length ? `<p class="fine">${escHtml(t('pause.wegen', { was: grund.map(g => g.was).join(', ') }))}</p>` : ''}
    <p class="pause-vorschlag">${escHtml(t('pause.vorschlag', { p: v.prozent }))}</p>
    <div class="pause-liste">${Object.entries(v.gewichte).map(([id, g]) => `
      <div class="kv"><span class="k">${escHtml((config.lifts[id] || {}).name || id)}</span>
        <span class="v">${P.fmtWeight(g.vorher)} → <b>${P.fmtWeight(g.nachher)}</b></span></div>`).join('')}</div>
    <p class="fine">${escHtml(t('pause.rueckweg'))}</p>
    <p class="fine">${escHtml(t('pause.faustregel'))}</p>`;
  $('pause-ja').onclick = () => { dlg.close(); uebernehmePause(v); };
  $('pause-nein').onclick = () => {
    dlg.close();
    localStorage.setItem(PAUSE_KEY, `${v.seit}|${v.prozent}`);
    startMitSchemaCheck();
  };
  dlg.showModal();
}

/**
 * Den Vorschlag als Anpassung ins Log. Erst lokal anwenden und die Einheit
 * starten, dann schreiben — die Einheit soll nicht auf das Netz warten.
 * Ohne Netz landet die Anpassung in derselben Warteschlange wie Einheiten.
 */
async function uebernehmePause(v) {
  const log = P.pausenAnpassung(v, new Date());
  state = P.applyLog(state, config, log);
  S.cache({ state });
  startMitSchemaCheck();
  try { await commitAnpassung(log); banner(t('pause.uebernommen', { p: v.prozent }), 'ok'); }
  catch { S.queue(log); banner(t('msg.keinNetz'), '', 6000); }
}

async function commitAnpassung(log) {
  let path = `${S.LOG_DIR}/${log.date}-anpassung.json`;
  let n = 2;
  while (await S.readFile(path)) path = `${S.LOG_DIR}/${log.date}-anpassung-${n++}.json`;
  const was = log.grund === 'schema' ? `Satzschema am ${log.date}` : log.grund === 'tausch' ? `Set am ${log.date}` : `Anpassung nach ${log.tage || '?'} Tagen Pause am ${log.date}`;
  await S.writeFile(path, log, was);
  const cur = await S.readFile('state.json');
  await S.writeFile('state.json', state, `Zustand nach Anpassung ${log.date}`, cur ? cur.sha : stateSha);
  return path;
}

/** Mobility aus der Bibliothek: eine eigene kleine Datei, kein Zustand —
 * sie aendert am Programm nichts (program.js, KEIN_TRAINING). */
async function commitMobility(log) {
  let path = `${S.LOG_DIR}/${log.date}-mobility.json`;
  let n = 2;
  while (await S.readFile(path)) path = `${S.LOG_DIR}/${log.date}-mobility-${n++}.json`;
  await S.writeFile(path, log, `Mobility am ${log.date}`);
  return path;
}

/** Der Zustand samt der Physio-Tage aus den geladenen Logs: state.json kann aelter sein. */
const mitPhysio = () => ({ ...state, physioTage: PH.physioTage(geladeneLogs(), state.physioTage) });

/** Physio: wie Mobility eine eigene kleine Datei ohne Zustand. */
async function commitPhysio(log) {
  let path = `${S.LOG_DIR}/${log.date}-physio.json`;
  let n = 2;
  while (await S.readFile(path)) path = `${S.LOG_DIR}/${log.date}-physio-${n++}.json`;
  await S.writeFile(path, log, `Physio am ${log.date}`);
  return path;
}

/** Die Physio-Karte auf Heute: nur bei aktiver Verletzung mit eigenen Uebungen. */
function renderPhysio() {
  const box = $('physio');
  if (!box) return;
  const heute = P.ymd(new Date());
  const dran = config ? PH.heuteDran(config, physio) : [];
  box.innerHTML = dran.map(p => {
    const fertig = PH.erledigt(geladeneLogs(), p.id, heute);
    const alles = p.uebungen.every(u => fertig.has(u.name));
    const fragt = physioOffen.has(p.id) && physioOffen.get(p.id).log.date === heute;
    const schmerz = fragt ? `<p class="tagline">${escHtml(t('physio.schmerzFrage'))}</p>
      <div class="chips schmerz">${Array.from({ length: PH.SCHMERZ_MAX + 1 }, (_, n) =>
        `<button type="button" data-n="${n}">${n}</button>`).join('')}</div>` : '';
    return `<details class="info physio" data-id="${escHtml(p.id)}"${fragt ? ' open' : ''}>
      <summary>${escHtml(t('physio.karte', { was: p.was, n: p.stufe }))}${alles ? ' ✓' : ''}</summary>
      <div class="body">${p.uebungen.map(u => `<label class="zugabe-check"><input type="checkbox" value="${escHtml(u.name)}"${fertig.has(u.name) ? ' checked disabled' : ''}>
        ${escHtml([u.name, u.dosis, u.takt].filter(Boolean).join(' · '))}</label>`).join('')}
      <button type="button" class="btn small physio-los">${escHtml(t('physio.los'))}</button>
      ${alles ? '' : `<button type="button" class="btn ghost small physio-ab">${escHtml(t('physio.eintragen'))}</button>`}${schmerz}</div>
    </details>`;
  }).join('');
  box.querySelectorAll('.physio').forEach(el => {
    el.querySelector('.physio-los').onclick = () => startePhysio(el.dataset.id);
    el.querySelectorAll('.schmerz button').forEach(b => { b.onclick = () => waehleSchmerz(el.dataset.id, Number(b.dataset.n)); });
    const knopf = el.querySelector('.physio-ab');
    if (knopf) knopf.onclick = () => {
      const uebungen = [...el.querySelectorAll('input:checked:not(:disabled)')].map(i => i.value);
      if (uebungen.length) { knopf.disabled = true; tragePhysioEin(el.dataset.id, uebungen); }
    };
  });
}

/** Frisch gespeicherte Runde je Verletzung, die noch nach dem Schmerz fragen darf. */
const physioOffen = new Map();

/** Der Schmerzwert wird nachgetragen: die Runde ist vorher schon sicher. */
async function waehleSchmerz(verletzung, wert) {
  const offen = physioOffen.get(verletzung);
  if (!offen || !PH.schmerzOk(wert)) return;
  physioOffen.delete(verletzung);
  try {
    const cur = await S.readFile(offen.path);
    if (!cur) return;
    await S.writeFile(offen.path, { ...cur.data, schmerz: wert }, `Physio: Schmerz ${wert}`, cur.sha);
    offen.log.schmerz = wert;
    S.cacheLogs(geladeneLogs());
    banner(t('physio.schmerzDanke'), 'ok');
  } catch (e) {
    physioOffen.set(verletzung, offen);
    banner(t('msg.gefuehlFehler', { msg: e.message }), 'err', 5000);
  }
  renderPhysio();
}

async function tragePhysioEin(verletzung, uebungen) {
  const heute = P.ymd(new Date());
  const plan = PH.heuteDran(config, physio).find(p => p.id === verletzung);
  const log = { date: heute, type: 'physio', verletzung, uebungen, ...(plan ? { stufe: plan.stufe } : {}),
    vollstaendig: PH.rundeVoll(plan, geladeneLogs(), heute, uebungen), finished: new Date().toISOString() };
  const vorher = geladeneLogs();
  alleLogs = vorher.concat([log]);
  S.cacheLogs(alleLogs);
  state = P.applyLog(state, config, log);
  S.cache({ state });
  renderHome();
  const neuerPlatz = feierePhysio(vorher, alleLogs, heute);
  try {
    const path = await commit(log);
    physioOffen.set(verletzung, { path, log });
    renderPhysio();
    if (!neuerPlatz) banner(t('physio.erledigt'), 'ok');
  } catch { S.queue(log); banner(t('msg.keinNetz'), '', 6000); }
}

/** Schliesst diese Runde einen Rang, die Tour oder einen Wochenplatz ab, wird es angesagt. */
function feierePhysio(vorher, nachher, heute) {
  const monat = heute.slice(0, 7), fahrten = radFuerMerch(vorher);
  const rang = M.rang(nachher, fahrten);
  const boss = M.neueBosse(vorher, nachher, config, monat, { fahrtenVorher: fahrten, fahrtenNachher: fahrten });
  const platz = l => M.wochenEinheiten(l, new Date(), state.history || [], fahrten).some(e => e.art === 'physio');
  const patches = M.neueAufnaeher(vorher, nachher, config, waageFuerMerch(), new Date(),
    { fahrten, planFuer: planFuerDatum, soundchecks, zusammen });
  const a = ANS.ansage({
    rang: rang.stufe > M.rang(vorher, fahrten).stufe ? t(`merch.r.${rang.id}`) : null,
    tour: boss.tour ? bossName(monat) : null, aufnaeher: patches.map(patchName)
  });
  if (a && ANS.istAn()) zeigeAnsage(a);
  const neu = !platz(vorher) && platz(nachher);
  if (neu) banner(t('physio.platz'), 'ok', 5000);
  return neu;
}

/** Abend-Check-in: wie Mobility eine eigene kleine Datei ohne Zustand. Jede
 * Antwort ist eine neue Datei; am Tag zaehlt die mit dem juengsten `finished`. */
async function commitCheckin(log) {
  let path = `${S.LOG_DIR}/${log.date}-checkin.json`;
  let n = 2;
  while (await S.readFile(path)) path = `${S.LOG_DIR}/${log.date}-checkin-${n++}.json`;
  await S.writeFile(path, log, `Check-in am ${log.date}`);
  return path;
}

/** "Heute gemacht" in der Bibliothek. Einmal am Tag reicht fuers Zaehlen. */
async function trageMobilityEin(uebung, name) {
  if (!config) return;
  const heute = P.ymd(new Date());
  // Frisch lesen: an den Einheiten haengen die Aufnaeher, ein alter
  // Zwischenspeicher wuerde Gelenkig zu frueh oder zu spaet feiern.
  let vorher;
  try { vorher = await S.readAllLogs(); } catch { vorher = geladeneLogs(); }
  if (M.mobilityTage(vorher).includes(heute)) { alleLogs = vorher; aktualisiereMobility(); banner(t('mob.schon'), '', 3000); return; }
  const log = { date: heute, type: 'mobility', uebung, finished: new Date().toISOString() };
  const nachher = vorher.concat([log]);
  alleLogs = nachher;
  S.cacheLogs(nachher);
  state = P.applyLog(state, config, log);
  S.cache({ state });
  const neu = M.neueAufnaeher(vorher, nachher, config, waageFuerMerch(), new Date(),
    { fahrten: radFuerMerch(vorher), planFuer: planFuerDatum, soundchecks, zusammen });
  try { await commit(log); banner(t('mob.erledigt', { name }), 'ok'); }
  catch { S.queue(log); banner(t('msg.keinNetz'), '', 6000); }
  const monat = heute.slice(0, 7);
  const komplett = logs => { const m = M.monatsTour(logs, config, monat, { fahrten: radFuerMerch(logs) }); return !!(m && m.komplett); };
  const tour = komplett(nachher) && !komplett(vorher) ? bossName(monat) : null;
  if ((neu.length || tour) && ANS.istAn()) zeigeAnsage(ANS.ansage({ tour, aufnaeher: neu.map(patchName) }));
  aktualisiereMobility();
}

/* ============================ Nach 5x5 ============================
   Ein Lift, der zweimal ohne neues Hoch in den Deload musste, bekommt
   beim Start den Vorschlag fuer die naechste Stufe (program.js). Abgelehnt
   gilt fuer genau diesen Stand — nach einem weiteren Deload fragt die App
   wieder, denn das ist eine neue Lage.                                  */
const SCHEMA_KEY = 'setlist.schema.abgelehnt';
const schemaStand = v => `${v.stufe}|${v.deloads}|${v.bei}`;
function schemaAbgelehnt() {
  try { return JSON.parse(localStorage.getItem(SCHEMA_KEY) || '{}') || {}; } catch { return {}; }
}

function schemaVorschlaege() {
  if (!config || !state) return [];
  const nein = schemaAbgelehnt();
  return P.schemaVorschlaege(state, config).filter(v => nein[v.lift] !== schemaStand(v));
}

function startMitSchemaCheck() {
  const liste = schemaVorschlaege();
  if (!liste.length) return startSession();
  oeffneSchemaDialog(liste);
}

function oeffneSchemaDialog(liste) {
  const dlg = $('schema-dialog');
  const name = id => (config.lifts[id] || {}).name || id;
  $('schema-body').innerHTML = `
    ${liste.map(v => `<p class="pause-kopf">${escHtml(t('schema.kopf', { n: v.deloads, name: name(v.lift), kg: P.fmtWeight(v.bei) }))}</p>`).join('')}
    <div class="pause-liste">${liste.map(v => `
      <div class="kv"><span class="k">${escHtml(name(v.lift))}</span>
        <span class="v">${P.schemaText(v.von)} → <b>${P.schemaText(v.nach)}</b></span></div>`).join('')}</div>
    <p class="fine">${escHtml(t('schema.warum'))}</p>
    <p class="fine">${escHtml(t('schema.gewicht'))}</p>`;
  $('schema-ja').onclick = () => { dlg.close(); uebernehmeSchema(liste); };
  $('schema-nein').onclick = () => {
    dlg.close();
    const nein = schemaAbgelehnt();
    for (const v of liste) nein[v.lift] = schemaStand(v);
    localStorage.setItem(SCHEMA_KEY, JSON.stringify(nein));
    startSession();
  };
  dlg.showModal();
}

/** Wie bei der Pause: erst lokal, dann die Einheit, dann schreiben. */
async function uebernehmeSchema(liste) {
  const log = P.schemaAnpassung(Object.fromEntries(liste.map(v => [v.lift, v.stufe])), new Date());
  state = P.applyLog(state, config, log);
  S.cache({ state });
  startSession();
  await schreibeSchema(log, t('schema.uebernommen', { liste: schemaListe(log) }));
}

async function schreibeSchema(log, meldung) {
  try { await commitAnpassung(log); banner(meldung, 'ok'); }
  catch { S.queue(log); banner(t('msg.keinNetz'), '', 6000); }
}

/** "Strict Press 3×5 · Deadlift 1×3" */
const schemaListe = log => Object.entries(log.schema || {}).map(([id, n]) => {
  const sch = P.liftSchema(config, id, n);
  return `${(config.lifts[id] || {}).name || id}${sch ? ' ' + P.schemaText(sch) : ''}`;
}).join(' · ');

/** Zurueck auf die volle Stufe — aus der Tour, mit Rueckfrage. */
async function schemaZurueck(id) {
  const def = config.lifts[id], basis = P.liftSchema(config, id, 0);
  if (!def || !basis) return;
  if (!confirm(t('schema.zurueckFrage', { name: def.name, basis: P.schemaText(basis) }))) return;
  const log = P.schemaAnpassung({ [id]: 0 }, new Date());
  state = P.applyLog(state, config, log);
  S.cache({ state });
  renderPlateaus(geladeneLogs());
  renderHome();
  await schreibeSchema(log, t('schema.zurueckOk', { name: def.name, basis: P.schemaText(basis) }));
}

/** Auf dem Startbildschirm: damit die Karte beim Start keine Ueberraschung ist. */
/** In der Einheit: ein Lift auf dem Rueckweg sagt, dass er doppelt steigt. */
function rueckwegZeile(liftId) {
  const l = state.lifts[liftId], def = config.lifts[liftId];
  if (!l || !l.rueckweg || !def) return '';
  return `<p class="platten rueck">${escHtml(t('pause.rueckwegAktiv', {
    schritt: P.fmtWeight(def.increment * 2), normal: P.fmtWeight(def.increment),
    ziel: P.fmtWeight(l.rueckweg) }))}</p>`;
}

/* ---------- Zwischenstand (zwischenstand.js): ein Absturz soll die Einheit nicht kosten ----------
   Gesichert wird nur auf diesem Geraet, nach jedem Satz, Gewicht und Haken und beim Verbergen der Seite;
   weg ist er mit "Geschafft" und beim Verwerfen. */
function aktiveWu() { return [...document.querySelectorAll('#warmup .kv.check input')].map((c, i) => (c.checked ? i : -1)).filter(i => i >= 0); }
function sichereEinheit() { if (session && Array.isArray(session.lifts)) ZW.sichere(ZW.stand(session, { wu: aktiveWu() })); }
const sichereAlles = () => { sichereEinheit(); sichereKurs(); sichereMosh(); sichereCurls(); sichereUnplugged(); sichereMobkurs(); sichereJam(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) sichereAlles(); });
window.addEventListener('pagehide', sichereAlles);

/** Die Karten "Unfertige Einheit" oben auf Heute, solange ein gesicherter Stand da ist (Krafttraining, Kurs). */
function renderFortsetzen() {
  const box = $('fortsetzen');
  if (!box) return;
  const karten = [];
  const kraft = session ? { ok: false } : ZW.lade(new Date());
  if (kraft.ok) {
    const f = ZW.fortschritt(kraft.stand), zeit = new Date(kraft.stand.started).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
    karten.push({ id: 'kraft', text: t('zw.stand', { workout: kraft.stand.workout, fertig: f.fertig, gesamt: f.gesamt, zeit }),
      weiter: () => setzeEinheitFort(kraft.stand), weg: () => ZW.loesche() });
  }
  const kurs = $('view-kurs') && !$('view-kurs').hidden ? { ok: false } : ZW.ladeArt('kurs', new Date());
  if (kurs.ok) {
    const d = kurs.stand.daten;
    karten.push({ id: 'kurs', text: d.phase === 'ende' ? t('zw.kursEnde', { woche: d.woche, tag: d.tag }) : t('zw.kursStand', { woche: d.woche, tag: d.tag, schritt: Math.min(d.index + 1, d.schritte), gesamt: d.schritte }),
      weiter: () => setzeKursFort(kurs.stand.daten), weg: () => ZW.loescheArt('kurs') });
  }
  for (const [art, id, text, fort] of [['mosh', 'mosh', 'zw.moshStand', d => setzeMoshFort(d)], ['curls', 'curls', 'zw.curlsStand', d => setzeCurlsFort(d)]]) {
    const r = ZW.ladeArt(art, new Date());
    if (!r.ok) continue;
    const f = ZW.saetze(art, r.stand.daten);
    karten.push({ id, text: t(text, { fertig: f.fertig, gesamt: f.gesamt }), weiter: () => fort(r.stand.daten), weg: () => ZW.loescheArt(art) });
  }
  const un = ZW.ladeArt('unplugged', new Date());
  if (un.ok) karten.push({ id: 'unplugged', text: t('zw.unpluggedStand', { n: Math.min(un.stand.daten.index + 1, un.stand.daten.gesamt), gesamt: un.stand.daten.gesamt }),
    weiter: () => setzeUnpluggedFort(un.stand.daten), weg: () => ZW.loescheArt('unplugged') });
  const mkr = ZW.ladeArt('mobkurs', new Date());
  if (mkr.ok) karten.push({ id: 'mobkurs', text: t('zw.mobkursStand', { n: Math.min(mkr.stand.daten.index + 1, mkr.stand.daten.gesamt), gesamt: mkr.stand.daten.gesamt }),
    weiter: () => setzeMobkursFort(mkr.stand.daten), weg: () => ZW.loescheArt('mobkurs') });
  const jam = ZW.ladeArt('jam', new Date());
  if (jam.ok) karten.push({ id: 'jam', text: t('zw.jamStand', { zeit: `${Math.floor(jam.stand.daten.sek / 60)}:${String(jam.stand.daten.sek % 60).padStart(2, '0')}` }),
    weiter: () => setzeJamFort(jam.stand.daten), weg: () => ZW.loescheArt('jam') });
  box.innerHTML = karten.map(k => `<div class="card fortsetzen" data-zw="${k.id}"><div class="kicker">${escHtml(t('zw.titel'))}</div>
    <p>${escHtml(k.text)}</p>
    <div class="actions"><button type="button" class="btn small" data-zw-weiter="${k.id}">${escHtml(t('zw.fortsetzen'))}</button>
      <button type="button" class="btn ghost small" data-zw-weg="${k.id}">${escHtml(t('zw.verwerfen'))}</button></div></div>`).join('');
  for (const k of karten) {
    box.querySelector(`[data-zw-weiter="${k.id}"]`).onclick = k.weiter;
    box.querySelector(`[data-zw-weg="${k.id}"]`).onclick = () => { if (confirm(t('zw.weg'))) { k.weg(); renderFortsetzen(); } };
  }
}

/** Eine gesicherte Einheit wieder aufnehmen: neu planen, dann die gesicherten Eingaben darauflegen. */
function setzeEinheitFort(s) {
  const plan = P.planWorkout(state, config, s.workout);
  if (!ZW.passtZu(s, plan.lifts)) { ZW.loesche(); renderFortsetzen(); banner(t('zw.passtNicht'), 'err', 6000); return; }
  workoutOverride = s.workout;
  startSession();
  ZW.uebernehme(s, session);
  const haken = [...$('warmup').querySelectorAll('.kv.check input')];
  s.wu.forEach(i => { if (haken[i]) { haken[i].checked = true; haken[i].closest('.kv').classList.add('erledigt'); } });
  if (haken.length && haken.every(c => c.checked)) haken[0].closest('details').open = false;
  const zg = $('zugabe-gespielt'); if (zg) zg.checked = !!session.zugabe;
  const mg = $('mobility-gemacht'); if (mg) mg.checked = !!session.mobility;
  renderHilfs();
  renderSession();
  sichereEinheit();
  const f = ZW.fortschritt(s);
  banner(t('zw.fortgesetzt', { fertig: f.fertig, gesamt: f.gesamt }), 'ok', 3000);
}

/** Der Kurs wird nach Schritt gesichert (zwischenstand.js, Art 'kurs'): in der Einheit und auf dem Bewertungsbildschirm. */
function sichereKurs() {
  if (!kuEinheit) return;
  const lauf = !$('ku-lauf').hidden, ende = !$('ku-ende').hidden;
  if (!lauf && !ende) return;
  ZW.sichereArt('kurs', { phase: ende ? 'ende' : 'lauf', woche: kuEinheit.woche, tag: kuEinheit.tag, index: kuIndex, schritte: kuAblauf.length,
    gesamt: kuGesamt, kugeln: kuKugeln, radWahl: kuRadWahl, geschafft: kuGeschafft, bew: kuBew });
}

/** Einen gesicherten Kurs wieder aufnehmen: Einheit neu bestimmen, Kugeln und Zeit zurueck, am Schritt weiter (er beginnt von vorn). */
function setzeKursFort(d) {
  kuStopp();
  kuRadWahl = d.radWahl;
  kuPlanNeu();
  const gleich = kuEinheit && kuEinheit.woche === d.woche && kuEinheit.tag === d.tag;
  if (gleich) kuAblauf = KU.ablauf(kuEinheit, { kugeln: d.kugeln });
  if (!gleich || !kuAblauf.length) { kuEinheit = null; ZW.loescheArt('kurs'); renderFortsetzen(); banner(t('zw.passtNicht'), 'err', 6000); return; }
  kuKugeln = { ...d.kugeln };
  kuGesamt = d.gesamt;
  kuGeschafft = d.geschafft;
  kuPausiert = false;
  renderKurs();
  show('kurs');
  if (d.phase === 'ende') {
    kuIndex = kuAblauf.length;
    kuEnde(d.bew);
  } else {
    kuIndex = Math.min(d.index, kuAblauf.length - 1);
    $('ku-plan').hidden = true;
    $('ku-lauf').hidden = false;
    $('ku-ende').hidden = true;
    kuZeigeSchritt();
  }
  banner(t('zw.kursFortgesetzt'), 'ok', 3000);
}

/** Mosh Pit und Curls: gesichert wird, sobald ein Satz abgehakt ist (zwischenstand.js, Arten 'mosh' und 'curls'). */
function sichereMosh() {
  if (!mpEinheit || $('view-mosh').hidden || !Object.values(mpWerte).some(w => w.erledigt.some(Boolean))) return;
  ZW.sichereArt('mosh', { saetze: mpEinheit.saetze, gesamt: mpGesamt, werte: mpWerte });
}

function setzeMoshFort(d) {
  mpStopp();
  mpEinheit = MP.naechste(geladeneLogs());
  const ids = mpEinheit.lifts.map(l => l.id);
  const passt = mpEinheit.saetze === d.saetze && ids.length === Object.keys(d.werte).length && ids.every(id => d.werte[id]);
  if (!passt) { mpEinheit = null; ZW.loescheArt('mosh'); renderFortsetzen(); banner(t('zw.passtNicht'), 'err', 6000); return; }
  mpWerte = {};
  for (const id of ids) mpWerte[id] = { kg: d.werte[id].kg, reps: d.werte[id].reps, erledigt: [...d.werte[id].erledigt] };
  mpGesamt = d.gesamt;
  renderMosh();
  show('mosh');
  mpUhr();
  banner(t('zw.moshFortgesetzt'), 'ok', 3000);
}

function sichereCurls() {
  if (!cuEinheit || $('view-curls').hidden || !Object.values(cuWerte).some(w => w.some(Boolean))) return;
  ZW.sichereArt('curls', { gesamt: cuGesamt, tracks: cuWerte });
}

function setzeCurlsFort(d) {
  cuStopp();
  cuEinheit = CU.einheit(gymGeraete());
  const ids = cuEinheit.tracks.map(tr => tr.id);
  const passt = ids.length === Object.keys(d.tracks).length && cuEinheit.tracks.every(tr => d.tracks[tr.id] && d.tracks[tr.id].length === tr.saetze);
  if (!passt) { cuEinheit = null; ZW.loescheArt('curls'); renderFortsetzen(); banner(t('zw.passtNicht'), 'err', 6000); return; }
  cuWerte = {};
  for (const id of ids) cuWerte[id] = [...d.tracks[id]];
  cuGesamt = d.gesamt;
  renderCurls();
  show('curls');
  cuUhr();
  banner(t('zw.curlsFortgesetzt'), 'ok', 3000);
}

/** Unplugged, Mobility-Kurs und Jam: der Plan faellt aus Seed (und Datum bzw. Laenge), gesichert ist nur die Stelle. */
function sichereUnplugged() {
  if (!upSession || !upAblauf.length || $('up-lauf').hidden) return;
  ZW.sichereArt('unplugged', { seed: upSession.seed >>> 0, minuten: upMinuten(), leise: upLeise(), index: Math.min(upIndex, upAblauf.length), gesamt: upAblauf.length });
}

function setzeUnpluggedFort(d) {
  upStopp();
  upSeed = d.seed;
  const session = UP.baueSession({ minuten: d.minuten, seed: d.seed, leise: d.leise, config });
  const ablauf = UP.ablauf(session);
  if (!UP.LAENGEN.some(l => l.minuten === d.minuten) || ablauf.length !== d.gesamt || d.index >= ablauf.length) {
    ZW.loescheArt('unplugged'); renderFortsetzen(); banner(t('zw.passtNicht'), 'err', 6000); return;
  }
  localStorage.setItem(UP_LAENGE_KEY, String(d.minuten));
  localStorage.setItem(UP_LEISE_KEY, d.leise ? '1' : '0');
  upSession = session;
  upAblauf = ablauf;
  upIndex = d.index;
  renderUnplugged();
  show('unplugged');
  $('up-pause').textContent = t('up.pausieren');
  $('up-plan').hidden = true;
  $('up-lauf').hidden = false;
  upZeigeAbschnitt();
  upTicke();
  banner(t('zw.unpluggedFortgesetzt'), 'ok', 3000);
}

function sichereMobkurs() {
  if (!mkKurs || !mkAblauf.length || !mkDatum || $('mk-lauf').hidden) return;
  ZW.sichereArt('mobkurs', { seed: mkSeed >>> 0, datum: mkDatum, index: Math.min(mkIndex, mkAblauf.length), gesamt: mkAblauf.length });
}

function setzeMobkursFort(d) {
  mkStopp();
  const kurs = MK.baueKurs({ uebungen: VL.ohneGesperrte(MOBILITY, config), datum: d.datum, seed: d.seed });
  const ablauf = MK.ablauf(kurs);
  if (!kurs.teile.length || ablauf.length !== d.gesamt || d.index >= ablauf.length) {
    ZW.loescheArt('mobkurs'); renderFortsetzen(); banner(t('zw.passtNicht'), 'err', 6000); return;
  }
  mkSeed = d.seed;
  mkDatum = d.datum;
  mkKurs = kurs;
  mkAblauf = ablauf;
  mkIndex = d.index;
  renderMobKurs();
  show('mobkurs');
  $('mk-pause').textContent = t('up.pausieren');
  $('mk-plan').hidden = true;
  $('mk-lauf').hidden = false;
  mkZeigeAbschnitt();
  mkTicke();
  banner(t('zw.mobkursFortgesetzt'), 'ok', 3000);
}

function sichereJam() {
  if (!wod || $('view-wod').hidden || swSek < 1) return;
  ZW.sichereArt('jam', { seed: wodSeed >>> 0, teile: wod.teile.map(x => x.id), sek: swSek, zweier: jamZweier ? { ...jamZweier } : null });
}

function setzeJamFort(d) {
  const neu = WOD.generateWod(state, d.seed, config, gymGeraete());
  const ids = neu.teile.map(x => x.id);
  if (ids.length !== d.teile.length || !ids.every((id, i) => id === d.teile[i])) {
    ZW.loescheArt('jam'); renderFortsetzen(); banner(t('zw.passtNicht'), 'err', 6000); return;
  }
  starteWod(d.seed);
  swSek = d.sek;
  $('sw-time').textContent = `${Math.floor(swSek / 60)}:${String(swSek % 60).padStart(2, '0')}`;
  $('stopwatch').hidden = false;
  $('wod-finish').disabled = false;
  jamZweier = d.zweier ? { ...d.zweier } : null;
  stopUhr();
  renderZweier();
  sichereJam();
  banner(t('zw.jamFortgesetzt'), 'ok', 4000);
}

function startSession() {
  const plan = P.planWorkout(state, config, workoutOverride || state.next);
  const d = C.directive(mitPhysio(), config, new Date(), letzterLog, stimme, erholung, radFuerMerch());
  session = {
    date: P.ymd(new Date()), started: new Date().toISOString(),
    workout: plan.workout,
    angesagt: d.intensitaet.label,  // fuer den Abgleich mit dem gefuehlten Aufwand danach
    // planWeight bleibt stehen, damit sichtbar wird, was abweicht.
    lifts: plan.lifts.map(l => ({ ...l, planWeight: l.weight, done: [] }))
  };
  $('session-title').textContent = `WORKOUT ${plan.workout}`;
  combo = 0; gegnerVorher = null;

  $('session-intent').innerHTML = `
    <div class="directive"><span class="tone ${d.intensitaet.stufe}">${escHtml(tonWort(d.intensitaet.label))}</span>
    <p class="txt">${d.intensitaet.text}</p>${stoerungsZeile()}</div>`;
  renderZusammen();

  const skill = C.tagesAuswahl(VL.ohneGesperrte(SKILL, config), new Date(), 'skill');
  const mobility = C.mobilityDran(state) ? C.tagesAuswahl(VL.ohneGesperrte(MOBILITY, config), new Date(), 'mob') : null;
  // Der Rumpfblock haengt am Kreuzheben, nicht am Buchstaben des Workouts.
  // Waere er an 'B' festgemacht, wuerde er falsch stehen, sobald jemand die
  // Workouts anders zusammenstellt — und die Einheiten sind konfigurierbar.
  const rumpf = plan.lifts.some(l => (l.slot || l.lift) === 'deadlift') ? (WARMUP.rumpf || []) : [];
  const wuZeilen = PS.warmupZeilen(WARMUP.allgemein, config, t('ses.einstiegDetail'), escHtml)
    .concat(WARMUP[plan.workout] || [], rumpf, verletzungsWarmup());
  wuStopp();
  const wuSek = wuZeilen[0] && wuZeilen[0].sek;
  $('warmup').innerHTML = `
    <details class="info" open><summary>${t('ses.soundcheck')}</summary>
      <div class="body">
        ${wuSek ? `<div class="wu-timer" role="group" aria-label="${t('ses.wuTimer')}">
          <span class="t" id="wu-zeit" role="timer">${wuAnzeige(wuSek)}</span>
          <button type="button" id="wu-start">${t('ses.wuStart')}</button>
          <button type="button" id="wu-neu" hidden>${t('ses.wuNeu')}</button>
        </div>` : ''}
        ${wuZeilen.map((w, i) =>
          `<label class="kv check${w.sek && i > 0 ? ' halt' : ''}"><input type="checkbox" data-w="${i}">
            <span class="k">${w.t}</span><span class="v"><b>${w.was}</b> — ${w.detail}</span>${w.sek && i > 0
              ? `<button type="button" class="wu-halt" data-sek="${w.sek}">${t('ses.wuHalt', { n: w.sek })}</button>` : ''}</label>`).join('')}
      </div>
    </details>
    <details class="info"><summary>${t('ses.waermsaetze')}</summary>
      <div class="body" id="waermsaetze-body">${waermsaetzeHtml(plan.lifts)}      </div>
    </details>
    <details class="info"><summary>${t('ses.technik', { name: skill.name })}</summary>
      <div class="body">
        <p class="tagline"><b>${skill.name}</b> · ${skill.dosis}</p>
        <p>${skill.warum}</p>
        <p style="color:var(--dim)">${t('ses.technikHinweis')}</p>
      </div>
    </details>
    ${mobility ? `<details class="info"><summary>${t('ses.mobility', { name: mobility.name })}</summary>
      <div class="body">
        <p class="tagline"><b>${mobility.name}</b> · ${mobility.dosis}</p>
        <p>${mobility.warum}</p>
        <label class="zugabe-check"><input type="checkbox" id="mobility-gemacht"> ${t('mob.gemacht')}</label>
      </div>
    </details>` : ''}`;
  session.mobility = null;
  if (mobility) $('mobility-gemacht').onchange = e => { if (session) session.mobility = e.target.checked ? mobility.id : null; sichereEinheit(); };
  $('warmup').querySelectorAll('.kv.check input').forEach(cb => {
    cb.onchange = () => {
      cb.closest('.kv').classList.toggle('erledigt', cb.checked);
      // Alles abgehakt: der Soundcheck klappt zu, damit der erste Satz nach oben rutscht.
      const alle = [...$('warmup').querySelectorAll('.kv.check input')];
      if (alle.every(c => c.checked)) cb.closest('details').open = false;
      sichereEinheit();
    };
  });
  if (wuSek) wuBinde(wuSek);
  wuHaltBinde();

  const fin = C.tagesAuswahl(VL.ohneGesperrte(FINISHER, config), new Date(), 'fin');
  session.fin = { id: fin.id, name: fin.name };
  $('finisher').innerHTML = `
    <details class="info"><summary>${t('ses.encore', { name: fin.name })}</summary>
      <div class="body">
        <p class="tagline"><b>${fin.name}</b> · ${fin.dosis}</p>
        <p>${fin.warum}</p>
        <p style="color:var(--dim)">${t('ses.encoreHinweis')}</p>
        <label class="zugabe-check"><input type="checkbox" id="zugabe-gespielt"> ${t('ses.zugabeGespielt')}</label>
      </div>
    </details>`;
  $('zugabe-gespielt').onchange = e => { if (session) session.zugabe = e.target.checked; sichereEinheit(); };

  session.hilfs = [];
  $('hilfs').innerHTML = '';
  renderHilfs();
  // "Letztes Mal" braucht die Einheiten. Ohne Zwischenspeicher (frisch
  // eingerichtet, Tour nie geoeffnet) im Hintergrund nachladen — die
  // Einheit wartet nicht darauf.
  if (!geladeneLogs().length) {
    S.readAllLogs().then(logs => { alleLogs = logs; S.cacheLogs(logs); if (session) renderHilfs(); }).catch(() => {});
  }
  renderSession();
  show('session');
  sichereEinheit();
}

/* ======================= Aftershow: Hilfsuebungen =======================
   Nach dem Hauptprogramm mitgeschrieben, ohne Steigerung (hilfs.js).
   Uebung antippen, je Satz die Wiederholungen ueber den Picker; ein
   getippter Satz verschwindet beim Antippen wieder.                    */
function renderHilfs() {
  const box = $('hilfs');
  if (!box || !session) return;
  const vorher = box.querySelector('details');
  const offen = vorher ? vorher.open : false;
  const logs = geladeneLogs();
  const name = id => t(`hilfs.${id}`);
  box.innerHTML = `
    <details class="info"${offen || session.hilfs.length ? ' open' : ''}><summary>${escHtml(t('hilfs.h'))}</summary>
      <div class="body">
        <p class="fine">${escHtml(t('hilfs.hinweis'))}</p>
        <div class="chips hilfs-wahl">${HL.auswahl(config).map(h => {
          const an = session.hilfs.some(x => x.id === h.id);
          return `<button type="button" data-h="${h.id}" class="${an ? 'an' : ''}" aria-pressed="${an}">${escHtml(name(h.id))}</button>`;
        }).join('')}</div>
        ${session.hilfs.map(x => {
          const letzt = HL.letztesMal(logs, x.id);
          return `<div class="hilfs-zeile" data-h="${x.id}">
            <div class="hz-kopf"><span class="ln">${escHtml(name(x.id))}</span>${letzt
              ? `<span class="hz-letzt">${escHtml(t('hilfs.letztes', { reps: HL.repsText(letzt.reps) }))}</span>` : ''}</div>
            <div class="sets">${x.reps.map((r, i) =>
              `<button type="button" class="set done" data-i="${i}" aria-label="${escHtml(t('hilfs.entfernen', { n: i + 1 }))}">${r}</button>`).join('')}
              <button type="button" class="set hz-plus">${escHtml(t('hilfs.satz'))}</button></div>
          </div>`;
        }).join('')}
      </div>
    </details>`;
  box.querySelectorAll('.hilfs-wahl button').forEach(b => {
    b.onclick = () => {
      const i = session.hilfs.findIndex(x => x.id === b.dataset.h);
      if (i < 0) session.hilfs.push({ id: b.dataset.h, reps: [] });
      // Mit erfassten Saetzen nur nach Rueckfrage — ein Fehltipp soll
      // keine Arbeit wegwerfen.
      else if (!session.hilfs[i].reps.length
        || confirm(t('hilfs.weg', { name: t(`hilfs.${b.dataset.h}`), n: session.hilfs[i].reps.length }))) session.hilfs.splice(i, 1);
      renderHilfs();
    };
  });
  box.querySelectorAll('.hilfs-zeile').forEach(z => {
    const eintrag = session.hilfs.find(x => x.id === z.dataset.h);
    z.querySelectorAll('.set.done').forEach(b => {
      b.onclick = () => { eintrag.reps.splice(+b.dataset.i, 1); renderHilfs(); };
    });
    z.querySelector('.hz-plus').onclick = () => hilfsPicker(eintrag, HL.letztesMal(logs, eintrag.id));
  });
  sichereEinheit();
}

function hilfsPicker(eintrag, letzt) {
  const dlg = $('picker');
  const n = eintrag.reps.length;
  // Hervorgehoben: was beim letzten Mal in diesem Satz ging, sonst der
  // vorige Satz von heute.
  const anhalt = (letzt && letzt.reps[n]) || eintrag.reps[n - 1] || null;
  $('picker-title').textContent = t('hilfs.picker', { name: t(`hilfs.${eintrag.id}`), n: n + 1 });
  $('picker-opts').innerHTML = Array.from({ length: 30 }, (_, i) => i + 1).map(r =>
    `<button data-n="${r}" class="${r === anhalt ? 'ziel' : ''}">${r}</button>`).join('');
  $('picker-opts').querySelectorAll('button').forEach(b => {
    b.onclick = () => {
      dlg.close();
      eintrag.reps.push(+b.dataset.n);
      renderHilfs();
      startRest(config.rest.normal);
    };
  });
  dlg.showModal();
}

/**
 * Was gegen einen wiederkehrenden Fehlversuch hilft.
 *
 * Erscheint erst, wenn tatsächlich etwas offen ist: `fails` zählt, wie oft
 * eine Übung zuletzt nicht durchging. Vorher wäre es ungefragter Rat, und
 * die Einheit hat schon genug Text. Bisher führte ein Fehlversuch nur
 * irgendwann zum Deload — was man dagegen TUN kann, stand nirgends.
 */
function korrekturHtml(info, zustand) {
  const k = info && info.korrektur;
  if (!k || !zustand || !zustand.fails) return '';
  const q = k.quelle && QUELLEN[k.quelle];
  return `<div class="korrektur">
      <p class="kh">${t('ses.korrektur', { n: zustand.fails })}</p>
      <p class="kw">${escHtml(k.wenn)} ${escHtml(k.warum)}</p>
      ${k.sofort ? `<p class="ks"><b>${t('ses.sofort')}</b> ${escHtml(k.sofort)}</p>` : ''}
      <p class="kn">${t('ses.naechstesMal')}</p>
      ${k.uebungen.map(u =>
        `<div class="kv"><span class="k">${escHtml(u.dosis)}</span><span class="v">${escHtml(u.name)}</span></div>`).join('')}
      ${q ? `<p class="fine" title="${escHtml(q.lang)}">${t('bib.quelle')} ${escHtml(q.kurz)}</p>` : ''}
    </div>`;
}

/** Die Aufwaermsaetze mit Scheiben am gewaehlten Ort — neu zeichenbar, wenn der Ort wechselt. */
function waermsaetzeHtml(alle) {
  const lifts = alle.filter(l => !l.art);
  if (!lifts.length) return `<p style="color:var(--dim)">${t('ses.keineWarmup')}</p>`;
  return `${lifts.map(l => `
    <p class="tagline" style="margin:12px 0 4px"><b>${escHtml(l.name)}</b> → ${P.fmtWeight(l.weight)}</p>
    ${P.waermsaetze(l.weight, ladeConfig()).map(w => {
      const pt = P.plattenText(w.weight, ladeConfig());
      const ptAlt = P.plattenGaengigText(w.weight, ladeConfig());
      return `<div class="kv">
        <span class="k">${w.saetze > 1 ? w.saetze + '×' : ''}${t('ses.wdh', { n: w.reps })}</span>
        <span class="v"><b>${P.fmtWeight(w.weight)}</b>${pt ? ` — ${pt}` : ''}${
          ptAlt ? `<span style="color:var(--dim)"> · ${t('ses.plattenOder')} ${ptAlt}</span>` : ''}</span></div>`;
    }).join('')}`).join('')}
  <p style="color:var(--dim);margin-top:12px">${t('ses.scheibenHinweis', { kg: kgFmt(ladeConfig().bar) })}</p>`;
}

/** Eine Zeile zum Progressionsmodell der Uebung, nur wenn es vom Normalfall abweicht. */
function progHinweis(l) {
  const def = config.lifts[l.lift] || {}, z = state.lifts[l.lift] || {};
  const zeilen = [];
  if (l.repsMax) zeilen.push(t('ses.progDoppelt', { min: l.reps, max: l.repsMax }));
  if (def.progression === 'amrap') zeilen.push(t('ses.progAmrap', { n: def.amrapGross || P.AMRAP_GROSS }));
  if (def.halten > 1) zeilen.push(t('ses.progHalten', { n: Math.max(1, def.halten - (z.gehalten || 0)) }));
  return zeilen.map(x => `<p class="cue">${escHtml(x)}</p>`).join('');
}

function renderSession() {
  $('session-body').innerHTML = session.lifts.map((l, li) => {
    const i = LIFT_INFO[l.lift] || {};
    return `<div class="lift">
      <div class="bar-head"><span class="ln">${escHtml(i.tag || l.name)}</span>
        <span class="wadj">
          <button data-w="${li}" data-d="-1" aria-label="${t('ses.leichter')}">−</button>
          <span class="lw">${P.fmtWeight(l.weight)}${l.art === 'hantel' ? escHtml(t('ses.jeHand')) : ''}</span>
          <button data-w="${li}" data-d="1" aria-label="${t('ses.schwerer')}">+</button>
        </span></div>
      ${l.art ? '' : plattenZeile(l.weight)}
      ${rueckwegZeile(l.lift)}
      ${progHinweis(l)}
      ${l.weight !== l.planWeight
        ? `<p class="cue geaendert">${t('ses.angepasst', { kg: P.fmtWeight(l.planWeight) })}</p>`
        : (i.kadenz ? `<p class="cue">${i.kadenz}</p>` : '')}
      <div class="sets">
        ${Array.from({ length: l.sets }, (_, si) => {
          const r = l.done[si];
          const ziel = l.repsMax || l.reps;
          const cls = r === undefined ? '' : (r > ziel ? 'done plus' : r >= ziel ? 'done' : r >= l.reps && l.repsMax ? 'done' : 'partial');
          return `<button class="set ${cls}" data-l="${li}" data-s="${si}">${r === undefined ? ziel : r}</button>`;
        }).join('')}
      </div>
      <details class="info"><summary>${t('ses.warum', { name: escHtml(l.name) })}</summary>
        <div class="body">
          <p>${i.warum || ''}</p>
          <div class="kv"><span class="k">${t('ses.cue')}</span><span class="v">${i.cue || ''}</span></div>
          ${i.standard ? `<div class="kv"><span class="k">${t('ses.standard')}</span><span class="v">${i.standard}</span></div>` : ''}
          <div class="kv"><span class="k">${t('ses.fehler')}</span><span class="v">${i.fehler || ''}</span></div>
          ${i.oly ? `<div class="kv"><span class="k">OLY</span><span class="v">${i.oly}</span></div>` : ''}
          ${korrekturHtml(i, state.lifts[l.lift])}
        </div>
      </details>
    </div>`;
  }).join('') + `<p class="fine">${t('ses.tippHinweis', { n: session.lifts[0].reps })}</p>`;

  $('session-body').querySelectorAll('.set').forEach(bindSet);
  $('session-body').querySelectorAll('.wadj button').forEach(b => {
    b.onclick = () => aendereGewicht(+b.dataset.w, +b.dataset.d);
  });
  $('finish').disabled = !session.lifts.every(l => P.saetzeVollstaendig(l.done, l.sets));
  renderGegner();
}

function bindSet(btn) {
  const li = +btn.dataset.l, si = +btn.dataset.s;
  let held = false, t = null;
  btn.addEventListener('pointerdown', () => { held = false; t = setTimeout(() => { held = true; openPicker(li, si); }, 450); });
  btn.addEventListener('pointerup', e => {
    clearTimeout(t);
    if (held) return e.preventDefault();
    const l = session.lifts[li];
    recordSet(li, si, l.done[si] === undefined ? (l.repsMax || l.reps) : undefined);
  });
  btn.addEventListener('pointerleave', () => clearTimeout(t));
  btn.addEventListener('contextmenu', e => e.preventDefault());
}

function recordSet(li, si, reps) {
  const l = session.lifts[li];
  const offenIdx = [...$('session-body').querySelectorAll('details.info')].map(d => d.open);
  if (reps === undefined) { delete l.done[si]; combo = 0; }
  else {
    l.done[si] = reps;
    combo = LF.comboNach(combo, reps, l.reps);
    // Nach dem letzten Satz der ganzen Einheit gibt es nichts mehr, wofuer
    // man pausieren wuerde — der Timer lief bisher trotzdem einfach weiter.
    const fertig = session.lifts.every(x => P.saetzeVollstaendig(x.done, x.sets));
    if (fertig) stopRest();
    else startRest(reps >= l.reps ? config.rest.normal : config.rest.afterFail,
      LF.lage({ reps, ziel: l.reps, offen: LF.gegnerStand(session.lifts).hp }));
  }
  renderSession();
  // Aufgeklappte Erklaerungen ueberleben das Neuzeichnen.
  $('session-body').querySelectorAll('details.info').forEach((d, i) => d.open = !!offenIdx[i]);
  sichereEinheit();
}

function openPicker(li, si) {
  const l = session.lifts[li], dlg = $('picker');
  // Bewusst ueber das Ziel hinaus: manchmal geht mehr, und ein Satz mit acht
  // Wiederholungen ist eine Information, die man nicht wegwerfen sollte —
  // das geschaetzte Maximum lebt davon.
  const max = config.repMax || 12;
  $('picker-title').textContent = t('ses.picker', { name: l.name, n: si + 1, ziel: l.reps });
  $('picker-opts').innerHTML = Array.from({ length: max + 1 }, (_, n) =>
    `<button data-n="${n}" class="${n === l.reps ? 'ziel' : n > l.reps ? 'mehr' : ''}">${n}</button>`).join('');
  $('picker-opts').querySelectorAll('button').forEach(b => {
    b.onclick = () => { dlg.close(); recordSet(li, si, +b.dataset.n); };
  });
  dlg.showModal();
}

/**
 * Kurzer Ton per Web Audio — keine Audiodatei noetig, aber der Kontext
 * darf laut iOS erst nach einer Nutzergeste starten. Session- und WOD-
 * Start sind selbst schon Nutzergesten, deshalb reicht das lazy Anlegen
 * hier; ein eigener "Sound freischalten"-Tap waere unnoetige Reibung.
 * Respektiert den Stumm-Schalter (anders als die Vibration) — beide
 * zusammen decken beides ab.
 */
let audioCtx = null;
/** Backstage: spielt die Kurs-Signale nacheinander und zeigt den Zustand des Audio-Kontexts. */
function tonTest() {
  const st = $('ton-status');
  const bericht = (nach) => {
    const z = audioCtx ? audioCtx.state : '–';
    const sitz = (navigator.audioSession && navigator.audioSession.type) || '–';
    st.textContent = t('tontest.status', { vor: nach, jetzt: z, sitz, vib: navigator.vibrate ? 'ja' : 'nein' });
  };
  const vor = audioCtx ? audioCtx.state : 'neu';
  const folge = ['satz', 'takt', 'pause', 'umbau'].map(k => SG.signal({ art: k, nr: 1, grund: 'satz' }));
  folge.forEach((sg, i) => setTimeout(() => { if (navigator.vibrate) navigator.vibrate(sg.vib); toene(sg.ton, 140); }, i * 900));
  setTimeout(() => bericht(vor), 400);
}

function toene(frequenzen, dauerMs = 160, laut = 0.2) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const ctx = audioCtx;
    const spiele = () => frequenzen.forEach((freq, i) => {
      const start = ctx.currentTime + i * (dauerMs / 1000);
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = freq;
      gain.gain.setValueAtTime(laut, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dauerMs / 1000);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start); osc.stop(start + dauerMs / 1000);
    });
    // iOS meldet bei Fremdwiedergabe 'interrupted' statt 'suspended' und steht erst nach resume() still
    // auf 'running': Toene erst dann planen, sonst laufen sie auf einer Uhr, die nicht tickt.
    if (ctx.state === 'running') spiele();
    else ctx.resume().then(spiele, () => { /* kein Ton, Vibration bleibt */ });
  } catch { /* Web Audio nicht verfuegbar — Vibration bleibt */ }
}

/**
 * Zu zweit ist die Pause der Satz der anderen Person: erst "Max ist dran",
 * mit dem Knopf "Fertig" geht es weiter, und laeuft die Zeit ab, steht
 * "Du bist dran". Nichts davon wird gespeichert — es ist nur Beschriftung.
 */
function restBeschriftung(bereit) {
  const lbl = $('rest').querySelector('.lbl'), skip = $('rest-skip');
  const partner = session ? ZU.partnerHeute(zusammen, session.date) : null;
  if (!partner && !(session && ZU.amTag(zusammen, session.date).length)) {
    lbl.textContent = t('ses.pause'); skip.textContent = t('ses.weiter');
    return;
  }
  const name = ZU.kurz(partner || t('zu.partnerOhneName'), 8).toLocaleUpperCase(locale());
  lbl.textContent = bereit ? t('zu.duDran') : t('zu.istDran', { name });
  skip.textContent = bereit ? t('ses.weiter') : t('zu.fertig');
}

function startRest(seconds, wo = 'allg') {
  restLeft = seconds;
  $('rest').hidden = false;
  $('rest-time').textContent = restLeft;
  restBeschriftung(false);
  lagerZeigen(wo);
  clearInterval(restTimer);
  restTimer = setInterval(() => {
    restLeft--;
    $('rest-time').textContent = restLeft > 0 ? restLeft : t('ses.los');
    if (restLeft <= 0) {
      restBeschriftung(true);
      clearInterval(restTimer);
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      toene([880]);
      setTimeout(stopRest, 2500);
    }
  }, 1000);
}
const stopRest = () => { clearInterval(restTimer); $('rest').hidden = true; lagerVerbergen(); riffBeenden(); slBeenden(); if ($('spiel-wahl').open) $('spiel-wahl').close(); };

/* ---------- Riff nachspielen (riffspiel.js): Minispiel in der Satzpause und am Merch-Stand ----------
   Die Rechnung steht in riffspiel.js; hier nur Anzeige, Ton und Takt der Vorfuehrung.
   Der Bestwert gehoert dem Geraet und geht nie in den Log oder den Abgleich. */
const RIFF_BEST = 'setlist.riff.best';
let riff = null;   // { stand, timer, hoeren }
// Der Ton gehoert dem Geraet; ohne Ton laeuft das Spiel allein ueber das Aufleuchten.
const RIFF_TON = 'setlist.riff.ton';
function riffTonAn() { try { return localStorage.getItem(RIFF_TON) !== '0'; } catch { return true; } }
function riffTonZeigen() {
  const an = riffTonAn(), b = $('riff-ton');
  b.setAttribute('aria-pressed', String(an));
  b.textContent = t(an ? 'riff.tonAn' : 'riff.tonAus');
}
// Der eine AudioContext (audioCtx) traegt auch das Spiel; die Gitarrenkette entsteht einmal je Kontext.
let riffKette = null, riffKlingtBis = 0;
function riffAc() {
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  if (!riffKette || riffKette.ac !== audioCtx) riffKette = { ac: audioCtx, st: GK.stimme(audioCtx) };
  return audioCtx;
}
/** Spielt f(ac, kette), sobald der Kontext laeuft (iOS meldet nach Unterbrechungen 'interrupted'). */
function riffSpiele(f) {
  if (!riffTonAn()) return;
  const ac = riffAc();
  if (!ac) return;
  const los = () => f(ac, riffKette.st);
  if (ac.state === 'running') los(); else ac.resume().then(los, () => { /* kein Ton, das Aufleuchten bleibt */ });
}
function riffKlang(s, ms) { riffSpiele((ac, st) => GK.note(ac, st, RS.FREQUENZEN[s], ms / 1000)); }
function riffBest() { try { return Number(localStorage.getItem(RIFF_BEST)) || 0; } catch { return 0; } }
function riffAnzeige() {
  $('riff-laenge').textContent = t('riff.laenge', { n: riff ? riff.stand.geschafft : 0 });
  $('riff-best').textContent = t('riff.best', { n: riffBest() });
}
const riffTasten = () => [...$('riff-dialog').querySelectorAll('.riff-saite')];
function riffLeuchten(i, an) { riffTasten()[i].classList.toggle('an', an); }
/** Fortschritt als Punkte: so viele Punkte wie die Folge lang ist, `fertig` davon hell. */
function riffPunkte(fertig) {
  if (!riff) return;
  $('riff-punkte').hidden = false; $('riff-ok').hidden = true; $('riff-x').hidden = true;
  $('riff-punkte').innerHTML = riff.stand.folge.map((_, i) => `<i class="riff-pt${i < fertig ? ' an' : ''}"></i>`).join('');
}
/** Statt der Punkte ein Zeichen: 'ok' nach der Folge, 'x' nach dem Fehler. */
function riffZeichen(art) {
  $('riff-punkte').hidden = true; $('riff-ok').hidden = art !== 'ok'; $('riff-x').hidden = art !== 'x';
}
const riffOkKlang = () => riffSpiele((ac, st) => { GK.note(ac, st, 164.81, 0.14); GK.note(ac, st, 246.94, 0.32, ac.currentTime + 0.14); });
const riffPatzerKlang = () => riffSpiele((ac, st) => GK.note(ac, st, 82.41, 0.5));
const RIFF_PAUSE_MS = 1400;   // nach einer geschafften Folge stehen bleiben, bevor die naechste vorgespielt wird
/** Die Folge vorspielen: Saite fuer Saite leuchten und klingen, dann ist das Nachspielen dran. */
function riffVorspielen() {
  if (!riff) return;
  riff.hoeren = true;
  $('riff-status').textContent = t('riff.zuhoeren');
  riffTasten().forEach(b => { b.disabled = true; });
  riffPunkte(0);
  const folge = riff.stand.folge, schritt = RS.schrittMs(folge.length);
  let k = 0;
  const weiter = () => {
    if (!riff) return;
    if (k >= folge.length) {
      riff.hoeren = false;
      $('riff-status').textContent = t('riff.dran');
      riffTasten().forEach(b => { b.disabled = false; });
      riffPunkte(0);   // jetzt fuellt dein Nachspielen die Punkte
      return;
    }
    const s = folge[k++];
    riffLeuchten(s, true); riffKlang(s, Math.round(schritt * 0.8)); riffPunkte(k);
    riff.timer = setTimeout(() => { riffLeuchten(s, false); riff.timer = setTimeout(weiter, schritt * 0.25); }, schritt * 0.75);
  };
  riff.timer = setTimeout(weiter, 500);
}
function riffStart() {
  clearTimeout(riff && riff.timer);
  riff = { stand: RS.neu(), timer: 0, hoeren: true };
  $('riff-nochmal').hidden = true;
  riffTasten().forEach(b => b.classList.remove('falsch', 'soll'));
  riffAnzeige(); riffTonZeigen();
  // Audio-Sitzung und Kontext in der Geste anlegen: der Stumm-Schalter am iPhone soll das Spiel nicht abschalten
  GK.wiedergabeModus(riffTonAn());
  if (riffTonAn()) riffAc();
  const dlg = $('riff-dialog');
  if (!dlg.open) dlg.showModal();
  riffVorspielen();
}
/** Ende des Spiels (Fehler, Schliessen oder Ende der Pause): Bestwert sichern, Poster melden. */
function riffAbschluss() {
  if (!riff) return;
  clearTimeout(riff.timer);
  const { geschafft } = riff.stand;
  const alt = riffBest();
  if (RS.istRekord(geschafft, alt)) {
    try { localStorage.setItem(RIFF_BEST, String(geschafft)); } catch { /* ohne Speicher bleibt es beim Spiel */ }
    const neue = SM.neuePoster(alt, geschafft);
    riffSpiele((ac, st) => { riffKlingtBis = Math.max(riffKlingtBis, Date.now() + GK.riff(ac, st, RF.riffFuer(geschafft)) * 1000); });   // das Riff zum Bestwert als Belohnung
    banner(neue.length ? t('sm.neuesPoster', { name: t(`sm.name.${neue[neue.length - 1]}`) }) : t('riff.rekord', { n: geschafft }), 'ok');
  }
  // Wurde am Merch-Stand gespielt, haengt ein neues Poster gleich an der Wand
  if (sammlungLogs && $('merch-sammlung').offsetParent) sammlung(sammlungLogs);
}
function riffBeenden() {
  if (!riff) return;
  riffAbschluss();
  riff = null;
  if ($('riff-dialog').open) $('riff-dialog').close();
  // Die Audio-Sitzung erst zurueckstellen, wenn ein Belohnungs-Riff ausgeklungen ist (und kein neues Spiel laeuft)
  setTimeout(() => { if (!riff) GK.wiedergabeModus(false); }, Math.max(0, riffKlingtBis - Date.now()) + 300);
}
$('rest-spiel').onclick = () => $('spiel-wahl').showModal();
$('wahl-riff').onclick = () => { $('spiel-wahl').close(); riffStart(); };
$('wahl-scheiben').onclick = () => { $('spiel-wahl').close(); slStart(); };
$('wahl-zu').onclick = () => $('spiel-wahl').close();
$('riff-zu').onclick = riffBeenden;
$('riff-ton').onclick = () => {
  try { localStorage.setItem(RIFF_TON, riffTonAn() ? '0' : '1'); } catch { /* ohne Speicher bleibt es beim Ton an */ }
  riffTonZeigen();
  GK.wiedergabeModus(riffTonAn() && !!riff);
  if (riffTonAn() && riff) riffAc();
};
$('riff-nochmal').onclick = () => { riffAbschluss(); riffStart(); };
$('riff-dialog').addEventListener('close', riffBeenden);
$('riff-dialog').querySelectorAll('.riff-saite').forEach(b => {
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (!riff || riff.hoeren || riff.stand.aus) return;
    const s = Number(b.dataset.s);
    const r = RS.tipp(riff.stand, s);
    if (!r.ereignis) return;
    riff.stand = r.stand;
    if (r.ereignis !== 'falsch') { riffKlang(s, 260); riffLeuchten(s, true); setTimeout(() => riffLeuchten(s, false), 180); }
    if (r.ereignis === 'richtig') riffPunkte(r.stand.pos);
    if (r.ereignis === 'falsch') {
      // Die getippte Saite rot, die richtige gruen: so sieht man, wo es hakte
      riffTasten()[s].classList.add('falsch');
      riffTasten()[r.stand.folge[r.stand.pos]].classList.add('soll');
      riffZeichen('x'); riffPatzerKlang();
      $('riff-status').textContent = t('riff.aus');
      riffTasten().forEach(x => { x.disabled = true; });
      riffAbschluss();   // Bestwert sofort sichern; "Nochmal" oder Schliessen folgen
      $('riff-nochmal').hidden = false;
    } else if (r.ereignis === 'runde') {
      riffAnzeige();
      riffZeichen('ok'); riffOkKlang();
      $('riff-status').textContent = t('riff.fertig');
      riff.hoeren = true;
      riffTasten().forEach(x => { x.disabled = true; });
      riff.timer = setTimeout(riffVorspielen, RIFF_PAUSE_MS);
    }
  });
});

/* ---------- Scheiben laden (scheibenspiel.js): stilles Minispiel ----------
   Die Rechnung steht in scheibenspiel.js; hier nur Anzeige und Wanduhr. Kein Ton, kein
   AudioContext. Der Bestwert gehoert dem Geraet und geht nie in den Log oder den Abgleich. */
const SL_BEST = 'setlist.scheiben.best';
let sl = null;   // { stand, start, timer, aus, pause, sperreAb, warte, anzeige }
const SL_PAUSE_MS = 1500;   // nach einer richtigen Aufgabe stehen bleiben, bevor die naechste kommt
function slBest() { try { return Number(localStorage.getItem(SL_BEST)) || 0; } catch { return 0; } }
const slZahl = kg => kg.toLocaleString(locale(), { maximumFractionDigits: 2 });
function slZeichnen() {
  if (!sl) return;
  // Waehrend der Treffer-Pause zeigt `anzeige` noch die geschaffte Aufgabe, der Stand ist schon weiter
  const st = sl.stand, d = sl.anzeige || { beladen: st.beladen, kg: st.kg, richtig: st.richtig };
  $('sl-ziel').textContent = t('sl.ziel', { kg: slZahl(d.kg) });
  $('sl-richtig').textContent = tn('sl.richtig', d.richtig);
  $('sl-best').textContent = t('sl.best', { n: slBest() });
  $('sl-ist').textContent = t('sl.ist', { kg: slZahl(SL.gewicht(d.beladen)) });
  $('sl-ist').hidden = !!sl.anzeige;
  $('sl-ok').hidden = !sl.anzeige;
  const platten = d.beladen.map(k => `<i class="sl-p sl-p${String(k).replace('.', '_')}"></i>`).join('');
  $('sl-platten').innerHTML = platten;      // beide Seiten gleich: links gespiegelt (row-reverse im CSS)
  $('sl-platten-l').innerHTML = platten;
}
function slTick() {
  if (!sl || sl.aus) return;
  // Die Treffer-Pause zaehlt nicht von der Zeit ab: die Uhr steht, solange `sperreAb` gesetzt ist
  const rest = SL.restMs(sl.stand, (sl.sperreAb || performance.now()) - sl.start - sl.pause);
  $('sl-rest').textContent = t('sl.rest', { s: Math.ceil(rest / 1000) });
  $('sl-balken').style.width = `${(rest / SL.ZEIT_MS) * 100}%`;
  if (rest <= 0) slAus();
}
function slStart() {
  if (sl) { clearInterval(sl.timer); clearTimeout(sl.warte); }
  sl = { stand: SL.neu(), start: performance.now(), timer: 0, aus: false, pause: 0, sperreAb: 0, warte: 0, anzeige: null };
  sl.timer = setInterval(slTick, 250);
  document.querySelectorAll('#sl-dialog .sl-knopf').forEach(b => { b.disabled = false; b.textContent = slZahl(Number(b.dataset.kg)); });
  $('sl-zurueck').disabled = false;
  $('sl-nochmal').hidden = true;
  $('sl-status').textContent = '\u00a0';
  slZeichnen(); slTick();
  if (!$('sl-dialog').open) $('sl-dialog').showModal();
}
/** Bestwert sichern und melden; ein zweiter Aufruf mit demselben Stand tut nichts. */
function slAbschluss() {
  if (!sl) return;
  const { richtig } = sl.stand, alt = slBest();
  if (!SL.istRekord(richtig, alt)) return;
  try { localStorage.setItem(SL_BEST, String(richtig)); } catch { /* ohne Speicher bleibt es beim Spiel */ }
  const neue = SM.neueScheiben(alt, richtig);
  banner(neue.length ? t('sm.neueScheibe', { name: t(`sm.name.${neue[neue.length - 1]}`) }) : tn('sl.rekord', richtig), 'ok');
  // Wurde am Merch-Stand gespielt, liegt eine neue Scheibe gleich an der Wand
  if (sammlungLogs && $('merch-sammlung').offsetParent) sammlung(sammlungLogs);
}
/** Die Zeit ist um: Knoepfe aus, Ergebnis zeigen. */
function slAus() {
  sl.aus = true; clearInterval(sl.timer);
  document.querySelectorAll('#sl-dialog .sl-knopf').forEach(b => { b.disabled = true; });
  $('sl-zurueck').disabled = true;
  $('sl-rest').textContent = t('sl.rest', { s: 0 });
  $('sl-balken').style.width = '0%';
  $('sl-status').textContent = tn('sl.zeit', sl.stand.richtig);
  $('sl-nochmal').hidden = false;
  slAbschluss();
}
function slBeenden() {
  if (!sl) return;
  clearInterval(sl.timer); clearTimeout(sl.warte);
  slAbschluss();
  sl = null;
  if ($('sl-dialog').open) $('sl-dialog').close();
}
$('sl-zu').onclick = slBeenden;
$('sl-nochmal').onclick = slStart;
$('sl-zurueck').onclick = () => { if (!sl || sl.aus || sl.sperreAb) return; sl.stand = SL.zurueck(sl.stand); slZeichnen(); };
$('sl-dialog').addEventListener('close', slBeenden);
document.querySelectorAll('#sl-dialog .sl-knopf').forEach(b => {
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (!sl || sl.aus || sl.sperreAb) return;
    const vorher = sl.stand, scheibe = Number(b.dataset.kg);
    const r = SL.tipp(vorher, scheibe);
    if (!r.ereignis) return;
    sl.stand = r.stand;
    $('sl-status').textContent = r.ereignis === 'richtig' ? t('sl.richtigStatus')
      : r.ereignis === 'zuviel' ? t('sl.zuviel', { loesung: r.loesung || '' }) : '\u00a0';
    if (r.ereignis === 'richtig') {
      // Die geschaffte Stange mit Haekchen stehen lassen, Uhr und Eingabe ruhen, dann kommt die naechste Aufgabe
      sl.anzeige = { beladen: [...vorher.beladen, scheibe], kg: vorher.kg, richtig: r.stand.richtig };
      sl.sperreAb = performance.now();
      sl.warte = setTimeout(() => {
        if (!sl) return;
        sl.pause += performance.now() - sl.sperreAb; sl.sperreAb = 0; sl.anzeige = null;
        $('sl-status').textContent = '\u00a0';
        slZeichnen(); slTick();
      }, SL_PAUSE_MS);
    }
    slZeichnen(); slTick();
  });
});

/* ============================ Gegner des Tages und Lagerfeuer ============================
   Beiwerk zur Einheit (lagerfeuer.js rechnet, hier wird gezeichnet): Jeder
   eingetragene Satz trifft den Gegner des Tages; in der Pause sitzt der Roadie
   am Feuer. Haengt am Schalter des Ansagers, nichts wird gespeichert. Funken
   und Feuer gibt es nicht bei "Bewegung reduzieren".                      */
document.addEventListener('pointerdown', e => { letzterPunkt = { x: e.clientX, y: e.clientY }; }, true);

function lagerZeigen(wo) {
  const el = $('lager');
  if (!el) return;
  if (!ANS.istAn()) { el.hidden = true; return; }
  $('lager-blase').textContent = t(LF.spruchSchluessel(wo));
  $('lager-feuer').hidden = F.ruhig();
  el.hidden = false;
  if (!lagerFeuer) lagerFeuer = F.feuer($('lager-feuer'), { breite: 30, hoehe: 34, kuehlung: 2 });
  lagerFeuer.start();
}
function lagerVerbergen() {
  if (lagerFeuer) lagerFeuer.stop();
  if ($('lager')) $('lager').hidden = true;
}

/** Zeichnet die Lebensleiste und lässt Treffer und Sieg wirken. */
function renderGegner() {
  const box = $('tagesboss');
  if (!box || !session) return;
  const stand = LF.gegnerStand(session.lifts);
  const w = LF.wirkung(gegnerVorher, stand);
  gegnerVorher = stand.hp;
  if (!ANS.istAn() || !stand.max) { box.hidden = true; return; }
  const g = LF.gegnerAn(new Date(session.started));
  const name = t(g.schluessel);
  box.hidden = false;
  box.classList.toggle('tot', stand.besiegt);
  box.classList.toggle('treffer', !!w);
  box.style.setProperty('--farbe', `${g.farbe}deg`);
  box.innerHTML = `<span class="gegner-bild" aria-hidden="true"></span>
    <div class="gegner-info">
      <div class="gegner-name"><b>${escHtml(name)}</b><small>${escHtml(stand.besiegt ? t('lf.besiegt') : t('lf.hp', { hp: stand.hp, max: stand.max }))}</small></div>
      <div class="gegner-leben" role="progressbar" aria-label="${escHtml(name)}" aria-valuemin="0" aria-valuemax="${stand.max}" aria-valuenow="${stand.hp}"
        aria-valuetext="${escHtml(stand.besiegt ? t('lf.ariaTot', { boss: name }) : t('lf.aria', { boss: name, hp: stand.hp, max: stand.max }))}">${
          Array.from({ length: stand.max }, (_, i) => `<span${i < stand.hp ? ' data-an="1"' : ''}></span>`).join('')}</div>
    </div>`;
  if (!w) return;
  const x = letzterPunkt.x || innerWidth / 2, y = letzterPunkt.y || innerHeight / 2;
  if (w === 'besiegt') {
    const r = box.getBoundingClientRect();
    funken(r.left + 24, r.top + 24, 60, true);
  } else if (combo > 0) {
    funken(x, y, LF.comboGross(combo) ? 40 : 22, LF.comboGross(combo));
  }
  if (LF.comboZeigen(combo)) comboZettel(x, y, t('lf.combo', { n: combo }));
}

let funkenCv = null, funkenTeile = [], funkenRaf = null;
const FUNKEN_FARBEN = ['#ffd23f', '#ff5a4f', '#5fd3e3', '#b6e04a', '#f07ab8', '#ffffff'];
function funken(x, y, n, gross) {
  if (F.ruhig() || !ANS.istAn()) return;
  if (!funkenCv) {
    funkenCv = document.createElement('canvas');
    funkenCv.className = 'funken';
    funkenCv.setAttribute('aria-hidden', 'true');
    document.body.append(funkenCv);
  }
  funkenCv.width = innerWidth; funkenCv.height = innerHeight;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = (gross ? 3 : 2) + Math.random() * (gross ? 5 : 3.5);
    funkenTeile.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2.5, s: Math.floor((Math.random() < .3 ? 4 : 3) * (gross ? 1.4 : 1)),
      c: FUNKEN_FARBEN[Math.floor(Math.random() * FUNKEN_FARBEN.length)], alter: 0, max: 28 + Math.random() * 22 });
  }
  if (!funkenRaf) funkenRaf = requestAnimationFrame(funkenSchritt);
}
function funkenSchritt() {
  funkenRaf = null;
  const g = funkenCv.getContext('2d');
  g.clearRect(0, 0, funkenCv.width, funkenCv.height);
  funkenTeile = funkenTeile.filter(p => p.alter < p.max);
  for (const p of funkenTeile) {
    p.alter++; p.x += p.vx; p.y += p.vy; p.vy += 0.28; p.vx *= 0.97;
    if (p.alter > p.max * 0.7 && (p.alter & 1)) continue;         // flackert zum Schluss
    g.fillStyle = p.c;
    g.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, p.s, p.s);
  }
  if (funkenTeile.length) funkenRaf = requestAnimationFrame(funkenSchritt);
  else g.clearRect(0, 0, funkenCv.width, funkenCv.height);
}
function comboZettel(x, y, text) {
  const d = document.createElement('div');
  d.className = 'lf-float';
  d.setAttribute('aria-hidden', 'true');
  d.textContent = text;
  d.style.left = `${Math.max(8, Math.min(innerWidth - 140, x - 40))}px`;
  d.style.top = `${Math.max(8, y - 28)}px`;
  document.body.append(d);
  setTimeout(() => d.remove(), 1400);
}

/** Der Roadie neben dem Schriftzug: antippen, dann sagt er etwas. Aus mit dem Ansager. */
let roadieBlaseTimer = null, roadieJubelTimer = null, roadieTippZaehler = 0;

/** Lift-Kennung -> Name, fuer die Saetze des Roadies und die Plektren. */
const liftNamen = () => ({
  ...Object.fromEntries(Object.entries((config && config.lifts) || {}).map(([id, l]) => [id, l.name || id])),
  // Mosh Pit: Kennung mp-<lift> (plektren.js), Name wie in der Einheit
  ...Object.fromEntries(MP.LIFTS.filter(l => KU.UEBUNGEN[l.id]).map(l => [`mp-${l.id}`, KU.UEBUNGEN[l.id].name]))
});
const roadieOpt = () => ({ drops: DR.dropsBis(new Date()), namen: liftNamen() });
/** Ein Satz des Roadies als Text: i18n-Schluessel oder ein Satz aus einem Drop mit eigener Uebersetzung. */
const roadieText = s => (s.roh ? DR.lokal(s.roh, sprache()) : t(s.schluessel, s.werte));
function roadieKopfAn(an) {
  const b = $('roadie-kopf'), blase = $('roadie-blase');
  if (b) b.hidden = !an;
  if (!an && blase) { blase.hidden = true; $('motto').hidden = false; }
}
if ($('roadie-kopf')) $('roadie-kopf').onclick = () => {
  const b = $('roadie-kopf'), blase = $('roadie-blase');
  // Der erste Tipp je Seitenaufruf ist der Satz des Tages (aus dem Log, roadie.js), danach die allgemeinen.
  blase.textContent = roadieTippZaehler++ === 0 ? roadieText(RD.heuteSpruch(geladeneLogs(), P.ymd(new Date()), roadieOpt())) : t(LF.spruchSchluessel('allg'));
  blase.hidden = false;
  $('motto').hidden = true;                      // der Spruch nimmt kurz den Platz des Mottos
  b.classList.add('jubel');
  clearTimeout(roadieBlaseTimer); clearTimeout(roadieJubelTimer);
  roadieJubelTimer = setTimeout(() => b.classList.remove('jubel'), 900);
  roadieBlaseTimer = setTimeout(() => { blase.hidden = true; $('motto').hidden = false; }, 4500);
};

/** Unter dem Geschafft-Screen steht der Roadie und sagt etwas zum Abschluss. */
function abschlussSpruch() {
  const body = $('done-body');
  if (!body || !ANS.istAn()) return;
  const d = document.createElement('div');
  d.className = 'lager-fertig';
  // Neues Plektrum von heute geht vor, dann der Satz zum Lift, sonst der Fertig-Spruch der Satzpause.
  const heute = P.ymd(new Date());
  // Die gerade beendete Einheit ist noch nicht geschrieben: hier kommt sie dazu, sonst sieht die Ansage nichts Neues.
  const vorher = geladeneLogs().filter(l => l !== letzterLog);
  const logs = letzterLog ? [...vorher, letzterLog] : vorher;
  const neu = PL.plektren(logs, heute).filter(p => p.verdient === heute)
    .map(p => liftNamen()[p.id] || p.id)
    .concat(DR.dropsBis(new Date()).flatMap(dp => DR.dropStand(dp, logs, { wirkungen: talentStand(logs).w }).plektren.filter(p => p.verdient === heute).map(p => DR.lokal(p.name, sprache()))));
  const tueren = AD.neuErledigt(vorher, logs, +heute.slice(0, 4));
  const tuer = tueren[0], fund = tueren.find(n => AD.FUND_TUEREN.includes(n));
  const text = neu.length ? t('rd.neu', { name: neu[0] })
    : PK.glueckstage(logs).includes(heute) ? t('rd.punkt')
    : tuer && !fund ? t('rd.advent', { n: tuer })
    : (letzterLog && (letzterLog.type || 'strength') === 'strength' && Math.random() < 0.5)
      ? roadieText(RD.abschlussSpruch(letzterLog, heute, roadieOpt())) : t(LF.spruchSchluessel('fertig'));
  // Ein Fundstueck-Tuerchen bringt auch einen Punkt: das kommt zum Satz dazu, statt das Plektrum zu verdraengen.
  const satz = fund ? `${text} ${t('rd.adventPunkt', { n: fund })}` : text;
  d.innerHTML = `<span class="roadie jubel" aria-hidden="true"></span><p class="lager-blase">${escHtml(satz)}</p>`;
  body.append(d);
}

/**
 * Warm-up-Timer: zaehlt die Dauer der ersten Warm-up-Zeile (Cardio) herunter.
 * Er rechnet gegen ein Endzeit-Datum statt Sekunden zu zaehlen — geht der
 * Bildschirm aus oder laeuft der Tab im Hintergrund, bleibt die Zeit stimmig.
 * Nichts davon wird gespeichert.
 */
let wuTimer = null, wuEnde = 0, wuRest = 0;
const wuAnzeige = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const wuStopp = () => { clearInterval(wuTimer); wuTimer = null; wuEnde = 0; wuRest = 0; wuHaltStopp(); };

/**
 * Haltezeiten in einzelnen Zeilen (Seitstuetz, Curl-up): ein Tipp startet den
 * Countdown, ein zweiter bricht ab, am Ende Vibration und Ton. Es laeuft
 * immer nur einer. Kein automatischer Haken — es sind mehrere Saetze.
 */
let wuHaltTimer = null, wuHaltBtn = null;
function wuHaltStopp() {
  clearInterval(wuHaltTimer); wuHaltTimer = null;
  if (wuHaltBtn) { wuHaltBtn.textContent = wuHaltBtn.dataset.label; wuHaltBtn = null; }
}
function wuHaltBinde() {
  $('warmup').querySelectorAll('.wu-halt').forEach(btn => {
    btn.dataset.label = btn.textContent;
    btn.onclick = e => {
      e.preventDefault(); e.stopPropagation();   // liegt im Label: kein Haken
      const lief = wuHaltBtn === btn;
      wuHaltStopp();
      if (lief) return;
      const ende = Date.now() + Number(btn.dataset.sek) * 1000;
      wuHaltBtn = btn;
      const tick = () => {
        const s = Math.max(0, Math.ceil((ende - Date.now()) / 1000));
        if (s > 0) { btn.textContent = `${s} s`; return; }
        wuHaltStopp();
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
        toene([880]);
      };
      wuHaltTimer = setInterval(tick, 250);
      tick();
    };
  });
}

function wuBinde(dauer) {
  const zeit = $('wu-zeit'), start = $('wu-start'), neu = $('wu-neu');
  const zeige = s => { zeit.textContent = wuAnzeige(s); };
  const anhalten = () => { clearInterval(wuTimer); wuTimer = null; };
  const tick = () => {
    const s = Math.max(0, Math.ceil((wuEnde - Date.now()) / 1000));
    zeige(s);
    if (s > 0) return;
    anhalten();
    wuRest = 0;
    start.hidden = true; neu.hidden = false;
    zeit.textContent = t('ses.wuFertig');
    const cb = $('warmup').querySelector('.kv.check input[data-w="0"]');
    if (cb && !cb.checked) { cb.checked = true; cb.onchange(); }
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    toene([880]);
  };
  start.onclick = () => {
    if (wuTimer) {                       // laeuft -> Pause
      wuRest = Math.max(0, wuEnde - Date.now());
      anhalten();
      start.textContent = t('ses.wuWeiter');
      neu.hidden = false;
      return;
    }
    wuEnde = Date.now() + (wuRest || dauer * 1000);
    start.textContent = t('ses.wuPause');
    neu.hidden = true;
    wuTimer = setInterval(tick, 250);
    tick();
  };
  neu.onclick = () => {
    wuStopp();
    zeige(dauer);
    start.hidden = false; start.textContent = t('ses.wuStart');
    neu.hidden = true;
  };
}

/** Pause im Lauf verstellen — 90 Sekunden passen nicht zu jedem Satz. */
function verstellePause(delta) {
  restLeft = Math.max(0, restLeft + delta);
  $('rest-time').textContent = restLeft > 0 ? restLeft : t('ses.los');
  restBeschriftung(restLeft <= 0);
}

async function finishSession() {
  const log = {
    date: session.date, workout: session.workout,
    started: session.started, finished: new Date().toISOString(),
    angesagt: session.angesagt,
    lifts: session.lifts.map(l => {
      const reps = P.saetzeAlsListe(l.done, l.sets);
      return { lift: l.lift, weight: l.weight, sets: l.sets, target: l.reps, reps,
               success: reps.length === l.sets && reps.every(r => r >= l.reps),
               bewertung: P.bewerte(config.lifts[l.lift], l, reps) };
    })
  };
  if (session.zugabe && session.fin) log.zugabe = session.fin.id;
  if (session.mobility) log.mobility = session.mobility;
  const hilfs = HL.bereinige(session.hilfs);
  if (hilfs.length) log.hilfs = hilfs;
  const ort = ortName();
  if (ort) log.ort = ort;
  const before = state;
  state = P.applyLog(state, config, log);
  letzterLog = log;
  letzterLogPfad = null;
  S.cache({ state });
  stopRest();
  wuStopp();
  renderDone(before, log);
  abschlussSpruch();
  stravaLog = log;
  show('done');
  toene([660, 880]);
  try {
    letzterLogPfad = await commit(log);
    banner(t('msg.gespeichert'), 'ok');
    if (ICU.pushAktiv() && ICU.isConfigured()) ICU.queuePush(log);
  } catch { S.queue(log); banner(t('msg.keinNetz'), '', 6000); }
  aktiviereGefuehlChips();
  session = null;
  ZW.loesche();
  workoutOverride = null;
  zeigeNeueAufnaeher(log, before.history || []);
}

/** Schreibt die Einheit weg und gibt den tatsaechlich benutzten Pfad
 * zurueck — das Gefuehl danach (siehe waehleGefuehl) muss wissen, wohin. */
async function commit(log) {
  if (log.type === 'anpassung') return commitAnpassung(log);
  if (log.type === 'mobility') return commitMobility(log);
  if (log.type === 'physio') return commitPhysio(log);
  if (log.type === 'checkin') return commitCheckin(log);
  if (log.type === 'talent') return commitTalent(log);
  if (log.type === 'soundcheck') return commitSoundcheck(log);
  if (log.type === 'zusammen') return commitZusammen(log);
  let path = `${S.LOG_DIR}/${log.date}.json`;
  if (await S.readFile(path)) path = `${S.LOG_DIR}/${log.date}-2.json`;
  // Ohne workout — etwa bei einer Anpassung — waere hier "Einheit undefined"
  // gestanden. Die Nachricht ist das, was man spaeter in der Historie liest.
  const was = log.workout ? `Einheit ${log.workout}` : `Einheit (${log.type || 'strength'})`;
  await S.writeFile(path, log, `${was} am ${log.date}`);
  const cur = await S.readFile('state.json');
  await S.writeFile('state.json', state, `Zustand nach ${log.date}`, cur ? cur.sha : stateSha);
  return path;
}

async function flushQueue() {
  const q = S.pending();
  if (!q.length) return;
  try { for (const log of q) await commit(log); S.clearQueue(); banner(t('msg.nachgetragen', { n: q.length }), 'ok'); }
  catch { banner(t('msg.warten', { n: q.length }), '', 5000); }
}

function renderDone(before, log) {
  const d = C.directive(mitPhysio(), config, new Date(), log, stimme, erholung, radFuerMerch());
  // Erst der Erfolg, dann der Bericht. Eine Tabelle mit Pfeilen sagt, was
  // passiert ist; sie sagt nicht, dass du gerade etwas geschafft hast.
  const wins = C.erfolge(before, state, config, log, alleLogs.concat([log]), new Date(), zusammen);
  letzteErfolge = wins;
  const kopf = wins[0];
  const rest = wins.slice(1, 5);

  $('done-body').innerHTML = `
    ${setlistZettel(log)}
    <div id="done-aufnaeher"></div>
    ${kopf ? `<div class="erfolg-kopf">
      <span class="kicker">Workout ${escHtml(log.workout)} · ${escHtml(log.date.slice(8))}.${escHtml(log.date.slice(5, 7))}.</span>
      <p class="gross">${escHtml(kopf.text)}</p>
    </div>` : ''}
    ${rest.length ? `<div class="erfolge">${rest.map(w => `<div class="erfolg">${escHtml(w.text)}</div>`).join('')}</div>` : ''}
    <details class="info"><summary>${t('done.geaendert')}</summary>
      <div class="body">
        ${log.lifts.map(e => {
          const b = before.lifts[e.lift].weight, a = state.lifts[e.lift].weight;
          // Ein doppelter Schritt auf dem Rueckweg soll auch so heissen —
          // sonst wundert man sich, warum der Squat um 5 statt 2,5 stieg.
          const inc = (config.lifts[e.lift] || {}).increment || 0;
          const rueck = before.lifts[e.lift].rueckweg && a - b > inc + 1e-9;
          const txt = a > b ? `${P.fmtWeight(a)} ▲${rueck ? ` ${t('pause.rueckwegDone')}` : ''}`
            : a < b ? `${P.fmtWeight(a)} ▼ Deload` : t('done.bleibt');
          return `<div class="kv"><span class="k">${e.success ? '✓' : '✕'}</span>
            <span class="v">${escHtml(config.lifts[e.lift].name)} — ${txt}</span></div>`;
        }).join('')}
      </div>
    </details>
    <p class="spruch">${zeileFuerHeute(d)}</p>
    <div class="gefuehl">
      <p class="tagline">${t('done.gefuehlFrage')}</p>
      <div class="chips" id="gefuehl-chips">
        ${['leicht', 'normal', 'hart', 'extrem'].map(g =>
          `<button data-g="${g}" disabled>${gefuehlLabel(g)}</button>`).join('')}
      </div>
    </div>
    ${VL.zuVerfolgen(config).map(v => `
      <div class="gefuehl koerper" data-inj="${escHtml(v.id)}">
        <p class="tagline">${escHtml(t('done.koerperFrage', { was: v.was }))}</p>
        <div class="chips">
          ${VL.STUFEN.map(st =>
            `<button data-st="${st}" disabled>${escHtml(t(`inj.stufe.${st}`))}</button>`).join('')}
        </div>
      </div>`).join('')}
    <p class="fine">${t('done.naechstes', { w: state.next })}${d.streak > 0 ? t(d.streak === 1 ? 'done.serie' : 'done.serien', { n: d.streak }) : ''}</p>`;
}

const gefuehlLabel = g => t(`gefuehl.${g}`);
let letzterLogPfad = null;   // Pfad der zuletzt gespeicherten Einheit, fuer das Gefuehl danach

/** Erst tippbar, wenn die Einheit wirklich gespeichert ist — sonst
 * verspricht der Knopf etwas, das gerade gar nicht sicher landet. */
function aktiviereGefuehlChips() {
  const box = $('gefuehl-chips');
  if (!box) return;
  box.querySelectorAll('button').forEach(b => {
    b.disabled = !letzterLogPfad;
    b.onclick = () => waehleGefuehl(b.dataset.g);
  });
  document.querySelectorAll('.gefuehl.koerper').forEach(el => {
    el.querySelectorAll('button').forEach(b => {
      b.disabled = !letzterLogPfad;
      b.onclick = () => waehleKoerper(el.dataset.inj, b.dataset.st, el);
    });
  });
}

/**
 * Traegt eine Koerper-Rueckmeldung in die gespeicherte Einheit nach.
 *
 * Dieselbe Bauweise wie beim Gefuehl: ein zweiter, kleiner Schreibvorgang.
 * Die Trainingsdaten sind schon sicher, bevor hier gefragt wird — und eine
 * unbeantwortete Frage darf nie die Einheit aufhalten.
 */
async function waehleKoerper(id, wert, el) {
  el.querySelectorAll('button').forEach(b => b.classList.toggle('an', b.dataset.st === wert));
  try {
    const cur = await S.readFile(letzterLogPfad);
    if (!cur) return;
    const log = { ...cur.data, koerper: { ...(cur.data.koerper || {}), [id]: wert } };
    await S.writeFile(letzterLogPfad, log, `Körper: ${id} ${wert}`, cur.sha);
    if (letzterLog) letzterLog.koerper = log.koerper;
  } catch (e) {
    banner(t('msg.gefuehlFehler', { msg: e.message }), 'err', 5000);
  }
}

/**
 * Traegt das Gefuehl in die bereits gespeicherte Einheit nach — ein
 * zweiter, kleiner Schreibvorgang statt den ersten aufzuhalten. Die
 * eigentlichen Trainingsdaten (Gewicht, Wiederholungen) sind schon
 * sicher, bevor hier ueberhaupt eine Frage gestellt wird.
 */
async function waehleGefuehl(wert) {
  $('gefuehl-chips').querySelectorAll('button').forEach(b => b.classList.toggle('an', b.dataset.g === wert));
  try {
    const cur = await S.readFile(letzterLogPfad);
    if (!cur) return;
    const log = { ...cur.data, gefuehlt: wert };
    await S.writeFile(letzterLogPfad, log, `Gefühl: ${wert}`, cur.sha);
    if (letzterLog) letzterLog.gefuehlt = wert;
  } catch (e) {
    banner(t('msg.gefuehlFehler', { msg: e.message }), 'err', 5000);
  }
}

/* ============================== Tour ============================== */

async function renderHistory() {
  show('history');
  waehleReiter('tour', gemerkterReiter('tour', 'ueberblick'));
  // Ohne geladene Konfiguration gibt es nichts zu zeigen — und der Zugriff
  // auf config.lifts wuerde die ganze Ansicht mit einem leeren Bildschirm
  // quittieren statt mit einer Erklaerung.
  if (!config) {
    $('hist-summary').innerHTML = '';
    $('hist-angeben').innerHTML = '';
    $('hist-prs').innerHTML = '';
    $('hist-ansage').innerHTML = '';
    $('hist-kalender').innerHTML = '';
    $('hist-last').innerHTML = '';
    $('hist-tonnage').innerHTML = '';
    $('hist-form').innerHTML = '';
    $('hist-charts').innerHTML = '';
    $('history-body').innerHTML =
      `<p class="lead">${t('tour.keineVerbindung')}</p>`;
    return;
  }
  $('hist-summary').innerHTML = '';
  $('hist-angeben').innerHTML = '';
  $('hist-prs').innerHTML = '';
  $('hist-ansage').innerHTML = '';
  $('hist-kalender').innerHTML = '';
  $('hist-last').innerHTML = '';
  $('hist-tonnage').innerHTML = '';
  $('hist-form').innerHTML = '';
  $('hist-charts').innerHTML = '';
  $('hist-kugel').innerHTML = '';
  $('hist-rad').innerHTML = '';
  $('history-body').innerHTML = `<p class="lead">${t('tour.laedt')}</p>`;
  try {
    const logs = await S.readAllLogs();
    alleLogs = logs;
    S.cacheLogs(logs);
    renderTour(logs);
  } catch (e) {
    // Lieber den letzten bekannten Stand zeigen als eine Sackgasse.
    const alt = S.cachedLogs();
    if (alt && alt.logs.length) {
      alleLogs = alt.logs;
      renderTour(alt.logs);
      banner(t('msg.offlineStand', { datum: new Date(alt.zeit).toLocaleDateString(locale()) }), '', 5000);
    } else {
      $('history-body').innerHTML = `<p class="lead">${escHtml(e.message)}</p>`;
    }
    $('history-body').insertAdjacentHTML('beforeend',
      `<button id="hist-retry" class="btn ghost">${t('tour.erneut')}</button>`);
    $('hist-retry').onclick = renderHistory;
  }
}

async function rebuild() {
  if (!confirm(t('bs.rebuildFrage'))) return;
  try {
    banner(t('msg.berechne'), '', 0);
    const logs = await S.readAllLogs();
    state = P.deriveState(config, logs);
    const einheiten = logs.filter(l => l.type !== 'talent').sort((a, b) => a.date.localeCompare(b.date));
    letzterLog = einheiten.length ? einheiten[einheiten.length - 1] : null;
    const cur = await S.readFile('state.json');
    await S.writeFile('state.json', state, `Neuberechnung aus ${logs.length} Einheiten`, cur ? cur.sha : null);
    S.cache({ state });
    renderHome();
    banner(t('msg.neuBerechnet', { n: logs.length }), 'ok');
  } catch (e) { banner(e.message, 'err', 8000); }
}

/* ============================ Start ============================ */

$('save-token').onclick = async () => {
  const owner = $('owner').value.trim();
  if (!owner) return banner(t('msg.ownerFehlt'), 'err');
  const tok = $('token').value.trim();
  if (!tok) return banner(t('msg.tokenFehlt'), 'err');
  S.setRepo(owner, $('repo').value.trim());
  S.setToken(tok);
  S.setzeModus('github');
  const k = $('icukey').value.trim();
  if (k) {
    ICU.setCreds('', k);
    try { const me = await ICU.resolveAthlete(); if (me) banner(t('msg.icuName', { name: me.name }), 'ok'); }
    catch (e) { ICU.clearCreds(); banner(e.message, 'err', 6000); }
  }
  load();
};
$('swap-workout').onclick = () => {
  const jetzt = workoutOverride || state.next;
  workoutOverride = jetzt === 'A' ? 'B' : 'A';
  if (workoutOverride === state.next) workoutOverride = null;   // zurueck zum Automaten
  renderHome();
};
$('go-wod').onclick = () => { starteWod(WOD.seedAus(P.ymd(new Date()))); };
// Home startet den gefuehrten Kurs; die Liste mit „Heute gemacht“ bleibt in der Bibliothek.
$('go-mobility').onclick = () => starteMobKurs(0);
$('go-maxout').onclick = starteMaxout;
$('mo-back').onclick = () => show('home');
$('mo-weight').oninput = renderMaxoutErgebnis;
$('mo-reps').oninput = renderMaxoutErgebnis;
$('mo-save').onclick = speichereMaxout;
$('rest-minus').onclick = () => verstellePause(-30);
$('rest-plus').onclick = () => verstellePause(30);
$('wod-back').onclick = () => { stopUhr(); ZW.loescheArt('jam'); show('home'); };
$('wod-reroll').onclick = () => { starteWod((wodSeed * 7919 + 13) >>> 0); };
$('wod-finish').onclick = wodAbschliessen;
$('sw-toggle').onclick = () => swLaeuft ? stopUhr() : startUhr();
$('sw-wechsel').onclick = wechselZweier;
$('go-history').onclick = renderHistory;
$('go-backstage').onclick = zeigeBackstage;
// Zurueck in die Tour. War sie noch nie offen (Backstage direkt nach dem
// Laden erreicht), wird sie jetzt erst gezeichnet.
$('bs-back').onclick = () => { if ($('hist-summary').innerHTML) show('history'); else renderHistory(); };
bindeReiter('tour');
bindeReiter('bs');
$('hist-back').onclick = () => { renderOrtKnopf(); show('home'); };
$('go-bibliothek').onclick = () => zeigeBibliothek();
$('go-merch').onclick = () => zeigeMerch('home');
$('hist-merch').onclick = () => zeigeMerch('history');
$('talente-back').onclick = () => zeigeMerch(merchVon);
$('merch-back').onclick = () => {
  if (merchVon === 'history') { show('history'); return; }
  renderOrtKnopf();
  if (config && state) renderHome();   // der Wochenregler kennt jetzt die frischen Logs
  show('home');
};
$('bib-back').onclick = () => show('home');
$('sc-back').onclick = () => { renderOrtKnopf(); renderHome(); show('home'); };
$('bib-suche').oninput = renderBibliothek;
$('rebuild').onclick = rebuild;
$('export-csv').onclick = exportiereCsv;

/**
 * Einheiten als CSV (export.js). Frisch vom Repo, damit auch die Einheit
 * von eben drin ist; ohne Netz aus dem Zwischenspeicher. Die Datei
 * entsteht im Browser und geht an keinen Dienst.
 */
async function exportiereCsv() {
  const knopf = $('export-csv');
  knopf.disabled = true;
  try {
    let logs;
    try { logs = await S.readAllLogs(); alleLogs = logs; S.cacheLogs(logs); }
    catch { logs = geladeneLogs(); }
    if (!logs.length) { banner(t('exp.leer'), '', 4000); return; }
    const text = X.alsCsv(logs, config, {
      name: (art, id) => art === 'mobility' ? mobilityName(id) : t(art === 'hilfs' ? `hilfs.${id}` : `chk.${id}`),
      kopf: Object.fromEntries(X.SPALTEN.map(sp => [sp, t(`exp.sp.${sp}`)]))
    });
    if (await AU.gibDatei(AU.baueDatei(text, X.dateiname(new Date()), 'text/csv')) === 'abgebrochen') return;
    banner(t('exp.fertig', { n: X.zeilen(logs, config).length }), 'ok');
  } catch (e) {
    banner(t('exp.fehler', { msg: e.message }), 'err', 5000);
  } finally {
    knopf.disabled = false;
  }
}
$('logout').onclick = async () => {
  // Lokal ist das kein Abmelden, sondern Loeschen — ohne Sicherung endgueltig.
  if (S.istLokal()) {
    let n = geladeneLogs().length;
    try { n = (await S.readAllLogs()).length; } catch { /* dann die bekannte Zahl */ }
    if (!confirm(t('daten.loeschenFrage', { n }))) return;
  } else {
    // Ungesendete Einheiten gingen dabei verloren — das muss man vorher wissen.
    // (Die Warteschlange nach intervals.icu zaehlt nicht: diese Einheiten
    // liegen schon im Repo, es fehlt nur die Kopie dort.)
    const frage = t('bs.logoutFrage') + (S.pending().length
      ? `\n\n${tn('bs.logoutOffen', S.pending().length)}` : '');
    if (!confirm(frage)) return;
  }
  try { await S.lokalLeeren(); } catch { /* nichts lokal */ }
  S.alleDatenEntfernen();
  location.reload();
};
$('finish').onclick = finishSession;
// Neu zeichnen: Vor der Einheit kann eine Anpassung (Pause, Satzschema)
// den Zustand geaendert haben — sonst stuende auf Home der alte Stand.
$('abort').onclick = () => { if (confirm(t('ses.verwerfen'))) { stopRest(); wuStopp(); session = null; ZW.loesche(); renderHome(); show('home'); } };
$('done-ok').onclick = () => { renderHome(); show('home'); };

/**
 * Die Einheit als Text fuer Strava (js/strava.js). Kopiert in die
 * Zwischenablage; geht das nicht (aeltere Browser, Home-Bildschirm-App
 * ohne Freigabe), kommt eine .txt ueber dieselbe Datei-Hilfe wie beim CSV.
 * Der Text entsteht im Browser und geht an keinen Dienst.
 */
function stravaTextJetzt() {
  if (!stravaLog) return '';
  return SV.stravaText(stravaLog, {
    config, t,
    zahl: v => Number(v).toLocaleString(locale(), { maximumFractionDigits: 2 }),
    name: (art, id) => art === 'mosh' ? MP.liftName(id) : t(`hilfs.${id}`)
  });
}
$('done-strava').onclick = async () => {
  const text = stravaTextJetzt();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    banner(t('strava.kopiert'), 'ok', 4500);
  } catch {
    try {
      const datei = AU.baueDatei(text, `setlist-${stravaLog.date}.txt`, 'text/plain');
      if (await AU.gibDatei(datei) !== 'abgebrochen') banner(t('strava.datei'), 'ok', 4500);
    } catch (e) { banner(t('exp.fehler', { msg: e.message }), 'err', 5000); }
  }
};
$('rest-skip').onclick = stopRest;
/**
 * Update-Erkennung. Der Service Worker holt zwar bei jedem Start vom Netz,
 * aber ein bereits geladenes Modul tauscht sich nicht selbst aus. Deshalb
 * vergleichen wir die ausgelieferte Version mit der zuletzt gesehenen und
 * laden genau einmal neu, wenn sie sich geaendert hat.
 */
async function pruefeVersion(manuell = false) {
  try {
    const res = await fetch(`version.json?cb=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('nicht erreichbar');
    const { version } = await res.json();
    const gesehen = localStorage.getItem(VERSION_KEY);
    laufendeVersion = version;
    renderNeuKarte();   // jetzt ist die Fassung sicher bekannt

    if (gesehen && gesehen !== version) {
      // Zuerst merken, dann neu laden — sonst droht eine Endlosschleife.
      localStorage.setItem(VERSION_KEY, version);
      await leereCaches();
      banner(t('msg.neueVersion'), 'ok', 0);
      setTimeout(() => location.reload(), 800);
      return;
    }
    localStorage.setItem(VERSION_KEY, version);
    renderUeber(); // der Fehler-Link traegt die Fassung
    if (manuell) {
      await leereCaches();
      banner(t('msg.aktuell', { v: version }), 'ok');
      renderVersion();
    }
  } catch {
    if (manuell) banner(t('msg.versionUnpruefbar'), 'err', 5000);
  }
}

async function leereCaches() {
  try {
    if (window.caches) {
      const ks = await caches.keys();
      await Promise.all(ks.filter(A.eigenerCache).map(k => caches.delete(k)));
    }
    if (navigator.serviceWorker) {
      const rs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(rs.map(r => r.update().catch(() => {})));
    }
  } catch { /* nicht kritisch */ }
}

// Version im Original-Repo, sobald bekannt. null = nicht geprueft oder
// nicht erreichbar — dann wird nichts behauptet.
let versionOben = null;

/* ============================ Ueber Setlist ============================
   Wer die App gebaut hat, wohin mit Feedback, unter welcher Lizenz — im
   Backstage und als Fusszeile im Setup. Nur Links, kein Abruf. Im Fork
   zeigt der Quelltext auf den Fork, Issues gehen ans Original
   (aktualisierung.js).                                                 */
const extLink = (url, text) =>
  `<a href="${sicherLink(url)}" target="_blank" rel="noopener noreferrer">${escHtml(text)}</a>`;

function renderUeber() {
  const host = location.hostname, pfad = location.pathname;
  const fork = A.istFork(host);
  const autor = extLink(A.AUTOR.url, A.AUTOR.name);
  const issue = extLink(A.ISSUES, t('ueber.issue'));
  const fehler = extLink(A.issueFehler(laufendeVersion), t('ueber.fehler'));
  const idee = extLink(A.issueIdee(), t('ueber.idee'));
  const lizenz = extLink(A.lizenz(host, pfad), t('ueber.lizenzName'));
  const quelle = extLink(A.quelltext(host, pfad), t(fork ? 'ueber.quelleFork' : 'ueber.quelle'));
  const box = $('ueber-box');
  if (box) box.innerHTML = `
    <p>${t('ueber.autor', { autor })}</p>
    <p>${t('ueber.feedback', { fehler, idee })}</p>
    <p>${t('ueber.lizenz', { lizenz, quelle })}</p>
    <p>${escHtml(t('ueber.gewaehr'))}</p>`;
  const fuss = $('setup-fuss');
  if (fuss) fuss.innerHTML = t('ueber.fuss', { autor, lizenz, issue });
}
renderUeber();

function renderVersion() {
  const veraltet = versionOben && A.istVeraltet(laufendeVersion, versionOben);
  $('version-box').innerHTML =
    `<p class="fine" style="margin:0 0 6px">${t('bs.version', { v: laufendeVersion })}</p>` +
    (veraltet
      ? `<p class="fine" style="margin:0 0 10px;color:var(--rost)">${
          t('fork.hinweis', { oben: escHtml(versionOben), hier: escHtml(laufendeVersion) })}</p>`
      : '');
}

/**
 * Nachsehen, ob am Original weitergearbeitet wurde. Nur fuer Forks — auf der
 * Seite des Originals ist man selbst die Quelle.
 *
 * Das Banner kommt hoechstens einmal je neuer Version: ein Hinweis, der bei
 * jedem Start erscheint, wird nach dem dritten Mal weggeklickt statt gelesen.
 */
const FORK_KEY = 'setlist.forkGesehen';

async function pruefeUrsprung() {
  if (!A.istFork(location.hostname)) return;
  const oben = await S.versionImUrsprung(A.URSPRUNG.owner, A.URSPRUNG.repo);
  if (!oben) return;
  versionOben = oben;
  renderVersion();
  if (!A.istVeraltet(laufendeVersion, oben)) return;
  if (localStorage.getItem(FORK_KEY) === oben) return;
  localStorage.setItem(FORK_KEY, oben);
  banner(t('fork.neu'), '', 8000);
}

$('force-update').onclick = () => pruefeVersion(true);
$('icu-save').onclick = async () => {
  const k = $('icukey2').value.trim();
  if (!k) return banner(t('msg.keyFehlt'), 'err');
  ICU.setCreds('', k);
  try {
    const me = await ICU.resolveAthlete();
    $('icukey2').value = '';
    banner(t('msg.icuName', { name: me ? me.name : t('msg.icuVerbunden') }), 'ok');
    await loadIntervals();
    renderConnections();
  } catch (e) {
    ICU.clearCreds();
    icu = { stand: 'fehler', text: e.message };
    renderConnections();
    banner(e.message, 'err', 6000);
  }
};
window.addEventListener('online', flushQueue);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

merkeEinladung();
pruefeVersion();
if (S.istEingerichtet()) {
  show('home');
  $('today').innerHTML = `<div class="kicker">${t('home.verbinde')}</div><div class="name neon">···</div>`;
  load();
} else show('setup');



/* ============================ Unplugged ============================
   Fuenfzehn Minuten, nur Koerpergewicht, im Zweifel leise. Der Jam
   braucht Platz, Geraet und meist zwanzig Minuten — das hier ist die
   Lage morgens im Wohnzimmer, wenn die Familie noch schlaeft.

   Der Unterschied zur Jam-Ansicht ist die Uhr: sie fuehrt selbst durch
   die Abschnitte, statt nur mitzulaufen. Bei Zeitdruck zaehlt niemand
   Wiederholungen mit.                                                 */

const UP_LAENGE_KEY = 'setlist.up.minuten';
const UP_LEISE_KEY = 'setlist.up.leise';

let upSession = null, upSeed = 0;
let upAblauf = [], upIndex = 0, upRest = 0, upTimer = null, upPausiert = false;

const upMinuten = () => Number(localStorage.getItem(UP_LAENGE_KEY)) || 15;
// Leise ist Voreinstellung: der Anlass fuer diese Einheit ist meistens,
// dass gerade Ruecksicht noetig ist.
const upLeise = () => localStorage.getItem(UP_LEISE_KEY) !== '0';

function starteUnplugged(seed) {
  upSeed = seed >>> 0;
  upSession = UP.baueSession({ minuten: upMinuten(), seed: upSeed, leise: upLeise(), config });
  upStopp();
  $('up-plan').hidden = false;
  $('up-lauf').hidden = true;
  renderUnplugged();
  show('unplugged');
}

function renderUnplugged() {
  const s = upSession;

  $('up-laengen').innerHTML = UP.LAENGEN.map(l =>
    `<button data-min="${l.minuten}" class="${l.minuten === upMinuten() ? 'an' : ''}">${l.minuten} MIN</button>`).join('');
  $('up-laengen').querySelectorAll('button').forEach(b => {
    b.onclick = () => { localStorage.setItem(UP_LAENGE_KEY, b.dataset.min); starteUnplugged(upSeed); };
  });

  $('up-leise').innerHTML = [[true, t('up.leise')], [false, t('up.laut')]].map(([wert, text]) =>
    `<button data-leise="${wert ? 1 : 0}" class="${wert === upLeise() ? 'an' : ''}">${escHtml(text)}</button>`).join('');
  $('up-leise').querySelectorAll('button').forEach(b => {
    b.onclick = () => { localStorage.setItem(UP_LEISE_KEY, b.dataset.leise); starteUnplugged(upSeed); };
  });

  $('up-uebersicht').innerHTML = `<p class="lead">${escHtml(t('up.uebersicht', {
    runden: s.runden, arbeit: s.arbeit, pause: s.pause,
    dauer: Math.round(s.gesamtSekunden / 60)
  }))}</p>`;

  $('up-teile').innerHTML = s.teile.map((teil, i) => `
    <details class="info">
      <summary>${i + 1} · ${escHtml(teil.name)}</summary>
      <div class="body">
        <p class="tagline"><b>${escHtml(teil.cue)}</b></p>
        <p>${escHtml(teil.erklaerung)}</p>
        ${teil.standard ? `<div class="kv"><span class="k">${t('bib.standard')}</span>
          <span class="v">${escHtml(teil.standard)}</span></div>` : ''}
        <div class="kv"><span class="k">${t('up.leichter')}</span>
          <span class="v">${escHtml(teil.leichter.join(' · '))}</span></div>
        <div class="kv"><span class="k">${t('up.schwerer')}</span>
          <span class="v">${escHtml(teil.schwerer.join(' · '))}</span></div>
      </div>
    </details>`).join('') +
    `<p class="fine">${escHtml(t('up.keinZug'))}</p>`;
}

/* ---------- Die laufende Einheit ---------- */

function upStart() {
  upAblauf = UP.ablauf(upSession);
  upIndex = 0;
  upPausiert = false;
  $('up-plan').hidden = true;
  $('up-lauf').hidden = false;
  upZeigeAbschnitt();
  upTicke();
}

function upZeigeAbschnitt() {
  const a = upAblauf[upIndex];
  if (!a) return upFertig();
  upRest = a.sekunden;
  sichereUnplugged();
  const arbeit = a.art === 'arbeit';
  $('up-buehne').classList.toggle('pause', !arbeit);
  $('up-runde').textContent = t('up.runde', { n: a.runde, gesamt: upSession.runden });
  $('up-was').textContent = arbeit ? a.teil.name : t('up.pause.jetzt');
  $('up-cue').textContent = arbeit ? a.teil.cue : '';
  $('up-danach').textContent = arbeit ? '' : t('up.danach', { name: a.naechster.name });
  $('up-uhr').textContent = upRest;
}

function upTicke() {
  clearInterval(upTimer);
  upTimer = setInterval(() => {
    if (upPausiert) return;
    upRest--;
    $('up-uhr').textContent = Math.max(0, upRest);
    // Drei Sekunden vorher ein kurzes Zeichen — sonst kommt der Wechsel
    // aus dem Nichts und man verliert die erste Wiederholung.
    if (upRest === 3) upSignal(false);
    if (upRest <= 0) { upIndex++; upSignal(true); upZeigeAbschnitt(); }
  }, 1000);
}

/**
 * Zeichen beim Wechsel. Im Leise-Modus ausdruecklich ohne Ton: der ganze
 * Sinn dieser Einheit ist, dass niemand davon aufwacht.
 */
function upSignal(wechsel) {
  if (navigator.vibrate) navigator.vibrate(wechsel ? [180, 90, 180] : 60);
  if (!upLeise()) toene(wechsel ? [880] : [660], 120);
}

const upStopp = () => { clearInterval(upTimer); upTimer = null; upPausiert = false; };

async function upFertig() {
  upStopp();
  ZW.loescheArt('unplugged');
  $('up-lauf').hidden = true;
  $('up-plan').hidden = false;

  const log = {
    date: P.ymd(new Date()),
    type: 'unplugged',
    label: UP.label(upSession),
    dauerSekunden: upSession.gesamtSekunden,
    leise: upSession.leise,
    teile: upSession.teile.map(x => x.id),
    seed: upSession.seed,
    finished: new Date().toISOString()
  };
  const ort = ortName();
  if (ort) log.ort = ort;
  const vorherHist = state.history || [];
  // Wie beim Jam: taucht in der Historie auf, ruehrt aber weder
  // Arbeitsgewichte noch den A/B-Wechsel an.
  state = P.applyLog(state, config, log);
  S.cache({ state });

  $('done-body').innerHTML = `
    <div class="card">
      <div class="kicker">${escHtml(log.date)} · ${t('hist.unplugged')}</div>
      <div class="name">${upSession.minuten}:00</div>
      <ul>${upSession.teile.map(teil =>
        `<li><span>${escHtml(teil.name)}</span><span>${upSession.runden}×${upSession.arbeit}s</span></li>`).join('')}</ul>
    </div>
    <p class="spruch">${t('wod.spruch')}</p>
    <div id="done-aufnaeher"></div>`;
  show('done');
  // Der Abschlusston auch hier nur, wenn Laerm gerade in Ordnung ist.
  if (!upLeise()) toene([660, 880]);
  if (navigator.vibrate) navigator.vibrate([180, 90, 180]);

  try {
    await commitUnplugged(log);
    banner(t('up.abgeschlossen'), 'ok');
    if (ICU.pushAktiv() && ICU.isConfigured()) ICU.queuePush(log);
  } catch { S.queue(log); banner(t('msg.keinNetz'), '', 6000); }
  upSession = null;
  zeigeNeueAufnaeher(log, vorherHist);
}

async function commitUnplugged(log) {
  let path = `${S.LOG_DIR}/${log.date}-unplugged.json`;
  let n = 2;
  while (await S.readFile(path)) path = `${S.LOG_DIR}/${log.date}-unplugged-${n++}.json`;
  await S.writeFile(path, log, `Unplugged am ${log.date}`);
  const cur = await S.readFile('state.json');
  await S.writeFile('state.json', state, `Zustand nach Unplugged ${log.date}`, cur ? cur.sha : stateSha);
}

$('go-unplugged').onclick = () => starteUnplugged((Date.now() / 1000) | 0);
$('up-reroll').onclick = () => starteUnplugged(upSeed + 1);
$('up-back').onclick = () => { upStopp(); ZW.loescheArt('unplugged'); show('home'); };
$('up-start').onclick = upStart;
$('up-weiter').onclick = () => { upIndex++; upZeigeAbschnitt(); };
$('up-pause').onclick = () => {
  upPausiert = !upPausiert;
  $('up-pause').textContent = upPausiert ? t('up.fortsetzen') : t('up.pausieren');
};
$('up-abbruch').onclick = () => {
  if (!confirm(t('up.abbrechenFrage'))) return;
  upStopp();
  ZW.loescheArt('unplugged');
  $('up-lauf').hidden = true;
  $('up-plan').hidden = false;
};

/* ========================= Mobility-Kurs =========================
   Vier Uebungen, die Uhr fuehrt (js/mobkurs.js). Aufbau und Bedienung wie
   Unplugged; der Ton folgt derselben Voreinstellung (leise: nur Vibration).
   Das Log ist ein ganz normales Mobility-Log, nur mit allen Uebungen.     */
let mkKurs = null, mkSeed = 0, mkDatum = '';
let mkAblauf = [], mkIndex = 0, mkRest = 0, mkTimer = null, mkPausiert = false;

function starteMobKurs(seed = 0) {
  if (!config) return;
  mkSeed = seed;
  mkStopp();
  mkDatum = P.ymd(new Date());
  mkKurs = MK.baueKurs({ uebungen: VL.ohneGesperrte(MOBILITY, config), datum: mkDatum, seed: mkSeed });
  mkModus(null);
  $('mk-plan').hidden = false;
  $('mk-lauf').hidden = true;
  renderMobKurs();
  show('mobkurs');
}

/** Dieselbe Buehne fuer Mobility und Physio. */
function mkModus(id) {
  mkPhysio = id;
  $('mk-titel').textContent = t(id ? 'hist.physio' : 'mk.titel');
  $('mk-lead').textContent = t(id ? 'physio.lead' : 'mk.lead');
  $('mk-reroll').hidden = $('mk-bib').hidden = !!id;
}

function startePhysio(id) {
  const p = PH.heuteDran(config, physio).find(x => x.id === id);
  if (!p) return;
  mkStopp();
  mkKurs = PH.baueKurs(p.uebungen);
  mkModus(id);
  $('mk-plan').hidden = false;
  $('mk-lauf').hidden = true;
  renderMobKurs();
  show('mobkurs');
}

function renderMobKurs() {
  const k = mkKurs;
  const leer = !k.teile.length;
  $('mk-start').hidden = leer;
  $('mk-uebersicht').innerHTML = `<p class="lead">${escHtml(leer ? t('mk.leer')
    : t('mk.uebersicht', { n: k.teile.length, dauer: k.minuten }))}</p>`;
  $('mk-teile').innerHTML = k.teile.map((tl, i) => `
    <details class="info">
      <summary>${i + 1} · ${escHtml(tl.name)}</summary>
      <div class="body">
        <p class="tagline"><b>${escHtml(tl.cue)}</b></p>
        <p>${escHtml(tl.warum)}</p>
        <div class="kv"><span class="k">${escHtml(t('mk.dauer'))}</span>
          <span class="v">${escHtml(mkPhysio ? tl.dosis : `${tl.sek} s${tl.seiten ? ' ' + t('mk.jeSeite') : ''}`)}</span></div>
      </div>
    </details>`).join('');
}

function mkStart() {
  mkAblauf = (mkPhysio ? PH : MK).ablauf(mkKurs);
  mkIndex = 0;
  mkPausiert = false;
  $('mk-pause').textContent = t('up.pausieren');
  $('mk-plan').hidden = true;
  $('mk-lauf').hidden = false;
  mkZeigeAbschnitt();
  mkTicke();
}

function mkZeigeAbschnitt() {
  const a = mkAblauf[mkIndex];
  if (!a) return mkFertig();
  mkRest = a.sekunden;
  if (!mkPhysio) sichereMobkurs();
  const arbeit = a.art === 'arbeit';
  // In der Pause steht schon, was als Naechstes kommt — man legt sich hin, bevor die Uhr laeuft.
  const tl = arbeit ? a.teil : a.naechster.teil;
  const seite = arbeit ? a.seite : a.naechster.seite;
  const seiteText = tl.satz ? t('physio.satz', { n: tl.satz, gesamt: tl.saetze }) : seite ? t(seite === 1 ? 'ku.links' : 'ku.rechts') : '';
  $('mk-buehne').classList.toggle('pause', !arbeit);
  $('mk-runde').textContent = t('mk.nr', { n: a.nr, gesamt: a.gesamt });
  $('mk-was').textContent = arbeit ? tl.name : t('up.pause.jetzt');
  $('mk-seite').textContent = arbeit ? seiteText : '';
  $('mk-cue').textContent = tl.cue;
  $('mk-danach').textContent = arbeit ? '' : t('up.danach', { name: tl.name + (seiteText ? ` · ${seiteText}` : '') });
  $('mk-uhr').textContent = mkRest;
}

function mkTicke() {
  clearInterval(mkTimer);
  mkTimer = setInterval(() => {
    if (mkPausiert) return;
    mkRest--;
    $('mk-uhr').textContent = Math.max(0, mkRest);
    if (mkRest === 3) mkSignal(false);
    if (mkRest <= 0) { mkIndex++; mkSignal(true); mkZeigeAbschnitt(); }
  }, 1000);
}

/** Zeichen beim Wechsel: Vibration immer, Ton nur, wenn Laerm gerade in Ordnung ist. */
function mkSignal(wechsel) {
  if (navigator.vibrate) navigator.vibrate(wechsel ? [180, 90, 180] : 60);
  if (!upLeise()) toene(wechsel ? [880] : [660], 120);
}

const mkStopp = () => { clearInterval(mkTimer); mkTimer = null; mkPausiert = false; };

async function mkFertig() {
  mkStopp();
  if (!mkPhysio) ZW.loescheArt('mobkurs');
  $('mk-lauf').hidden = true;
  $('mk-plan').hidden = false;
  if (mkPhysio) {
    const id = mkPhysio, namen = mkKurs.teile.map(x => x.name);
    mkKurs = null;
    show('home');
    await tragePhysioEin(id, namen);
    return;
  }
  const kurs = mkKurs;
  const log = MK.alsLog(kurs, { ymd: P.ymd(new Date()), ort: ortName() });
  const vorherHist = state.history || [];
  // Wie ein einzelner Mobility-Haken: steht in der Historie, ruehrt aber
  // weder Arbeitsgewichte noch den A/B-Wechsel an (program.js, KEIN_TRAINING).
  state = P.applyLog(state, config, log);
  S.cache({ state });
  alleLogs = geladeneLogs().concat([log]);
  S.cacheLogs(alleLogs);

  $('done-body').innerHTML = `
    <div class="card">
      <div class="kicker">${escHtml(log.date)} · ${t('hist.mobility')}</div>
      <div class="name">${Math.floor(kurs.gesamtSekunden / 60)}:${String(kurs.gesamtSekunden % 60).padStart(2, '0')}</div>
      <ul>${kurs.teile.map(tl =>
        `<li><span>${escHtml(tl.name)}</span><span>${escHtml(`${tl.sek} s${tl.seiten ? ' ' + t('mk.jeSeite') : ''}`)}</span></li>`).join('')}</ul>
    </div>
    <p class="spruch">${escHtml(t('mk.spruch'))}</p>
    <div id="done-aufnaeher"></div>`;
  show('done');
  if (!upLeise()) toene([660, 880]);
  if (navigator.vibrate) navigator.vibrate([180, 90, 180]);

  try {
    await commit(log);
    banner(t('mk.abgeschlossen'), 'ok');
  } catch { S.queue(log); banner(t('msg.keinNetz'), '', 6000); }
  mkKurs = null;
  zeigeNeueAufnaeher(log, vorherHist);
}

$('mk-reroll').onclick = () => starteMobKurs(mkSeed + 1);
$('mk-back').onclick = () => { mkStopp(); if (!mkPhysio) ZW.loescheArt('mobkurs'); show('home'); };
$('mk-start').onclick = mkStart;
$('mk-bib').onclick = () => { mkStopp(); zeigeBibliothek('Mobility'); };
$('mk-weiter').onclick = () => { mkIndex++; mkZeigeAbschnitt(); };
$('mk-pause').onclick = () => {
  mkPausiert = !mkPausiert;
  $('mk-pause').textContent = mkPausiert ? t('up.fortsetzen') : t('up.pausieren');
};
$('mk-abbruch').onclick = () => {
  if (!confirm(t('up.abbrechenFrage'))) return;
  mkStopp();
  if (!mkPhysio) ZW.loescheArt('mobkurs');
  $('mk-lauf').hidden = true;
  $('mk-plan').hidden = false;
};

/* ========================= Kettlebell-Kurs =========================
   Zwoelf Wochen, drei Einheiten pro Woche. Wo du stehst, folgt aus den
   Logs (js/kurs.js), nicht aus einem gespeicherten Zaehler. Die Fuehrung
   ist wie beim Unplugged: Saetze wartest du selbst ab, Takt und Pause
   laufen nach der Uhr.                                                  */

let kuEinheit = null, kuAblauf = [], kuIndex = 0, kuRest = 0, kuTimer = null, kuPausiert = false;
let kuGesamt = 0, kuSchritt = 0, kuKugeln = {}, kuGeschafft = true, kuBew = {};
let kuRadWahl = null;   // null: der Vorschlag gilt; sonst die Wahl am Schalter

const kuZeit = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const kuKg = kg => `${kgFmt(kg)} kg`;

const kuStopp = () => { clearInterval(kuTimer); kuTimer = null; kuPausiert = false; };

/** Schalter fuer die Sprachansagen; ohne Sprachausgabe am Geraet bleibt er weg. */
/**
 * Das Signal des Schritts: Ton und Vibration. Bewusst nicht vom Leise-Schalter der
 * Unplugged-Einheit abhaengig (der ist standardmaessig an): im Kurs sind die Signale die Ansage.
 */
function kuSignal(a) {
  const sg = SG.signal(a);
  if (!sg) return;
  if (navigator.vibrate) navigator.vibrate(sg.vib);
  toene(sg.ton, 140, 0.8);   // lauter als die Piepser: neben Musik muessen sie durchkommen
}

function renderKursKnopf() {
  const z = KU.zustand(geladeneLogs());
  $('go-kurs').textContent = z.fertig ? t('home.kursFertig') : t('home.kursTag', { woche: z.woche });
  renderKursKarte(z);
  renderMoshKnopf();
}

/** Die 36 Einheiten als Leiste; ein Strich darunter markiert einen Check. */
const kursLeisteHtml = n => `<span class="leiste" aria-hidden="true">${KU.segmente(n).map(s =>
  `<i class="${[s.fertig && 'f', s.jetzt && 'j', s.test && 't', s.tag === 'A' && 'wa'].filter(Boolean).join(' ')}"></i>`).join('')}</span>`;

/** Auf Home: wie weit der Kurs ist. Erst nach der ersten Einheit, ein Tipp oeffnet den Kurs. */
function renderKursKarte(z) {
  const box = $('kurs-karte');
  if (!box) return;
  box.hidden = z.absolviert === 0;
  if (box.hidden) return;
  const stand = t('ku.stat.stand', { woche: z.woche, gesamt: KU.WOCHEN, n: z.absolviert, alle: KU.WOCHEN * KU.PRO_WOCHE });
  box.setAttribute('aria-label', `${t('ku.titel')}: ${stand}`);
  box.innerHTML = `<span class="kicker">${escHtml(t('ku.titel'))}</span>
    <b>${escHtml(stand)}</b>${kursLeisteHtml(z.absolviert)}
    <span class="fine">${escHtml(z.fertig ? t('ku.fertigKurs') : t('ku.naechste', { woche: z.woche, tag: z.tag }))}</span>`;
}

/* ---------- Apple Watch ----------
   Wer mit der Watch aufzeichnet, hat die Einheit schon in intervals.icu (mit
   Puls). Dann schickt Setlist nichts, damit sie nicht doppelt steht. Die Wahl
   bleibt auf dem Geraet.                                                   */
const KU_WATCH_KEY = 'setlist.kurs.watch';
const kuWatch = () => { try { return localStorage.getItem(KU_WATCH_KEY) === '1'; } catch { return false; } };
const icuAktiv = () => ICU.pushAktiv() && ICU.isConfigured();

function renderKuWatch() {
  const box = $('ku-watch');
  if (!box) return;
  if (!kuEinheit) { box.innerHTML = ''; return; }
  const an = kuWatch();
  const text = an ? t(icuAktiv() ? 'ku.watch.an' : 'ku.watch.anKurz') : (icuAktiv() ? t('ku.watch.aus') : '');
  box.innerHTML = `<label class="kv check"><input type="checkbox" id="ku-watch-an" ${an ? 'checked' : ''}>
      <span class="v">${t('ku.watch.schalter')}</span></label>${text ? `<p class="fine">${escHtml(text)}</p>` : ''}`;
  $('ku-watch-an').onchange = ev => {
    try { localStorage.setItem(KU_WATCH_KEY, ev.target.checked ? '1' : '0'); } catch { /* dann gilt es nur jetzt */ }
    renderKuWatch();
  };
}

/* ---------- Aufwaermen auf dem Rad ----------
   Der Ort entscheidet, ob es einen Vorschlag gibt (Zwift Ride da), die Fahrten
   aus intervals.icu, ob er sich lohnt (schon gefahren = schon warm). Der
   Schalter in der Kurs-Ansicht hat immer das letzte Wort — so laesst sich das
   Rad auch ausprobieren, wenn die Regel gerade keins vorschlaegt.        */

const hatZwift = o => !!o && o.geraete.includes('zwiftride');
const gewaehlterOrt = () => G.gyms(config).find(o => o.id === gymWahl()) || null;
/** Die Config mit der Stange des gewaehlten Orts — nur fuer Platten und Aufwaermsaetze. */
const ladeConfig = () => ({ ...config, bar: G.stangeAmOrt(config, gewaehlterOrt()) });

/** Den Schalter zeigen, wenn am gewaehlten Ort ein Rad steht; ohne Auswahl, wenn irgendein Ort eins hat. */
const radSchalterSichtbar = () => (gymWahl() ? hatZwift(gewaehlterOrt()) : G.gyms(config).some(hatZwift));

const kuRadVorschlag = () => KU.radVorschlag({ zwiftride: hatZwift(gewaehlterOrt()), fahrten: fahrtenListe(), jetzt: new Date() });
const kuRadAn = () => (kuRadWahl === null ? kuRadVorschlag().an : kuRadWahl);

/** Den Plan der naechsten Einheit neu aufbauen, mit oder ohne Rad. */
function kuPlanNeu() { kuEinheit = KU.naechste(geladeneLogs(), { rad: kuRadAn() }); }

function renderKuRad() {
  const box = $('ku-rad');
  if (!box) return;
  if (!kuEinheit || !radSchalterSichtbar()) { box.innerHTML = ''; return; }
  const v = kuRadVorschlag();
  const min = kuEinheit.test ? KU.RAD_MINUTEN_TEST : KU.RAD_MINUTEN;
  box.innerHTML = `<label class="kv check"><input type="checkbox" id="ku-rad-an" ${kuRadAn() ? 'checked' : ''}>
      <span class="v">${t('ku.rad.schalter', { min })}</span></label>
    <p class="fine">${t(`ku.rad.grund.${v.grund}`, { min: v.vorMin })}</p>`;
  $('ku-rad-an').onchange = ev => {
    kuRadWahl = ev.target.checked;
    kuPlanNeu();
    kuVorbelegen();
    renderKurs();
  };
}

function starteKurs() {
  kuStopp();
  const z = KU.zustand(geladeneLogs());
  if (z.fertig) { banner(t('ku.fertigKurs'), 'ok', 5000); return; }
  kuRadWahl = null;
  kuPlanNeu();
  kuVorbelegen();
  $('ku-plan').hidden = false;
  $('ku-lauf').hidden = true;
  $('ku-ende').hidden = true;
  renderKurs();
  show('kurs');
  // Im Hintergrund auffrischen: ein anderes Geraet kann schon weiter sein.
  S.readAllLogs().then(logs => {
    if (logs.length === geladeneLogs().length || !$('ku-lauf').hidden || !$('ku-ende').hidden) return;
    alleLogs = logs; S.cacheLogs(logs);
    kuPlanNeu();
    kuVorbelegen();
    if (kuEinheit) renderKurs();
  }).catch(() => {});
}

/** Die Kugel jedes Bausteins aus der letzten Einheit uebernehmen — Eingaben bleiben. */
function kuVorbelegen() {
  if (!kuEinheit) return;
  const neu = {};
  for (const b of KU.kugelBausteine(kuEinheit)) {
    const kg = kuKugeln[b.schluessel] || KU.letzteKugel(geladeneLogs(), b.schluessel);
    if (kg) neu[b.schluessel] = kg;
  }
  kuKugeln = neu;
}

function kuLastText(b) {
  const kg = kuKugeln[KU.kugelSchluessel(b)];
  if (b.ohneLast) return t('ku.ohneKugel');
  if (kg) return kuKg(kg);
  return b.last ? t(`ku.last.${b.last}`) : '';
}

/**
 * Der Ort, dessen Scheiben fuer die Kugel gelten: der gewaehlte, wenn er eine
 * Kugel-Basis kennt; ohne Auswahl der erste, der eine kennt. Ein gewaehlter Ort
 * ohne Zahlen (das Studio) liefert nichts, statt die Scheiben vom Keller zu zeigen.
 */
function ladeOrt(...felder) {
  const orte = G.gyms(config);
  const wahl = gymWahl();
  const hat = o => felder.some(f => o[f]);
  if (wahl) { const o = orte.find(x => x.id === wahl); return o && hat(o) ? o : null; }
  return orte.find(hat) || null;
}

/** Die naechste ladbare Kugel ueber oder unter `jetzt`; ohne Zahlen am Ort der feste Schritt. */
function naechsteKugel(jetzt, richtung) {
  const ort = ladeOrt('kugelBasis');
  if (!ort) return jetzt + richtung * KU.KUGEL_SCHRITT;
  const liste = G.ladbareGewichte(ort.kugelBasis, ort.scheiben);
  const z = richtung > 0 ? liste.find(x => x > jetzt + 1e-9) : [...liste].reverse().find(x => x < jetzt - 1e-9);
  return z === undefined ? jetzt : z;
}

/** Eine Ladung als Text: bei der Kugel die Scheiben, bei der Kurzhantel je Seite. */
function ladungHtml(art, l) {
  if (art === 'kugel') return l.scheiben.length ? G.ladungText(l.scheiben, kgFmt) : t('rechner.nurKugel');
  if (!l.scheiben.length) return t('rechner.nurStange');
  const s = l.seiten;
  return s.gleich ? G.ladungText(s.a, kgFmt) : `${G.ladungText(s.a, kgFmt) || '–'} | ${G.ladungText(s.b, kgFmt) || '–'}`;
}

/**
 * Das Ergebnis des Rechners in den Zeilen der Stange: exakt eine Zeile, sonst
 * die nahen Gewichte darunter. `art` ist 'kugel' oder 'kurzhantel'.
 */
function ladeHtml(art, res) {
  if (!res) return '';
  const kopf = art === 'kugel' ? t('rechner.scheiben') : t('rechner.proSeite');
  if (res.exakt) {
    const s = res.exakt.seiten;
    const diff = s && !s.gleich && s.a.reduce((x, y) => x + y, 0) - s.b.reduce((x, y) => x + y, 0);
    return `<p class="platten">${kopf} <b>${ladungHtml(art, res.exakt)}</b></p>${
      diff ? `<p class="platten alt">${t('rechner.ungleich', { kg: kgFmt(diff) })}</p>` : ''}`;
  }
  const nah = [res.darunter, res.darueber].filter(Boolean)
    .map(l => `<p class="platten alt">${kgFmt(l.gewicht)} kg: <b>${ladungHtml(art, l)}</b></p>`).join('');
  return `<p class="platten nicht">${t('rechner.nichtExakt')}</p>${nah}`;
}

function renderKugeln() {
  $('ku-kugeln').innerHTML = KU.kugelBausteine(kuEinheit).map(b => `
    <div class="ku-kugel" data-k="${escHtml(b.schluessel)}">
      <span class="name">${escHtml(b.name)}</span>
      <button class="btn ghost" data-d="-1" aria-label="${escHtml(t('ku.leichter'))}">−</button>
      <input type="text" inputmode="decimal" autocomplete="off"
        value="${kuKugeln[b.schluessel] ? escHtml(kgFmt(kuKugeln[b.schluessel])) : ''}" placeholder="kg" aria-label="${escHtml(b.name)} kg">
      <button class="btn ghost" data-d="1" aria-label="${escHtml(t('ku.schwerer'))}">+</button>
      <div class="ku-lade"></div>${KU.kugelVorschlag(geladeneLogs(), b.schluessel)
        ? `<p class="fine ku-tipp">${escHtml(t(`ku.vorschlag.${KU.kugelVorschlag(geladeneLogs(), b.schluessel)}`))}</p>` : ''}
    </div>`).join('');
  $('ku-kugeln').querySelectorAll('.ku-kugel').forEach(zeile => {
    const k = zeile.dataset.k, feld = zeile.querySelector('input'), lade = zeile.querySelector('.ku-lade');
    // Ohne Kugel-Basis am Ort bleibt die Zeile leer — keine Ladeanzeige aus geratenen Zahlen.
    const zeigeLadung = () => {
      const ort = ladeOrt('kugelBasis');
      lade.innerHTML = ort && kuKugeln[k] ? ladeHtml('kugel', G.kugelLaden(kuKugeln[k], ort)) : '';
    };
    const setze = kg => {
      kg = Math.max(0, Math.min(KU.KUGEL_MAX, Math.round(kg * 4) / 4));
      if (kg > 0) kuKugeln[k] = kg; else delete kuKugeln[k];
      feld.value = kg > 0 ? kgFmt(kg) : '';
      zeigeLadung();
      kuZieleAktualisieren();
    };
    feld.onchange = () => setze(Number(String(feld.value).replace(',', '.')) || 0);
    zeile.querySelectorAll('button').forEach(b => {
      b.onclick = () => setze(naechsteKugel(kuKugeln[k] || KU.letzteKugel(geladeneLogs(), k) || 0, Number(b.dataset.d)));
    });
    zeigeLadung();
  });
}

/** Dauer samt Umbauten; haengt an den eingetragenen Kugeln, darum auch beim Aendern neu. */
function kuUebersicht() {
  const z = KU.zustand(geladeneLogs());
  $('ku-uebersicht').innerHTML = `<p class="lead">${escHtml(t('ku.uebersicht', {
    min: KU.minuten(kuEinheit, { kugeln: kuKugeln }), woche: z.woche, gesamt: KU.WOCHEN, fertig: KU.wocheFortschritt(geladeneLogs()), pro: KU.PRO_WOCHE
  }))}</p>`;
}

function kuZieleAktualisieren() {
  kuUebersicht();
  document.querySelectorAll('#ku-bloecke [data-bz]').forEach(el => {
    el.textContent = kuZiel(kuEinheit.bloecke[Number(el.dataset.bz)]);
  });
}

/** Das Ziel eines Bausteins in einer Zeile, fuer die Uebersicht. */
function kuZiel(b) {
  if (b.art === 'rad') return t('ku.zielRad', { min: b.minuten });
  let z;
  if (b.art === 'takt') z = t('ku.zielTakt', { runden: b.runden, n: b.wdh, s: b.takt });
  else if (b.art === 'zeit') z = t(b.seiten ? 'ku.zielZeitSeite' : 'ku.zielZeit', { saetze: b.saetze, s: b.sek });
  else z = t(b.seiten ? 'ku.zielSaetzeSeite' : 'ku.zielSaetze', { saetze: b.saetze, n: b.wdh });
  const last = kuLastText(b);
  return last ? `${z} · ${last}` : z;
}

/** Links oder Rechts, gross auf der Buehne; beim Halo die Kreisrichtung. */
function kuSeiteText(a) {
  if (!a.seite) return '';
  const richtung = (KU.UEBUNGEN[a.b.u[0]] || {}).richtung;
  return t(`ku.${a.seite === 1 ? 'links' : 'rechts'}${richtung ? 'Her' : ''}`);
}

/** Der Bildstreifen einer Uebung aus dem Bogen assets/pixel/figuren.png (tools/pixel.mjs). */
function kuFigurHtml(id) {
  const f = id && KU.figur(id);
  if (!f) return '';
  const bilder = Array.from({ length: f.n }, (_, i) => `<figure><span class="fig-bild" style="--i:${f.start + i};--n:${f.gesamt}"></span>
    <figcaption>${escHtml(t(`ku.fig.${id}.${i}`))}</figcaption></figure>`).join('');
  return `<div class="fig${f.n > 3 ? ' viele' : ''}" role="img" aria-label="${escHtml(t(`ku.fig.${id}.alt`))}">${bilder}</div>`;
}

/** Wie die Bewegung geht und was oft schief laeuft, fuer die Uebungen eines Bausteins. */
function kuHilfeHtml(b, kopf) {
  const teile = b.u.map(id => {
    const u = KU.UEBUNGEN[id];
    if (!u || !u.schritte) return '';
    return `<div class="u"><b>${escHtml(u.name)}</b>${kuFigurHtml(u.bild)}
      <ol>${u.schritte.map(x => `<li>${escHtml(x)}</li>`).join('')}</ol>
      <p class="fehler">${escHtml(t('ku.hilfe.fehler'))}: ${escHtml(u.fehler.join(' · '))}</p></div>`;
  }).join('');
  return teile ? `<h3>${escHtml(kopf)}</h3>${teile}` : '';
}

/** Was beim Umbau zu tun ist: vom Rad runter, Kugel laden, zur Strecke. */
function kuUmbauText(a) {
  const kg = kuKugeln[KU.kugelSchluessel(a.b)];
  return a.arten.map(x => x === 'kugel'
    ? (kg && !a.b.warm ? t('ku.umbau.kugel', { kg: kuKg(kg) }) : t('ku.umbau.kugelOhne', { last: kuLastText(a.b) }))
    : t(`ku.umbau.${x}`)).join(' ');
}

/** Die Scheiben fuer die neue Kugel, wenn am Ort Zahlen stehen. */
function kuUmbauLadung(a) {
  const kg = kuKugeln[KU.kugelSchluessel(a.b)];
  const ort = ladeOrt('kugelBasis');
  return a.arten.includes('kugel') && kg && ort ? ladeHtml('kugel', G.kugelLaden(kg, ort)) : '';
}

function renderKurs() {
  const e = kuEinheit;
  if (!e) return;
  $('ku-tag').textContent = t('ku.tag', { woche: e.woche, tag: e.tag });
  $('ku-lead').textContent = `${t(`ku.phase.${e.phase}`)} — ${t(`ku.phase.${e.phase}.text`)}`;

  const hinweise = [];
  if (e.testId) hinweise.push(t(`ku.test.${e.testId}`));
  else if (e.entlastung) hinweise.push(t('ku.entlastung'));
  $('ku-hinweise').innerHTML = hinweise.map(x => `<p class="lead">${escHtml(x)}</p>`).join('');
  renderKuRad();
  renderKuWatch();

  kuUebersicht();

  renderKugeln();
  $('ku-bloecke').innerHTML = e.bloecke.map((b, i) => `
    <details class="info">
      <summary>${i + 1} · ${escHtml(KU.blockName(b))} <span class="fine" data-bz="${i}">${escHtml(kuZiel(b))}</span></summary>
      <div class="body">${b.u.map(id => {
        const u = KU.UEBUNGEN[id];
        return `<p class="tagline"><b>${escHtml(u.name)}: ${escHtml(u.cue)}</b></p>
          <p>${escHtml(u.erklaerung)}</p>
          <div class="kv"><span class="k">${t('bib.standard')}</span><span class="v">${escHtml(u.standard)}</span></div>
          <div class="kv"><span class="k">${t('up.leichter')}</span><span class="v">${escHtml(u.leichter.join(' · '))}</span></div>
          <div class="kv"><span class="k">${t('up.schwerer')}</span><span class="v">${escHtml(u.schwerer.join(' · '))}</span></div>`;
      }).join('')}</div>
    </details>`).join('');
}

/* ---------- Die laufende Einheit ---------- */

function kuStartLauf() {
  if (!kuEinheit) return;
  kuAblauf = KU.ablauf(kuEinheit, { kugeln: kuKugeln });
  kuIndex = 0;
  kuPausiert = false;
  kuGesamt = 0;
  kuGeschafft = true;
  $('ku-plan').hidden = true;
  $('ku-lauf').hidden = false;
  $('ku-ende').hidden = true;
  kuZeigeSchritt();
}

function kuZeigeSchritt() {
  const a = kuAblauf[kuIndex];
  if (!a) return kuEnde();
  const satz = a.art === 'satz', takt = a.art === 'takt', zeit = a.art === 'zeit', rad = a.art === 'rad';
  const umbau = a.art === 'umbau', pause = a.art === 'pause';
  const wechsel = pause && a.grund === 'wechsel';
  const ruhe = pause || umbau;
  const gesamt = kuEinheit.bloecke.length;
  kuSchritt = 0;
  $('ku-buehne').classList.toggle('pause', ruhe);
  $('ku-fertig').hidden = !satz;
  const teil = rad ? t('ku.rad.teil', { n: a.nr, gesamt: a.von }) : t(takt ? 'ku.runde' : 'ku.satz', { n: a.nr, gesamt: a.von });
  $('ku-runde').textContent = umbau ? t('ku.umbau.teil', { n: a.block + 1, gesamt }) : `${t('ku.baustein', { n: a.block + 1, gesamt })} · ${teil}`;
  $('ku-was').textContent = umbau ? t('ku.umbau') : wechsel ? t('ku.wechselJetzt') : pause ? t('ku.pauseJetzt') : rad ? t(`ku.rad.${a.phase}`) : KU.blockName(a.b);

  // Links oder Rechts und die Wiederholungen gross; die Uhr nur dort gross, wo sie zaehlt.
  const seite = ruhe || rad ? '' : kuSeiteText(a);
  $('ku-seite').hidden = !seite;
  $('ku-seite').textContent = seite;
  const last = ruhe || rad ? '' : kuLastText(a.b);
  $('ku-wdh').hidden = !(satz || takt);
  $('ku-wdh').innerHTML = satz || takt
    ? `<span class="n">${a.b.wdh}</span><span class="x">${escHtml(t('ku.wdhEinheit'))}${last ? ` · ${escHtml(last)}` : ''}</span>${takt ? `<span class="x takt">${escHtml(t('ku.takt.alle', { s: a.sekunden }))}</span>` : ''}` : '';
  $('ku-uhr').className = `uhr num${satz ? ' klein' : takt ? ' mittel' : ''}`;

  let cue = '';
  if (umbau) cue = kuUmbauText(a);
  else if (wechsel) cue = t('ku.wechselCue', { seite: kuSeiteText(a) });
  else if (rad) cue = t(`ku.rad.cue.${a.phase}`);
  else if (zeit) {
    const hand = (KU.UEBUNGEN[a.b.u[0]] || {}).strecke && a.seite ? ` ${t(`ku.hand.${a.seite === 1 ? 'links' : 'rechts'}`)}.` : '';
    cue = `${t('ku.jetztGehen', { s: a.sekunden })}${hand}${last ? ` ${last}.` : ''}`;
  } else if (!pause) cue = KU.UEBUNGEN[a.b.u[0]].cue;
  $('ku-cue').textContent = cue;
  $('ku-ladung').innerHTML = umbau ? kuUmbauLadung(a) : '';

  const naechster = kuAblauf.slice(kuIndex + 1).find(x => x.art !== 'pause' && x.art !== 'umbau');
  // Nach dem Rad sagt die Buehne an, was kommt; zwischen den Radteilen waere es Laerm.
  const ansage = naechster && (umbau || (pause && !wechsel) || (rad && naechster.art !== 'rad'));
  $('ku-danach').textContent = ansage ? t('up.danach', { name: KU.blockName(naechster.b) }) : '';

  // Der Platz unter der Buehne: in Pausen und Umbauten die naechste Uebung, sonst die jetzige.
  let hilfe = '';
  if (!rad) {
    if ((umbau || (pause && !wechsel)) && naechster) hilfe = kuHilfeHtml(naechster.b, t('ku.hilfe.naechste', { name: KU.blockName(naechster.b) }));
    else if (!ruhe || wechsel) hilfe = kuHilfeHtml(a.b, t('ku.hilfe.jetzt'));
  }
  $('ku-hilfe').innerHTML = hilfe;

  if (takt || ruhe || zeit || rad) {
    kuRest = a.sekunden;
    $('ku-uhr').textContent = kuRest;
  } else {
    $('ku-uhr').textContent = kuZeit(0);   // Stoppuhr, zaehlt hoch
  }
  $('ku-gesamt').textContent = t('ku.gesamt', { zeit: kuZeit(kuGesamt) });
  kuSignal(a);
  kuTicke();
  sichereKurs();
}

/** Eine Uhr fuer alles: Gesamtzeit, Stoppuhr bei Saetzen, Countdown bei Takt, Pause und Tragen. */
function kuTicke() {
  if (kuTimer) return;
  kuTimer = setInterval(() => {
    if (kuPausiert) return;
    const a = kuAblauf[kuIndex];
    if (!a) return;
    kuGesamt++; kuSchritt++;
    $('ku-gesamt').textContent = t('ku.gesamt', { zeit: kuZeit(kuGesamt) });
    if (a.art === 'satz') { $('ku-uhr').textContent = kuZeit(kuSchritt); return; }
    kuRest--;
    $('ku-uhr').textContent = Math.max(0, kuRest);
    if (kuRest === 3 && (a.art === 'pause' || a.art === 'umbau' || a.art === 'rad')) {   // Vorwarnung, ebenfalls unabhaengig vom Leise-Schalter
      if (navigator.vibrate) navigator.vibrate(60);
      toene([660], 120, 0.8);
    }
    if (kuRest <= 0) { kuIndex++; kuZeigeSchritt(); }
  }, 1000);
}

function kuEnde(bewVorbelegt = null) {
  kuStopp();
  kuSignal({ art: 'ende' });
  $('ku-lauf').hidden = true;
  $('ku-ende').hidden = false;
  $('ku-geschafft').hidden = !(kuEinheit && kuEinheit.testId);
  kuGeschafftZeigen();
  // Jede Kugel einzeln bewerten, vorbelegt mit "passend": ein Tipp zum Speichern reicht.
  kuBew = {};
  for (const b of KU.kugelBausteine(kuEinheit)) kuBew[b.schluessel] = (bewVorbelegt && KU.bewertungOk(bewVorbelegt[b.schluessel])) ? bewVorbelegt[b.schluessel] : 'passend';
  renderKuBewertung();
  $('ku-ende-watch').hidden = !kuWatch();
  $('ku-ende-watch').textContent = kuWatch() ? t('ku.watch.ende') : '';
  window.scrollTo(0, 0);
}

function renderKuBewertung() {
  const bs = KU.kugelBausteine(kuEinheit);
  $('ku-bew').innerHTML = bs.map(b => `
    <div class="ku-bew" data-k="${escHtml(b.schluessel)}">
      <span class="name">${escHtml(b.name)}${kuKugeln[b.schluessel] ? ` · ${escHtml(kuKg(kuKugeln[b.schluessel]))}` : ''}</span>
      <div class="up-steuer">${KU.BEWERTUNGEN.map(x =>
        `<button class="btn ghost${kuBew[b.schluessel] === x ? ' an' : ''}" data-b="${x}">${escHtml(t(`ku.b.${x}`))}</button>`).join('')}</div>
    </div>`).join('');
  $('ku-bew').querySelectorAll('.ku-bew').forEach(zeile => zeile.querySelectorAll('[data-b]').forEach(knopf => {
    knopf.onclick = () => {
      kuBew[zeile.dataset.k] = knopf.dataset.b;
      zeile.querySelectorAll('[data-b]').forEach(x => x.classList.toggle('an', x === knopf));
      sichereKurs();
    };
  }));
}

function kuGeschafftZeigen() {
  document.querySelectorAll('#ku-geschafft [data-ges]').forEach(b =>
    b.classList.toggle('an', (b.dataset.ges === '1') === kuGeschafft));
}

async function kuSpeichern() {
  const e = kuEinheit;
  if (!e) return;
  const bewertungen = KU.bereinigeBewertungen(kuBew, e);
  const bewertung = KU.gesamtBewertung(bewertungen);
  $('ku-ende').hidden = true;
  $('ku-plan').hidden = false;
  kuRadWahl = null;
  const log = {
    date: P.ymd(new Date()),
    type: 'kurs',
    kurs: KU.KURS_ID,
    woche: e.woche,
    tag: e.tag,
    einheit: KU.zustand(geladeneLogs()).einheit,
    label: KU.label(e),
    dauerSekunden: Math.max(60, kuGesamt),
    bewertung,
    finished: new Date().toISOString()
  };
  if (Object.keys(bewertungen).length) log.bewertungen = bewertungen;
  const kugeln = KU.bereinigeKugeln(kuKugeln, e);
  if (Object.keys(kugeln).length) log.kugeln = kugeln;
  if (e.testId) { log.test = e.testId; log.geschafft = kuGeschafft; }
  const ort = ortName();
  if (ort) log.ort = ort;
  const vorherHist = state.history || [];
  // Wie beim Jam: steht in der Historie, ruehrt aber weder Arbeitsgewichte
  // noch den A/B-Wechsel an.
  state = P.applyLog(state, config, log);
  S.cache({ state });
  alleLogs = geladeneLogs().concat([log]);
  S.cacheLogs(alleLogs);

  const z = KU.zustand(geladeneLogs());
  // Der Erfolg haengt nur an den eigenen Logs, nicht am Netz: er steht immer da.
  const n = z.absolviert;
  const meilen = [];
  if (n === 1) meilen.push(t('ku.erfolg.erste'));
  if (!z.fertig && n % KU.PRO_WOCHE === 0) meilen.push(t('ku.erfolg.woche', { woche: n / KU.PRO_WOCHE }));
  const ph = KU.PHASEN.find(p => n === p.bis * KU.PRO_WOCHE);
  if (ph && !z.fertig) meilen.push(t('ku.erfolg.phase', { phase: t(`ku.phase.${ph.id}`) }));
  $('done-body').innerHTML = `
    <div class="card ku-erfolg">
      <div class="kicker">${escHtml(t('ku.erfolg.kicker'))}</div>
      <div class="name">${escHtml(t('ku.erfolg.titel', { n, gesamt: KU.WOCHEN * KU.PRO_WOCHE }))}</div>
      ${kursLeisteHtml(n)}
      ${meilen.map(m => `<p class="spruch">${escHtml(m)}</p>`).join('')}
    </div>
    <div class="card">
      <div class="kicker">${escHtml(log.date)} · ${t('hist.kurs')}</div>
      <div class="name">${escHtml(t('ku.tag', { woche: e.woche, tag: e.tag }))}</div>
      <ul>${e.bloecke.filter(b => !b.warm).map(b =>
        `<li><span>${escHtml(KU.blockName(b))}</span><span>${escHtml(kuZiel(b))}</span></li>`).join('')}</ul>
    </div>
    <p class="spruch">${escHtml(z.fertig ? t('ku.fertigKurs') : t('ku.naechste', { woche: z.woche, tag: z.tag }))}</p>
    <div id="done-aufnaeher"></div>`;
  stravaLog = log;
  show('done');
  if (!upLeise()) toene([660, 880]);
  if (navigator.vibrate) navigator.vibrate([180, 90, 180]);

  try {
    await commitKurs(log);
    banner(t('ku.abgeschlossen'), 'ok');
    // Mit der Watch steht die Einheit schon in intervals.icu; dann nichts doppelt schicken.
    if (!kuWatch() && icuAktiv()) ICU.queuePush(log);
  } catch { S.queue(log); banner(t('msg.keinNetz'), '', 6000); }
  kuEinheit = null;
  ZW.loescheArt('kurs');
  zeigeNeueAufnaeher(log, vorherHist);
}

async function commitKurs(log) {
  let path = `${S.LOG_DIR}/${log.date}-kurs.json`;
  let n = 2;
  while (await S.readFile(path)) path = `${S.LOG_DIR}/${log.date}-kurs-${n++}.json`;
  await S.writeFile(path, log, `Kettlebell-Kurs ${log.woche}${log.tag} am ${log.date}`);
  const cur = await S.readFile('state.json');
  await S.writeFile('state.json', state, `Zustand nach Kurs ${log.date}`, cur ? cur.sha : stateSha);
}

$('go-kurs').onclick = starteKurs;
$('ku-back').onclick = () => { kuStopp(); renderKursKnopf(); show('home'); };
$('ku-start').onclick = kuStartLauf;
$('ku-fertig').onclick = () => { kuIndex++; kuZeigeSchritt(); };
$('ku-weiter').onclick = () => { kuIndex++; kuZeigeSchritt(); };
$('ton-test').onclick = tonTest;
$('ku-pause').onclick = () => {
  kuPausiert = !kuPausiert;
  $('ku-pause').textContent = kuPausiert ? t('up.fortsetzen') : t('up.pausieren');
};
$('ku-abbruch').onclick = () => {
  if (!confirm(t('ku.abbrechenFrage'))) return;
  kuStopp();
  ZW.loescheArt('kurs');
  $('ku-lauf').hidden = true;
  $('ku-plan').hidden = false;
};
$('ku-speichern').onclick = kuSpeichern;
$('kurs-karte').onclick = starteKurs;
$('ku-geschafft').querySelectorAll('[data-ges]').forEach(b => {
  b.onclick = () => { kuGeschafft = b.dataset.ges === '1'; kuGeschafftZeigen(); sichereKurs(); };
});

/* ========================= Kettlebell Mosh Pit =========================
   Das Folgeprogramm nach dem Kurs: drei feste Lifts, doppelte Progression
   (js/moshpit.js). Das Ziel folgt aus den Logs; hier wird nur eingetragen,
   mit welcher Kugel du gearbeitet hast, und abgehakt.                      */

let mpEinheit = null, mpWerte = {}, mpGesamt = 0, mpTimer = null, mpRest = 0, mpPause = false;

const mpStopp = () => { clearInterval(mpTimer); mpTimer = null; mpPause = false; $('mp-leiste').hidden = true; };

function renderMoshKnopf() {
  const sichtbar = KU.zustand(geladeneLogs()).fertig || MP.moshLogs(geladeneLogs()).length > 0;
  $('go-mosh').hidden = !sichtbar;
}

function starteMosh() {
  mpStopp();
  mpEinheit = MP.naechste(geladeneLogs());
  mpGesamt = 0;
  mpWerte = {};
  for (const l of mpEinheit.lifts) mpWerte[l.id] = { kg: l.kg || 0, reps: l.reps, erledigt: Array(mpEinheit.saetze).fill(false) };
  renderMosh();
  show('mosh');
}

const mpZiel = (l, w) => t(l.seiten ? 'mp.zielSeite' : 'mp.ziel', { saetze: mpEinheit.saetze, reps: w.reps }) + (w.kg ? ` · ${kuKg(w.kg)}` : '');

/** Pit-Serie und Weg zur naechsten Flamme, aus den Logs. Leer, solange keine Serie laeuft. */
function mpSerieText() {
  const n = MP.serie(geladeneLogs());
  if (!n) return '';
  const ziel = MP.serieZiel(n, M.PIT_SERIE_STUFEN);
  return t('mp.serieStand', { n }) + (ziel ? ' ' + t('mp.serieNoch', { noch: ziel.noch }) : '');
}

function renderMosh() {
  const neu = mpEinheit.lifts.some(l => l.neu && !l.kg);
  $('mp-hinweis').innerHTML = neu ? `<p class="lead">${escHtml(t('mp.neu'))}</p>` : '';
  const serie = mpSerieText();
  $('mp-serie').textContent = serie;
  $('mp-serie').hidden = !serie;
  $('mp-leiter').textContent = t('mp.leiter', { leiter: MP.LEITER.join(' · '), kg: MP.SCHRITT_KG });
  $('mp-lifts').innerHTML = mpEinheit.lifts.map(l => {
    const w = mpWerte[l.id];
    const u = KU.UEBUNGEN[l.id];
    return `<div class="mp-lift" data-l="${l.id}">
      <div class="h"><span class="name">${escHtml(u.name)}</span><span class="fine" data-ziel>${escHtml(mpZiel(l, w))}</span></div>
      <p class="mp-ansage">${escHtml(t('mp.a.' + l.id))}</p>
      <p class="fine">${escHtml(u.cue)}</p>
      <div class="zeile"><span class="lbl">${escHtml(t('mp.kugel'))}</span>
        <button class="btn ghost" data-f="kg" data-d="-1" aria-label="${escHtml(t('ku.leichter'))}">−</button>
        <input type="number" inputmode="decimal" min="0" max="${KU.KUGEL_MAX}" step="${KU.KUGEL_SCHRITT}" data-i="kg" value="${w.kg || ''}" placeholder="kg" aria-label="${escHtml(u.name)} kg">
        <button class="btn ghost" data-f="kg" data-d="1" aria-label="${escHtml(t('ku.schwerer'))}">+</button></div>
      <div class="zeile"><span class="lbl">${escHtml(t('mp.wdh'))}</span>
        <button class="btn ghost" data-f="reps" data-d="-1" aria-label="${escHtml(t('mp.weniger'))}">−</button>
        <input type="number" inputmode="numeric" min="1" max="200" step="1" data-i="reps" value="${w.reps}" aria-label="${escHtml(u.name)} ${escHtml(t('mp.wdh'))}">
        <button class="btn ghost" data-f="reps" data-d="1" aria-label="${escHtml(t('mp.mehr'))}">+</button></div>
      <div class="mp-saetze">${w.erledigt.map((x, i) => `<button class="btn ghost ${x ? 'an' : ''}" data-s="${i}" aria-pressed="${x}">${escHtml(t('mp.satz', { n: i + 1 }))}</button>`).join('')}</div>
    </div>`;
  }).join('');

  $('mp-lifts').querySelectorAll('.mp-lift').forEach(karte => {
    const id = karte.dataset.l, l = mpEinheit.lifts.find(x => x.id === id), w = mpWerte[id];
    const zeige = () => { karte.querySelector('[data-ziel]').textContent = mpZiel(l, w); };
    const setze = (feld, wert) => {
      if (feld === 'kg') { w.kg = Math.max(0, Math.min(KU.KUGEL_MAX, Math.round(wert * 2) / 2)); karte.querySelector('[data-i="kg"]').value = w.kg || ''; }
      else { w.reps = Math.max(1, Math.min(200, Math.round(wert) || 1)); karte.querySelector('[data-i="reps"]').value = w.reps; }
      zeige();
      sichereMosh();
    };
    karte.querySelectorAll('[data-i]').forEach(f => { f.onchange = () => setze(f.dataset.i, Number(String(f.value).replace(',', '.')) || 0); });
    karte.querySelectorAll('[data-f]').forEach(b => {
      b.onclick = () => setze(b.dataset.f, (w[b.dataset.f] || 0) + Number(b.dataset.d) * (b.dataset.f === 'kg' ? KU.KUGEL_SCHRITT : 1));
    });
    karte.querySelectorAll('[data-s]').forEach(b => {
      b.onclick = () => {
        const i = Number(b.dataset.s);
        w.erledigt[i] = !w.erledigt[i];
        b.classList.toggle('an', w.erledigt[i]);
        b.setAttribute('aria-pressed', String(w.erledigt[i]));
        if (w.erledigt[i] && w.erledigt.some(x => !x)) mpPauseStart();
        mpUhr();
        sichereMosh();
      };
    });
  });
}

/** Eine Uhr: zaehlt die Gesamtzeit ab dem ersten Satz und laesst die Pause herunter. */
function mpUhr() {
  if (mpTimer) return;
  mpTimer = setInterval(() => {
    mpGesamt++;
    if (mpPause) {
      mpRest--;
      $('mp-pause-zeit').textContent = Math.max(0, mpRest);
      if (mpRest === 3) upSignal(false);
      if (mpRest <= 0) { mpPause = false; $('mp-leiste').hidden = true; upSignal(true); }
    }
  }, 1000);
}

function mpPauseStart() {
  mpPause = true;
  mpRest = mpEinheit.pause;
  $('mp-pause-zeit').textContent = mpRest;
  $('mp-leiste').hidden = false;
}

async function mpSpeichern() {
  if (!mpEinheit) return;
  const roh = mpEinheit.lifts.map(l => {
    const w = mpWerte[l.id];
    return { lift: l.id, kg: w.kg, reps: w.reps, sets: mpEinheit.saetze, erledigt: w.erledigt.filter(Boolean).length };
  });
  const uebungen = MP.bereinigeLifts(roh);
  if (!uebungen.length) { banner(t('mp.keineKugel'), '', 4000); return; }
  mpStopp();
  const log = {
    date: P.ymd(new Date()),
    type: 'moshpit',
    label: MP.label({ saetze: mpEinheit.saetze, lifts: uebungen }),
    dauerSekunden: Math.max(60, mpGesamt),
    uebungen,
    finished: new Date().toISOString()
  };
  const ort = ortName();
  if (ort) log.ort = ort;
  const vorherHist = state.history || [];
  state = P.applyLog(state, config, log);
  S.cache({ state });
  alleLogs = geladeneLogs().concat([log]);
  S.cacheLogs(alleLogs);

  const naechste = MP.naechste(geladeneLogs()).lifts
    .map(l => `${KU.UEBUNGEN[l.id].name} ${l.reps}${l.kg ? ` @ ${kuKg(l.kg)}` : ''}`).join(' · ');
  $('done-body').innerHTML = `
    <div class="card">
      <div class="kicker">${escHtml(log.date)} · ${t('hist.moshpit')}</div>
      <div class="name">${escHtml(t('mp.titel'))}</div>
      <ul>${uebungen.map(u => `<li><span>${escHtml(MP.liftName(u.lift))}</span><span>${u.sets} × ${u.reps} · ${escHtml(kuKg(u.kg))} · ${escHtml(u.geschafft ? t('mp.ok') : t('mp.nicht'))}</span></li>`).join('')}</ul>
    </div>
    <p class="spruch">${escHtml(t(MP.schluss(log.date, uebungen.every(u => u.geschafft))))}</p>
    ${mpSerieText() ? `<p class="spruch">${escHtml(mpSerieText())}</p>` : ''}
    <p class="spruch">${escHtml(t('mp.naechste', { liste: naechste }))}</p>
    <div id="done-aufnaeher"></div>`;
  stravaLog = log;
  show('done');
  if (!upLeise()) toene([660, 880]);
  if (navigator.vibrate) navigator.vibrate([180, 90, 180]);

  try {
    await commitMosh(log);
    banner(t('mp.abgeschlossen'), 'ok');
    if (ICU.pushAktiv() && ICU.isConfigured()) ICU.queuePush(log);
  } catch { S.queue(log); banner(t('msg.keinNetz'), '', 6000); }
  mpEinheit = null;
  ZW.loescheArt('mosh');
  renderMoshKnopf();
  zeigeNeueAufnaeher(log, vorherHist);
}

async function commitMosh(log) {
  let path = `${S.LOG_DIR}/${log.date}-moshpit.json`;
  let n = 2;
  while (await S.readFile(path)) path = `${S.LOG_DIR}/${log.date}-moshpit-${n++}.json`;
  await S.writeFile(path, log, `Mosh Pit am ${log.date}`);
  const cur = await S.readFile('state.json');
  await S.writeFile('state.json', state, `Zustand nach Mosh Pit ${log.date}`, cur ? cur.sha : stateSha);
}

$('go-mosh').onclick = starteMosh;
$('mp-back').onclick = () => {
  const angefangen = mpEinheit && Object.values(mpWerte).some(w => w.erledigt.some(Boolean));
  if (angefangen && !confirm(t('mp.abbrechenFrage'))) return;
  mpStopp(); mpEinheit = null; ZW.loescheArt('mosh'); renderKursKnopf(); show('home');
};
$('mp-fertig').onclick = mpSpeichern;
$('mp-weiter').onclick = () => { mpPause = false; $('mp-leiste').hidden = true; };

/* ========================= Curls for the Girls =========================
   Die Spasseinheit fuer die Arme (js/curls.js): acht Tracks, Gewicht frei,
   keine Folgen fuer das Programm. Hier wird nur abgehakt.                  */

let cuEinheit = null, cuWerte = {}, cuGesamt = 0, cuTimer = null, cuRest = 0, cuPause = false;

const cuStopp = () => { clearInterval(cuTimer); cuTimer = null; cuPause = false; $('cu-leiste').hidden = true; };

function starteCurls() {
  cuStopp();
  cuEinheit = CU.einheit(gymGeraete());
  cuGesamt = 0;
  cuWerte = {};
  for (const tr of cuEinheit.tracks) cuWerte[tr.id] = Array(tr.saetze).fill(false);
  renderCurls();
  show('curls');
}

/** Name der Uebung: Bewegung plus Werkzeug, oder der Ersatz ohne Geraet. */
const cuName = tr => t('cu.p.' + tr.muster, { w: tr.werkzeug ? t('cu.w.' + tr.werkzeug) : '' });

function cuZiel(tr) {
  const z = tr.ziel;
  if (z.typ === 'reps') return t(z.seiten ? 'cu.ziel.seite' : 'cu.ziel.reps', { saetze: tr.saetze, n: z.n });
  if (z.typ === 'halten') return t('cu.ziel.halten', { saetze: tr.saetze, s: z.s });
  return t('cu.ziel.' + z.typ, { saetze: tr.saetze });
}

const cuStand = () => cuEinheit.tracks.map(tr => ({ id: tr.id, erledigt: cuWerte[tr.id].filter(Boolean).length }));

/** Haar-o-Meter: Zahl und Balken folgen den abgehakten Saetzen. */
function cuHaarZeigen() {
  const cm = CU.haarHoehe(cuStand());
  $('cu-haar-wert').textContent = t('cu.cm', { n: cm });
  $('cu-haar-balken').style.width = `${Math.round(100 * cm / CU.HAAR_MAX)}%`;
  $('cu-maehne').className = `cu-pix cu-maehne s${CU.maehneStufe(cm)}`;
}

function renderCurls() {
  $('cu-tracks').innerHTML = cuEinheit.tracks.map((tr, i) => `<div class="mp-lift cu-track" data-tr="${tr.id}">
      <div class="${tr.id === 'ballade' ? 'cu-ballade-kopf' : ''}">
      <div class="${tr.id === 'ballade' ? 'text' : ''}">
      <div class="h"><span class="name">${i + 1}. ${escHtml(t('cu.t.' + tr.id))}</span><span class="fine">${escHtml(cuZiel(tr))}</span></div>
      <p class="cu-ansage">${escHtml(t('cu.a.' + tr.id))}</p>
      </div>${tr.id === 'ballade' ? '<span class="cu-pix cu-feuerzeug" aria-hidden="true"></span>' : ''}
      </div>
      <p class="fine cu-rolle">${escHtml(t('cu.r.' + tr.id))}</p>
      <p class="cu-uebung">${escHtml(cuName(tr))}</p>
      <p class="fine">${escHtml(t('cu.c.' + tr.muster))}</p>
      <div class="mp-saetze">${cuWerte[tr.id].map((x, k) => `<button class="btn ghost ${x ? 'an' : ''}" data-s="${k}" aria-pressed="${x}">${escHtml(t('mp.satz', { n: k + 1 }))}</button>`).join('')}</div>
    </div>`).join('');

  $('cu-tracks').querySelectorAll('.cu-track').forEach(karte => {
    const tr = cuEinheit.tracks.find(x => x.id === karte.dataset.tr), werte = cuWerte[tr.id];
    karte.querySelectorAll('[data-s]').forEach(b => {
      b.onclick = () => {
        const k = Number(b.dataset.s);
        werte[k] = !werte[k];
        b.classList.toggle('an', werte[k]);
        b.setAttribute('aria-pressed', String(werte[k]));
        if (werte[k] && werte.some(x => !x)) cuPauseStart(tr.pause);
        cuUhr();
        cuHaarZeigen();
        sichereCurls();
      };
    });
  });
  cuHaarZeigen();
}

/** Eine Uhr: zaehlt die Gesamtzeit ab dem ersten Satz und laesst die Pause herunter. */
function cuUhr() {
  if (cuTimer) return;
  cuTimer = setInterval(() => {
    cuGesamt++;
    if (cuPause) {
      cuRest--;
      $('cu-pause-zeit').textContent = Math.max(0, cuRest);
      if (cuRest === 3) upSignal(false);
      if (cuRest <= 0) { cuPause = false; $('cu-leiste').hidden = true; upSignal(true); }
    }
  }, 1000);
}

function cuPauseStart(sekunden) {
  cuPause = true;
  cuRest = sekunden;
  $('cu-pause-zeit').textContent = cuRest;
  $('cu-leiste').hidden = false;
}

async function cuSpeichern() {
  if (!cuEinheit) return;
  const tracks = CU.bereinige(cuEinheit.tracks.map(tr => ({ id: tr.id, uebung: tr.uebung, erledigt: cuWerte[tr.id].filter(Boolean).length })));
  if (!tracks.some(x => x.erledigt > 0)) { banner(t('cu.nichts'), '', 4000); return; }
  cuStopp();
  const log = {
    date: P.ymd(new Date()),
    type: CU.TYP,
    label: CU.label(tracks),
    dauerSekunden: Math.max(60, cuGesamt),
    haar: CU.haarHoehe(tracks),
    tracks,
    finished: new Date().toISOString()
  };
  const ort = ortName();
  if (ort) log.ort = ort;
  const vorherHist = state.history || [];
  state = P.applyLog(state, config, log);
  S.cache({ state });
  alleLogs = geladeneLogs().concat([log]);
  S.cacheLogs(alleLogs);

  const alle = tracks.length === CU.TRACKS.length && tracks.every(x => x.geschafft);
  $('done-body').innerHTML = `
    <div class="card">
      <div class="kicker">${escHtml(log.date)} · ${t('hist.curls')}</div>
      <div class="name">${escHtml(t('cu.titel'))}</div>
      <ul>${tracks.map(x => `<li><span>${escHtml(t('cu.t.' + x.id))}</span><span>${escHtml(t('cu.saetze', { n: x.erledigt, m: x.saetze }))}</span></li>`).join('')}</ul>
    </div>
    <div class="cu-fertig-kopf"><span class="cu-pix cu-maehne s${CU.maehneStufe(log.haar)}" aria-hidden="true"></span>
      <p class="spruch" style="margin:0">${escHtml(t('cu.haarZeile', { n: log.haar }))} ${escHtml(t('cu.mal', { n: CU.curlsLogs(geladeneLogs()).length }))}</p></div>
    <p class="spruch">${escHtml(t(CU.schluss(log.date, alle)))}</p>
    <div id="done-aufnaeher"></div>`;
  show('done');
  if (!upLeise()) toene([660, 880]);
  if (navigator.vibrate) navigator.vibrate([180, 90, 180]);

  try {
    await commitCurls(log);
    banner(t('cu.abgeschlossen'), 'ok');
  } catch { S.queue(log); banner(t('msg.keinNetz'), '', 6000); }
  cuEinheit = null;
  ZW.loescheArt('curls');
  zeigeNeueAufnaeher(log, vorherHist);
}

async function commitCurls(log) {
  let path = `${S.LOG_DIR}/${log.date}-curls.json`;
  let n = 2;
  while (await S.readFile(path)) path = `${S.LOG_DIR}/${log.date}-curls-${n++}.json`;
  await S.writeFile(path, log, `Curls for the Girls am ${log.date}`);
  const cur = await S.readFile('state.json');
  await S.writeFile('state.json', state, `Zustand nach Curls ${log.date}`, cur ? cur.sha : stateSha);
}

$('go-curls').onclick = starteCurls;
$('cu-back').onclick = () => {
  const angefangen = cuEinheit && Object.values(cuWerte).some(w => w.some(Boolean));
  if (angefangen && !confirm(t('cu.abbrechenFrage'))) return;
  cuStopp(); cuEinheit = null; ZW.loescheArt('curls'); show('home');
};
$('cu-fertig').onclick = cuSpeichern;
$('cu-weiter').onclick = () => { cuPause = false; $('cu-leiste').hidden = true; };

/* ====================== Programm einrichten ======================
   Wer neu anfaengt, hat noch keine config.json. Frueher stand hier eine
   Fehlermeldung und der Hinweis, die Datei von Hand zu schreiben — samt
   der Falle, dass week.slots nicht optional ist. Jetzt fragt die App das
   Wenige, was sie braucht, und legt die Datei selbst an.               */

let entwurf = null;

function zeigeEinrichten() {
  entwurf = entwurf || E.standardEntwurf();
  renderEinrichten();
  show('einrichten');
}

function renderEinrichten() {
  document.querySelectorAll('#ein-art button').forEach(b => b.classList.toggle('an', b.dataset.art === (entwurf.art || 'klassisch')));
  document.querySelectorAll('.stangen button').forEach(b =>
    b.classList.toggle('an', Number(b.dataset.bar) === entwurf.bar));

  $('ein-lifts').innerHTML = entwurf.lifts.map((l, i) => `
    <div class="ein-lift">
      <input class="ein-name" data-i="${i}" type="text" value="${escHtml(l.name)}" autocomplete="off">
      <label class="ein-kg">
        <input class="ein-start" data-i="${i}" type="number" inputmode="decimal"
               step="2.5" min="0" value="${escHtml(l.start)}">
        <span>kg</span>
      </label>
    </div>`).join('');
  $('ein-lifts').querySelectorAll('.ein-name').forEach(el => {
    el.oninput = () => { entwurf.lifts[+el.dataset.i].name = el.value; };
  });
  $('ein-lifts').querySelectorAll('.ein-start').forEach(el => {
    el.oninput = () => { entwurf.lifts[+el.dataset.i].start = el.value === '' ? '' : Number(el.value); };
  });

  // nr 1..7 ist Montag..Sonntag; die Schluessel folgen Date.getDay(),
  // wo der Sonntag die Null ist.
  const tage = (box, gewaehlt) => box.innerHTML = E.TAGE.map(tg =>
    `<button data-tag="${tg.nr}" class="${gewaehlt.includes(tg.nr) ? 'an' : ''}">${
      escHtml(t('tag.' + (tg.nr % 7)))}</button>`).join('');
  tage($('ein-krafttage'), entwurf.krafttage);
  tage($('ein-radtage'), entwurf.radtage);

  const umschalten = (box, feld) => box.querySelectorAll('button').forEach(b => {
    b.onclick = () => {
      const nr = Number(b.dataset.tag);
      entwurf[feld] = entwurf[feld].includes(nr)
        ? entwurf[feld].filter(x => x !== nr)
        : [...entwurf[feld], nr].sort((x, y) => x - y);
      // Ein Tag gehoert nur einer Sorte — sonst stuenden zwei Einheiten
      // uebereinander und der Plan waere nicht mehr lesbar.
      const anderes = feld === 'krafttage' ? 'radtage' : 'krafttage';
      entwurf[anderes] = entwurf[anderes].filter(x => x !== nr);
      renderEinrichten();
    };
  });
  umschalten($('ein-krafttage'), 'krafttage');
  umschalten($('ein-radtage'), 'radtage');

  const fehler = E.pruefeEntwurf(entwurf);
  $('ein-fehler').innerHTML = fehler.length
    ? `<p class="fine" style="color:var(--rot)">${fehler.map(f => escHtml(t('ein.fehler.' + f))).join('<br>')}</p>`
    : '';
  $('ein-anlegen').disabled = fehler.length > 0;
}

document.querySelectorAll('.stangen button').forEach(b => {
  b.onclick = () => { entwurf.bar = Number(b.dataset.bar); renderEinrichten(); };
});
document.querySelectorAll('#ein-art button').forEach(b => { b.onclick = () => { entwurf.art = b.dataset.art; renderEinrichten(); }; });
$('ein-leer').onclick = () => {
  entwurf.lifts = entwurf.lifts.map(l => ({ ...l, start: entwurf.bar }));
  renderEinrichten();
};
$('ein-anlegen').onclick = async () => {
  if (E.pruefeEntwurf(entwurf).length) return;
  try {
    banner(t('ein.legtAn'), '', 0);
    const art = entwurf.art || 'klassisch';
    const neu = E.baueConfig({ ...entwurf, altHerren: art === 'schonend' });
    // Frisch nachsehen: liegt inzwischen doch eine config.json da, waere ein
    // blindes Schreiben ein Ueberschreiben fremder Arbeit.
    const da = await S.readFile('config.json');
    if (da) { banner(t('msg.gespeichert'), 'ok'); return load(); }
    await S.writeFile('config.json', neu, 'Programm angelegt');
    banner(t('ein.fertig'), 'ok');
    entwurf = null;
    await load();
    if (art === 'tour') oeffneBau('einrichten');
  } catch (e) {
    banner(e.message, 'err', 8000);
  }
};

/* =============================== Jam ===============================
   Bewusst getrennt vom 5x5: es wird als eigener Typ geloggt und beruehrt
   weder Arbeitsgewichte noch den A/B-Wechsel.                          */

function starteWod(seed) {
  wodSeed = seed >>> 0;
  wod = WOD.generateWod(state, wodSeed, config, gymGeraete());
  // Neu wuerfeln bleibt zu zweit, aber die Zaehler fangen von vorn an.
  if (jamZweier) jamZweier = WOD.zweierNeu(jamZweier.start);
  swSek = 0; stopUhr();
  ZW.loescheArt('jam');
  $('sw-time').textContent = '0:00';
  $('wod-finish').disabled = true;
  renderWod();
  show('wod');
}

/* ================= Orte und Geraete =================
   Der gewaehlte Ort liegt bewusst im Browser, nicht im Repo: er sagt, wo du
   gerade stehst, nicht wer du bist. Das Handy geht mit ins Studio, der
   Rechner bleibt daheim — beide haetten mit einem gemeinsamen Wert unrecht.
   Die Orte selbst gehoeren dagegen ins Repo, damit sie auf jedem Geraet
   gelten.                                                                  */

const GYM_KEY = 'setlist.gym';
const gymWahl = () => localStorage.getItem(GYM_KEY) || '';

/** Geraete am gewaehlten Ort, oder null fuer "keine Einschraenkung". */
function gymGeraete() {
  const id = gymWahl();
  if (!id || !G.gym(config, id)) return null;
  return G.aktiveGeraete(config, id);
}

/** Wie viele Jam-Bewegungen hier ueberhaupt gehen — inklusive der
 *  dauerhaft ausgeschlossenen, sonst verspricht die Zahl zu viel. */
function machbareAnzahl(geraete) {
  const aus = new Set((config && config.wod && config.wod.aus) || []);
  const moeglich = WOD.MOVES.filter(m => !aus.has(m.id));
  return { n: G.machbare(moeglich, geraete).length, gesamt: moeglich.length };
}

/**
 * Der Ort steht im Kopf, nicht in der Ansicht. Wo du gerade trainierst,
 * gilt fuer alles — nicht nur fuer den Jam —, und beim Reinkommen ins
 * Studio will man das umstellen, ohne erst irgendwo hineinzunavigieren.
 *
 * Ohne eingerichtete Orte bleibt der Knopf weg. Ein Schalter mit genau
 * einer Stellung ist kein Schalter.
 */
const ORT_KNOEPFE = ['gym-wahl', 'gym-wahl-wod', 'gym-wahl-session', 'gym-wahl-kurs', 'gym-wahl-mosh',
  'gym-wahl-curls', 'gym-wahl-unplugged', 'gym-wahl-mobkurs'];

/** Der Ort wechselt mitten in der Einheit: nur zeichnen, was am Ort haengt — der Plan bleibt. */
function ortGewechselt() {
  renderOrtKnopf();
  if (!$('view-wod').hidden) { starteWod(wodSeed); return; }   // Jam vor dem Start: gleicher Seed, anderer Vorrat
  if (!$('view-session').hidden && session) {
    renderSession();
    const w = $('waermsaetze-body');
    if (w) w.innerHTML = waermsaetzeHtml(session.lifts);
  } else if (!$('view-kurs').hidden) renderKugeln();
  else renderWodGymHinweis();
}

function renderOrtKnopf() {
  const orte = G.gyms(config);
  const gewaehlt = gymWahl();
  const o = orte.find(x => x.id === gewaehlt);
  const text = o ? o.name : t('gym.ueberall');

  for (const id of ORT_KNOEPFE) {
    const b = $(id);
    if (!b) continue;
    b.hidden = !orte.length;
    if (!orte.length) continue;
    b.textContent = text;
    b.classList.toggle('an', !!o);
    b.onclick = oeffneOrtPicker;
  }
}

function oeffneOrtPicker() {
  const dlg = $('ort-picker');
  const gewaehlt = gymWahl();
  const orte = [{ id: '', name: t('gym.ueberall') }, ...G.gyms(config)];

  $('ort-picker-opts').innerHTML = orte.map(o => {
    // Wie viele Bewegungen hier gehen, gehoert an die Auswahl: sonst waehlt
    // man einen Ort und merkt erst danach, dass kaum etwas uebrig bleibt.
    const g = o.id ? G.aktiveGeraete(config, o.id) : null;
    const zahl = g ? machbareAnzahl(g) : null;
    return `<button data-gym="${escHtml(o.id)}" class="${o.id === gewaehlt ? 'an' : ''}">
      <span class="n">${escHtml(o.name)}</span>
      <span class="z">${zahl ? escHtml(`${zahl.n}/${zahl.gesamt}`) : ''}</span>
    </button>`;
  }).join('');

  $('ort-picker-opts').querySelectorAll('button').forEach(b => {
    b.onclick = () => {
      dlg.close();
      localStorage.setItem(GYM_KEY, b.dataset.gym);
      ortGewechselt();
    };
  });
  dlg.showModal();
}

function renderWodGymHinweis() {
  const hinweis = $('wod-gym-hinweis');
  if (!hinweis) return;
  if (!G.gyms(config).length) { hinweis.innerHTML = ''; return; }
  const geraete = gymGeraete();
  if (!geraete) { hinweis.innerHTML = `<p class="fine">${t('gym.hinweis')}</p>`; return; }
  const { n, gesamt } = machbareAnzahl(geraete);
  hinweis.innerHTML = n < 2
    ? `<p class="fine" style="color:var(--rost)">${t('gym.zuWenig')}</p>`
    : `<p class="fine">${t('gym.machbar', { n, gesamt })}</p>`;
}

function renderWod() {
  renderOrtKnopf();
  renderWodGymHinweis();
  const mobility = C.mobilityDran(state) ? C.tagesAuswahl(VL.ohneGesperrte(MOBILITY, config), new Date(), 'mob') : null;
  $('wod-body').innerHTML = `
    <div id="wod-zweier-box"></div>
    <div class="card">
      <div class="kicker">${wod.dauer ? t('wod.minuten', { n: wod.dauer }) : wod.runden > 1 ? t('wod.runden', { n: wod.runden }) : t('wod.aufZeit')}</div>
      <div class="wod-format">${wod.format.toUpperCase()}</div>
      <p class="txt" style="color:var(--muted);margin:0 0 6px">${wod.beschreibung}</p>
      ${wod.teile.map(teil => `
        <div class="wod-teil">
          <span class="menge">${teil.menge ? `${teil.menge} ${teil.einheit}` : '20/10'}</span>
          <span class="bez"><b>${teil.name}</b>
            ${teil.last ? `<span class="last">${P.fmtWeight(teil.last)}</span>` : ''}
            <span class="c">${teil.cue}</span>
            <details class="skal"><summary>${t('wod.wasDasBringt')}</summary>
              ${teil.standard ? `<div class="skal-titel">${t('bib.standard')}</div>
                <p class="std">${teil.standard}</p>` : ''}
              ${teil.erklaerung ? `<p class="erkl">${teil.erklaerung}</p>` : ''}
              ${teil.skalierung && teil.skalierung.length ? `
                <div class="skal-titel">${t('wod.leichter')}</div>
                <ul>${teil.skalierung.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
              <button class="raus" data-raus="${teil.id}" data-name="${teil.name}">${t('wod.kannIchNicht')}</button>
            </details>
          </span>
        </div>`).join('')}
    </div>
    <button id="sw-start" class="btn">${t(swLaeuft ? 'wod.laeuft' : 'wod.uhrStarten')}</button>
    <p class="fine">${t('wod.fine')}</p>
    ${mobility ? `<details class="info"><summary>${t('ses.mobility', { name: mobility.name })}</summary>
      <div class="body">
        <p class="tagline"><b>${mobility.name}</b> · ${mobility.dosis}</p>
        <p>${mobility.warum}</p>
      </div>
    </details>` : ''}`;
  $('sw-start').onclick = startUhr;
  renderZweier();
  $('wod-body').querySelectorAll('[data-raus]').forEach(b => {
    b.onclick = () => uebungAusschliessen(b.dataset.raus, b.dataset.name);
  });
}

function startUhr() {
  if (swLaeuft) return;
  swLaeuft = true;
  $('stopwatch').hidden = false;
  $('sw-toggle').textContent = t('wod.stopp');
  $('wod-finish').disabled = false;
  clearInterval(swTimer);
  swTimer = setInterval(() => {
    swSek++;
    $('sw-time').textContent = `${Math.floor(swSek / 60)}:${String(swSek % 60).padStart(2, '0')}`;
    if (swSek % 15 === 0) sichereJam();
  }, 1000);
  renderWod();
}

function stopUhr() {
  swLaeuft = false;
  clearInterval(swTimer);
  $('sw-toggle').textContent = t('wod.weiter');
  if (swSek === 0) $('stopwatch').hidden = true;
  sichereJam();
  aktualisiereWechsel();
}

/* ----- I go, you go: ein Geraet in der Mitte, eine arbeitet, die andere ruht ----- */

/** Der Wechsel-Knopf in der Uhrleiste: nur zu zweit sichtbar, nur bei laufender Uhr benutzbar. */
function aktualisiereWechsel() {
  const b = $('sw-wechsel');
  if (!b) return;
  b.hidden = !jamZweier;
  b.disabled = !swLaeuft;
}

/**
 * Chip, Anzeige und Zaehler ueber der Karte. Wird einzeln gezeichnet statt mit
 * renderWod, damit ein Wechsel die aufgeklappten Erklaerungen darunter nicht zuklappt.
 */
function renderZweier() {
  const box = $('wod-zweier-box');
  if (!box) return;
  const z = jamZweier;
  const chip = `<div class="chips"><button type="button" id="wod-zweier" class="${z ? 'an' : ''}">${escHtml(t('wod.zweier'))}</button></div>`;
  if (!z) box.innerHTML = chip;
  else {
    const start = z.wechsel === 0
      ? `<div class="chips">${['du', 'partner'].map(w =>
          `<button type="button" data-start="${w}" class="${z.start === w ? 'an' : ''}">${escHtml(t(`wod.zweier.start.${w}`))}</button>`).join('')}</div>`
      : '';
    box.innerHTML = `${chip}<div class="wod-zweier ${z.dran}">
      <span class="zw-dran">${escHtml(t(`wod.zweier.dran.${z.dran}`))}</span>
      ${start}
      <p class="zw-zahl">${escHtml(t('wod.zweier.zahl', { du: z.du, partner: z.partner }))}</p>
      <p class="fine">${escHtml(t('wod.zweier.hinweis'))}</p></div>`;
  }
  $('wod-zweier').onclick = () => { jamZweier = jamZweier ? null : WOD.zweierNeu(); renderZweier(); };
  box.querySelectorAll('[data-start]').forEach(b => {
    b.onclick = () => { jamZweier = WOD.zweierStart(jamZweier, b.dataset.start); renderZweier(); };
  });
  aktualisiereWechsel();
}

function wechselZweier() {
  if (!jamZweier || !swLaeuft) return;
  jamZweier = WOD.zweierWechsel(jamZweier);
  toene([660]);
  if (navigator.vibrate) navigator.vibrate(80);
  renderZweier();
  sichereJam();
}

async function wodAbschliessen() {
  stopUhr();
  ZW.loescheArt('jam');
  const log = {
    date: P.ymd(new Date()),
    type: 'wod',
    label: WOD.wodLabel(wod),
    dauerSekunden: swSek,
    seed: wodSeed,
    wod,
    finished: new Date().toISOString()
  };
  const ort = ortName();
  if (ort) log.ort = ort;
  // Zu zweit: nur die Bilanz kommt ins Log, ganze Zahlen und gedeckelt.
  const zweier = WOD.zweierLog(jamZweier);
  if (zweier) log.zuZweit = zweier;
  jamZweier = null;
  const vorherHist = state.history || [];
  state = P.applyLog(state, config, log);
  S.cache({ state });
  $('stopwatch').hidden = true;
  aktualisiereWechsel();
  $('done-body').innerHTML = `
    <div class="card">
      <div class="kicker">${escHtml(log.date)} · WOD</div>
      <div class="name">${Math.floor(swSek / 60)}:${String(swSek % 60).padStart(2, '0')}</div>
      <ul>${wod.teile.map(teil => `<li><span>${teil.name}</span><span>${teil.menge ? `${teil.menge} ${teil.einheit}` : '20/10'}</span></li>`).join('')}</ul>
      ${zweier ? `<p class="fine">${escHtml(t('wod.zweier.fertig', zweier))}</p>` : ''}
    </div>
    <p class="spruch">${t('wod.spruch')}</p>
    <div id="done-aufnaeher"></div>`;
  stravaLog = log;
  show('done');
  toene([660, 880]);
  try {
    await commitWod(log);
    banner(t('msg.gespeichert'), 'ok');
    if (ICU.pushAktiv() && ICU.isConfigured()) ICU.queuePush(log);
  } catch { S.queue(log); banner(t('msg.keinNetz'), '', 6000); }
  wod = null;
  zeigeNeueAufnaeher(log, vorherHist);
}

async function commitWod(log) {
  let path = `${S.LOG_DIR}/${log.date}-wod.json`;
  let n = 2;
  while (await S.readFile(path)) path = `${S.LOG_DIR}/${log.date}-wod-${n++}.json`;
  await S.writeFile(path, log, `WOD am ${log.date}`);
  const cur = await S.readFile('state.json');
  await S.writeFile('state.json', state, `Zustand nach WOD ${log.date}`, cur ? cur.sha : stateSha);
}

/* ============================ Bibliothek ============================
   Wachsende Wissensschicht ueber allem, was schon an Inhalt existiert —
   Grundlifts, Technik, Mobility, Finisher, Jam-Bewegungen. Notizen und
   eigene Videolinks landen in bibliothek.json, damit sie mitwachsen
   statt bei jedem Neuladen wieder bei null anzufangen.                  */


function zeigeBibliothek(kategorie = null) {
  bibZufall = null;               // bei jedem Aufruf neu ziehen
  bibKategorie = kategorie;
  $('bib-suche').value = '';
  renderBibliothek();
  show('bibliothek');
  // Fuer den Mobility-Zaehler die Einheiten nachladen, ohne zu warten.
  if (!alleLogs.length) {
    S.readAllLogs().then(logs => { alleLogs = logs; S.cacheLogs(logs); aktualisiereMobility(); }).catch(() => {});
  }
}

/** "Heute gemacht" und der Zaehler der Woche, ohne die Liste neu zu zeichnen. */
function aktualisiereMobility() {
  const logs = geladeneLogs();
  const erledigt = M.mobilityTage(logs).includes(P.ymd(new Date()));
  document.querySelectorAll('#bib-liste .bib-mobility').forEach(b => {
    b.disabled = erledigt;
    b.classList.toggle('erledigt', erledigt);
    b.textContent = `${erledigt ? '✓ ' : ''}${t('mob.heute')}`;
  });
  const n = M.mobilityWoche(logs, new Date());
  const el = document.querySelector('#bib-liste .mob-woche');
  if (el) { el.hidden = !n; el.textContent = n ? tn('mob.woche', n) : ''; }
}

/* Die Bibliothek als Songbook: nach Kategorien gegliedert, jede mit ihrer
   Farbe; eine Zeile je Uebung mit Name, Dosis und dem Cue darunter. Wer
   aufklappt, bekommt Erklaerung, Fakten und — nur auf Wunsch — das
   Notizformular. Vorher stand es offen ueber der ganzen Liste.         */

const BIB_FARBE = { Kraft: 'var(--akzent)', Technik: 'var(--stahl)', Mobility: 'var(--gruen)',
                    Finisher: 'var(--rot)', Jam: 'var(--rost)' };
const bibKat = k => t(`bib.kat.${k}`);

function bibDetailHtml(u) {
  const eintrag = bibliothek[u.id] || {};
  const video = sicherLink(eintrag.video) || B.youtubeSuche(u.name);
  const fakt = (k, v) => v ? `<div class="kv"><span class="k">${k}</span><span class="v">${escHtml(v)}</span></div>` : '';
  const fakten = fakt(t('bib.cue'), u.cue) + fakt(t('bib.standard'), u.standard) + fakt(t('bib.fehler'), u.fehler);
  const hatNotiz = !!(eintrag.notiz || eintrag.video);
  return `
    <div class="bib-detail" data-id="${escHtml(u.id)}">
      ${u.aktuell ? `<p class="bib-aktuell">${t('bib.aktuell')} · <b>${escHtml(u.aktuell)}</b></p>` : ''}
      ${u.info ? `<p class="bib-info">${escHtml(u.info)}</p>` : ''}
      ${fakten ? `<div class="bib-fakten">${fakten}</div>` : ''}
      ${u.korrektur ? `<div class="korrektur">
        <p class="kh">${t('bib.korrektur')}</p>
        <p class="kw">${escHtml(u.korrektur.wenn)} ${escHtml(u.korrektur.warum)}</p>
        ${u.korrektur.sofort ? `<p class="ks"><b>${t('ses.sofort')}</b> ${escHtml(u.korrektur.sofort)}</p>` : ''}
        <p class="kn">${t('ses.naechstesMal')}</p>
        ${u.korrektur.uebungen.map(x =>
          `<div class="kv"><span class="k">${escHtml(x.dosis)}</span><span class="v">${escHtml(x.name)}</span></div>`).join('')}
      </div>` : ''}
      ${eintrag.notiz ? `<div class="bib-notiz-text"><span class="kicker">${t('bib.deineNotiz')}</span>
        <p>${escHtml(eintrag.notiz)}</p></div>` : ''}
      <div class="bib-aktionen">
        <a class="bib-video" href="${video}" target="_blank" rel="noopener noreferrer"
           referrerpolicy="no-referrer">${t('bib.video')}</a>
        <button type="button" class="bib-notiz-auf" aria-expanded="false">${t(hatNotiz ? 'bib.notizBearbeiten' : 'bib.notizNeu')}</button>
        ${u.kategorie === 'Mobility' ? `<button type="button" class="bib-mobility">${t('mob.heute')}</button>` : ''}
      </div>
      <div class="bib-form" hidden>
        <textarea class="bib-notiz" rows="3" placeholder="${t('bib.notiz.ph')}">${escHtml(eintrag.notiz)}</textarea>
        <input class="bib-eigenesvideo" type="text" placeholder="${t('bib.eigenesVideo.ph')}" value="${escHtml(eintrag.video)}">
        <button class="btn ghost small bib-speichern">${t('bib.speichern')}</button>
      </div>
      ${u.quelle && QUELLEN[u.quelle]
        ? `<p class="fine quelle">${t('bib.quelle')} ${escHtml(QUELLEN[u.quelle].lang)}</p>` : ''}
    </div>`;
}

/** Erster Satz — fuer die Uebung des Tages reicht ein Anriss. */
const bibAnriss = text => {
  const m = String(text || '').match(/^.*?[.!?](?=\s|$)/);
  return m ? m[0] : String(text || '');
};

function bibZeileHtml(u) {
  return `<details class="uebung" data-id="${escHtml(u.id)}" style="--kf:${BIB_FARBE[u.kategorie] || 'var(--muted)'}">
    <summary>
      <span class="u-name">${escHtml(u.name)}</span>
      ${u.dosis ? `<span class="u-dosis">${escHtml(u.dosis)}</span>` : ''}
      ${u.cue ? `<span class="u-kurz">${escHtml(u.cue)}</span>` : ''}
    </summary>
    <div class="u-body">${bibDetailHtml(u)}</div>
  </details>`;
}

/** Eine Uebung in der Liste aufklappen und hinscrollen — notfalls ohne Filter. */
function zeigeBibUebung(id) {
  let el = document.querySelector(`#bib-liste .uebung[data-id="${CSS.escape(id)}"]`);
  if (!el) { bibKategorie = null; $('bib-suche').value = ''; renderBibliothek(); el = document.querySelector(`#bib-liste .uebung[data-id="${CSS.escape(id)}"]`); }
  if (!el) return;
  el.open = true;
  el.scrollIntoView({ block: 'start', behavior: 'smooth' });
}

function renderBibliothek() {
  const alle = B.alleUebungen(config, state);
  const treffer = B.suche(alle, $('bib-suche').value, bibKategorie);
  const anzahl = B.anzahlJeKategorie(alle);

  $('bib-kategorien').innerHTML = ['Alle', ...B.KATEGORIEN].map(k => {
    const aktiv = k === 'Alle' ? !bibKategorie : k === bibKategorie;
    const n = k === 'Alle' ? alle.length : anzahl[k];
    return `<button class="${aktiv ? 'an' : ''}" data-k="${k}" aria-pressed="${aktiv}"
      ${k === 'Alle' ? '' : `style="--kf:${BIB_FARBE[k]}"`}>${k === 'Alle' ? t('bib.alle') : escHtml(bibKat(k))}<span class="n">${n}</span></button>`;
  }).join('');
  $('bib-kategorien').querySelectorAll('button').forEach(b => {
    b.onclick = () => { bibKategorie = b.dataset.k === 'Alle' ? null : b.dataset.k; renderBibliothek(); };
  });

  // Die Uebung des Tages: dieselbe den ganzen Tag, ausser man wuerfelt neu.
  const tag = bibZufall || C.tagesAuswahl(alle, new Date(), 'bib');
  const suchtGerade = !!$('bib-suche').value.trim() || !!bibKategorie;
  $('bib-random').innerHTML = tag && !suchtGerade ? `
    <div class="bib-tag" style="--kf:${BIB_FARBE[tag.kategorie] || 'var(--akzent)'}">
      <div class="kicker">${escHtml(t('bib.desTages', { kat: bibKat(tag.kategorie) }))}</div>
      <div class="bt-kopf"><span class="name">${escHtml(tag.name)}</span>${tag.dosis ? `<span class="u-dosis">${escHtml(tag.dosis)}</span>` : ''}</div>
      ${tag.info ? `<p>${escHtml(bibAnriss(tag.info))}</p>` : ''}
      <div class="bt-knoepfe">
        <button type="button" class="btn small" id="bib-tag-auf">${t('bib.ansehen')}</button>
        <button type="button" class="btn ghost small" id="bib-tag-neu" aria-label="${t('aria.neuWuerfeln')}">↻</button>
      </div>
    </div>` : '';
  if (tag && !suchtGerade) {
    $('bib-tag-auf').onclick = () => zeigeBibUebung(tag.id);
    $('bib-tag-neu').onclick = () => { bibZufall = B.zufaellig(alle.filter(u => u.id !== tag.id)); renderBibliothek(); };
  }

  const gruppen = B.gruppiert(treffer);
  $('bib-liste').innerHTML = gruppen.length
    ? gruppen.map(g => `
      <section class="bib-gruppe" style="--kf:${BIB_FARBE[g.kategorie]}">
        <h2>${escHtml(bibKat(g.kategorie))}<span class="n">${g.uebungen.length}</span></h2>
        ${g.kategorie === 'Mobility' ? '<p class="fine mob-woche" hidden></p>' : ''}
        <div class="bib-karte">${g.uebungen.map(bibZeileHtml).join('')}</div>
      </section>`).join('')
    : `<p class="lead">${t('bib.keine')}</p>`;

  document.querySelectorAll('.bib-detail .bib-notiz-auf').forEach(btn => {
    btn.onclick = () => {
      const form = btn.closest('.bib-detail').querySelector('.bib-form');
      form.hidden = !form.hidden;
      btn.setAttribute('aria-expanded', String(!form.hidden));
      if (!form.hidden) form.querySelector('.bib-notiz').focus();
    };
  });
  aktualisiereMobility();
  document.querySelectorAll('.bib-detail .bib-mobility').forEach(btn => {
    btn.onclick = () => {
      const id = btn.closest('.bib-detail').dataset.id;
      const u = alle.find(x => x.id === id);
      btn.disabled = true;
      trageMobilityEin(id.replace(/^mobility:/, ''), u ? u.name : id);
    };
  });
  document.querySelectorAll('.bib-detail .bib-speichern').forEach(btn => {
    btn.onclick = () => {
      const box = btn.closest('.bib-detail');
      speichereBibNotiz(box.dataset.id,
        box.querySelector('.bib-notiz').value.trim(),
        box.querySelector('.bib-eigenesvideo').value.trim());
    };
  });
}

/** Vor dem Schreiben frisch lesen statt einer gemerkten sha zu vertrauen —
 * dieselbe Vorsicht wie beim Zustand nach einer Einheit (siehe commit()). */
async function speichereBibNotiz(id, notiz, video) {
  try {
    const cur = await S.readFile('bibliothek.json');
    const aktuell = cur ? cur.data : {};
    if (notiz || video) aktuell[id] = { notiz, video };
    else delete aktuell[id];
    await S.writeFile('bibliothek.json', aktuell, `Notiz: ${id}`, cur ? cur.sha : null);
    bibliothek = aktuell;
    S.cache({ bibliothek });
    banner(t('bib.gespeichert'), 'ok');
    // Neu zeichnen, damit die Notiz als Text dasteht — die Uebung bleibt offen.
    renderBibliothek();
    const el = document.querySelector(`#bib-liste .uebung[data-id="${CSS.escape(id)}"]`);
    if (el) el.open = true;
  } catch (e) {
    banner(t('bib.fehlgeschlagen', { msg: e.message }), 'err', 6000);
  }
}

/* ============================ Auswertung ============================ */

function renderStats(logs) {
  const s = ST.summary(logs);
  const tonn = s.tonnage >= 1000 ? `${dez(s.tonnage / 1000, 1)} t` : `${s.tonnage} kg`;
  $('hist-summary').innerHTML = `
    <div class="stats">
      <div class="stat"><div class="n">${t('stat.einheiten')}</div><div class="v">${s.einheiten}</div>
        <div class="s">${t('stat.kraftWod', { k: s.kraft, w: s.wods })}</div></div>
      <div class="stat"><div class="n">${t('stat.bewegt')}</div><div class="v">${tonn}</div>
        <div class="s">${t('stat.lastMalReps')}</div></div>
      <div class="stat"><div class="n">${t('stat.proWoche')}</div><div class="v">${s.proWoche ?? '—'}</div>
        <div class="s">${s.von ? t('stat.seit', { datum: s.von }) : t('stat.keineDaten')}</div></div>
      <div class="stat"><div class="n">${escHtml(t('stat.bestwert', { name: (config.lifts.squat || {}).name || 'Squat' }))}</div>
        <div class="v">${s.best.squat ? P.fmtWeight(s.best.squat.weight) : '—'}</div>
        <div class="s">${s.best.squat ? s.best.squat.date : t('stat.nochKeiner')}</div></div>
    </div>`;
}

const MARSHALL_KG = 55; // Halfstack, Kopf + 4x12-Box, grob gerundet

function renderAngeben(logs) {
  const box = $('hist-angeben');
  if (!box) return;
  const fahrten = fahrtenListe();
  const s = ST.summary(logs);
  const reps = ST.wiederholungenGesamt(logs);
  const tag = ST.lieblingstag(logs, fahrten);
  const serie = ST.laengsteSerie(logs, fahrten, pausenFenster());
  const stacks = Math.round(s.tonnage / MARSHALL_KG);
  box.innerHTML = `
    <div class="stats">
      <div class="stat"><div class="n">${t('stat.bewegtesGewicht')}</div>
        <div class="v">${stacks.toLocaleString(locale())}</div>
        <div class="s">${t('stat.halfstacks', { kg: MARSHALL_KG })}</div></div>
      <div class="stat"><div class="n">${t('stat.wiederholungen')}</div>
        <div class="v">${reps.toLocaleString(locale())}</div>
        <div class="s">${t('stat.seitErstem')}</div></div>
      <div class="stat"><div class="n">${t('stat.lieblingstag')}</div>
        <div class="v">${tag ? tag.tag : '—'}</div>
        <div class="s">${tag ? t('stat.amHaeufigsten', { n: tag.anzahl }) : t('stat.keinMuster')}</div></div>
      <div class="stat"><div class="n">${t('stat.laengsteSerie')}</div>
        <div class="v">${serie}</div>
        <div class="s">${t(serie === 1 ? 'stat.wocheRekord' : 'stat.wochenRekord')}</div></div>
    </div>`;
}

/** Tour › Kugel: Kurs-Stand, Kugelverlauf je Uebung, die drei Checks. */
function renderKugel(logs) {
  const z = KU.zustand(logs);
  const bw = KU.bestwerte(logs);
  const pit = renderMoshStat(logs);
  if (!z.absolviert) { $('hist-kugel').innerHTML = pit || `<p class="fine">${escHtml(t('ku.stat.leer'))}</p>`; return; }
  const namen = new Map();
  for (let w = 1; w <= KU.WOCHEN; w++) for (const tag of KU.TAGE) {
    for (const b of KU.kugelBausteine(KU.einheit(w, tag))) namen.set(b.schluessel, b.name);
  }
  const phasen = KU.PHASEN.map(p => {
    const fertig = Math.max(0, Math.min(KU.WOCHEN, z.fertig ? KU.WOCHEN : z.woche - 1));
    const an = fertig >= p.bis;
    return `<span>${escHtml(t(`ku.phase.${p.id}`))}${an ? ' ✓' : ''}</span>`;
  }).join(' · ');
  const kopf = `<p class="lead">${escHtml(t('ku.stat.stand', { woche: z.woche, gesamt: KU.WOCHEN, n: z.absolviert, alle: KU.WOCHEN * KU.PRO_WOCHE }))}</p>
    <p class="fine">${phasen}</p>`;
  const verlaeufe = bw.map(x => {
    const reihe = KU.kugelReihe(logs, x.schluessel);
    const sp = reihe.length > 1 ? ST.sparkline(reihe.map(p => ({ date: p.date, weight: p.kg })), 300, 60) : null;
    const delta = reihe.length > 1 ? reihe[reihe.length - 1].kg - reihe[0].kg : 0;
    return `<div class="chart">
      <div class="h"><span class="t">${escHtml(namen.get(x.schluessel) || x.schluessel)}</span>
        <span class="r">${escHtml(kuKg(x.aktuell))}${delta > 0 ? ` ▲ +${delta}` : delta < 0 ? ` ▼ ${delta}` : ''}</span></div>
      ${sp ? `<svg viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="${sp.flaeche}" fill="var(--tint-akzent)"/>
        <path d="${sp.linie}" fill="none" stroke="var(--akzent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        ${sp.koord.map(k => `<circle cx="${k.x.toFixed(1)}" cy="${k.y.toFixed(1)}" r="2.5" fill="var(--akzent)"/>`).join('')}
      </svg>` : ''}
      <div class="h" style="margin:6px 0 0"><span class="t">${escHtml(t('ku.stat.hoechste', { kg: kuKg(x.hoechste) }))}</span>
        <span class="t">${escHtml(t('ku.stat.einheiten', { n: x.n }))}</span></div>
    </div>`;
  }).join('');
  const checks = KU.tests(logs).map(c => {
    const stand = c.datum
      ? `${escHtml(c.datum)} · ${escHtml(Object.entries(c.kugeln).map(([k, kg]) => kuKg(kg)).join(' / ') || '—')} · ${c.geschafft === false ? t('ku.stat.nichtGanz') : t('ku.stat.geschafft')}`
      : escHtml(t('ku.stat.offen', { woche: c.woche }));
    return `<div class="ku-test"><span>${escHtml(t(`ku.check.${c.id}`))}</span><span class="fine">${stand}</span></div>`;
  }).join('');
  $('hist-kugel').innerHTML = `${kopf}
    <h2>${escHtml(t('ku.stat.verlauf'))}</h2>${verlaeufe || `<p class="fine">${escHtml(t('ku.stat.keineKugeln'))}</p>`}
    <h2>${escHtml(t('ku.stat.checks'))}</h2>${checks}${pit}`;
}

/** Mosh Pit in Tour › Kugel: Verlauf, Bestwert und Erfolge je Lift, aus den Logs. */
function renderMoshStat(logs) {
  if (!MP.moshLogs(logs).length) return '';
  const serie = MP.serie(logs);
  const teile = MP.bestwerte(logs).filter(b => b.n).map(b => {
    const r = MP.reihe(logs, b.lift);
    const sp = r.length > 1 ? ST.sparkline(r.map(p => ({ date: p.date, weight: p.kg })), 300, 60) : null;
    return `<div class="chart">
      <div class="h"><span class="t">${escHtml(MP.liftName(b.lift))}</span>
        <span class="r">${escHtml(t('mp.stat.zuletzt', { kg: kuKg(b.aktuell.kg), reps: b.aktuell.reps }))}</span></div>
      ${sp ? `<svg viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="${sp.flaeche}" fill="var(--tint-akzent)"/>
        <path d="${sp.linie}" fill="none" stroke="var(--akzent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        ${sp.koord.map((k, i) => `<circle cx="${k.x.toFixed(1)}" cy="${k.y.toFixed(1)}" r="2.5" fill="${r[i].geschafft ? 'var(--akzent)' : 'var(--rost)'}"/>`).join('')}
      </svg>` : ''}
      <div class="h" style="margin:6px 0 0">
        <span class="t">${escHtml(b.best ? t('mp.stat.best', { kg: kuKg(b.best.kg), reps: b.best.reps }) : '—')}</span>
        <span class="t">${escHtml(t('mp.stat.zeile', { n: b.n, erfolge: b.erfolge }))}</span></div>
    </div>`;
  }).join('');
  return `<h2>${escHtml(t('mp.stat.titel'))}</h2>
    <p class="fine">${escHtml(t('mp.stat.serie', { n: serie }))}</p>${teile}`;
}

function renderCharts(logs) {
  const teile = Object.keys(config.lifts).map(id => {
    const punkte = ST.serie(logs, id);
    if (punkte.length < 2) return '';   // eine Linie aus einem Punkt sagt nichts
    const sp = ST.sparkline(punkte, 300, 60);
    const letzter = punkte[punkte.length - 1];
    const delta = letzter.weight - punkte[0].weight;
    // Zweite Linie: das geschaetzte Maximum steigt auch dann, wenn du bei
    // gleichem Gewicht mehr Wiederholungen schaffst.
    // Wichtig: Untergrenzen aus Arbeitssaetzen und Max-Out-Werte NICHT in
    // eine Linie mischen. Sonst sieht ein Wechsel der Datenquelle wie ein
    // Rueckschritt aus. Gemeinsame Skala, aber Linie nur durch die
    // Untergrenzen; Max-Outs stehen als eigene Punkte daneben.
    const alleMax = ST.serieE1rm(logs, id);
    const spMax = alleMax.length > 1 ? ST.sparkline(alleMax, 300, 60, 4) : null;
    const untere = spMax ? spMax.koord.filter(k => !k.belastbar) : [];
    const tests = spMax ? spMax.koord.filter(k => k.belastbar) : [];
    const linieUnten = untere.length > 1
      ? untere.map((k, i) => `${i ? 'L' : 'M'}${k.x.toFixed(1)},${k.y.toFixed(1)}`).join(' ') : null;
    return `<div class="chart">
      <div class="h"><span class="t">${escHtml(config.lifts[id].name)}</span>
        <span class="r">${P.fmtWeight(letzter.weight)} ${delta > 0 ? `▲ +${delta}` : delta < 0 ? `▼ ${delta}` : ''}</span></div>
      <svg viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="${sp.flaeche}" fill="var(--tint-akzent)"/>
        <path d="${sp.linie}" fill="none" stroke="var(--akzent)" stroke-width="2"
              stroke-linejoin="round" stroke-linecap="round"/>
        ${linieUnten ? `<path d="${linieUnten}" fill="none" stroke="var(--stahl)" stroke-width="1.5"
              stroke-dasharray="4 3" stroke-linejoin="round" opacity=".8"/>` : ''}
        ${tests.map(k => `<circle cx="${k.x.toFixed(1)}" cy="${k.y.toFixed(1)}" r="4"
              fill="var(--stahl)"/>`).join('')}
        ${sp.koord.map(k => `<circle cx="${k.x.toFixed(1)}" cy="${k.y.toFixed(1)}" r="2.5"
              fill="${k.success === false ? 'var(--rost)' : 'var(--akzent)'}"/>`).join('')}
      </svg>
      <div class="h" style="margin:6px 0 0">
        <span class="t">${sp.min} kg</span><span class="t">${sp.max} kg</span></div>
      ${linieUnten ? `<div class="h" style="margin:3px 0 0">
        <span class="t" style="color:var(--stahl)">${t('pr.mind', { kg: Math.max(...untere.map(k => k.weight)) })}</span>
        ${tests.length ? `<span class="t" style="color:var(--stahl)">${
          t('pr.maxOutPunkt', { kg: Math.max(...tests.map(k => k.weight)) })}</span>` : ''}</div>` : ''}
    </div>`;
  }).join('');
  $('hist-charts').innerHTML = teile || `<p class="fine">${t('chart.leer')}</p>`;
}

function renderListe(logs) {
  const sortiert = [...logs].sort((a, b) => b.date.localeCompare(a.date));
  $('history-body').innerHTML = sortiert.length ? sortiert.map(l => {
    if (l.type === 'talent') return '';   // Talente sind Spiel, keine Einheit
    if (l.type === 'maxout') {
      // Ein Pruefwert-Test traegt `check` und steht in keiner
      // Lift-Konfiguration — sonst staende hier "UNDEFINED".
      const name = l.check ? t(`chk.${l.check}`) : ((config.lifts[l.lift] || {}).name || l.lift);
      return `<div class="hist maxout"><div class="d">${escHtml(l.date)} · ${t('hist.maxout')} · ${escHtml(name.toUpperCase())}</div>
        <div class="l">${escHtml(l.weight)} kg${l.reps > 1 ? ` × ${escHtml(l.reps)}` : ''}${
          l.e1rm && l.reps > 1 ? escHtml(t('hist.geschaetztesMax', { kg: l.e1rm })) : ''}</div></div>`;
    }
    if (l.type === 'anpassung') {
      const g = Object.entries(l.gewichte || {})
        .map(([id, w]) => `${escHtml((config.lifts[id] || {}).name || id)} ${P.fmtWeight(w)}`).join(' · ');
      // Eine Pausen-Anpassung traegt keinen getippten Grund, sondern Daten —
      // der Text wird daraus gebildet, damit er in beiden Sprachen stimmt.
      const grund = l.grund === 'pause'
        ? t('pause.hist', { tage: l.tage || '?', p: Math.round((1 - (l.faktor || 1)) * 100) })
        : l.grund === 'schema' ? schemaListe(l) : l.grund;
      return `<div class="hist anpassung"><div class="d">${escHtml(l.date)} · ${t(l.grund === 'schema' ? 'hist.schema' : 'hist.angepasst')}</div>
        <div class="l">${g}${grund ? `<br><span style="color:var(--dim)">${escHtml(grund)}</span>` : ''}</div></div>`;
    }
    if (l.type === 'checkin') {
      return `<div class="hist mobility"><div class="d">${escHtml(l.date)} · ${t('hist.checkin')}</div>
        <div class="l">${escHtml(t(l.ja ? 'ci.ja' : 'ci.nein'))}</div></div>`;
    }
    if (l.type === 'physio') {
      return `<div class="hist mobility"><div class="d">${escHtml(l.date)} · ${t('hist.physio')}</div>
        <div class="l">${escHtml((l.uebungen || []).join(' · '))}${
          [l.stufe ? t('physio.zuletztStufe', { n: l.stufe }) : '', PH.schmerzOk(l.schmerz) ? t('physio.zuletztSchmerz', { n: l.schmerz }) : '']
            .filter(Boolean).map(x => `<br><span style="color:var(--dim)">${escHtml(x)}</span>`).join('')}</div></div>`;
    }
    if (l.type === 'mobility') {
      return `<div class="hist mobility"><div class="d">${escHtml(l.date)} · ${t('hist.mobility')}</div>
        <div class="l">${escHtml((Array.isArray(l.uebungen) && l.uebungen.length ? l.uebungen : [l.uebung]).map(mobilityName).join(' · '))}</div></div>`;
    }
    if (l.type && l.type !== 'strength') {
      const m = l.dauerSekunden ? `${Math.floor(l.dauerSekunden / 60)}:${String(l.dauerSekunden % 60).padStart(2, '0')}` : '—';
      // Bis hierher landete jeder fremde Typ unter "WOD". Unplugged ist
      // aber kein Jam, und in der Historie soll stehen, was man gemacht hat.
      const art = l.type === 'unplugged' ? t('hist.unplugged') : l.type === 'kurs' ? t('hist.kurs') : l.type === 'moshpit' ? t('hist.moshpit') : l.type === 'curls' ? t('hist.curls') : 'WOD';
      const leise = l.type === 'unplugged' && l.leise ? ` · ${t('up.leise')}` : '';
      return `<div class="hist wod"><div class="d">${escHtml(l.date)} · ${art} · ${m}${leise}</div>
        <div class="l">${escHtml(l.label || '')}</div></div>`;
    }
    return `<div class="hist"><div class="d">${escHtml(l.date)} · WORKOUT ${escHtml(l.workout)}</div>
      <div class="l">${(l.lifts || []).map(e =>
        `${escHtml((config.lifts[e.lift] || {}).name || e.lift)} ${P.fmtWeight(e.weight)} (${escHtml((e.reps || []).join('/'))})`).join(' · ')}${
        HL.bereinige(l.hilfs).map(h => ` · ${escHtml(t(`hilfs.${h.id}`))} (${escHtml(h.reps.join('/'))})`).join('')}${
        l.mobility ? ` · ${escHtml(t('hist.mobility'))}` : ''}</div>
    </div>`;
  }).join('') : `<p class="lead">${t('tour.keineEinheit')}</p>`;
}


/* ================= Gewicht waehrend des Trainings ================= */

/**
 * Die Stange lügt nicht: wenn 55 kg heute nicht gehen, wird 52,5 geloggt.
 * Das Protokoll bildet ab, was passiert ist — und die Progression rechnet
 * beim nächsten Mal von dort weiter, weil sie aus dem Log abgeleitet wird.
 */
function aendereGewicht(li, richtung) {
  const l = session.lifts[li];
  const def = config.lifts[l.lift];
  const schritt = def.increment;
  const neu = Math.max(P.untergrenze(config, def), P.roundTo(l.weight + richtung * schritt, def.rounding || config.rounding));
  if (neu === l.weight) return;
  l.weight = neu;
  const offen = [...$('session-body').querySelectorAll('details.info')].map(d => d.open);
  renderSession();
  $('session-body').querySelectorAll('details.info').forEach((d, i) => d.open = !!offen[i]);
  sichereEinheit();
}

/* ================= Max-Out ================= */

function starteMaxout() {
  mo = { lift: mo.lift || 'squat', check: null };
  $('mo-weight').value = '';
  $('mo-reps').value = '1';
  renderMaxoutLifts();
  renderMaxoutFelder();
  renderMaxoutErgebnis();
  show('maxout');
}

/** Der aktuell gewaehlte Pruefwert, oder null, wenn ein Grundlift laeuft. */
const moCheckDef = () => ST.PRUEFWERTE.find(x => x.id === mo.check) || null;

function renderMaxoutLifts() {
  const lifts = P.sichtbareLifts(state, config).map(id => [id, config.lifts[id]]).map(([id, def]) => `
    <div class="w waehlbar ${!mo.check && id === mo.lift ? 'gewaehlt' : ''}" data-lift="${id}">
      <div class="n">${escHtml(def.name)}</div>
      <div class="v">${P.fmtWeight(state.lifts[id].weight)}</div>
      <div class="f" style="color:var(--dim)">${t('mo.aktuellesGewicht')}</div>
    </div>`).join('');

  // Die Pruefwerte stehen hier, weil man sie genau so misst: aufwaermen,
  // herantasten, ein schwerer Satz. Der Unterschied ist, dass danach kein
  // Arbeitsgewicht steigt — sie haben keines.
  const bekannt = ST.checksAusLogs(alleLogs);
  const checks = ST.PRUEFWERTE.map(def => {
    const c = bekannt[def.id] || (config.checks || {})[def.id];
    const wert = c
      ? `${P.fmtWeight(c.gewicht)}${c.wdh > 1 ? ` × ${c.wdh}` : ''}`
      : '—';
    return `<div class="w waehlbar ${mo.check === def.id ? 'gewaehlt' : ''}" data-check="${def.id}">
      <div class="n">${escHtml(t(`chk.${def.id}`))}</div>
      <div class="v">${wert}</div>
      <div class="f" style="color:var(--dim)">${escHtml(t(c ? (bekannt[def.id] ? 'mo.zuletztGemessen' : 'mo.eingetragen') : 'mo.nochNichts'))}</div>
    </div>`;
  }).join('');

  $('mo-lifts').innerHTML = lifts;
  $('mo-checks').innerHTML = checks;

  const waehle = (el, feld) => {
    el.onclick = () => {
      if (feld === 'lift') { mo.lift = el.dataset.lift; mo.check = null; }
      else { mo.check = el.dataset.check; }
      renderMaxoutLifts(); renderMaxoutFelder(); renderMaxoutErgebnis();
    };
  };
  $('mo-lifts').querySelectorAll('[data-lift]').forEach(el => waehle(el, 'lift'));
  $('mo-checks').querySelectorAll('[data-check]').forEach(el => waehle(el, 'check'));
}

/** Beschriftung und Wiederholungsfeld haengen an der gewaehlten Uebung. */
function renderMaxoutFelder() {
  const def = moCheckDef();
  $('mo-weight-label').textContent =
    t(def && def.basis === 'koerper' ? 'chk.zusatz' : 'mo.gewicht');
  const ohneWdh = def && !def.wdh;
  $('mo-reps-zeile').hidden = !!ohneWdh;
  if (ohneWdh) $('mo-reps').value = '1';
  $('mo-check-hinweis').innerHTML = def
    ? `<p class="fine">${escHtml(t(`chk.${def.id}.hinweis`))}</p>` : '';
  // Der Standardsatz spricht vom Uebernehmen des Arbeitsgewichts — bei
  // einem Pruefwert gibt es keines, da waere er irrefuehrend.
  $('mo-fine').textContent = t(def ? 'mo.finePruefwert' : 'mo.fine');
}

/**
 * Die Eingabe im Max-Out, je nach gewaehlter Uebung.
 *
 * Die Null ist hier zum dritten Mal der Sonderfall: bei Klimmzug und Dip
 * traegt man den Zusatz ein, und "ohne Zusatz" ist eine gueltige Angabe.
 * `e1rm(0, 8)` ist null, deshalb darf die Gueltigkeitspruefung nicht am
 * geschaetzten Maximum haengen.
 */
function moEingabe() {
  const w = parseFloat($('mo-weight').value);
  const def = moCheckDef();
  const r = def && !def.wdh ? 1 : parseInt($('mo-reps').value, 10);
  if (!Number.isFinite(w) || !Number.isFinite(r) || r < 1 || r > 12) return { gueltig: false };
  // Ein Grundlift braucht eine echte Last, ein Pruefwert richtet sich nach
  // seiner Art — die Regel steht in stats.js, damit sie nur einmal existiert.
  if (def ? !ST.pruefwertGueltig(def, w) : !(w > 0)) return { gueltig: false };
  return { gueltig: true, w, r, def };
}

function renderMaxoutErgebnis() {
  const box = $('mo-result');
  const ein = moEingabe();

  if (!ein.gueltig) {
    box.innerHTML = `<p class="fine">${t('mo.eingeben')}</p>`;
    $('mo-save').disabled = true;
    return;
  }
  const { w, r } = ein;
  const max = P.e1rm(w, r);
  const formel = P.e1rmFormel(r);
  const cdef = ein.def;

  // Ein Pruefwert hat kein Arbeitsgewicht, das steigen koennte. Statt des
  // Vorschlags steht hier, was der Wert fuer die Verhaeltnisse bedeutet —
  // das ist der Grund, ihn ueberhaupt zu messen.
  if (cdef) {
    const bisher = ST.checksAusLogs(alleLogs)[mo.check];
    const probe = { ...config, checks: { ...(config.checks || {}), [mo.check]: { gewicht: w, wdh: r } } };
    const v = ST.verhaeltnisse(state, probe, alleLogs.filter(l => l.check !== mo.check), gewichtsPunkte);
    const betroffen = v.pruefung.filter(p => p.oben === mo.check || p.unten === mo.check);

    box.innerHTML = `
      <div class="card">
        <div class="kicker">${escHtml(t('mo.pruefErgebnis'))}</div>
        <div class="name neon">${w}<span style="font-size:1.25rem"> kg${r > 1 ? ` × ${r}` : ''}</span></div>
        ${cdef.basis === 'koerper' ? `<p class="fine">${escHtml(
          gewichtsPunkte.length || (config.checks && config.checks.koerpergewicht)
            ? t('mo.gesamtlast', { kg: Math.round(((v.koerpergewicht || 0) + w) * 10) / 10 })
            : t('mo.keinKoerpergewicht'))}</p>` : ''}
        ${bisher ? `<p class="fine">${escHtml(t('mo.bisherGemessen',
          { kg: bisher.gewicht, wdh: bisher.wdh, datum: bisher.datum }))}</p>` : ''}
        ${betroffen.length ? `<ul>${betroffen.map(p => `<li>
          <span>${escHtml(seitenName(p.oben))} : ${escHtml(seitenName(p.unten))}</span>
          <span style="color:${STUFE_FARBE[p.stufe]}">${dez(p.ist, 2)} · ${vzPro(p.abweichung)}</span></li>`).join('')}</ul>`
          : `<p class="fine">${escHtml(t('mo.pruefKeinPaar'))}</p>`}
      </div>`;
    $('mo-save').disabled = false;
    return;
  }

  if (!max) {
    box.innerHTML = `<p class="fine">${t('mo.eingeben')}</p>`;
    $('mo-save').disabled = true;
    return;
  }
  const vorschlag = P.arbeitsgewichtAus(max, config.rounding, config.bar);
  const jetzt = state.lifts[mo.lift].weight;
  const alt = alleLogs.length ? ST.prs(alleLogs)[mo.lift] : null;
  const bisher = alt && alt.maximum ? alt.maximum.wert : null;

  box.innerHTML = `
    <div class="card">
      <div class="kicker">${t('mo.geschaetzt', { formel })}</div>
      <div class="name neon">${max}<span style="font-size:1.25rem"> kg</span></div>
      ${bisher ? `<p class="fine">${max > bisher
        ? `<b style="color:var(--gruen)">${t('mo.neuerBestwert')}</b> ${t('mo.bisherKg', { kg: bisher })}`
        : t('mo.bisherigerBestwert', { kg: bisher })}</p>` : ''}
      <ul>
        <li><span>${t('mo.arbeitsgewichtFuer')}</span><span>${P.fmtWeight(vorschlag)}</span></li>
        <li><span>${t('mo.aktuellEingestellt')}</span><span>${P.fmtWeight(jetzt)}</span></li>
      </ul>
      <label style="display:flex;gap:10px;align-items:flex-start;margin-top:12px;font-size:0.875rem;color:var(--muted)">
        <input type="checkbox" id="mo-apply" style="width:auto;margin:3px 0 0">
        <span>${t('mo.uebernehmen', { kg: P.fmtWeight(vorschlag) })}</span>
      </label>
    </div>`;
  $('mo-save').disabled = false;
}

async function speichereMaxout() {
  const ein = moEingabe();
  if (!ein.gueltig) return;
  const { w, r } = ein;
  const max = P.e1rm(w, r);
  const uebernehmen = $('mo-apply') && $('mo-apply').checked;

  const cdef = ein.def;
  if (!cdef && !max) return;
  const log = {
    date: P.ymd(new Date()),
    type: 'maxout',
    weight: w,
    reps: r,
    finished: new Date().toISOString()
  };
  // Aus einer Last von null laesst sich kein Maximum schaetzen — dann
  // steht im Log die Messung und sonst nichts.
  if (max) { log.e1rm = max; log.formel = P.e1rmFormel(r); }
  if (cdef) log.check = mo.check; else log.lift = mo.lift;
  if (!cdef && uebernehmen) log.newWorking = P.arbeitsgewichtAus(max, config.rounding, config.bar);

  if (cdef) {
    state = P.applyLog(state, config, log);
    S.cache({ state });
    $('done-body').innerHTML = `
      <div class="card">
        <div class="kicker">${escHtml(log.date)} · Max-Out · ${escHtml(t(`chk.${mo.check}`))}</div>
        <div class="name neon">${w}${r > 1 ? ` × ${r}` : ''}</div>
        <p class="fine">${escHtml(t('mo.pruefGespeichert'))}</p>
      </div>
      <p class="spruch">${t('mo.spruch')}</p>`;
    show('done');
    try { await commitMaxout(log); banner(t('msg.gespeichert'), 'ok'); }
    catch { S.queue(log); banner(t('msg.keinNetz'), '', 6000); }
    return;
  }

  const vorher = state.lifts[mo.lift].weight;
  state = P.applyLog(state, config, log);
  S.cache({ state });

  $('done-body').innerHTML = `
    <div class="card">
      <div class="kicker">${escHtml(log.date)} · Max-Out · ${escHtml(config.lifts[mo.lift].name)}</div>
      <div class="name neon">${w} × ${r}</div>
      <ul>
        <li><span>${t('mo.geschaetztesMax', { formel: log.formel })}</span><span>${max} kg</span></li>
        <li><span>${t('mo.arbeitsgewicht')}</span><span>${uebernehmen
          ? `${P.fmtWeight(vorher)} → ${P.fmtWeight(state.lifts[mo.lift].weight)}`
          : t('mo.bleibt', { kg: P.fmtWeight(vorher) })}</span></li>
      </ul>
    </div>
    <p class="spruch">${t('mo.spruch')}</p>`;
  show('done');

  try { await commitMaxout(log); banner(t('msg.gespeichert'), 'ok'); }
  catch { S.queue(log); banner(t('msg.keinNetz'), '', 6000); }
}

async function commitMaxout(log) {
  const kennung = log.check || log.lift;
  const name = log.check ? t(`chk.${log.check}`) : config.lifts[log.lift].name;
  let path = `${S.LOG_DIR}/${log.date}-maxout-${kennung}.json`;
  let n = 2;
  while (await S.readFile(path)) path = `${S.LOG_DIR}/${log.date}-maxout-${kennung}-${n++}.json`;
  await S.writeFile(path, log, `Max-Out ${name} am ${log.date}`);
  const cur = await S.readFile('state.json');
  await S.writeFile('state.json', state, `Zustand nach Max-Out ${log.date}`, cur ? cur.sha : stateSha);
}

/* ================= Bestwerte ================= */

/**
 * Alle Bloecke der Tour, an einer Stelle. Der Offline-Pfad ruft dieselbe
 * Funktion mit dem zwischengespeicherten Stand auf — vorher standen die
 * fuenfzehn Aufrufe zweimal da, und jeder neue Block waere zwei Zeilen an
 * zwei Stellen gewesen. Eine davon vergisst man, und dann zeigt die Tour
 * ohne Netz etwas anderes als mit.
 */
/* ==================== Analyse: wo stehst du schief ====================
   Vier Bloecke, die dieselbe Zurueckhaltung teilen: eine Karte, die
   nichts zu sagen hat, erscheint gar nicht erst. Eine leere Ueberschrift
   mit einem Gedankenstrich darunter ist kein Ergebnis.               */

/** Ein Lift-Name aus der Konfiguration, mit der Id als Rueckfall. */
const liftName = id => (config.lifts && config.lifts[id] && config.lifts[id].name) || id;

/** Wie eine Seite eines Verhaeltnisses heisst — Lift, Pruefwert oder Koerper. */
function seitenName(id) {
  if (config.lifts && config.lifts[id]) return config.lifts[id].name || id;
  if (id === 'koerpergewicht') return t('chk.koerpergewicht');
  const k = `chk.${id}`;
  const n = t(k);
  return n === k ? id : n;
}

// Die Stufe faerbt, was man sonst aus der Prozentzahl erst ableiten muesste.
const STUFE_FARBE = { stimmt: 'var(--gruen)', leicht: 'var(--rost)', deutlich: 'var(--rot)' };
const vzPro = n => `${n > 0 ? '+' : ''}${n} %`;

function renderVerhaeltnisse(logs) {
  const v = ST.verhaeltnisse(state, config, logs, gewichtsPunkte);
  if (!v.paare.length) { $('hist-verhaeltnisse').innerHTML = ''; return; }

  const paarHtml = p => {
    const farbe = STUFE_FARBE[p.stufe];
    return `<div class="verh">
      <div class="vk">
        <span class="vn">${escHtml(seitenName(p.oben))} : ${escHtml(seitenName(p.unten))}</span>
        <span class="vd" style="color:${farbe}">${vzPro(p.abweichung)}</span>
      </div>
      <div class="vz">
        <span>${dez(p.ist, 2)}</span>
        <span class="vs">${escHtml(t('verh.ziel'))} ${dez(p.ziel, 2)}</span>
        <span class="vq">${escHtml(t(p.herkunft === 'tabelle' ? 'verh.tabelle' : 'verh.faustregel'))}</span>
      </div>
      <div class="fine">${P.fmtWeight(p.gewichtOben)} / ${P.fmtWeight(p.gewichtUnten)}${
        p.persoenlich ? ` · ${escHtml(t('verh.vorDerPause', {
          ziel: dez(p.persoenlich.ziel, 2), abw: vzPro(p.persoenlich.abweichung) }))}` : ''}</div>
      ${p.gemessen ? `<div class="fine">${escHtml(t('verh.gemessen', {
        ist: dez(p.gemessen.ist, 2), abw: vzPro(p.gemessen.abweichung),
        o: p.gemessen.oben, u: p.gemessen.unten }))}</div>` : ''}
    </div>`;
  };
  const zeilen = v.lift.map(paarHtml).join('');

  // Die Diagnose steht ueber den Paaren: das ist die Aussage, die Paare
  // sind die Begruendung. Andersherum liest man vier Zahlen und muss
  // selbst kombinieren — genau die Arbeit, die der Block abnehmen soll.
  const a = v.ausreisser;
  const info = a ? LIFT_INFO[a.lift] : null;
  const diagnose = a ? `
    <div class="diagnose ${a.richtung}">
      <div class="kicker">${escHtml(t('verh.diagnose'))}</div>
      <p class="dl">${escHtml(t(a.richtung === 'zurueck' ? 'verh.haengtZurueck' : 'verh.istVoraus',
        { name: liftName(a.lift), n: a.treffer }))}</p>
      ${info && info.nachholen ? `<p class="dn">${escHtml(info.nachholen)}</p>` : ''}
      ${info && info.korrektur && a.richtung === 'zurueck' ? `
        <div class="dz">${info.korrektur.uebungen.map(x =>
          `<div class="kv"><span class="k">${escHtml(x.dosis)}</span><span class="v">${escHtml(x.name)}</span></div>`).join('')}</div>
        <button class="btn ghost small" id="verh-bib">${escHtml(t('verh.inDieBibliothek'))}</button>` : ''}
    </div>` : `<p class="fine">${escHtml(t('verh.allesRund'))}</p>`;

  // Die zweite Gruppe erscheint nur, soweit Pruefwerte eingetragen sind.
  // Fehlt alles, steht dort ein Satz, was man davon haette — und nicht
  // eine leere Ueberschrift.
  const offen = ST.PRUEFWERTE.filter(x => !(config.checks && config.checks[x.id])).length;
  const pruefBlock = v.pruefung.length ? `
    <h2>${escHtml(t('verh.pruefH'))}</h2>
    <p class="fine">${escHtml(t('verh.pruefLead'))}${
      offen ? ' ' + escHtml(t('verh.pruefOffen', { n: offen })) : ''}</p>
    ${v.schwach.length ? `<p class="fine" style="color:var(--rost)">${escHtml(
      t('verh.pruefSchwach', { namen: v.schwach.map(seitenName).join(', ') }))}</p>` : ''}
    <div class="verh-liste">${v.pruefung.map(paarHtml).join('')}</div>` : `
    <h2>${escHtml(t('verh.pruefH'))}</h2>
    <p class="fine">${escHtml(t('verh.pruefLeer'))}</p>`;

  $('hist-verhaeltnisse').innerHTML = `
    <h2 data-i18n="verh.h">${escHtml(t('verh.h'))}</h2>
    <p class="fine">${escHtml(t('verh.lead'))}</p>
    ${diagnose}
    <div class="verh-liste">${zeilen}</div>
    <p class="fine">${escHtml(t('verh.fine'))}</p>
    ${pruefBlock}`;

  const knopf = $('verh-bib');
  if (knopf) knopf.onclick = () => zeigeBibliothek('Kraft');
}

function renderHochrechnung(logs) {
  const h = ST.hochrechnung(logs, config, new Date(), 56, state);
  const zeigbar = h.filter(x => x.lage !== 'zuWenig' && x.lage !== 'keinZiel');
  if (!zeigbar.length) { $('hist-hochrechnung').innerHTML = ''; return; }

  const zeilen = zeigbar.map(x => {
    const text = {
      erreicht: () => `<span style="color:var(--gruen)">${escHtml(t('hoch.erreicht', { datum: x.seit }))}</span>`,
      laeuft:   () => escHtml(t('hoch.laeuft', { wochen: x.wochen, rate: x.proWoche })),
      steht:    () => `<span style="color:var(--rost)">${escHtml(t('hoch.steht'))}</span>`
    }[x.lage]();
    return `<div class="reihe">
      <span class="l">${escHtml(liftName(x.lift))}</span>
      <span class="v">${P.fmtWeight(x.aktuell)} <small>${escHtml(t('hoch.von', { ziel: x.ziel }))}</small></span>
    </div><div class="hoch-text">${text}</div>`;
  }).join('');

  $('hist-hochrechnung').innerHTML = `
    <h2>${escHtml(t('hoch.h'))}</h2>
    <div class="pr">${zeilen}</div>
    <p class="fine">${escHtml(t('hoch.fine'))}</p>`;
}

/**
 * Der Verlauf der wiederkehrenden Sachen.
 *
 * Strukturelles steht hier nicht: es gibt keinen Verlauf zu zeigen, und
 * eine flache Linie ueber Monate saehe nach Stagnation aus, wo in
 * Wirklichkeit gar nichts zu erwarten war.
 */
function renderKoerper(logs) {
  const box = $('hist-koerper');
  if (!box) return;
  // Strukturelles hat keine Rueckmeldungen, wohl aber Physio-Runden mit Stufe und Schmerz.
  const mit = VL.alle(config).filter(v => (v.art !== 'strukturell' && VL.reihe(logs, v.id).length)
    || PH.verlauf(logs, v.id).length);
  if (!mit.length) { box.innerHTML = ''; return; }

  const FARBE = { besser: 'var(--gruen)', gleich: 'var(--muted)', schlechter: 'var(--rot)' };
  const zeilen = mit.map(v => {
    const gefragt = v.art !== 'strukturell' && VL.reihe(logs, v.id).length > 0;
    const wie = VL.lage(logs, v.id);
    const uf = gefragt ? VL.umfeld(logs, v.id) : null;
    // Punktband statt Kurve: es sind drei Stufen, keine Messwerte — eine
    // Linie wuerde eine Genauigkeit vortaeuschen, die es nicht gibt.
    const band = wie.reihe.slice(-20).map(pk =>
      `<span class="kp" style="background:${FARBE[pk.stufe]}" title="${escHtml(pk.date)}"></span>`).join('');
    return `<div class="pr">
      <div class="reihe">
        <span class="l">${escHtml(v.was)}</span>
        <span class="v">${gefragt && wie.richtung
          ? `<span style="color:${FARBE[wie.richtung]}">${escHtml(t(`inj.trend.${wie.richtung}`))}</span>`
          : gefragt ? '—' : ''}</span>
      </div>
      ${gefragt ? `<div class="kband">${band}</div>
      <div class="hoch-text">${escHtml(tn('koerper.punkte', wie.punkte, { seit: wie.seitWann || v.seit || '—' }))}${
        uf ? ' ' + escHtml(tn('koerper.umfeld', uf.faelle, { faelle: uf.faelle, schnitt: uf.schnitt, tage: uf.tage })) : ''}</div>` : ''}
      ${physioVerlauf(logs, v.id)}
    </div>`;
  }).join('');

  box.innerHTML = `
    <h2>${escHtml(t('koerper.h'))}</h2>
    <p class="fine">${escHtml(t('koerper.lead'))}</p>
    ${zeilen}
    ${mit.some(v => v.art !== 'strukturell' && VL.umfeld(logs, v.id)) ? `<p class="fine">${escHtml(t('koerper.fine'))}</p>` : ''}`;
}

/** Schmerz als Punkte (hoeher = mehr), darunter je Tag die Stufe. Keine Linie, kein Urteil. */
function physioVerlauf(logs, id) {
  const tage = PH.verlauf(logs, id).slice(-20);
  if (!tage.length) return '';
  const mitSchmerz = tage.filter(x => x.schmerz !== null);
  const letzte = tage[tage.length - 1];
  const spalten = tage.map(x => `<span class="ps" title="${escHtml(x.date)}">
      <span class="ps-feld">${x.schmerz === null ? '' : `<span class="ps-punkt" style="bottom:${x.schmerz * 10}%"></span>`}</span>
      <span class="ps-stufe">${x.stufe ?? '·'}</span></span>`).join('');
  const zeile = [t('physio.verlauf'),
    mitSchmerz.length ? t('physio.zuletztSchmerz', { n: mitSchmerz[mitSchmerz.length - 1].schmerz }) : '',
    letzte.stufe ? t('physio.zuletztStufe', { n: letzte.stufe }) : ''].filter(Boolean).join(' · ');
  return `<div class="pverlauf">${spalten}</div><div class="hoch-text">${escHtml(zeile)}</div>`;
}

/** Kleine Kurve aus `sparkline()`. Die Funktion liefert Pfade, kein SVG. */
function sparkSvg(punkte, hoehe = 34) {
  if (!punkte || punkte.length < 3) return '';
  const sp = ST.sparkline(punkte, 300, hoehe, 3);
  if (!sp) return '';
  return `<div class="spark"><svg viewBox="0 0 300 ${hoehe}" preserveAspectRatio="none" aria-hidden="true">
    <path d="${sp.flaeche}" fill="var(--tint-akzent)"/>
    <path d="${sp.linie}" fill="none" stroke="var(--akzent)" stroke-width="1.5"
          stroke-linejoin="round" stroke-linecap="round"/>
  </svg></div>`;
}

function renderRelativKraft(logs) {
  const r = ST.relativKraft(state, gewichtsPunkte);
  // Ohne Waage entfaellt der Block ganz. Eine Ueberschrift mit dem Hinweis,
  // dass hier nichts steht, ist schlechter als gar keine Ueberschrift.
  if (!r) { $('hist-relativ').innerHTML = ''; return; }

  const zeilen = r.werte.map(w => {
    const punkte = ST.relativReihe(logs, gewichtsPunkte, w.lift);
    return `<div class="relz">
      <div class="reihe">
        <span class="l">${escHtml(liftName(w.lift))}</span>
        <span class="v">${dez(w.wert, 2)}× <small>${P.fmtWeight(w.gewicht)}</small></span>
      </div>${sparkSvg(punkte, 34)}
    </div>`;
  }).join('');

  $('hist-relativ').innerHTML = `
    <h2>${escHtml(t('rel.h'))}</h2>
    <p class="fine">${escHtml(t('rel.lead', { kg: r.koerpergewicht, datum: r.datum }))}</p>
    <div class="pr">${zeilen}</div>`;
}

function renderPlateaus(logs) {
  const p = ST.plateaus(logs, state, config);
  // Der Block heisst "Wo es klemmt" — also gehoert nur hinein, wo auch
  // etwas klemmt. Ein Gewicht, das steht, waehrend alle Saetze sitzen,
  // ist kein Plateau; es steht dann aus einem anderen Grund, und den
  // kennt diese Auswertung nicht.
  const auffaellig = p.filter(x =>
    x.offeneFails > 0 || x.fehl > 0 || (x.satzQuote !== null && x.satzQuote < 95));
  // Lifts nach 5x5: welche Stufe gerade laeuft, und der Weg zurueck.
  const gestuft = Object.keys(config.lifts).filter(id => state.lifts[id] && state.lifts[id].schema);
  if (!auffaellig.length && !gestuft.length) { $('hist-plateaus').innerHTML = ''; return; }
  const stufenHtml = gestuft.map(id => {
    const jetzt = P.liftSchema(config, id, state.lifts[id].schema), basis = P.liftSchema(config, id, 0);
    return `<div class="reihe">
      <span class="l">${escHtml(liftName(id))}</span>
      <span class="v">${P.schemaText(jetzt)}</span>
    </div>
    <div class="hoch-text">${escHtml(t('schema.tourZeile', { schema: P.schemaText(jetzt), basis: P.schemaText(basis) }))}
      <button type="button" class="link schema-zurueck" data-lift="${escHtml(id)}">${escHtml(t('schema.zurueck', { basis: P.schemaText(basis) }))}</button></div>`;
  }).join('');

  // "Seit N Einheiten" steht in der Textzeile, nicht im Kopf: dort liegt
  // es neben dem Gewicht und sprengt bei langen Lift-Namen die Zeile.
  const zeilen = auffaellig.map(x => `
    <div class="reihe">
      <span class="l">${escHtml(liftName(x.lift))}</span>
      <span class="v">${P.fmtWeight(x.gewicht)}</span>
    </div>
    <div class="hoch-text">${escHtml(t(x.stehtSeit >= 2 ? 'plat.detail' : 'plat.detailKurz', {
      n: x.stehtSeit, fehl: x.fehl, einheiten: x.einheiten,
      satz: x.satzQuote === null ? '—' : `${x.satzQuote} %`
    }))}${x.offeneFails > 0 ? ` <span style="color:var(--rost)">${escHtml(
      tn('plat.offen', x.offeneFails))}</span>` : ''}</div>`).join('');

  $('hist-plateaus').innerHTML = `
    <h2>${escHtml(t('plat.h'))}</h2>
    ${stufenHtml ? `<div class="pr">${stufenHtml}</div>` : ''}
    ${zeilen ? `<div class="pr">${zeilen}</div>
    <p class="fine">${escHtml(t('plat.fine'))}</p>` : ''}`;
  $('hist-plateaus').querySelectorAll('.schema-zurueck').forEach(b => { b.onclick = () => schemaZurueck(b.dataset.lift); });
}

/** Aftershow in der Tour: je Hilfsuebung bester Satz, wie oft, zuletzt. */
function renderHilfsBilanz(logs) {
  const box = $('hist-hilfs');
  if (!box) return;
  const b = HL.bilanz(logs);
  const liste = HL.HILFS.filter(h => b[h.id]);
  if (!liste.length) { box.innerHTML = ''; return; }
  box.innerHTML = `
    <h2>${escHtml(t('hilfs.tour'))}</h2>
    <div class="pr">${liste.map(h => {
      const x = b[h.id];
      return `<div class="reihe"><span class="l">${escHtml(t(`hilfs.${h.id}`))}</span><span class="v">${x.bester}</span></div>
        <div class="hoch-text">${escHtml(t('hilfs.tourZeile', { n: x.bester, einheiten: x.einheiten, reps: HL.repsText(x.letzte.reps) }))}</div>`;
    }).join('')}</div>
    <p class="fine">${escHtml(t('hilfs.tourFine'))}</p>`;
}

function renderTour(logs) {
  renderStats(logs);
  renderAngeben(logs);
  renderKalender(logs);
  renderLast(logs);
  renderTonnage(logs);
  renderFormVerlauf();
  renderAbnehmen();
  renderWattProKg();
  renderPRs(logs);
  renderVerhaeltnisse(logs);
  renderHochrechnung(logs);
  renderRelativKraft(logs);
  renderPlateaus(logs);
  renderHilfsBilanz(logs);
  renderKoerper(logs);
  renderAnsageAbgleich(logs);
  renderCharts(logs);
  renderKugel(logs);
  renderIntensitaet();
  renderAerob();
  renderRad();
  renderListe(logs);
  renderSoundcheckArchiv();
}

function renderPRs(logs) {
  const p = ST.prs(logs);
  const zeilen = Object.entries(config.lifts).filter(([id, def]) => !P.istVariante(def) || p[id]).map(([id, def]) => {
    const e = p[id];
    const z = (label, wert, zusatz) =>
      `<div class="reihe"><span class="l">${label}</span><span class="v">${wert}${zusatz ? `<small>${zusatz}</small>` : ''}</span></div>`;
    // Auch ohne eigene Einheit gehoert die alte Bestleistung sichtbar —
    // gerade dann ist sie die einzige Zahl, die etwas ueber dich sagt.
    if (!e) return `<div class="pr"><div class="k">${escHtml(def.name)}</div>
      <div class="reihe"><span class="l">${t('pr.keineEinheit')}</span><span class="v">—</span></div>
      ${def.reference ? z(t('pr.vorDerPause'), P.fmtWeight(def.reference)) : ''}
      ${rekordZeile(id)}</div>`;

    return `<div class="pr">
      <div class="k">${escHtml(def.name)}</div>
      ${e.arbeit ? z(t('pr.schwersterSatz'), P.fmtWeight(e.arbeit.weight), e.arbeit.date) : z(t('pr.schwersterSatz'), '—')}
      ${e.gemessen ? z(t('pr.gemessen'), P.fmtWeight(e.gemessen.weight), e.gemessen.date) : ''}
      ${e.maximum ? z(t('pr.maximum'), `${e.maximum.wert} kg`,
          `${e.maximum.weight}×${e.maximum.reps} · ${e.maximum.formel}`) : ''}
      ${e.untergrenze ? z(t('pr.mindestens'), `${e.untergrenze.wert} kg`,
          t('pr.aus', { w: e.untergrenze.weight, r: e.untergrenze.reps })) : ''}
      ${def.reference ? z(t('pr.vorDerPause'), P.fmtWeight(def.reference)) : ''}
      ${rekordZeile(id)}
    </div>`;
  }).join('');
  $('hist-prs').innerHTML = zeilen + weitereRekorde() + `<p class="fine">${t('pr.fine')}</p>`;
}

// Ansage-Stufe, Farbe und Text je Urteil — auf einen Blick statt einer Zahl,
// die man erst deuten muesste.
const ANSAGE_TONE = { TECHNIK: 'technik', SOLIDE: 'normal', HART: 'hart', SCHWER: 'hart' };
const urteilText = u => t(`ans.${u}`);
const URTEIL_FARBE = { treffer: 'var(--gruen)', schwerer: 'var(--rost)', leichter: 'var(--stahl)' };

/**
 * Macht die Ansage ueberpruefbar statt behauptet: was vor der Einheit
 * vorhergesagt wurde (TECHNIK/SOLIDE/HART/SCHWER), gegen das, was du
 * danach als Gefuehl eingetragen hast.
 */
function renderAnsageAbgleich(logs) {
  const a = ST.ansageAbgleich(logs);
  if (!a.gesamt) {
    $('hist-ansage').innerHTML = `<p class="fine">${t('ans.leer')}</p>`;
    return;
  }

  const zeilen = a.eintraege.map(e => `
    <div class="pr" style="border-left:2px solid ${URTEIL_FARBE[e.urteil]}">
      <div class="k">${escHtml(e.date.slice(8))}.${escHtml(e.date.slice(5, 7))}. · Workout ${escHtml(e.workout)}</div>
      <div class="reihe"><span class="l">${t('ans.angesagt')}</span>
        <span class="v"><span class="tone ${ANSAGE_TONE[e.angesagt]}" style="font-size:0.59375rem;padding:2px 7px">${escHtml(tonWort(e.angesagt))}</span></span></div>
      <div class="reihe"><span class="l">${t('ans.gefuehlt')}</span><span class="v">${gefuehlLabel(e.gefuehlt)}</span></div>
      <div class="reihe"><span class="l">${t('ans.urteil')}</span><span class="v" style="color:${URTEIL_FARBE[e.urteil]}">${urteilText(e.urteil)}</span></div>
    </div>`).join('');

  $('hist-ansage').innerHTML = `
    <div class="pr" style="border-left:2px solid var(--akzent)">
      <div class="k">${t('ans.kopf', { treffer: a.treffer, gesamt: a.gesamt })}</div>
      <div class="reihe"><span class="l">${t('ans.schwerer')}</span><span class="v">${a.schwerer}</span></div>
      <div class="reihe"><span class="l">${t('ans.leichter')}</span><span class="v">${a.leichter}</span></div>
    </div>
    ${zeilen}
    <p class="fine">${t('ans.fine')}</p>`;
}

/* ================= Scheiben und Form ================= */

/** Was pro Seite auf die Stange gehört — spart Rechnen zwischen den Sätzen. */
function plattenZeile(gewicht) {
  const pt = P.plattenText(gewicht, ladeConfig());
  if (!pt) return `<p class="platten nicht">${t('ses.plattenNicht')}</p>`;
  if (pt === 'leere Stange') return `<p class="platten">${t('ses.plattenLeer')}</p>`;
  // Die zweite Zeile erscheint nur, wenn sie etwas anderes sagt — kommt
  // die erste ohnehin ohne 25er und 15er aus, gibt es nichts zu zeigen.
  const alt = P.plattenGaengigText(gewicht, ladeConfig());
  return `<p class="platten">${t('ses.platten')} <b>${pt}</b></p>${
    alt ? `<p class="platten alt">${t('ses.plattenOder')} <b>${alt}</b></p>` : ''}`;
}

/** Form aus intervals.icu — ein Hinweis, keine Anweisung. */
function formZeile() {
  if (!form) return '';
  const farbe = { frisch: 'var(--gruen)', neutral: 'var(--muted)', muede: 'var(--rost)', platt: 'var(--rot)' }[form.stufe];
  return `<p class="formzeile" style="border-top-color:${farbe}">
    <span class="fw" style="color:${farbe}">${t('form.zeile', { v: `${form.form > 0 ? '+' : ''}${form.form}` })}</span>
    <span class="ft">${form.text}</span>
    <span class="fd">${t('form.detail', { f: form.fitness, e: form.ermuedung })}</span>
  </p>`;
}

/** HRV/Schlaf aus intervals.icu — separat von Form, weil beide etwas anderes sehen. */
function erholungsZeile() {
  if (!erholung) return '';
  const farbe = FARBE.erholung[erholung.stufe];
  const label = t(`erh.${erholung.stufe}`);
  const teile = [];
  const sdnn = erholung.hrvArt === 'sdnn';
  if (erholung.hrv != null) teile.push(erholung.basis != null
    ? t(sdnn ? 'erh.hrvSdnnBasis' : 'erh.hrvBasis', { v: erholung.hrv, b: erholung.basis })
    : t(sdnn ? 'erh.hrvSdnn' : 'erh.hrv', { v: erholung.hrv }));
  if (erholung.ruhepuls != null) teile.push(erholung.ruhepulsBasis != null
    ? t('erh.ruhepulsBasis', { v: erholung.ruhepuls, b: erholung.ruhepulsBasis })
    : t('erh.ruhepuls', { v: erholung.ruhepuls }));
  if (erholung.schlafStunden != null) teile.push(t('erh.schlaf', { h: dez(erholung.schlafStunden, 1) }));
  if (erholung.schlafwert != null) teile.push(t('erh.schlafwert', { v: erholung.schlafwert }));
  const bf = erholung.befinden || {};
  if (bf.soreness >= 3) teile.push(t('erh.kater'));
  if (bf.fatigue >= 3) teile.push(t('erh.muedigkeit'));
  return `<p class="formzeile" style="border-top-color:${farbe}">
    <span class="fw" style="color:${farbe}">${t('erh.zeile', { label })}</span>
    <span class="ft">${teile.join(' · ') || t('erh.keineWerte')}</span>
    <span class="fd">${t(erholung.stufe !== 'ok' ? 'erh.fliesst' : 'erh.quelle')}</span>
  </p>`;
}

/* ================= Übertragung nach intervals.icu ================= */

/**
 * Einheit als Aktivität nach intervals.icu übertragen — aufgerufen aus der
 * Warteschlange beim nächsten App-Start, nicht mehr direkt beim Abschluss
 * (siehe queueIcuPush): die Apple Watch erkennt Krafttraining oft selbst
 * über die Herzfrequenz und schickt es via Strava nach intervals.icu, aber
 * erst mit Verzögerung. Ein sofortiger Abgleich käme dem meist zuvor und
 * die Einheit stünde doppelt in Fitness und Ermüdung.
 *
 * Gibt true zurück, wenn nichts mehr zu tun ist (gepusht, als Dublette
 * erkannt oder gar nicht zuständig), false, wenn es später erneut
 * versucht werden soll — dann bleibt der Eintrag in der Warteschlange.
 */
async function uebertrageNachIcu(log) {
  if (!ICU.pushAktiv() || !ICU.isConfigured()) return true;
  const aktivitaet = ICU.alsAktivitaet(log, config);
  if (!aktivitaet) return true;                  // ohne Dauer keine erfundene Last
  try {
    const tag = aktivitaet.start_date_local.slice(0, 10);
    const vorhanden = await ICU.alleAktivitaeten(tag, tag);
    if (ICU.schonErfasst(log, vorhanden)) {
      banner(t('msg.schonErfasst', { datum: log.date }), 'ok', 5000);
      return true;
    }
    await ICU.pushAktivitaet(aktivitaet);
    banner(t('msg.anIcu', { datum: log.date, last: aktivitaet.icu_training_load }), 'ok', 4000);
    return true;
  } catch (e) {
    banner(t('msg.icuFehler', { msg: e.message }), 'err', 7000);
    return false;
  }
}

/** Warteschlange aus queueIcuPush beim App-Start abarbeiten. */
async function verarbeiteIcuQueue() {
  const q = ICU.pendingPush();
  if (!q.length) return;
  const rest = [];
  for (const log of q) {
    if (!(await uebertrageNachIcu(log))) rest.push(log);
  }
  ICU.clearPushQueue(rest);
}

/* ================= Radfahrten ================= */

/**
 * Die Fahrten dieser Sitzung, ersatzweise aus dem Zwischenspeicher.
 * An einer Stelle, damit das Entdoppeln nicht an einem der Aufrufer
 * vorbeigeht — sonst zeigen Verlauf und Startbildschirm verschiedene Zahlen.
 */
function fahrtenListe() {
  return alleFahrten.length ? alleFahrten : ICU.entdoppeln(ICU.normalisiere(S.cached().fahrten || []));
}

/**
 * Die Fahrten kommen fertig aus intervals.icu — hier werden sie nur
 * sichtbar gemacht. Ohne diese Ansicht hat man zwei Trainingsleben
 * und sieht immer nur eines davon.
 */
function renderRad() {
  const box = $('hist-rad');
  if (!box) return;

  let fahrten = fahrtenListe();

  if (!ICU.isConfigured()) {
    box.innerHTML = `<p class="fine">${t('rad.nichtVerbunden')}</p>`;
    return;
  }
  if (!fahrten.length) {
    box.innerHTML = `<p class="fine">${t('rad.keine')}</p>`;
    return;
  }

  const st = ST.radStats(fahrten);
  const wochen = ST.radWochen(fahrten, 12);
  const maxLast = Math.max(1, ...wochen.map(w => w.last));
  const breite = 300, hoehe = 64, luecke = 3;
  const bw = (breite - luecke * (wochen.length - 1)) / wochen.length;

  const balken = wochen.map((w, i) => {
    const h = Math.max(w.last > 0 ? 2 : 0, (w.last / maxLast) * hoehe);
    const x = i * (bw + luecke);
    return `<rect x="${x.toFixed(1)}" y="${(hoehe - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}"
      fill="${i === wochen.length - 1 ? 'var(--akzent)' : 'var(--stahl)'}" opacity="${w.last ? 0.85 : 0.25}"/>`;
  }).join('');

  const sortiert = [...fahrten].sort((a, b) => b.date.localeCompare(a.date));
  const zahl = n => Number(n).toLocaleString(locale());
  const stat = (name, wert, einheit, unter) => `<div class="stat"><div class="n">${escHtml(name)}</div>
    <div class="v">${escHtml(wert)}${einheit ? `<span style="font-size:0.875rem"> ${escHtml(einheit)}</span>` : ''}</div>
    ${unter ? `<div class="s">${escHtml(unter)}</div>` : ''}</div>`;

  box.innerHTML = `
    <div class="stats">
      ${stat(t('rad.fahrten'), st.anzahl, '', t('rad.proWoche', { n: st.proWoche ?? '—' }))}
      ${stat(t('rad.imSattel'), zahl(st.stunden), 'h', `${zahl(st.km)} km`)}
      ${stat(t('rad.lastGesamt'), zahl(st.last), '', st.anzahl ? t('rad.lastSchnitt', { n: Math.round(st.last / st.anzahl) }) : '')}
      ${st.kcal ? stat(t('rad.energie'), zahl(st.kcal), 'kcal', '') : ''}
      ${st.wattSchnitt ? stat(t('rad.leistung'), st.wattSchnitt, 'W',
        st.ftpAnteil ? t('rad.ftpAnteil', { p: st.ftpAnteil, ftp: Math.round(st.ftp) }) : t('rad.ohneFtp')) : ''}
    </div>
    <div class="radbar">
      <div class="h"><span class="t">${t('rad.wochenlast')}</span><span class="r">${t('rad.gesamt', { n: st.last })}</span></div>
      <svg viewBox="0 0 ${breite} ${hoehe}" preserveAspectRatio="none" aria-hidden="true">${balken}</svg>
      <div class="h" style="margin:7px 0 0">
        <span class="t">${wochen[0].woche.slice(5)}</span>
        <span class="t">${t('rad.dieseWoche')}</span></div>
    </div>
    ${kadenzKarte(fahrten)}
    ${npKarte(fahrten)}
    ${bestwerteKarte(fahrten)}
    ${sortiert.slice(0, 20).map(fahrtZeile).join('')}
    ${sortiert.length > 20 ? `<p class="fine">${t('rad.weitere', { n: sortiert.length - 20 })}</p>` : ''}`;
}

/** Zone als Abzeichen: ruhig gruen, Schwelle stahl, darueber rost. */
const zonenTon = z => /^Z[12]$/.test(z) ? 'ruhig' : /^(Z3|SS)$/.test(z) ? 'mittel' : 'hart';

/** Eine Fahrt mit ihren Werten. Was fehlt, faellt weg. */
function fahrtZeile(r) {
  const chip = (k, n) => n ? `<span class="chip">${escHtml(t(`rad.chip.${k}`, { n }))}</span>` : '';
  const zone = ST.hauptZone(r.zonen);
  const ifWert = r.intensitaet > 0 ? r.intensitaet.toLocaleString(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : null;
  const werte = [chip('watt', r.watt && Math.round(r.watt)), chip('np', r.np && Math.round(r.np)), chip('if', ifWert),
    chip('last', r.load && Math.round(r.load)), chip('hf', r.hf && Math.round(r.hf)), chip('kadenz', r.kadenz),
    chip('rpe', r.rpe), r.gefuehl ? `<span class="chip">${escHtml(t(`rad.gefuehl.${r.gefuehl}`))}</span>` : '',
    Array.isArray(r.bestwerte) && r.bestwerte.length ? `<span class="chip best">${escHtml(t('rad.chip.best'))}</span>` : ''].join('');
  return `
      <div class="fahrt">
        <div class="d">${escHtml(r.date)}</div>
        <div class="n">${escHtml(r.name)}</div>
        <div class="m">${escHtml(r.minutes)} Min · ${escHtml(r.km)} km</div>
        ${werte || zone ? `<div class="werte">${zone ? `<span class="zone ${zonenTon(zone)}" title="${escHtml(t('rad.chip.zone', { z: zone }))}">${escHtml(zone)}</span>` : ''}${werte}</div>` : ''}
      </div>`;
}

/** Trittfrequenz je Fahrt gegen das eigene Ziel (Backstage, Vorgabe 80 rpm). */
function kadenzKarte(fahrten) {
  const k = ST.kadenzReihe(fahrten, PS.kadenzZiel(config));
  const kopf = `<div class="h"><span class="t">${t('rad.kadenz')}</span>
      ${k.schnitt5 ? `<span class="r">${escHtml(k.schnitt5)} rpm</span>` : ''}</div>`;
  if (k.punkte.length < 2) return `<div class="radbar kadenz">${kopf}<p class="fine">${t('rad.kadenzLeer')}</p></div>`;
  const punkte = k.punkte.slice(-24);
  const breite = 300, hoehe = 90, rand = 8;
  const werte = punkte.map(p => p.kadenz).concat(k.ziel);
  const min = Math.min(...werte) - 3, max = Math.max(...werte) + 3;
  const x = i => rand + (i / (punkte.length - 1)) * (breite - 2 * rand);
  const y = v => rand + (1 - (v - min) / (max - min)) * (hoehe - 2 * rand);
  const linie = punkte.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.kadenz).toFixed(1)}`).join(' ');
  const satz = k.serie
    ? tn('rad.kadenzAm', k.serie, { ab: k.ab })
    : t('rad.kadenzFehlt', { d: Math.max(1, k.ziel - (k.schnitt5 || 0)), ziel: k.ziel });
  return `
    <div class="radbar kadenz">
      ${kopf}
      <svg class="frei" viewBox="0 0 ${breite} ${hoehe}" aria-hidden="true">
        <line x1="0" x2="${breite}" y1="${y(k.ziel).toFixed(1)}" y2="${y(k.ziel).toFixed(1)}" stroke="var(--gruen)" stroke-width="1.5" stroke-dasharray="5 4"/>
        <path d="${linie}" fill="none" stroke="var(--stahl)" stroke-width="2" stroke-linejoin="round"/>
        ${punkte.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.kadenz).toFixed(1)}" r="${p.amZiel ? 4 : 3}"
          fill="${p.amZiel ? 'var(--gruen)' : 'var(--stahl)'}"${p.amZiel ? ' class="am"' : ''}/>`).join('')}
      </svg>
      <div class="h" style="margin:7px 0 0"><span class="t">${escHtml(punkte[0].date.slice(5))}</span>
        <span class="t ziel">${t('rad.kadenzZiel', { ziel: k.ziel })}</span></div>
      <p class="fine" style="margin:6px 0 0">${escHtml(satz)}</p>
    </div>`;
}

/** Neue Leistungs-Bestwerte, wie intervals.icu sie je Fahrt meldet. */
function bestwerteKarte(fahrten) {
  const liste = ST.radBestwerte(fahrten);
  if (!liste.length) return '';
  const dauer = s => s < 60 ? t('rad.dauer.s', { n: s }) : t('rad.dauer.min', { n: Math.round(s / 6) / 10 });
  return `
    <div class="radbar bestwerte">
      <div class="h"><span class="t">${t('rad.bestwerte')}</span><span class="r">★ ${liste.length}</span></div>
      <ul class="bestliste">${liste.map(b => `<li>
        <span class="best-wann">${escHtml(b.date)}${b.fahrt ? ` · ${escHtml(b.fahrt)}` : ''}</span>
        <span class="best-was">${escHtml(b.text || t('rad.bestwertWert', { dauer: dauer(b.secs), w: Math.round(b.wert) }))}</span></li>`).join('')}</ul>
    </div>`;
}

/** Ø Watt und NP je Fahrt nebeneinander: wie gleichmaessig gefahren wurde. */
function npKarte(fahrten) {
  const { reihe, aufschlag } = ST.wattGegenNp(fahrten, 12);
  if (reihe.length < 2) return '';
  const breite = 300, hoehe = 64;
  const max = Math.max(...reihe.map(f => f.np));
  const slot = breite / reihe.length, b = Math.min(10, slot * 0.36);
  const rect = (x, v, farbe, klasse) => {
    const h = Math.max(2, v / max * hoehe);
    return `<rect class="${klasse}" x="${x.toFixed(1)}" y="${(hoehe - h).toFixed(1)}" width="${b.toFixed(1)}" height="${h.toFixed(1)}" fill="${farbe}"/>`;
  };
  const balken = reihe.map((f, i) => {
    const mitte = i * slot + slot / 2;
    return rect(mitte - b - 1, f.watt, 'var(--stahl)', 'watt') + rect(mitte + 1, f.np, 'var(--akzent)', 'np');
  }).join('');
  return `
    <div class="radbar np">
      <div class="h"><span class="t">${t('rad.np')}</span><span class="r">+${escHtml(aufschlag)} %</span></div>
      <svg viewBox="0 0 ${breite} ${hoehe}" preserveAspectRatio="none" aria-hidden="true">${balken}</svg>
      <div class="legende"><span><i class="watt"></i>${t('rad.legendeWatt')}</span><span><i class="np"></i>${t('rad.legendeNp')}</span></div>
      <p class="fine" style="margin:6px 0 0">${escHtml(t(aufschlag <= 5 ? 'rad.npGleich' : 'rad.npWechsel', { p: aufschlag }))}</p>
    </div>`;
}


/* ---------- Deine Stimme und deine Geschichte (Backstage) ----------
   Diese drei Felder sind der Unterschied zwischen einem Timer mit Tabelle
   und einer App, die etwas ueber dich weiss. Sie lagen bisher nur in
   handgeschriebenem JSON — erreichbar fuer genau eine Person.            */

function renderPersoenlich() {
  const box = $('pers-rekorde');
  if (!box || !config) return;

  $('pers-grund').value = (config.ziele && config.ziele.warum) || '';
  $('pers-checkin').value = (config.ziele && config.ziele.checkin) || '';
  $('pers-zeilen').value = PS.eigeneZeilen(stimme);

  box.innerHTML = PS.rekordEntwurf(config).map(r => `
    <div class="pers-rekord" data-id="${escHtml(r.id)}">
      <div class="n">${escHtml(r.name)}</div>
      <div class="felder">
        <label><span>${t('pers.datum')}</span>
          <input class="pr-datum" type="date" value="${escHtml(r.datum)}"></label>
        <label><span>${t('pers.einzel')}</span>
          <input class="pr-einzel" type="number" inputmode="decimal" step="2.5" min="0"
                 value="${escHtml(r.bestesEinzel)}" placeholder="kg"></label>
        <label><span>${t('pers.fuenfer')}</span>
          <input class="pr-fuenfer" type="number" inputmode="decimal" step="2.5" min="0"
                 value="${escHtml(r.bestes5er)}" placeholder="kg"></label>
      </div>
    </div>`).join('');

  renderChecks();
  renderVerletzungen();
}

/**
 * Die Pruefwerte. Gewicht und Wiederholungen getrennt, weil die App sonst
 * nicht weiss, was der Wert bedeutet: fuenf Klimmzuege mit zehn Kilo sind
 * etwas anderes als einer mit dreissig, und ohne die Wiederholungszahl
 * liessen sich beide nicht auf dieselbe Basis bringen wie die
 * Arbeitsgewichte.
 */
function renderChecks() {
  const box = $('pers-checks');
  if (!box) return;
  const ids = ST.PRUEFWERTE.map(x => x.id);
  const def = Object.fromEntries(ST.PRUEFWERTE.map(x => [x.id, x]));

  box.innerHTML = PS.checkEntwurf(config, ids).map(c => `
    <div class="pers-rekord chk" data-id="${escHtml(c.id)}">
      <div class="n">${escHtml(t(`chk.${c.id}`))}</div>
      <p class="fine">${escHtml(t(`chk.${c.id}.hinweis`))}</p>
      <div class="felder">
        <label><span>${escHtml(t(def[c.id].basis === 'koerper' ? 'chk.zusatz' : 'chk.gewicht'))}</span>
          <input class="ck-gewicht" type="number" inputmode="decimal" step="0.5" min="0"
                 value="${escHtml(c.gewicht)}" placeholder="kg"></label>
        ${def[c.id].wdh ? `<label><span>${escHtml(t('chk.wdh'))}</span>
          <input class="ck-wdh" type="number" inputmode="numeric" step="1" min="1" max="12"
                 value="${escHtml(c.wdh)}" placeholder="1–12"></label>` : ''}
        <label><span>${escHtml(t('pers.datum'))}</span>
          <input class="ck-datum" type="date" value="${escHtml(c.datum)}"></label>
      </div>
    </div>`).join('');

  $('pers-bw').value = PS.checkKoerpergewicht(config);
  $('pers-kadenz').value = config.rad && config.rad.kadenzZiel ? PS.kadenzZiel(config) : '';
  $('pers-name').value = PS.eigenerName(config) || '';
  const einstieg = PS.einstieg(config);
  $('pers-einstieg-art').value = einstieg ? einstieg.art : '';
  $('pers-einstieg-min').value = einstieg ? einstieg.minuten : '';
  // Mit angebundener Waage ist das Feld ueberfluessig — es waere ein
  // zweiter Ort fuer dieselbe Zahl, und zwei Orte laufen auseinander.
  const vonWaage = gewichtsPunkte.length > 0;
  $('pers-bw-zeile').hidden = vonWaage;
  $('pers-bw-hinweis').hidden = vonWaage;
}

/**
 * Zwei Dateien, zwei Schreibvorgaenge — beide erst frisch gelesen, damit
 * nichts ueberschrieben wird, was inzwischen von Hand dazukam. stimme.json
 * wird nur angefasst, wenn sich dort auch etwas aendert.
 */
$('pers-speichern').onclick = async () => {
  try {
    banner(t('msg.speichere'), '', 0);

    const rekorde = PS.baueRekorde([...$('pers-rekorde').querySelectorAll('.pers-rekord')].map(el => ({
      id: el.dataset.id,
      datum: el.querySelector('.pr-datum').value,
      bestesEinzel: el.querySelector('.pr-einzel').value,
      bestes5er: el.querySelector('.pr-fuenfer').value
    })));

    const checks = PS.baueChecks([...$('pers-checks').querySelectorAll('.pers-rekord')].map(el => ({
      id: el.dataset.id,
      gewicht: el.querySelector('.ck-gewicht').value,
      wdh: el.querySelector('.ck-wdh') ? el.querySelector('.ck-wdh').value : '',
      datum: el.querySelector('.ck-datum').value
    })), $('pers-bw').value);

    const datei = await S.readFile('config.json');
    if (!datei) throw new Error(t('msg.configNichtLesbar'));
    // Das Ende einer Verletzung stempelt sich selbst: wer sie auf "ruhend"
    // stellt, soll nicht zusaetzlich ein Datum eintippen muessen.
    const verletzungen = VL.stempleEnde(VL.baueVerletzungen(injEntwurf || physioEntwurf()),
      VL.alle(datei.data), P.ymd(new Date()));
    const neu = PS.setzeCheckin(PS.setzeName(PS.setzeEinstieg(PS.setzeKadenzZiel(VL.setzeInConfig(PS.setzeChecks(
      PS.setzeInConfig(datei.data, { grund: $('pers-grund').value, rekorde }), checks), verletzungen), $('pers-kadenz').value),
      $('pers-einstieg-art').value, $('pers-einstieg-min').value), $('pers-name').value), $('pers-checkin').value);
    await S.writeFile('config.json', neu, 'Persönliches aktualisiert', datei.sha);
    config = neu;

    // Ids erst nach baueVerletzungen: leere Eintraege fallen dort genauso heraus.
    const entwurf = (injEntwurf || physioEntwurf()).filter(v => String(v.was || '').trim());
    const neuePhysio = PH.bauePlaene(entwurf.map((v, i) => ({ id: verletzungen[i].id, stufe: v.stufe, text: v.physio })));
    const altePhysio = await S.readFile(PH.DATEI);
    const hatPlan = Object.keys(neuePhysio.plaene).length > 0;
    if ((altePhysio || hatPlan) && JSON.stringify(neuePhysio) !== JSON.stringify(altePhysio && altePhysio.data)) {
      await S.writeFile(PH.DATEI, neuePhysio, 'Physio aktualisiert', altePhysio ? altePhysio.sha : undefined);
    }
    physio = neuePhysio;

    const vorher = await S.readFile('stimme.json');
    const neueStimme = PS.baueStimme($('pers-zeilen').value, vorher ? vorher.data : null);
    if (JSON.stringify(neueStimme) !== JSON.stringify(vorher ? vorher.data : null)) {
      // Ohne eigene Zeilen bleibt eine leere Huelle stehen statt die Datei zu
      // loeschen — Loeschen ueber die Contents-API waere ein eigener Weg, und
      // eine leere sprueche-Liste hat exakt dieselbe Wirkung.
      await S.writeFile('stimme.json', neueStimme || { sprueche: {} },
        'Eigene Zeilen aktualisiert', vorher ? vorher.sha : undefined);
      stimme = neueStimme;
    }

    S.cache({ config, stimme, physio });
    injEntwurf = null;          // die gespeicherten Ids uebernehmen
    renderPersoenlich();
    renderHome();
    banner(t('pers.gespeichert'), 'ok');
  } catch (e) {
    banner(e.message, 'err', 8000);
  }
};

/* ==================== Injury Report (Backstage) ====================
   Die App dokumentiert, was hier eingetragen wird, und haelt sich daran.
   Sie stellt keine Diagnose und schlaegt keine Behandlung vor — was unter
   Behandlung steht, kommt vom Nutzer, seinem Arzt oder seiner Physio.  */

// Der Entwurf lebt bis zum Speichern nur hier. Ein Eintrag pro Tastendruck
// ins Repo zu schreiben waere ein Commit je Buchstabe.
let injEntwurf = null;

/** Alles, was gesperrt werden kann, nach Herkunft gruppiert. */
function sperrbar() {
  return [
    { gruppe: t('inj.gruppe.kraft'),     eintraege: Object.entries(config.lifts || {}).map(([id, d]) => ({ id, name: d.name || id })) },
    { gruppe: t('inj.gruppe.technik'),   eintraege: SKILL.map(x => ({ id: x.id, name: x.name })) },
    { gruppe: t('inj.gruppe.jam'),       eintraege: WOD.MOVES.map(x => ({ id: x.id, name: x.name })) },
    { gruppe: t('inj.gruppe.unplugged'), eintraege: UP.UEBUNGEN.map(x => ({ id: x.id, name: x.name })) },
    { gruppe: t('inj.gruppe.mobility'),  eintraege: MOBILITY.map(x => ({ id: x.id, name: x.name })) },
    { gruppe: t('inj.gruppe.finisher'),  eintraege: FINISHER.map(x => ({ id: x.id, name: x.name })) }
  ].filter(g => g.eintraege.length);
}

/** Der Entwurf des Injury Report samt Physio-Text je Eintrag. */
function physioEntwurf() {
  return VL.entwurf(config).map(v => {
    const p = physio && physio.plaene && physio.plaene[v.id];
    return { ...v, physio: PH.alsText(p && p.uebungen), stufe: (p && p.stufe) || 1 };
  });
}

function renderVerletzungen() {
  const box = $('pers-verletzungen');
  if (!box || !config) return;
  if (!injEntwurf) injEntwurf = physioEntwurf();

  const lifts = Object.keys(config.lifts || {});

  box.innerHTML = injEntwurf.length ? injEntwurf.map((v, i) => {
    const stati = v.art === 'strukturell' ? ['aktiv', 'ruhend'] : VL.STATI;
    const betroffen = v.status === 'aktiv' ? lifts.filter(id => v.sperrt.includes(id)) : [];
    return `<div class="inj" data-i="${i}">
      <label><span>${escHtml(t('inj.was'))}</span>
        <input class="inj-was" type="text" value="${escHtml(v.was)}"
               placeholder="${escHtml(t('inj.was.ph'))}"></label>

      <div class="felder">
        <label><span>${escHtml(t('inj.art'))}</span>
          <select class="inj-art">${VL.ARTEN.map(a =>
            `<option value="${a}"${a === v.art ? ' selected' : ''}>${escHtml(t(`inj.art.${a}`))}</option>`).join('')}</select></label>
        <label><span>${escHtml(t('inj.status'))}</span>
          <select class="inj-status">${stati.map(st =>
            `<option value="${st}"${st === v.status ? ' selected' : ''}>${escHtml(t(`inj.status.${st}`))}</option>`).join('')}</select></label>
        <label><span>${escHtml(t('inj.seit'))}</span>
          <input class="inj-seit" type="date" value="${escHtml(v.seit)}"></label>
        ${v.status !== 'aktiv' ? `<label><span>${escHtml(t('inj.bis'))}</span>
          <input class="inj-bis" type="date" value="${escHtml(v.bis || '')}"></label>` : ''}
      </div>
      <p class="fine">${escHtml(t(`inj.art.${v.art}.hinweis`))}</p>

      <label><span>${escHtml(t('inj.behandlung'))}</span>
        <textarea class="inj-behandlung" rows="3"
                  placeholder="${escHtml(t('inj.behandlung.ph'))}">${escHtml(v.behandlung)}</textarea></label>
      <p class="fine">${escHtml(t('inj.behandlung.hinweis'))}</p>

      <label><span>${escHtml(t('physio.uebungen'))}</span>
        <textarea class="inj-physio" rows="4"
                  placeholder="${escHtml(t('physio.ph'))}">${escHtml(v.physio || '')}</textarea></label>
      <p class="fine">${escHtml(t('physio.hinweis'))}</p>
      <label><span>${escHtml(t('physio.stufe'))}</span>
        <select class="inj-stufe">${PH.STUFEN.map(n =>
          `<option value="${n}"${n === Number(v.stufe) ? ' selected' : ''}>${n}</option>`).join('')}</select></label>

      <details class="inj-sperre">
        <summary>${escHtml(t('inj.sperrt', { n: v.sperrt.length }))}</summary>
        <p class="fine">${escHtml(t('inj.sperrt.hinweis'))}</p>
        ${sperrbar().map(g => `
          <div class="inj-gruppe">${escHtml(g.gruppe)}</div>
          <div class="chips">${g.eintraege.map(e =>
            `<button type="button" class="inj-tog${v.sperrt.includes(e.id) ? ' an' : ''}"
                     data-id="${escHtml(e.id)}">${escHtml(e.name)}</button>`).join('')}</div>`).join('')}
      </details>
      ${betroffen.length ? `<p class="fine" style="color:var(--rost)">${escHtml(
        t('inj.liftHinweis', { namen: betroffen.map(id => config.lifts[id].name || id).join(', ') }))}</p>` : ''}

      <button type="button" class="btn ghost small danger inj-weg">${escHtml(t('inj.entfernen'))}</button>
    </div>`;
  }).join('') : `<p class="fine">${escHtml(t('inj.leer'))}</p>`;

  // Den Entwurf bei jeder Eingabe mitschreiben, damit ein Neuzeichnen
  // nichts verliert.
  box.querySelectorAll('.inj').forEach(el => {
    const i = Number(el.dataset.i);
    const lies = () => {
      injEntwurf[i] = {
        ...injEntwurf[i],
        was: el.querySelector('.inj-was').value,
        art: el.querySelector('.inj-art').value,
        status: el.querySelector('.inj-status').value,
        seit: el.querySelector('.inj-seit').value,
        // Das Ende gibt es nur ohne "aktiv" — sonst bleibt der Entwurf, wie er ist.
        ...(el.querySelector('.inj-bis') ? { bis: el.querySelector('.inj-bis').value } : {}),
        behandlung: el.querySelector('.inj-behandlung').value,
        physio: el.querySelector('.inj-physio').value,
        stufe: el.querySelector('.inj-stufe').value
      };
    };
    el.querySelectorAll('input, textarea').forEach(f => { f.oninput = lies; });
    el.querySelector('.inj-stufe').onchange = lies;
    // Art und Status entscheiden, welche Auswahl erlaubt ist — deshalb
    // neu zeichnen statt nur mitschreiben.
    el.querySelector('.inj-art').onchange = () => { lies(); renderVerletzungen(); };
    el.querySelector('.inj-status').onchange = () => { lies(); renderVerletzungen(); };
    el.querySelectorAll('.inj-tog').forEach(b => {
      b.onclick = () => {
        const id = b.dataset.id;
        const drin = injEntwurf[i].sperrt.includes(id);
        injEntwurf[i].sperrt = drin
          ? injEntwurf[i].sperrt.filter(x => x !== id)
          : [...injEntwurf[i].sperrt, id];
        b.classList.toggle('an', !drin);
        // Nur die Zusammenfassung nachziehen: ein Neuzeichnen klappte den
        // Aufklapper bei jedem Haken zu.
        const sum = el.querySelector('.inj-sperre summary');
        if (sum) sum.textContent = t('inj.sperrt', { n: injEntwurf[i].sperrt.length });
      };
    });
    el.querySelector('.inj-weg').onclick = () => {
      if (!confirm(t('inj.wirklichWeg', { was: injEntwurf[i].was || '—' }))) return;
      injEntwurf.splice(i, 1);
      renderVerletzungen();
    };
  });
}

$('inj-neu').onclick = () => {
  if (!injEntwurf) injEntwurf = physioEntwurf();
  injEntwurf.push({ id: '', was: '', art: 'wiederkehrend', status: 'aktiv',
                    seit: P.ymd(new Date()), behandlung: '', sperrt: [], physio: '', stufe: 1 });
  renderVerletzungen();
};

/* ---------- Orte einrichten (Backstage) ----------
   Der Entwurf lebt bis zum Speichern nur hier. Jeder Haken einzeln ins Repo
   zu schreiben waere ein Commit pro Klick — und ein halb eingerichteter Ort
   im Repo waere schlimmer als einer, den man verwirft.                    */

let gymEntwurf = null;
// Hat der Mensch in diesem Sitzungsabschnitt wirklich etwas an den Orten
// geaendert? Ohne dieses Wissen laesst sich "alle Orte geloescht" nicht von
// "Entwurf war nie befuellt" unterscheiden — und nur eins davon darf
// gespeichert werden.
let gymGeaendert = false;

/** Ein Gewicht im Format der Sprache, ohne unnoetige Nullen: 2,5 · 15,75 · 12. */
const kgFmt = kg => Number(kg).toLocaleString(locale(), { maximumFractionDigits: 2 });

/* ---------- Lastrechner ----------
   Wie die Scheiben pro Seite bei der Langhantel, nur fuer Kugel und
   Kurzhantel. Gerechnet wird mit dem gespeicherten Ort, nicht mit dem
   Entwurf: sonst stuende hier etwas, das im Repo noch nicht liegt. */

let rechnerArt = 'kugel', rechnerKg = '';

function renderRechner() {
  const box = $('rechner');
  if (!box) return;
  if (!config) { box.innerHTML = ''; return; }
  box.innerHTML = `
    <div class="chips">${['kugel', 'kurzhantel'].map(a => `
      <button class="rechner-art ${a === rechnerArt ? 'an' : ''}" data-art="${a}">${t(`rechner.${a}`)}</button>`).join('')}
    </div>
    <label class="feld"><span>${t('rechner.kg')}</span>
      <input id="rechner-kg" type="text" inputmode="decimal" autocomplete="off"
             value="${escHtml(rechnerKg)}" placeholder="16"></label>
    <div id="rechner-aus"></div>`;
  box.querySelectorAll('.rechner-art').forEach(b => {
    b.onclick = () => { rechnerArt = b.dataset.art; renderRechner(); };
  });
  $('rechner-kg').oninput = ev => { rechnerKg = ev.target.value; renderRechnerAus(); };
  renderRechnerAus();
}

function renderRechnerAus() {
  const aus = $('rechner-aus');
  if (!aus) return;
  const kugel = rechnerArt === 'kugel';
  const ort = kugel ? ladeOrt('kugelBasis') : ladeOrt('kurzhantelStange', 'festeHanteln');
  if (!ort) { aus.innerHTML = `<p class="fine">${t('rechner.leer')}</p>`; return; }
  const kg = Number(rechnerKg.trim().replace(',', '.'));
  let html = '';
  if (kg > 0) {
    html = ladeHtml(rechnerArt, kugel ? G.kugelLaden(kg, ort) : G.kurzhantelLaden(kg, ort));
    // Feste Hanteln stehen neben der Stange: ein Treffer ist die schnellere Antwort.
    if (!kugel && ort.festeHanteln) {
      const fest = G.festeHantel(kg, ort);
      html += fest
        ? `<p class="platten">${t('rechner.fest')} <b>${t('rechner.festTreffer', { kg: kgFmt(fest.kg), n: fest.n })}</b></p>`
        : (ort.kurzhantelStange ? '' : `<p class="platten nicht">${t('rechner.festKeine', { liste: G.scheibenText(ort.festeHanteln, kgFmt) })}</p>`);
    }
  }
  aus.innerHTML = `${html}
    <p class="fine">${t('rechner.ort', { name: escHtml(ort.name) })} ${t('rechner.gemeinsam')}</p>`;
}

/** Ungueltige Eingabe markieren; der Entwurf bleibt, wie er war. */
function gewichtFehler(el) {
  el.style.color = 'var(--rost)';
  banner(t('gym.gewichtFehler'), 'err', 6000);
}

/**
 * Basis der Kugel, Gewicht der Stange und der gemeinsame Scheibenvorrat.
 * Immer gezeichnet, nur versteckt, solange weder Kettlebell noch Kurzhantel
 * angehakt sind: Neuzeichnen wuerde den aufgeklappten Ort zuklappen.
 */
function gewichteFelder(o, i) {
  const an = id => o.geraete.includes(id);
  const feld = (zeige, klasse, schluessel, wert, ph) => `
    <label class="feld" data-zeige="${zeige}" data-i="${i}" ${an(zeige) ? '' : 'hidden'}>
      <span>${t(schluessel)}</span>
      <input class="${klasse}" data-i="${i}" type="text" inputmode="decimal" autocomplete="off"
             value="${wert ? escHtml(kgFmt(wert)) : ''}" placeholder="${ph}"></label>`;
  return `<div class="gym-gewichte" data-zeige="kettlebell kurzhantel langhantel festhanteln baender" data-i="${i}"
               ${['kettlebell', 'kurzhantel', 'langhantel', 'festhanteln', 'baender'].some(an) ? '' : 'hidden'}>
    ${feld('kettlebell', 'gym-kb', 'gym.kugelBasis', o.kugelBasis, '12')}
    ${feld('kurzhantel', 'gym-stange', 'gym.stange', o.kurzhantelStange, '2')}
    ${feld('langhantel', 'gym-lh', 'gym.langhantelStange', o.langhantelStange, kgFmt(config.bar || 20))}
    <label class="feld" data-zeige="kettlebell kurzhantel" data-i="${i}" ${an('kettlebell') || an('kurzhantel') ? '' : 'hidden'}>
      <span>${t('gym.scheiben')}</span>
      <input class="gym-scheiben" data-i="${i}" type="text" autocomplete="off"
             value="${escHtml(G.scheibenText(o.scheiben, kgFmt))}" placeholder="2×2,5 + 2×1,25 + 0,5"></label>
    <p class="fine" data-zeige="kettlebell kurzhantel" data-i="${i}" ${an('kettlebell') || an('kurzhantel') ? '' : 'hidden'}>${t('gym.gewichteHinweis')}</p>
    <label class="feld" data-zeige="festhanteln" data-i="${i}" ${an('festhanteln') ? '' : 'hidden'}>
      <span>${t('gym.festeHanteln')}</span>
      <input class="gym-feste" data-i="${i}" type="text" autocomplete="off"
             value="${escHtml(G.scheibenText(o.festeHanteln, kgFmt))}" placeholder="2×5"></label>
    <label class="feld" data-zeige="baender" data-i="${i}" ${an('baender') ? '' : 'hidden'}>
      <span>${t('gym.baenderFarben')}</span>
      <input class="gym-baender" data-i="${i}" type="text" autocomplete="off"
             value="${escHtml(G.baenderText(o.baenderFarben))}" placeholder="schwarz, rot, grün, lila"></label>
  </div>`;
}

/* =============================== Bau dein Set ===============================
   Ein paar Fragen, dann ein Vorschlag je Uebung. Gerechnet wird in bauen.js;
   hier steht nur, was man sieht und was beim Uebernehmen geschrieben wird:
   die Config (Varianten, Schritte, Satzschema) und der Tausch als Anpassung
   im Log. Vorher aendert sich nichts.                                      */

const BAU_SCHRITTE = 4;
let bau = null;

function oeffneBau(aus) {
  if (!config) return;
  const alt = config.set || {};
  const orte = G.gyms(config);
  const ort = orte.find(o => o.id === alt.ort) || orte.find(o => o.id === gymWahl()) || orte[0] || null;
  bau = {
    schritt: 0, aus,
    ruecken: alt.ruecken || 'gut', tempo: alt.tempo || 'zuegig',
    ort: ort ? ort.id : '', eigene: JSON.parse(JSON.stringify(alt.eigene || {}))
  };
  renderBau();
  show('bauen');
}

const bauAntworten = () => ({ ruecken: bau.ruecken, tempo: bau.tempo, geraete: BAU.geraeteFuerTour(config, bau.ort), eigene: bau.eigene });

/** Das Arbeitsgewicht je Platz, als Gewicht der Grunduebung gerechnet — daraus startet eine neue Variante. */
function bauAktuell() {
  return Object.fromEntries(KAT.SLOTS.map(slot => {
    const id = P.aktivFuer(state, slot, config), l = state.lifts[id], v = KAT.variante(id);
    return [slot, l ? l.weight / ((id !== slot && v) ? v.anteil : 1) : 0];
  }));
}

function bauWahl(feld, werte, key) {
  return `<div class="bau-wahl">${werte.map(w => `<button type="button" data-feld="${feld}" data-w="${w}" class="${bau[feld] === w ? 'an' : ''}">
    <b>${escHtml(t(`${key}.${w}`))}</b><span>${escHtml(t(`${key}.${w}Text`))}</span></button>`).join('')}</div>`;
}

const kgText = x => String(+Number(x).toFixed(2));

function bauZeile(p, fehlt, aktuell, geraete) {
  const slot = escHtml(t('bau.slot.' + p.slot));
  if (!p.variante) {
    return `<div class="bau-zeile"><div class="slot">${slot}</div><p class="detail">${escHtml(t('bau.warum.nichtsMachbar'))}</p></div>`;
  }
  const v = KAT.variante(p.variante);
  const schema = `${p.sets}×${p.repsMax ? `${p.reps}–${p.repsMax}` : p.reps}`;
  const modell = p.modell === 'doppelt' ? t('bau.modell.doppelt') : p.halten > 1 ? t('bau.modell.halten', { n: p.halten }) : t('bau.modell.linear');
  const rnd = v.rundung || config.rounding;
  const vorhanden = config.lifts[p.variante] && state.lifts[p.variante];
  const start = p.variante === p.slot ? '' : t('bau.start', { kg: kgText(vorhanden ? state.lifts[p.variante].weight : Math.max(rnd, P.roundTo(aktuell[p.slot] * v.anteil, rnd))) });
  const details = [schema, modell, t('bau.schritt.kg', { kg: kgText(p.increment) }), start].filter(Boolean).join(' · ');
  const warum = p.gruende.map(g => t('bau.warum.' + g)).join(' ');
  const anders = fehlt.find(f => f.slot === p.slot);
  const eigen = bau.eigene[p.slot] || {};
  const optionen = KAT.variantenFuer(p.slot).filter(x => x.id === p.variante || BAU.machbar(x, geraete))
    .map(x => `<option value="${escHtml(x.id)}"${x.id === p.variante ? ' selected' : ''}>${escHtml(x.name)}</option>`).join('');
  const modelle = ['', ...BAU.EIGENE_MODELLE].map(m =>
    `<option value="${m}"${(eigen.modell || '') === m ? ' selected' : ''}>${escHtml(m ? (m === 'halten' ? t('bau.modell.halten', { n: 2 }) : t('bau.modell.' + m)) : t('bau.modell.vorschlag'))}</option>`).join('');
  return `<div class="bau-zeile" data-slot="${p.slot}">
    <div class="slot">${slot}</div>
    <div class="name">${escHtml(v.name)}</div>
    <div class="detail">${escHtml(details)}</div>
    <div class="detail">${escHtml(warum)}</div>
    ${anders ? `<div class="detail">${escHtml(t('bau.fehltAnderswo', { orte: anders.orte.join(', ') }))}</div>` : ''}
    <details data-slot="${p.slot}"><summary>${escHtml(t('bau.aendern'))}</summary>
      <label>${escHtml(t('bau.uebung'))}<select data-slot="${p.slot}" data-was="variante">${optionen}</select></label>
      <label>${escHtml(t('bau.fortschritt'))}<select data-slot="${p.slot}" data-was="modell">${modelle}</select></label>
    </details></div>`;
}

function renderBau() {
  const s = bau.schritt, box = $('bau-inhalt');
  const offen = new Set([...box.querySelectorAll('details[open]')].map(d => d.dataset.slot));
  $('bau-schritt').textContent = t('bau.schritt', { n: s + 1, m: BAU_SCHRITTE });
  let html = '';
  if (s === 0) {
    html = `<h2>${escHtml(t('bau.ruecken.h'))}</h2>${bauWahl('ruecken', Object.keys(BAU.RUECKEN), 'bau.ruecken')}
      <p class="fine">${escHtml(t('bau.rueckenHinweis'))}</p>
      <h2>${escHtml(t('bau.vorlage.h'))}</h2>
      <div class="bau-wahl">${BAU.VORLAGEN.map(v => `<button type="button" data-vorlage="${v.id}"><b>${escHtml(t('bau.vorlage.' + v.id))}</b><span>${escHtml(t('bau.vorlage.' + v.id + 'Text'))}</span></button>`).join('')}</div>`;
  } else if (s === 1) {
    const orte = G.gyms(config);
    const ort = orte.find(o => o.id === bau.ort);
    html = `<h2>${escHtml(t('bau.geraete.h'))}</h2>`;
    if (!orte.length) html += `<p class="fine">${escHtml(t('bau.geraete.keinOrt'))}</p>`;
    else {
      html += `<p class="fine">${escHtml(t('bau.geraete.ort'))}</p><div class="bau-wahl">${orte.map(o => `<button type="button" data-ort="${escHtml(o.id)}" class="${o.id === bau.ort ? 'an' : ''}"><b>${escHtml(o.name)}</b></button>`).join('')}</div>`;
      html += `<p class="fine">${escHtml(ort && ort.geraete.length ? t('bau.geraete.da', { liste: ort.geraete.map(G.geraetName).join(', ') }) : t('bau.geraete.nichts'))}</p>`;
    }
  } else if (s === 2) {
    html = `<h2>${escHtml(t('bau.tempo.h'))}</h2>${bauWahl('tempo', BAU.TEMPOS, 'bau.tempo')}`;
  } else {
    const geraete = BAU.geraeteFuerTour(config, bau.ort);
    const vs = BAU.schlageVor(bauAntworten());
    const fehlt = BAU.fehltAnderswo(config, vs, bau.ort);
    const aktuell = bauAktuell();
    html = `<h2>${escHtml(t('bau.vorschlag.h'))}</h2><p class="fine">${escHtml(t('bau.vorschlag.lead'))}</p>${vs.map(p => bauZeile(p, fehlt, aktuell, geraete)).join('')}`;
  }
  box.innerHTML = html;
  box.querySelectorAll('details').forEach(d => { d.open = offen.has(d.dataset.slot); });
  $('bau-zurueck').textContent = t(s === 0 ? 'bau.abbrechen' : 'bau.zurueck');
  $('bau-weiter').textContent = t(s === BAU_SCHRITTE - 1 ? 'bau.uebernehmen' : 'bau.weiter');
  $('bau-fehler').innerHTML = '';

  box.querySelectorAll('button[data-feld]').forEach(b => { b.onclick = () => { bau[b.dataset.feld] = b.dataset.w; bau.eigene = {}; renderBau(); }; });
  box.querySelectorAll('button[data-ort]').forEach(b => { b.onclick = () => { bau.ort = b.dataset.ort; bau.eigene = {}; renderBau(); }; });
  box.querySelectorAll('button[data-vorlage]').forEach(b => {
    b.onclick = () => {
      const v = BAU.VORLAGEN.find(x => x.id === b.dataset.vorlage);
      bau.ruecken = v.antworten.ruecken; bau.tempo = v.antworten.tempo; bau.eigene = {}; bau.schritt = BAU_SCHRITTE - 1;
      renderBau();
    };
  });
  box.querySelectorAll('select[data-slot]').forEach(sel => {
    sel.onchange = () => {
      const slot = sel.dataset.slot, e = { ...(bau.eigene[slot] || {}) };
      if (sel.value) e[sel.dataset.was] = sel.value; else delete e[sel.dataset.was];
      if (Object.keys(e).length) bau.eigene[slot] = e; else delete bau.eigene[slot];
      renderBau();
    };
  });
}

function verlasseBau() {
  const aus = bau && bau.aus;
  bau = null;
  if (aus === 'backstage') zeigeBackstage(); else show('home');
}

async function uebernehmeBau() {
  if (!confirm(t('bau.frage'))) return;
  try {
    const datei = await S.readFile('config.json');
    if (!datei) throw new Error(t('bau.keineConfig'));
    const alt = datei.data;
    const vs = BAU.schlageVor(bauAntworten());
    const r = BAU.wendeVorschlagAn(alt, vs, bauAktuell());
    r.config.set = { ruecken: bau.ruecken, tempo: bau.tempo, ort: bau.ort, eigene: bau.eigene };
    // Startgewichte nur fuer Varianten, die es noch nicht gab — wer sie schon
    // trainiert hat, macht dort weiter.
    const gewichte = Object.fromEntries(Object.entries(r.gewichte).filter(([id]) => !alt.lifts[id]));
    await S.writeFile('config.json', r.config, 'Dein Set', datei.sha);
    config = r.config;
    state = P.ergaenzeLifts(state, config);
    S.cache({ config, state });
    const geaendert = Object.entries(r.tausch).some(([slot, ziel]) => ((state.tausch && state.tausch[slot]) || slot) !== ziel);
    if (geaendert || Object.keys(gewichte).length) {
      const log = BAU.tauschAnpassung(r.tausch, gewichte, new Date());
      state = P.applyLog(state, config, log);
      S.cache({ state });
      await schreibeSchema(log, t('bau.gespeichert'));
    } else banner(t('bau.gespeichert'), 'ok');
    verlasseBau();
    if ($('view-home') && !$('view-home').hidden) renderHome();
  } catch (e) {
    $('bau-fehler').innerHTML = `<p class="fine" style="color:var(--rot)">${escHtml(e.message)}</p>`;
  }
}

$('bau-back').onclick = verlasseBau;
$('bau-zurueck').onclick = () => { if (bau.schritt === 0) verlasseBau(); else { bau.schritt--; renderBau(); } };
$('bau-weiter').onclick = () => { if (bau.schritt === BAU_SCHRITTE - 1) uebernehmeBau(); else { bau.schritt++; renderBau(); } };
$('bs-set').onclick = () => oeffneBau('backstage');

/** Welche Vorlage steht gerade — oder ein eigenes Set. */
function renderSetStatus() {
  const el = $('bs-set-status');
  if (!el || !config) return;
  const getauscht = state && state.tausch && Object.keys(state.tausch).length;
  const v = getauscht ? null : BAU.istVorlage(config);
  el.textContent = v ? t('set.statusVorlage', { name: t('bau.vorlage.' + v) }) : t('set.statusEigen');
}

/** Die Stange der Langhantel, aenderbar nach dem Setup. */
function renderStange() {
  const box = $('bs-stangen');
  if (!box) return;
  box.innerHTML = E.STANGEN.map(kg =>
    `<button data-bar="${kg}" class="${config && Number(config.bar) === kg ? 'an' : ''}">${kg} kg</button>`).join('');
  box.querySelectorAll('button').forEach(b => { b.onclick = () => speichereStange(Number(b.dataset.bar)); });
}

async function speichereStange(kg) {
  if (!config) return;
  try {
    const datei = await S.readFile('config.json');
    if (!datei) throw new Error(t('msg.configNichtLesbar'));
    const neu = E.setzeStange(datei.data, kg);
    await S.writeFile('config.json', neu, 'Stange aktualisiert', datei.sha);
    config = neu;
    S.cache({ config });
    renderStange();
    banner(t('stange.gespeichert', { kg: kgFmt(kg) }), 'ok');
  } catch (e) {
    banner(e.message, 'err', 8000);
  }
}

function renderGymVerwaltung() {
  const box = $('gym-liste');
  if (!box) return;
  renderRechner();
  renderStange();
  renderSetStatus();

  // Ohne geladene Konfiguration entsteht hier KEIN Entwurf. Sonst waere er
  // leer, wuerde als Modulvariable haengen bleiben und beim naechsten
  // "Orte speichern" die echten Orte im Repo ueberschreiben. Genau so sind
  // schon einmal Orte verlorengegangen.
  if (!config) {
    box.innerHTML = `<p class="fine">${t('tour.laedt')}</p>`;
    $('gym-speichern').disabled = true;
    return;
  }
  $('gym-speichern').disabled = false;
  if (!gymEntwurf) gymEntwurf = G.gyms(config);

  if (!gymEntwurf.length) {
    box.innerHTML = `<p class="fine">${t('gym.keine')}</p>`;
    return;
  }

  box.innerHTML = gymEntwurf.map((o, i) => {
    const { n, gesamt } = machbareAnzahl(o.geraete);
    return `<details class="info">
      <summary>${escHtml(o.name)}<span class="bib-kat">${t('gym.machbarKurz', { n, gesamt })}</span></summary>
      <div class="body">
        <input class="gym-name" data-i="${i}" type="text" value="${escHtml(o.name)}"
               placeholder="${t('gym.name.ph')}" autocomplete="off">
        <p class="fine" style="margin:0 0 8px">${t('gym.machbar', { n, gesamt })}</p>
        <div class="chips">
          <button class="gym-alle" data-i="${i}" data-an="1">${t('gym.alleAn')}</button>
          <button class="gym-alle" data-i="${i}" data-an="">${t('gym.alleAus')}</button>
        </div>
        ${G.GERAETE.map(g => `<label class="kv check">
            <input type="checkbox" class="gym-geraet" data-i="${i}" data-g="${g.id}"
                   ${o.geraete.includes(g.id) ? 'checked' : ''}>
            <span class="v">${g.name}</span></label>`).join('')}
        ${gewichteFelder(o, i)}
        <button class="btn ghost small danger gym-weg" data-i="${i}">${t('gym.loeschen')}</button>
      </div>
    </details>`;
  }).join('');

  box.querySelectorAll('.gym-name').forEach(el => {
    el.oninput = () => { gymEntwurf[+el.dataset.i].name = el.value; gymGeaendert = true; };
  });
  box.querySelectorAll('.gym-geraet').forEach(el => {
    el.onchange = () => {
      const o = gymEntwurf[+el.dataset.i];
      o.geraete = el.checked
        ? [...new Set([...o.geraete, el.dataset.g])]
        : o.geraete.filter(x => x !== el.dataset.g);
      gymGeaendert = true;
      // Die Felder zu Kugel und Stange nur zeigen, solange das Geraet angehakt ist.
      // Kein Neuzeichnen: das wuerde den aufgeklappten Ort wieder zuklappen.
      box.querySelectorAll(`[data-zeige][data-i="${el.dataset.i}"]`).forEach(f => {
        f.hidden = !f.dataset.zeige.split(' ').some(id => o.geraete.includes(id));
      });
    };
  });
  box.querySelectorAll('.gym-kb, .gym-stange, .gym-lh').forEach(el => {
    el.onchange = () => {
      const o = gymEntwurf[+el.dataset.i], feld = el.classList.contains('gym-kb') ? 'kugelBasis'
        : el.classList.contains('gym-lh') ? 'langhantelStange' : 'kurzhantelStange';
      const text = el.value.trim();
      const kg = Number(text.replace(',', '.'));
      if (!text) delete o[feld];
      else if (G.gymFuerDatei({ ...o, [feld]: kg })[feld] === undefined) return gewichtFehler(el);
      else o[feld] = kg;
      el.style.color = '';
      gymGeaendert = true;
    };
  });
  box.querySelectorAll('.gym-scheiben').forEach(el => {
    el.onchange = () => {
      const o = gymEntwurf[+el.dataset.i];
      const liste = el.value.trim() ? G.scheibenAusText(el.value) : [];
      if (liste === null) return gewichtFehler(el);
      if (liste.length) o.scheiben = liste; else delete o.scheiben;
      el.value = G.scheibenText(liste, kgFmt);
      el.style.color = '';
      gymGeaendert = true;
    };
  });
  box.querySelectorAll('.gym-feste').forEach(el => {
    el.onchange = () => {
      const o = gymEntwurf[+el.dataset.i];
      const liste = el.value.trim() ? G.scheibenAusText(el.value) : [];
      if (liste === null) return gewichtFehler(el);
      if (liste.length) o.festeHanteln = liste; else delete o.festeHanteln;
      el.value = G.scheibenText(liste, kgFmt);
      el.style.color = '';
      gymGeaendert = true;
    };
  });
  box.querySelectorAll('.gym-baender').forEach(el => {
    el.onchange = () => {
      const o = gymEntwurf[+el.dataset.i];
      const liste = G.baenderAusText(el.value);
      if (liste === null) { el.style.color = 'var(--rost)'; return banner(t('gym.baenderFehler'), 'err', 6000); }
      if (liste.length) o.baenderFarben = liste; else delete o.baenderFarben;
      el.value = G.baenderText(liste);
      el.style.color = '';
      gymGeaendert = true;
    };
  });
  box.querySelectorAll('.gym-alle').forEach(el => {
    el.onclick = () => {
      gymEntwurf[+el.dataset.i].geraete = el.dataset.an ? [...G.ALLE_GERAETE] : [];
      gymGeaendert = true;
      renderGymVerwaltung();
    };
  });
  box.querySelectorAll('.gym-weg').forEach(el => {
    el.onclick = () => {
      const o = gymEntwurf[+el.dataset.i];
      if (!confirm(t('gym.loeschenFrage', { name: o.name }))) return;
      gymEntwurf.splice(+el.dataset.i, 1);
      gymGeaendert = true;
      renderGymVerwaltung();
    };
  });
}

/** Vor dem Schreiben frisch lesen — dieselbe Vorsicht wie ueberall sonst. */
async function speichereGyms() {
  if (!config || !gymEntwurf) return;
  try {
    banner(t('msg.speichere'), '', 0);
    const datei = await S.readFile('config.json');
    if (!datei) throw new Error(t('msg.configNichtLesbar'));

    // Letzte Sicherung: ein leerer Entwurf, an dem niemand etwas geaendert
    // hat, gegen eine Datei, in der Orte stehen — das kann nur ein Fehler
    // sein. Dann lieber vom Stand der Datei neu anzeigen als loeschen.
    if (!G.darfSpeichern(gymEntwurf, G.gyms(datei.data), gymGeaendert)) {
      config = datei.data;
      gymEntwurf = null;
      renderGymVerwaltung();
      renderOrtKnopf();
      return banner(t('gym.nichtsGeaendert'), '', 6000);
    }

    const neu = datei.data;
    neu.gyms = gymEntwurf.map(G.gymFuerDatei);
    await S.writeFile('config.json', neu, `Orte und Geräte aktualisiert`, datei.sha);
    config = neu;
    S.cache({ config });
    // Ein geloeschter Ort darf nicht als Auswahl zurueckbleiben.
    if (gymWahl() && !G.gym(config, gymWahl())) localStorage.removeItem(GYM_KEY);
    gymEntwurf = null;
    gymGeaendert = false;
    renderGymVerwaltung();
    renderOrtKnopf();
    banner(t('gym.gespeichert'), 'ok');
  } catch (e) {
    banner(e.message, 'err', 8000);
  }
}

$('gym-neu').onclick = () => {
  if (!gymEntwurf) gymEntwurf = G.gyms(config);
  gymEntwurf.push(G.neuerGym(t('gym.name.ph'), gymEntwurf));
  gymGeaendert = true;
  renderGymVerwaltung();
};
$('gym-vorlagen').onclick = () => {
  if (!gymEntwurf) gymEntwurf = G.gyms(config);
  const belegt = new Set(gymEntwurf.map(o => o.id));
  gymEntwurf.push(...G.vorlagen().filter(o => !belegt.has(o.id)));
  gymGeaendert = true;
  renderGymVerwaltung();
};
$('gym-speichern').onclick = speichereGyms;

/* ================= Darstellung ================= */

const THEMA_KEY = 'setlist.theme';

/** 'auto' folgt dem System, sonst die ausdrückliche Wahl. */
function themaWahl() { return localStorage.getItem(THEMA_KEY) || 'dunkel'; }

function themaAnwenden() {
  const wahl = themaWahl();
  const hell = wahl === 'hell' ||
    (wahl === 'auto' && window.matchMedia('(prefers-color-scheme: light)').matches);
  if (hell) document.documentElement.setAttribute('data-theme', 'light');
  else document.documentElement.removeAttribute('data-theme');
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.setAttribute('content', hell ? '#f4f1ea' : '#0c0c0e');
  renderThemenSchalter();
}

function renderThemenSchalter() {
  const wahl = themaWahl();
  document.querySelectorAll('.themen button[data-thema]').forEach(b =>
    b.classList.toggle('an', b.dataset.thema === wahl));
}

document.querySelectorAll('.themen button[data-thema]').forEach(b => {
  b.onclick = () => {
    localStorage.setItem(THEMA_KEY, b.dataset.thema);
    themaAnwenden();
    banner(t('bs.darstellungBanner', { was: b.textContent.toUpperCase() }), 'ok', 2000);
  };
});

/* ---------- Ansager an/aus ----------
   Beim Einschalten einmal zur Probe — dann weiss man, worauf man sich
   einlaesst. */
function renderAnsagerSchalter() {
  const an = ANS.istAn();
  roadieKopfAn(an);
  document.querySelectorAll('.ansager-wahl button').forEach(b => b.classList.toggle('an', (b.dataset.ansager === 'an') === an));
}
document.querySelectorAll('.ansager-wahl button').forEach(b => {
  b.onclick = () => {
    const an = b.dataset.ansager === 'an';
    ANS.setzeAn(an);
    renderAnsagerSchalter();
    if (an) zeigeAnsage(ANS.ansage({ sauber: true }));
  };
});
renderAnsagerSchalter();

/* ============================ Anlaesse ============================
   Saisonale Banner unter dem Tageswort (anlaesse.js entscheidet, welcher
   gilt). Abschaltbar im Backstage, "fuer heute ausblenden" per ✕; beides
   bleibt auf dem Geraet. Mit ?anlass=<id> in der Adresse zeigt die
   Startseite einen Anlass nur zur Ansicht — nichts wird gespeichert.      */

const anlassVorschau = (() => {
  try { return ANL.finde(new URLSearchParams(location.search).get('anlass')); } catch { return null; }
})();

function renderAnlass() {
  const box = $('anlass');
  if (!box) return;
  const a = anlassVorschau || ANL.heute();
  box.textContent = '';
  if (!a) { box.hidden = true; return; }
  const k = ANL.schluessel(a, ANL.isoLokal());
  const bauen = (tag, klasse, text) => {
    const e = document.createElement(tag);
    e.className = klasse;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const szene = bauen('div', 'anlass-szene');
  szene.setAttribute('aria-hidden', 'true');
  a.bild.forEach((id, n) => {
    const bild = bauen('span', `apx${a.typ === 'gedenk' ? '' : ' anim'}${n % 2 ? ' spaet' : ''}`);
    bild.style.setProperty('--i', ANL.MOTIVE.indexOf(id));
    szene.append(bild);
  });
  const text = bauen('div', 'anlass-text');
  text.append(bauen('b', 'anlass-name', t(k.name)), bauen('span', 'anlass-satz', t(k.satz)));
  const x = bauen('button', 'anlass-x', '✕');
  x.type = 'button';
  x.title = t('anl.ausblenden');
  x.setAttribute('aria-label', t('anl.ausblenden'));
  x.onclick = () => {
    if (!anlassVorschau) ANL.verstecke(ANL.isoLokal());
    box.hidden = true;
    box.textContent = '';
  };
  box.dataset.typ = a.typ;
  box.append(szene, text, x);
  box.hidden = false;
}

function renderSaisonSchalter() {
  const an = ANL.istAn();
  document.querySelectorAll('.saison-wahl button').forEach(b => b.classList.toggle('an', (b.dataset.saison === 'an') === an));
}
document.querySelectorAll('.saison-wahl button').forEach(b => {
  b.onclick = () => {
    ANL.setzeAn(b.dataset.saison === 'an');
    renderSaisonSchalter();
    renderAnlass();
  };
});
renderSaisonSchalter();

/* ---------- Schriftgroesse ----------
   Sitzt am <html> und wirkt ueber die rem-Angaben auf jeden Text zugleich.
   Bewusst nur drei Stufen: eine stufenlose Regelung waere ein Schieberegler,
   den man einmal verstellt und dann nie wieder findet.

   Die Wahl bleibt im Browser. Sie beschreibt dieses Geraet und diese Augen
   in diesem Licht — auf dem Mac am Schreibtisch will man etwas anderes als
   auf dem Handy im Studio.                                                */

const SCHRIFT_KEY = 'setlist.schrift';
const SCHRIFT_STUFEN = ['normal', 'gross', 'sehr'];

function schriftWahl() {
  const w = localStorage.getItem(SCHRIFT_KEY);
  return SCHRIFT_STUFEN.includes(w) ? w : 'normal';
}

function schriftAnwenden() {
  const wahl = schriftWahl();
  if (wahl === 'normal') document.documentElement.removeAttribute('data-schrift');
  else document.documentElement.setAttribute('data-schrift', wahl);
  document.querySelectorAll('.schriften button[data-schrift]').forEach(b =>
    b.classList.toggle('an', b.dataset.schrift === wahl));
}

document.querySelectorAll('.schriften button[data-schrift]').forEach(b => {
  b.onclick = () => {
    localStorage.setItem(SCHRIFT_KEY, b.dataset.schrift);
    schriftAnwenden();
    banner(t('bs.darstellungBanner', { was: b.textContent.toUpperCase() }), 'ok', 2000);
  };
});

schriftAnwenden();

/* ================= Sprache ================= */

/**
 * Sprachwechsel laedt neu statt jede Ansicht einzeln nachzuziehen. Alles,
 * was auf dem Bildschirm steht, liegt entweder im Repo oder im localStorage —
 * ein Neuladen kostet nichts und laesst keine halb uebersetzte Ansicht zurueck.
 */
function renderSprachSchalter() {
  const s = sprache();
  document.querySelectorAll('.sprachen button').forEach(b =>
    b.classList.toggle('an', b.dataset.sprache === s));
}

document.querySelectorAll('.sprachen button').forEach(b => {
  b.onclick = () => {
    if (b.dataset.sprache === sprache()) return;
    setSprache(b.dataset.sprache);
    location.reload();
  };
});

renderSprachSchalter();

// Systemwechsel mitbekommen, solange 'System' gewählt ist.
window.matchMedia('(prefers-color-scheme: light)')
  .addEventListener('change', () => { if (themaWahl() === 'auto') themaAnwenden(); });

themaAnwenden();

/* ================= Interferenz, Watt, Kalender ================= */

/** Warnt vor der Wechselwirkung mit dem Rad — kürzt aber nichts. */
function stoerungsZeile() {
  if (!stoerung) return '';
  const farbe = { stark: 'var(--rost)', leicht: 'var(--akzent)', gering: 'var(--dim)' }[stoerung.stufe];
  return `<p class="formzeile" style="border-top-color:${farbe}">
    <span class="fw" style="color:${farbe}">${t('stoer.zeile', { h: Math.round(stoerung.stunden) })}</span>
    <span class="ft">${escHtml(stoerung.text)}</span>
    <span class="fd">${escHtml(stoerung.fahrt.name)} · ${escHtml(stoerung.fahrt.minutes)} Min${stoerung.fahrt.load ? ` · Load ${escHtml(stoerung.fahrt.load)}` : ''}</span>
  </p>`;
}

/** "3x12 Min @ 88-93% FTP" wird zu einer Zahl, die man einstellen kann. */
function wattZiel(label) {
  const info = RIDE_INFO[label];
  if (!info || !info.ftp || !eftp) return '';
  const w = P.wattBereich(info.ftp, eftp);
  return w ? ` <b style="color:var(--stahl)">≈ ${w}</b>` : '';
}

/** Geplante Woche als Kalendereinträge — nur was dort noch fehlt. */
async function planInKalender() {
  if (!ICU.isConfigured()) return banner(t('msg.icuNichtVerbunden'), 'err');
  try {
    banner(t('msg.pruefeKalender'), '', 0);
    // Nur was diese Woche noch offen ist, und nur Rad: Kraft hat Plaetze statt Termine.
    const logs = geladeneLogs(), heute = new Date(), montag = P.ymd(P.mondayOf(heute));
    const gefahren = new Set(radFuerMerch(logs).filter(f => f.date >= montag && f.date <= P.ymd(heute)).map(f => f.date)).size;
    const stand = M.wochenStand(logs, config, heute, state.history || [], { fahrten: radFuerMerch(logs) });
    const offen = P.offeneRadTermine(state, config, { gefahren, heuteFrei: stand ? stand.heuteFrei : true }, heute);
    if (!offen.length) return banner(t('msg.kalenderNichtsOffen'), 'ok');
    const geplant = offen.map(s => ICU.alsEvent({
      ...s,
      watt: P.wattBereich((RIDE_INFO[s.label] || {}).ftp, eftp)
    })).filter(Boolean);

    const von = offen[0].date, bis = offen[offen.length - 1].date;
    const vorhanden = await ICU.events(von, bis);
    const fehlt = ICU.fehlendeEvents(geplant, vorhanden);

    if (!fehlt.length) return banner(t('msg.kalenderAktuell'), 'ok');
    await ICU.pushEvents(fehlt);
    banner(t('msg.kalenderAngelegt', { n: fehlt.length }), 'ok', 5000);
  } catch (e) {
    banner(t('msg.icuFehler', { msg: e.message }), 'err', 8000);
  }
}

/**
 * Alte Einheiten nachtragen. Es wird zuerst gelesen, was dort schon steht —
 * auf die Kennung allein ist mit einem API-Key kein Verlass, und doppelte
 * Aktivitäten im eigenen Konto sind ärgerlicher als fehlende.
 */
async function einheitenNachtragen() {
  if (!ICU.isConfigured()) return banner(t('msg.icuNichtVerbunden'), 'err');
  try {
    banner(t('msg.leseEinheiten'), '', 0);
    const logs = alleLogs.length ? alleLogs : await S.readAllLogs();
    const kandidaten = logs.map(l => ICU.alsAktivitaet(l, config)).filter(Boolean);
    if (!kandidaten.length) return banner(t('msg.nichtsZuUebertragen'), 'ok');

    const daten = kandidaten.map(a => a.start_date_local.slice(0, 10)).sort();
    const vorhanden = await ICU.alleAktivitaeten(daten[0], daten[daten.length - 1]);
    const fehlt = ICU.fehlendeAktivitaeten(kandidaten, vorhanden);

    if (!fehlt.length) return banner(t('msg.allesUebertragen'), 'ok');
    banner(t('msg.uebertrage', { n: fehlt.length }), '', 0);
    let n = 0;
    for (const a of fehlt) { await ICU.pushAktivitaet(a); n++; }
    banner(t('msg.nachgetragenIcu', { n }), 'ok', 5000);
  } catch (e) {
    banner(t('msg.icuFehler', { msg: e.message }), 'err', 8000);
  }
}

$('icu-plan').onclick = planInKalender;
$('icu-nachtragen').onclick = einheitenNachtragen;

/**
 * Übung dauerhaft aus dem Generator nehmen. Landet in config.json, damit
 * es auf jedem Gerät gilt und beim nächsten Würfeln sofort greift — eine
 * Einstellung im Browserspeicher wäre auf dem nächsten Gerät wieder weg.
 */
async function uebungAusschliessen(id, name) {
  if (!confirm(t('wod.ausschliessen', { name }))) return;
  try {
    banner(t('msg.speichere'), '', 0);
    const datei = await S.readFile('config.json');
    if (!datei) throw new Error(t('msg.configNichtLesbar'));

    const neu = datei.data;
    neu.wod = neu.wod || {};
    neu.wod.aus = [...new Set([...(neu.wod.aus || []), id])];
    await S.writeFile('config.json', neu, `${name} aus den Zufalls-Workouts genommen`, datei.sha);

    config = neu;
    S.cache({ config });
    starteWod((wodSeed * 7919 + 13) >>> 0);      // neu würfeln, ohne die Übung
    banner(t('wod.ausgeschlossen', { name: name.toUpperCase() }), 'ok', 5000);
  } catch (e) {
    banner(e.message, 'err', 8000);
  }
}

/* ================= Bestleistungen aus der CrossFit-Zeit ================= */

/**
 * Zwei Zeithorizonte, die nicht vermischt werden dürfen: „Vor der Pause" ist
 * das realistische Nahziel, die Bestleistung von 2021 der ferne Bestwert.
 * Der Fortschrittsbalken misst bewusst gegen das Nahziel — gegen 140 kg
 * gemessen stünde er bei einem Drittel, und das wäre entmutigend statt wahr.
 */
function rekordZeile(id) {
  const r = config.records && config.records.programm && config.records.programm[id];
  if (!r) return '';
  const jahr = (r.datum || '').slice(0, 4);
  const teile = [];
  if (r.bestesEinzel) teile.push(t('pr.einzeln', { kg: P.fmtWeight(r.bestesEinzel) }));
  if (r.bestes5er) teile.push(t('pr.imFuenfer', { kg: P.fmtWeight(r.bestes5er) }));
  if (!teile.length) return '';
  return `<div class="reihe"><span class="l">${t('pr.bestleistung')}</span>
    <span class="v" style="color:var(--stahl)">${teile.join(' · ')}<small>${escHtml(jahr)}</small></span></div>`;
}

/** Was du außerhalb des Programms mal konntest — Kontext, kein Ziel. */
function weitereRekorde() {
  const w = config.records && config.records.weitere;
  if (!w || !w.length) return '';
  return `<div class="pr" style="border-left:2px solid var(--stahl)">
    <div class="k">${t('pr.weitere')}</div>
    ${w.map(r => `<div class="reihe">
      <span class="l">${escHtml(r.name)}${r.zusatz ? ` <small style="color:var(--dim)">${escHtml(r.zusatz)}</small>` : ''}</span>
      <span class="v" style="color:var(--stahl)">${P.fmtWeight(r.wert)}<small>${escHtml((r.datum || '').slice(0, 4))}</small></span>
    </div>`).join('')}
    <p class="fine" style="margin-top:10px">${t('pr.quelle', { quelle: escHtml(config.records.quelle) })}</p>
  </div>`;
}

/* ================= Deine Worte, deine Geschichte ================= */

/**
 * An schweren Tagen zählt dein eigener Grund mehr als jeder Spruch von mir.
 * Deshalb wird er genau dann gezeigt — und sonst nicht, damit er sich nicht
 * abnutzt.
 */
function zeileFuerHeute(d) {
  return escHtml(zitatTeile(d).text);
}

/** Der Spruch des Tages — an schweren Tagen dein eigener Grund statt eines Spruchs. */
function zitatTeile(d) {
  const schwer = ['comeback', 'nachDeload'].includes(d.situation)
    || (form && ['muede', 'platt'].includes(form.stufe));
  const warum = config.ziele && config.ziele.warum;
  return schwer && warum ? { text: warum, grund: true } : { text: d.spruch, grund: false };
}

function zitatHtml(d) {
  const z = zitatTeile(d);
  if (!z.text) return '';
  return `<figure class="zitat">
    <blockquote>${escHtml(z.text)}</blockquote>
    ${z.grund ? `<figcaption>${escHtml(t('home.deinGrund'))}</figcaption>` : ''}
  </figure>`;
}

/** Was nur deine App sagen kann — Jahrestage, alte Bestwerte, Wendepunkte. */
function meilensteinKarte() {
  // Nur Jahrestage: sie kommen und gehen mit dem Kalender. "Ueber dem alten
  // Stand" feiert schon der Geschafft-Screen und der Aufnaeher
  // Originalbesetzung — taeglich wiederholt war es nur noch Rauschen.
  const m = C.meilensteine(state, config, new Date()).filter(x => x.art === 'jahrestag');
  if (!m.length) return '';
  return `<div class="meilenstein">
    <span class="kicker">${escHtml(t('home.ausDeinerGeschichte'))}</span>
    <p>${escHtml(m[0].text)}</p>
  </div>`;
}

/* ============================ Das Plakat ============================
   Ansage und Workout auf einer Karte: das Tageswort gross, darunter nur,
   was heute etwas aendert, dann das Workout und der Startknopf. Alles
   Normale steht nicht hier, sondern als Instrument darunter.          */

/**
 * Das Tageswort in der gewaehlten Sprache. In den Daten steht es immer
 * deutsch (siehe coach.js, intensitaet) — "Ansage gegen Gefuehl" vergleicht
 * damit, und eine englische Einheit soll dort genauso zaehlen.
 */
function tonWort(label) {
  const k = `ton.${label}`;
  const w = t(k);
  return w === k ? label : w;
}

function plakatHtml(d, plan) {
  // "Do 01.10." statt "Do., 01.10." — der Kicker ist ein Plakatkopf, kein Brief.
  // Die Serie steht im Kopf der Wochenkarte; hier waere sie doppelt.
  const jetzt = new Date();
  const heute = `${jetzt.toLocaleDateString(locale(), { weekday: 'short' }).replace(/\.$/, '')} ${
    jetzt.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit' })}`;
  const hinweise = ausnahmenHtml();
  return `
    <div class="kicker">${escHtml(heute)}${d.situation === 'streak' ? '' : ` · ${escHtml(d.kopf)}`}</div>
    <div class="tageswort"><span class="tw">${d.intensitaet.label === 'SCHWER' ? '<canvas class="glut" aria-hidden="true"></canvas>' : ''}<span>${escHtml(tonWort(d.intensitaet.label))}</span></span></div>
    <p class="tagessatz">${escHtml(d.intensitaet.text)}</p>
    <div id="anlass" class="anlass" hidden></div>
    ${hinweise ? `<div class="hinweise">${hinweise}</div>` : ''}
    <div class="programm">
      <div class="kicker">${t(workoutOverride ? 'home.selbstGewaehlt' : 'home.alsNaechstes')}</div>
      <div class="name">WORKOUT ${escHtml(plan.workout)}</div>
      <ul>${plan.lifts.map(l => `
        <li><span class="ln">${escHtml(l.name)}</span><span class="num">${l.sets}×${P.repsText(l)}</span><span class="kg">${P.fmtWeight(l.weight)}</span></li>`).join('')}
      </ul>
      <button id="start" class="btn">${t('home.starten')}</button>
    </div>`;
}

const FARBE = {
  form: { frisch: 'var(--gruen)', neutral: 'var(--muted)', muede: 'var(--rost)', platt: 'var(--rot)' },
  erholung: { ok: 'var(--gruen)', kurz: 'var(--rost)', muede: 'var(--rost)', belastet: 'var(--rot)' },
  stoerung: { stark: 'var(--rost)', leicht: 'var(--akzent)', gering: 'var(--dim)' },
  abnehmen: { fenster: 'var(--gruen)', haltend: 'var(--akzent)', traege: 'var(--muted)',
              schnell: 'var(--rost)', teuer: 'var(--rot)', rauf: 'var(--rost)' }
};
/** Die letzte Waage ist eine Woche oder laenger her: der Trend gilt fuer damals, nicht fuer heute. */
const waageAlt = () => !!abnehmen && abnehmen.alter != null && abnehmen.alter >= ST.WAAGE_ALT_AB;
/** Farbe der Abnehm-Stufe. Mit alter Waage tritt sie zurueck — Rost und Rot sind Signale fuer heute. */
const abnehmFarbe = () => waageAlt() ? 'var(--muted)' : FARBE.abnehmen[abnehmen.lage.stufe];
/** Im Plakat steht der erste Satz; der ganze Absatz liegt hinter dem Instrument. */
const ersterSatz = text => {
  const m = String(text || '').match(/^.*?[.!?](?=\s|$)/);
  return m ? m[0] : String(text || '');
};
const zahl = (n, stellen = 1) => Number(n).toLocaleString(locale(), { maximumFractionDigits: stellen });

/** Die Zeilen im Plakat: nur Ausnahmen (coach.js entscheidet, was dazugehoert). */
function ausnahmenHtml() {
  const pause = pausenVorschlag();
  const aktiv = VL.aktive(config);
  const schema = schemaVorschlaege();
  const liste = C.ausnahmen({ pause, verletzungen: aktiv, form, stoerung,
    abnehmStufe: abnehmen && abnehmen.lage ? abnehmen.lage.stufe : null,
    waageAlt: waageAlt(), rueckkehr: abnehmen ? abnehmen.rueckkehr : null, schema });
  const zeile = (farbe, titel, text) => `<p class="hinweis" style="--hf:${farbe}">
    <b>${escHtml(titel)}</b>${text ? ` <span>${escHtml(text)}</span>` : ''}</p>`;
  return liste.map(a => {
    switch (a.art) {
      case 'pause': return zeile('var(--stahl)', t('pause.home', { tage: pause.tage, p: pause.prozent }), '');
      case 'schema': {
        const v = schema.find(x => x.lift === a.lift);
        return zeile('var(--stahl)', t('schema.home', { name: (config.lifts[v.lift] || {}).name || v.lift, nach: P.schemaText(v.nach) }), '');
      }
      case 'verletzung': {
        const v = aktiv.find(x => x.id === a.id);
        const wie = VL.lage(logsFuerAnzeige(), v.id);
        return zeile('var(--rost)', v.was, wie.richtung ? t(`inj.trend.${wie.richtung}`) : '');
      }
      case 'form': return zeile(FARBE.form[a.stufe], t('form.zeile', { v: `${form.form > 0 ? '+' : ''}${form.form}` }), ersterSatz(form.text));
      case 'stoerung': return zeile(FARBE.stoerung[a.stufe], t('stoer.zeile', { h: Math.round(stoerung.stunden) }), ersterSatz(stoerung.text));
      case 'waage': {
        const z = abnehmen.rueckkehr;
        return zeile('var(--stahl)', t('abn.zurueck'), t(`abn.zurueck.${z.richtung}`,
          { n: z.pause, kg: dez(z.kg, 1), diff: dez(Math.abs(z.diff), 1) }));
      }
      case 'abnehmen': return zeile(FARBE.abnehmen[a.stufe], t(`abn.stufe.${a.stufe}`), ersterSatz(t(`abn.text.${a.stufe}`)));
      default: return '';
    }
  }).join('');
}

/* Die Instrumente: Form, Schlaf, Gewicht, Rad, Strukturelles — je ein
   Punkt und ein Wert. Antippen klappt die ausfuehrliche Zeile auf, die es
   vorher immer gab; offen ist hoechstens eine.                        */
let instrumentOffen = null;

function renderInstrumente() {
  const box = $('instrumente');
  if (!box) return;
  const liste = [];
  if (form) liste.push({ id: 'form', farbe: FARBE.form[form.stufe],
    text: t('form.zeile', { v: `${form.form > 0 ? '+' : ''}${form.form}` }), detail: formZeile });
  if (erholung) liste.push({ id: 'erholung', farbe: FARBE.erholung[erholung.stufe],
    // Der Chip zeigt, was auffaellt: Ruhepuls oder Befinden, sonst Schlaf oder HRV
    text: erholung.grund === 'puls' ? t('erh.ruhepuls', { v: erholung.ruhepuls })
      : erholung.grund === 'befinden' ? t((erholung.befinden || {}).soreness >= 3 ? 'erh.kater' : 'erh.muedigkeit')
      : erholung.schlafStunden != null ? t('erh.schlaf', { h: zahl(erholung.schlafStunden) })
      : erholung.hrv != null ? t(erholung.hrvArt === 'sdnn' ? 'erh.hrvSdnn' : 'erh.hrv', { v: erholung.hrv })
      : erholung.ruhepuls != null ? t('erh.ruhepuls', { v: erholung.ruhepuls }) : t('erh.zeile', { label: t(`erh.${erholung.stufe}`) }),
    detail: erholungsZeile });
  if (abnehmen && abnehmen.lage && abnehmen.rate) liste.push({ id: 'gewicht', farbe: abnehmFarbe(),
    text: t('instr.gewicht', { kg: `${abnehmen.rate.proWoche > 0 ? '+' : abnehmen.rate.proWoche < 0 ? '−' : ''}${zahl(Math.abs(abnehmen.rate.proWoche), 2)}` }),
    detail: abnehmZeile });
  if (stoerung) liste.push({ id: 'rad', farbe: FARBE.stoerung[stoerung.stufe],
    text: t('stoer.zeile', { h: Math.round(stoerung.stunden) }), detail: stoerungsZeile });
  for (const v of VL.aktive(config).filter(x => x.art === 'strukturell')) {
    liste.push({ id: `inj-${v.id}`, farbe: 'var(--stahl)', text: v.was,
      detail: () => `<p class="formzeile" style="border-top-color:var(--stahl)"><b>${escHtml(v.was)}</b>${v.behandlung
        ? `<br><span style="color:var(--muted)">${escHtml(v.behandlung)}</span>` : ''}</p>` });
  }
  if (!liste.length) { box.innerHTML = ''; return; }
  if (!liste.some(x => x.id === instrumentOffen)) instrumentOffen = null;
  const offen = liste.find(x => x.id === instrumentOffen);
  box.innerHTML = `
    <div class="instrumente">${liste.map(x => `
      <button type="button" class="instr${x.id === instrumentOffen ? ' an' : ''}" data-instr="${escHtml(x.id)}"
        style="--if:${x.farbe}" aria-expanded="${x.id === instrumentOffen}"
        aria-label="${escHtml(t('instr.aria', { was: x.text }))}"><i></i>${escHtml(x.text)}</button>`).join('')}
    </div>
    ${offen ? `<div class="instr-detail">${offen.detail()}</div>` : ''}`;
  box.querySelectorAll('.instr').forEach(b => {
    b.onclick = () => {
      instrumentOffen = instrumentOffen === b.dataset.instr ? null : b.dataset.instr;
      renderInstrumente();
    };
  });
}

/* ================= Kalender und Last ================= */

/**
 * Trainingskalender. Regelmäßigkeit ist das erklärte Ziel — und nichts zeigt
 * sie so unbestechlich wie ein Raster, in dem die Lücken genauso sichtbar
 * sind wie die Treffer. Eine Spalte ist eine Woche, oben Montag.
 */
function renderKalender(logs) {
  const box = $('hist-kalender');
  if (!box) return;
  const fahrten = fahrtenListe();
  const k = ST.kalender(logs, fahrten, 26, new Date(), pausenFenster());

  const zellen = k.tage.map(tag => {
    const was = [];
    if (tag.kraft) was.push(t('kal.kraft'));
    if (tag.wod) was.push(t('kal.wod'));
    if (tag.rad) was.push(t('kal.rad'));
    const klasse = [
      'zelle',
      tag.zukunft ? 'zukunft' : '',
      tag.heute ? 'heute' : '',
      tag.kraft ? 'kraft' : '',
      tag.wod ? 'wod' : '',
      tag.rad ? 'rad' : '',
      // Verletzungspause ohne Training: schraffiert — verschoben, nicht abgesagt
      tag.pause && !tag.kraft && !tag.wod && !tag.rad ? 'pause' : ''
    ].filter(Boolean).join(' ');
    if (tag.pause) was.push(t('kal.pause'));
    return `<span class="${klasse}" title="${tag.date}${was.length ? ' — ' + was.join(' + ') : ''}"></span>`;
  }).join('');

  // Nur ab dem ersten aktiven Tag zaehlen. Gegen ein halbes Jahr gerechnet
  // steht da sonst eine niedrige Quote, die nichts ueber Regelmaessigkeit
  // sagt, sondern nur darueber, wann man angefangen hat.
  const bisHeute = k.tage.filter(t => !t.zukunft);
  const ersterAktiv = bisHeute.findIndex(t => t.kraft || t.wod || t.rad);
  const tage = ersterAktiv >= 0 ? bisHeute.slice(ersterAktiv) : [];
  const aktiv = tage.filter(t => t.kraft || t.wod || t.rad).length;
  box.innerHTML = `
    <div class="kalender">
      <div class="raster">${zellen}</div>
      <div class="legende">
        <span><i class="kraft"></i> ${t('kal.kraft')}</span>
        <span><i class="wod"></i> ${t('kal.wod')}</span>
        <span><i class="rad"></i> ${t('kal.rad')}</span>
        ${k.tage.some(x => x.pause) ? `<span><i class="pause"></i> ${t('kal.pause')}</span>` : ''}
        <span class="rechts">${tage.length
          ? t('kal.quote', { a: aktiv, n: tage.length, p: Math.round(aktiv / tage.length * 100) })
          : t('kal.nichts')}</span>
      </div>
    </div>`;
}

/** Kraft und Rad gestapelt — die eine Kurve, wegen der beides zusammengehört. */
function renderLast(logs) {
  const box = $('hist-last');
  if (!box) return;
  const fahrten = fahrtenListe();
  const faktor = (config.intervals && config.intervals.loadProMinute) || { strength: 0.8, wod: 1.4 };
  const wochen = ST.wochenLast(logs, fahrten, 12, new Date(), faktor);
  const max = Math.max(1, ...wochen.map(w => w.gesamt));

  const breite = 300, hoehe = 74, luecke = 3;
  const bw = (breite - luecke * (wochen.length - 1)) / wochen.length;
  const balken = wochen.map((w, i) => {
    const x = i * (bw + luecke);
    const hK = (w.kraft / max) * hoehe;
    const hR = (w.rad / max) * hoehe;
    return `
      ${w.rad ? `<rect x="${x.toFixed(1)}" y="${(hoehe - hR).toFixed(1)}" width="${bw.toFixed(1)}" height="${hR.toFixed(1)}"
        fill="var(--stahl)" opacity=".85"><title>${w.woche} · Rad ${w.rad}</title></rect>` : ''}
      ${w.kraft ? `<rect x="${x.toFixed(1)}" y="${(hoehe - hR - hK).toFixed(1)}" width="${bw.toFixed(1)}" height="${hK.toFixed(1)}"
        fill="var(--akzent)" opacity=".9"><title>${w.woche} · Kraft ${w.kraft}</title></rect>` : ''}`;
  }).join('');

  const summeK = wochen.reduce((s, w) => s + w.kraft, 0);
  const summeR = wochen.reduce((s, w) => s + w.rad, 0);
  box.innerHTML = `
    <div class="radbar">
      <div class="h"><span class="t">${t('last.titel')}</span>
        <span class="r" style="color:var(--fg)">${t('last.gesamt', { n: summeK + summeR })}</span></div>
      <svg viewBox="0 0 ${breite} ${hoehe}" preserveAspectRatio="none" aria-hidden="true">${balken}</svg>
      <div class="h" style="margin:7px 0 0">
        <span class="t" style="color:var(--akzent)">${t('last.kraft', { n: summeK })}</span>
        <span class="t" style="color:var(--stahl)">${t('last.rad', { n: summeR })}</span>
        <span class="t">${t('last.dieseWoche')}</span></div>
    </div>`;
}

/** Bewegtes Gewicht je Woche — das Volumen hinter der Progression. */
function renderTonnage(logs) {
  const box = $('hist-tonnage');
  if (!box) return;
  const wochen = ST.wochenTonnage(logs, 12, new Date());
  const max = Math.max(1, ...wochen.map(w => w.tonnage));
  const breite = 300, hoehe = 64, luecke = 3;
  const bw = (breite - luecke * (wochen.length - 1)) / wochen.length;

  const balken = wochen.map((w, i) => {
    const h = w.tonnage ? Math.max(2, (w.tonnage / max) * hoehe) : 0;
    const x = i * (bw + luecke);
    return h ? `<rect x="${x.toFixed(1)}" y="${(hoehe - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}"
      fill="${i === wochen.length - 1 ? 'var(--gruen)' : 'var(--akzent)'}" opacity=".85"
      ><title>${w.woche} · ${dez(w.tonnage / 1000, 1)} t · ${w.einheiten} Einheiten</title></rect>` : '';
  }).join('');

  const gesamt = wochen.reduce((s, w) => s + w.tonnage, 0);
  const beste = wochen.reduce((a, w) => w.tonnage > a.tonnage ? w : a, wochen[0]);
  box.innerHTML = `
    <div class="radbar">
      <div class="h"><span class="t">${t('ton.titel')}</span>
        <span class="r" style="color:var(--akzent)">${t('ton.gesamt', { t: dez(gesamt / 1000, 1) })}</span></div>
      <svg viewBox="0 0 ${breite} ${hoehe}" preserveAspectRatio="none" aria-hidden="true">${balken}</svg>
      <div class="h" style="margin:7px 0 0">
        <span class="t">${t('ton.beste', { t: dez(beste.tonnage / 1000, 1) })}</span>
        <span class="t">${t('last.dieseWoche')}</span></div>
    </div>`;
}

/**
 * Watt pro Kilogramm.
 *
 * Im Defizit ist das die einzige Leistungskurve, die ehrlich steigen kann:
 * die absoluten Watt bleiben stehen oder fallen, das ist Physiologie und
 * kein Rückschritt — sieht in einer Wattkurve aber genau danach aus. Deshalb
 * steht unter der Kurve auch, WOHER die Veränderung kam. Ein Plus aus dem
 * Gewicht ist ein anderer Vorgang als ein Plus aus der Leistung, und beides
 * in einer Zahl zu verstecken wäre die halbe Wahrheit.
 */
function renderWattProKg() {
  const box = $('hist-wkg');
  if (!box) return;
  if (wkgPunkte.length < 2) {
    box.innerHTML = `<p class="fine">${t('wkg.leer')}</p>`;
    return;
  }
  const breite = 300, hoehe = 74, rand = 5;
  const werte = wkgPunkte.map(p => p.wkg);
  const min = Math.min(...werte), max = Math.max(...werte);
  const spanne = max - min || 1;
  const n = wkgPunkte.length;
  const x = i => rand + (i / (n - 1)) * (breite - 2 * rand);
  const y = v => rand + (1 - (v - min) / spanne) * (hoehe - 2 * rand);
  const linie = wkgPunkte.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.wkg).toFixed(1)}`).join(' ');
  const flaeche = `M${x(0).toFixed(1)},${hoehe} ${linie.slice(1)} L${x(n - 1).toFixed(1)},${hoehe} Z`;

  const tr = ST.wattProKgTrend(wkgPunkte);
  const jetzt = wkgPunkte[n - 1];
  // Die beiden Anteile werden gegen die gerundete Summe gerundet, sonst
  // ergeben +0,12 und +0,09 auf dem Bildschirm nicht die genannten +0,22.
  const anteile = ST.anteileAufSumme(tr.delta, tr.ausLeistung);
  const rauf = tr && tr.delta > 0;
  const farbe = rauf ? 'var(--gruen)' : tr && tr.delta < 0 ? 'var(--rost)' : 'var(--muted)';
  const zahl = v => dez(v, 2, true);

  box.innerHTML = `
    <div class="radbar">
      <div class="h"><span class="t">${t('wkg.titel')}</span>
        <span class="r" style="color:${farbe}">${dez(jetzt.wkg, 2)} W/kg</span></div>
      <svg viewBox="0 0 ${breite} ${hoehe}" preserveAspectRatio="none" aria-hidden="true">
        <path d="${flaeche}" fill="${rauf ? 'var(--tint-gruen)' : 'var(--tint-rost)'}"/>
        <path d="${linie}" fill="none" stroke="${farbe}" stroke-width="2" stroke-linejoin="round"/>
      </svg>
      <div class="h" style="margin:7px 0 0">
        <span class="t">${t('wkg.stand', { w: jetzt.eftp, kg: dez(jetzt.weight, 1) })}</span>
        <span class="t" style="color:${farbe}">${zahl(anteile.summe)} ${t('wkg.inTagen', { n: tr.tage })}</span>
      </div>
      <p class="fine" style="margin:6px 0 0">${t('wkg.zerlegung', {
        leistung: zahl(anteile.a), gewicht: zahl(anteile.b),
        watt: `${tr.wattDelta > 0 ? '+' : ''}${tr.wattDelta}`,
        kg: dez(tr.kgDelta, 1, true)
      })}</p>
    </div>`;
}

/**
 * Was für den Tag angesagt war — und was daraus wurde.
 *
 * Möglich ist das erst, seit der Wochenplan aus dem Datum folgt und nicht
 * mehr aus der Länge der Historie: nur so lässt sich für eine Fahrt von
 * vor sechs Wochen noch rekonstruieren, was damals dranstand.
 */
function planFuerDatum(datum) {
  if (!state || !config) return null;
  const woche = P.planWeek(state, config, new Date(datum + 'T12:00:00'));
  const slot = woche.find(s => s.date === datum && s.type === 'ride');
  if (!slot) return null;
  const info = RIDE_INFO[slot.label];
  return info ? { label: slot.label, ftp: info.ftp, struktur: info.struktur } : null;
}

/**
 * Aerobe Basis: wie viel Leistung ein Herzschlag trägt.
 *
 * Der Effizienzfaktor trägt diesen Block, nicht die Entkopplung — er kommt
 * mit fünfundvierzig Minuten aus, sie braucht eine lange ruhige Strecke am
 * Stück. Die Entkopplung steht trotzdem hier, bleibt aber still, solange zu
 * wenig zusammenhängende Grundlage dahintersteht, und sagt dann, woran es
 * liegt. "Keine Daten" und "deine Fahrten sind zu kurz dafür" sind zwei
 * verschiedene Auskünfte, und nur die zweite ist zu gebrauchen.
 */
function renderAerob() {
  const box = $('hist-aerob');
  if (!box) return;
  const fahrten = fahrtenListe();
  const ef = ST.aerobeEffizienz(fahrten);
  const ent = ST.entkopplungsReihe(fahrten);

  // Vier Zustände, nicht drei. "Lang genug gefahren, aber erst einmal"
  // ist etwas anderes als "die Fahrten sind zu kurz" — mit nur drei
  // Zweigen stand da sonst "braucht 20 Minuten, deine längste war 62".
  const entText =
    ent.tragfaehig
      ? t('aerob.entkAn', { wert: dez(ent.punkte[ent.punkte.length - 1].wert, 1), n: ent.punkte.length })
      : ent.punkte.length
        ? t('aerob.entkFast', { n: ent.punkte.length, noetig: 3 })
        : ent.mitWert
          ? t('aerob.entkAus', { schwelle: ent.schwelle, beste: ent.besteMinuten })
          : t('aerob.entkKeine');
  const entZeile = `<p class="fine" style="margin:6px 0 0">${entText}</p>`;

  const tr = ST.effizienzTrend(ef.punkte);
  if (!tr) {
    box.innerHTML = `<div class="radbar">
      <div class="h"><span class="t">${t('aerob.titel')}</span></div>
      <p class="fine">${t('aerob.leer', { n: ef.punkte.length })}</p>
      ${entZeile}</div>`;
    return;
  }

  const breite = 300, hoehe = 74, rand = 5;
  const werte = ef.punkte.map(p => p.ef);
  const min = Math.min(...werte), max = Math.max(...werte);
  const spanne = max - min || 1;
  const n = ef.punkte.length;
  const x = i => rand + (i / (n - 1)) * (breite - 2 * rand);
  const y = v => rand + (1 - (v - min) / spanne) * (hoehe - 2 * rand);
  const linie = ef.punkte.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.ef).toFixed(1)}`).join(' ');
  const flaeche = `M${x(0).toFixed(1)},${hoehe} ${linie.slice(1)} L${x(n - 1).toFixed(1)},${hoehe} Z`;

  const rauf = tr.delta > 0;
  const farbe = rauf ? 'var(--gruen)' : tr.delta < 0 ? 'var(--rost)' : 'var(--muted)';
  const jetzt = ef.punkte[n - 1];

  box.innerHTML = `
    <div class="radbar">
      <div class="h"><span class="t">${t('aerob.titel')}</span>
        <span class="r" style="color:${farbe}">${dez(jetzt.ef, 2)}</span></div>
      <svg viewBox="0 0 ${breite} ${hoehe}" preserveAspectRatio="none" aria-hidden="true">
        <path d="${flaeche}" fill="${rauf ? 'var(--tint-gruen)' : 'var(--tint-rost)'}"/>
        <path d="${linie}" fill="none" stroke="${farbe}" stroke-width="2" stroke-linejoin="round"/>
      </svg>
      <div class="h" style="margin:7px 0 0">
        <span class="t">${t('aerob.stand', { np: jetzt.np || '?', hf: jetzt.hf || '?' })}</span>
        <span class="t" style="color:${farbe}">${tr.prozent > 0 ? '+' : ''}${tr.prozent}% ${
          t('wkg.inTagen', { n: tr.tage })}</span>
      </div>
      <p class="fine" style="margin:6px 0 0">${t('aerob.band', {
        von: Math.round(ef.band[0] * 100), bis: Math.round(ef.band[1] * 100),
        n: n, gesamt: ef.geprueft })}</p>
      ${entZeile}
    </div>`;
}

function renderIntensitaet() {
  const box = $('hist-intensitaet');
  if (!box) return;
  const fahrten = fahrtenListe();
  const eintraege = ST.intensitaetsAbgleich(fahrten, planFuerDatum);
  if (!eintraege.length) {
    box.innerHTML = `<p class="fine">${t('int.leer')}</p>`;
    return;
  }
  const bil = ST.abgleichBilanz(eintraege);
  const FARBE = { imZiel: 'var(--gruen)', zuHart: 'var(--rot)',
                  zuLocker: 'var(--stahl)', unklar: 'var(--muted)', ohnePlan: 'var(--muted)' };

  // Die zwölf jüngsten, chronologisch — mehr trägt die Zeile nicht.
  const zeigen = eintraege.slice(-12);

  // Die Skala beginnt NICHT bei null. Ein Intensitätsfaktor von 0 ist kein
  // Zustand, den es gibt — mit Nulllinie sehen 0,64 und 0,91 fast gleich
  // aus, und genau dieser Unterschied ist die ganze Aussage. Untergrenze
  // und Obergrenze stehen deshalb unter dem Diagramm, damit die gestauchte
  // Skala nicht heimlich übertreibt.
  const UNTEN = 0.40, OBEN = 1.20;
  const pos = v => Math.max(0, Math.min(100, ((v - UNTEN) / (OBEN - UNTEN)) * 100));

  const balken = zeigen.map(e => {
    const hoehe = Math.max(3, pos(e.ist));
    const ziel = e.ziel
      ? `<span class="zielband" style="bottom:${pos(e.ziel[0]).toFixed(1)}%;height:${Math.max(2, pos(e.ziel[1]) - pos(e.ziel[0])).toFixed(1)}%"></span>` : '';
    return `<span class="isbar ${e.stufe}" title="${escHtml(e.date)} · ${escHtml(t('int.' + e.stufe))} · IF ${dez(e.ist, 2)}">
        ${ziel}<span class="fill" style="height:${hoehe.toFixed(1)}%;background:${FARBE[e.stufe]}"></span>
      </span>`;
  }).join('');

  const letzte = zeigen[zeigen.length - 1];
  box.innerHTML = `
    <div class="radbar">
      <div class="h"><span class="t">${t('int.titel')}</span>
        <span class="r" style="color:${bil.quote != null && bil.quote >= 60 ? 'var(--gruen)' : 'var(--rost)'}">${
          bil.quote != null ? t('int.quote', { p: bil.quote, n: bil.beurteilt }) : t('int.keineQuote')}</span></div>
      <div class="isbars">${balken}</div>
      <div class="h" style="margin:5px 0 0">
        <span class="t">${t('int.skala', { unten: Math.round(UNTEN * 100), oben: Math.round(OBEN * 100) })}</span>
        <span class="t">${t('int.zielband')}</span></div>
      <div class="h" style="margin:7px 0 0">
        <span class="t" style="color:var(--gruen)">${t('int.zaehlerZiel', { n: bil.imZiel })}</span>
        <span class="t" style="color:var(--rot)">${t('int.zaehlerHart', { n: bil.zuHart })}</span>
        <span class="t" style="color:var(--stahl)">${t('int.zaehlerLocker', { n: bil.zuLocker })}</span>
      </div>
      ${letzte && letzte.stufe === 'zuHart' ? `<p class="fine" style="margin:6px 0 0;color:var(--rost)">${
        t('int.warnung', { label: escHtml(letzte.label), ist: Math.round(letzte.ist * 100),
                           bis: Math.round(letzte.ziel[1] * 100) })}</p>` : ''}
      ${bil.unklar ? `<p class="fine" style="margin:6px 0 0">${t('int.unklarHinweis', { n: bil.unklar })}</p>` : ''}
      ${rpeZeile(ST.rpeBilanz(eintraege))}
    </div>`;
}

/** Was du in intervals.icu als RPE eingetragen hast, je Stufe des Abgleichs. */
function rpeZeile(b) {
  if (!b) return '';
  const zahl = v => v.toLocaleString(locale(), { maximumFractionDigits: 1 });
  const teile = ['imZiel', 'zuHart', 'zuLocker'].filter(k => b[k] != null).map(k => t(`rad.rpe.${k}`, { v: zahl(b[k]) }));
  return `<p class="fine rpe" style="margin:6px 0 0">${escHtml(t('rad.rpeBilanz', { teile: teile.join(' · ') }))}</p>`;
}

/**
 * Fitness und Ermüdung. Der Abstand zwischen beiden Linien ist die Form —
 * deshalb wird er als Fläche gezeichnet und nicht als dritte Kurve, die
 * dasselbe noch einmal sagt.
 */
function renderFormVerlauf() {
  const box = $('hist-form');
  if (!box) return;
  if (formPunkte.length < 2) {
    box.innerHTML = `<p class="fine">${t('form.leer')}</p>`;
    return;
  }
  const breite = 300, hoehe = 74, rand = 4;
  const werte = formPunkte.flatMap(p => [p.ctl, p.atl]);
  const min = Math.min(...werte), max = Math.max(...werte);
  const spanne = max - min || 1;
  const n = formPunkte.length;
  const x = i => rand + (n === 1 ? (breite - 2*rand)/2 : (i / (n - 1)) * (breite - 2*rand));
  const y = v => rand + (1 - (v - min) / spanne) * (hoehe - 2*rand);

  const pfad = feld => formPunkte.map((p, i) =>
    `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[feld]).toFixed(1)}`).join(' ');
  const band = pfad('ctl') + ' ' +
    formPunkte.map((p, i) => `L${x(n-1-i).toFixed(1)},${y(formPunkte[n-1-i].atl).toFixed(1)}`).join(' ') + ' Z';

  const jetzt = formPunkte[n - 1];
  const farbe = jetzt.form >= 5 ? 'var(--gruen)' : jetzt.form >= -10 ? 'var(--akzent)'
              : jetzt.form >= -20 ? 'var(--rost)' : 'var(--rot)';
  box.innerHTML = `
    <div class="radbar">
      <div class="h"><span class="t">${t('form.titel')}</span>
        <span class="r" style="color:${farbe}">${t('form.wert', { v: `${jetzt.form > 0 ? '+' : ''}${jetzt.form}` })}</span></div>
      <svg viewBox="0 0 ${breite} ${hoehe}" preserveAspectRatio="none" aria-hidden="true">
        <path d="${band}" fill="var(--tint-stahl)"/>
        <path d="${pfad('atl')}" fill="none" stroke="var(--stahl)" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="${pfad('ctl')}" fill="none" stroke="var(--akzent)" stroke-width="2" stroke-linejoin="round"/>
      </svg>
      <div class="h" style="margin:7px 0 0">
        <span class="t" style="color:var(--akzent)">${t('form.fitness', { n: Math.round(jetzt.ctl) })}</span>
        <span class="t" style="color:var(--stahl)">${t('form.ermuedung', { n: Math.round(jetzt.atl) })}</span>
        <span class="t">${t('form.flaeche')}</span></div>
      ${rampenZeile(ST.rampenLage(formPunkte))}
    </div>`;
}

/** Wie steil die Fitness steigt — ueber acht je Woche wird es riskant. */
function rampenZeile(r) {
  if (!r) return '';
  const farbe = { ruhig: 'var(--gruen)', aufbau: 'var(--gruen)', steil: 'var(--akzent)', zuSteil: 'var(--rost)' }[r.stufe];
  const wert = `${r.rampe > 0 ? '+' : r.rampe < 0 ? '−' : ''}${Math.abs(r.rampe).toLocaleString(locale(), { maximumFractionDigits: 1 })}`;
  return `<p class="fine rampe" style="margin:6px 0 0;color:${farbe}">${escHtml(t(`rampe.${r.stufe}`, { r: wert }))}</p>`;
}

/* ============================== Merch ==============================
   Kutte, Schallplatten, Rang, Tourshirts. Gerechnet wird alles in
   merch.js aus den Logs — hier wird nur gezeichnet.                   */

let merchVon = 'home';

/** Die Pausenfenster aus dem Injury Report, Stand heute. */
const pausenFenster = () => VL.pausenFenster(config, P.ymd(new Date()));

/** Der Name des gewaehlten Studios, fuer den Rueckendruck des Tourshirts. */
function ortName() {
  const id = gymWahl();
  const g = id && config ? G.gym(config, id) : null;
  return g && g.name ? g.name : null;
}

/* Das Rad im Merch-Stand. Die App laedt Fahrten sonst nur fuer 90 Tage;
   fuer Aufnaeher braucht es alles seit der ersten Einheit. Deshalb laedt
   der Merch-Stand einmal den ganzen Zeitraum und legt ihn schlank ab —
   nur die Felder, die hier gerechnet werden.                          */
const merchFahrt = f => ({
  id: f.id, date: f.date, zeit: f.zeit || null, minutes: f.minutes || 0, km: f.km || 0,
  hm: f.hm != null ? f.hm : null, intensitaet: f.intensitaet != null ? f.intensitaet : null,
  trainer: !!f.trainer
});
const geladeneLogs = () => alleLogs.length ? alleLogs : ((S.cachedLogs() || {}).logs || []);
/** Der erste Trainingstag in der App. Fahrten davor zaehlen nicht. */
const ersteEinheit = logs => logs
  .filter(l => l && l.date && M.GIG_TYPEN.includes(l.type || 'strength'))
  .map(l => l.date).sort()[0] || null;

/** Alle Fahrten seit Setlist-Start: Zwischenspeicher plus die frischen 90 Tage. */
function radFuerMerch(logs = geladeneLogs()) {
  if (!ICU.isConfigured()) return [];
  // Auf Home sind die Logs oft noch nicht geladen. Dann gibt die Historie im
  // Zustand den Start — sie ist auf hundert Eintraege gekuerzt, im Zweifel
  // zaehlen also eher weniger Fahrten mit als zu viele.
  const start = ersteEinheit(logs) || ersteEinheit((state && state.history) || []);
  if (!start) return [];
  const nachId = new Map();
  for (const f of (S.cached().merchFahrten || [])) if (f && f.id != null) nachId.set(f.id, f);
  for (const f of fahrtenListe()) if (f && f.id != null) nachId.set(f.id, merchFahrt(f));
  return ICU.entdoppeln([...nachId.values()]).filter(f => f.date && f.date >= start);
}

/** Einmal den ganzen Zeitraum seit der ersten Einheit von intervals.icu holen. */
async function ladeMerchFahrten(logs) {
  const start = ersteEinheit(logs);
  if (!ICU.isConfigured() || !start) return false;
  const alle = await ICU.rides(start, P.ymd(new Date()));
  S.cache({ merchFahrten: alle.map(merchFahrt) });
  return true;
}

/**
 * Alle Waagenwerte seit Setlist-Start: Zwischenspeicher plus die frischen
 * 90 Tage. Die Aufnaeher werden bei jedem Start neu gerechnet — nur mit dem
 * 90-Tage-Fenster fiele ab, was aelter ist (Stimmgeraet, Koerpergewicht).
 */
function waageFuerMerch() {
  const nachTag = new Map();
  for (const w of (S.cached().merchWaage || [])) if (w && w.date && w.weight > 0) nachTag.set(w.date, w);
  for (const w of gewichtsPunkte) if (w && w.date) nachTag.set(w.date, w);
  return [...nachTag.values()];
}

/** Einmal die Waage seit der ersten Einheit holen, mit zwei Wochen Vorlauf (siehe waageFuer in merch.js). */
async function ladeMerchWaage(logs) {
  const start = ersteEinheit(logs);
  if (!ICU.isConfigured() || !start) return false;
  const von = new Date(`${start}T12:00:00`);
  von.setDate(von.getDate() - 14);
  const roh = await ICU.wellness(P.ymd(von), P.ymd(new Date()));
  S.cache({ merchWaage: roh.filter(w => w.weight > 0 && w.date).map(w => ({ date: w.date, weight: w.weight })) });
  return true;
}

const datumLang = d => new Date(d + 'T12:00:00').toLocaleDateString(locale());
const datumKurz = d => new Date(d + 'T12:00:00').toLocaleDateString(locale(), { day: '2-digit', month: '2-digit' });

/** Zahlen in den Aufnaehern im Format der Sprache: 0,75 statt 0.75. */
function patchVars(a) {
  const v = { ...a.vars };
  for (const k of ['f', 'kg', 'n', 'm', 'km']) if (typeof v[k] === 'number') v[k] = v[k].toLocaleString(locale());
  return v;
}
const patchName = a => typeof a.vars.n === 'number' ? tn(a.key, a.vars.n, patchVars(a)) : t(a.key, patchVars(a));
const patchBedingung = a => t(a.key.replace('merch.p.', 'merch.pb.'), patchVars(a));

/** Das Pixelbild eines Aufnaehers aus dem Bogen assets/pixel/aufnaeher.png (tools/pixel.mjs). */
function pixHtml(a) {
  const i = M.bildIndex(a);
  return i < 0 ? '' : `<span class="pix" style="--i:${i};--n:${M.BILDER.length}" aria-hidden="true"></span>`;
}

/**
 * Was zu einer Gitarre noch fehlt, als Satz: bei Raengen die Wochen, bei Platten die Tonnen.
 * Garage ist die erste Einheit — "1 Woche" waere dort falsch.
 */
function gitarreBedingung(g) {
  const b = GT.bedingung(g);
  if (!b) return '';
  if (b.art === 'rang') {
    const rang = t(`merch.r.${b.id}`);
    return b.wochen <= 1 ? t('merch.g.ab.erste', { rang }) : t('merch.g.ab.rang', { rang, n: b.wochen });
  }
  return t('merch.g.ab.platte', { name: t(`merch.s.${b.id}`), t: b.tonnen.toLocaleString(locale()) });
}

/** Eine Gitarre auf ihrer Rackschiene; `offen` ist die naechste, noch dunkle. Bild aus assets/pixel/gitarren.png (tools/pixel.mjs). */
function gitarreHtml(g, { offen = false, zeile = null } = {}) {
  const name = t(`merch.g.${g.id}`);
  return `<div class="gitarre${offen ? ' offen' : ''}" title="${escHtml(t(`merch.gt.${g.id}`))}">
    <span class="gtw"><span class="gt" style="--i:${GT.bildIndex(g.id)}" role="img" aria-label="${escHtml(name)}"></span></span>
    <b>${escHtml(name)}</b>
    <span>${escHtml(zeile !== null ? zeile : offen ? gitarreBedingung(g) : t('merch.verdient', { datum: datumLang(g.verdient) }))}</span>
  </div>`;
}

/* ---------- Gurt und Drops (plektren.js, drops.js; nichts davon wird gespeichert) ---------- */

/** Ein Plektrum als Pixel-SVG; Metall, Patina und Staub kommen aus dem Log und stehen als Klassen am Bild. */
const PLEK_FORM = {
  std:  '2,1 10,1 11,3 11,6 8,11 6,13 4,11 1,6 1,3',
  jazz: '3,2 9,2 10,4 8,10 6,12 4,10 2,4',
  tri:  '1,2 11,2 6,13'
};
function plektrumSvg(p, titel) {
  const form = PLEK_FORM[p.form] ? p.form : 'std';
  return `<svg class="plek${p.metall || p.material === 'metall' ? ' metall' : ''}${p.patina ? ` p${p.patina}` : ''}${p.staub ? ' staub' : ''}" viewBox="0 0 12 14" role="img" aria-label="${escHtml(titel)}" shape-rendering="crispEdges">
    <polygon points="${PLEK_FORM[form]}" fill="${p.farbe}" stroke="var(--line)" stroke-width="1"/>
    <rect x="3" y="3" width="2" height="1" fill="#fff" opacity=".35"/>
    ${p.patina ? '<rect x="6" y="5" width="3" height="1" fill="#000" opacity=".25"/>' : ''}${p.patina > 1 ? '<rect x="4" y="8" width="3" height="1" fill="#000" opacity=".3"/>' : ''}
  </svg>`;
}

// Das Lieblingsplektrum: nur die Kennung, nur dieses Geraet.
const PLEK_FAV_KEY = 'setlist.plektrum.fav';
function plekFav() { try { return localStorage.getItem(PLEK_FAV_KEY) || null; } catch { return null; } }
function setzePlekFav(id) { try { if (id) localStorage.setItem(PLEK_FAV_KEY, id); else localStorage.removeItem(PLEK_FAV_KEY); } catch { /* ohne Speicher gibt es kein Lieblingsplektrum */ } }
/** Der Stern an einem Plektrum schaltet es zum Lieblingsplektrum oder wieder ab; danach neu zeichnen. */
function bindePlekFav(box, logs) {
  box.querySelectorAll('[data-fav]').forEach(b => {
    b.onclick = () => { setzePlekFav(plekFav() === b.dataset.fav ? null : b.dataset.fav); renderDropMerch(logs); renderVitrine(logs); };
  });
}

function plektrumHtml(p, name, zeile, { offen = false, extra = '', selten = null, fav = false, favId = null } = {}) {
  return `<div class="plektrum${offen ? ' offen' : ''}${fav ? ' fav' : ''}"${selten ? ` data-selten="${selten}" style="--sel:var(--sel-${selten})"` : ''} title="${escHtml(zeile)}">
    ${favId ? `<button type="button" class="plek-fav" data-fav="${escHtml(favId)}" aria-pressed="${fav}" aria-label="${escHtml(t('plek.favMachen'))}: ${escHtml(name)}" title="${escHtml(t(fav ? 'plek.fav' : 'plek.favMachen'))}">★</button>` : ''}
    ${plektrumSvg(p, name)}
    ${selten ? '<i class="sel-balken" aria-hidden="true"></i>' : ''}
    <b>${escHtml(name)}</b>
    <span>${escHtml(zeile)}</span>${extra}
  </div>`;
}

function renderGurt(logs) {
  const box = $('merch-gurt');
  if (!box) return;
  const namen = liftNamen();
  const g = PL.gurt(logs);
  if (!g.n && !g.offen.length) { box.innerHTML = `<p class="lead">${escHtml(t('merch.gurt.leer'))}</p>`; return; }
  box.innerHTML = `
    <p class="rack-zahl">${escHtml(t('merch.gurt.zahl', { n: g.n }))}</p>
    <div class="gurt">${g.haengt.map(p => plektrumHtml(p, namen[p.id] || p.id, t('merch.verdient', { datum: datumLang(p.verdient) }))).join('')}
      ${g.offen.slice(0, 3).map(p => plektrumHtml(p, namen[p.id] || p.id, t('merch.gurt.offen', { n: p.fehlt }), { offen: true })).join('')}</div>
    <p class="fine">${escHtml(t('merch.gurt.fine'))}</p>`;
}

/** Die Plektren eines Drops als Kacheln: verdient mit Datum, sonst dunkel mit der Schwelle. */
function dropKacheln(stand) {
  const sp = sprache(), fav = plekFav();
  const qStufe = Object.fromEntries(stand.quests.map(q => [q.id, q.stufe]));
  return stand.plektren.map(p => {
    const name = DR.lokal(p.name, sp);
    const stufe = t(`plek.stufe.${p.stufe}`);
    const zeile = p.verdient ? `${stufe} · ${t('merch.verdient', { datum: datumLang(p.verdient) })}` : `${stufe} · ${p.quest ? t('merch.drop.quest') : p.tuer ? t('merch.drop.tuer', { n: p.tuer }) : t('merch.drop.tage', { n: DR.FREISCHALTUNG[p.stufe] })}`;
    const extra = p.verdient
      ? `<span class="fakt">${escHtml(DR.lokal(p.text, sp))}${p.fakt ? ` ${escHtml(DR.lokal(p.fakt, sp))} <a href="${escHtml(sicherLink(p.quelle))}" target="_blank" rel="noopener noreferrer">${escHtml(t('merch.drop.quelle'))}</a>` : ''}</span>` : '';
    return plektrumHtml(p, name, zeile, { offen: !p.verdient, extra, selten: SEL.plektrum(p.stufe, p.quest ? qStufe[p.quest] : null), fav: p.id === fav, favId: p.verdient ? p.id : null });
  }).join('');
}

/** Eine Quest des Monats: Name, Stufe, Fortschritt (aus dem Log, quests.js). */
function questHtml(q, sp) {
  const pct = Math.round(100 * q.ist / q.ziel);
  const stand = q.erledigt ? t('merch.verdient', { datum: datumLang(q.erledigt) }) : t('q.stand', { ist: q.ist, ziel: q.ziel, einheit: t(`q.u.${q.regel.typ}`) });
  return `<div class="quest${q.erledigt ? ' fertig' : ''}">
    <div class="qkopf"><b>${escHtml(DR.lokal(q.name, sp))}</b><span class="qstufe q-${q.stufe}">${escHtml(t(`q.stufe.${q.stufe}`))}</span></div>
    <p>${escHtml(DR.lokal(q.text, sp))}</p>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <span class="fine">${escHtml(stand)}</span>
  </div>`;
}

function renderDropMerch(logs) {
  const box = $('merch-drop');
  if (!box) return;
  // Alle Drops bis heute, der neueste offen: ein verdientes Plektrum bleibt sichtbar, auch wenn der Monat vorbei ist.
  const liste = DR.dropsBis(new Date()).reverse();
  if (!liste.length) { box.innerHTML = ''; return; }
  const sp = sprache();
  const wirkungen = talentStand(logs).w;   // Talente erleichtern Quests
  box.innerHTML = liste.map((drop, i) => {
    const stand = DR.dropStand(drop, logs, { wirkungen });
    const kopf = `<span class="kicker">${escHtml(DR.lokal(drop.thema, sp))}</span>
      <h3>${escHtml(DR.lokal(drop.titel, sp))}</h3>`;
    const koerper = `<p class="lead">${escHtml(DR.lokal(drop.text, sp))}</p>
      ${stand.quests.length ? `<h4>${escHtml(t('merch.quests'))}</h4><div class="quests">${stand.quests.map(q => questHtml(q, sp)).join('')}</div>` : ''}
      <p class="rack-zahl">${escHtml(t('merch.drop.stand', { tage: stand.tage, n: stand.n, gesamt: stand.gesamt }))}</p>
      <div class="gurt">${dropKacheln(stand)}</div>
      ${drop.zugabe && !stand.zugabeDa ? `<p class="fine">${escHtml(t('merch.drop.zugabeOffen'))}</p>` : ''}
      <p class="fine">${escHtml(t('merch.drop.fine', DR.FREISCHALTUNG))}</p>`;
    return i === 0
      ? `<div class="card drop">${kopf}${koerper}</div>`
      : `<details class="card drop drop-alt"><summary>${escHtml(DR.lokal(drop.titel, sp))} · ${escHtml(t('merch.drop.kurz', { n: stand.n, gesamt: stand.gesamt }))}</summary>${kopf}${koerper}</details>`;
  }).join('');
  bindePlekFav(box, logs);
}

/** Die Vitrine: die seltenen Plektren (episch, Zugaben, Quest-Loehne) und das Lieblingsplektrum, gross (js/vitrine.js). */
function renderVitrine(logs) {
  const box = $('merch-vitrine');
  if (!box) return;
  const sp = sprache(), fav = plekFav();
  const liste = VI.vitrine(logs, new Date(), { fav, wirkungen: talentStand(logs).w });
  if (!liste.length) { box.innerHTML = `<p class="lead">${escHtml(t('vit.leer'))}</p>`; return; }
  box.innerHTML = `<div class="vitrine">${liste.map(x => {
    const stufe = t(`plek.stufe.${x.p.stufe}`);
    const extra = `<span class="fakt">${escHtml(DR.lokal(x.p.text, sp))}${x.p.fakt ? ` ${escHtml(DR.lokal(x.p.fakt, sp))} <a href="${escHtml(sicherLink(x.p.quelle))}" target="_blank" rel="noopener noreferrer">${escHtml(t('merch.drop.quelle'))}</a>` : ''}</span>`;
    return plektrumHtml(x.p, DR.lokal(x.p.name, sp), `${stufe} · ${t('merch.verdient', { datum: datumLang(x.p.verdient) })}`, { extra, selten: x.seltenheit, fav: x.id === fav, favId: x.id });
  }).join('')}</div>
    <p class="fine">${escHtml(t('vit.fine'))}</p>`;
  bindePlekFav(box, logs);
}

/* ---------- Fundbuch (fundbuch.js): alles Freigeschaltete nach Datum, gespeichert wird nichts ---------- */

const FUNDBUCH_KURZ = 5;

/** Der Name eines Fundes, je Art aus derselben Quelle wie an seinem Platz im Merch-Stand. */
function fundName(f, lifte) {
  const x = f.ref;
  switch (f.art) {
    case 'aufnaeher': return patchName(x);
    case 'rueckenpatch': return t(`bp.name.${x.id}`);
    case 'platte': return t(`merch.s.${x.id}`);
    case 'rang': return t(`merch.r.${x.id}`);
    case 'gitarre': return t(`merch.g.${x.id}`);
    case 'saite': return t(`sm.name.${x.id}`);
    case 'gurt': return lifte[x.id] || x.id;
    default: return DR.lokal(x.name, sprache());
  }
}

function renderFundbuch(logs, quellen) {
  const box = $('merch-fundbuch');
  const ts = talentStand(logs, quellen.heute);
  const namen = new Map(ts.liste.flatMap(a => a.knoten).map(k => [k.id, k.name]));
  const talente = ts.haben.map(h => ({ id: h.id, datum: h.datum, name: namen.get(h.id) }));
  const funde = FB.fundbuch(logs, { ...quellen, talente, wirkungen: ts.w });
  if (!funde.length) { box.innerHTML = `<p class="lead">${escHtml(t('fb.leer'))}</p>`; return; }
  const lifte = liftNamen();
  const monat = m => new Date(m + '-01T12:00:00').toLocaleDateString(locale(), { month: 'long', year: 'numeric' });
  const zeigen = fundbuchOffen ? funde : funde.slice(0, FUNDBUCH_KURZ);
  box.innerHTML = `<div class="card fundbuch">${FB.nachMonaten(zeigen).map(m => `
      <div class="kicker">${escHtml(monat(m.monat))}</div>
      <ul>${m.funde.map(f => `<li>
        <span class="fund"><b>${escHtml(fundName(f, lifte))}</b><small>${escHtml(t(`fb.art.${f.art}`))}</small></span>
        <time datetime="${escHtml(f.datum)}">${escHtml(datumLang(f.datum))}</time></li>`).join('')}</ul>`).join('')}
    </div>
    ${funde.length > FUNDBUCH_KURZ ? `<button type="button" class="btn small" id="fundbuch-mehr" aria-expanded="${fundbuchOffen}">${escHtml(fundbuchOffen ? t('fb.weniger') : t('fb.alle', { n: funde.length }))}</button>` : ''}
    <p class="fine">${escHtml(t('fb.fine'))}</p>`;
  const mehr = $('fundbuch-mehr');
  if (mehr) mehr.onclick = () => { fundbuchOffen = !fundbuchOffen; renderFundbuch(logs, quellen); };
}

/* ---------- "Neu in Setlist" (neu.js): nach einem Update auf Heute, nie in einer Einheit ----------
   Gemerkt wird nur die gesehene Version, pro Geraet. Wer die App zum ersten Mal oeffnet
   (noch kein Log), hat nichts zu aktualisieren und sieht keine Karte. */
function renderNeuKarte() {
  const box = $('neu-karte');
  if (!box) return;
  const v = laufendeVersion;
  if (!/^\d{4}-\d{2}-\d{2}/.test(v)) { box.innerHTML = ''; return; }   // Fassung noch unbekannt
  let gesehen = NEU.gesehen();
  if (gesehen === null) {
    if (!geladeneLogs().length) { NEU.setzeGesehen(v); box.innerHTML = ''; return; }
    gesehen = '';   // bestehender Nutzer vor dem ersten Mal mit dieser Karte
  }
  const eintraege = NEU.seit(gesehen, v);
  if (!eintraege.length) { box.innerHTML = ''; return; }
  const sp = sprache() === 'en' ? 'en' : 'de';
  box.innerHTML = `<div class="card neu">
    <span class="kicker">${escHtml(t('neu.kicker'))}</span>
    <ul>${eintraege.flatMap(e => e[sp]).map(z => `<li>${escHtml(z)}</li>`).join('')}</ul>
    <div class="actions"><button class="btn ghost small" data-neu-ok>${escHtml(t('neu.gesehen'))}</button></div>
  </div>`;
  box.querySelector('[data-neu-ok]').onclick = () => { NEU.setzeGesehen(v); renderNeuKarte(); };
}

/* ---------- Talente (talente.js, punkte.js): Punkte aus dem Log, ausgegeben per Log-Eintrag `talent` ----------
   Ein Knoten wirkt nur auf die Quests (quests.js), nie auf das Training. Der Stand wird jedes Mal
   aus den Logs gerechnet; gespeichert ist nur, was ausgegeben wurde. */
// Die Aufnaeher-Liste kostet Rechenzeit und wird auf einer Seite mehrmals gebraucht: je Stand einmal.
let aufCache = { schluessel: '', liste: [] };
function aufnaeherFuerPunkte(logs, heute) {
  if (!config) return [];
  const schluessel = [logs.length, P.ymd(heute), soundchecks.length, zusammen.length, alleFahrten.length, (S.cached().merchFahrten || []).length].join('|');
  if (aufCache.schluessel === schluessel) return aufCache.liste;
  let liste = [];
  try { liste = M.aufnaeher(logs, config, waageFuerMerch(), heute, { fahrten: radFuerMerch(logs), planFuer: planFuerDatum, soundchecks, zusammen }); } catch { liste = []; }
  aufCache = { schluessel, liste };
  return liste;
}

// Der gewaehlte Titel: nur die Kennung, nur dieses Geraet.
const TITEL_KEY = 'setlist.titel';
function titelWahl() { try { return localStorage.getItem(TITEL_KEY) || null; } catch { return null; } }
function setzeTitel(id) { try { if (id) localStorage.setItem(TITEL_KEY, id); else localStorage.removeItem(TITEL_KEY); } catch { /* ohne Speicher bleibt es ohne Titel */ } }
/** Der gewaehlte Titel als Text, wenn er freigeschaltet ist, sonst leer. */
function titelText(w) { const x = TA.titel(w, titelWahl()); return x ? DR.lokal(x.name, sprache()) : ''; }

// "Veteran <Jahr>" aus den fertigen Jahresalben: je Stand einmal gerechnet
let vetCache = { schluessel: '', liste: [] };
function veteranenFuer(logs, heute) {
  const schluessel = [logs.length, P.ymd(heute), soundchecks.length, alleFahrten.length].join('|');
  if (vetCache.schluessel === schluessel) return vetCache.liste;
  let liste = [];
  try { liste = AL.veteranen(logs, config || {}, { heute, fahrten: radFuerMerch(logs), soundchecks }); } catch { liste = []; }
  vetCache = { schluessel, liste };
  return liste;
}

function talentStand(logs, heute = new Date()) {
  const liste = TA.aeste(DR.dropsBis(heute));
  const haben = TA.besitz(logs, liste);
  const w = TA.titelDazu(TA.wirkungen(haben, liste), veteranenFuer(logs, heute));
  const pk = PK.punkte(logs, heute, w, { aufnaeher: aufnaeherFuerPunkte(logs, heute) });
  return { liste, haben, w, pk, frei: PK.verfuegbar(pk.gesamt, haben) };
}
const astName = (a, sp) => DR.lokal(a.name, sp);

function renderTalenteMerch(logs) {
  const box = $('merch-talente');
  if (!box) return;
  const ts = talentStand(logs), sp = sprache();
  const titel = ts.w.titel.map(n => DR.lokal(n, sp));
  const meister = TA.meister(ts.haben).filter(m => m.fertig).map(m => DR.lokal(m.titel, sp));
  box.innerHTML = `<div class="card talente">
    <div class="tal-zeile"><span class="tal-punkte"><b>${ts.frei}</b> ${escHtml(t('tal.frei'))}</span>
      <span class="fine">${escHtml(t('tal.verdient', { n: ts.pk.gesamt }))}</span></div>
    <ul>${TA.stufen(ts.haben, ts.liste).map(s => `<li><span>${escHtml(astName(s, sp))}</span><span>${s.frei}/${s.gesamt}</span></li>`).join('')}</ul>
    ${titel.length ? `<p class="fine">${escHtml(t('tal.titelZeile', { liste: titel.join(' · ') }))}</p>` : ''}
    ${meister.length ? `<p class="fine">${escHtml(t('tal.meister', { liste: meister.join(' · ') }))}</p>` : ''}
    <div class="actions"><button class="btn small" id="tal-alle">${escHtml(t('tal.alle'))}</button></div>
  </div>`;
  $('tal-alle').onclick = zeigeTalente;
}

function zeigeTalente() {
  show('talente');
  renderTalente();
}

let talFrisch = null;   // der gerade gekaufte Knoten, kurz hervorgehoben
function renderTalente() {
  const box = $('talente-body');
  if (!box) return;
  const logs = alleLogs.length ? alleLogs : geladeneLogs();
  box.innerHTML = TV.talenteHtml(talentStand(logs), { t, lokal: DR.lokal, datum: datumLang, esc: escHtml, sp: sprache(), frisch: talFrisch, titelWahl: titelWahl() });
  box.querySelectorAll('[data-talent]').forEach(b => { b.onclick = () => kaufeTalent(b.dataset.talent); });
  box.querySelectorAll('[data-titel]').forEach(sel => { sel.onchange = () => setzeTitel(sel.value); });
}

async function commitTalent(log) {
  let path = `${S.LOG_DIR}/${log.date}-talent-${log.knoten}.json`;
  let n = 2;
  while (await S.readFile(path)) path = `${S.LOG_DIR}/${log.date}-talent-${log.knoten}-${n++}.json`;
  await S.writeFile(path, log, `Talent ${log.knoten} am ${log.date}`);
  return path;
}

async function kaufeTalent(id) {
  const logs = alleLogs.length ? alleLogs : geladeneLogs();
  const ts = talentStand(logs);
  if (TA.sperre(id, ts.haben, ts.liste, ts.frei)) { renderTalente(); return; }   // inzwischen nicht mehr frei
  const log = TA.eintrag(id, P.ymd(new Date()));
  alleLogs = logs.concat([log]);
  S.cacheLogs(alleLogs);
  talFrisch = id;
  setTimeout(() => { talFrisch = null; renderTalente(); }, 1800);
  renderTalente();
  try { await commit(log); banner(t('tal.erledigt'), 'ok', 2500); }
  catch { S.queue(log); banner(t('msg.keinNetz'), '', 5000); }
}

/* ---------- Akku (akku.js): ein Versteck fuer muede Tage, nur auf Heute ----------
   Nichts wird gespeichert. Nie in einer Einheit; bei "Bewegung reduzieren" steht er sofort voll da. */
let akkuPuffer = '', akkuTipps = [], akkuAn = null;
function zeigeAkku() {
  const home = $('view-home');
  if (akkuAn || session || !home || home.hidden) return;
  const reduziert = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const o = document.createElement('div');
  o.className = 'akku';
  o.setAttribute('role', 'status');
  o.innerHTML = `<div class="akbat" data-s="rot"><i style="width:${AK.START}%"></i><span class="akpol"></span></div>
    <b class="akpz">${AK.START} %</b><span class="roadie jubel" aria-hidden="true"></span>
    <p class="aksatz">${escHtml(t('akku.start'))}</p>`;
  document.body.append(o);
  const bat = o.querySelector('.akbat'), fuell = bat.querySelector('i'), pz = o.querySelector('.akpz'), satz = o.querySelector('.aksatz');
  const timer = [];
  const zu = () => { timer.forEach(clearTimeout); o.remove(); akkuAn = null; document.removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') zu(); };
  akkuAn = zu;
  document.addEventListener('keydown', esc);
  o.addEventListener('click', zu);
  const setze = p => { fuell.style.width = `${p}%`; pz.textContent = `${p} %`; bat.dataset.s = AK.stufe(p); };
  const fertig = () => {
    setze(AK.ZIEL);
    satz.textContent = t(`akku.s.${AK.satzNr()}`);
    timer.push(setTimeout(() => o.classList.add('weg'), 3800), setTimeout(zu, 4500));
  };
  if (reduziert) { fertig(); return; }
  let p = AK.START;
  const lade = () => {
    p = AK.schritt(p);
    setze(p);
    if (p === 40) satz.textContent = t('akku.mitte');
    if (p < AK.ZIEL) timer.push(setTimeout(lade, 90)); else fertig();
  };
  timer.push(setTimeout(lade, 700));
}
document.addEventListener('keydown', e => {
  const z = e.target;
  if (z && (z.tagName === 'INPUT' || z.tagName === 'TEXTAREA' || z.tagName === 'SELECT' || z.isContentEditable)) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  akkuPuffer = AK.puffer(akkuPuffer, e.key);
  if (AK.getippt(akkuPuffer)) { akkuPuffer = ''; zeigeAkku(); }
});
document.addEventListener('click', e => {
  if (!e.target.closest || !e.target.closest('#view-home .logo')) return;
  const r = AK.tipps(akkuTipps, Date.now());
  akkuTipps = r.zeiten;
  if (r.ausgeloest) zeigeAkku();
});

/* ---------- Adventskalender (advent.js): vom 1.12. bis Silvester auf Heute ----------
   Erledigt wird von selbst, sobald der Log die Mission zeigt; hier wird nur gezeichnet.
   Aufgemacht merkt sich das Geraet (AD.auf), sonst nichts. */
let adventSel = null;
function renderAdventKarte() {
  const box = $('advent-karte');
  if (!box) return;
  const st = AD.stand(geladeneLogs(), new Date());
  if (!st.tag) { box.innerHTML = ''; return; }
  const aufgemacht = new Set(AD.auf(st.jahr));
  const tuer = n => st.tueren[n - 1];
  const tuerHtml = n => {
    const d = tuer(n);
    const offen = !!d.erledigt || aufgemacht.has(n);
    const zustand = d.erledigt ? 'done' : offen ? 'open' : d.bereit ? 'ready' : 'zu';
    const label = `${t('adv.tuer', { n })}${d.fund ? ` (${t('adv.fundKurz')})` : ''}, ${d.erledigt ? t('adv.erledigtAm', { datum: datumLang(d.erledigt) }) : d.bereit ? t('adv.bereit') : t('adv.zu')}`;
    return `<button type="button" class="adv-tuer${d.heute ? ' heute' : ''}${n === AD.TUEREN ? ' gross' : ''}" data-n="${n}" data-state="${zustand}"${d.bereit ? '' : ' disabled'}${adventSel === n ? ' aria-pressed="true"' : ''} aria-label="${escHtml(label)}">
      <span class="adv-n">${n}</span>${d.fund ? '<span class="adv-fund" aria-hidden="true">◆</span>' : ''}${offen ? `<span class="adv-pix" style="--i:${n - 1}" aria-hidden="true"></span>` : d.bereit ? `<span class="adv-hint">${escHtml(d.heute ? t('adv.heute') : '')}</span>` : ''}${d.erledigt ? '<span class="adv-stempel" aria-hidden="true">✓</span>' : ''}
    </button>`;
  };
  const sel = adventSel && tuer(adventSel) && tuer(adventSel).bereit ? tuer(adventSel) : null;
  const buehne = sel ? `<div class="adv-buehne">
      <span class="adv-pix gross" style="--i:${sel.n - 1}" aria-hidden="true"></span>
      <div><b>${escHtml(t('adv.tuer', { n: sel.n }))}</b>
        <p>${escHtml(t(`adv.m.${sel.n}`))}</p>
        <p class="fine">${escHtml(sel.erledigt ? t('adv.erledigtAm', { datum: datumLang(sel.erledigt) }) : t('adv.offen'))}${sel.fund ? ` · ${escHtml(t('adv.fund'))}` : ''}</p>
        <button type="button" class="btn ghost small" data-adv-zu>${escHtml(t('adv.schliessen'))}</button></div>
    </div>` : '';
  box.innerHTML = `<div class="card advent">
    <span class="kicker">${escHtml(t('adv.titel'))}</span>
    <p class="rack-zahl">${escHtml(t('adv.stand', { n: st.erledigt }))}</p>
    ${buehne}
    <div class="adv-raster">${AD.reihenfolge(st.jahr).map(tuerHtml).join('')}</div>
    <p class="fine">${escHtml(t('adv.fine'))} ${escHtml(t('adv.fundHinweis'))}</p>
  </div>`;
  box.querySelectorAll('.adv-tuer').forEach(b => {
    b.onclick = () => {
      const n = +b.dataset.n;
      AD.setzeAuf(st.jahr, n);
      adventSel = adventSel === n ? null : n;
      renderAdventKarte();
    };
  });
  const zu = box.querySelector('[data-adv-zu]');
  if (zu) zu.onclick = () => { adventSel = null; renderAdventKarte(); };
}

/** Die Karte des neuen Drops auf Heute: bis "Gesehen" oder "Zum Gurt" gedrueckt wurde, gemerkt pro Geraet. */
function renderDropKarte() {
  const box = $('drop-karte');
  if (!box) return;
  const drop = DR.aktuellerDrop(new Date());
  if (!drop || DR.gesehen() === drop.id) { box.innerHTML = ''; return; }
  const sp = sprache();
  box.innerHTML = `<div class="card drop-neu">
    <span class="kicker">${escHtml(t('drop.neu'))}</span>
    <h3>${escHtml(DR.lokal(drop.titel, sp))}</h3>
    <p class="lead">${escHtml(DR.lokal(drop.text, sp))}</p>
    <div class="actions">
      <button class="btn small" data-drop="gurt">${escHtml(t('drop.zumGurt'))}</button>
      <button class="btn ghost small" data-drop="gesehen">${escHtml(t('drop.gesehen'))}</button>
    </div>
  </div>`;
  box.querySelectorAll('[data-drop]').forEach(b => {
    b.onclick = () => {
      DR.setzeGesehen(drop.id);
      renderDropKarte();
      if (b.dataset.drop === 'gurt') zeigeMerch('home');
    };
  });
}

function patchHtml(a) {
  return `<div class="patch k-${a.kategorie}${a.verdient ? '' : ' offen'}" title="${escHtml(patchBedingung(a))}">
    ${pixHtml(a)}
    <div class="pt">
      <b>${escHtml(patchName(a))}</b>
      <span>${escHtml(a.verdient ? t('merch.verdient', { datum: datumLang(a.verdient) }) : patchBedingung(a))}</span>
    </div>
  </div>`;
}

const mobilityName = id => (MOBILITY.find(m => m.id === id) || {}).name || id;

/** Die Setlist des Abends: gespielt ist durchgestrichen, wie auf dem Zettel am Monitor. */
function setlistZettel(log) {
  const fin = session && session.fin;
  const zugabe = fin ? `<li class="zugabe${log.zugabe ? ' gespielt' : ''}">
      <span class="song">${escHtml(t('done.zugabe'))}: ${escHtml(fin.name)}</span></li>` : '';
  return `<div class="zettel">
    <div class="z-kopf">${escHtml(t('done.setlist'))} · ${escHtml(datumKurz(log.date))}${log.ort ? ` · ${escHtml(log.ort)}` : ''}</div>
    <ol>${log.lifts.map(e => {
      const name = (config.lifts[e.lift] || {}).name || e.lift;
      return `<li class="${e.success ? 'gespielt' : 'offen'}">
        <span class="song">${escHtml(name)}</span>
        <span class="z-w">${e.sets}×${e.target} · ${P.fmtWeight(e.weight)}</span>
        ${e.success ? '' : `<span class="z-nochmal">${escHtml(t('done.nochmal'))}</span>`}
      </li>`;
    }).join('')}${HL.bereinige(log.hilfs).map(h => `<li class="gespielt hilfs">
        <span class="song">${escHtml(t(`hilfs.${h.id}`))}</span>
        <span class="z-w">${escHtml(t('hilfs.zettel'))} · ${escHtml(HL.repsText(h.reps))}</span>
      </li>`).join('')}${log.mobility ? `<li class="gespielt hilfs">
        <span class="song">${escHtml(t('mob.gemacht'))}</span>
        <span class="z-w">${escHtml(mobilityName(log.mobility))}</span>
      </li>` : ''}${zugabe}</ol>
  </div>`;
}

/**
 * Was diese Einheit an Aufnaehern gebracht hat, auf dem Geschafft-Screen.
 *
 * Erst nach dem Speichern, mit frisch geladenen Logs. Ein veralteter
 * Zwischenspeicher wuerde laengst verdiente Aufnaeher ein zweites Mal
 * feiern — deshalb gilt er nur, wenn er jeden Tag der bisherigen
 * Historie kennt. Sonst bleibt der Platz leer: lieber ein Aufnaeher zu
 * spaet im Merch als ein falscher Jubel.
 */
async function zeigeNeueAufnaeher(log, historie) {
  let info = null;
  try { info = await neueAufnaeherZeigen(log, historie); } catch { /* dann eben ohne */ }
  ansagen(log, info);
}

/** Zeigt neue Aufnaeher und gibt fuer den Ansager zurueck, was neu ist — oder null. */
async function neueAufnaeherZeigen(log, historie) {
  const box = $('done-aufnaeher');
  if (!box || !config) return null;
  let logs;
  try { logs = await S.readAllLogs(); alleLogs = logs; S.cacheLogs(logs); }
  catch { logs = (S.cachedLogs() || {}).logs || []; }
  const gleich = l => l.date === log.date && (l.type || 'strength') === (log.type || 'strength') &&
    (l.finished || '') === (log.finished || '');
  const vorher = logs.filter(l => !gleich(l));
  const tage = new Set(vorher.map(l => l.date));
  if (!historie.every(h => tage.has(h.date))) return null;
  const nachher = vorher.concat([log]);
  const neu = M.neueAufnaeher(vorher, nachher, config, waageFuerMerch(), new Date(),
    { fahrten: radFuerMerch(vorher), planFuer: planFuerDatum, soundchecks, zusammen });
  // Rang und Wochenregler: vorher gegen nachher, aus denselben Logs
  const rVor = M.rang(vorher, radFuerMerch(vorher)), rNach = M.rang(nachher, radFuerMerch(nachher));
  const vVor = M.verstaerker(vorher, config, new Date(), historie, { fahrten: radFuerMerch(vorher) });
  const vNach = M.verstaerker(nachher, config, new Date(), state.history || [], { fahrten: radFuerMerch(nachher) });
  // Endgegner: vorher stand er noch, jetzt liegt er am Boden
  const monat = log.date.slice(0, 7);
  const bosse = M.neueBosse(vorher, nachher, config, monat,
    { fahrtenVorher: radFuerMerch(vorher), fahrtenNachher: radFuerMerch(nachher) });
  const info = { neu, rang: rNach.stufe > rVor.stufe ? rNach.id : null,
    kursBoss: bosse.kursBoss ? t('kb.name') : null,
    tour: bosse.tour ? bossName(monat) : null,
    elf: !!(vNach && vNach.stufe === 11 && !(vVor && vVor.stufe === 11)) };
  // Neue Gitarren aus denselben Logs; sie koennen auch ohne neuen Aufnaeher kommen.
  const gneu = GT.neueGitarren(vorher, nachher, radFuerMerch(vorher));
  info.gitarre = gneu.map(g => g.id);
  // Die Siegkarte bleibt auf dem Abschluss-Bildschirm stehen, auch ohne neuen
  // Aufnaeher und auch bei ausgeschalteter Ansage.
  const siege = [];
  if (bosse.tour) {
    const m = M.monatsTour(nachher, config, monat, { fahrten: radFuerMerch(nachher) });
    siege.push(siegKarteHtml({ boss: bossName(monat), kurs: false, datum: m.besiegtAm,
      ziele: m.ziele.map(z => ({ name: t(`mt.z.${z.id}`), wert: `${Math.min(z.ist, z.soll)}/${z.soll}` })) }));
  }
  if (bosse.kursBoss) {
    const k = M.kursBoss(nachher);
    siege.push(siegKarteHtml({ boss: t('kb.name'), kurs: true, datum: k.besiegtAm,
      ziele: k.ziele.map(z => ({ name: t(`ku.check.${z.id}`), wert: datumKurz(z.am) })) }));
  }
  if ((!neu.length && !gneu.length && !siege.length) || !box.isConnected) return info;
  box.innerHTML = `${siege.join('')}${gneu.length ? `<div class="aufnaeher-neu gitarre-neu">
      <span class="kicker">${escHtml(tn('done.neueGitarre', gneu.length))}</span>
      <div class="rack rack-neu">${gneu.map(g => gitarreHtml(g, { zeile: t(`merch.gt.${g.id}`) })).join('')}</div>
    </div>` : ''}${neu.length ? `<div class="aufnaeher-neu">
    <span class="kicker">${escHtml(t('done.neuerAufnaeher'))}</span>
    <div class="patches">${neu.map(patchHtml).join('')}</div>
  </div>` : ''}`;
  renderAmp();
  return info;
}

/* ============================ Ansager und Feuer ============================
   Hoechstens eine Ansage je Einheit (ansager.js entscheidet), bei den
   goldenen dazu ein kurzer Feuerstoss am unteren Rand (feuer.js). Bei
   "Bewegung reduzieren" kein Feuer und die Ansage ohne Sprung.          */
let letzteErfolge = [];
let ansagerTimer = null, stoss = null, stossTimer = null, glut = null;

function ansagen(log, info) {
  if (!ANS.istAn() || !config || !$('view-done') || $('view-done').hidden) return;
  const kraft = (log.type || 'strength') === 'strength' && Array.isArray(log.lifts);
  const wins = kraft ? letzteErfolge : [];
  const ref = wins.find(w => w.art === 'referenz'), rund = wins.find(w => w.art === 'rund');
  // Quest des Monats heute erfuellt und noch nicht angesagt (pro Geraet gemerkt, damit eine zweite Einheit nichts doppelt feiert)
  let quest = null;
  try {
    const q = DR.questsErledigtAm(geladeneLogs(), log.date, new Date(), undefined, talentStand(geladeneLogs()).w).find(x => !DR.questAngesagt(x.id));
    if (q) { quest = DR.lokal(q.name, sprache()); DR.setzeQuestAngesagt(q.id); }
  } catch { /* dann eben ohne */ }
  zeigeAnsage(ANS.ansage({
    quest,
    rang: info && info.rang ? t(`merch.r.${info.rang}`) : null,
    tour: info && info.tour,
    kursBoss: info && info.kursBoss,
    gitarre: info && info.gitarre && info.gitarre.length ? t(`merch.g.${info.gitarre[0]}`) : null,
    aufnaeher: info ? info.neu.map(patchName) : [],
    referenz: ref ? { name: liftName(ref.lift), kg: ref.kg } : null,
    rund: rund ? { name: liftName(rund.lift), kg: rund.kg } : null,
    elf: !!(info && info.elf),
    sauber: kraft && log.lifts.length > 0 && log.lifts.every(e => e.success)
  }));
}

function zeigeAnsage(a) {
  const el = $('ansager');
  if (!a || !el) return;
  el.className = `ansager ${a.art}${a.lang ? ' lang' : ''}`;
  el.innerHTML = `<span class="ruf">${escHtml(a.ruf)}</span><small>${escHtml(a.unter)}</small>`;
  el.hidden = false;
  void el.offsetWidth;
  el.classList.add('los');
  clearTimeout(ansagerTimer);
  ansagerTimer = setTimeout(() => { el.hidden = true; }, a.lang ? 4200 : 2200);
  if (a.art === 'gold') feuerstoss();
}

function feuerstoss(ms = 1800) {
  const c = $('feuerstoss');
  if (!c || F.ruhig()) return;
  c.hidden = false;
  if (!stoss) stoss = F.feuer(c, { breite: 200, hoehe: 60, kuehlung: 2 });
  stoss.start();
  clearTimeout(stossTimer);
  stossTimer = setTimeout(() => { stoss.stop(); setTimeout(() => { if (!stoss.an) c.hidden = true; }, 2500); }, ms);
}

/** Klein hinter dem Tageswort SCHWER. Beim Neuzeichnen brennt das alte aus. */
function plakatGlut() {
  if (glut) glut.stop();
  glut = null;
  const c = document.querySelector('#today .tageswort .glut');
  if (!c) return;
  glut = F.feuer(c, { breite: 90, hoehe: 34, kuehlung: 3 });
  glut.start();
}

/* ============================ Wochen-Soundcheck ============================
   Sonntags, montags, dienstags: einmal auf die Woche schauen, festhalten,
   was lief und was hakt, drei Vorsaetze. Eine Datei je Woche im Datenrepo
   (soundcheck.js); die Vorsaetze stehen danach im Wochenkopf.           */
const kwNr = key => Number(String(key).slice(6));
const ersterTag = () => ersteEinheit(geladeneLogs()) || ersteEinheit((state && state.history) || []);
const scFaellig = () => SC.faellig(new Date(), soundchecks, { ab: ersterTag() });

/** Liste der Wochen aus dem Repo (eine Anfrage), dazu die Vorsaetze der juengsten. */
async function ladeSoundchecks() {
  try {
    const liste = (await S.listeOrdner(SC.ORDNER)).map(f => SC.ausPfad(f.path)).filter(Boolean).sort();
    soundchecks = liste;
    S.cache({ soundchecks });
    const jetzt = SC.wochenKey(new Date());
    const juengste = [jetzt, SC.vorige(jetzt)].find(k => liste.includes(k)) || null;
    if (juengste && !(scVorsaetze && scVorsaetze.woche === juengste)) {
      const f = await S.readFile(SC.pfad(juengste));
      const v = f && f.data && Array.isArray(f.data.vorsaetze) ? f.data.vorsaetze.filter(x => typeof x === 'string') : [];
      scVorsaetze = { woche: juengste, vorsaetze: v.slice(0, SC.VORSAETZE) };
      S.cache({ scVorsaetze });
    }
    renderAmp();
  } catch (e) { console.warn('Soundchecks:', e.message); }
}

/** Die Vorsaetze als Setlist auf Papier: nummeriert, mit Edding. */
const papierSetlist = (kopf, vorsaetze, klasse = '') => `<div class="scsetlist${klasse}">
    <p class="scsetkopf">${escHtml(kopf)}</p>
    <ol>${vorsaetze.map(x => `<li>${escHtml(x)}</li>`).join('')}</ol></div>`;

/** Faellig: ein Knopf im Wochenkopf. Sonst die Vorsaetze dieser Woche. */
function soundcheckZeile() {
  const key = scFaellig();
  if (key) return `<button type="button" class="sc-faellig" id="go-soundcheck" data-woche="${escHtml(key)}">${escHtml(t('sc.faellig', { kw: kwNr(key) }))} →</button>`;
  const jetzt = SC.wochenKey(new Date());
  const v = scVorsaetze && [jetzt, SC.vorige(jetzt)].includes(scVorsaetze.woche) ? scVorsaetze.vorsaetze : [];
  if (!v.length) return '';
  return `<div class="sc-vorsaetze">${papierSetlist(t('sc.vorsaetzeKopf'), v, ' klein')}</div>`;
}
function bindeSoundcheck() {
  const b = $('go-soundcheck');
  if (b) b.onclick = () => zeigeSoundcheck(b.dataset.woche);
  const s = $('go-sichern');
  if (s) s.onclick = sichere;
}

/** Leuchten fuer die Serie: so viele Wochen, wie das Pult Massstab nimmt. */
const serienLeds = n => `<span class="scleds" aria-hidden="true">${Array.from({ length: SC.PEGEL_WOCHEN },
  (_, i) => `<i${i < n ? ' class="an"' : ''}></i>`).join('')}</span>`;

function zeigeSoundcheck(key) {
  if (!config || !SC.istKey(key)) return;
  const logs = geladeneLogs();
  const rad = radFuerMerch(logs);
  const z = ST.wochenRueckschau(logs, rad, SC.montagVon(key));
  // Die Wochen davor: der Massstab fuer die Fader
  const davor = [];
  for (let k = SC.vorige(key), i = 0; i < SC.PEGEL_WOCHEN; i++, k = SC.vorige(k)) davor.push(ST.wochenRueckschau(logs, rad, SC.montagVon(k)));
  const kanal = (k, v, p) => `<div class="scch"><b>${escHtml(v)}</b>
    <div class="sctrack" aria-hidden="true"><i class="sckn" style="--p:${p}"></i></div>
    <span>${escHtml(t(`sc.z.${k}`))}</span></div>`;
  const zug = k => kanal(k, z[k].toLocaleString(locale(), { maximumFractionDigits: 1 }), SC.pegel(z[k], davor.map(w => w[k])));
  const n = SC.serie(soundchecks, new Date());
  const feld = (id, ton, ph) => `<label class="sc-feld sc-case ${ton}"><span class="gaffa">${escHtml(t(`sc.${id}`))}</span>
      <textarea id="sc-${id}" rows="3" maxlength="${SC.TEXT_MAX}" placeholder="${escHtml(t(ph))}"></textarea></label>`;
  $('sc-body').innerHTML = `
    <p class="kicker">${escHtml(t('sc.kopf', { kw: kwNr(key), von: datumKurz(z.montag), bis: datumKurz(z.bis) }))}</p>
    <p class="lead">${escHtml(t('sc.lead'))}</p>
    <div class="scmixer">
      ${zug('einheiten')}${zug('jams')}${zug('mobility')}
      ${z.fahrten ? zug('fahrten') + zug('km') : ''}
      ${zug('tonnen')}
      ${z.saetze.gesamt ? kanal('saetze', `${z.saetze.sauber}/${z.saetze.gesamt}`, Math.round(z.saetze.sauber / z.saetze.gesamt * 100) / 100) : ''}
    </div>
    ${n ? `<p class="serie">${serienLeds(n)}${escHtml(tn('sc.serie', n))}</p>` : ''}
    ${feld('lief', 'gut', 'sc.lief.ph')}
    ${feld('hakt', 'hakt', 'sc.hakt.ph')}
    <div class="scsetlist">
      <p class="scsetkopf">${escHtml(t('sc.setlistKopf', { kw: kwNr(SC.naechste(key)) }))}</p>
      <fieldset class="sc-feld"><legend>${escHtml(t('sc.vorsaetze'))}</legend>
        <ol>${Array.from({ length: SC.VORSAETZE }, (_, i) => `<li><input type="text" class="sc-vorsatz" maxlength="${SC.VORSATZ_MAX}"
          aria-label="${escHtml(t('sc.vorsatz.ph', { n: i + 1 }))}" placeholder="${escHtml(t('sc.vorsatz.ph', { n: i + 1 }))}"></li>`).join('')}</ol>
      </fieldset>
    </div>
    <button class="btn" id="sc-speichern">${escHtml(t('sc.abschliessen'))}</button>
    <p class="fine">${escHtml(t('sc.fine'))}</p>`;
  $('sc-speichern').onclick = () => speichereSoundcheck(key);
  show('soundcheck');
}

/* ---------- Zusammen trainieren ---------- */

/**
 * Die Verabredungen aus dem Datenrepo. Eine Anfrage fuer die Pfade; gelesen
 * werden nur Dateien, die noch nicht bestaetigt im Zwischenspeicher stehen —
 * bestaetigt aendert sich nie wieder.
 */
async function ladeZusammen() {
  try {
    const dateien = (await S.listeOrdner(ZU.ORDNER)).filter(f => ZU.istPfad(f.path));
    const bekannt = new Map(zusammen.map(e => [ZU.pfad(e.datum, e.id), e]));
    const liste = [];
    for (const f of dateien) {
      let e = bekannt.get(f.path);
      if (!e || !e.bestaetigt) {
        const d = await S.readFile(f.path);
        e = d ? ZU.ausDatei(d.data) : null;
      }
      if (e) liste.push(e);
    }
    zusammen = liste.sort((a, b) => a.datum.localeCompare(b.datum));
    S.cache({ zusammen });
    if (session) renderZusammen();
  } catch { /* offline: der Zwischenspeicher bleibt, wie er ist */ }
}

async function commitZusammen(eintrag) {
  const daten = ZU.ausDatei(eintrag);
  if (!daten) return null;
  const path = ZU.pfad(daten.datum, daten.id);
  const cur = await S.readFile(path);
  await S.writeFile(path, daten, `Zusammen ${daten.datum}`, cur ? cur.sha : undefined);
  return path;
}

/** Eintrag im Speicher und Zwischenspeicher fuehren; geschrieben wird danach, offline spaeter. */
async function speichereZusammen(e, meldung) {
  zusammen = zusammen.filter(x => !(x.id === e.id && x.datum === e.datum)).concat([e])
    .sort((a, b) => a.datum.localeCompare(b.datum));
  S.cache({ zusammen });
  if (session) renderZusammen();
  try { await commitZusammen(e); if (meldung) banner(meldung, 'ok'); }
  catch { S.queue({ type: 'zusammen', ...e }); banner(t('msg.keinNetz'), '', 6000); }
}

/* ----- Handschlag per Code (zusammen.js): ein Schritt je Person, ohne Link ----- */

async function eincheckenZusammen(name) {
  const e = ZU.alsEinlader({ datum: session.date, mit: name });
  if (e) await speichereZusammen(e, t('zu.gespeichert', { name: e.mit }));
}

/** Die zweite Person: Code und Name eingegeben, damit ist die eigene Seite bestaetigt. */
async function codeEingegeben(codeText, name) {
  const code = ZU.bereinigeCode(codeText);
  if (!code) { banner(t('zu.codeFalsch'), 'err', 4000); return false; }
  if (!name) { banner(t('zu.nameFehltAndere'), 'err', 4000); return false; }
  const e = ZU.alsGast({ datum: session.date, mit: name, code });
  if (!e) return false;
  await speichereZusammen(e, t('zu.link.bestaetigt', { name: e.mit }));
  return true;
}

/*  Alte Links (vor dem Code) gelten weiter: Ein Link mit Einladung im Fragment wird vor allem anderen gemerkt und aus
    der Adresszeile genommen, damit er beim Einrichten und bei einem Neuladen nicht verloren geht und nicht zweimal
    verarbeitet wird. Verarbeitet wird er erst, wenn die App steht (pruefeEinladung). Neue Links gibt es nicht mehr. */
function merkeEinladung() {
  if (!/zusammen=/.test(location.hash)) return;
  try { localStorage.setItem(OFFEN_KEY, location.hash.slice(0, ZU.LINK_MAX)); } catch { /* ohne Speicher: dann eben nicht */ }
  try { history.replaceState(null, '', location.pathname + location.search); } catch { /* egal */ }
}

async function pruefeEinladung() {
  let roh = null;
  try { roh = localStorage.getItem(OFFEN_KEY); localStorage.removeItem(OFFEN_KEY); } catch { /* egal */ }
  if (roh) await verarbeiteEinladung(roh);
}

/**
 * Eine alte Einladung oder Antwort aus einem Link. Eine Einladung wird nie ungefragt angenommen; die Antwort auf die
 * eigene Einladung schon, sie aendert nur die eigene Datei. Gibt zurueck, ob es danach in Ordnung ist.
 */
async function verarbeiteEinladung(text) {
  const e = ZU.lies(text);
  const p = ZU.pruefe(e, zusammen);
  const name = (e && e.von) || t('zu.partnerOhneName');
  switch (p.art) {
    case 'ungueltig': banner(t('zu.link.ungueltig'), 'err', 5000); return false;
    case 'eigene': banner(t('zu.link.eigene'), 'err', 5000); return false;
    case 'unbekannt': banner(t('zu.link.unbekannt'), 'err', 6000); return false;
    case 'falsch': banner(t('zu.link.falsch'), 'err', 6000); return false;
    case 'schon': banner(t('zu.link.schon', { name }), '', 4000); return true;
  }
  // confirm zeigt den Namen als Text; ein Name aus einem Link kann kein HTML einschleusen.
  if (e.schritt === 1 && !confirm(t('zu.link.frage', { name }))) return false;
  const neu = ZU.uebernehme(e, zusammen, P.ymd(new Date()));
  if (!neu) return false;
  await speichereZusammen(neu, t(e.schritt === 1 ? 'zu.link.angenommen' : 'zu.link.bestaetigt', { name: neu.mit || name }));
  return true;
}

/** Eine Verabredung von heute als Zeile; ist sie noch nicht bestaetigt, mit dem Code und dem Knopf darunter. */
function zusammenKarte(e) {
  const name = e.mit || t('zu.partnerOhneName');
  const aktion = e.bestaetigt ? '' : `<details class="info" open><summary>${escHtml(t('zu.handschlagTitel', { name }))}</summary><div class="body">
      ${e.code
        ? `<p class="zu-code" role="img" aria-label="${escHtml(t('zu.codeLabel'))} ${escHtml(e.code.split('').join(' '))}">${escHtml(e.code)}</p>
           <p>${escHtml(t('zu.codeHinweis', { name }))}</p>`
        : `<p>${escHtml(t('zu.altHinweis', { name }))}</p>`}
      <button type="button" class="btn zu-bestaetigen">${escHtml(e.code ? t('zu.hatEingegeben', { name: name.toUpperCase() }) : t('zu.bestaetigen'))}</button></div></details>`;
  return `<div data-zid="${escHtml(e.id)}"><p class="zu-heute"><b>${escHtml(t('zu.heute'))}</b>
    ${escHtml(name)} · ${escHtml(t(e.bestaetigt ? 'zu.bestaetigtMarke' : 'zu.offen'))}</p>${aktion}</div>`;
}

/** Die Zeile "Zu zweit trainieren" unter der Ansage: einchecken (Code zeigen) oder einen Code eingeben, danach die Karte mit dem Stand. */
function renderZusammen() {
  const box = $('session-zusammen');
  if (!box || !session) return;
  const heute = ZU.einzigartig(ZU.amTag(zusammen, session.date));
  if (heute.length) {
    box.innerHTML = heute.map(zusammenKarte).join('');
    box.querySelectorAll('[data-zid]').forEach(k => {
      const e = heute.find(x => x.id === k.dataset.zid);
      const knopf = k.querySelector('.zu-bestaetigen');
      if (knopf) knopf.onclick = () => {
        const neu = ZU.bestaetige(e);
        if (neu) speichereZusammen(neu, t('zu.link.bestaetigt', { name: e.mit || t('zu.partnerOhneName') }));
      };
    });
    return;
  }
  const letzte = ZU.zuletztMit(zusammen);
  box.innerHTML = `<details class="info"><summary>${escHtml(t('zu.titel'))}</summary>
    <div class="body">
      <p>${escHtml(t('zu.hinweis'))}</p>
      ${letzte.length ? `<div class="chips">${letzte.map(n =>
        `<button type="button" data-name="${escHtml(n)}">${escHtml(n)}</button>`).join('')}</div>` : ''}
      <label class="feld"><span>${escHtml(t('zu.mitWem'))}</span>
        <input id="zu-name" type="text" maxlength="${ZU.NAME_MAX}" autocomplete="off"></label>
      <button type="button" id="zu-los" class="btn">${escHtml(t('zu.einchecken'))}</button>
      <p class="zu-oder">${escHtml(t('zu.codeKopf'))}</p>
      <label class="feld"><span>${escHtml(t('zu.codeFeld'))}</span>
        <input id="zu-code" type="text" inputmode="numeric" pattern="[0-9 ]*" maxlength="7" autocomplete="off"
          placeholder="${escHtml(t('zu.codePh'))}"></label>
      <label class="feld"><span>${escHtml(t('zu.andereName'))}</span>
        <input id="zu-andere" type="text" maxlength="${ZU.NAME_MAX}" autocomplete="off"></label>
      <button type="button" id="zu-code-los" class="btn">${escHtml(t('zu.codeEingeben'))}</button>
    </div></details>`;
  const feld = $('zu-name');
  box.querySelectorAll('.chips button').forEach(b => {
    b.onclick = () => { feld.value = b.dataset.name; feld.focus(); };
  });
  $('zu-los').onclick = () => {
    const name = ZU.bereinigeName(feld.value);
    if (!name) { banner(t('zu.nameFehlt'), 'err', 4000); feld.focus(); return; }
    eincheckenZusammen(name);
  };
  $('zu-code-los').onclick = () => codeEingegeben($('zu-code').value, ZU.bereinigeName($('zu-andere').value));
}

async function commitSoundcheck(eintrag) {
  const { type, ...daten } = eintrag;
  const path = SC.pfad(daten.woche);
  const cur = await S.readFile(path);
  await S.writeFile(path, daten, `Soundcheck ${daten.woche}`, cur ? cur.sha : undefined);
  return path;
}

async function speichereSoundcheck(key) {
  const eintrag = SC.bereinige({
    woche: key, lief: $('sc-lief').value, hakt: $('sc-hakt').value,
    vorsaetze: [...document.querySelectorAll('#sc-body .sc-vorsatz')].map(i => i.value)
  });
  if (!eintrag) return;
  $('sc-speichern').disabled = true;
  const vorher = soundchecks.slice();
  soundchecks = [...new Set(soundchecks.concat([key]))].sort();
  scVorsaetze = { woche: key, vorsaetze: eintrag.vorsaetze };
  S.cache({ soundchecks, scVorsaetze });
  try { await commitSoundcheck({ type: 'soundcheck', ...eintrag }); banner(t('sc.gespeichert', { kw: kwNr(key) }), 'ok'); }
  catch { S.queue({ type: 'soundcheck', ...eintrag }); banner(t('msg.keinNetz'), '', 6000); }
  const logs = geladeneLogs();
  const opts = soundchecks => ({ fahrten: radFuerMerch(logs), planFuer: planFuerDatum, soundchecks, zusammen });
  const alt = new Set(M.aufnaeher(logs, config, waageFuerMerch(), new Date(), opts(vorher)).filter(a => a.verdient).map(a => a.id));
  const neu = M.aufnaeher(logs, config, waageFuerMerch(), new Date(), opts(soundchecks)).filter(a => a.verdient && !alt.has(a.id));
  renderOrtKnopf();
  renderHome();
  show('home');
  if (neu.length && ANS.istAn()) zeigeAnsage(ANS.ansage({ aufnaeher: neu.map(patchName) }));
}

/** Fruehere Soundchecks in der Tour, erst beim Aufklappen geladen. */
function renderSoundcheckArchiv() {
  const box = $('hist-soundcheck');
  if (!box) return;
  if (!soundchecks.length) { box.innerHTML = ''; return; }
  box.innerHTML = `<details class="info sc-archiv"><summary>${escHtml(t('sc.archiv'))} · ${soundchecks.length}</summary>
    <div class="body" id="sc-archiv-body"><p class="fine">${escHtml(t('sc.laedt'))}</p></div></details>`;
  const det = box.querySelector('details');
  det.addEventListener('toggle', async () => {
    if (!det.open || det.dataset.geladen) return;
    det.dataset.geladen = '1';
    const keys = soundchecks.slice().reverse().slice(0, 26);
    const eintraege = await Promise.all(keys.map(k => S.readFile(SC.pfad(k)).then(f => f && f.data).catch(() => null)));
    const text = v => typeof v === 'string' ? v : '';
    $('sc-archiv-body').innerHTML = eintraege.map((e, i) => {
      if (!e) return '';
      const vors = Array.isArray(e.vorsaetze) ? e.vorsaetze.filter(x => typeof x === 'string' && x) : [];
      return `<article class="sc-eintrag sc-case">
      <h3 class="gaffa">${escHtml(t('sc.kw', { kw: kwNr(keys[i]) }))} · ${escHtml(keys[i].slice(0, 4))}</h3>
      ${text(e.lief) ? `<p><b>${escHtml(t('sc.lief'))}:</b> ${escHtml(text(e.lief))}</p>` : ''}
      ${text(e.hakt) ? `<p><b>${escHtml(t('sc.hakt'))}:</b> ${escHtml(text(e.hakt))}</p>` : ''}
      ${vors.length ? papierSetlist(t('sc.vorsaetzeKopf'), vors, ' klein') : ''}
      <p class="sc-stempel"><span class="scstamp">${escHtml(t('sc.stempel'))}</span></p>
    </article>`;
    }).join('') || `<p class="fine">${escHtml(t('sc.leer'))}</p>`;
  });
}

/* ============================ Daten: lokal, Sicherung, Umzug ============================
   Ohne Konto liegt alles im Browser (lokal.js); eine Sicherung als Datei
   nimmt den Stand mit (sicherung.js). Wer mit GitHub angefangen hat,
   zieht per Knopf aufs Geraet um — im Repo bleibt alles liegen.        */
const GESICHERT_KEY = 'setlist.gesichert';
const letzteSicherung = () => { try { return localStorage.getItem(GESICHERT_KEY); } catch { return null; } };

function renderDaten() {
  const box = $('daten-box');
  if (!box) return;
  const zuletzt = letzteSicherung();
  box.innerHTML = `<p class="fine" style="margin-top:0">${escHtml(S.istLokal() ? t('daten.lokal') : t('daten.github', { repo: `${S.getOwner()}/${S.getRepo()}` }))}
    ${escHtml(zuletzt ? t('daten.zuletzt', { datum: datumLang(zuletzt.slice(0, 10)) }) : t('daten.nie'))}</p>`;
  bereit = null;
  beschrifteSicherung();
  $('umzug').hidden = S.istLokal();
  $('logout').textContent = t(S.istLokal() ? 'daten.loeschen' : 'bs.logout');
}

/** Faellig: ein Knopf im Wochenkopf, wie beim Soundcheck. */
function sicherungZeile(logs) {
  const neueste = logs.reduce((m, l) => (l && l.date > m ? l.date : m), '');
  if (!SI.sicherungFaellig({ lokal: S.istLokal(), letzte: letzteSicherung(), neuesteEinheit: neueste || null })) return '';
  return `<button type="button" class="sc-faellig" id="go-sichern">${escHtml(t('daten.faellig'))} →</button>`;
}

// Fertige Datei, die auf einen zweiten Tipp wartet: das Sammeln dauerte
// laenger, als iOS den ersten fuers Teilen gelten laesst.
let bereit = null;

function beschrifteSicherung() {
  const knopf = $('sichern');
  if (!knopf) return;
  const teilt = AU.teilbar(AU.baueDatei('{}', SI.dateiname(new Date()), 'application/json'));
  const key = bereit ? 'daten.jetzt' : teilt ? 'daten.teilen' : 'daten.sichern';
  knopf.dataset.i18n = key;
  knopf.textContent = t(key);
  const hinweis = $('sichern-hinweis');
  hinweis.dataset.i18n = teilt ? 'daten.hinweisTeilen' : 'daten.hinweisLaden';
  hinweis.textContent = t(hinweis.dataset.i18n);
}

async function sichere() {
  const knopf = $('sichern');
  if (knopf) knopf.disabled = true;
  try {
    // Mit fertiger Datei darf bis zum Teilen kein await kommen.
    const zweiter = !!bereit;
    let fertig = bereit;
    bereit = null;
    if (!fertig) {
      banner(t('daten.sammle'), '', 0);
      const dateien = await S.alleDateien(SI.erlaubt);
      fertig = {
        datei: AU.baueDatei(JSON.stringify(SI.paket(dateien), null, 2), SI.dateiname(new Date()), 'application/json'),
        n: dateien.filter(f => SI.istLog(f.path)).length
      };
    }
    const wie = await AU.gibDatei(fertig.datei, { nochmal: !zweiter });
    if (wie === 'nochmal') {
      bereit = fertig;
      beschrifteSicherung();
      banner(t('daten.nochmal'), '', 8000);
      return;
    }
    if (wie === 'abgebrochen') {
      banner(t('daten.abgebrochen'), '', 3000);
      renderDaten();
      return;
    }
    try { localStorage.setItem(GESICHERT_KEY, new Date().toISOString()); } catch { /* egal */ }
    banner(t(wie === 'geteilt' ? 'daten.gesichert' : 'daten.geladen', { n: fertig.n }), 'ok', 5000);
    renderDaten();
    renderAmp();
  } catch (e) {
    banner(e.message, 'err', 8000);
  } finally {
    if (knopf) knopf.disabled = false;
  }
}

/** Den Zustand aus allen Einheiten neu ableiten und ablegen — nach Einlesen und Umzug. */
async function zustandAusLogs() {
  const c = await S.readFile('config.json');
  if (!c) return;
  const logs = await S.readAllLogs();
  const neu = P.deriveState(c.data, logs);
  const cur = await S.readFile('state.json');
  await S.writeFile('state.json', neu, `Neuberechnung aus ${logs.length} Einheiten`, cur ? cur.sha : null);
  alleLogs = logs;
  S.cacheLogs(logs);
}

async function liesSicherung(datei, ausSetup = false) {
  if (!datei) return;
  let json;
  try { json = JSON.parse(await datei.text()); }
  catch { banner(t('daten.kaputt'), 'err', 6000); return; }
  const g = SI.pruefe(json);
  if (!g.ok) { banner(t(`daten.fehler.${g.fehler}`), 'err', 8000); return; }
  if (ausSetup) { S.setzeModus('lokal'); S.dauerhaft(); }
  try {
    const hier = await S.alleDateien(SI.erlaubt);
    const z = SI.zusammenfuehren(hier, g.dateien);
    if (!z.schreiben.length && !z.ersetzbar.length) {
      banner(t('daten.nichtsNeu'), 'ok');
      if (ausSetup) { show('home'); load(); }
      return;
    }
    if (hier.length && z.schreiben.length && !confirm(t('daten.vorschau', { e: z.einheiten, s: z.soundchecks, g: z.gleich }))) return;
    const ersetzen = z.ersetzbar.filter(f => confirm(t('daten.ersetzen', { was: t(`daten.datei.${f.path}`) })));
    banner(t('daten.liest'), '', 0);
    for (const f of z.schreiben.concat(ersetzen)) {
      const cur = S.istLokal() ? null : await S.readFile(f.path);
      await S.writeFile(f.path, f.data, `Aus Sicherung: ${f.path}`, cur ? cur.sha : undefined);
    }
    await zustandAusLogs();
    banner(t('daten.eingelesen', { e: z.einheiten, s: z.soundchecks }), 'ok');
    show('home');
    load();
  } catch (e) {
    banner(e.message, 'err', 8000);
  }
}

async function umziehen() {
  if (S.istLokal()) return;
  if (!confirm(t('daten.umzugFrage', { repo: `${S.getOwner()}/${S.getRepo()}` }))) return;
  const knopf = $('umzug');
  knopf.disabled = true;
  banner(t('daten.umzugLaeuft'), '', 0);
  let dateien;
  try { dateien = await S.alleDateien(SI.erlaubt); }
  catch (e) { knopf.disabled = false; banner(e.message, 'err', 8000); return; }
  try {
    await S.lokalLeeren();
    S.setzeModus('lokal');
    // Ueber die Vereinigung, damit alte log/-Pfade sauber unter einheiten/ landen.
    for (const f of SI.zusammenfuehren([], dateien).schreiben) await S.writeFile(f.path, f.data);
    await zustandAusLogs();
    S.dauerhaft();
    S.clearToken();
    S.clearRepo();
    location.reload();
  } catch (e) {
    S.setzeModus('github');
    knopf.disabled = false;
    banner(e.message, 'err', 8000);
  }
}

$('lokal-start').onclick = () => {
  S.setzeModus('lokal');
  S.dauerhaft();
  show('home');
  load();
};
$('setup-einlesen-knopf').onclick = () => $('setup-einlesen').click();
$('setup-einlesen').onchange = e => { liesSicherung(e.target.files[0], true); e.target.value = ''; };
$('einlesen-knopf').onclick = () => $('einlesen').click();
$('einlesen').onchange = e => { liesSicherung(e.target.files[0]); e.target.value = ''; };
$('sichern').onclick = sichere;
$('umzug').onclick = umziehen;

/* ============================ Tourshirts ============================
   Ein Bandshirt je Quartal, Pixel-Art aus tools/pixel.mjs: der Stoff kommt
   vom ersten Wort des Tournamens, das Emblem vom zweiten. Vorne Siebdruck
   (SETLIST, Emblem, Tourname), hinten die Tourdaten wie auf jedem echten
   Tourshirt. Der Knopf dreht es um; die volle Liste mit Art und Ort steht
   darunter zum Aufklappen.                                              */
/* ============================ Rueckenpatches ============================
   Sechs grosse Patches (js/backpatches.js), aus den Logs gerechnet. Nur die
   Wahl, welcher hinten haengt, bleibt auf dem Geraet.                      */
/* ============================ Kuttenansicht ============================
   Die Weste zum Umdrehen (js/kuttenansicht.js): vorne die neuesten Aufnaeher,
   hinten Rocker, getragener Rueckenpatch und die Szene des Rangs. Gerechnet,
   nicht gespeichert; die Weste ist ein Pixelbild, doppelt angezeigt.        */
const KV_LOOK_KEY = 'setlist.kutte.look';
function kvLookWahl() { try { return localStorage.getItem(KV_LOOK_KEY) || null; } catch { return null; } }
function kvLookMerke(id) { try { localStorage.setItem(KV_LOOK_KEY, id); } catch { /* ohne Speicher bleibt es beim Denim */ } }
function kutteMini(liste, bpListe, rang, looks = ['denim'], titel = '') {
  const box = $('merch-kv');
  if (!box) return;
  const look = KV.look(looks, kvLookWahl());
  const v = KV.vorne(liste, a => M.bildIndex(a) >= 0);
  const hinten = BP.getragen(bpListe, bpWahl());
  const px = (x, y) => `left:${x * 2}px;top:${y * 2}px`;
  const patches = v.plaetze.map(p => {
    const a = liste.find(x => x.id === p.id);
    return `<span class="kvpix" style="${px(p.x, p.y)};--i:${M.bildIndex(a)};--n:${M.BILDER.length}" title="${escHtml(patchName(a))}"></span>`;
  }).join('');
  const H = KV.HINTEN;
  const rangName = t(`merch.r.${rang.id}`) + (titel ? ` · ${titel}` : '');
  box.innerHTML = `<div class="kv" style="--v:${KV.lookIndex(look)};--nl:${KV.LOOKS.length}">
    <div class="kv-buehne"><div class="kv-dreh">
      <div class="kv-seite vorne" role="img" aria-label="${escHtml(t('kv.vorne.bild', { n: v.ids.length }))}">
        ${patches}
      </div>
      <div class="kv-seite hinten" aria-hidden="true">
        <span class="kv-rocker" style="${px(H.rocker.x, H.rocker.y)};width:${H.rocker.b * 2}px;height:${H.rocker.h * 2}px">${escHtml(t('kv.rocker'))}</span>
        ${hinten ? `<span class="bpix kv-bp" style="${px(H.patch.x, H.patch.y)};--i:${BP.BACKPATCHES.indexOf(hinten)};--n:${BP.BACKPATCHES.length}"></span>` : ''}
        ${hinten ? '' : `<span class="kv-leer">${escHtml(t('bp.keiner'))}</span>`}
      </div>
    </div></div>
    <p class="fine kv-zahl">${escHtml(t(v.ids.length ? 'kv.zahl' : 'kv.leer', { n: v.ids.length, gesamt: v.gesamt, rang: rangName }))}</p>
    ${looks.length > 1 ? `<div class="kv-looks" role="group" aria-label="${escHtml(t('kv.look'))}">${looks.map(id => `<button type="button" class="kv-look" data-look="${id}" aria-pressed="${id === look}">${escHtml(t(`kv.look.${id}`))}</button>`).join('')}</div>` : ''}
    <button type="button" class="btn small kv-wenden" aria-pressed="false">${escHtml(t('kv.wenden'))} ↻</button>
  </div>`;
  box.querySelectorAll('.kv-look').forEach(b => {
    b.onclick = () => {
      kvLookMerke(b.dataset.look);
      box.querySelector('.kv').style.setProperty('--v', KV.lookIndex(b.dataset.look));
      box.querySelectorAll('.kv-look').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    };
  });
  const b = box.querySelector('.kv-wenden');
  b.onclick = () => {
    const hint = box.querySelector('.kv').classList.toggle('gewendet');
    b.setAttribute('aria-pressed', String(hint));
    b.textContent = `${t(hint ? 'kv.vorne' : 'kv.wenden')} ↻`;
  };
}

/** Saiten (aus dem Log) und Poster (aus dem Bestwert dieses Geraets), js/sammlung.js. */
let sammlungLogs = null;   // fuer das Neuzeichnen der Poster nach einem Spiel
function sammlung(logs) {
  const box = $('merch-sammlung');
  if (!box) return;
  const n = SM.SAITEN.length + SM.POSTER.length + SM.SCHEIBEN.length;
  const karte = (x, art, i) => {
    const da = !!x.verdient;
    const stand = t(`sm.stand.${art}`, { ist: x.ist.toLocaleString(locale()), ziel: x.ziel.toLocaleString(locale()) });
    const wann = art === 'saite' ? t('sm.verdient', { datum: datumLang(x.verdient) }) : t(art === 'scheibe' ? 'sm.daScheibe' : 'sm.da');
    return `<div class="bp-karte${da ? '' : ' offen'}">
      <span class="smix" style="--i:${i};--n:${n}" aria-hidden="true"></span>
      <b>${escHtml(t(`sm.name.${x.id}`))}</b>
      <span class="fine">${escHtml(t(`sm.was.${art}`, { n: x.ziel.toLocaleString(locale()) }))}</span>
      <span class="fine">${escHtml(da ? wann : stand)}</span>
    </div>`;
  };
  box.innerHTML = `<p class="sm-kopf">${escHtml(t('sm.saiten'))}</p>
    <div class="bp-wand">${SM.saiten(logs).map((s, i) => karte(s, 'saite', i)).join('')}</div>
    <p class="sm-kopf">${escHtml(t('sm.poster'))}</p>
    <div class="bp-wand">${SM.poster(riffBest()).map((p, i) => karte(p, 'poster', SM.SAITEN.length + i)).join('')}</div>
    <p class="sm-kopf">${escHtml(t('sm.scheibenKopf'))}</p>
    <div class="bp-wand">${SM.scheiben(slBest()).map((p, i) => karte(p, 'scheibe', SM.SAITEN.length + SM.POSTER.length + i)).join('')}</div>
    <p class="sm-spielen"><button type="button" id="sm-spielen" class="btn">${escHtml(t('sm.spielen'))}</button> <button type="button" id="sm-scheiben" class="btn">${escHtml(t('sm.scheiben'))}</button></p>
    <p class="fine">${escHtml(t('sm.fine'))}</p>`;
  $('sm-spielen').onclick = riffStart;
  $('sm-scheiben').onclick = slStart;
  sammlungLogs = logs;
}

const BP_KEY = 'setlist.rueckenpatch';
function bpWahl() { try { return localStorage.getItem(BP_KEY) || null; } catch { return null; } }
function bpMerke(id) { try { localStorage.setItem(BP_KEY, id); } catch { /* ohne Speicher bleibt es beim letzten verdienten */ } }
function rueckenpatches(liste) {
  const box = $('merch-rueck');
  if (!box) return;
  const hinten = BP.getragen(liste, bpWahl());
  box.innerHTML = `<div class="bp-wand">${liste.map(p => {
    const i = BP.BACKPATCHES.indexOf(p.id), da = !!p.verdient;
    const stand = t(`bp.stand.${p.einheit}`, { ist: p.ist.toLocaleString(locale()), ziel: p.ziel.toLocaleString(locale()) });
    return `<div class="bp-karte${da ? '' : ' offen'}${p.id === hinten ? ' getragen' : ''}" data-bp="${p.id}">
      <span class="bpix" style="--i:${i};--n:${BP.BACKPATCHES.length}" aria-hidden="true"></span>
      <b>${escHtml(t(`bp.name.${p.id}`))}</b>
      <span class="fine">${escHtml(t(`bp.was.${p.id}`, { n: p.ziel.toLocaleString(locale()) }))}</span>
      <span class="fine">${escHtml(da ? t('bp.verdient', { datum: datumLang(p.verdient) }) : stand)}</span>
      ${da ? `<button type="button" class="btn small bp-tragen" aria-pressed="${p.id === hinten}"${p.id === hinten ? ' disabled' : ''}>${escHtml(t(p.id === hinten ? 'bp.getragen' : 'bp.tragen'))}</button>` : ''}
    </div>`;
  }).join('')}</div>
  <p class="fine">${escHtml(hinten ? t('bp.fine') : `${t('bp.keiner')} ${t('bp.fine')}`)}</p>`;
  box.querySelectorAll('.bp-tragen').forEach(b => {
    b.onclick = () => { bpMerke(b.closest('.bp-karte').dataset.bp); rueckenpatches(liste); };
  });
}

/* ============================ Jahresalbum ============================
   Eine Woche mit Einheit ist ein Track (js/album.js). Gerechnet, nicht
   gespeichert; bis zum 31.12. eine Vorschau.                            */
function albumHtml(a) {
  const l = a.liner, t1 = n => n.toLocaleString(locale(), { maximumFractionDigits: 1 });
  const zeile = [tn('album.wochen', l.wochen), tn('album.einheiten', l.einheiten), `${t1(l.tonnen)} t`,
    l.encores ? tn('album.encores', l.encores) : '', l.bosse ? tn('album.bosse', l.bosse) : ''].filter(Boolean).join(' · ');
  return `<article class="album" data-jahr="${a.jahr}">
    <div class="albkopf">${AL.coverSvg(a.cover)}
      <div class="albtt"><b>${escHtml(t('album.name', { jahr: a.jahr }))}</b>
        <span>${escHtml(zeile)}</span>
        <span class="albstatus">${escHtml(t(a.status === 'fertig' ? 'album.fertig' : 'album.vorschau', { jahr: a.jahr }))}</span>
        ${a.status === 'fertig' ? `<span class="albtitel">${escHtml(t('album.veteran', { jahr: a.jahr }))}</span>` : ''}</div>
    </div>
    <button type="button" class="btn ghost as-start" data-jahr="${a.jahr}">${escHtml(t('as.start', { jahr: a.jahr }))}</button>
    <details class="albtracks"><summary>${escHtml(t('album.tracks'))}</summary>
      <ol>${a.tracks.map(k => `<li><span class="albnr">${String(k.nr).padStart(2, '0')}</span>
        <span class="albt">${escHtml(k.titel)}${k.encore ? ` <i>(${escHtml(t('album.encore'))})</i>` : ''}</span>
        <span class="albkw">${escHtml(t('album.kw', { n: k.kw }))}</span><span class="albd">${escHtml(k.dauer)}</span>
        ${k.boss || k.soundcheck ? `<span class="albdet">${[k.boss ? t('album.boss') : '', k.soundcheck ? t('album.soundcheck') : ''].filter(Boolean).map(escHtml).join(' · ')}</span>` : ''}</li>`).join('')}
      </ol>
    </details>
  </article>`;
}

/* ============================ Aftershow ==============================
   Das Jahr als Karten zum Durchtippen (js/aftershow.js).              */
let asShow = null, asNr = 0, asPoster = null;

/** Die Worte zum Poster; gerechnet ist es schon (js/aftershow.js). */
function posterInhalt() {
  const p = asShow.poster;
  const zahl = n => n.toLocaleString(locale(), { maximumFractionDigits: 1 });
  const monatKurz = m => new Date(`${m}-15T12:00:00`).toLocaleDateString(locale(), { month: 'short' }).replace('.', '');
  const zahlen = [{ wert: zahl(p.gigs), wort: t('as.poster.gigs') }];
  if (p.tonnen > 0) zahlen.push({ wert: zahl(p.tonnen), wort: t('as.poster.tonnen') });
  if (p.km > 0) zahlen.push({ wert: zahl(p.km), wort: t('as.poster.km') });
  return {
    kicker: t('album.name', { jahr: asShow.jahr }),
    ueber: t(p.headliner ? 'as.headliner.kopf' : 'as.tour.kopf'),
    titel: p.headliner ? liftName(p.headliner) : t('album.name', { jahr: asShow.jahr }),
    kopf: t('as.poster.daten'),
    daten: p.monate.map(m => ({ monat: monatKurz(m.monat), gigs: tn('as.gigs', m.gigs), boss: m.boss ? bossName(m.monat) : '' })),
    zahlen,
    hit: p.hit ? { wort: t('as.hit.kopf'), text: `${liftName(p.hit.lift)} ${P.fmtWeight(p.hit.weight)} × ${p.hit.reps}` } : null,
    fuss: asShow.status === 'fertig' ? 'Setlist' : `Setlist · ${t('as.poster.laeuft')}`
  };
}

// Die Datei entsteht schon beim Aufblaettern der Zugabe: iOS oeffnet das
// Teilen-Blatt nur direkt nach dem Tipp, da darf nichts mehr dauern.
async function posterVorbereiten() {
  const show = asShow, knopf = $('as-poster'), meldung = $('as-poster-meldung');
  meldung.textContent = '';
  knopf.disabled = !asPoster;
  if (asPoster) return;
  try {
    const datei = await PO.posterDatei(posterInhalt(), `setlist-tour-${show.jahr}.png`);
    if (show !== asShow) return;
    asPoster = datei;
    knopf.disabled = false;
    knopf.textContent = t(AU.teilbar(datei) ? 'as.poster.teilen' : 'as.poster.laden');
  } catch (e) {
    meldung.textContent = e.message;
  }
}

function aftershowStarten(jahr, logs) {
  asShow = AF.aftershow(logs, config, jahr, { fahrten: radFuerMerch(logs), wellness: waageFuerMerch(), soundchecks });
  if (!asShow) return;
  asNr = 0;
  asPoster = null;
  aftershowZeigen();
  $('as-dialog').showModal();
}

const AS_GESEHEN = 'setlist.aftershowGesehen';

/** Einmal je Jahr und Geraet, nur auf Home und nie ueber einen anderen Dialog. */
async function aftershowPopup() {
  const jahr = AF.popupJahr(new Date(), localStorage.getItem(AS_GESEHEN));
  if (!jahr) return;
  let logs;
  try {
    logs = await S.readAllLogs();
  } catch {
    return;   // ohne Netz beim naechsten Start
  }
  if ($('view-home').hidden || document.querySelector('dialog[open]')) return;
  aftershowStarten(jahr, logs);
  if ($('as-dialog').open) localStorage.setItem(AS_GESEHEN, String(jahr));
}

/** Inhalt einer Karte: oben die Ueberschrift, gross die Zahl, darunter die Ansage. */
function aftershowKarte(k) {
  const zahl = n => n.toLocaleString(locale(), { maximumFractionDigits: 1 });
  const karte = (kopf, gross, ...zeilen) => `<p class="as-titel">${escHtml(kopf)}</p>
    <p class="as-gross">${escHtml(gross)}</p>
    ${zeilen.filter(Boolean).map(z => `<p>${escHtml(z)}</p>`).join('')}`;
  const liftZeile = h => `${liftName(h.lift)} ${P.fmtWeight(h.weight)} × ${h.reps}`;
  switch (k.art) {
    case 'intro':
      return karte(t('as.intro.kopf'), String(asShow.jahr), t('as.intro.text'));
    case 'tour':
      return karte(t('as.tour.kopf'), tn('as.gigs', k.gigs), tn('album.wochen', k.wochen),
        k.encores ? tn('album.encores', k.encores) : '', k.km ? t('as.tour.km', { km: zahl(k.km) }) : '', t('as.tour.text'));
    case 'tonnage':
      return karte(t('as.tonnage.kopf'), `${zahl(k.tonnen)} t`,
        k.vergleich ? t(`as.tonnage.${k.vergleich.art}`, { n: k.vergleich.n }) : t('as.tonnage.text'));
    case 'headliner':
      return karte(t('as.headliner.kopf'), liftName(k.lift), t('as.headliner.saetze', { n: k.saetze }),
        k.bis ? t('as.headliner.weg', { von: P.fmtWeight(k.von), bis: P.fmtWeight(k.bis) }) : '', t('as.headliner.text'));
    case 'hit':
      return karte(t('as.hit.kopf'), `${P.fmtWeight(k.weight)} × ${k.reps}`, liftName(k.lift), datumLang(k.date), t('as.hit.text'));
    case 'bosse':
      return karte(t('as.bosse.kopf'), String(k.monate.length), ...k.monate.map(m => `${bossName(m)} · ${monatName(m)}`), t('as.bosse.text'));
    case 'waage':
      return karte(t('as.waage.kopf'), `−${zahl(-k.delta)} kg`, t('as.waage.weg', { von: zahl(k.von), bis: zahl(k.bis) }), t('as.waage.text'));
    case 'zugabe':
      return karte(t('as.zugabe.kopf'), t('album.name', { jahr: asShow.jahr }), tn('as.gigs', k.gigs),
        k.tonnen ? `${zahl(k.tonnen)} t` : '', k.hit ? liftZeile(k.hit) : '',
        k.bosse ? tn('album.bosse', k.bosse) : '', t('as.zugabe.text'));
    default:
      return '';
  }
}

function aftershowZeigen() {
  const n = asShow.karten.length, k = asShow.karten[asNr];
  $('as-kicker').textContent = t('as.kicker', { jahr: asShow.jahr }) +
    (asShow.status === 'fertig' ? '' : ` · ${t('as.vorschau')}`);
  $('as-punkte').innerHTML = asShow.karten.map((_, i) => `<i class="${i <= asNr ? 'an' : ''}"></i>`).join('');
  $('as-karte').innerHTML = aftershowKarte(k);
  $('as-karte').dataset.art = k.art;
  $('as-zurueck').disabled = asNr === 0;
  $('as-weiter').textContent = t(asNr === n - 1 ? 'as.ende' : 'as.weiter');
  $('as-poster').hidden = $('as-poster-meldung').hidden = k.art !== 'zugabe';
  if (k.art === 'zugabe') posterVorbereiten();
}

function aftershowBlaettern(um) {
  if (!asShow) return;
  if (asNr + um >= asShow.karten.length) { $('as-dialog').close(); return; }
  asNr = Math.max(0, asNr + um);
  aftershowZeigen();
}
$('as-weiter').onclick = () => aftershowBlaettern(1);
$('as-zurueck').onclick = () => aftershowBlaettern(-1);
$('as-poster').onclick = async () => {
  if (!asPoster) return;
  try {
    await AU.gibDatei(asPoster);
  } catch (e) {
    $('as-poster-meldung').textContent = e.message;
  }
};
$('as-zu').onclick = () => $('as-dialog').close();
// Tippen auf die Karte blaettert weiter, am letzten Bild bleibt sie stehen.
$('as-karte').onclick = () => { if (asNr < asShow.karten.length - 1) aftershowBlaettern(1); };
$('as-dialog').onkeydown = e => {
  if (e.key === 'ArrowRight') aftershowBlaettern(1);
  if (e.key === 'ArrowLeft') aftershowBlaettern(-1);
};

const SHIRT_DATEN = 33;   // was hinten aufs Shirt passt, drei Spalten
function shirtHtml(tr) {
  const zeit = `Q${tr.quartal} ${tr.jahr}`;
  const [wort1, wort2] = tr.name.replace(/ Tour$/, '').split(' ');
  const t1 = n => n.toLocaleString(locale(), { maximumFractionDigits: 1 });
  const arten = g => g.arten.map(a => t(`merch.art.${a}`)).join(' + ');
  const hinten = tr.gigs.slice(0, SHIRT_DATEN);
  const rest = tr.gigs.length - hinten.length;
  return `<article class="tourshirt" style="--f:${tr.farbe};--m:${tr.motiv}">
    <div class="shirt-buehne">
      <div class="shirt-dreh">
        <div class="shirt-seite vorne" role="img" aria-label="${escHtml(t('merch.shirt.bild', { name: tr.name, zeit }))}">
          <div class="druck" aria-hidden="true">
            <span class="logo">Setlist</span>
            <span class="emblem"></span>
            <span class="tname">${escHtml(wort1)}<br>${escHtml(wort2)}</span>
            <span class="tzeit">Tour · ${escHtml(zeit)}</span>
          </div>
          ${tr.laufend ? `<span class="sticker" aria-hidden="true">${escHtml(t('merch.shirt.live'))}</span>` : ''}
        </div>
        <div class="shirt-seite hinten" aria-hidden="true">
          <div class="druck">
            <span class="tkopf">${escHtml(t('merch.shirt.rueckseite'))}</span>
            <ol class="daten">${hinten.map(g => `<li>${escHtml(datumKurz(g.date))}</li>`).join('')}</ol>
            ${rest > 0 ? `<span class="mehr">${escHtml(t('merch.shirt.mehr', { n: rest }))}</span>` : ''}
          </div>
        </div>
      </div>
    </div>
    <div class="shirt-info">
      <b>${escHtml(tr.name)}</b>
      <span>${escHtml(zeit)}${tr.laufend ? ` · ${escHtml(t('merch.shirt.laufend'))}` : ''}</span>
      <span>${escHtml(tn('merch.shirt.gigs', tr.gigs.length))} · ${t1(tr.tonnen)} t${tr.km ? ` · ${tr.km.toLocaleString(locale())} km` : ''}${tr.aufnaeher ? ` · ${escHtml(tn('merch.shirt.aufnaeher', tr.aufnaeher))}` : ''}</span>
      <button type="button" class="shirt-wenden" aria-pressed="false">${escHtml(t('merch.shirt.wenden'))} ↻</button>
    </div>
    <details class="shirt-termine"><summary>${escHtml(t('merch.shirt.alle'))}</summary>
      <ol class="termine">${tr.gigs.map(g => `
        <li><span class="d">${escHtml(datumKurz(g.date))}</span>
          <span class="a">${escHtml(arten(g))}</span>${g.ort ? `<span class="o">${escHtml(g.ort)}</span>` : ''}</li>`).join('')}
      </ol>
    </details>
  </article>`;
}

/* ============================ Monats-Tour ============================
   Drei Ziele aus dem eigenen Plan, am Ende der Endgegner des Monats
   (merch.js, monatsTour). Je erfuelltes Ziel verliert er ein Drittel.   */
const monatName = monat => new Date(Number(monat.slice(0, 4)), Number(monat.slice(5, 7)) - 1, 1)
  .toLocaleDateString(locale(), { month: 'long' });
const bossName = monat => t(`boss.${Number(monat.slice(5, 7))}`);
const tourTitel = monat => t('mt.titel', { monat: monatName(monat) });

function monatsTourHtml(touren) {
  const jetzt = touren[0];
  if (!jetzt) return '';
  const boss = bossName(jetzt.monat);
  const offen = jetzt.ziele.filter(z => !z.ok).length;
  const frueher = touren.slice(1, 13);
  const zeile = m => {
    const n = m.ziele.filter(z => z.ok).length;
    const was = m.pause ? t('mt.pause') : m.komplett
      ? t('mt.besiegt', { boss: bossName(m.monat), datum: datumKurz(m.besiegtAm) })
      : `${t('mt.stand', { n, gesamt: m.ziele.length })} · ${bossName(m.monat)} ${t('mt.entkommen')}`;
    return `<li class="${m.komplett ? 'sieg' : ''}"><span class="d">${escHtml(monatName(m.monat))} ${escHtml(m.monat.slice(0, 4))}</span>
      <span class="a">${escHtml(was)}</span></li>`;
  };
  return `<h2>${escHtml(t('mt.kopf'))}</h2>
    <div class="card monatstour${jetzt.komplett ? ' besiegt' : ''}">
      <div class="mt-kopf">
        <span class="boss${jetzt.komplett ? ' tot' : ''}${jetzt.pause ? ' schlaeft' : ''}" role="img" aria-label="${escHtml(boss)}"></span>
        <div class="mt-wer">
          <div class="kicker">${escHtml(tourTitel(jetzt.monat))}</div>
          <div class="name">${escHtml(jetzt.pause ? t('mt.pause') : t('mt.gegner', { boss }))}</div>
          ${jetzt.pause ? '' : `<div class="lp" role="img" aria-label="${escHtml(t('mt.lp', { n: offen, gesamt: jetzt.ziele.length }))}">${
            jetzt.ziele.map(z => `<i class="${z.ok ? 'weg' : ''}"></i>`).join('')}</div>`}
        </div>
      </div>
      ${jetzt.pause ? '' : `<div class="mt-ziele">${jetzt.ziele.map(z => `
        <div class="mt-ziel${z.ok ? ' ok' : ''}">
          <div class="h"><span>${escHtml(t(`mt.z.${z.id}`))}</span><b>${z.ok ? '✓ ' : ''}${Math.min(z.ist, z.soll)}/${z.soll}</b></div>
          <div class="bar"><i style="width:${z.soll ? Math.round(Math.min(1, z.ist / z.soll) * 100) : 100}%"></i></div>
        </div>`).join('')}</div>
      <p class="mt-stand">${escHtml(jetzt.komplett
        ? t('mt.besiegt', { boss, datum: datumKurz(jetzt.besiegtAm) })
        : t('mt.stand', { n: jetzt.ziele.length - offen, gesamt: jetzt.ziele.length }))}</p>`}
      ${frueher.length ? `<details class="mt-frueher"><summary>${escHtml(t('mt.frueher'))}</summary>
        <ol class="termine">${frueher.map(zeile).join('')}</ol></details>` : ''}
      <p class="fine">${escHtml(t('mt.fine'))}</p>
    </div>`;
}

/** Siegkarte nach der Einheit: der Endgegner liegt am Boden, alle Ziele stehen auf erledigt. */
function siegKarteHtml({ boss, kurs, datum, ziele }) {
  return `<div class="card monatstour besiegt sieg-karte">
    <div class="mt-kopf">
      <span class="boss${kurs ? ' kurs' : ''} tot" role="img" aria-label="${escHtml(boss)}"></span>
      <div class="mt-wer">
        <div class="kicker">${escHtml(t('sieg.kopf'))}</div>
        <div class="name">${escHtml(boss)}</div>
      </div>
    </div>
    <div class="mt-ziele">${ziele.map(z => `
      <div class="mt-ziel ok"><div class="h"><span>${escHtml(z.name)}</span><b>✓ ${escHtml(z.wert)}</b></div></div>`).join('')}</div>
    <p class="mt-stand">${escHtml(t('mt.besiegt', { boss, datum: datumKurz(datum) }))}</p>
  </div>`;
}

/** Der Kurs-Endgegner: drei Checks, jeder nimmt ein Drittel der Lebensleiste. */
function kursBossHtml(b) {
  if (!b) return '';
  const offen = b.ziele.filter(z => !z.ok).length;
  const boss = t('kb.name');
  return `<h2>${escHtml(t('kb.kopf'))}</h2>
    <div class="card monatstour${b.komplett ? ' besiegt' : ''}">
      <div class="mt-kopf">
        <span class="boss kurs${b.komplett ? ' tot' : ''}" role="img" aria-label="${escHtml(boss)}"></span>
        <div class="mt-wer">
          <div class="kicker">${escHtml(t('kb.titel'))}</div>
          <div class="name">${escHtml(t('mt.gegner', { boss }))}</div>
          <div class="lp" role="img" aria-label="${escHtml(t('mt.lp', { n: offen, gesamt: b.ziele.length }))}">${
            b.ziele.map(z => `<i class="${z.ok ? 'weg' : ''}"></i>`).join('')}</div>
        </div>
      </div>
      <div class="mt-ziele">${b.ziele.map(z => `
        <div class="mt-ziel${z.ok ? ' ok' : ''}">
          <div class="h"><span>${escHtml(t(`ku.check.${z.id}`))}</span><b>${z.ok ? '✓ ' : ''}${escHtml(z.ok ? datumKurz(z.am) : t('kb.offen'))}</b></div>
          <div class="bar"><i style="width:${z.ok ? 100 : 0}%"></i></div>
        </div>`).join('')}</div>
      <p class="mt-stand">${escHtml(b.komplett ? t('mt.besiegt', { boss, datum: datumKurz(b.besiegtAm) })
        : t('mt.stand', { n: b.ziele.length - offen, gesamt: b.ziele.length }))}</p>
      <p class="fine">${escHtml(t('kb.fine'))}</p>
    </div>`;
}

/** Die Kugel-Leiter als eine Zeile unter dem Endgegner. */
function kugelRangHtml(r) {
  if (!r) return '';
  const name = t(`merch.kr.${r.id}`);
  const weiter = r.naechste ? tn('merch.kr.naechste', r.naechste.fehlt, { n: r.naechste.fehlt, name: t(`merch.kr.${r.naechste.id}`) }) : t('merch.kr.oben');
  return `<p class="kugelrang"><b>${escHtml(t('merch.kr.titel', { name }))}</b> · ${escHtml(weiter)}</p>`;
}

let fundbuchOffen = false;   // alle Funde zeigen; beim Oeffnen des Merch-Stands wieder zu
let rangGewaehlt = null;   // im Merch angesehener Rang; beim Oeffnen wieder der aktuelle

async function zeigeMerch(von = 'home') {
  merchVon = von;
  rangGewaehlt = null;
  fundbuchOffen = false;
  show('merch');
  const leeren = () => ['merch-rang', 'merch-monat', 'merch-fundbuch', 'merch-kv', 'merch-vitrine', 'merch-kutte', 'merch-rueck', 'merch-sammlung', 'merch-platten', 'merch-shirts', 'merch-album', 'merch-bilanz']
    .forEach(id => { $(id).innerHTML = ''; });
  if (!config) {
    leeren();
    $('merch-body').innerHTML = `<p class="lead">${t('tour.keineVerbindung')}</p>`;
    return;
  }
  let logs = alleLogs.length ? alleLogs : ((S.cachedLogs() || {}).logs || []);
  if (logs.length) { $('merch-body').innerHTML = ''; renderMerch(logs); }
  else { leeren(); $('merch-body').innerHTML = `<p class="lead">${t('merch.laedt')}</p>`; }
  try {
    logs = await S.readAllLogs();
    alleLogs = logs;
    S.cacheLogs(logs);
    $('merch-body').innerHTML = '';
    renderMerch(logs);
  } catch (e) {
    if (!logs.length) $('merch-body').innerHTML = `<p class="lead">${escHtml(e.message)}</p>`;
  }
  // Die Fahrten danach und still: ohne sie stimmt alles andere trotzdem,
  // nur die Rad-Aufnaeher warten auf den naechsten Besuch.
  try { if (logs.length && await ladeMerchFahrten(logs)) renderMerch(logs); }
  catch (e) { console.warn('intervals.icu, Fahrten fuer den Merch-Stand:', e.message); }
  try { if (logs.length && await ladeMerchWaage(logs)) renderMerch(logs); }
  catch (e) { console.warn('intervals.icu, Waage fuer den Merch-Stand:', e.message); }
}

function renderMerch(logs) {
  const heute = new Date();
  const fahrten = radFuerMerch(logs);
  const liste = M.aufnaeher(logs, config, waageFuerMerch(), heute, { fahrten, planFuer: planFuerDatum, soundchecks, zusammen });

  // Der gewaehlte Titel steht beim Rang und unter der Kutte
  const titelRang = titelText(talentStand(logs).w);

  // Rang — freigespielte Stationen lassen sich wieder ansehen
  const r = M.rang(logs, fahrten);
  if (rangGewaehlt === null || rangGewaehlt > r.stufe) rangGewaehlt = r.stufe;
  $('merch-rang').innerHTML = `
    <div class="card rang">
      <div class="kicker">${escHtml(tn('merch.rang.wochen', r.wochen))}${titelRang ? ` · ${escHtml(titelRang)}` : ''}</div>
      <div class="name" id="rang-name"></div>
      <div class="szene gross" id="rang-szene" role="img"></div>
      <p class="rang-wann" id="rang-wann"></p>
      <div class="tour-leiste">${M.RAENGE.map((x, i) => {
        const name = t(`merch.r.${x.id}`);
        const szene = `<span class="szene" style="--i:${i};--n:${M.RAENGE.length}" aria-hidden="true"></span>`;
        if (i > r.stufe) {
          return `<figure class="tstop kommt" title="${escHtml(tn('merch.rang.ab', x.wochen, { name }))}">
            ${szene}<figcaption>${escHtml(name)}</figcaption></figure>`;
        }
        return `<button type="button" class="tstop ${i === r.stufe ? 'jetzt' : 'erreicht'}" data-i="${i}"
          aria-label="${escHtml(t('merch.rang.zeige', { name }))}" title="${escHtml(name)}">
          ${szene}<span class="tname">${escHtml(name)}</span></button>`;
      }).join('')}</div>
      <div class="bar"><i style="width:${Math.round(r.anteil * 100)}%"></i></div>
      <p class="fine">${escHtml(r.naechste
        ? tn('merch.rang.naechste', r.naechste.fehlt, { name: t(`merch.r.${r.naechste.id}`) })
        : t('merch.rang.oben'))} ${t('merch.rang.fine')}</p>
    </div>`;
  const zeigeRang = i => {
    rangGewaehlt = i;
    const x = M.RAENGE[i], name = t(`merch.r.${x.id}`), am = r.freigespielt[i];
    $('rang-name').textContent = name;
    const sz = $('rang-szene');
    sz.style.cssText = `--i:${i};--n:${M.RAENGE.length}`;
    sz.setAttribute('aria-label', t('merch.szene', { name }));
    $('rang-wann').textContent = !am ? '' : i === r.stufe
      ? t('merch.rang.seit', { datum: datumLang(am) }) : t('merch.rang.erreicht', { datum: datumLang(am) });
    $('merch-rang').querySelectorAll('button.tstop').forEach(b => {
      const an = Number(b.dataset.i) === i;
      b.classList.toggle('gewaehlt', an);
      b.setAttribute('aria-pressed', String(an));
    });
  };
  $('merch-rang').querySelectorAll('button.tstop').forEach(b => { b.onclick = () => zeigeRang(Number(b.dataset.i)); });
  zeigeRang(rangGewaehlt);

  // Monats-Tour
  $('merch-monat').innerHTML = monatsTourHtml(M.monatsTouren(logs, config, { fahrten, heute }))
    + kursBossHtml(M.kursBoss(logs)) + kugelRangHtml(M.kugelRang(logs));

  // Kutte
  const w = M.kutte(liste);
  const zeigen = new Set(w.verdient.concat(w.naechste).map(a => a.id));
  const teile = ['buehne', 'kraft', 'rad', 'tour', 'comeback', 'serie'].map(k => {
    const hier = liste.filter(a => a.kategorie === k && zeigen.has(a.id));
    if (!hier.length) return '';
    return `<div class="kutte-teil">
      <div class="kicker">${escHtml(t(`merch.k.${k}`))}</div>
      <div class="patches">${hier.map(patchHtml).join('')}</div>
    </div>`;
  }).join('');
  $('merch-kutte').innerHTML = `<div class="kutte">${teile}</div>
    <p class="fine">${t('merch.kutte.fine')}</p>`;

  // Rueckenpatches
  const bpListe = BP.rueckenpatches(logs, config, { fahrten, heute, soundchecks });
  rueckenpatches(bpListe);
  renderFundbuch(logs, { heute, fahrten, aufnaeher: liste, rueckenpatches: bpListe });
  sammlung(logs);
  { const ts = talentStand(logs); kutteMini(liste, bpListe, M.rang(logs, fahrten), TA.looks(ts.haben, ts.liste), titelText(ts.w)); }

  // Schallplatten
  const s = M.schallplatten(logs);
  const t1 = n => n.toLocaleString(locale(), { maximumFractionDigits: 1 });
  const nBilder = M.PLATTEN.length + M.KUGEL_PLATTEN.length;
  const wand = (stufen, ab) => `<div class="platten-wand">${stufen.map((p, i) => `
      <div class="scheibe s-${p.id}${p.verdient ? '' : ' offen'}">
        <span class="award" style="--i:${i + ab};--n:${nBilder}" role="img" aria-label="${escHtml(t('merch.s.bild', { name: t(`merch.s.${p.id}`) }))}"></span>
        <b>${escHtml(t(`merch.s.${p.id}`))}</b>
        <span>${p.verdient ? escHtml(t('merch.verdient', { datum: datumLang(p.verdient) })) : escHtml(t('merch.s.ab', { t: t1(p.tonnen) }))}</span>
      </div>`).join('')}
    </div>`;
  const kp = M.kugelRang(logs) ? M.kugelPlatten(logs) : null;
  $('merch-platten').innerHTML = `
    ${wand(s.stufen, 0)}
    <p class="fine">${escHtml(t('merch.s.stand', { t: t1(s.tonnen), stacks: Math.round(s.tonnen * 1000 / MARSHALL_KG).toLocaleString(locale()) }))}
      ${escHtml(s.naechste ? t('merch.s.naechste', { t: t1(s.naechste.fehlt), name: t(`merch.s.${s.naechste.id}`) }) : t('merch.s.alle'))}</p>
    ${s.naechste ? `<div class="bar"><i style="width:${Math.round(s.naechste.anteil * 100)}%"></i></div>` : ''}
    ${kp ? `<h2>${escHtml(t('merch.kp.titel'))}</h2>${wand(kp.stufen, M.PLATTEN.length)}
      <p class="fine">${escHtml(t('merch.kp.stand', { t: t1(kp.tonnen) }))}
        ${escHtml(kp.naechste ? t('merch.s.naechste', { t: t1(kp.naechste.fehlt), name: t(`merch.s.${kp.naechste.id}`) }) : t('merch.s.alle'))}</p>
      ${kp.naechste ? `<div class="bar"><i style="width:${Math.round(kp.naechste.anteil * 100)}%"></i></div>` : ''}` : ''}`;

  // Gitarrenrack: was haengt, dazu nur die naechste, die fehlt
  const rk = GT.rack(logs, fahrten);
  $('merch-rack').innerHTML = `
    <p class="rack-zahl">${escHtml(t('merch.rack.zahl', { n: rk.n, gesamt: rk.gesamt }))}</p>
    <div class="rack">${rk.haengt.map(g => gitarreHtml(g)).join('')}${rk.naechste ? gitarreHtml(rk.naechste, { offen: true }) : ''}</div>
    <p class="fine">${escHtml(t('merch.rack.fine'))}</p>`;

  // Gurt (ein Plektrum je Uebung) und Drop des Monats
  renderGurt(logs);
  renderDropMerch(logs);
  renderVitrine(logs);
  renderTalenteMerch(logs);

  // Tourshirts
  const touren = M.touren(logs, heute, liste, fahrten);
  $('merch-shirts').innerHTML = touren.length
    ? `<div class="shirt-wand">${touren.map(shirtHtml).join('')}</div>`
    : `<p class="lead">${t('merch.shirt.leer')}</p>`;
  $('merch-shirts').querySelectorAll('.shirt-wenden').forEach(b => {
    b.onclick = () => {
      const karte = b.closest('.tourshirt');
      const hinten = karte.classList.toggle('gewendet');
      b.setAttribute('aria-pressed', String(hinten));
      b.textContent = `${t(hinten ? 'merch.shirt.vorne' : 'merch.shirt.wenden')} ↻`;
    };
  });

  // Jahresalbum: dieses und letztes Jahr, aus den Logs gerechnet
  $('merch-album').innerHTML = [heute.getFullYear(), heute.getFullYear() - 1]
    .map(j => AL.album(logs, config, j, { heute, fahrten, soundchecks })).filter(Boolean).map(albumHtml).join('')
    || `<p class="lead">${escHtml(t('album.leer'))}</p>`;
  $('merch-album').querySelectorAll('.as-start').forEach(b => {
    b.onclick = () => aftershowStarten(Number(b.dataset.jahr), logs);
  });

  // Tour-Bilanz: dieses und letztes Jahr
  const jahr = heute.getFullYear();
  const fmtKg = w => P.fmtWeight(w);
  $('merch-bilanz').innerHTML = [jahr, jahr - 1].map(j => M.jahresBilanz(logs, config, j, { heute, liste, fahrten }))
    .filter(Boolean).map(b => `
      <h2>${escHtml(t('merch.bilanz', { jahr: b.jahr }))}</h2>
      <div class="stats">
        <div class="stat"><div class="n">${t('merch.b.gigs')}</div><div class="v">${b.gigs}</div></div>
        <div class="stat"><div class="n">${t('merch.b.wochen')}</div><div class="v">${b.wochen}</div></div>
        <div class="stat"><div class="n">${t('merch.b.tonnen')}</div><div class="v">${t1(b.tonnen)}</div></div>
        ${b.km ? `<div class="stat"><div class="n">${t('merch.b.km')}</div><div class="v">${b.km.toLocaleString(locale())}</div></div>` : ''}
        <div class="stat"><div class="n">${t('merch.b.serie')}</div><div class="v">${b.serie}</div></div>
        <div class="stat"><div class="n">${t('merch.b.aufnaeher')}</div><div class="v">${b.aufnaeher}</div></div>
      </div>
      ${Object.keys(b.lifts).length ? `<div class="card bilanz-lifts">
        <div class="kicker">${t('merch.b.lifts')}</div>
        ${Object.entries(b.lifts).map(([id, l]) => `<div class="kv"><span class="k">${escHtml(liftName(id))}</span>
          <span class="v">${fmtKg(l.von)} → ${fmtKg(l.bis)}</span></div>`).join('')}
      </div>` : ''}`).join('');
}

/* ============================== Reiter ==============================
   Tour und Backstage waren je eine endlose Seite. Jetzt traegt jede ein
   paar Reiter; gerendert wird weiterhin alles, die Reiter blenden nur um.
   Der zuletzt gewaehlte Reiter wird gemerkt — lokal, und ohne dass ein
   gesperrter Speicher (privates Fenster) etwas kaputt macht.          */

const reiterKey = gruppe => `setlist.${gruppe}.reiter`;

function gemerkterReiter(gruppe, standard) {
  try {
    const r = localStorage.getItem(reiterKey(gruppe));
    if (r && document.getElementById(`${gruppe}-${r}`)) return r;
  } catch { /* kein Speicher, kein Gedaechtnis */ }
  return standard;
}

/**
 * Passt die Leiste nicht (grosse Schrift, schmales Handy), zeigt eine
 * Blende am Rand, dass es weitergeht. Die Leiste sitzt im Kopf selbst und
 * klebt mit ihm — so stimmt die Lage auch, wenn ein Banner den Kopf
 * hoeher macht.
 */
function setzeReiterAbstand(leiste) {
  leiste.classList.toggle('ueberlaeuft',
    leiste.scrollLeft + leiste.clientWidth < leiste.scrollWidth - 1);
}
window.addEventListener('resize', () => {
  document.querySelectorAll('.reiter').forEach(setzeReiterAbstand);
});

function waehleReiter(gruppe, id, fokus = false) {
  const leiste = $(`${gruppe}-reiter`);
  if (!leiste) return;
  setzeReiterAbstand(leiste);
  for (const b of leiste.querySelectorAll('[role="tab"]')) {
    const an = b.dataset.reiter === id;
    b.setAttribute('aria-selected', String(an));
    b.tabIndex = an ? 0 : -1;
    const panel = $(`${gruppe}-${b.dataset.reiter}`);
    if (panel) panel.hidden = !an;
    if (an && fokus) b.focus();
    if (an && leiste.scrollWidth > leiste.clientWidth) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  try { localStorage.setItem(reiterKey(gruppe), id); } catch { /* egal */ }
}

function bindeReiter(gruppe) {
  const leiste = $(`${gruppe}-reiter`);
  if (!leiste) return;
  const knoepfe = () => [...leiste.querySelectorAll('[role="tab"]')];
  for (const b of knoepfe()) {
    b.onclick = () => {
      waehleReiter(gruppe, b.dataset.reiter);
      window.scrollTo(0, 0);   // ein neuer Reiter beginnt oben
    };
  }
  leiste.onscroll = () => setzeReiterAbstand(leiste);
  leiste.onkeydown = e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const alle = knoepfe();
    const i = alle.findIndex(b => b.getAttribute('aria-selected') === 'true');
    const n = (i + (e.key === 'ArrowRight' ? 1 : -1) + alle.length) % alle.length;
    waehleReiter(gruppe, alle[n].dataset.reiter, true);
    e.preventDefault();
  };
}

/** Der Backstage: Einstellungen und System, getrennt von den Daten der Tour. */
function zeigeBackstage() {
  show('backstage');
  waehleReiter('bs', gemerkterReiter('bs', 'persoenlich'));
  renderVersion();
  renderConnections();
  renderDaten();
  renderGymVerwaltung();
  renderPersoenlich();
}
