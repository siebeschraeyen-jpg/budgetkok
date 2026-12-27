// Voedingswaarden en allergenen. De waarden per 100 g komen uit USDA FoodData Central (zie scripts/productinfo.mjs).
// Ontbreekt een waarde, dan zeggen we dat. We vullen nooit zelf iets in.
export const STOFFEN = [['kcal', 'Energie', 'kcal'], ['eiwit', 'Eiwit', 'g'], ['koolhydraten', 'Koolhydraten', 'g'], ['suiker', 'waarvan suikers', 'g'], ['vet', 'Vet', 'g'], ['verzadigd', 'waarvan verzadigd', 'g'], ['vezel', 'Vezels', 'g'], ['zout', 'Zout', 'g']];
export const ALLERGENEN = { gluten: 'Gluten', melk: 'Melk', ei: 'Ei', soja: 'Soja', pinda: 'Pinda', noten: 'Noten', vis: 'Vis', schaaldieren: 'Schaaldieren', weekdieren: 'Weekdieren', selder: 'Selder', mosterd: 'Mosterd', sesam: 'Sesam', sulfiet: 'Sulfiet', lupine: 'Lupine' };

export const gram = (id, h, producten, info) => {
  if (producten[id].eenheid === 'st') return info[id]?.stuk ? h * info[id].stuk : null;
  return h * (info[id]?.dichtheid ?? 1);
};

/** Voedingswaarde van een lijst ingrediënten. `mist` = producten zonder gegevens, `deels` = stoffen die niet voor alles bekend zijn. */
export function voeding(ingredienten, producten, info) {
  const som = Object.fromEntries(STOFFEN.map(([k]) => [k, 0])), mist = [], deels = new Set(); let vergelijkbaar = false, bekend = 0, totaal = 0;
  for (const [id, h] of Object.entries(ingredienten)) {
    const g = gram(id, h, producten, info), x = info[id]?.per100;
    totaal += g ?? 0;
    if (!x || g === null) { mist.push(id); continue; }
    bekend += g; if (info[id].vergelijkbaar || producten[id].eenheid === 'st') vergelijkbaar = true;
    for (const [k] of STOFFEN) if (x[k] === undefined) deels.add(k); else som[k] += (x[k] * g) / 100;
  }
  for (const k in som) som[k] = Math.round(som[k] * 10) / 10;
  return { ...som, mist, deels: [...deels], vergelijkbaar, dekking: totaal ? bekend / totaal : 0 };
}

export const allergenenVan = (ingredienten, info) => Object.keys(ALLERGENEN).filter((a) => Object.keys(ingredienten).some((id) => info[id]?.allergenen?.includes(a)));
/** Producten die je vermijdt bij deze allergieën. */
export const metAllergeen = (allergie, info) => Object.keys(info).filter((id) => info[id].allergenen?.some((a) => allergie.includes(a)));

/** Verse groenten en fruit in dit recept die nu in het seizoen zijn, en die dat niet zijn. */
export function seizoen(ingredienten, info, maand) {
  const nu = [], niet = [];
  for (const id of Object.keys(ingredienten)) { const s = info[id]?.seizoen; if (s) (s.includes(maand) ? nu : niet).push(id); }
  return { nu, niet, past: nu.length > 0 && !niet.length };
}

export const moeilijkheid = (r) => { const s = Object.keys(r.ingredienten).length + r.stappen.length * 1.5 + r.minuten / 6; return s < 12.5 ? 'makkelijk' : s < 18 ? 'gemiddeld' : 'uitdagend'; };
