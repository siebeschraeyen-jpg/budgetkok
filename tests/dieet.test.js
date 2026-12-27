import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { verboden, voorPersonen, DIEET } from '../src/lib/dieet.js';
import { prijsBij, prijstabel } from '../src/lib/prijzen.js';
import { past } from '../src/lib/koken.js';
import { maakPlan, bereken } from '../src/lib/planner.js';

const lees = (f) => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url), 'utf8'));
const basis = lees('basisprijzen.json'), producten = Object.fromEntries(basis.producten.map((p) => [p.id, p]));
const recepten = Object.fromEntries(lees('recepten.json').recepten.map((r) => [r.id, r]));
const prijzen = prijstabel(producten, ['Lidl'], (p, w) => prijsBij(p, w, basis.winkels));
const plan = (x) => maakPlan({ recepten, producten, prijzen, voorraad: {}, toestellen: ['kookplaat', 'oven', 'microgolf'], dagen: 7, eten: ['avond'], budget: 30, start: '2026-12-14', maxtijd: 45, zaad: 5, ...x });

test('hoeveelheden gaan maal het aantal personen, het origineel blijft', () => {
  const r = { a: { id: 'a', ingredienten: { x: 100, y: 0.3 } } };
  assert.deepEqual(voorPersonen(r, 3).a.ingredienten, { x: 300, y: 0.9 }); assert.equal(r.a.ingredienten.x, 100); assert.equal(voorPersonen(r, 1), r);
});
test('alle verboden producten bestaan, en vlees en vis zijn volledig', () => {
  for (const d in DIEET) for (const id of verboden(d)) assert.ok(producten[id], id);
  for (const p of Object.values(producten)) if (p.vleesvis) assert.ok(verboden('veggie').includes(p.id), p.id);
});
test('zoals in de reel: 7 keer avondeten voor 2 personen bij Lidl voor €30', () => {
  const twee = voorPersonen(recepten, 2), p = plan({ recepten: twee });
  assert.ok(p.haalbaar && p.totaal <= 30, 'totaal ' + p.totaal);
  assert.equal(bereken({ maaltijden: p.maaltijden, recepten: twee, producten, prijzen, voorraad: {} }).totaal, p.totaal);
  assert.ok(new Set(p.maaltijden.map((d) => d.avond.r)).size >= 5);
});
for (const dieet of ['pesco', 'veggie', 'vegan']) test(`dieet ${dieet}: elke avond een gerecht zonder verboden producten`, () => {
  const niet = verboden(dieet), p = plan({ niet, budget: 60 });
  assert.equal(p.leeg.length, 0); for (const d of p.maaltijden) assert.ok(past(recepten[d.avond.r], { toestellen: ['kookplaat', 'oven', 'microgolf'], niet }));
  assert.ok(new Set(p.maaltijden.map((d) => d.avond.r)).size >= 5);
});
