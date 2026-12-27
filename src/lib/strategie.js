// Waar moet de planner vooral op letten? Een strategie geeft gewichten en per recept een straf (hoger = minder gekozen).
import { voeding, seizoen } from './voeding.js';
export const STRATEGIE = {
  prijs: ['Prijs-kwaliteit', 'Afwisselend en binnen je budget'],
  goedkoop: ['Zo goedkoop mogelijk', 'De laagste totaalprijs telt'],
  gezond: ['Gezond', 'Meer groenten en vezels, minder zout en verzadigd vet'],
  eiwit: ['Eiwitrijk', 'Meer eiwit per portie'],
  variatie: ['Veel variatie', 'Zo weinig mogelijk herhaling'],
  weinig: ['Weinig verspilling', 'Eerst je voorraad en open verpakkingen'],
  snel: ['Snel klaar', 'Korte bereidingstijd eerst'],
  gezin: ['Gezin', 'Mild gekruid en eenvoudig'],
};
const PIT = ['chilip', 'sriracha', 'currypasta', 'kerrie', 'zoetchili', 'gember'];
export const gewichten = (s) => ({ prijs: s === 'goedkoop' ? 14 : 1, verspilling: s === 'weinig' ? 2.5 : 1, variatie: s === 'variatie' ? 2.2 : 1 });

/** recepten per persoon. Geeft { receptId: straf }, van 0 tot ongeveer 8. */
export function straffen(strategie, recepten, producten, info, maand) {
  if (!['gezond', 'eiwit', 'snel', 'gezin'].includes(strategie)) return {};
  const klem = (x) => Math.max(0, Math.min(8, x)), uit = {};
  for (const r of Object.values(recepten)) {
    if (strategie === 'snel') { uit[r.id] = klem(r.minuten / 5); continue; }
    if (strategie === 'gezin') { uit[r.id] = klem(PIT.filter((i) => i in r.ingredienten).length * 5 + (r.minuten > 30 ? 2 : 0)); continue; }
    const v = voeding(r.ingredienten, producten, info);
    if (strategie === 'eiwit') uit[r.id] = klem(8 - v.eiwit / 5);
    else {
      const groente = Object.entries(r.ingredienten).reduce((s, [i, h]) => s + (producten[i].groep === 'groente' && producten[i].eenheid !== 'st' ? h : 0), 0);
      uit[r.id] = klem(4 - groente / 75 + v.zout * 0.6 + v.verzadigd / 5 - v.vezel / 6 - (seizoen(r.ingredienten, info, maand).past ? 0.5 : 0));
    }
  }
  return uit;
}
