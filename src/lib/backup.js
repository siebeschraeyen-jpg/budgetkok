// Back-up als JSON-bestand: maken, en bij het terugzetten streng controleren.
import { promoOk } from './promos.js';
import { ticketOk, maandOk } from './maand.js';

const MERK = 'budgetkok-backup';

export const maakBackup = (staat, nu = new Date()) => JSON.stringify({ soort: MERK, versie: 1, gemaakt: nu.toISOString(), staat }, null, 1);

const getal = (x) => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const lijst = (x, ok) => Array.isArray(x) && x.every(ok);
const obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const TYPES = ['ontbijt', 'middag', 'avond'], maal = (x) => TYPES.includes(x), datum = (x) => /^\d{4}-\d\d-\d\d$/.test(x);

/** Leest een back-up en geeft enkel geldige gegevens terug. Gooit een fout met een leesbare uitleg. */
export function leesBackup(tekst, { producten, recepten, winkels }) {
  let b; try { b = JSON.parse(tekst); } catch { throw new Error('Dit is geen geldig back-upbestand'); }
  if (b?.soort !== MERK || !obj(b.staat)) throw new Error('Dit is geen back-up van BudgetKok');
  if (b.versie !== 1) throw new Error('Deze back-up komt uit een nieuwere versie. Vernieuw eerst de app');
  const s = b.staat, uit = {}, prod = (i) => Object.hasOwn(producten, i), rec = (i) => Object.hasOwn(recepten, i), win = (w) => Object.hasOwn(winkels, w);
  const tekstlijst = (x) => lijst(x, (y) => typeof y === 'string');
  if (typeof s.klaar === 'boolean') uit.klaar = s.klaar;
  if (['licht', 'donker'].includes(s.thema)) uit.thema = s.thema;
  if (tekstlijst(s.toestellen)) uit.toestellen = s.toestellen;
  if (obj(s.voorraad)) uit.voorraad = Object.fromEntries(Object.entries(s.voorraad).filter(([i, h]) => prod(i) && getal(h) && h > 0));
  if (tekstlijst(s.winkels)) uit.winkels = s.winkels.filter(win);
  if (getal(s.maxWinkels) && s.maxWinkels >= 1) uit.maxWinkels = s.maxWinkels;
  if (tekstlijst(s.niet)) uit.niet = s.niet.filter(prod);
  if (tekstlijst(s.wacht)) uit.wacht = s.wacht.filter(rec);
  if (getal(s.maxtijd)) uit.maxtijd = s.maxtijd;
  if (typeof s.mealprep === 'boolean') uit.mealprep = s.mealprep;
  if (lijst(s.vegdagen, (d) => Number.isInteger(d) && d >= 0 && d < 7)) uit.vegdagen = s.vegdagen;
  const modus = (m) => m === 'periode' || m === 'maand', dagen = (n) => Number.isInteger(n) && n >= 1 && n <= 31;
  if (lijst(s.snel, (x) => obj(x) && getal(x.bedrag) && modus(x.modus))) uit.snel = s.snel.slice(0, 3);
  const bud = s.budget;
  if (obj(bud) && (bud.bedrag === null || getal(bud.bedrag)) && modus(bud.modus) && dagen(bud.dagen) && lijst(bud.eten, maal)) uit.budget = { bedrag: bud.bedrag, modus: bud.modus, dagen: bud.dagen, eten: bud.eten };
  if (obj(s.prijzen)) {
    uit.prijzen = {};
    for (const [i, per] of Object.entries(s.prijzen)) if (prod(i) && obj(per)) {
      const goed = Object.entries(per).filter(([w, x]) => win(w) && getal(x) && x > 0); if (goed.length) uit.prijzen[i] = Object.fromEntries(goed);
    }
  }
  if (Array.isArray(s.promos)) uit.promos = s.promos.filter((x) => promoOk(x) && prod(x.product) && win(x.winkel));
  if (Array.isArray(s.tickets)) uit.tickets = s.tickets.filter((t) => ticketOk(t) && win(t.winkel));
  if (obj(s.maanden)) uit.maanden = Object.fromEntries(Object.entries(s.maanden).filter(([m, x]) => maandOk(m, x)).map(([m, x]) => [m, { budget: x.budget }]));
  const p = s.plan;
  const planOk = obj(p) && datum(p.start) && dagen(p.dagen) && getal(p.bedrag) && modus(p.modus) && lijst(p.eten, maal) && getal(p.betaald) &&
    lijst(p.winkels, win) && Array.isArray(p.maaltijden) && p.maaltijden.length === p.dagen &&
    p.maaltijden.every((d) => obj(d) && Object.entries(d).every(([t, m]) => maal(t) && obj(m) && rec(m.r))) &&
    lijst(p.gekocht, (g) => obj(g) && prod(g.id) && getal(g.n) && getal(g.kost) && getal(g.week) && win(g.winkel) && typeof g.sleutel === 'string' && (g.promo === undefined || promoOk(g.promo)) && (g.dag === undefined || datum(g.dag)) && (g.ticket === undefined || typeof g.ticket === 'string'));
  uit.plan = planOk ? p : null;
  if (uit.klaar && !uit.winkels?.length) uit.klaar = false;
  return { staat: uit, gemaakt: b.gemaakt, planWeg: !!p && !planOk };
}
