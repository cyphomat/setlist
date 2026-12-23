// Reine Programmlogik: 5x5-Automat. Kein I/O, keine DOM-Zugriffe.
// Alles hier ist deterministisch und aus config + logs reproduzierbar.

export function roundTo(weight, step) {
  return Math.round(weight / step) * step;
}

/* ---------------------------------------------------------------
   Varianten. Eine Variante ist eine eigene Uebung in config.lifts mit
   `ersetzt: <Grunduebung>` und eigenem Gewichtsverlauf. Welche gerade den
   Platz im Workout besetzt, steht im Zustand (`state.tausch`) und kommt
   aus einer Anpassung im Log — nie aus der Config.                    */

export const istVariante = def => !!(def && def.ersetzt);

/** Die Uebung, die den Platz `slotLift` gerade besetzt. */
export function aktivFuer(state, slotLift, config) {
  const id = state && state.tausch && state.tausch[slotLift];
  if (!id) return slotLift;
  if (config && !(config.lifts && config.lifts[id])) return slotLift;
  if (state.lifts && !state.lifts[id]) return slotLift;
  return id;
}

/**
 * Die Uebungen, die man gerade sieht: Grunduebungen ohne Ersatz und die
 * Varianten, die einen Platz besetzen. Reihenfolge wie in config.lifts.
 */
export function sichtbareLifts(state, config) {
  const lifts = (config && config.lifts) || {};
  const tausch = (state && state.tausch) || {};
  const out = [];
  for (const id of Object.keys(lifts)) {
    if (istVariante(lifts[id])) continue;
    const ziel = tausch[id];
    out.push(ziel && ziel !== id && lifts[ziel] && state.lifts && state.lifts[ziel] ? ziel : id);
  }
  return out;
}

/**
 * Wie weit das Gewicht nach unten gehen darf. An der Stange ist das die
 * Stange; Hantel, Kabel und Kugel haben keine, dort gilt der kleinste Schritt.
 */
export const untergrenze = (config, def) =>
  (!def || !def.art || def.art === 'stange') ? config.bar : (def.rounding || config.rounding);

/**
 * Was im Log steht, aber kein Training ist: eine Anpassung setzt Gewichte,
 * ein Mobility-Haken ist zehn Minuten Dehnen, ein Abend-Check-in ein Ja oder
 * Nein auf seine eigene Frage. Nichts davon haelt eine Serie am Leben oder
 * zaehlt als Einheit.
 */
export const KEIN_TRAINING = ['anpassung', 'mobility', 'checkin', 'talent', 'physio'];
export const istTraining = l => !!(l && l.date && !KEIN_TRAINING.includes(l.type));

/** Startzustand allein aus der Programmdefinition. */
export function initialState(config) {
  const lifts = {};
  for (const [id, l] of Object.entries(config.lifts)) {
    lifts[id] = { weight: l.start, fails: 0 };
  }
  return {
    version: 1,
    derivedFrom: 0,
    updated: new Date(0).toISOString(),
    next: config.firstWorkout,
    lifts,
    history: []
  };
}

/**
 * Sind alle Saetze einer Uebung erfasst?
 *
 * Bewusst eine Schleife ueber die Indizes statt `done.every(...)`: `done`
 * ist ein duenn besetztes Array, sobald ein Satz wieder abgewaehlt wird
 * (`delete` hinterlaesst ein Loch, ohne die Laenge zu aendern). `every` und
 * `map` ueberspringen solche Loecher stillschweigend — die Uebung galt
 * dadurch als vollstaendig, obwohl ein Satz fehlte, und das Loch landete
 * als `null` im Log, wo es als erfuellt durchging. Das Gewicht stieg dann
 * fuer einen Satz, den man gerade ausdruecklich zurueckgenommen hatte.
 */
export function saetzeVollstaendig(done, sets) {
  if (!Array.isArray(done) || !(sets > 0)) return false;
  for (let i = 0; i < sets; i++) {
    if (done[i] === undefined || done[i] === null) return false;
  }
  return true;
}

/**
 * Die erfassten Wiederholungen als dichte Liste — ein nicht erfasster Satz
 * wird zur Null, nicht zu einem Loch. Aus demselben Grund wie oben: ueber
 * Loecher laeuft keine Pruefung, sie faerben sich still als erfuellt.
 */
export function saetzeAlsListe(done, sets) {
  const out = [];
  for (let i = 0; i < sets; i++) {
    const r = Array.isArray(done) ? done[i] : undefined;
    out.push(r === undefined || r === null ? 0 : r);
  }
  return out;
}

/** Hat der Satz-Verlauf das Ziel erfuellt? */
export function isSuccess(entry, target) {
  return entry.reps.length === entry.sets && entry.reps.every(r => r >= target);
}

/** Ab so vielen Wiederholungen im offenen letzten Satz gibt es den doppelten Schritt (AMRAP). */
export const AMRAP_GROSS = 10;

/**
 * Das Urteil ueber eine Uebung, je nach Progressionsmodell der Uebung:
 *   'steigen'  — Gewicht rauf
 *   'steigen2' — Gewicht rauf, doppelter Schritt (nur AMRAP)
 *   'halten'   — Gewicht bleibt, kein Fehler (nur Doppelte Progression)
 *   'fehler'   — Ziel verfehlt
 * `slot` traegt sets, reps (die Untergrenze, die zaehlt) und optional repsMax.
 * Ohne `progression` ist es die bisherige Regel: alles geschafft oder Fehler.
 */
export function bewerte(def, slot, reps) {
  if (!slot || !Array.isArray(reps) || reps.length !== slot.sets) return 'fehler';
  if (!reps.every(r => r >= slot.reps)) return 'fehler';
  const modell = (def && def.progression) || 'linear';
  if (modell === 'doppelt' && slot.repsMax > slot.reps) {
    return reps.every(r => r >= slot.repsMax) ? 'steigen' : 'halten';
  }
  if (modell === 'amrap') {
    const gross = (def && def.amrapGross) || AMRAP_GROSS;
    return reps[reps.length - 1] >= gross ? 'steigen2' : 'steigen';
  }
  return 'steigen';
}

/**
 * Eine Einheit auf den Zustand anwenden.
 * Erfolg  -> Gewicht + Steigerung, Fehlerzaehler auf 0
 * Fehler  -> Gewicht bleibt, Fehlerzaehler + 1
 * 3 Fehler-> Deload auf 90 %, Fehlerzaehler auf 0
 */
export function applyLog(state, config, log) {
  const next = JSON.parse(JSON.stringify(state)); // bewusst kein structuredClone: aeltere iOS-Safari kennen es nicht

  // Eine Anpassung setzt Arbeitsgewichte ausdruecklich neu — etwa wenn der
  // Wiedereinstieg zu vorsichtig angesetzt war. Sie steht als Log-Datei da
  // und ist damit reproduzierbar; state.json direkt zu ueberschreiben wuerde
  // die Ableitbarkeit zerstoeren, auf der alles andere aufbaut.
  if (log.type === 'anpassung') {
    // Ein Wechsel des Satzschemas (5x5 -> 3x5 -> 3x3) laesst das Gewicht
    // stehen und faengt die Plateau-Zaehlung neu an: auf der neuen Stufe
    // ist es ein neuer Anlauf.
    for (const [id, stufe] of Object.entries(log.schema || {})) {
      const l = next.lifts[id];
      if (!l) continue;
      if (stufe > 0) l.schema = stufe; else delete l.schema;
      l.fails = 0;
      delete l.deloads; delete l.deloadBei; delete l.gehalten;
    }
    // Tausch: eine Variante besetzt den Platz, oder die Grunduebung kehrt zurueck.
    for (const [slot, ziel] of Object.entries(log.tausch || {})) {
      const def = config.lifts[ziel];
      if (!config.lifts[slot] || !def || !next.lifts[ziel]) continue;
      if (ziel !== slot && def.ersetzt !== slot) continue;
      next.tausch = next.tausch || {};
      if (ziel === slot) delete next.tausch[slot]; else next.tausch[slot] = ziel;
      if (!Object.keys(next.tausch).length) delete next.tausch;
      const l = next.lifts[ziel];
      l.fails = 0;
      delete l.deloads; delete l.deloadBei; delete l.gehalten; delete l.rueckweg;
    }
    for (const [id, gewicht] of Object.entries(log.gewichte || {})) {
      const l = next.lifts[id];
      if (!l || !gewicht) continue;
      const gdef = config.lifts[id] || {};
      l.weight = Math.max(untergrenze(config, gdef), roundTo(gewicht, gdef.rounding || config.rounding));
      l.fails = 0;
      delete l.gehalten;
      // Ein Ziel oberhalb des neuen Gewichts eroeffnet den Rueckweg: bis
      // dorthin steigt jede erfolgreiche Einheit doppelt. Das Ziel steht im
      // Log, nicht nur im Zustand — sonst ginge es beim Neuberechnen verloren.
      const ziel = log.ziele && log.ziele[id];
      if (ziel > l.weight) l.rueckweg = roundTo(ziel, config.rounding);
      else delete l.rueckweg;
    }
    next.updated = new Date().toISOString();
    next.history = [...(next.history || []),
      { date: log.date, type: 'anpassung', grund: log.grund || '' }].slice(-100);
    return next;                                    // A/B-Wechsel unberuehrt
  }

  // Ein Max-Out ist ein Krafttest, kein Programmschritt. Er dreht den
  // A/B-Wechsel nicht weiter. Nur wenn du das Ergebnis ausdruecklich
  // uebernimmst, steht das im Log — und ist damit reproduzierbar.
  if (log.type === 'maxout') {
    // Ein Max-Out auf einen Pruefwert traegt `check` statt `lift`: Klimmzug,
    // Dip oder einseitige Arbeit haben kein Arbeitsgewicht, das steigen
    // koennte. Die Unterscheidung liegt im Feldnamen und nicht in einer
    // Abfrage, damit ein solcher Test die Progression per Bauart nicht
    // anfassen kann.
    const l = log.lift ? next.lifts[log.lift] : null;
    if (l && log.newWorking) {
      l.weight = Math.max(untergrenze(config, config.lifts[log.lift]), roundTo(log.newWorking, config.lifts[log.lift].rounding || config.rounding));
      l.fails = 0;
      delete l.rueckweg;
      delete l.deloads; delete l.deloadBei;   // neues Arbeitsgewicht, neue Rechnung
    }
    next.updated = new Date().toISOString();
    const eintrag = { date: log.date, type: 'maxout', weight: log.weight, reps: log.reps };
    if (log.check) eintrag.check = log.check; else eintrag.lift = log.lift;
    next.history = [...(next.history || []), eintrag].slice(-100);
    return next;
  }

  // Ein Talent geben ist Spiel, kein Training: nichts davon landet in Zustand oder Historie.
  if (log.type === 'talent') return next;

  // Ein WOD ist Beiwerk, kein Programmschritt: es taucht in der Historie auf,
  // darf aber weder Arbeitsgewichte noch den A/B-Wechsel anfassen. Sonst
  // wuerde eine Spasseinheit die Progression verschieben.
  if (log.type && log.type !== 'strength') {
    next.updated = new Date().toISOString();
    // Physio steht nicht in der Historie: die fasst nur 100 Eintraege, taegliche
    // Physio wuerde dort das Training verdraengen. Nur die vollen Tage zaehlen.
    if (log.type === 'physio') {
      if (log.vollstaendig) next.physioTage = [...new Set([...(next.physioTage || []), log.date])].sort().slice(-400);
      return next;
    }
    const eintrag = log.type === 'mobility' ? { date: log.date, type: 'mobility', uebung: log.uebung || '' }
      : log.type === 'checkin' ? { date: log.date, type: 'checkin', ja: !!log.ja }
      : { date: log.date, type: log.type, label: log.label || 'WOD', ...(log.type === 'kurs' ? { kurs: log.kurs || 'kettlebell', woche: log.woche, tag: log.tag, bewertung: log.bewertung } : {}) };
    next.history = [...(next.history || []), eintrag].slice(-100);
    return next;
  }

  for (const entry of log.lifts) {
    const def = config.lifts[entry.lift];
    const cur = next.lifts[entry.lift];
    if (!def || !cur) continue;

    // Alte Logs kennen nur `success`; neue tragen zusaetzlich `bewertung`.
    // Ohne Bewertung gilt die bisherige Regel, damit alte Einheiten
    // denselben Zustand ergeben wie vorher.
    const urteil = entry.bewertung || (entry.success ? 'steigen' : 'fehler');
    const rnd = def.rounding || config.rounding;

    if (urteil === 'halten') {
      // Doppelte Progression, Wiederholungen zwischen Unter- und Obergrenze:
      // kein Fehler, aber noch kein Grund fuer mehr Gewicht.
      cur.weight = entry.weight;
      cur.fails = 0;
    } else if (urteil !== 'fehler') {
      // `halten: n` — ein Gewicht n-mal schaffen, bevor es steigt. Nur ein
      // normaler Erfolg zaehlt; ein grosser AMRAP-Satz darf direkt weiter.
      const n = def.halten || 1;
      if (n > 1 && urteil === 'steigen' && !cur.rueckweg) {
        cur.gehalten = (cur.gehalten || 0) + 1;
        if (cur.gehalten < n) { cur.weight = entry.weight; cur.fails = 0; continue; }
      }
      delete cur.gehalten;
      // Auf dem Rueckweg nach einer Pause der doppelte Schritt, aber nie
      // ueber das Gewicht vor der Pause hinaus: verlorene Kraft kommt
      // schneller zurueck als neue entsteht — neue bleibt beim normalen Tempo.
      const schritt = (cur.rueckweg || urteil === 'steigen2') ? def.increment * 2 : def.increment;
      let neu = roundTo(entry.weight + schritt, rnd);
      if (cur.rueckweg) {
        if (neu >= cur.rueckweg) { neu = Math.max(cur.rueckweg, roundTo(entry.weight + def.increment, rnd)); delete cur.rueckweg; }
      }
      cur.weight = neu;
      cur.fails = 0;
    } else {
      // Ein Fehlversuch heisst: der Rueckweg war zu schnell. Ab hier gilt
      // wieder die normale Mechanik mit Fehlerzaehler und Deload.
      delete cur.rueckweg;
      delete cur.gehalten;
      cur.fails += 1;
      if (cur.fails >= config.deload.afterFails) {
        // Plateau-Zaehlung: Ein Deload an einem hoeheren Gewicht als der
        // vorige heisst, dazwischen ging es voran — dann ist es wieder der
        // erste. Wer zweimal am selben (oder niedrigeren) Gewicht haengt,
        // steckt fest (siehe schemaVorschlaege).
        cur.deloads = cur.deloadBei !== undefined && entry.weight > cur.deloadBei + 1e-9 ? 1 : (cur.deloads || 0) + 1;
        cur.deloadBei = entry.weight;
        cur.weight = Math.max(untergrenze(config, def), roundTo(entry.weight * config.deload.factor, rnd));
        cur.fails = 0;
      }
    }
  }
  next.next = log.workout === 'A' ? 'B' : 'A';
  next.derivedFrom = (next.derivedFrom || 0) + 1;
  next.updated = new Date().toISOString();
  next.history = [...(next.history || []), { date: log.date, workout: log.workout, type: 'strength' }].slice(-100);
  return next;
}

/* ===================================================================
   Deload nach einer Pause.

   Faustregeln aus der Trainingspraxis, keine Messwerte an einer Person:
   Maximalkraft haelt sich in den ersten zwei Wochen ohne Training
   weitgehend, danach geht es spuerbar bergab, nach sechs Wochen sind
   auch Technik und Sehnen wieder ein Thema. Die Stufen folgen dem.

   Gezaehlt wird ab der letzten KRAFTeinheit. Jam, Unplugged und Max-Out
   setzen keinen Reiz, der das 5x5-Gewicht an der Stange haelt.        */

/** Ab so vielen Tagen gilt eine Luecke als Pause — auch fuer die Ansage. */
export const PAUSE_AB = 14;

export const PAUSE_STUFEN = [
  { ab: 42, faktor: 0.7 },
  { ab: 21, faktor: 0.8 },
  { ab: PAUSE_AB, faktor: 0.9 }   // derselbe Faktor wie der Deload nach Fehlversuchen
];

const tageZwischen = (von, bis) =>
  Math.round((Date.parse(`${bis}T00:00:00Z`) - Date.parse(`${von}T00:00:00Z`)) / 86400000);

/**
 * Der Vorschlag nach einer Pause — oder null.
 *
 * Null heisst: keine Krafteinheit bisher (die Ersteinrichtung ist keine
 * Pause), die Luecke ist kuerzer als PAUSE_AB, oder fuer diese Pause wurde
 * schon angepasst. Letzteres ist der wichtige Fall: wer den Vorschlag
 * uebernimmt und die Einheit dann abbricht, steht beim naechsten Start vor
 * derselben Pause und bekaeme sonst ein zweites Mal -10 %.
 */
export function pausenDeload(state, config, heute = new Date()) {
  const hist = (state && state.history) || [];
  let letzteKraft = -1;
  for (let i = hist.length - 1; i >= 0; i--) {
    if (hist[i].type === 'strength') { letzteKraft = i; break; }
  }
  if (letzteKraft < 0) return null;
  // Ein Schemawechsel ist keine Antwort auf die Pause — er laesst die
  // Gewichte stehen und darf den Vorschlag nicht verschlucken.
  if (hist.slice(letzteKraft + 1).some(h => h.type === 'anpassung' && h.grund !== 'schema')) return null;

  const seit = hist[letzteKraft].date;
  const tage = tageZwischen(seit, ymd(heute));
  const stufe = PAUSE_STUFEN.find(s => tage >= s.ab);
  if (!stufe) return null;

  const bar = config.bar || 20;
  const schritt = config.rounding || 2.5;
  const gewichte = {};
  for (const id of Object.keys(config.lifts || {})) {
    const l = state.lifts && state.lifts[id];
    if (!l || !(l.weight > 0)) continue;
    // Abwaerts runden: ein Deload, der durch Rundung kleiner ausfaellt als
    // angesagt, ist keiner.
    const nachher = Math.max(bar, Math.floor((l.weight * stufe.faktor + 1e-9) / schritt) * schritt);
    if (nachher < l.weight) gewichte[id] = { vorher: l.weight, nachher };
  }
  if (!Object.keys(gewichte).length) return null;

  return {
    tage, seit,
    faktor: stufe.faktor,
    prozent: Math.round((1 - stufe.faktor) * 100),
    gewichte
  };
}

/** Aus dem Vorschlag der Log-Eintrag, der ihn umsetzt. */
export function pausenAnpassung(vorschlag, heute = new Date()) {
  const gewichte = {}, ziele = {};
  for (const [id, g] of Object.entries(vorschlag.gewichte)) {
    gewichte[id] = g.nachher;
    ziele[id] = g.vorher;
  }
  return {
    date: ymd(heute),
    type: 'anpassung',
    grund: 'pause',
    tage: vorschlag.tage,
    faktor: vorschlag.faktor,
    finished: heute.toISOString(),
    gewichte, ziele
  };
}

/**
 * Uebungen, die es in der Config gibt, aber noch nicht im Zustand — etwa
 * eine neue Variante, die gerade angelegt wurde. Sie starten mit ihrem
 * `start`; bestehende bleiben unberuehrt.
 */
export function ergaenzeLifts(state, config) {
  const next = JSON.parse(JSON.stringify(state));
  next.lifts = next.lifts || {};
  for (const [id, l] of Object.entries(config.lifts || {})) {
    if (!next.lifts[id]) next.lifts[id] = { weight: l.start, fails: 0 };
  }
  return next;
}

/** Vollstaendige Neuberechnung aus allen Logs — die tragende Invariante. */
export function deriveState(config, logs) {
  // Bei gleichem Datum entscheidet die Uhrzeit. Ohne diesen Stichentscheid
  // haengt das Ergebnis von der Dateireihenfolge ab — und eine Anpassung am
  // selben Tag wuerde je nach Zufall vor oder nach der Einheit greifen.
  const zeit = l => l.finished || l.started || '';
  const sorted = [...logs].sort((a, b) =>
    a.date.localeCompare(b.date) || zeit(a).localeCompare(zeit(b)));
  return sorted.reduce((s, log) => applyLog(s, config, log), initialState(config));
}

/** Was steht heute an? Gewichte und Satzschema aus dem aktuellen Zustand. */
export function planWorkout(state, config, which = state.next) {
  return {
    workout: which,
    lifts: config.workouts[which].map(slot => {
      const id = aktivFuer(state, slot.lift, config);
      const zustand = state.lifts[id], def = config.lifts[id];
      const s = schemaFuer(slot, zustand.schema);
      return {
        lift: id,
        ...(id !== slot.lift ? { slot: slot.lift } : {}),
        ...(def.art && def.art !== 'stange' ? { art: def.art } : {}),
        name: def.name,
        weight: zustand.weight,
        sets: s.sets,
        reps: s.reps,
        ...(slot.repsMax > s.reps ? { repsMax: slot.repsMax } : {}),
        fails: zustand.fails
      };
    })
  };
}

/* ===================================================================
   Nach 5x5. Lineare Steigerung endet irgendwann: zweimal am selben
   Gewicht in den Deload heisst, mehr Volumen pro Einheit ist gerade
   nicht drin. Der klassische naechste Schritt ist weniger Volumen bei
   weiter steigendem Gewicht — 5x5, dann 3x5, dann 3x3. Kreuzheben mit
   einem Satz geht von 1x5 auf 1x3.

   Nichts davon passiert von selbst. Die App schlaegt vor, du entscheidest,
   und die Entscheidung steht als Anpassung im Log.                    */

/** Ab so vielen Deloads ohne neues Hoch gilt ein Lift als festgefahren. */
export const PLATEAU_DELOADS = 2;

/** Die Stufen fuer eine Uebung: ihr eigenes Schema, dann 3xN, dann 3x3. */
export function schemaStufen(slot) {
  // Doppelte Progression hat ihre eigene Mechanik; Satzschema-Stufen kaemen ihr in die Quere.
  if (slot.repsMax > slot.reps) return [{ sets: slot.sets, reps: slot.reps }];
  const stufen = [];
  for (const s of [
    { sets: slot.sets, reps: slot.reps },
    { sets: Math.min(slot.sets, 3), reps: slot.reps },
    { sets: Math.min(slot.sets, 3), reps: Math.min(slot.reps, 3) }
  ]) {
    if (!stufen.some(x => x.sets === s.sets && x.reps === s.reps)) stufen.push(s);
  }
  return stufen;
}

/** Saetze und Wiederholungen fuer eine Uebung auf Stufe n — nie ueber die letzte hinaus. */
export function schemaFuer(slot, stufe = 0) {
  const stufen = schemaStufen(slot);
  return stufen[Math.min(Math.max(0, stufe || 0), stufen.length - 1)];
}

/** Wiederholungen eines Plan-Eintrags: "5" oder "8–12" bei Doppelter Progression. */
export const repsText = l => l.repsMax > l.reps ? `${l.reps}–${l.repsMax}` : `${l.reps}`;

/** "5×5", "3×5", "1×3" */
export const schemaText = s => `${s.sets}×${s.reps}`;

/** Wie viele Stufen hat ein Lift — ueber alle Workouts, in denen er vorkommt. */
export function stufenAnzahl(config, liftId) {
  let n = 1;
  for (const slots of Object.values(config.workouts || {})) {
    for (const slot of slots) if (slot.lift === liftId) n = Math.max(n, schemaStufen(slot).length);
  }
  return n;
}

/** Das Schema eines Lifts zum Anzeigen — aus seinem ersten Vorkommen. */
export function liftSchema(config, liftId, stufe = 0) {
  for (const slots of Object.values(config.workouts || {})) {
    const slot = slots.find(s => s.lift === liftId);
    if (slot) return schemaFuer(slot, stufe);
  }
  return null;
}

/**
 * Welche Lifts auf die naechste Stufe sollten: zweimal ohne neues Hoch in
 * den Deload, und es gibt noch eine Stufe. Leere Liste, wenn nichts klemmt.
 */
export function schemaVorschlaege(state, config) {
  const out = [];
  for (const id of Object.keys(config.lifts || {})) {
    const l = state.lifts && state.lifts[id];
    if (!l || !((l.deloads || 0) >= PLATEAU_DELOADS)) continue;
    const jetzt = l.schema || 0;
    if (jetzt + 1 >= stufenAnzahl(config, id)) continue;
    out.push({
      lift: id, stufe: jetzt + 1, deloads: l.deloads, bei: l.deloadBei,
      von: liftSchema(config, id, jetzt), nach: liftSchema(config, id, jetzt + 1)
    });
  }
  return out;
}

/** Der Log-Eintrag fuer einen Schemawechsel. `stufen`: { liftId: stufe } */
export function schemaAnpassung(stufen, heute = new Date()) {
  return {
    date: ymd(heute),
    type: 'anpassung',
    grund: 'schema',
    finished: heute.toISOString(),
    schema: { ...stufen }
  };
}

const DAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

/** ISO-Wochennummer, weil der Plan wochenweise gedacht ist. */
export function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const start = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((t - start) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** Montag der Woche, in der d liegt. */
export function mondayOf(d) {
  const m = new Date(d);
  m.setHours(0, 0, 0, 0);
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return m;
}

// Ein fester Montag als Nullpunkt. Welcher, ist gleichgueltig — er muss nur
// nie wieder wandern, sonst verschiebt sich die Radrotation rueckwirkend.
const RAD_EPOCHE = new Date(1970, 0, 5);

/**
 * Die wievielte Kalenderwoche seit dem Nullpunkt. Ueber den Absolutabstand
 * gerundet, damit die Sommerzeit-Stunde nicht danebenhaut.
 */
function wocheSeitEpoche(monday) {
  return Math.round((monday - RAD_EPOCHE) / 604800000);
}

/**
 * Die Woche wird nicht gespeichert, sondern aus config + state erzeugt.
 * Damit kann sie nie mit dem Zustand auseinanderlaufen.
 *
 * Welche Radeinheit ansteht, haengt am Kalender, nicht an der Historie:
 * frueher zaehlte `state.history.length` mit, also verschob jede geloggte
 * Krafteinheit die Radeinheit desselben Dienstags. Der Plan fuer ein festes
 * Datum aenderte sich damit rueckwirkend — und weil `fehlendeEvents` beim
 * Abgleich mit intervals.icu ersatzweise ueber Datum plus Name geht, legte
 * "Plan in Kalender" danach einen zweiten Eintrag fuer denselben Tag an.
 */
export function planWeek(state, config, today = new Date()) {
  const monday = mondayOf(today);
  const todayKey = ymd(today);
  let workout = state.next;

  // Eine von Hand geschriebene config.json ist selten vollstaendig. Fehlt
  // die Wochenplanung, ist das kein Grund, den ganzen Startbildschirm
  // sterben zu lassen — dann steht die Woche eben leer und alles andere
  // funktioniert weiter. Ohne Radeinheiten im Vorrat werden Radslots
  // uebersprungen statt an einer leeren Liste zu scheitern.
  const slots = (config.week && Array.isArray(config.week.slots)) ? config.week.slots : [];
  const rides = Array.isArray(config.rides) ? config.rides : [];

  // Der Startpunkt der Radrotation kommt aus der Kalenderwoche, nicht aus
  // der Historie — sonst verschiebt jede geloggte Krafteinheit die
  // Radeinheit desselben Dienstags.
  let radIndex = wocheSeitEpoche(monday) *
    (slots.filter(s => s && s.type === 'ride').length || 1);

  return slots.filter(slot => slot && (slot.type !== 'ride' || rides.length)).map(slot => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + (slot.day - 1));
    const key = ymd(date);
    // Nur Krafteinheiten kommen aus der eigenen Historie. Ob eine Radeinheit
    // gefahren wurde, weiss allein intervals.icu — sonst haekelt eine
    // Krafteinheit am Dienstag die Radeinheit desselben Tages ab.
    const done = slot.type === 'strength' &&
      (state.history || []).some(h => h.date === key && (h.type || 'strength') === 'strength');

    const item = {
      date: key,
      day: DAYS[date.getDay()],
      // Zusaetzlich als Zahl, damit die Oberflaeche den Tag in der
      // gewaehlten Sprache beschriften kann. `day` bleibt, weil der
      // Zustand und die Tests darauf aufbauen.
      tagNr: date.getDay(),
      type: slot.type,
      isToday: key === todayKey,
      isPast: key < todayKey,
      done
    };

    if (slot.type === 'strength') {
      item.label = `Workout ${workout}`;
      item.detail = config.workouts[workout].map(s => config.lifts[aktivFuer(state, s.lift, config)].name).join(' · ');
      item.workout = workout;
      if (!done) workout = workout === 'A' ? 'B' : 'A';
    } else {
      const n = rides.length;
      const ride = rides[((radIndex++ % n) + n) % n];
      item.label = ride.label;
      item.detail = ride.detail;
    }
    return item;
  });
}

/**
 * Was vom Rad noch in den Kalender soll: die Radeinheiten dieser Woche, die
 * noch nicht gefahren sind, auf Tagen ab heute. Kraft kommt nicht mehr in den
 * Kalender — die Woche hat Plaetze statt Termine, und ein fester Krafttermin
 * bliebe dort unerledigt stehen.
 *
 * `gefahren`: an wie vielen Tagen dieser Woche schon gefahren wurde; so viele
 * Radeinheiten gelten als erledigt, in der Reihenfolge des Plans. Eine
 * Einheit bleibt auf ihrem Plantag, wenn der heute oder spaeter ist (heute
 * nur, wenn `heuteFrei`), sonst rutscht sie auf den naechsten freien Tag bis
 * Sonntag. Bleibt kein Tag, entfaellt sie. Die Kennung bleibt `Datum + ride`,
 * damit der Abgleich mit dem Kalender nichts doppelt anlegt.
 */
export function offeneRadTermine(state, config, { gefahren = 0, heuteFrei = true } = {}, heute = new Date()) {
  const tag = ymd(heute), montag = mondayOf(heute);
  const frei = Array.from({ length: 7 }, (_, i) => { const d = new Date(montag); d.setDate(montag.getDate() + i); return ymd(d); })
    .filter(d => d > tag || (d === tag && heuteFrei));
  const offen = planWeek(state, config, heute).filter(s => s.type === 'ride').slice(Math.max(0, gefahren));
  const vergeben = new Set(), out = [];
  // Erst die, die auf ihrem Tag bleiben koennen — sonst nimmt ein verschobener ihnen den Tag weg.
  const bleiben = new Set(offen.filter(s => frei.includes(s.date) && !vergeben.has(s.date) && vergeben.add(s.date)));
  for (const s of offen) {
    let datum = s.date;
    if (!bleiben.has(s)) {
      datum = frei.find(d => !vergeben.has(d));
      if (!datum) continue;
      vergeben.add(datum);
    }
    out.push({ ...s, date: datum, isToday: datum === tag, isPast: false, verschoben: datum !== s.date });
  }
  return out.sort((x, y) => x.date.localeCompare(y.date));
}

export function ymd(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function fmtWeight(w) {
  return (Number.isInteger(w) ? w : w.toFixed(1)) + ' kg';
}

/**
 * Geschaetztes Einer-Maximum. Brzycki liegt im Bereich 2-6 Wiederholungen
 * naeher, Epley darueber — deshalb wird umgeschaltet statt eine Formel fuer
 * alles zu benutzen. Ueber 12 Wiederholungen wird jede Schaetzung Kaffeesatz,
 * dann gibt es bewusst keine.
 */
export function e1rm(weight, reps) {
  if (!weight || !reps || reps < 1 || reps > 12) return null;
  if (reps === 1) return weight;
  const wert = reps <= 6
    ? weight * 36 / (37 - reps)          // Brzycki
    : weight * (1 + reps / 30);          // Epley
  return Math.round(wert * 10) / 10;
}

/** Welche Formel steckt dahinter — damit die App nicht orakelt. */
export function e1rmFormel(reps) {
  if (!reps || reps < 1 || reps > 12) return null;
  return reps === 1 ? 'gemessen' : reps <= 6 ? 'Brzycki' : 'Epley';
}

/** Arbeitsgewicht fuer 5x5 aus einem Maximum. Konservativ mit 80 %. */
export function arbeitsgewichtAus(max1rm, rounding = 2.5, bar = 20) {
  if (!max1rm) return null;
  return Math.max(bar, roundTo(max1rm * 0.8, rounding));
}

/* ---------------------------------------------------------------
   Plattenrechner. Rechnen zwischen zwei Sätzen ist die häufigste
   Quelle für falsch beladene Stangen — und im Studio steht man
   ohnehin schon unter Zeitdruck.                                  */

export const STANDARD_SCHEIBEN = [25, 20, 15, 10, 5, 2.5, 1.25];

/**
 * Die Scheiben, die ueberall liegen.
 *
 * 20/10/5/2,5/1,25 ist die durchgehend halbierbare Reihe — wer olympische
 * Scheiben hat, hat diese fuenf. 25er und 15er gibt es auch, aber eben
 * nicht in jedem Studio, und genau daran scheitert ein Plattenplan, der
 * 25+15 sagt, wenn an der Stange nur 20er liegen.
 *
 * Deshalb steht die Alternative daneben, statt sie je Studio einstellbar
 * zu machen: welche Scheiben gerade da sind, sieht man schneller, als man
 * es pflegen wuerde.
 */
export const GAENGIGE_SCHEIBEN = [20, 10, 5, 2.5, 1.25];

/**
 * Scheiben pro Seite, absteigend. Gibt null zurück, wenn sich das
 * Gewicht mit den vorhandenen Scheiben nicht exakt laden lässt —
 * lieber ehrlich nichts anzeigen als eine Zahl erfinden.
 */
export function platten(gewicht, config = {}) {
  const bar = config.bar || 20;
  const vorrat = [...(config.plates || STANDARD_SCHEIBEN)].sort((a, b) => b - a);
  if (gewicht < bar) return null;
  if (gewicht === bar) return [];

  let rest = Math.round(((gewicht - bar) / 2) * 1000) / 1000;
  const out = [];
  for (const p of vorrat) {
    while (rest >= p - 1e-9) {
      out.push(p);
      rest = Math.round((rest - p) * 1000) / 1000;
    }
  }
  return rest < 1e-9 ? out : null;
}

/** "2×20 + 5 + 2,5" — kurz genug für eine Zeile unter der Übung. */
/**
 * Dieselbe Last nur aus den gaengigen Scheiben — oder null.
 *
 * Null heisst eines von beidem: Die Hauptloesung kommt ohnehin schon ohne
 * 25er und 15er aus (dann waere eine zweite Zeile dieselbe Zeile), oder
 * aus den vorhandenen gaengigen Scheiben laesst sich die Last gar nicht
 * bilden. In beiden Faellen gibt es nichts zu zeigen — es braucht also
 * keinen Schwellenwert, ab dem sich die Alternative "lohnt".
 */
export function plattenGaengig(gewicht, config = {}) {
  const haupt = platten(gewicht, config);
  if (!haupt || !haupt.length) return null;
  const vorrat = [...(config.plates || STANDARD_SCHEIBEN)].filter(p => GAENGIGE_SCHEIBEN.includes(p));
  if (!vorrat.length) return null;
  const rein = platten(gewicht, { ...config, plates: vorrat });
  if (!rein || !rein.length) return null;
  return rein.join() === haupt.join() ? null : rein;
}

/** Text der Alternative, oder null. */
export function plattenGaengigText(gewicht, config = {}) {
  const p = plattenGaengig(gewicht, config);
  return p ? alsText(p) : null;
}

/** Aus einer Scheibenliste "2×20 + 5". */
function alsText(p) {
  const zaehler = new Map();
  for (const g of p) zaehler.set(g, (zaehler.get(g) || 0) + 1);
  return [...zaehler].map(([g, n]) => (n > 1 ? `${n}×${g}` : `${g}`)).join(' + ');
}

export function plattenText(gewicht, config = {}) {
  const p = platten(gewicht, config);
  if (p === null) return null;
  if (!p.length) return 'leere Stange';
  return alsText(p);
}

/**
 * Aufwärmsätze zum Arbeitsgewicht. Absteigende Wiederholungen bei
 * steigender Last: warm werden, ohne vor dem ersten Arbeitssatz
 * schon Körner zu lassen.
 */
export function waermsaetze(arbeit, config = {}) {
  const bar = config.bar || 20;
  const step = config.rounding || 2.5;
  const saetze = [{ weight: bar, reps: 5, saetze: 2, anteil: 0 }];
  if (arbeit <= bar + step) return saetze;

  for (const [anteil, reps] of [[0.55, 5], [0.7, 3], [0.85, 2]]) {
    const w = Math.max(bar, roundTo(arbeit * anteil, step));
    if (w >= arbeit) continue;
    if (saetze.some(s => s.weight === w)) continue;
    saetze.push({ weight: w, reps, saetze: 1, anteil });
  }
  return saetze;
}

/**
 * Wattbereich aus FTP-Anteilen. "88-93 % FTP" ist eine Anweisung,
 * "205-217 W" ist eine Zahl, die man am Rad einstellen kann.
 */
export function wattBereich(anteile, eftp) {
  if (!eftp || !Array.isArray(anteile) || anteile.length !== 2) return null;
  const von = Math.round(eftp * anteile[0]);
  const bis = Math.round(eftp * anteile[1]);
  return von === bis ? `${von} W` : `${von}–${bis} W`;
}
