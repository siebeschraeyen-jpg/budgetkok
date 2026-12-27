// Kleine hulpjes voor zinnen in het Nederlands.
import { plusDagen, toon } from './datum.js';
export const nl = (x, n = 1) => String(Math.round(x * 10 ** n) / 10 ** n).replace('.', ',');
export const mv = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
export const dagNaam = (d, vandaag) => (d === vandaag ? 'vandaag' : d === plusDagen(vandaag, 1) ? 'morgen' : d === plusDagen(vandaag, -1) ? 'gisteren' : toon(d, { weekday: 'long' }));
export const kort = (d) => toon(d, { weekday: 'short', day: 'numeric', month: 'short' });
export const vervalt = (over) => (over < -1 ? `${-over} dagen over datum` : over === -1 ? 'gisteren vervallen' : over === 0 ? 'vervalt vandaag' : over === 1 ? 'vervalt morgen' : `nog ${over} dagen goed`);
export const groet = (uur) => (uur < 6 ? 'Goedenacht' : uur < 12 ? 'Goedemorgen' : uur < 18 ? 'Goedemiddag' : 'Goedenavond');
export const leesGetal = (t) => { const x = parseFloat(String(t ?? '').replace(',', '.')); return Number.isFinite(x) ? x : null; };
export const kaalTekst = (t) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
export const komma = (x) => (x === null || x === undefined ? '' : String(Math.round(x * 100) / 100).replace('.', ','));
export const rest = (p, over) => { if (over < 1e-6) return 'gaat helemaal op'; if (p.eenheid !== 'st' && over >= 1000) return `${nl(over / 1000)} ${p.eenheid === 'g' ? 'kg' : 'l'} over`; const n = Math.round(over * 10) / 10; return `${nl(n)} ${p.eenheid === 'st' ? (n > 1 ? 'stuks' : 'stuk') : p.eenheid} over`; };
