// Voorraad met vervaldatum en een logboek, zodat je elke wijziging kan nakijken en terugdraaien.
import { plusDagen, verschil } from './datum.js';
export const LOG_MAX = 400;

/** Past de hoeveelheid aan en noteert waarom. Geeft een nieuwe staat terug, wijzigt niets zelf. */
export function wijzig({ voorraad, info, log }, id, naar, reden, { vandaag, nr, vers = null }) {
  const van = voorraad[id] ?? 0, h = naar > 1e-6 ? Math.round(naar * 1000) / 1000 : 0;
  if (Math.abs(h - van) < 1e-6) return { voorraad, info, log };
  const v = { ...voorraad }, i = { ...info };
  if (h) v[id] = h; else delete v[id];
  if (!h) delete i[id];
  else if (!van && reden === 'gekocht') i[id] = { gekocht: vandaag, ...(vers !== null ? { tot: plusDagen(vandaag, vers), geschat: true } : {}) };
  return { voorraad: v, info: i, log: [{ nr, dag: vandaag, id, van, naar: h, reden, ...(info[id] ? { info: info[id] } : {}) }, ...log].slice(0, LOG_MAX) };
}

/** Draait één regel terug: het verschil gaat eraf, zodat latere wijzigingen blijven kloppen. */
export function draaiTerug(staat, nr, opt) {
  const r = staat.log.find((x) => x.nr === nr); if (!r || r.terug) return staat;
  const nu = staat.voorraad[r.id] ?? 0, uit = wijzig(staat, r.id, Math.max(0, nu - (r.naar - r.van)), 'teruggedraaid', opt);
  const info = { ...uit.info }; if (uit.voorraad[r.id] && !info[r.id] && r.info) info[r.id] = r.info;
  return { ...uit, info, log: uit.log.map((x) => (x.nr === nr || x.nr === opt.nr ? { ...x, terug: true } : x)) };
}

/** Wat vervalt binnen `dagen` dagen of is al over datum? Het dringendste eerst. */
export const bijnaOp = (voorraad, info, vandaag, dagen = 3) => Object.keys(voorraad).filter((id) => info[id]?.tot).map((id) => ({ id, over: verschil(vandaag, info[id].tot), geschat: !!info[id].geschat })).filter((x) => x.over <= dagen).sort((a, b) => a.over - b.over);
