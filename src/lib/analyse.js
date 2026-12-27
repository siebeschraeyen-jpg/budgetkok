// Cijfers voor de grafieken. Alles komt uit kastickets en je eigen logboek, nooit uit schattingen.
import { tel } from './geld.js';
import { naarDatum, naarTekst, plusDagen, weekdag } from './datum.js';
import { plusMaand } from './maand.js';
export const CATS = { boodschappen: 'Boodschappen', buitenshuis: 'Buiten de deur', huishouden: 'Huishouden', andere: 'Andere' };
export const catVan = (t) => t.cat ?? 'boodschappen';
export const maandag = (d) => plusDagen(d, -((weekdag(d) + 6) % 7));

/** Vakjes per week of per maand, ook die zonder uitgaven. */
export function reeks(tickets, { van, tot, per }) {
  const sleutel = (d) => (per === 'maand' ? d.slice(0, 7) : maandag(d)), uit = [], bij = {};
  for (const t of tickets) if (t.datum >= van && t.datum <= tot) (bij[sleutel(t.datum)] ??= []).push(t);
  for (let k = sleutel(van); k <= sleutel(tot); k = per === 'maand' ? plusMaand(k, 1) : plusDagen(k, 7)) uit.push({ k, bedrag: tel(bij[k] ?? [], (t) => t.bedrag), aantal: bij[k]?.length ?? 0 });
  return uit;
}
export function verdeel(tickets, { van, tot }, f) {
  const bij = {}; for (const t of tickets) if (t.datum >= van && t.datum <= tot) (bij[f(t)] ??= []).push(t);
  return Object.entries(bij).map(([k, l]) => ({ k, bedrag: tel(l, (t) => t.bedrag), aantal: l.length })).sort((a, b) => b.bedrag - a.bedrag);
}
/** Gepland tegenover echt, enkel voor tickets waar allebei van bekend is. */
export function gepland(tickets, { van, tot }) {
  const l = tickets.filter((t) => t.datum >= van && t.datum <= tot && t.geraamd && !t.geschat);
  return { aantal: l.length, geraamd: tel(l, (t) => t.geraamd), echt: tel(l, (t) => t.bedrag) };
}
export const periode = (soort, vandaag) => {
  if (soort === 'maand') return { van: vandaag.slice(0, 8) + '01', tot: vandaag, per: 'week' };
  if (soort === 'kwartaal') return { van: maandag(plusDagen(vandaag, -84)), tot: vandaag, per: 'week' };
  const d = naarDatum(vandaag); d.setDate(1); d.setMonth(d.getMonth() - 11); return { van: naarTekst(d), tot: vandaag, per: 'maand' };
};

// Een cel die met = + - of @ begint, kan in een rekenblad als formule starten: daar zetten we een ' voor.
const cel = (x) => { let t = String(x ?? ''); if (typeof x !== 'number' && /^[=+\-@\t\r]/.test(t)) t = "'" + t; if (typeof x === 'number') t = t.replace('.', ','); return /[;"\n\r]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t; };
export const csv = (rijen) => '\uFEFF' + rijen.map((r) => r.map(cel).join(';')).join('\r\n') + '\r\n';
