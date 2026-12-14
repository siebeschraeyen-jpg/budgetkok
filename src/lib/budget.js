import { dagenInMaand } from './datum.js';

export const afrond = (x) => Math.round((x + Number.EPSILON) * 100) / 100;

/** Budget voor de geplande dagen. Een maandbedrag wordt naar rato omgerekend, naar beneden afgerond op de cent. */
export function budgetVoorPeriode({ bedrag, modus, dagen, start }) {
  if (!(bedrag > 0)) return 0;
  if (modus !== 'maand') return bedrag;
  return Math.floor((bedrag / dagenInMaand(start)) * dagen * 100 + 1e-6) / 100;
}

/** Laatste drie verschillende bedragen, het nieuwste eerst. */
export const onthoudBedrag = (lijst, bedrag, modus) =>
  [{ bedrag, modus }, ...lijst.filter((x) => x.bedrag !== bedrag || x.modus !== modus)].slice(0, 3);
