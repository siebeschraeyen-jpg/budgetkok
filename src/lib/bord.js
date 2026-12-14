// Tekent een bord van bovenaf op basis van de ingrediënten van een recept.
const SLIERT = ['pasta', 'penne', 'macaroni', 'noedels', 'rnoedels'], BROOD = ['brood', 'stok', 'pita', 'naan'];
const VELDEN = ['#A9BEFF', '#E9F056', '#FFB0C8', '#FF9468', '#2B4BF2', '#8FE3BE'];
const teken = ([so, base, ...ga]) => {let g=`<circle cx="100" cy="100" r="88" fill="#fff"/><circle cx="100" cy="100" r="76" fill="#E4E9FA"/>`;
 if(so=='kom')g+=`<circle cx="100" cy="100" r="72" fill="${base}"/>`;
 if(so=='bord')g+=`<circle cx="100" cy="100" r="70" fill="${base}"/>`;
 if(so=='toast')g+=[[-34,-8],[30,10]].map(([x,y],i)=>`<g transform="translate(${100+x} ${100+y}) rotate(${i?14:-10})"><rect x="-32" y="-42" width="64" height="84" rx="17" fill="#A85B25"/><rect x="-26" y="-36" width="52" height="72" rx="12" fill="${base}"/></g>`).join('');
 if(so=='wrap')g+=`<g transform="rotate(-32 100 100)"><rect x="34" y="66" width="132" height="68" rx="34" fill="#D7A860"/><rect x="40" y="71" width="120" height="58" rx="29" fill="${base}"/><path d="M62 66v68M88 66v68" stroke="#C98F45" stroke-width="5" opacity=".5"/></g>`;
 if(so=='rijst')g+=`<circle cx="100" cy="100" r="72" fill="#FFFDF4"/><path d="M100 28a72 72 0 0 1 0 144c-28-30-26-50-4-74 18-20 16-44 4-70z" fill="${base}"/>`+[...Array(16)].map((_,i)=>`<rect x="${42+i%4*11}" y="${68+(i>>2)*17+i%2*5}" width="9" height="4" rx="2" fill="#DDD6BE" transform="rotate(${i*47} ${46+i%4*11} ${70+(i>>2)*17})"/>`).join('');
 if(so=='sliert')g+=`<circle cx="100" cy="100" r="72" fill="${base}"/><g fill="none" stroke="#00000026" stroke-width="3" stroke-linecap="round">`+[64,55,46,37,28,18].map((x,i)=>`<ellipse cx="${100+i%2*6-3}" cy="${100+i%3*4-4}" rx="${x}" ry="${x*.86}" transform="rotate(${i*37} 100 100)" stroke-dasharray="${x*2.6} 9"/>`).join('')+'</g>';
 const tot=so=='toast'?2:so=='wrap'?3:6;
 ga.forEach((x,j)=>{const [v,kl0]=x.split('#'),kl='#'+kl0;
  if(v=='saus'){g+=`<path d="M62 96c-6-26 20-40 42-34s42 14 36 40-24 42-46 36-28-20-32-42z" fill="${kl}"/><g fill="#8F2413"><circle cx="86" cy="88" r="5"/><circle cx="112" cy="84" r="5"/><circle cx="100" cy="108" r="5"/><circle cx="124" cy="106" r="5"/><circle cx="84" cy="118" r="4"/></g>`;return}
  const n=v=='ei'?2:v=='stip'?tot*2+2:tot;
  for(let i=0;i<n;i++){const h=(i*2.4+j*1.3),rad=so=='toast'?0:so=='wrap'?0:16+Math.sqrt((i+.4)/n)*44;
   let x0=100+Math.cos(h)*rad,y0=100+Math.sin(h)*rad;
   if(so=='toast'){x0=(i%2?130:66)+(j*9-5)*(i%2?1:-1)+(v=='stip'?i*3-9:0);y0=(i%2?110:92)+(j?20:-4)}
   if(so=='wrap'){x0=140-i*9+j*10;y0=62+i*12+j*10}
   if(so=='rijst'){x0=116+(i%3)*19-(i>2?4:0);y0=62+Math.floor(i/3)*(n>8?20:42)+j*9}
   const tr=`transform="translate(${x0.toFixed(1)} ${y0.toFixed(1)}) rotate(${i*67+j*40})"`;
   g+=v=='schijf'?`<g ${tr}><circle r="14" fill="${kl}"/><circle r="9" fill="#ffffff4d"/></g>`:v=='stip'?`<circle ${tr} r="5" fill="${kl}"/>`:v=='blok'?`<rect ${tr} x="-10" y="-9" width="20" height="18" rx="5" fill="${kl}" stroke="#0000001f" stroke-width="1.500"/>`:v=='blad'?`<path ${tr} d="M-12 0C-6-10 6-10 13 0 6 10-6 10-12 0z" fill="${kl}"/>`:`<g ${tr}><path d="M-21-4c2-16 18-20 30-13s14 22 4 30-37 6-34-17z" fill="#fff" stroke="#0000001a" stroke-width="1.500"/><circle r="9" fill="#FFB81F"/></g>`}});
 return `<svg viewBox="0 0 200 200" aria-hidden="true">${g}</svg>`};

const cache = {};
export function bord(r, producten) {
  if (cache[r.id]) return cache[r.id];
  const i = r.ingredienten, een = (l) => l.some((x) => x in i);
  const soort = een(SLIERT) ? 'sliert' : i.rijst ? 'rijst' : i.wraps ? 'wrap' : een(BROOD) && !i.tomblok && !i.bouil && !(i.brood < 80) ? 'toast' : 'kom';
  const garnituur = Object.keys(i).map((x) => producten[x]).filter((p) => p.vorm && p.kleur !== r.kleur).slice(0, soort === 'toast' ? 2 : 3).map((p) => p.vorm + p.kleur);
  if (soort === 'sliert' && i.tomblok) garnituur.unshift('saus#F2502F');
  if (!garnituur.length && soort === 'kom') garnituur.push('stip#A8743A');
  return (cache[r.id] = teken([soort, r.kleur, ...garnituur]));
}
export const veld = (r) => { const k = VELDEN[r.nr % VELDEN.length]; return `background:${k};color:${k === '#2B4BF2' ? '#fff' : '#0F1430'}`; };
