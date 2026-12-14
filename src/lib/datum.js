// Datums als 'JJJJ-MM-DD', altijd in lokale tijd (nooit toISOString: dat is UTC).
export const naarTekst = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const naarDatum = (t) => { const [j, m, d] = t.split('-').map(Number); return new Date(j, m - 1, d); };
export const vandaag = () => naarTekst(new Date());
export const plusDagen = (t, n) => { const d = naarDatum(t); d.setDate(d.getDate() + n); return naarTekst(d); };
export const verschil = (van, tot) => Math.round((naarDatum(tot) - naarDatum(van)) / 864e5);
export const dagenInMaand = (t) => { const d = naarDatum(t); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); };
export const toon = (t, opties) => naarDatum(t).toLocaleDateString('nl-BE', opties);
export const weekdag = (t) => naarDatum(t).getDay(); // 0 = zondag
