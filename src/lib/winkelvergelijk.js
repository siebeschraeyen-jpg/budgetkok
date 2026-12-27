// Vergelijkt je hele winkelmand tussen winkels. Elke prijs heeft een herkomst: door jou bevestigd, of een schatting.
import { centen, uitCenten } from './geld.js';
import { verschil } from './datum.js';

/** Hoe betrouwbaar is een prijs? datum = wanneer jij hem ingaf. */
export function herkomst(eigen, datum, vandaag) {
  if (!(eigen > 0)) return { soort: 'geschat', tekst: 'Geschat', zeker: false };
  if (!datum) return { soort: 'eigen', tekst: 'Door jou ingegeven, datum onbekend', zeker: false };
  const d = verschil(datum, vandaag);
  return d <= 30 ? { soort: 'vers', tekst: d <= 0 ? 'Vandaag door jou ingegeven' : `${d} ${d > 1 ? 'dagen' : 'dag'} geleden door jou ingegeven`, zeker: true } : { soort: 'oud', tekst: `${d} dagen oud, kijk hem na`, zeker: false };
}

/**
 * mand = { product: aantal pakken }, prijs(id, winkel) = euro per pak of null als de winkel het niet heeft, zeker(id, winkel) = bevestigd?
 * Een winkel met ontbrekende producten staat achteraan en krijgt nooit de titel "voordeligst".
 */
export function vergelijk(mand, winkels, prijs, zeker) {
  const ids = Object.keys(mand);
  return winkels.map((winkel) => {
    let c = 0, bevestigd = 0; const mist = [];
    for (const id of ids) { const p = prijs(id, winkel); if (p === null) { mist.push(id); continue; } c += centen(p) * mand[id]; if (zeker(id, winkel)) bevestigd++; }
    return { winkel, totaal: uitCenten(c), bevestigd, geschat: ids.length - mist.length - bevestigd, mist, volledig: !mist.length };
  }).sort((a, b) => a.mist.length - b.mist.length || a.totaal - b.totaal);
}

/** Loont een tweede winkel? ritkost = wat een extra rit je kost. */
export function tweeWinkels(mand, winkels, prijs, ritkost = 0) {
  const ids = Object.keys(mand), een = vergelijk(mand, winkels, prijs, () => false)[0]; let beste = null;
  if (!een?.volledig) return null;
  for (let i = 0; i < winkels.length; i++) for (let j = i + 1; j < winkels.length; j++) {
    let c = 0, ok = true; const per = { [winkels[i]]: 0, [winkels[j]]: 0 };
    for (const id of ids) {
      const a = prijs(id, winkels[i]), b = prijs(id, winkels[j]); if (a === null && b === null) { ok = false; break; }
      const eerste = b === null || (a !== null && a <= b); c += centen(eerste ? a : b) * mand[id]; per[winkels[eerste ? i : j]]++;
    }
    if (ok && (!beste || c < beste.c)) beste = { c, winkels: [winkels[i], winkels[j]], per };
  }
  if (!beste) return null;
  const winst = uitCenten(centen(een.totaal) - beste.c);
  return { winkels: beste.winkels, per: beste.per, totaal: uitCenten(beste.c), een: een.winkel, winst, netto: uitCenten(centen(winst) - centen(ritkost)), loont: centen(winst) > centen(ritkost) };
}

/** Prijs per kilo, liter of stuk. */
export const eenheidsprijs = (p, prijs) => (p.eenheid === 'st' ? { x: prijs / p.pak, per: 'stuk' } : { x: (prijs / p.pak) * 1000, per: p.eenheid === 'g' ? 'kg' : 'liter' });
