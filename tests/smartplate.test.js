import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tel, min, centen } from '../src/lib/geld.js';
import { inhoud, vervangers, TYPES } from '../src/lib/maaltijd.js';
import { bereken, maakPlan, alternatieven } from '../src/lib/planner.js';
import { voeding, allergenenVan, metAllergeen, seizoen } from '../src/lib/voeding.js';
import { straffen, gewichten, STRATEGIE } from '../src/lib/strategie.js';
import { vergelijk, tweeWinkels, herkomst, eenheidsprijs } from '../src/lib/winkelvergelijk.js';
import { wijzig, draaiTerug, bijnaOp } from '../src/lib/voorraad.js';
import { reeks, verdeel, gepland, periode, csv } from '../src/lib/analyse.js';
import { leesRegel, leesTekst, zoekProduct } from '../src/lib/invoer.js';
import { receptOk, productOk } from '../src/lib/eigen.js';
import { metOverdracht } from '../src/lib/maand.js';
import { maakBackup, leesBackup } from '../src/lib/backup.js';

const lees = (f) => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url), 'utf8'));
const basis = lees('basisprijzen.json'), producten = Object.fromEntries(basis.producten.map((p) => [p.id, p])), recepten = Object.fromEntries(lees('recepten.json').recepten.map((r) => [r.id, r])), info = lees('productinfo.json').producten;
const prijzen = Object.fromEntries(basis.producten.map((p) => [p.id, { prijs: p.prijs, winkel: 'Aldi' }]));
const opt = (x = {}) => ({ recepten, producten, prijzen, voorraad: {}, toestellen: ['kookplaat', 'oven', 'microgolf', 'blender'], dagen: 7, eten: ['avond'], budget: 60, start: '2026-12-14', maxtijd: 45, zaad: 3, ...x });

test('geld: honderd keer tien cent is precies tien euro', () => {
  assert.equal(tel(Array(100).fill(0.1)), 10); assert.equal(tel([1.005, 2.675]), 3.69); assert.equal(min(0.3, 0.1), 0.2); assert.equal(centen(19.99), 1999);
});
test('maaltijd: ander aantal personen, vervangen en weglaten', () => {
  const r = { ingredienten: { kip: 300, rijst: 200, olie: 10 } };
  assert.equal(inhoud(r, { r: 'x' }, 2), r.ingredienten);
  assert.deepEqual(inhoud(r, { r: 'x', p: 4 }, 2), { kip: 600, rijst: 400, olie: 20 });
  assert.deepEqual(inhoud(r, { r: 'x', wissel: { kip: 'tofu', olie: null } }, 2), { tofu: 300, rijst: 200 });
  assert.deepEqual(inhoud(r, { r: 'x', wissel: { kip: 'rijst' } }, 2), { rijst: 500, olie: 10 });
});
test('vervangers hebben dezelfde eenheid en vermijden wat je niet eet', () => {
  const v = vervangers('kip', producten, ['spek']).map((p) => p.id); assert.ok(v.includes('tofu') && v.includes('gehakt') && !v.includes('spek') && !v.includes('kip') && !v.includes('ei'));
});
test('boodschappen volgen het aantal personen en de wissels per maaltijd', () => {
  const b = (m) => bereken({ maaltijden: [{ avond: m }], recepten, producten, prijzen, voorraad: {}, personen: 1 });
  const n = (x, id) => x.items.find((i) => i.id === id)?.n ?? 0;
  assert.equal(n(b({ r: 'kipcurry' }), 'kip'), 1); assert.ok(n(b({ r: 'kipcurry', p: 6 }), 'kip') >= 2);
  const w = b({ r: 'kipcurry', wissel: { kip: 'tofu' } }); assert.equal(n(w, 'kip'), 0); assert.equal(n(w, 'tofu'), 1);
  assert.deepEqual(b({ uit: true }).items, []);
});
test('planner: uit eten blijft leeg, personen blijven op hun plek, snacks en desserts worden ingevuld', () => {
  const p = maakPlan(opt({ eten: TYPES, budget: 120, huidig: [{ avond: { uit: true }, middag: { r: 'croque', p: 3 } }] }));
  assert.deepEqual(p.maaltijden[0].avond, { uit: true }); assert.equal(p.maaltijden[0].middag.p, 3);
  for (const d of p.maaltijden) for (const t of TYPES) assert.ok(d[t], t);
  for (const d of p.maaltijden) assert.ok(recepten[d.snack.r].type.includes('snack') && recepten[d.dessert.r].type.includes('dessert'));
  assert.ok(alternatieven(opt({ eten: TYPES, huidig: p.maaltijden }), 1, 'dessert').length > 4);
});
test('planner: 30 dagen met alle maaltijden blijft vlot en binnen budget', () => {
  const t = Date.now(), p = maakPlan(opt({ dagen: 30, eten: TYPES, budget: 260 })); assert.ok(p.haalbaar, `${p.totaal}`); assert.ok(Date.now() - t < 20000);
});
test('strategieën doen wat ze beloven', () => {
  const st = (s, z) => { const p = maakPlan(opt({ zaad: z, strategie: s, straf: straffen(s, recepten, producten, info, 12), gewicht: gewichten(s) })), r = p.maaltijden.map((d) => recepten[d.avond.r]); return { p, r }; };
  const gem = (s, f) => { let x = 0; for (const z of [1, 2, 3, 4]) x += f(st(s, z)); return x / 4; };
  const eiwit = ({ r }) => r.reduce((a, x) => a + voeding(x.ingredienten, producten, info).eiwit, 0), tijd = ({ r }) => r.reduce((a, x) => a + x.minuten, 0), kost = ({ p }) => p.totaal;
  assert.ok(gem('eiwit', eiwit) > gem('prijs', eiwit) * 1.1); assert.ok(gem('snel', tijd) < gem('prijs', tijd) * 0.85); assert.ok(gem('goedkoop', kost) < gem('prijs', kost));
  const pit = ({ r }) => r.filter((x) => 'chilip' in x.ingredienten || 'currypasta' in x.ingredienten).length; assert.equal(gem('gezin', pit), 0);
  for (const s in STRATEGIE) assert.ok(gewichten(s).prijs > 0);
});
test('wat bijna vervalt, komt sneller in je menu', () => {
  let met = 0, zonder = 0; for (const zaad of [1, 2, 3, 4, 5, 6]) { const v = { voorraad: { bloemkool: 800, aubergine: 600 }, zaad, budget: 50 }; const telt = (p) => p.maaltijden.filter((d) => 'bloemkool' in recepten[d.avond.r].ingredienten).length; met += telt(maakPlan(opt({ ...v, eerst: { bloemkool: true } }))); zonder += telt(maakPlan(opt(v))); }
  assert.ok(met >= zonder && met >= 4, `${met} ${zonder}`);
});
test('voeding: rekent per hoeveelheid en verzint niets', () => {
  const v = voeding({ rijst: 100, olie: 10 }, producten, info); assert.ok(Math.abs(v.kcal - (365 + 884 * 0.092)) < 1); assert.deepEqual(v.mist, []);
  const w = voeding({ gnocchi: 250, dspin: 100 }, producten, info); assert.deepEqual(w.mist, ['gnocchi']); assert.ok(w.dekking < 0.5);
  assert.ok(voeding({ dvis: 100 }, producten, info).deels.includes('vezel'));
  for (const r of Object.values(recepten)) { const k = voeding(r.ingredienten, producten, info); assert.ok(k.kcal > 60 && k.kcal < 1400, `${r.id} ${k.kcal}`); }
});
test('allergenen', () => {
  assert.deepEqual(allergenenVan(recepten['roerei'].ingredienten, info), ['gluten', 'melk', 'ei']); assert.ok(metAllergeen(['pinda'], info).includes('pinda')); assert.deepEqual(metAllergeen([], info), []);
  const niet = metAllergeen(['gluten', 'melk'], info), p = maakPlan(opt({ niet, budget: 80 })); for (const d of p.maaltijden) assert.deepEqual(allergenenVan(recepten[d.avond.r].ingredienten, info).filter((a) => a === 'gluten' || a === 'melk'), []);
});
test('seizoen', () => { assert.ok(seizoen({ witloof: 1 }, info, 12).past); assert.ok(!seizoen({ courgette: 1 }, info, 1).past); assert.ok(!seizoen({ rijst: 1 }, info, 1).past); });

test('winkels: ontbreekt er iets, dan nooit bovenaan', () => {
  const P = { a: { X: 1, Y: 2, Z: 0.5 }, b: { X: 3, Y: 1, Z: null } }, prijs = (i, w) => P[i][w];
  const v = vergelijk({ a: 2, b: 1 }, ['X', 'Y', 'Z'], prijs, (i, w) => w === 'X' && i === 'a');
  assert.deepEqual(v.map((x) => [x.winkel, x.totaal, x.volledig]), [['X', 5, true], ['Y', 5, true], ['Z', 1, false]]); assert.equal(v[0].bevestigd, 1); assert.equal(v[0].geschat, 1);
  const t = tweeWinkels({ a: 2, b: 1 }, ['X', 'Y', 'Z'], prijs, 2); assert.deepEqual(t.winkels, ['Y', 'Z']); assert.equal(t.winst, 3); assert.equal(t.netto, 1); assert.ok(t.loont); assert.ok(!tweeWinkels({ a: 2, b: 1 }, ['X', 'Y', 'Z'], prijs, 3).loont);
});
test('herkomst van een prijs', () => { assert.equal(herkomst(undefined, null, '2026-12-27').soort, 'geschat'); assert.ok(herkomst(2, '2026-12-20', '2026-12-27').zeker); assert.equal(herkomst(2, '2026-10-01', '2026-12-27').soort, 'oud'); assert.deepEqual(eenheidsprijs({ eenheid: 'g', pak: 500 }, 1.5), { x: 3, per: 'kg' }); });

test('voorraad: logboek, vervaldatum en terugdraaien', () => {
  const o = (nr) => ({ vandaag: '2026-12-27', nr, vers: 5 }); let s = { voorraad: {}, info: {}, log: [] };
  s = wijzig(s, 'kip', 400, 'gekocht', o('1')); assert.equal(s.info.kip.tot, '2027-01-01'); s = wijzig(s, 'kip', 100, 'gekookt', o('2')); s = wijzig(s, 'kip', 500, 'gekocht', o('3')); assert.equal(s.log.length, 3);
  const t = draaiTerug(s, '2', o('4')); assert.equal(t.voorraad.kip, 800); assert.ok(t.log.find((x) => x.nr === '2').terug); assert.equal(draaiTerug(t, '2', o('5')), t);
  const leeg = wijzig(s, 'kip', 0, 'weggegooid', o('6')); assert.ok(!('kip' in leeg.voorraad) && !('kip' in leeg.info)); const terug = draaiTerug(leeg, '6', o('7')); assert.equal(terug.voorraad.kip, 500); assert.equal(terug.info.kip.tot, '2027-01-01');
  assert.deepEqual(bijnaOp({ a: 1, b: 1, c: 1 }, { a: { tot: '2026-12-29' }, b: { tot: '2026-12-26' }, c: { tot: '2027-02-01' } }, '2026-12-27').map((x) => [x.id, x.over]), [['b', -1], ['a', 2]]);
});

const T = [{ datum: '2026-11-30', winkel: 'Aldi', bedrag: 10.1 }, { datum: '2026-12-02', winkel: 'Lidl', bedrag: 20.2, geraamd: 18 }, { datum: '2026-12-26', winkel: 'Aldi', bedrag: 5, cat: 'buitenshuis' }];
test('analyse: reeksen, verdeling en export', () => {
  const m = reeks(T, { van: '2026-10-01', tot: '2026-12-27', per: 'maand' }); assert.deepEqual(m.map((x) => x.bedrag), [0, 10.1, 25.2]);
  const w = reeks(T, { van: '2026-11-30', tot: '2026-12-27', per: 'week' }); assert.equal(w.length, 4); assert.equal(w[0].bedrag, 30.3);
  assert.deepEqual(verdeel(T, { van: '2026-01-01', tot: '2026-12-31' }, (t) => t.winkel).map((x) => x.k), ['Lidl', 'Aldi']); assert.deepEqual(gepland(T, { van: '2026-01-01', tot: '2026-12-31' }), { aantal: 1, geraamd: 18, echt: 20.2 });
  assert.equal(reeks([], periode('jaar', '2026-12-27')).length, 12);
  assert.equal(csv([['a;b', '=SOM(A1)', 1.5]]), '\uFEFF"a;b";\'=SOM(A1);1,5\r\n');
});
test('overdracht schuift enkel een voorbije maand met tickets door', () => {
  const M = { '2026-10': { budget: 100 }, '2026-11': { budget: 100 }, '2026-12': { budget: 100 } }, o = metOverdracht(M, T, '2026-12-27');
  assert.equal(o['2026-12'].budget, 189.9); assert.equal(o['2026-12'].overdracht, 89.9); assert.equal(o['2026-11'].budget, 100);
});

test('ingrediënten uit tekst', () => {
  const r = (t) => { const x = leesRegel(t, producten, info); return [x.id, x.h]; };
  assert.deepEqual(r('200 g spaghetti'), ['pasta', 200]); assert.deepEqual(r('- 2 el olijfolie'), ['olijfolie', 30]); assert.deepEqual(r('1,5 kg aardappelen'), ['patat', 1500]); assert.deepEqual(r('3 eieren'), ['ei', 3]); assert.deepEqual(r('2 teentjes knoflook'), ['look', 2]); assert.deepEqual(r('½ komkommer'), ['komkommer', 0.5]); assert.equal(r('2 tomaten')[1], null); assert.equal(zoekProduct('drakenvlees', producten), null);
  assert.equal(leesTekst('100 g rijst\n\n1 blik kokosmelk', producten, info).length, 2);
});
const eigenR = { id: 'eigen-abcd12', naam: 'Mijn <b>pasta</b>', type: ['avond'], minuten: 20, bewaartDagen: 1, toestellen: [['kookplaat']], ingredienten: { pasta: 100, 'eigen-prod1': 50 }, stappen: [{ tekst: 'Kook.' }], bron: 'javascript:alert(1)' };
const eigenP = { id: 'eigen-prod1', naam: 'Truffelkaas', eenheid: 'g', pak: 150, prijs: 4.5, vers: 20, plaats: 'koelkast', afdeling: 'Zuivel en eieren' };
test('eigen recepten en producten worden streng nagekeken', () => {
  const ok = (i) => i === 'pasta' || i === 'eigen-prod1'; const r = receptOk(eigenR, ok); assert.ok(r.eigen && !r.bron); assert.equal(receptOk({ ...eigenR, id: 'dal' }, ok), null); assert.equal(receptOk({ ...eigenR, ingredienten: { x: 1 } }, ok), null); assert.equal(receptOk({ ...eigenR, minuten: NaN }, ok), null);
  assert.ok(productOk(eigenP)); assert.equal(productOk({ ...eigenP, prijs: -1 }), null); assert.equal(productOk({ ...eigenP, id: '__proto__' }), null);
});
test('back-up neemt alle nieuwe gegevens mee en laat foute vallen', () => {
  const staat = { klaar: true, winkels: ['Aldi'], voorraad: { kip: 100 }, voorraadinfo: { kip: { tot: '2026-12-30' } }, allergie: ['pinda', 'x'], strategie: 'eiwit', fav: ['dal', 'weg'], scores: { dal: 5, kipcurry: 9 }, notities: { dal: 'lekker' }, eigenRecepten: [eigenR], eigenProducten: [eigenP], tickets: [{ id: 'a', datum: '2026-12-02', winkel: 'Ergens anders', bedrag: 12, cat: 'buitenshuis' }], extra: [{ id: 'e', naam: 'Kaarsen', n: 1, af: false }],
    plan: { start: '2026-12-27', dagen: 1, eten: ['avond', 'snack'], bedrag: 20, modus: 'periode', betaald: 0, gekocht: [], winkels: ['Aldi'], bespaard: 0, maaltijden: [{ avond: { r: 'eigen-abcd12', p: 3, wissel: { pasta: 'penne' } }, snack: { uit: true } }] } };
  const { staat: u, planWeg } = leesBackup(maakBackup(staat), { producten, recepten, winkels: basis.winkels });
  assert.equal(planWeg, false); assert.deepEqual(u.plan, staat.plan); assert.deepEqual(u.allergie, ['pinda']); assert.deepEqual(u.fav, ['dal']); assert.deepEqual(u.scores, { dal: 5 }); assert.equal(u.eigenRecepten.length, 1); assert.equal(u.tickets.length, 1); assert.equal(u.extra.length, 1); assert.equal(u.voorraadinfo.kip.tot, '2026-12-30');
});
import { codeOk, leesOff } from '../src/lib/barcode.js';
test('barcode: controlecijfer en wantrouwig lezen', () => {
  assert.ok(codeOk('3017620422003')); assert.ok(!codeOk('3017620422004')); assert.ok(codeOk('96385074')); assert.ok(!codeOk('abc'));
  const x = leesOff({ status: 1, product: { product_name: '<img src=x>Pasta', quantity: '500 g', brands: 'Merk, Ander', allergens_tags: ['en:gluten', 'en:iets'], nutriments: { 'energy-kcal_100g': 350, fat_100g: -4, proteins_100g: '12' } } });
  assert.deepEqual(x, { naam: 'img src=x Pasta', merk: 'Merk', eenheid: 'g', pak: 500, allergenen: ['gluten'], bekend: true, per100: { kcal: 350 } }); assert.equal(leesOff({ status: 0 }), null); assert.equal(leesOff(null), null);
});
