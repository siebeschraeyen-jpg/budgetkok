// Leest ingrediënten uit geplakte tekst, bv. "200 g spaghetti" of "2 el olijfolie". De gebruiker kijkt het daarna na.
const MAAT = { kg: ['g', 1000], kilo: ['g', 1000], g: ['g', 1], gr: ['g', 1], gram: ['g', 1], l: ['ml', 1000], liter: ['ml', 1000], dl: ['ml', 100], cl: ['ml', 10], ml: ['ml', 1], el: ['ml', 15], eetlepel: ['ml', 15], eetlepels: ['ml', 15], tl: ['ml', 5], kl: ['ml', 5], koffielepel: ['ml', 5], koffielepels: ['ml', 5], theelepel: ['ml', 5], theelepels: ['ml', 5], snuf: ['g', 0.5], snufje: ['g', 0.5] };
const BREUK = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
export const kaal = (t) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
const stam = (w) => kaal(w).replace(/(en|s|jes|je)$/, '').replace(/([a-z])\1$/, '$1').replace(/([aeou])\1/, '$1');
const SYN = { eieren: 'ei', knoflook: 'look', kipfilets: 'kip', spaghetti: 'pasta', ajuin: 'ui', ajuinen: 'ui', sjalot: 'ui', bloemsuiker: 'suiker', kaas: 'kaas', kikkererwten: 'kikker', wortelen: 'wortel', champignon: 'champ', parmezaanse: 'parmezaan', courgettes: 'courgette', olijfolie: 'olijfolie', olie: 'olie', aardappel: 'patat', patatten: 'patat', yoghurt: 'yoghurt', melk: 'melk', tomatenblokjes: 'tomblok', tomatenpuree: 'tompuree', kruiden: 'itkruid', kippenbouillon: 'bouil', bouillon: 'bouil', bouillonblokje: 'bouil', paprika: 'paprika' };

export function zoekProduct(naam, producten) {
  const woorden = kaal(naam).split(/[^a-z]+/).filter((w) => w.length > 1); if (!woorden.length) return null;
  const exact = Object.values(producten).find((p) => kaal(p.naam) === woorden.join(' ')); if (exact) return exact.id;
  let best = null, top = 0; const st = woorden.map(stam);
  for (const p of Object.values(producten)) {
    const n = kaal(p.naam).split(/[^a-z]+/).filter((w) => w.length > 1).map(stam), raak = n.filter((w) => st.includes(w)).length;
    const s = raak / n.length + raak * 0.1; if (raak && s > top) { top = s; best = p.id; }
  }
  for (const w of woorden) if (SYN[w] && producten[SYN[w]] && top < 1.05) return SYN[w];
  return best;
}

export function leesRegel(regel, producten, info = {}) {
  let t = regel.replace(/^[\s\-•*–]+/, '').trim(); if (!t) return null;
  for (const [b, x] of Object.entries(BREUK)) t = t.replace(new RegExp(`(\\d+)?\\s*${b}`), (_, h) => String((+h || 0) + x));
  const m = t.match(/^(\d+)\s*\/\s*(\d+)|^(\d+(?:[.,]\d+)?)/); let n = null;
  if (m) { n = m[1] ? +m[1] / +m[2] : parseFloat(m[3].replace(',', '.')); t = t.slice(m[0].length).trim(); }
  const w = t.match(/^([a-zA-Z]+)\.?\s+(.*)$/), maat = w && MAAT[w[1].toLowerCase()]; if (maat) t = w[2];
  const naam = t.replace(/\(.*?\)/g, '').split(',')[0].trim(), id = zoekProduct(naam, producten); let h = null;
  if (id && n !== null) {
    const e = producten[id].eenheid, st = info[id]?.stuk;
    if (!maat) h = e === 'st' ? n : null; else h = e === 'st' ? (st ? (n * maat[1]) / st : null) : n * maat[1];
    if (h !== null) h = Math.round(h * 100) / 100;
  }
  return { regel: regel.trim(), naam, id, h };
}
export const leesTekst = (tekst, producten, info) => tekst.slice(0, 20000).split(/\r?\n/).slice(0, 80).map((r) => leesRegel(r, producten, info)).filter(Boolean);
