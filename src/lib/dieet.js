// Dieetwensen en het aantal personen: puur rekenwerk.
export const DIEET = { alles: 'Ik eet alles', pesco: 'Pescotarisch', veggie: 'Vegetarisch', vegan: 'Veganistisch' };
const VLEES = ['hesp', 'kip', 'gehakt', 'spek', 'worst', 'kalkoen', 'salami'];
const VIS = ['grzalm', 'tonijn', 'dvis', 'stick', 'dzalm', 'garnaal', 'sardien', 'makreel'];
// Ook producten waar meestal ei, melk of honing in zit. Liever te streng dan verkeerd.
const DIERLIJK = ['ei', 'melk', 'boter', 'kaas', 'sneekaas', 'yoghurt', 'platkaas', 'mozza', 'feta', 'roomkaas', 'room', 'parmezaan', 'grieks', 'halloumi', 'honing', 'choco', 'mayo', 'pesto', 'naan', 'burger', 'veggehakt', 'noedels', 'dpizza', 'kroket', 'lasagne', 'pureevlok', 'gnocchi', 'muesli', 'granola'];
const VERBODEN = { alles: [], pesco: VLEES, veggie: [...VLEES, ...VIS], vegan: [...VLEES, ...VIS, ...DIERLIJK] };
export const verboden = (dieet) => VERBODEN[dieet] ?? [];

/** Recepten staan voor 1 persoon in het bestand. Hier vermenigvuldigen we de hoeveelheden. */
export const voorPersonen = (recepten, n) => n === 1 ? recepten : Object.fromEntries(Object.entries(recepten).map(([id, r]) =>
  [id, { ...r, ingredienten: Object.fromEntries(Object.entries(r.ingredienten).map(([i, h]) => [i, Math.round(h * n * 1000) / 1000])) }]));
