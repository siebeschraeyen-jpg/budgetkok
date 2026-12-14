// Promo's die je zelf ingeeft, omgerekend naar wat je echt betaalt.
// promo = { id, product, winkel, soort, waarde, vanaf, van, tot }
import { afrond } from './budget.js';

export const SOORTEN = { prijs: 'Nieuwe prijs', korting: '% korting', '1+1': '1+1 gratis', '2+1': '2+1 gratis', tweede: '2e aan -50%' };

/** Wat betaal je voor n pakken? `prijs` is de normale prijs van één pak in die winkel. */
export function pakkenKost(prijs, promo, n) {
  switch (promo?.soort) {
    case 'prijs': return afrond(n * promo.waarde);
    case 'korting': return n >= (promo.vanaf ?? 1) ? afrond(n * prijs * (1 - promo.waarde / 100)) : afrond(n * prijs);
    case '1+1': return afrond((n - Math.floor(n / 2)) * prijs);
    case '2+1': return afrond((n - Math.floor(n / 3)) * prijs);
    case 'tweede': return afrond((n - Math.floor(n / 2) / 2) * prijs);
    default: return afrond(n * prijs);
  }
}

/** Hoeveel pakken neem je best als je er n nodig hebt? Een extra pak enkel als je er niet meer voor betaalt. */
export function slimAantal(prijs, promo, n) {
  let beste = n, kost = pakkenKost(prijs, promo, n);
  for (let m = n + 1; m <= n + 3; m++) { const k = pakkenKost(prijs, promo, m); if (k <= kost + 1e-9) { kost = k; beste = m; } }
  return beste;
}

/**
 * Goedkoopste manier om n pakken te kopen op winkelmoment `wanneer` (weeknummer of 'nu').
 * rij = { prijs, winkel, promos?: { [wanneer]: [{ winkel, prijs, promo }] } }
 */
export function inkoop(rij, wanneer, n) {
  let best = { n, kost: n * rij.prijs, winkel: rij.winkel };
  for (const o of rij.promos?.[wanneer] ?? []) {
    const m = slimAantal(o.prijs, o.promo, n), kost = pakkenKost(o.prijs, o.promo, m);
    // Even duur maar met een gratis pak erbij? Dan neem je de promo.
    if (kost < best.kost - 1e-9 || (kost <= best.kost + 0.005 && m > best.n)) best = { n: m, kost, winkel: o.winkel, promo: o.promo };
  }
  return best;
}

export const geldig = (promo, dag) => promo.van <= dag && dag <= promo.tot;

const num = (x) => String(x).replace('.', ',');
export function promoTekst(p) {
  if (p.soort === 'prijs') return `€${p.waarde.toFixed(2).replace('.', ',')} per pak`;
  if (p.soort === 'korting') return `-${num(p.waarde)}%${p.vanaf > 1 ? ` vanaf ${p.vanaf} stuks` : ''}`;
  return SOORTEN[p.soort] ?? '';
}

const datum = (x) => /^\d{4}-\d\d-\d\d$/.test(x);
/** Is dit een bruikbare promo? Ook gebruikt bij het terugzetten van een back-up. */
export const promoOk = (p) => !!p && typeof p === 'object' && typeof p.id === 'string' && Object.hasOwn(SOORTEN, p.soort) && datum(p.van) && datum(p.tot) && p.van <= p.tot &&
  (p.soort === 'prijs' ? p.waarde > 0 && p.waarde < 1000 : p.soort === 'korting' ? p.waarde > 0 && p.waarde < 100 && [1, 2, 3, 4].includes(p.vanaf ?? 1) : true);
