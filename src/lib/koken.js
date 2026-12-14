// "Wat kan ik nu maken?": welke recepten passen bij mijn toestellen en voorraad?
import { inkoop } from './promos.js';
const POTTEN = ['wok', 'steelpan'];

/**
 * Een recept heeft een lijst van mogelijkheden, bv. [[kookplaat, steelpan], [microgolf]]: één ervan volstaat.
 * Duidde je geen enkele pan aan, dan nemen we aan dat je er wel een hebt bij je kookplaat.
 */
export function kanMetToestellen(recept, toestellen) {
  if (!recept.toestellen.length) return true;
  const heeft = new Set(toestellen), geenPan = !POTTEN.some((p) => heeft.has(p));
  return recept.toestellen.some((optie) => optie.every((t) => heeft.has(t) || (geenPan && POTTEN.includes(t))));
}

/** De mogelijkheid die je echt gaat gebruiken, voor de badge op de kaart. */
export const gebruiktToestel = (recept, toestellen) =>
  (recept.toestellen.find((o) => kanMetToestellen({ toestellen: [o] }, toestellen)) ?? recept.toestellen[0])?.[0];

export const isVeggie = (recept, producten) => Object.keys(recept.ingredienten).every((i) => !producten[i].vleesvis);

export function past(recept, { toestellen, niet = [], maxtijd = Infinity }) {
  return recept.minuten <= maxtijd && !niet.some((i) => i in recept.ingredienten) && kanMetToestellen(recept, toestellen);
}

/** Wat ontbreekt er, en wat kost het om dat te kopen (hele pakken)? */
export function ontbreekt(recept, voorraad, producten, prijzen) {
  const uit = [];
  for (const [id, hoeveel] of Object.entries(recept.ingredienten)) {
    const tekort = hoeveel - (voorraad[id] ?? 0);
    if (tekort > 1e-6) { const n = Math.ceil(tekort / producten[id].pak - 1e-9); uit.push({ id, n, kost: inkoop(prijzen[id], 'nu', n).kost }); }
  }
  return uit;
}

/** Gesorteerd: eerst wat nu meteen kan, dan wat je bijna hebt. Bij gelijke stand het goedkoopste en snelste. */
export function watKanIk(recepten, { voorraad, producten, prijzen, goedkoopst = false, ...eisen }) {
  return recepten
    .filter((r) => past(r, eisen))
    .map((recept) => {
      const mist = ontbreekt(recept, voorraad, producten, prijzen);
      return { recept, mist, kost: mist.reduce((s, x) => s + x.kost, 0), groep: mist.length === 0 ? 'nu' : mist.length <= 2 ? 'bijna' : 'rest' };
    })
    .sort((a, b) => (goedkoopst ? 0 : a.mist.length - b.mist.length) || a.kost - b.kost || a.mist.length - b.mist.length || a.recept.minuten - b.recept.minuten);
}

/** Trekt de ingrediënten af. Geeft een nieuwe voorraad terug. */
export function trekAf(voorraad, ingredienten) {
  const uit = { ...voorraad };
  for (const [id, h] of Object.entries(ingredienten)) {
    const rest = (uit[id] ?? 0) - h;
    if (rest > 1e-6) uit[id] = Math.round(rest * 1000) / 1000; else delete uit[id];
  }
  return uit;
}
