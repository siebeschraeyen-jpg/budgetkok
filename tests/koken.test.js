import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { watKanIk, trekAf, isVeggie } from '../src/lib/koken.js';

const P = { a: { id: 'a', pak: 100 }, b: { id: 'b', pak: 100 }, c: { id: 'c', pak: 100 }, v: { id: 'v', pak: 1, vleesvis: true } };
const prijzen = { a: { prijs: 1 }, b: { prijs: 2 }, c: { prijs: 3 }, v: { prijs: 4 } };
const r = (id, ingredienten, x = {}) => ({ id, ingredienten, minuten: 10, toestellen: [], ...x });
const R = [r('drie', { a: 50, b: 50, c: 50 }), r('duur', { c: 10 }), r('goedkoop', { a: 10 }), r('nu', { v: 1 }), r('oven', { v: 1 }, { toestellen: [['oven']] })];
const kan = (x) => watKanIk(R, { voorraad: { v: 1 }, producten: P, prijzen, toestellen: [], ...x });

test('sortering: eerst alles in huis, dan 1-2 dingen (goedkoopste eerst), dan de rest', () => {
  assert.deepEqual(kan().map((x) => [x.recept.id, x.groep]), [['nu', 'nu'], ['goedkoop', 'bijna'], ['duur', 'bijna'], ['drie', 'rest']]);
});
test('te weinig in huis telt als ontbrekend', () => {
  const x = kan({ voorraad: { v: 1, a: 5 } }).find((y) => y.recept.id === 'goedkoop');
  assert.deepEqual(x.mist, [{ id: 'a', n: 1, kost: 1 }]);
});
test('recepten zonder het juiste toestel verschijnen niet', () => {
  assert.ok(!kan().some((x) => x.recept.id === 'oven')); assert.ok(kan({ toestellen: ['oven'] }).some((x) => x.recept.id === 'oven'));
});
test('goedkoopst sorteert op kost', () => {
  const k = kan({ goedkoopst: true, voorraad: {} }).map((x) => x.kost); assert.deepEqual(k, [...k].sort((a, b) => a - b));
});
test('na het koken gaat de voorraad omlaag, nooit onder nul', () => {
  assert.deepEqual(trekAf({ a: 100, b: 20 }, { a: 30, b: 50, c: 5 }), { a: 70 });
});
test('receptendatabase: genoeg recepten, geldige ingrediënten, veggie klopt', () => {
  const lees = (f) => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url), 'utf8'));
  const prod = Object.fromEntries(lees('basisprijzen.json').producten.map((p) => [p.id, p])), rec = lees('recepten.json').recepten;
  const n = (t) => rec.filter((x) => x.type.includes(t)).length;
  assert.ok(n('ontbijt') >= 25 && n('middag') >= 30 && n('avond') >= 40);
  for (const x of rec) { assert.ok(x.stappen.length >= 2, x.id); for (const i in x.ingredienten) assert.ok(prod[i], x.id + ' ' + i); }
  assert.ok(isVeggie(rec.find((x) => x.id === 'dal'), prod)); assert.ok(!isVeggie(rec.find((x) => x.id === 'kipcurry'), prod));
});
