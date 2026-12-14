import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pakkenKost, slimAantal, inkoop, promoTekst, promoOk } from '../src/lib/promos.js';
import { prijsBij, prijstabel, kiesWinkels } from '../src/lib/prijzen.js';
import { koop, bereken, maakPlan, TYPES } from '../src/lib/planner.js';

const lees = (f) => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url), 'utf8'));
const basis = lees('basisprijzen.json'), producten = Object.fromEntries(basis.producten.map((p) => [p.id, p]));
const recepten = Object.fromEntries(lees('recepten.json').recepten.map((r) => [r.id, r]));
const prijs = (p, w) => prijsBij(p, w, basis.winkels), dagen = { nu: '2026-12-14', 0: '2026-12-14', 1: '2026-12-21' };
const promo = (x) => ({ id: 'x', product: 'a', winkel: 'Aldi', van: '2026-12-14', tot: '2026-12-20', ...x });

test('elke soort promo wordt juist omgerekend', () => {
  const k = (soort, n, x = {}) => pakkenKost(2, { soort, ...x }, n);
  assert.deepEqual([1, 2, 3, 4].map((n) => k('1+1', n)), [2, 2, 4, 4]);
  assert.deepEqual([1, 2, 3, 6].map((n) => k('2+1', n)), [2, 4, 4, 8]);
  assert.deepEqual([1, 2, 3, 4].map((n) => k('tweede', n)), [2, 3, 5, 6]);
  assert.equal(k('korting', 3, { waarde: 25 }), 4.5);
  assert.deepEqual([1, 2].map((n) => k('korting', n, { waarde: 50, vanaf: 2 })), [2, 2]);
  assert.equal(k('prijs', 2, { waarde: 1.49 }), 2.98);
  assert.equal(pakkenKost(2, null, 3), 6);
});
test('een extra pak enkel als het niets meer kost', () => {
  assert.equal(slimAantal(2, { soort: '1+1' }, 1), 2); assert.equal(slimAantal(2, { soort: '1+1' }, 2), 2);
  assert.equal(slimAantal(2, { soort: '2+1' }, 1), 1); assert.equal(slimAantal(2, { soort: '2+1' }, 2), 3);
  assert.equal(slimAantal(2, { soort: 'tweede' }, 1), 1);
  assert.equal(slimAantal(2, { soort: 'korting', waarde: 50, vanaf: 2 }, 1), 2);
});
test('een promo die duurder is dan een andere winkel wordt niet gebruikt', () => {
  const rij = { prijs: 1, winkel: 'Lidl', promos: { 0: [{ winkel: 'Aldi', prijs: 3, promo: { soort: '1+1' } }] } };
  assert.equal(inkoop(rij, 0, 1).winkel, 'Lidl'); assert.equal(inkoop(rij, 0, 2).winkel, 'Lidl');
  assert.equal(inkoop({ ...rij, prijs: 2 }, 0, 2).winkel, 'Aldi');
});
test('gratis pak gaat mee, ook als je er maar één nodig hebt', () => {
  const rij = { prijs: 2, winkel: 'Aldi', promos: { 0: [{ winkel: 'Aldi', prijs: 2, promo: { soort: '1+1' } }] } };
  assert.deepEqual([inkoop(rij, 0, 1).n, inkoop(rij, 0, 1).kost], [2, 2]);
});
test('een promo telt enkel op de winkeldag waarop hij geldt', () => {
  const t = prijstabel({ a: { id: 'a', prijs: 2, pak: 1 } }, ['Aldi'], (p) => p.prijs, { promos: [promo({ soort: 'prijs', waarde: 1 })], dagen });
  assert.equal(inkoop(t.a, 0, 1).kost, 1); assert.equal(inkoop(t.a, 1, 1).kost, 2); assert.equal(inkoop(t.a, 'nu', 1).kost, 1);
});
test('het gratis pak wordt later in de week opgebruikt', () => {
  const rij = { prijs: 2, winkel: 'Aldi', promos: { 0: [{ winkel: 'Aldi', prijs: 2, promo: { soort: '1+1' } }] } };
  const k = koop({ pak: 100, vers: 7 }, [{ dag: 0, hoeveel: 100 }, { dag: 3, hoeveel: 100 }], 0, rij);
  assert.equal(k.pakken, 2); assert.equal(k.over, 0);
});
test('lijst: kosten, winkel en totaal kloppen met de promo', () => {
  const prod = { a: { id: 'a', prijs: 2, pak: 100, vers: 30 } }, prijzen = prijstabel(prod, ['Aldi'], (p) => p.prijs, { promos: [promo({ soort: '1+1' })], dagen });
  const b = bereken({ maaltijden: [{ avond: { r: 'r' } }, { avond: { r: 'r' } }], recepten: { r: { ingredienten: { a: 100 } } }, producten: prod, prijzen, voorraad: {} });
  assert.equal(b.totaal, 2); assert.equal(b.items[0].n, 2); assert.equal(b.items[0].promo.soort, '1+1'); assert.equal(b.promoWinst, 2);
});
test('winkelkeuze houdt rekening met promo\'s', () => {
  const p = { a: { id: 'a', prijs: 2 } }, pr = (x, w) => (w === 'Spar' ? 2.4 : 2);
  assert.deepEqual(kiesWinkels({ a: 2 }, p, ['Aldi', 'Spar'], 1, pr), ['Aldi']);
  assert.deepEqual(kiesWinkels({ a: 2 }, p, ['Aldi', 'Spar'], 1, pr, { promos: [promo({ winkel: 'Spar', soort: '1+1' })], dagen }), ['Spar']);
  assert.deepEqual(kiesWinkels({ a: 2 }, p, ['Aldi', 'Spar'], 1, pr, { moet: 'Spar' }), ['Spar']);
});
test('planner met promo\'s: binnen budget, totaal klopt met de lijst', () => {
  const ids = Object.keys(producten).slice(0, 40), soorten = [{ soort: '1+1' }, { soort: 'korting', waarde: 50, vanaf: 2 }, { soort: 'tweede' }, { soort: '2+1' }];
  const promos = ids.map((product, i) => promo({ product, ...soorten[i % 4] })), prijzen = prijstabel(producten, ['Aldi', 'Lidl'], prijs, { promos, dagen });
  for (const zaad of [1, 2, 3]) {
    const p = maakPlan({ recepten, producten, prijzen, voorraad: {}, toestellen: ['kookplaat', 'microgolf'], dagen: 10, eten: TYPES, budget: 35, start: '2026-12-14', maxtijd: 45, zaad });
    const b = bereken({ maaltijden: p.maaltijden, recepten, producten, prijzen, voorraad: {} });
    assert.ok(p.haalbaar && p.totaal <= 35); assert.ok(Math.abs(b.items.reduce((s, i) => s + i.kost, 0) - p.totaal) < 0.01);
    for (const i of b.items) if (i.week === 1) assert.equal(i.promo, undefined);
  }
});
test('tekst en controle', () => {
  assert.equal(promoTekst({ soort: 'korting', waarde: 25, vanaf: 2 }), '-25% vanaf 2 stuks'); assert.equal(promoTekst({ soort: 'prijs', waarde: 1.5 }), '€1,50 per pak');
  assert.ok(promoOk(promo({ soort: '1+1' }))); assert.ok(!promoOk(promo({ soort: 'korting', waarde: 120 }))); assert.ok(!promoOk(promo({ soort: 'prijs' }))); assert.ok(!promoOk(promo({ soort: '1+1', tot: '2026-12-01' }))); assert.ok(!promoOk(promo({ soort: 'toString' })));
});
