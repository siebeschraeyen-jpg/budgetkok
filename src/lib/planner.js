// De planner: greedy start + simulated annealing.
// Elke maaltijd is een "vakje" (dag + type). We vullen eerst alles goedkoop in en ruilen daarna
// duizenden keren één recept. Verbeteringen houden we, kleine verslechteringen soms ook, zodat we
// niet vastlopen. Alleen een plan binnen budget kan winnen; bestaat dat niet, dan tonen we het goedkoopste.
import { past, isVeggie } from './koken.js';
import { weekdag, plusDagen } from './datum.js';

import { TYPES, inhoud } from './maaltijd.js';
export { TYPES };

/** Voorspelbare toevalsgenerator (mulberry32), zodat tests herhaalbaar zijn. */
const toeval = (a) => () => {
  a |= 0; a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/**
 * Hoeveel pakken van één product moet je kopen?
 * gebruik = [{ dag, hoeveel }] gesorteerd op dag. Je winkelt één keer per 7 dagen.
 * Restjes blijven bruikbaar zolang het product vers blijft.
 */
export function koop(product, gebruik, voorraad = 0) {
  let eigen = voorraad, rest = 0, totDag = -1, pakken = 0, uitVoorraad = 0, weg = 0;
  const weken = {};
  for (const { dag, hoeveel } of gebruik) {
    let nodig = hoeveel;
    const e = Math.min(eigen, nodig); eigen -= e; nodig -= e; uitVoorraad += e;
    if (dag > totDag) { weg += rest; rest = 0; }
    const r = Math.min(rest, nodig); rest -= r; nodig -= r;
    if (nodig > 1e-6) {
      const n = Math.ceil(nodig / product.pak - 1e-9), week = Math.floor(dag / 7);
      pakken += n; weken[week] = (weken[week] ?? 0) + n;
      rest += n * product.pak - nodig;
      totDag = week * 7 + Math.max(product.vers, 6);
    }
  }
  return { pakken, weken, uitVoorraad, over: rest, weg };
}

/** Alles wat je nog moet kopen voor de maaltijden vanaf `vanaf` die nog niet gekookt zijn. */
export function bereken({ maaltijden, recepten, producten, prijzen, voorraad, vanaf = 0, personen = 1 }) {
  const gebruik = {};
  maaltijden.forEach((dag, d) => {
    if (d < vanaf) return;
    for (const t of TYPES) {
      const m = dag[t]; if (!m?.r || m.klaar) continue;
      for (const [id, hoeveel] of Object.entries(inhoud(recepten[m.r], m, personen))) (gebruik[id] ??= []).push({ dag: d, hoeveel });
    }
  });
  const items = []; let totaal = 0, eigenWaarde = 0; const eenheidskost = {};
  for (const id in gebruik) {
    const p = producten[id], k = koop(p, gebruik[id], voorraad[id]), { prijs, winkel } = prijzen[id];
    const som = gebruik[id].reduce((s, g) => s + g.hoeveel, 0);
    totaal += k.pakken * prijs; eigenWaarde += (k.uitVoorraad / p.pak) * prijs; eenheidskost[id] = (k.pakken * prijs) / som;
    const weken = Object.entries(k.weken);
    weken.forEach(([week, n], i) => items.push({ id, week: +week, n, kost: n * prijs, winkel, over: i === weken.length - 1 ? k.over : 0 }));
  }
  return { items, totaal: Math.round(totaal * 100) / 100, eigenWaarde, eenheidskost };
}

export const maaltijdKost = (recept, eenheidskost, m = null, personen = 1) =>
  Object.entries(inhoud(recept, m, personen)).reduce((s, [i, h]) => s + h * (eenheidskost[i] ?? 0), 0);

const mag = (opt, r, type, dag) =>
  r.type.includes(type) && past(r, opt) &&
  !(opt.vegdagen?.length && opt.vegdagen.includes(weekdag(plusDagen(opt.start, dag))) && !isVeggie(r, opt.producten));

/**
 * Mag recept `rid` op dag d bij maaltijd t? kijk(dag, type) geeft het recept dat daar nu staat.
 * Nooit twee keer hetzelfde op één dag. Middag- en avondmaal komen de dag erna enkel terug met
 * meal-prep, en enkel als het recept bewaart.
 */
const HOOFD = ['middag', 'avond'];
const botst = (opt, kijk, d, t, rid) => {
  for (const x of TYPES) if (x !== t && kijk(d, x) === rid) return true;
  if (!HOOFD.includes(t) || (opt.mealprep && opt.recepten[rid].bewaartDagen >= 1)) return false;
  return HOOFD.some((x) => kijk(d - 1, x) === rid || kijk(d + 1, x) === rid);
};
/**
 * opt: { recepten, producten, prijzen, voorraad, toestellen, dagen, eten, budget, start, niet, maxtijd, vegdagen, mealprep,
 *        vanaf, huidig, betaald, zaad, stappen }
 * huidig = vorige maaltijden; wat `vast` of `klaar` is, of vóór `vanaf` ligt, blijft staan.
 */
export function maakPlan(opt) {
  const { recepten, producten, prijzen, voorraad = {}, dagen, eten, vanaf = 0, huidig = [], betaald = 0, personen = 1, straf = {}, eerst = {} } = opt;
  const W = { prijs: 1, verspilling: 1, variatie: 1, ...opt.gewicht };
  const budget = Math.max(0, opt.budget - betaald), rnd = toeval(opt.zaad ?? 1), lijst = Object.values(recepten);
  const vakken = [], leeg = [], weg = [];
  for (let d = 0; d < dagen; d++) for (const t of TYPES) {
    if (!eten.includes(t)) continue;
    const oud = huidig[d]?.[t];
    if (oud?.uit) { weg.push({ d, t, m: oud }); continue; }
    if (d < vanaf || oud?.klaar) { if (oud) vakken.push({ d, t, m: oud, blijft: true, telt: false }); continue; }
    if (oud?.vast) { vakken.push({ d, t, m: oud, blijft: true, telt: true }); continue; }
    const keuze = lijst.filter((r) => mag(opt, r, t, d)).map((r) => r.id);
    if (keuze.length) vakken.push({ d, t, keuze, telt: true, ...(oud?.p ? { p: oud.p } : {}) }); else leeg.push({ d, t });
  }
  const plek = new Map(vakken.map((v, i) => [v.d + v.t, i])), vrij = vakken.map((v, i) => i).filter((i) => !vakken[i].blijft);

  const keuzes = vakken.map((v) => v.m?.r ?? null);
  const gebruik = {}, kost = {}; // per product
  let totaal = 0, zacht = 0, deel = 0; // deel = kost naar rato van wat je echt opeet
  const groepen = {};
  for (const r of lijst) groepen[r.id] = new Set(Object.keys(r.ingredienten).map((i) => producten[i].groep).filter(Boolean));

  const herbereken = (id) => {
    const oud = kost[id] ?? { e: 0, z: 0, d: 0 }, g = gebruik[id];
    let nieuw = { e: 0, z: 0, d: 0 };
    if (g?.length) {
      const p = producten[id], k = koop(p, g, voorraad[id]), prijs = prijzen[id].prijs, pp = prijs / p.pak;
      const bederft = p.vers < 21;
      let teLaat = 0;
      if (p.vers < 6) for (const x of g) if (x.dag % 7 >= p.vers) teLaat++;
      nieuw = { e: k.pakken * prijs, z: -(eerst[id] ? 2.5 : 0.7) * k.uitVoorraad * pp + (bederft ? 0.5 : 0.08) * (k.over + k.weg) * pp + 1.2 * teLaat,
        d: (g.reduce((s, x) => s + x.hoeveel, 0) - k.uitVoorraad) * pp };
    }
    kost[id] = nieuw; totaal += nieuw.e - oud.e; zacht += nieuw.z - oud.z; deel += nieuw.d - oud.d;
  };
  const zet = (i, rid) => {
    const v = vakken[i], oud = keuzes[i], geraakt = new Set();
    if (v.telt) {
      const wat = (r) => inhoud(recepten[r], v.m ?? v, personen);
      if (oud) for (const id in wat(oud)) { const g = gebruik[id]; g.splice(g.findIndex((x) => x.i === i), 1); geraakt.add(id); }
      if (rid) for (const [id, hoeveel] of Object.entries(wat(rid))) {
        const g = (gebruik[id] ??= []); let p = g.length; while (p && g[p - 1].dag > v.d) p--;
        g.splice(p, 0, { i, dag: v.d, hoeveel }); geraakt.add(id);
      }
    }
    keuzes[i] = rid; for (const id of geraakt) herbereken(id);
  };
  // vaste maaltijden eerst meetellen
  vakken.forEach((v, i) => { if (v.blijft) { keuzes[i] = null; zet(i, v.m.r); } });

  const GEWICHT = { ontbijt: 0.5, middag: 2.5, snack: 0.8, avond: 5, dessert: 1 };
  // Elk menu krijgt andere voorkeuren, zodat "nieuw menu" ook echt iets anders geeft.
  const zin = Object.fromEntries(lijst.map((r) => [r.id, rnd() * 4 - (Object.keys(eerst).some((i) => i in r.ingredienten) ? 5 : 0)]));
  const variatie = () => {
    let s = 0; const teller = {}, dag = {};
    for (let i = 0; i < vakken.length; i++) {
      const r = keuzes[i]; if (!r) continue; const { d, t } = vakken[i]; s += (zin[r] * GEWICHT[t]) / 5 + (straf[r] ?? 0) * Math.max(0.3, GEWICHT[t] / 5);
      const n = (teller[r] = (teller[r] ?? 0) + 1); if (n > 1) s += GEWICHT[t] * (n - 1) * W.variatie;
      const b = plek.get(d - 1 + t); if (b !== undefined && keuzes[b] === r) s += opt.mealprep && t === 'middag' ? -1 : GEWICHT[t] * 2;
      const g = (dag[d] ??= new Set()); for (const x of groepen[r]) g.add(x);
    }
    for (const d in dag) s += (dag[d].has('eiwit') ? 0 : 1.5) + (dag[d].has('groente') ? 0 : 1.5) + (dag[d].has('zetmeel') ? 0 : 1);
    return s;
  };
  // Zolang er ruimte is in je budget, telt afwisseling zwaarder dan een paar euro besparen.
  const score = (zuinig) => {
    const over = Math.max(0, totaal - budget);
    return zuinig ? totaal + 0.25 * deel + 0.02 * variatie() : 0.08 * W.prijs * totaal + 0.7 * Math.max(0, totaal - 0.85 * budget) + W.verspilling * zacht + variatie() + (over > 0.001 ? 20 + over * 8 : 0);
  };
  const kijk = (d, t) => keuzes[plek.get(d + t)];
  const mogelijk = (i, rid) => !botst(opt, kijk, vakken[i].d, vakken[i].t, rid);

  const greedy = (willekeur) => {
    for (const i of vrij) zet(i, null);
    for (const i of vrij) {
      let best = null, laagst = Infinity;
      for (const rid of vakken[i].keuze) {
        if (!mogelijk(i, rid)) continue;
        zet(i, rid); const s = score(!willekeur) + rnd() * willekeur; if (s < laagst) { laagst = s; best = rid; }
      }
      zet(i, best ?? vakken[i].keuze[0]);
    }
  };
  let beste = null, goedkoopste = null;
  const noteer = (s) => {
    if (totaal <= budget + 0.001 && (!beste || s < beste.s - 1e-9)) beste = { s, k: [...keuzes] };
    if (!goedkoopste || totaal < goedkoopste.e - 1e-9) goedkoopste = { e: totaal, k: [...keuzes] };
  };
  const koel = (stappen, zuinig) => {
    let nu = score(zuinig); const heet = zuinig ? 1.2 : 3, koud = 0.03;
    noteer(score(false));
    for (let n = 0; n < stappen && vrij.length; n++) {
      const temp = heet * (koud / heet) ** (n / stappen), i = vrij[(rnd() * vrij.length) | 0], keuze = vakken[i].keuze, oud = keuzes[i];
      let rid = keuze[(rnd() * keuze.length) | 0];
      if (rnd() < 0.3) { const x = keuzes[vrij[(rnd() * vrij.length) | 0]]; if (keuze.includes(x)) rid = x; }
      if (rid === oud || !mogelijk(i, rid)) continue;
      zet(i, rid); const s = score(zuinig);
      if (s <= nu || rnd() < Math.exp((nu - s) / temp)) { nu = s; if (!zuinig || totaal < goedkoopste.e) noteer(zuinig ? score(false) : s); }
      else zet(i, oud);
    }
  };
  const stappen = opt.stappen ?? Math.min(9000, 2500 + vrij.length * 120);
  for (const w of [0, 2]) { greedy(w); koel(stappen, false); }
  for (let poging = 0; poging < 6 && !beste; poging++) { greedy(poging); koel(stappen * 2, true); }
  if (!beste && goedkoopste) { goedkoopste.k.forEach((r, i) => { if (!vakken[i].blijft) zet(i, r); }); koel(stappen, true); }

  const eind = beste ?? goedkoopste;
  const maaltijden = Array.from({ length: dagen }, () => ({}));
  vakken.forEach((v, i) => { maaltijden[v.d][v.t] = v.blijft ? { ...v.m } : { r: eind.k[i], ...(v.p ? { p: v.p } : {}) }; });
  for (const { d, t, m } of weg) maaltijden[d][t] = { ...m };
  const som = bereken({ maaltijden, recepten, producten, prijzen, voorraad, vanaf, personen });
  const tekort = Math.max(0, Math.round((som.totaal + betaald - opt.budget) * 100) / 100);
  return { maaltijden, totaal: som.totaal, haalbaar: tekort === 0, tekort, leeg };
}

/** Alternatieven voor één maaltijd, het goedkoopste plan eerst. */
export function alternatieven(opt, d, t) {
  const { huidig, recepten } = opt, nu = huidig[d][t]?.r;
  return Object.values(recepten)
    .filter((r) => r.id !== nu && mag(opt, r, t, d) && !botst(opt, (dag, type) => huidig[dag]?.[type]?.r, d, t, r.id))
    .map((r) => {
      const maaltijden = huidig.map((dag, i) => (i === d ? { ...dag, [t]: { r: r.id, ...(dag[t]?.p ? { p: dag[t].p } : {}) } } : dag));
      return { r: r.id, totaal: bereken({ ...opt, maaltijden }).totaal };
    })
    .sort((a, b) => a.totaal - b.totaal);
}

/** Wisselt twee maaltijden van hetzelfde type tussen dagen. */
export const verplaats = (maaltijden, van, naar, t) =>
  maaltijden.map((dag, i) => (i === van ? { ...dag, [t]: maaltijden[naar][t] } : i === naar ? { ...dag, [t]: maaltijden[van][t] } : dag));
