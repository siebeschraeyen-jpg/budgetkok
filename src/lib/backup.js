// Back-up als JSON-bestand: maken, en bij het terugzetten streng controleren.
import { DIEET } from './dieet.js';
import { ticketOk, maandOk } from './maand.js';
import { TYPES } from './maaltijd.js';
import { receptOk, productOk } from './eigen.js';
import { ALLERGENEN } from './voeding.js';
import { STRATEGIE } from './strategie.js';

const MERK = 'budgetkok-backup'; // de oude naam blijft, zodat eerdere back-ups leesbaar zijn
export const ELDERS = 'Ergens anders';

export const maakBackup = (staat, nu = new Date()) => JSON.stringify({ soort: MERK, versie: 1, gemaakt: nu.toISOString(), staat }, null, 1);

const getal = (x) => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const lijst = (x, ok) => Array.isArray(x) && x.every(ok);
const obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const maal = (x) => TYPES.includes(x), datum = (x) => /^\d{4}-\d\d-\d\d$/.test(x);

/** Leest een back-up en geeft enkel geldige gegevens terug. Gooit een fout met een leesbare uitleg. */
export function leesBackup(tekst, { producten, recepten, winkels }) {
  let b; try { b = JSON.parse(tekst); } catch { throw new Error('Dit is geen geldig back-upbestand'); }
  if (b?.soort !== MERK || !obj(b.staat)) throw new Error('Dit is geen back-up van SmartPlate');
  if (b.versie !== 1) throw new Error('Deze back-up komt uit een nieuwere versie. Vernieuw eerst de app');
  const s = b.staat, uit = {}, eigenP = Array.isArray(s.eigenProducten) ? s.eigenProducten.map(productOk).filter(Boolean) : [], prod = (i) => (Object.hasOwn(producten, i) && !producten[i].eigen) || eigenP.some((p) => p.id === i),
    eigenR = Array.isArray(s.eigenRecepten) ? s.eigenRecepten.map((r) => receptOk(r, prod)).filter(Boolean) : [], rec = (i) => (Object.hasOwn(recepten, i) && !recepten[i].eigen) || eigenR.some((r) => r.id === i), win = (w) => Object.hasOwn(winkels, w);
  if (eigenP.length) uit.eigenProducten = eigenP; if (eigenR.length) uit.eigenRecepten = eigenR;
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
  if (Number.isInteger(s.personen) && s.personen >= 1 && s.personen <= 8) uit.personen = s.personen;
  if (Object.hasOwn(DIEET, s.dieet)) uit.dieet = s.dieet;
  if (Array.isArray(s.tickets)) uit.tickets = s.tickets.filter((t) => ticketOk(t) && (win(t.winkel) || t.winkel === ELDERS));
  if (obj(s.maanden)) uit.maanden = Object.fromEntries(Object.entries(s.maanden).filter(([m, x]) => maandOk(m, x)).map(([m, x]) => [m, { budget: x.budget }]));
  if (tekstlijst(s.allergie)) uit.allergie = s.allergie.filter((a) => Object.hasOwn(ALLERGENEN, a));
  if (Object.hasOwn(STRATEGIE, s.strategie)) uit.strategie = s.strategie;
  if (obj(s.doel)) uit.doel = { kcal: getal(s.doel.kcal) ? s.doel.kcal : null, eiwit: getal(s.doel.eiwit) ? s.doel.eiwit : null };
  if (tekstlijst(s.fav)) uit.fav = s.fav.filter(rec);
  if (obj(s.scores)) uit.scores = Object.fromEntries(Object.entries(s.scores).filter(([i, x]) => rec(i) && Number.isInteger(x) && x >= 1 && x <= 5));
  if (obj(s.notities)) uit.notities = Object.fromEntries(Object.entries(s.notities).filter(([i, x]) => rec(i) && typeof x === 'string' && x.length <= 1000));
  if (obj(s.prijsdatum)) uit.prijsdatum = Object.fromEntries(Object.entries(s.prijsdatum).filter(([i, per]) => prod(i) && obj(per)).map(([i, per]) => [i, Object.fromEntries(Object.entries(per).filter(([w, d]) => win(w) && datum(d)))]));
  if (obj(s.nietbij)) uit.nietbij = Object.fromEntries(Object.entries(s.nietbij).filter(([i, l]) => prod(i) && lijst(l, win)));
  if (getal(s.ritkost)) uit.ritkost = s.ritkost;
  if (typeof s.overdracht === 'boolean') uit.overdracht = s.overdracht;
  if (obj(s.voorraadinfo)) uit.voorraadinfo = Object.fromEntries(Object.entries(s.voorraadinfo).filter(([i, x]) => uit.voorraad?.[i] && obj(x) && ['tot', 'gekocht'].every((k) => x[k] === undefined || datum(x[k]))).map(([i, x]) => [i, { ...(x.tot ? { tot: x.tot } : {}), ...(x.gekocht ? { gekocht: x.gekocht } : {}), ...(x.geschat === true ? { geschat: true } : {}), ...(typeof x.plaats === 'string' ? { plaats: x.plaats.slice(0, 20) } : {}) }]));
  if (Array.isArray(s.log)) uit.log = s.log.filter((x) => obj(x) && typeof x.nr === 'string' && datum(x.dag) && prod(x.id) && getal(x.van) && getal(x.naar) && typeof x.reden === 'string' && x.reden.length < 30).slice(0, 400);
  if (Array.isArray(s.verspild)) uit.verspild = s.verspild.filter((x) => obj(x) && datum(x.dag) && prod(x.id) && getal(x.h) && getal(x.waarde));
  if (Array.isArray(s.extra)) uit.extra = s.extra.filter((x) => obj(x) && typeof x.id === 'string' && typeof x.naam === 'string' && x.naam.length <= 60 && getal(x.n) && (x.prod === undefined || prod(x.prod)) && (x.prijs === undefined || getal(x.prijs))).map((x) => ({ ...x, af: x.af === true }));
  const p = s.plan;
  const planOk = obj(p) && datum(p.start) && dagen(p.dagen) && getal(p.bedrag) && modus(p.modus) && lijst(p.eten, maal) && getal(p.betaald) &&
    lijst(p.winkels, win) && Array.isArray(p.maaltijden) && p.maaltijden.length === p.dagen &&
    p.maaltijden.every((d) => obj(d) && Object.entries(d).every(([t, m]) => maal(t) && obj(m) && (m.uit === true || (rec(m.r) && (m.p === undefined || (Number.isInteger(m.p) && m.p >= 1 && m.p <= 20)) && (m.wissel === undefined || (obj(m.wissel) && Object.entries(m.wissel).every(([a, b]) => prod(a) && (b === null || prod(b))))))))) &&
    lijst(p.gekocht, (g) => obj(g) && prod(g.id) && getal(g.n) && getal(g.kost) && getal(g.week) && win(g.winkel) && typeof g.sleutel === 'string' && (g.dag === undefined || datum(g.dag)) && (g.ticket === undefined || typeof g.ticket === 'string'));
  uit.plan = planOk ? p : null;
  if (uit.klaar && !uit.winkels?.length) uit.klaar = false;
  return { staat: uit, gemaakt: b.gemaakt, planWeg: !!p && !planOk };
}
