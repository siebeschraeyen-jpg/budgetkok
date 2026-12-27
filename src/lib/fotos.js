import data from '../../data/fotos.json';
/** Sommige gerechten delen een foto: gebruik = { recept: foto }. */
export const fotoVan = (id) => { const f = data.gebruik[id] ?? id; return data.fotos[f] ? `./fotos/${f}.webp` : ''; };
export const bronnen = Object.values(data.fotos);
