// Eén maaltijd in je menu: { r, vast?, klaar?, p?, wissel? } of { uit: true } als je niet thuis eet.
// p = een ander aantal personen, wissel = { kip: 'tofu' } of { kip: null } om iets weg te laten.
export const TYPES = ['ontbijt', 'middag', 'snack', 'avond', 'dessert'];

/** Ingrediënten van een recept voor deze maaltijd. `recept` staat al op het gewone aantal personen. */
export function inhoud(recept, m, personen = 1) {
  const f = m?.p ? m.p / personen : 1, w = m?.wissel;
  if (f === 1 && !w) return recept.ingredienten;
  const uit = {};
  for (const [id, h] of Object.entries(recept.ingredienten)) {
    const naar = w && id in w ? w[id] : id; if (!naar) continue;
    uit[naar] = Math.round(((uit[naar] ?? 0) + h * f) * 1000) / 1000;
  }
  return uit;
}

/** Waarmee kan je een ingrediënt vervangen? Zelfde soort en zelfde eenheid, zodat de hoeveelheid blijft kloppen. */
export const vervangers = (id, producten, niet = []) => {
  const p = producten[id];
  return Object.values(producten).filter((x) => x.id !== id && x.eenheid === p.eenheid && !niet.includes(x.id) && (p.groep ? x.groep === p.groep && (p.groep === 'eiwit' ? eiwitSoort(x) === eiwitSoort(p) : p.groep !== 'zetmeel' || x.afdeling === p.afdeling) : x.afdeling === p.afdeling && x.plaats === p.plaats));
};
// Kaas vervang je door kaas, vlees of vis door vlees, vis of een veggie variant.
const eiwitSoort = (p) => (p.afdeling === 'Zuivel en eieren' ? 'zuivel' : p.afdeling === 'Conserven' || p.afdeling === 'Pasta, rijst en granen' ? 'droog' : 'hoofd');
