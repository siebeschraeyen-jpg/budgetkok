// De boodschappenlijst: wat nog open staat uit je menu, plus wat je al afvinkte.
import { S, K, producten } from './staat.svelte.js';
export const AFD = ['Groenten en fruit', 'Brood', 'Zuivel en eieren', 'Vlees en vis', 'Vegetarisch', 'Ontbijt', 'Pasta, rijst en granen', 'Conserven', 'Wereldkeuken', 'Kruiden en sauzen', 'Bakken', 'Diepvries'];
export function regels() {
  if (!S.plan) return [];
  const open = K.som.items.map((i) => ({ ...i, sleutel: `${i.id}-${i.week}-${i.winkel}`, af: false }));
  const af = S.plan.gekocht.map((i) => ({ ...i, af: true })), bezet = new Set(af.map((i) => i.sleutel));
  for (const i of open) while (bezet.has(i.sleutel)) i.sleutel += '+';
  return [...open, ...af].filter((i) => producten[i.id]).sort((a, b) => producten[a.id].naam.localeCompare(producten[b.id].naam));
}
