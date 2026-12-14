import basis from '../../data/basisprijzen.json';
import receptData from '../../data/recepten.json';
import * as opslag from './opslag.js';
import { vandaag, verschil, toon, plusDagen } from './datum.js';
import { afrond, budgetVoorPeriode, onthoudBedrag } from './budget.js';
import { prijsBij, prijstabel, kiesWinkels } from './prijzen.js';
import { trekAf } from './koken.js';
import { geldig } from './promos.js';
import { maandVan, overzicht, voorstel, historiek, zonderTicket, maakGeschat } from './maand.js';
import { bereken, alternatieven, verplaats, TYPES } from './planner.js';

export const producten = Object.fromEntries(basis.producten.map((p) => [p.id, p]));
export const recepten = Object.fromEntries(receptData.recepten.map((r, nr) => [r.id, { ...r, nr }]));
export const lijstRecepten = Object.values(recepten);
export const factoren = basis.winkels;
export const eur = (x) => '€' + x.toFixed(2).replace('.', ',');
export const eurKort = (x) => (x % 1 ? eur(x) : '€' + x);

/* ---------- wat bewaard wordt ---------- */
export const S = $state({
  versie: 1, klaar: false, thema: null,
  toestellen: [], voorraad: {}, winkels: [], maxWinkels: 2,
  budget: { bedrag: null, modus: 'periode', dagen: 7, eten: [...TYPES] }, snel: [],
  niet: [], maxtijd: 30, mealprep: false, vegdagen: [],
  prijzen: {}, promos: [], plan: null, wacht: [],
  maanden: {}, tickets: [],
});

export async function laad() {
  try { const oud = await opslag.lees(); if (oud) Object.assign(S, oud); S.promos = S.promos.filter((p) => p.tot >= vandaag()); } catch (e) { console.warn('Opslag niet beschikbaar', e); }
  let wacht, eerste = true;
  const schrijf = () => opslag.bewaar($state.snapshot(S)).catch(() => zeg('Bewaren lukt niet op dit toestel'));
  $effect.root(() => {
    $effect(() => {
      JSON.stringify(S); // volgt elke wijziging
      if (eerste) { eerste = false; return; }
      clearTimeout(wacht); wacht = setTimeout(schrijf, 150);
    });
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(wacht); schrijf(); } else D.vandaag = vandaag(); });
}

/* ---------- scherm ---------- */
export const ui = $state({ tab: 'koken', dag: 0, laag: null, toast: '', bezig: false });
let toastTijd;
export function zeg(t) { ui.toast = t; clearTimeout(toastTijd); toastTijd = setTimeout(() => (ui.toast = ''), 2400); }
// Een laag krijgt een plek in de geschiedenis, zodat de terugknop van je gsm hem sluit.
export function open(soort, extra = {}) { if (!ui.laag) history.pushState({ laag: 1 }, ''); ui.laag = { soort, ...extra }; }
export function sluit() { if (!ui.laag) return; ui.laag = null; if (history.state?.laag) history.back(); }
addEventListener('popstate', () => { ui.laag = null; });

/* ---------- afgeleid ---------- */
const D = $state({ vandaag: vandaag() });
export const prijs = (p, w) => prijsBij(p, w, factoren, S.prijzen);
const alles = Object.fromEntries(Object.keys(producten).map((i) => [i, 1]));
const actieveWinkels = $derived.by(() => {
  const w = S.winkels.length ? [...S.winkels] : ['Aldi'];
  const uitPlan = S.plan?.winkels.filter((x) => w.includes(x));
  return uitPlan?.length ? uitPlan : kiesWinkels(alles, producten, w, S.maxWinkels, prijs);
});
/** Op welke dag doe je boodschappen? Eén keer per 7 dagen, en nooit in het verleden. */
const winkeldagen = (p, nu) => {
  const uit = { nu }; if (!p) return { nu, 0: nu };
  for (let w = 0; w * 7 < p.dagen; w++) { const d = plusDagen(p.start, w * 7); uit[w] = d > nu ? d : nu; }
  return uit;
};
const dagen = $derived(winkeldagen(S.plan, D.vandaag));
const tabel = $derived(prijstabel(producten, actieveWinkels, prijs, { promos: S.promos, dagen }));
const vanaf = $derived(S.plan ? Math.max(0, verschil(S.plan.start, D.vandaag)) : 0);
const som = $derived(S.plan ? bereken({ maaltijden: S.plan.maaltijden, recepten, producten, prijzen: tabel, voorraad: S.voorraad, vanaf }) : null);
export const K = {
  get prijzen() { return tabel; }, get dagen() { return dagen; }, get som() { return som; }, get vanaf() { return vanaf; }, get vandaag() { return D.vandaag; },
  get budget() { return S.plan ? budgetVoorPeriode(S.plan) : 0; },
  get totaal() { return S.plan ? afrond(som.totaal + S.plan.betaald) : 0; },
  get voorbij() { return !!S.plan && vanaf >= S.plan.dagen; },
  get eisen() { return { toestellen: S.toestellen, niet: S.niet, maxtijd: S.maxtijd }; },
};

/* ---------- maandbudget en kastickets ---------- */
const nieuwId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
/** Wat je volgens je plan in die maand nog uitgeeft. */
const geplandIn = (m) => (som?.items ?? []).reduce((s, i) => s + (maandVan(dagen[i.week] ?? D.vandaag) === m ? i.kost : 0), 0)
  + zonderTicket(S.plan).reduce((s, g) => s + (maandVan(g.dag ?? D.vandaag) === m ? g.kost : 0), 0);
export const maandOverzicht = (m) => overzicht({ maand: m, maanden: S.maanden, tickets: S.tickets, gepland: geplandIn(m), vandaag: D.vandaag });
export const maandHistoriek = () => historiek({ maanden: S.maanden, tickets: S.tickets, vandaag: D.vandaag });
export const budgetVoorstel = (start, n) => voorstel({ maanden: S.maanden, tickets: S.tickets, los: zonderTicket(S.plan), start, dagen: n, vandaag: D.vandaag });

/** Past je maandbudget aan. Rekent je plan met dat maandbedrag, dan schuift het mee en blijven vaste maaltijden staan. */
export async function zetMaandbudget(m, bedrag) {
  S.maanden[m] = { budget: bedrag };
  if (S.plan?.modus === 'maand' && maandVan(S.plan.start) === m && S.plan.bedrag !== bedrag && !K.voorbij) {
    S.plan.bedrag = bedrag; if (await plan()) return zeg('Maandbudget bewaard, je plan is bijgewerkt');
  }
  zeg('Maandbudget bewaard');
}
export const losVoor = (winkel, tot = null) => zonderTicket(S.plan, { winkel, tot, vandaag: D.vandaag });
export function bewaarTicket({ id, datum, winkel, bedrag }) {
  const oud = S.tickets.find((t) => t.id === id), nr = id ?? nieuwId(), t = { id: nr, datum, winkel, bedrag };
  if (oud && oud.winkel === winkel) { if (oud.geraamd) t.geraamd = oud.geraamd; }
  else {
    if (oud) maakLos(id);
    const mee = losVoor(winkel, datum), g = afrond(mee.reduce((s, x) => s + x.kost, 0));
    for (const x of mee) x.ticket = nr; if (g > 0) t.geraamd = g;
  }
  S.tickets = [...S.tickets.filter((x) => x.id !== nr), t];
}
const maakLos = (id) => { for (const g of S.plan?.gekocht ?? []) if (g.ticket === id) delete g.ticket; };
export function wisTicket(id) { maakLos(id); S.tickets = S.tickets.filter((t) => t.id !== id); }

/* ---------- plannen ---------- */
const opties = (plan, prijzen) => $state.snapshot({
  recepten, producten, prijzen, voorraad: S.voorraad, toestellen: S.toestellen, niet: S.niet, maxtijd: S.maxtijd,
  mealprep: S.mealprep, vegdagen: S.vegdagen, dagen: plan.dagen, eten: plan.eten, start: plan.start,
  budget: budgetVoorPeriode(plan), betaald: plan.betaald, huidig: plan.maaltijden, vanaf: Math.max(0, verschil(plan.start, D.vandaag)),
  zaad: (Math.random() * 1e9) | 0,
});
const reken = (opt) => new Promise((ok, fout) => {
  const w = new Worker(new URL('./planwerker.js', import.meta.url), { type: 'module' });
  w.onmessage = (e) => { ok(e.data); w.terminate(); };
  w.onerror = (e) => { fout(e); w.terminate(); };
  w.postMessage(opt);
});
/** Zet gekozen maaltijden (uit swipen) op de eerste vrije plek, vast. Geeft de dag terug, of -1. */
function zetVast(plan, rid, van) {
  for (let d = van; d < plan.dagen; d++) for (const t of TYPES) {
    if (!plan.eten.includes(t) || !recepten[rid].type.includes(t)) continue;
    const m = plan.maaltijden[d]?.[t]; if (m?.vast || m?.klaar) continue;
    (plan.maaltijden[d] ??= {})[t] = { r: rid, vast: true }; return d;
  }
  return -1;
}

/** nieuw = helemaal nieuw plan; anders herberekenen en vaste maaltijden houden. */
export async function plan({ nieuw = false, vorm = null } = {}) {
  if (ui.bezig) return false;
  ui.bezig = true;
  try {
    const p = $state.snapshot(S.plan);
    const basisPlan = nieuw || !p
      ? { start: vorm.start, betaald: 0, gekocht: [], maaltijden: [] } : { ...p };
    if (vorm) Object.assign(basisPlan, { bedrag: vorm.bedrag, modus: vorm.modus, dagen: vorm.dagen, eten: TYPES.filter((t) => vorm.eten.includes(t)) });
    basisPlan.maaltijden = Array.from({ length: basisPlan.dagen }, (_, d) => Object.fromEntries(Object.entries(basisPlan.maaltijden[d] ?? {}).filter(([t]) => basisPlan.eten.includes(t))));
    const gezet = []; if (nieuw || !p) for (const r of S.wacht) if (zetVast(basisPlan, r, Math.max(0, verschil(basisPlan.start, D.vandaag))) >= 0) gezet.push(r);
    const w = $state.snapshot(S.winkels), promo = { promos: $state.snapshot(S.promos), dagen: winkeldagen(basisPlan, D.vandaag) };
    // Promo's kunnen een andere winkel interessant maken. Daarom rekenen we ook plannen uit mét die winkels en houden we het beste.
    const basisSet = kiesWinkels(alles, producten, w, S.maxWinkels, prijs, promo), sets = [basisSet], telling = {};
    for (const p of promo.promos) if (w.includes(p.winkel) && !basisSet.includes(p.winkel) && Object.values(promo.dagen).some((d) => geldig(p, d))) telling[p.winkel] = (telling[p.winkel] ?? 0) + 1;
    for (const x of Object.keys(telling).sort((a, b) => telling[b] - telling[a]).slice(0, 3)) sets.push(kiesWinkels(alles, producten, w, S.maxWinkels, prijs, { ...promo, moet: x }));
    const zaad = (Math.random() * 1e9) | 0, tabelVoor = (set) => prijstabel(producten, set, prijs, promo);
    const kandidaten = await Promise.all(sets.map((set) => reken({ ...opties(basisPlan, tabelVoor(set)), zaad })));
    const n = kandidaten.reduce((b, k, i) => (k.tekort - kandidaten[b].tekort || k.score - kandidaten[b].score) < 0 ? i : b, 0), uit = kandidaten[n];
    // Nu we de lijst kennen: welke winkels zijn voor precies deze producten het goedkoopst?
    const kijk = (set) => bereken({ maaltijden: uit.maaltijden, recepten, producten, prijzen: tabelVoor(set), voorraad: S.voorraad, vanaf: Math.max(0, verschil(basisPlan.start, D.vandaag)) });
    const aantallen = {}; for (const i of kijk(sets[n]).items) (aantallen[i.id] ??= {})[i.week] = i.n;
    let winkels = kiesWinkels(aantallen, producten, w, S.maxWinkels, prijs, promo), som = kijk(winkels);
    const eerste = kijk(sets[n]); if (eerste.totaal < som.totaal) { winkels = sets[n]; som = eerste; }
    if (nieuw) S.tickets.push(...maakGeschat(p, D.vandaag, nieuwId));
    if (vorm?.modus === 'maand' && (nieuw || !p || p.modus !== 'maand' || p.bedrag !== vorm.bedrag)) S.maanden[maandVan(basisPlan.start)] = { budget: vorm.bedrag };
    S.plan = { ...basisPlan, maaltijden: uit.maaltijden, winkels, bespaard: som.eigenWaarde, promoWinst: som.promoWinst };
    S.wacht = S.wacht.filter((r) => !gezet.includes(r));
    if (vorm) { Object.assign(S.budget, { bedrag: vorm.bedrag, modus: vorm.modus, dagen: vorm.dagen, eten: [...vorm.eten] }); S.snel = onthoudBedrag($state.snapshot(S.snel), vorm.bedrag, vorm.modus); }
    if (nieuw || ui.dag >= S.plan.dagen) ui.dag = Math.min(vanaf, S.plan.dagen - 1);
    return true;
  } catch (e) { console.error(e); zeg('Plannen is mislukt, probeer opnieuw'); return false; }
  finally { ui.bezig = false; }
}

/** Geeft een functie terug die de keuze ongedaan maakt, of null als er geen plek was. */
export function inPlan(r) {
  if (!S.plan || K.voorbij) {
    const nieuw = !S.wacht.includes(r.id); if (nieuw) S.wacht.push(r.id); zeg('Bewaard voor je volgende plan');
    return () => { if (nieuw) S.wacht = S.wacht.filter((x) => x !== r.id); };
  }
  const voor = $state.snapshot(S.plan.maaltijden), start = S.plan.start, d = zetVast(S.plan, r.id, vanaf);
  if (d < 0) { zeg(r.type.some((t) => S.plan.eten.includes(t)) ? 'Er is geen vrije plek meer in je plan' : 'Deze maaltijd staat uit in je plan'); return null; }
  zeg('Vast op ' + toon(plusDagen(S.plan.start, d), { weekday: 'long' }));
  clearTimeout(inPlan.t); inPlan.t = setTimeout(() => { if (K.totaal > K.budget) plan(); }, 1200);
  return () => { clearTimeout(inPlan.t); if (S.plan?.start === start && S.plan.dagen === voor.length) S.plan.maaltijden = voor; };
}

let gezien = { plek: '', l: [] };
export function wissel(d, t) {
  const o = opties(S.plan, tabel), nu = S.plan.maaltijden[d][t].r, plek = d + t;
  if (gezien.plek !== plek) gezien = { plek, l: [] };
  gezien.l.push(nu);
  const alle = alternatieven(o, d, t), binnen = alle.filter((x) => x.totaal + S.plan.betaald <= o.budget + 0.001), bron = binnen.length ? binnen : alle.slice(0, 5);
  let z = bron.find((x) => !gezien.l.includes(x.r));
  if (!z) { gezien.l = [nu]; z = bron[0]; }
  if (!z) return zeg('Geen ander recept past bij je toestellen');
  S.plan.maaltijden[d][t] = { r: z.r };
  zeg('Gewisseld voor ' + recepten[z.r].naam.toLowerCase());
}
export function naarDag(van, naar, t) {
  if (van === naar || naar < vanaf || S.plan.maaltijden[naar]?.[t]?.klaar) return false;
  S.plan.maaltijden = verplaats($state.snapshot(S.plan.maaltijden), van, naar, t);
  ui.dag = naar; zeg('Verplaatst naar ' + toon(plusDagen(S.plan.start, naar), { weekday: 'long' }));
  return true;
}

/* ---------- winkelen en koken ---------- */
export function koopItem(it) {
  const b = producten[it.id], nr = S.plan.gekocht.findIndex((x) => x.sleutel === it.sleutel);
  if (nr >= 0) { // toch niet gekocht
    const [x] = S.plan.gekocht.splice(nr, 1);
    S.voorraad = trekAf($state.snapshot(S.voorraad), { [x.id]: x.n * b.pak }); S.plan.betaald = afrond(S.plan.betaald - x.kost);
  } else {
    S.plan.gekocht.push({ ...it, dag: D.vandaag }); S.voorraad[it.id] = (S.voorraad[it.id] ?? 0) + it.n * b.pak; S.plan.betaald = afrond(S.plan.betaald + it.kost);
  }
}
/** Waar je was in de kookmodus, zodat je na een telefoontje of de terugknop kan verdergaan. */
export const kookstand = { id: null, tijd: 0, n: 0, timers: {} };
/** gebruikt = { product: hoeveel } om af te trekken, of null. */
export function gekookt(r, plek, gebruikt) {
  if (gebruikt) S.voorraad = trekAf($state.snapshot(S.voorraad), gebruikt);
  // Niet via je plan gestart? Staat het vandaag in je plan, dan telt het toch als gekookt.
  if (!plek && S.plan && !K.voorbij) { const d = verschil(S.plan.start, D.vandaag), t = d >= 0 && TYPES.find((x) => { const m = S.plan.maaltijden[d]?.[x]; return m?.r === r.id && !m.klaar; }); if (t) plek = { d, t }; }
  if (plek && S.plan?.maaltijden[plek.d]?.[plek.t]?.r === r.id) S.plan.maaltijden[plek.d][plek.t].klaar = true;
  zeg(gebruikt ? 'Je voorraad is bijgewerkt' : 'Smakelijk');
}

/* ---------- voorraadniveau: 1 bijna op, 2 half, 3 vol ---------- */
export const niveau = (id) => { const x = (S.voorraad[id] ?? 0) / producten[id].pak; return x <= 0 ? 0 : x < 0.35 ? 1 : x < 0.7 ? 2 : 3; };
export const zetNiveau = (id, n) => { if (n) S.voorraad[id] = producten[id].pak * [0, 0.2, 0.5, 1][n]; else delete S.voorraad[id]; };
export const wis = (lijst, x) => { const i = lijst.indexOf(x); if (i < 0) lijst.push(x); else lijst.splice(i, 1); };

const DEEL = [[0.2, 'een handvol'], [0.26, '¼'], [0.35, '⅓'], [0.6, '½']];
export const hoeveel = (id, h) => { const e = producten[id].eenheid; return e !== 'st' ? `${h} ${e}` : h < 1 ? DEEL.find((x) => h <= x[0])[1] : String(h); };
export const pakTekst = (p) => (p.eenheid === 'st' ? (p.pak > 1 ? p.pak + ' stuks' : '') : p.pak >= 1000 ? p.pak / 1000 + (p.eenheid === 'g' ? ' kg' : ' l') : `${p.pak} ${p.eenheid}`).replace('.', ',');
