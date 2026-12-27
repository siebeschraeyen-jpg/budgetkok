import { afrond } from './budget.js';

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

/** Kiest de goedkoopste set van hoogstens `max` winkels. `aantallen` = { productId: aantal pakken }. */
export function kiesWinkels(aantallen, producten, winkels, max, prijs) {
  const n = Math.min(max || winkels.length, winkels.length);
  let beste = winkels.slice(0, n), laagst = Infinity;
  for (const set of combinaties(winkels, n)) {
    let som = 0;
    for (const id in aantallen) som += aantallen[id] * Math.min(1e4, ...set.map((w) => prijs(producten[id], w)));
    if (som < laagst - 1e-9) { laagst = som; beste = set; }
  }
  return beste;
}

/** { productId: { prijs, winkel } } voor de gekozen winkels. */
export function prijstabel(producten, winkels, prijs) {
  const uit = {};
  for (const id in producten) {
    let best = null;
    for (const w of winkels) { const p = prijs(producten[id], w); if (!best || p < best.prijs) best = { prijs: p, winkel: w }; }
    uit[id] = best && Number.isFinite(best.prijs) ? best : { prijs: producten[id].prijs, winkel: best?.winkel ?? '' };
  }
  return uit;
}
