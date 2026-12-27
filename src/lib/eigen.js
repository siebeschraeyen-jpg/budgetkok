// Eigen recepten en producten: controleren wat iemand invult of uit een back-up komt.
import { TYPES } from './maaltijd.js';
import { ALLERGENEN } from './voeding.js';
import { schoon100 } from './barcode.js';
const obj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const tekst = (x, max, min = 1) => typeof x === 'string' && x.trim().length >= min && x.length <= max;
const getal = (x, van, tot) => typeof x === 'number' && Number.isFinite(x) && x >= van && x <= tot;
export const EIGEN = /^eigen-[a-z0-9]{4,24}$/;
export const KEUKENS = ['Belgisch', 'Italiaans', 'Frans', 'Mediterraan', 'Aziatisch', 'Indisch', 'Mexicaans', 'Andere'];

/** Geeft een schoon recept (per persoon) terug, of null. */
export function receptOk(r, prod) {
  if (!obj(r) || !EIGEN.test(r.id) || !tekst(r.naam, 80, 2) || !Array.isArray(r.type) || !r.type.length || !r.type.every((t) => TYPES.includes(t))) return null;
  if (!getal(r.minuten, 1, 600) || !getal(r.bewaartDagen, 0, 30) || !obj(r.ingredienten) || !Array.isArray(r.stappen) || r.stappen.length > 40) return null;
  const ing = Object.entries(r.ingredienten); if (!ing.length || ing.length > 40 || !ing.every(([i, h]) => prod(i) && getal(h, 0.001, 20000))) return null;
  if (!r.stappen.every((s) => obj(s) && tekst(s.tekst, 1000) && (s.timer === undefined || getal(s.timer, 1, 600)))) return null;
  if (!Array.isArray(r.toestellen) || !r.toestellen.every((o) => Array.isArray(o) && o.every((t) => tekst(t, 20)))) return null;
  const bron = typeof r.bron === 'string' && /^https?:\/\/[^\s]{4,300}$/.test(r.bron) ? r.bron : undefined;
  return { id: r.id, eigen: true, naam: r.naam.trim(), type: [...new Set(r.type)], minuten: r.minuten, bewaartDagen: r.bewaartDagen, kleur: '#E8EEE4', keuken: KEUKENS.includes(r.keuken) ? r.keuken : 'Andere',
    toestellen: r.toestellen.map((o) => [...o]), ingredienten: Object.fromEntries(ing), stappen: r.stappen.map((s) => (s.timer ? { tekst: s.tekst.trim(), timer: s.timer } : { tekst: s.tekst.trim() })), ...(bron ? { bron } : {}) };
}
export function productOk(p) {
  if (!obj(p) || !EIGEN.test(p.id) || !tekst(p.naam, 60, 2) || !['g', 'ml', 'st'].includes(p.eenheid) || !getal(p.pak, 0.1, 50000) || !getal(p.prijs, 0.01, 1000) || !getal(p.vers, 1, 3650)) return null;
  if (!['koelkast', 'diepvries', 'kast', 'kruiden'].includes(p.plaats) || !tekst(p.afdeling, 40)) return null;
  const al = Array.isArray(p.allergenen) ? p.allergenen.filter((a) => Object.hasOwn(ALLERGENEN, a)) : undefined;
  const per100 = obj(p.per100) ? schoon100(p.per100) : {}, bron = p.bron === 'Open Food Facts' ? p.bron : undefined;
  const code = typeof p.barcode === 'string' && /^\d{8,14}$/.test(p.barcode) ? p.barcode : undefined;
  return { id: p.id, eigen: true, naam: p.naam.trim(), eenheid: p.eenheid, pak: p.pak, prijs: Math.round(p.prijs * 100) / 100, vers: Math.round(p.vers), plaats: p.plaats, afdeling: p.afdeling, icoon: 'zak', ...(['groente', 'eiwit', 'zetmeel'].includes(p.groep) ? { groep: p.groep } : {}), ...(p.vleesvis === true ? { vleesvis: true } : {}), ...(al ? { allergenen: al } : {}), ...(per100.kcal !== undefined ? { per100 } : {}), ...(bron ? { bron } : {}), ...(code ? { barcode: code } : {}) };
}
