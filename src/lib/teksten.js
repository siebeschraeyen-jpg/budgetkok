export const TOESTELLEN = [['kookplaat', 'Kookplaat'], ['oven', 'Oven'], ['microgolf', 'Microgolf'], ['airfryer', 'Airfryer'], ['waterkoker', 'Waterkoker'], ['rijstkoker', 'Rijstkoker'], ['blender', 'Blender'], ['broodrooster', 'Broodrooster'], ['tosti', 'Tosti-ijzer'], ['slowcooker', 'Slowcooker'], ['wok', 'Wok of pan'], ['steelpan', 'Steelpan']];
export const TNAAM = Object.fromEntries(TOESTELLEN);
export const MAAL = { ontbijt: 'Ontbijt', middag: 'Middag', avond: 'Avond' };
export const PLAATSEN = [['koelkast', 'Koelkast'], ['diepvries', 'Diepvries'], ['kast', 'Kast'], ['kruiden', 'Kruiden']];
// Eigen neutrale kleuren, bewust niet die van de winkels zelf.
export const WKLEUR = { Aldi: '#FF9E7A', Lidl: '#E9B93B', Colruyt: '#FF8FB1', Delhaize: '#62D2A2', Carrefour: '#B79CFF', 'Albert Heijn': '#FFB84D', 'Intermarché': '#6BC5FF', Okay: '#C6D94A', Spar: '#FF7F6B' };
/** Officiële folderpagina's. De app opent ze enkel, ze haalt er niets op. */
export const FOLDERS = { Aldi: 'https://www.aldi.be/folders.html', Lidl: 'https://www.lidl.be/c/nl-BE/folders-magazines/s10008101', Colruyt: 'https://www.colruyt.be/nl/folders', Delhaize: 'https://www.delhaize.be/nl/folder', Carrefour: 'https://www.carrefour.be/nl/folders', 'Albert Heijn': 'https://www.ah.be/bonus/folder', 'Intermarché': 'https://www.intermarche.be/nl/folders/', Okay: 'https://www.okay.be/nl/promos/folder-okay', Spar: 'https://www.spar.be/promoties' };
/** Zachte afbreekpunten voor lange namen op smalle tegels. */
export const breek = (n) => n.replace(/(?<=\p{L}{3})(blokjes|poeder|erwten|erwtjes|groenten|rooster|boontjes|kroketjes|tomaatjes|spinazie|broccoli|frieten|sneetjes|mengeling|drink|bladen|kruiden|burgers|gnons|pizza|mais|puree|pasta|gedroogde|soep|bloemolie|muskaat)(?!\p{L})/giu, '\u00AD$1');
