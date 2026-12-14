import { afrond } from './budget.js';
import { inkoop, geldig } from './promos.js';

/** Prijs van één pak in één winkel. Een eigen correctie gaat altijd voor. */
export function prijsBij(product, winkel, factoren, correcties = {}) {
  const eigen = correcties[product.id]?.[winkel];
  if (eigen > 0) return eigen;
  return product.winkelprijs?.[winkel] ?? afrond(product.prijs * (factoren[winkel] ?? 1));
}

function* combinaties(lijst, n, vanaf = 0) {
  if (n === 0) { yield []; return; }
  for (let i = vanaf; i <= lijst.length - n; i++) for (const rest of combinaties(lijst, n - 1, i + 1)) yield [lijst[i], ...rest];
}

/**
 * Kiest de goedkoopste set van hoogstens `max` winkels, promo's inbegrepen.
 * aantallen = { productId: pakken } of { productId: { week: pakken } }. `moet` = winkel die erbij moet zitten.
 */
export function kiesWinkels(aantallen, producten, winkels, max, prijs, { promos = [], dagen = {}, moet = null } = {}) {
  const n = Math.min(max || winkels.length, winkels.length), nodig = Object.fromEntries(Object.keys(aantallen).map((id) => [id, producten[id]]));
  let beste = winkels.slice(0, n), laagst = Infinity;
  for (const set of combinaties(winkels, n)) {
    if (moet && !set.includes(moet)) continue;
    const tabel = prijstabel(nodig, set, prijs, { promos, dagen });
    let som = 0;
    for (const id in aantallen) {
      const per = typeof aantallen[id] === 'number' ? { 0: aantallen[id] } : aantallen[id];
      for (const week in per) som += inkoop(tabel[id], week, per[week]).kost;
    }
    if (som < laagst - 1e-9) { laagst = som; beste = set; }
  }
  return beste;
}

/** { productId: { prijs, winkel, promos? } } voor de gekozen winkels. dagen = { nu: datum, 0: datum, 1: datum } */
export function prijstabel(producten, winkels, prijs, { promos = [], dagen = {} } = {}) {
  const uit = {};
  for (const id in producten) {
    let best = null;
    for (const w of winkels) { const p = prijs(producten[id], w); if (!best || p < best.prijs) best = { prijs: p, winkel: w }; }
    uit[id] = best ?? { prijs: producten[id].prijs, winkel: '' };
  }
  for (const promo of promos) {
    if (!uit[promo.product] || !winkels.includes(promo.winkel)) continue;
    for (const k in dagen) if (geldig(promo, dagen[k])) ((uit[promo.product].promos ??= {})[k] ??= []).push({ winkel: promo.winkel, prijs: prijs(producten[promo.product], promo.winkel), promo });
  }
  return uit;
}
