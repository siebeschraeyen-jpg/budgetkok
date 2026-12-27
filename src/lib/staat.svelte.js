import basis from '../../data/basisprijzen.json';
import receptData from '../../data/recepten.json';
import * as opslag from './opslag.js';
import { vandaag, verschil, toon, plusDagen } from './datum.js';
import { afrond, budgetVoorPeriode, onthoudBedrag } from './budget.js';
import { prijsBij, prijstabel, kiesWinkels } from './prijzen.js';
import { verboden, voorPersonen } from './dieet.js';
import { maandVan, metOverdracht, overzicht, voorstel, historiek, zonderTicket, maakGeschat } from './maand.js';
import { bereken, alternatieven, verplaats, TYPES } from './planner.js';
import { inhoud } from './maaltijd.js';
import infoData from '../../data/productinfo.json';
import { metAllergeen, voeding } from './voeding.js';
import { straffen, gewichten } from './strategie.js';
import { wijzig, draaiTerug, bijnaOp } from './voorraad.js';
import { herkomst, vergelijk, tweeWinkels } from './winkelvergelijk.js';
import { tel } from './geld.js';

export const producten = Object.fromEntries(basis.producten.map((p) => [p.id, p]));
export const recepten = Object.fromEntries(receptData.recepten.map((r, nr) => [r.id, { ...r, nr }]));
export const info = infoData.producten;
export const voedingsbron = { naam: infoData.bron, url: infoData.url };
const VAST = { producten: new Set(Object.keys(producten)), recepten: new Set(Object.keys(recepten)) };
export const factoren = basis.winkels;
export const eur = (x) => '€' + x.toFixed(2).replace('.', ',');
export const eurKort = (x) => (x % 1 ? eur(x) : '€' + x);

/* ---------- wat bewaard wordt ---------- */
const standaard = () => ({
  versie: 2, klaar: false, thema: null,
  toestellen: [], voorraad: {}, winkels: [], maxWinkels: 2,
  budget: { bedrag: null, modus: 'periode', dagen: 7, eten: ['avond'] }, snel: [],
  niet: [], maxtijd: 30, mealprep: false, vegdagen: [],
  prijzen: {}, personen: 1, dieet: 'alles', plan: null, wacht: [],
  maanden: {}, tickets: [],
  // sinds versie 2
  tab: 'overzicht', allergie: [], strategie: 'prijs', doel: { kcal: null, eiwit: null }, fav: [], scores: {}, notities: {},
  eigenRecepten: [], eigenProducten: [], prijsdatum: {}, nietbij: {}, ritkost: 2, overdracht: false,
  voorraadinfo: {}, log: [], verspild: [], extra: [],
});
export const S = $state(standaard());
/** Vervangt alles door de gegevens uit een back-up. */
export function zetTerug(staat) { Object.assign(S, standaard(), { thema: S.thema, versie: 2 }, staat); laadEigen(); }

/** Zet je eigen recepten en producten tussen de vaste. */
export function laadEigen() {
  for (const id in producten) if (!VAST.producten.has(id)) { delete producten[id]; delete info[id]; }
  for (const id in recepten) if (!VAST.recepten.has(id)) delete recepten[id];
  for (const p of S.eigenProducten) { producten[p.id] = $state.snapshot(p); info[p.id] = { ...(p.allergenen ? { allergenen: [...p.allergenen] } : { onbekend: true }), ...(p.per100 ? { per100: { ...p.per100 } } : {}) }; }
  for (const r of S.eigenRecepten) recepten[r.id] = $state.snapshot(r);
  D.catalogus++;
}

let gewist = false;
export async function laad() {
  try { const oud = await opslag.lees(); if (oud) Object.assign(S, oud); delete S.promos; S.versie = 2; laadEigen(); } catch (e) { console.warn('Opslag niet beschikbaar', e); }
  let wacht, eerste = true, vuil = false;
  // Staat de app in twee tabbladen open, dan neemt het andere tabblad elke wijziging over in plaats van ze te overschrijven.
  const kanaal = globalThis.BroadcastChannel ? new BroadcastChannel('smartplate') : null;
  if (kanaal) kanaal.onmessage = async () => { if (vuil) return; const x = await opslag.lees().catch(() => null); if (!x || vuil) return; stil = JSON.stringify(x); Object.assign(S, standaard(), x); laadEigen(); };
  let stil = '';
  const schrijf = () => { if (gewist || !vuil) return; vuil = false; return opslag.bewaar($state.snapshot(S)).then(() => kanaal?.postMessage(1)).catch(() => zeg('Bewaren lukt niet op dit toestel')); };
  $effect.root(() => {
    $effect(() => {
      const nu = JSON.stringify(S); // volgt elke wijziging
      if (nu === stil) { stil = ''; return; }
      if (eerste) { eerste = false; return; }
      vuil = true; clearTimeout(wacht); wacht = setTimeout(schrijf, 150);
    });
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(wacht); schrijf(); } else D.vandaag = vandaag(); });
}

/* ---------- scherm ---------- */
export const ui = $state({ dag: 0, laag: null, toast: '', actie: null, bezig: false, meer: false });
export const naar = (tab) => { S.tab = tab; ui.meer = false; document.querySelector('.scr')?.scrollTo?.(0, 0); };
let toastTijd;
/** Korte melding. actie = { tekst, doe }, bijvoorbeeld om iets ongedaan te maken. */
export function zeg(t, actie = null) { ui.toast = t; ui.actie = actie; clearTimeout(toastTijd); toastTijd = setTimeout(() => { ui.toast = ''; ui.actie = null; }, actie ? 7000 : 2600); }
export const ongedaan = (doe) => ({ tekst: 'Ongedaan maken', doe: () => { doe(); ui.toast = ''; ui.actie = null; } });
// Een laag krijgt een plek in de geschiedenis, zodat de terugknop van je gsm hem sluit.
export function open(soort, extra = {}) { if (!ui.laag) history.pushState({ laag: 1 }, ''); ui.laag = { soort, ...extra }; }
export function sluit() { if (!ui.laag) return; ui.laag = null; if (history.state?.laag) history.back(); }
addEventListener('popstate', () => { ui.laag = null; });

/* ---------- afgeleid ---------- */
const D = $state({ vandaag: vandaag(), catalogus: 0 });
/** Prijs per pak. Verkoopt de winkel het niet, dan oneindig, zodat de planner die winkel overslaat. */
export const prijs = (p, w) => (S.nietbij[p.id]?.includes(w) ? Infinity : prijsBij(p, w, factoren, S.prijzen));
export const prijsBron = (id, w) => herkomst(S.prijzen[id]?.[w], S.prijsdatum[id]?.[w], D.vandaag);
const alles = Object.fromEntries([...VAST.producten].map((i) => [i, 1]));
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
const tabel = $derived.by(() => { D.catalogus; return prijstabel(producten, actieveWinkels, prijs); });
const rec = $derived.by(() => { D.catalogus; return { ...voorPersonen(recepten, S.personen) }; });
const alleRecepten = $derived.by(() => { D.catalogus; return Object.values(recepten); });
const nietEten = $derived.by(() => { D.catalogus; return [...new Set([...S.niet, ...verboden(S.dieet), ...metAllergeen(S.allergie, info)])]; });
const vanaf = $derived(S.plan ? Math.max(0, verschil(S.plan.start, D.vandaag)) : 0);
const som = $derived(S.plan ? bereken({ maaltijden: S.plan.maaltijden, recepten: rec, producten, prijzen: tabel, voorraad: S.voorraad, vanaf, personen: S.personen }) : null);
const mand = $derived.by(() => { const uit = {}; for (const i of som?.items ?? []) uit[i.id] = (uit[i.id] ?? 0) + i.n; return uit; });
const maandenNu = $derived(S.overdracht ? metOverdracht(S.maanden, S.tickets, D.vandaag) : S.maanden);
export const K = {
  get mand() { return mand; }, get lijst() { return alleRecepten; }, get niet() { return nietEten; }, get maand() { return +D.vandaag.slice(5, 7); },
  get bijnaOp() { return bijnaOp(S.voorraad, S.voorraadinfo, D.vandaag, 3); }, get catalogus() { return D.catalogus; },
  get prijzen() { return tabel; }, get recepten() { return rec; }, get dagen() { return dagen; }, get som() { return som; }, get vanaf() { return vanaf; }, get vandaag() { return D.vandaag; },
  get budget() { return S.plan ? budgetVoorPeriode(S.plan) : 0; },
  get totaal() { return S.plan ? afrond(som.totaal + S.plan.betaald) : 0; },
  get voorbij() { return !!S.plan && vanaf >= S.plan.dagen; },
  get eisen() { return { toestellen: S.toestellen, niet: nietEten, maxtijd: S.maxtijd }; },
};

/* ---------- maandbudget en kastickets ---------- */
const nieuwId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
/** Wat je volgens je menu in die maand nog uitgeeft. */
const geplandIn = (m) => (som?.items ?? []).reduce((s, i) => s + (maandVan(dagen[i.week] ?? D.vandaag) === m ? i.kost : 0), 0)
  + zonderTicket(S.plan).reduce((s, g) => s + (maandVan(g.dag ?? D.vandaag) === m ? g.kost : 0), 0);
export const maandOverzicht = (m) => overzicht({ maand: m, maanden: maandenNu, tickets: S.tickets, gepland: geplandIn(m), vandaag: D.vandaag });
export const overgedragen = (m) => (S.overdracht ? (maandenNu[m]?.overdracht ?? 0) : 0);
export const maandHistoriek = () => historiek({ maanden: S.maanden, tickets: S.tickets, vandaag: D.vandaag });
export const budgetVoorstel = (start, n) => voorstel({ maanden: maandenNu, tickets: S.tickets, los: zonderTicket(S.plan), start, dagen: n, vandaag: D.vandaag });

/** Past je maandbudget aan. Rekent je menu met dat maandbedrag, dan schuift het mee en blijven vaste maaltijden staan. */
export async function zetMaandbudget(m, bedrag) {
  S.maanden[m] = { budget: bedrag };
  if (S.plan?.modus === 'maand' && maandVan(S.plan.start) === m && S.plan.bedrag !== bedrag && !K.voorbij) {
    S.plan.bedrag = bedrag; if (await plan()) return zeg('Maandbudget bewaard, je menu is bijgewerkt');
  }
  zeg('Maandbudget bewaard');
}
export const losVoor = (winkel, tot = null) => zonderTicket(S.plan, { winkel, tot, vandaag: D.vandaag });
export function bewaarTicket({ id, datum, winkel, bedrag, cat = 'boodschappen', bon = false, nota = '' }) {
  const oud = S.tickets.find((t) => t.id === id), nr = id ?? nieuwId(), t = { id: nr, datum, winkel, bedrag, ...(cat !== 'boodschappen' ? { cat } : {}), ...(bon ? { bon: true } : {}), ...(nota ? { nota } : {}) };
  if (cat !== 'boodschappen') { if (oud) maakLos(id); }
  else if (oud && oud.winkel === winkel && (oud.cat ?? cat) === cat) { if (oud.geraamd) t.geraamd = oud.geraamd; }
  else {
    if (oud) maakLos(id);
    const mee = losVoor(winkel, datum), g = afrond(mee.reduce((s, x) => s + x.kost, 0));
    for (const x of mee) x.ticket = nr; if (g > 0) t.geraamd = g;
  }
  S.tickets = [...S.tickets.filter((x) => x.id !== nr), t]; return nr;
}
export const ticketId = nieuwId;
const maakLos = (id) => { for (const g of S.plan?.gekocht ?? []) if (g.ticket === id) delete g.ticket; };
export function wisTicket(id) {
  const oud = $state.snapshot(S.tickets), los = (S.plan?.gekocht ?? []).filter((g) => g.ticket === id).map((g) => g.sleutel);
  maakLos(id); S.tickets = S.tickets.filter((t) => t.id !== id);
  // De foto blijft bewaard zolang je de verwijdering nog kan terugdraaien.
  const weg = setTimeout(() => opslag.wisBon(id).catch(() => {}), 8000);
  zeg('Aankoop verwijderd', ongedaan(() => { clearTimeout(weg); S.tickets = oud; for (const g of S.plan?.gekocht ?? []) if (los.includes(g.sleutel)) g.ticket = id; }));
}

/* ---------- plannen ---------- */
const opties = (plan, prijzen) => $state.snapshot({
  recepten: rec, producten, prijzen, voorraad: S.voorraad, toestellen: S.toestellen, niet: nietEten, maxtijd: S.maxtijd,
  mealprep: S.mealprep, vegdagen: S.vegdagen, dagen: plan.dagen, eten: plan.eten, start: plan.start,
  budget: budgetVoorPeriode(plan), betaald: plan.betaald, huidig: plan.maaltijden, vanaf: Math.max(0, verschil(plan.start, D.vandaag)),
  zaad: (Math.random() * 1e9) | 0, personen: S.personen,
  straf: straffen(S.strategie, recepten, producten, info, +D.vandaag.slice(5, 7)), gewicht: gewichten(S.strategie),
  eerst: Object.fromEntries(bijnaOp(S.voorraad, S.voorraadinfo, D.vandaag, 5).map((x) => [x.id, true])),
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
    const m = plan.maaltijden[d]?.[t]; if (m?.vast || m?.klaar || m?.uit) continue;
    (plan.maaltijden[d] ??= {})[t] = { r: rid, vast: true, ...(m?.p ? { p: m.p } : {}) }; return d;
  }
  return -1;
}

/** Een gerecht met iets wat je niet (meer) eet, verdwijnt uit je menu, ook als het vaststond. */
const mag = (r) => !nietEten.some((i) => i in recepten[r].ingredienten);

/** nieuw = helemaal nieuw plan; anders herberekenen en vaste maaltijden houden. */
export async function plan({ nieuw = false, vorm = null } = {}) {
  if (ui.bezig) return false;
  ui.bezig = true;
  try {
    const p = $state.snapshot(S.plan);
    const basisPlan = nieuw || !p
      ? { start: vorm.start, betaald: 0, gekocht: [], maaltijden: [] } : { ...p };
    if (vorm?.personen) S.personen = vorm.personen;
    if (vorm) Object.assign(basisPlan, { bedrag: vorm.bedrag, modus: vorm.modus, dagen: vorm.dagen, eten: TYPES.filter((t) => vorm.eten.includes(t)) });
    basisPlan.maaltijden = Array.from({ length: basisPlan.dagen }, (_, d) => Object.fromEntries(Object.entries(basisPlan.maaltijden[d] ?? {}).filter(([t, m]) => basisPlan.eten.includes(t) && (m.uit || m.klaar || mag(m.r)))));
    const gezet = []; if (nieuw || !p) for (const r of S.wacht) if (mag(r) && zetVast(basisPlan, r, Math.max(0, verschil(basisPlan.start, D.vandaag))) >= 0) gezet.push(r);
    const w = $state.snapshot(S.winkels), eerst = prijstabel(producten, kiesWinkels(alles, producten, w, S.maxWinkels, prijs), prijs);
    const uit = await reken(opties(basisPlan, eerst));
    // Nu we de lijst kennen: welke winkels zijn voor precies deze producten het goedkoopst?
    const kijk = (tabel) => bereken({ maaltijden: uit.maaltijden, recepten: rec, producten, prijzen: tabel, voorraad: S.voorraad, personen: S.personen, vanaf: Math.max(0, verschil(basisPlan.start, D.vandaag)) });
    const aantallen = {}; for (const i of kijk(eerst).items) aantallen[i.id] = (aantallen[i.id] ?? 0) + i.n;
    const winkels = kiesWinkels(aantallen, producten, w, S.maxWinkels, prijs), som = kijk(prijstabel(producten, winkels, prijs));
    if (nieuw) S.tickets.push(...maakGeschat(p, D.vandaag, nieuwId));
    if (vorm?.modus === 'maand' && (nieuw || !p || p.modus !== 'maand' || p.bedrag !== vorm.bedrag)) S.maanden[maandVan(basisPlan.start)] = { budget: vorm.bedrag };
    S.plan = { ...basisPlan, maaltijden: uit.maaltijden, winkels, bespaard: som.eigenWaarde };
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
    const nieuw = !S.wacht.includes(r.id); if (nieuw) S.wacht.push(r.id); zeg('Bewaard voor je volgende menu');
    return () => { if (nieuw) S.wacht = S.wacht.filter((x) => x !== r.id); };
  }
  const voor = $state.snapshot(S.plan.maaltijden), start = S.plan.start, d = zetVast(S.plan, r.id, vanaf);
  if (d < 0) { zeg(r.type.some((t) => S.plan.eten.includes(t)) ? 'Er is geen vrije plek meer in je menu' : 'Deze maaltijd staat uit in je menu'); return null; }
  zeg('Vast op ' + toon(plusDagen(S.plan.start, d), { weekday: 'long' }));
  clearTimeout(inPlan.t); inPlan.t = setTimeout(() => { if (K.totaal > K.budget) plan(); }, 1200);
  return () => { clearTimeout(inPlan.t); if (S.plan?.start === start && S.plan.dagen === voor.length) S.plan.maaltijden = voor; };
}

/**
 * Wat kost dit ongeveer? zuinig = het goedkoopste plan dat we vinden, ruim = met meer afwisseling, zonder op de prijs te letten.
 * Gerekend met jouw winkels, personen, toestellen, dieet en voorraad.
 */
export async function schat(vorm) {
  const p = { start: vorm.start, dagen: vorm.dagen, eten: TYPES.filter((t) => vorm.eten.includes(t)), maaltijden: Array.from({ length: vorm.dagen }, () => ({})), betaald: 0, modus: 'periode', bedrag: 0 };
  const w = $state.snapshot(S.winkels), o = { ...opties(p, prijstabel(producten, kiesWinkels(alles, producten, w, S.maxWinkels, prijs), prijs)), recepten: voorPersonen(recepten, vorm.personen), personen: vorm.personen, stappen: 2500 };
  const [a, b] = await Promise.all([reken({ ...o, budget: 0 }), reken({ ...o, budget: 1e6 })]);
  if (a.leeg.length) return { leeg: true };
  const zuinig = Math.ceil(Math.min(a.totaal, b.totaal)); return { zuinig, ruim: Math.max(zuinig + 1, Math.ceil(b.totaal)) };
}

/** Andere gerechten voor deze plek, met wat je hele menu ervan duurder of goedkoper wordt. */
export function keuzesVoor(d, t) {
  const o = opties(S.plan, tabel);
  return alternatieven(o, d, t).map((x) => ({ r: x.r, verschil: afrond(x.totaal - som.totaal), past: x.totaal + S.plan.betaald <= o.budget + 0.001 }));
}
const metOngedaan = (tekst, doe) => { const oud = $state.snapshot(S.plan.maaltijden), start = S.plan.start; doe(); zeg(tekst, ongedaan(() => { if (S.plan?.start === start && S.plan.maaltijden.length === oud.length) S.plan.maaltijden = oud; })); };
export const kies = (d, t, rid) => metOngedaan(recepten[rid].naam + ' staat in je menu', () => { const p = S.plan.maaltijden[d][t]?.p; S.plan.maaltijden[d][t] = { r: rid, vast: true, ...(p ? { p } : {}) }; });
export function zetPersonen(d, t, n) { const m = S.plan.maaltijden[d][t]; if (n === S.personen) delete m.p; else m.p = n; m.vast = true; }
export const eetUit = (d, t) => metOngedaan('Je eet die maaltijd niet thuis', () => { S.plan.maaltijden[d][t] = { uit: true }; });
export async function weerThuis(d, t) { delete S.plan.maaltijden[d][t]; if (await plan()) zeg('Er staat weer een gerecht in je menu'); }
export function wissel(d, t, van, naar) { const m = S.plan.maaltijden[d][t]; m.wissel = { ...m.wissel, [van]: naar }; if (naar === van) delete m.wissel[van]; if (!Object.keys(m.wissel).length) delete m.wissel; m.vast = true; }
export function dupliceer(d, t, naarD) { metOngedaan('Gekopieerd naar ' + toon(plusDagen(S.plan.start, naarD), { weekday: 'long' }), () => { const { klaar, ...m } = $state.snapshot(S.plan.maaltijden[d][t]); S.plan.maaltijden[naarD][t] = { ...m, vast: true }; }); }
export function wisMenu() { const oud = $state.snapshot(S.plan); S.tickets.push(...maakGeschat(oud, D.vandaag, nieuwId)); const n = S.tickets.length; S.plan = null; zeg('Je menu is gewist', ongedaan(() => { S.plan = oud; const los = maakGeschat(oud, D.vandaag, nieuwId).length; if (los && S.tickets.length === n) S.tickets = S.tickets.slice(0, n - los); })); }

export function naarDag(van, naar, t) {
  if (van === naar || naar < vanaf || S.plan.maaltijden[naar]?.[t]?.klaar) return false;
  S.plan.maaltijden = verplaats($state.snapshot(S.plan.maaltijden), van, naar, t);
  ui.dag = naar; zeg('Verplaatst naar ' + toon(plusDagen(S.plan.start, naar), { weekday: 'long' }));
  return true;
}

/* ---------- voorraad ---------- */
const vStaat = () => ({ voorraad: $state.snapshot(S.voorraad), info: $state.snapshot(S.voorraadinfo), log: $state.snapshot(S.log) });
const vZet = (x) => { S.voorraad = x.voorraad; S.voorraadinfo = x.info; S.log = x.log; };
export function zetVoorraad(id, h, reden = 'aangepast') { const nr = nieuwId(); vZet(wijzig(vStaat(), id, h, reden, { vandaag: D.vandaag, nr, vers: producten[id].vers })); return nr; }
export function terugInVoorraad(nr) { vZet(draaiTerug(vStaat(), nr, { vandaag: D.vandaag, nr: nieuwId() })); S.verspild = S.verspild.filter((x) => x.nr !== nr); }
export function gooiWeg(id, h) {
  const n = Math.min(h, S.voorraad[id] ?? 0); if (!(n > 0)) return;
  const nr = zetVoorraad(id, S.voorraad[id] - n, 'weggegooid'); S.verspild.push({ nr, dag: D.vandaag, id, h: n, waarde: afrond((n / producten[id].pak) * tabel[id].prijs) });
  zeg('Genoteerd als weggegooid', ongedaan(() => terugInVoorraad(nr)));
}

/* ---------- eigen recepten en producten ---------- */
export const nieuwEigenId = () => 'eigen-' + nieuwId();
export function bewaarRecept(r) { S.eigenRecepten = [...S.eigenRecepten.filter((x) => x.id !== r.id), r]; laadEigen(); }
export function wisRecept(id) {
  if (S.plan?.maaltijden.some((d) => Object.values(d).some((m) => m.r === id))) { zeg('Dit recept staat nog in je menu. Kies daar eerst iets anders.'); return false; }
  const oud = $state.snapshot(S.eigenRecepten); S.eigenRecepten = oud.filter((r) => r.id !== id); S.wacht = S.wacht.filter((x) => x !== id); laadEigen();
  zeg('Recept verwijderd', ongedaan(() => { S.eigenRecepten = oud; laadEigen(); })); return true;
}
export function bewaarProduct(p) { S.eigenProducten = [...S.eigenProducten.filter((x) => x.id !== p.id), p]; laadEigen(); }
export const favoriet = (id) => { wis(S.fav, id); zeg(S.fav.includes(id) ? 'Bij je favorieten gezet' : 'Uit je favorieten gehaald'); };

/** Wat een portie ongeveer kost: enkel de hoeveelheid die je gebruikt, niet het hele pak. */
export const portieKost = (r) => Object.entries(recepten[r.id].ingredienten).reduce((s, [i, h]) => s + (h / producten[i].pak) * tabel[i].prijs, 0);
export const voedingVan = (ingredienten, delen = 1) => { const v = voeding(ingredienten, producten, info); if (delen !== 1) for (const k of ['kcal', 'eiwit', 'koolhydraten', 'suiker', 'vet', 'verzadigd', 'vezel', 'zout']) v[k] = Math.round((v[k] / delen) * 10) / 10; return v; };
export const inhoudVan = (m) => (m?.r ? inhoud(rec[m.r], m, S.personen) : {});

/* ---------- winkels vergelijken en besparen ---------- */
const prijsOfNiet = (id, w) => { const x = prijs(producten[id], w); return Number.isFinite(x) ? x : null; };
export const vergelijkWinkels = (m = mand) => vergelijk(m, Object.keys(factoren), prijsOfNiet, (id, w) => prijsBron(id, w).zeker);
export const vergelijkTwee = (m = mand) => tweeWinkels(m, Object.keys(factoren), prijsOfNiet, S.ritkost);
/** Welke wissels maken je hele winkelmand het meest goedkoper? Eén voorstel per maaltijd, het grootste verschil eerst. */
export function besparingen(max = 4) {
  if (!S.plan || K.voorbij) return [];
  const o = opties(S.plan, tabel), uit = [], inMenu = new Set(S.plan.maaltijden.flatMap((x) => Object.values(x).map((m) => m.r)));
  S.plan.maaltijden.forEach((dag, d) => { if (d < vanaf) return; for (const t of TYPES) {
    const m = dag[t]; if (!m?.r || m.vast || m.klaar) continue;
    for (const a of alternatieven(o, d, t)) { const winst = afrond(som.totaal - a.totaal); if (winst >= 0.5 && !inMenu.has(a.r)) uit.push({ d, t, van: m.r, naar: a.r, winst }); }
  } });
  // Elk gerecht en elke plek hoogstens één keer.
  const plek = new Set(), naar_ = new Set(); return uit.sort((a, b) => b.winst - a.winst).filter((x) => !plek.has(x.d + x.t) && !naar_.has(x.naar) && plek.add(x.d + x.t) && naar_.add(x.naar)).slice(0, max);
}

/* ---------- eigen regels op de boodschappenlijst ---------- */
export function voegToe({ naam, prod = null, n = 1, prijs: p = null }) { S.extra.push({ id: nieuwId(), naam: naam.trim().slice(0, 60), n, af: false, ...(prod ? { prod } : {}), ...(p > 0 ? { prijs: p } : {}) }); }
export function vinkExtra(x) {
  x.af = !x.af; if (x.prod && producten[x.prod]) zetVoorraad(x.prod, (S.voorraad[x.prod] ?? 0) + (x.af ? 1 : -1) * x.n * producten[x.prod].pak, x.af ? 'gekocht' : 'niet gekocht');
}
export const extraPrijs = (x) => (x.prijs ?? (x.prod && tabel[x.prod] ? tabel[x.prod].prijs : null));
export const extraSom = (l) => tel(l.filter((x) => extraPrijs(x) !== null), (x) => extraPrijs(x) * x.n);
export function wisExtra(x) { const oud = $state.snapshot(S.extra); S.extra = S.extra.filter((y) => y.id !== x.id); zeg(x.naam + ' van je lijst gehaald', ongedaan(() => (S.extra = oud))); }
export function zetPrijs(id, w, p) { (S.prijzen[id] ??= {})[w] = afrond(p); (S.prijsdatum[id] ??= {})[w] = D.vandaag; }

/** Wist alles op dit toestel en begint opnieuw. */
export async function wisAlles() { gewist = true; await opslag.wisAlles(); location.reload(); }

/* ---------- winkelen en koken ---------- */
export function koopItem(it) {
  const b = producten[it.id], nr = S.plan.gekocht.findIndex((x) => x.sleutel === it.sleutel);
  if (nr >= 0) { // toch niet gekocht
    const [x] = S.plan.gekocht.splice(nr, 1);
    zetVoorraad(x.id, (S.voorraad[x.id] ?? 0) - x.n * b.pak, 'niet gekocht'); S.plan.betaald = afrond(S.plan.betaald - x.kost);
  } else {
    S.plan.gekocht.push({ ...it, dag: D.vandaag }); zetVoorraad(it.id, (S.voorraad[it.id] ?? 0) + it.n * b.pak, 'gekocht'); S.plan.betaald = afrond(S.plan.betaald + it.kost);
  }
}
/** Waar je was in de kookmodus, zodat je na een telefoontje of de terugknop kan verdergaan. */
export const kookstand = { id: null, tijd: 0, n: 0, timers: {} };
/** gebruikt = { product: hoeveel } om af te trekken, of null. */
export function gekookt(r, plek, gebruikt) {
  if (gebruikt) for (const id in gebruikt) if (S.voorraad[id]) zetVoorraad(id, S.voorraad[id] - gebruikt[id], 'gekookt');
  // Niet via je menu gestart? Staat het vandaag in je menu, dan telt het toch als gekookt.
  if (!plek && S.plan && !K.voorbij) { const d = verschil(S.plan.start, D.vandaag), t = d >= 0 && TYPES.find((x) => { const m = S.plan.maaltijden[d]?.[x]; return m?.r === r.id && !m.klaar; }); if (t) plek = { d, t }; }
  if (plek && S.plan?.maaltijden[plek.d]?.[plek.t]?.r === r.id) S.plan.maaltijden[plek.d][plek.t].klaar = true;
  zeg(gebruikt ? 'Je voorraad is bijgewerkt' : 'Smakelijk');
}

/* ---------- voorraadniveau: 1 bijna op, 2 half, 3 vol ---------- */
export const niveau = (id) => { const x = (S.voorraad[id] ?? 0) / producten[id].pak; return x <= 0 ? 0 : x < 0.35 ? 1 : x < 0.7 ? 2 : 3; };
export const zetNiveau = (id, n) => { zetVoorraad(id, n ? producten[id].pak * [0, 0.2, 0.5, 1][n] : 0, 'aangepast'); };
export const wis = (lijst, x) => { const i = lijst.indexOf(x); if (i < 0) lijst.push(x); else lijst.splice(i, 1); };

const DEEL = [[0.2, 'een handvol'], [0.26, '¼'], [0.35, '⅓'], [0.6, '½']];
export const hoeveel = (id, h) => { const e = producten[id].eenheid; return e !== 'st' ? `${Math.round(h)} ${e}` : h < 0.61 ? DEEL.find((x) => h <= x[0])[1] : String(Math.round(h * 2) / 2 || 1).replace(/\.5$/, '½'); };
export const pakTekst = (p) => (p.eenheid === 'st' ? (p.pak > 1 ? p.pak + ' stuks' : '') : p.pak >= 1000 ? p.pak / 1000 + (p.eenheid === 'g' ? ' kg' : ' l') : `${p.pak} ${p.eenheid}`).replace('.', ',');
