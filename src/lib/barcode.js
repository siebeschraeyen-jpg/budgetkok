// Barcode opzoeken bij Open Food Facts (open databank, ODbL). Enkel de cijfers van de code gaan naar buiten.
import { ALLERGENEN, STOFFEN } from './voeding.js';
export const OFF = { naam: 'Open Food Facts', url: 'https://world.openfoodfacts.org' };
const AL = { 'en:gluten': 'gluten', 'en:milk': 'melk', 'en:eggs': 'ei', 'en:soybeans': 'soja', 'en:peanuts': 'pinda', 'en:nuts': 'noten', 'en:fish': 'vis', 'en:crustaceans': 'schaaldieren', 'en:molluscs': 'weekdieren', 'en:celery': 'selder', 'en:mustard': 'mosterd', 'en:sesame-seeds': 'sesam', 'en:sulphur-dioxide-and-sulphites': 'sulfiet', 'en:lupin': 'lupine' };
const N = { kcal: 'energy-kcal_100g', eiwit: 'proteins_100g', koolhydraten: 'carbohydrates_100g', suiker: 'sugars_100g', vet: 'fat_100g', verzadigd: 'saturated-fat_100g', vezel: 'fiber_100g', zout: 'salt_100g' };
export const codeOk = (c) => {
  if (!/^(\d{8}|\d{12,14})$/.test(c)) return false;
  const d = [...c].map(Number), k = d.pop(); return (10 - (d.reverse().reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0) % 10)) % 10 === k;
};
export const schoon100 = (x) => { const uit = {}; for (const [k] of STOFFEN) { const v = x?.[k]; if (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= (k === 'kcal' ? 950 : 100)) uit[k] = Math.round(v * 100) / 100; } return uit; };

/** Vertaalt het antwoord naar onze velden. Alles wat niet klopt, valt weg: de databank is door vrijwilligers ingevuld. */
export function leesOff(json) {
  const p = json?.product; if (json?.status !== 1 || !p) return null;
  const t = (x) => (typeof x === 'string' ? x.replace(/[<>\n\r\t]/g, ' ').trim().slice(0, 60) : '');
  const naam = t(p.product_name_nl) || t(p.product_name) || t(p.generic_name), per100 = schoon100(Object.fromEntries(Object.entries(N).map(([k, n]) => [k, p.nutriments?.[n]])));
  const m = t(p.quantity).replace(',', '.').match(/^(\d+(?:\.\d+)?)\s*(kg|g|l|cl|ml)\b/i), f = { kg: ['g', 1000], g: ['g', 1], l: ['ml', 1000], cl: ['ml', 10], ml: ['ml', 1] }[m?.[2]?.toLowerCase()];
  return { naam, merk: t(p.brands).split(',')[0], ...(f ? { eenheid: f[0], pak: +m[1] * f[1] } : {}), allergenen: (Array.isArray(p.allergens_tags) ? p.allergens_tags : []).map((a) => AL[a]).filter((a) => a && a in ALLERGENEN), bekend: Array.isArray(p.allergens_tags) && p.allergens_tags.length > 0, ...(per100.kcal !== undefined ? { per100 } : {}) };
}
export async function zoekCode(code) {
  const r = await fetch(`${OFF.url}/api/v2/product/${code}.json?fields=product_name,product_name_nl,generic_name,brands,quantity,allergens_tags,nutriments`, { signal: AbortSignal.timeout(9000), credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (r.status === 404) return null; if (!r.ok) throw new Error('Open Food Facts antwoordt niet'); return leesOff(await r.json());
}
