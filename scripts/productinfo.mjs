// Maakt data/productinfo.json: voedingswaarden (USDA FoodData Central, SR Legacy, publiek domein), allergenen, seizoen en stukgewicht.
// Gebruik: node scripts/productinfo.mjs pad/naar/FoodData_Central_sr_legacy_food_json_2018-04.json
import fs from 'node:fs';
const { producten } = JSON.parse(fs.readFileSync('data/basisprijzen.json', 'utf8'));
// product: [fdcId, 1 = vergelijkbaar product in plaats van precies hetzelfde]
const USDA = { ei: [171287], melk: [171267], boter: [173410], kaas: [171241], sneekaas: [173419], yoghurt: [171284], platkaas: [172182, 1], hesp: [173863], kip: [171077], gehakt: [174036, 1], tomaat: [170457], wortel: [170393], paprika: [170108], champ: [169251], sla: [168429], komkommer: [168409], courgette: [169291], broc: [170379], prei: [169246], bloemkool: [169986], witloof: [170404], pompoen: [168448], aubergine: [169228], vspin: [168462], selder: [169988], kool: [169975], radijs: [169276], lenteui: [170005], kerstomaat: [170457, 1], avocado: [171705], appel: [171688], peer: [169118], citroen: [167746], druif: [174683], gember: [169231], biet: [169146], mozza: [170845], feta: [173420], roomkaas: [173418], room: [170857, 1], parmezaan: [170848], grieks: [171304], sojamelk: [172456], hummus: [174289], halloumi: [172224, 1], spek: [168277], worst: [171631, 1], kalkoen: [172941], salami: [174603], grzalm: [173687], tofu: [172475], burger: [174287], dspin: [169287], dgroen: [170471, 1], erwt: [170016], dvis: [173725], friet: [169764, 1], dbroc: [169968], dboon: [169962], stick: [174195], dzalm: [175167], garnaal: [175179], dfruit: [168209, 1], soepgroen: [170471, 1], kroket: [170047, 1], dpizza: [170317, 1], dmais: [168399], brood: [172688], pasta: [168927], penne: [168927], macaroni: [168927], lasagne: [168927], rijst: [169756], ui: [170000], rodeui: [170000], look: [169230], patat: [170026], tomblok: [170051], haver: [173904], banaan: [173944], pinda: [174266], choco: [168000], confituur: [169641], honing: [169640], bonen: [174285], kikker: [173800], linzen: [172421], rlinzen: [174284], mais: [169214], tonijn: [173709], witbonen: [175182], zwbonen: [175238], passata: [170546], tompuree: [170459], kokos: [170173], noedels: [169755], wraps: [167535], couscous: [169699], bulgur: [170688], quinoa: [168874], rnoedels: [169742], pureevlok: [170445], pita: [174915], naan: [171845], stok: [172675], beschuit: [174981], crackers: [174982], granola: [171646, 1], cornflakes: [174648], zoetpatat: [168482], bloem: [169761], suiker: [169655], bakpoeder: [172803], rozijn: [168165], chocolade: [170271], paneer: [174928], sardien: [175139], makreel: [175121], olijf: [169096], augurk: [168558], zongedroogd: [169384], pesto: [171580], pastasaus: [171192], tomsoep: [171176, 1], olie: [171017], olijfolie: [171413], kerrie: [170924], papp: [171329], itkruid: [171328, 1], oreg: [171328], basil: [171317], tijm: [170938], laurier: [170917], nootm: [171326], kurkuma: [172231], lookpoeder: [171325], peterselie: [170930], kaneel: [171320], komijn: [170923], chilip: [171319], sesam: [170150], soja: [174277], ketjap: [171167, 1], sriracha: [171186], mosterd: [172234], mayo: [171009], ketchup: [168556], azijn: [172237], noten: [169428, 1], bouil: [171563, 1] };
// Eetbaar gewicht van één stuk in gram (schatting).
const STUK = { ei: 55, sla: 250, komkommer: 330, avocado: 140, appel: 150, peer: 150, citroen: 60, banaan: 115, burger: 90, stick: 28, dpizza: 340, look: 4, wraps: 45, pita: 60, naan: 110, bouil: 10 };
// Gebruikelijke allergenen volgens de 14 groepen van de EU. Bewust ruim: ook wat er meestal in zit.
const A = { gluten: 'brood pasta penne macaroni lasagne noedels wraps couscous bulgur gnocchi pita naan stok beschuit crackers muesli granola cornflakes haver bloem paneer stick kroket dpizza burger veggehakt worst specu soja bouil tomsoep ketjap', melk: 'melk boter kaas sneekaas yoghurt platkaas mozza feta roomkaas room parmezaan grieks halloumi choco pesto naan dpizza burger veggehakt kroket pureevlok chocolade tomsoep granola muesli worst', ei: 'ei mayo noedels burger veggehakt lasagne gnocchi kroket', soja: 'sojamelk tofu soja burger veggehakt choco chocolade ketjap specu', pinda: 'pinda noten', noten: 'noten choco pesto muesli granola chocolade', vis: 'dvis stick dzalm grzalm tonijn sardien makreel currypasta', schaaldieren: 'garnaal currypasta', selder: 'selder bouil soepgroen veggehakt worst tomsoep kerrie', mosterd: 'mosterd mayo augurk kerrie worst', sesam: 'sesam hummus crackers', sulfiet: 'rozijn azijn zongedroogd mosterd', lupine: '', weekdieren: 'currypasta' };
// Maanden waarin de groente of het fruit in België in het seizoen is (vollegrond of bewaring).
const M = (van, tot) => { const u = []; for (let m = van; ; m = (m % 12) + 1) { u.push(m); if (m === tot) return u; } };
const SEIZOEN = { tomaat: M(6, 10), kerstomaat: M(6, 10), wortel: M(6, 3), paprika: M(6, 10), sla: M(5, 10), komkommer: M(5, 9), courgette: M(6, 10), broc: M(6, 11), prei: M(9, 4), bloemkool: M(5, 11), witloof: M(10, 4), pompoen: M(9, 2), aubergine: M(7, 10), vspin: M(4, 10), selder: M(6, 11), kool: M(7, 3), radijs: M(4, 10), lenteui: M(4, 10), appel: M(8, 4), peer: M(8, 3), druif: M(8, 10), biet: M(7, 3), ui: M(7, 4), patat: M(6, 4), champ: M(1, 12) };

const NUT = { 1008: 'kcal', 1003: 'eiwit', 1005: 'koolhydraten', 2000: 'suiker', 1004: 'vet', 1258: 'verzadigd', 1079: 'vezel', 1093: 'zout' };
const usda = Object.fromEntries(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).SRLegacyFoods.map((f) => [f.fdcId, f]));
const uit = {};
for (const p of producten) {
  const x = {}, u = USDA[p.id];
  if (u) {
    const f = usda[u[0]]; if (!f) throw new Error('niet gevonden: ' + p.id);
    const per100 = {};
    for (const n of f.foodNutrients) { const k = NUT[n.nutrient.id]; if (k && n.amount != null) per100[k] = Math.round((k === 'zout' ? (n.amount * 2.5) / 1000 : n.amount) * 100) / 100; }
    x.per100 = per100; x.fdc = u[0]; x.usda = f.description; if (u[1]) x.vergelijkbaar = true;
  }
  const al = Object.keys(A).filter((a) => A[a].split(' ').includes(p.id)); if (al.length) x.allergenen = al;
  if (SEIZOEN[p.id]) x.seizoen = SEIZOEN[p.id];
  if (p.eenheid === 'st') { if (!STUK[p.id]) throw new Error('stukgewicht ontbreekt: ' + p.id); x.stuk = STUK[p.id]; }
  else if (p.id === 'olie' || p.id === 'olijfolie') x.dichtheid = 0.92;
  uit[p.id] = x;
}
for (const a in A) for (const id of A[a].split(' ')) if (id && !uit[id]) throw new Error('allergeen voor onbekend product: ' + id);
fs.writeFileSync('data/productinfo.json', JSON.stringify({ bron: 'USDA FoodData Central, SR Legacy (april 2018), publiek domein', url: 'https://fdc.nal.usda.gov/', producten: uit }));
console.log(Object.keys(uit).length, 'producten, zonder voedingswaarde:', Object.keys(uit).filter((i) => !uit[i].per100).join(', '));
for (const i in uit) if (uit[i].per100 && Object.keys(uit[i].per100).length < 8) console.log(i, 'mist', Object.values(NUT).filter((k) => !(k in uit[i].per100)).join(','));
