// Maandbudget, kastickets en historiek. Puur rekenwerk, zonder scherm.
// maanden = { 'JJJJ-MM': { budget } }, ticket = { id, datum, winkel, bedrag, geraamd?, geschat? }
import { afrond } from './budget.js';
import { tel, min } from './geld.js';
import { dagenInMaand, naarDatum, naarTekst, plusDagen, verschil } from './datum.js';

export const maandVan = (dag) => dag.slice(0, 7);
export const plusMaand = (m, n) => { const d = naarDatum(m + '-01'); d.setMonth(d.getMonth() + n); return maandVan(naarTekst(d)); };
export const laatsteDag = (m) => `${m}-${dagenInMaand(m + '-01')}`;
const som = tel;

/** Schuift wat vorige maand overbleef (of te veel uitgegeven werd) door. Enkel als die maand voorbij is en tickets heeft. */
export function metOverdracht(maanden, tickets, vandaag) {
  const uit = {}, nu = maandVan(vandaag);
  for (const m in maanden) {
    const v = plusMaand(m, -1), eigen = tickets.filter((t) => maandVan(t.datum) === v), b = maanden[v]?.budget;
    const mee = v < nu && b > 0 && eigen.length ? min(b, som(eigen, (t) => t.bedrag)) : 0;
    uit[m] = { budget: Math.max(0, tel([maanden[m].budget, mee])), overdracht: mee };
  }
  return uit;
}

/** Hoeveel dagen heeft de maand nog, vandaag meegerekend? */
export const dagenOver = (m, vandaag) => m < maandVan(vandaag) ? 0 : m > maandVan(vandaag) ? dagenInMaand(m + '-01') : verschil(vandaag, laatsteDag(m)) + 1;

/** Aankopen die afgevinkt zijn maar nog geen kasticket hebben. Met winkel en dag: enkel wat op dat ticket past. */
export const zonderTicket = (plan, { winkel = null, tot = null, vandaag = '' } = {}) =>
  (plan?.gekocht ?? []).filter((g) => !g.ticket && (!winkel || g.winkel === winkel) && (!tot || (g.dag ?? vandaag) <= tot));

/** gepland = wat je volgens je plan deze maand nog uitgeeft (nog te kopen, of gekocht zonder ticket). */
export function overzicht({ maand, maanden, tickets, gepland = 0, vandaag }) {
  const eigen = tickets.filter((t) => maandVan(t.datum) === maand).sort((a, b) => b.datum.localeCompare(a.datum));
  const budget = maanden[maand]?.budget ?? null, uitgegeven = som(eigen, (t) => t.bedrag), dagen = dagenOver(maand, vandaag);
  const over = budget === null ? null : afrond(budget - uitgegeven);
  return { maand, budget, uitgegeven, gepland: afrond(gepland), over, vrij: over === null ? null : afrond(over - gepland), dagen, perDag: over > 0 && dagen ? Math.floor((over / dagen) * 100) / 100 : 0, tickets: eigen };
}

/**
 * Voorstel voor een nieuw plan: het deel van je resterende maandbudget dat bij het aantal dagen hoort.
 * Loopt het plan door in de volgende maand, dan rekenen we voor die dagen met het budget van die maand
 * (of met het dagbedrag van deze maand als je dat nog niet koos). Geen maandbudget: geen voorstel.
 */
export function voorstel({ maanden, tickets, los = [], start, dagen, vandaag }) {
  const eerste = maandVan(start), basis = maanden[eerste]?.budget;
  if (!(basis > 0)) return null;
  const restVan = (m) => maanden[m].budget - som(tickets.filter((t) => maandVan(t.datum) === m), (t) => t.bedrag) - som(los.filter((g) => maandVan(g.dag ?? vandaag) === m), (g) => g.kost);
  const tel = {}; for (let d = 0; d < dagen; d++) { const m = maandVan(plusDagen(start, d)); tel[m] = (tel[m] ?? 0) + 1; }
  let totaal = 0;
  for (const m in tel) {
    if (!(maanden[m]?.budget > 0)) { totaal += (basis / dagenInMaand(start)) * tel[m]; continue; }
    const vanaf = m === eerste ? start : m + '-01';
    totaal += (Math.max(0, restVan(m)) / (verschil(vanaf, laatsteDag(m)) + 1)) * tel[m];
  }
  const bedrag = totaal >= 5 ? Math.floor(totaal + 1e-9) : Math.floor(totaal * 100 + 1e-6) / 100;
  return { bedrag: bedrag > 0 ? bedrag : null, rest: afrond(restVan(eerste)), maand: eerste };
}

/** Vorige maanden, nieuwste eerst, en wat je gemiddeld echt uitgaf (enkel maanden met een ticket). */
export function historiek({ maanden, tickets, vandaag }) {
  const nu = maandVan(vandaag), per = {};
  for (const t of tickets) { const m = maandVan(t.datum); per[m] = (per[m] ?? 0) + t.bedrag; }
  const lijst = [...new Set([...Object.keys(per), ...Object.keys(maanden)])].filter((m) => m < nu).sort().reverse()
    .map((maand) => ({ maand, budget: maanden[maand]?.budget ?? null, uitgegeven: afrond(per[maand] ?? 0) }));
  const echt = lijst.filter((x) => x.maand in per);
  return { lijst, aantal: echt.length, gemiddeld: echt.length ? afrond(echt.reduce((s, x) => s + x.uitgegeven, 0) / echt.length) : null };
}

/** Begin je een nieuw plan, dan worden aankopen zonder ticket geschatte tickets. Zo telt je maand ze toch mee. */
export function maakGeschat(plan, vandaag, id) {
  const per = {};
  for (const g of zonderTicket(plan)) { const datum = g.dag ?? vandaag, k = datum + g.winkel; (per[k] ??= { datum, winkel: g.winkel, bedrag: 0 }).bedrag += g.kost; }
  return Object.values(per).filter((t) => t.bedrag > 0.004).map((t) => { const b = afrond(t.bedrag); return { id: id(), ...t, bedrag: b, geraamd: b, geschat: true }; });
}

const isDatum = (x) => typeof x === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x);
const isBedrag = (x) => typeof x === 'number' && Number.isFinite(x) && x > 0 && x < 100000;
export const ticketOk = (t) => !!t && typeof t === 'object' && typeof t.id === 'string' && isDatum(t.datum) && typeof t.winkel === 'string' && isBedrag(t.bedrag) &&
  (t.geraamd === undefined || isBedrag(t.geraamd)) && (t.geschat === undefined || t.geschat === true) && (t.cat === undefined || ['boodschappen', 'buitenshuis', 'huishouden', 'andere'].includes(t.cat)) && (t.bon === undefined || t.bon === true) && (t.nota === undefined || (typeof t.nota === 'string' && t.nota.length <= 200));
export const maandOk = (m, x) => isDatum(m + '-01') && !!x && typeof x === 'object' && isBedrag(x.budget);
