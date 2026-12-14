import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maakBackup, leesBackup } from '../src/lib/backup.js';

const ctx = { producten: { ei: {} }, recepten: { omelet: {} }, winkels: { Aldi: 1 } };
const plan = { start: '2026-12-14', dagen: 1, bedrag: 5, modus: 'periode', eten: ['avond'], betaald: 0, winkels: ['Aldi'], gekocht: [], maaltijden: [{ avond: { r: 'omelet', vast: true } }] };
const staat = { klaar: true, thema: 'licht', toestellen: ['oven'], voorraad: { ei: 6 }, winkels: ['Aldi'], maxWinkels: 2, niet: [], wacht: ['omelet'], maxtijd: 30, mealprep: true, vegdagen: [1], snel: [{ bedrag: 22, modus: 'periode' }], budget: { bedrag: 22, modus: 'periode', dagen: 7, eten: ['avond'] }, prijzen: { ei: { Aldi: 2.5 } }, promos: [{ id: 'a1', product: 'ei', winkel: 'Aldi', soort: 'korting', waarde: 25, vanaf: 2, van: '2026-12-14', tot: '2026-12-20' }], maanden: { '2026-12': { budget: 120 } }, tickets: [{ id: 't1', datum: '2026-12-14', winkel: 'Aldi', bedrag: 21.35, geraamd: 20 }], plan };

test('back-up maken en terugzetten geeft exact dezelfde gegevens', () => {
  assert.deepEqual(leesBackup(maakBackup(staat), ctx).staat, staat);
});
test('andere bestanden worden geweigerd met een duidelijke uitleg', () => {
  assert.throws(() => leesBackup('hallo', ctx), /geen geldig/);
  assert.throws(() => leesBackup('{"a":1}', ctx), /geen back-up/);
  assert.throws(() => leesBackup(JSON.stringify({ soort: 'budgetkok-backup', versie: 2, staat: {} }), ctx), /nieuwere versie/);
});
test('kapotte tickets en maanden vallen weg, goede blijven', () => {
  const t = staat.tickets[0], r = leesBackup(maakBackup({ ...staat, tickets: [t, null, { ...t, bedrag: -1 }, { ...t, winkel: 'X' }, { ...t, datum: 'gisteren' }], maanden: { '2026-12': { budget: 120 }, '2026-99': { budget: 5 }, '2026-11': { budget: 'veel' } } }), ctx);
  assert.deepEqual(r.staat.tickets, [t]); assert.deepEqual(r.staat.maanden, { '2026-12': { budget: 120 } });
});
test('kapotte promo\'s vallen weg, goede blijven', () => {
  const p = staat.promos[0], r = leesBackup(maakBackup({ ...staat, promos: [p, null, { ...p, product: 'weg' }, { ...p, winkel: 'X' }, { ...p, waarde: 200 }, { ...p, tot: 'morgen' }] }), ctx);
  assert.deepEqual(r.staat.promos, [p]);
});
test('onbekende producten en foute waarden vallen weg, een kapot plan ook', () => {
  const r = leesBackup(maakBackup({ ...staat, voorraad: { ei: 2, bestaatniet: 3, __proto__: 1 }, prijzen: { ei: { Aldi: -1 } }, plan: { ...plan, maaltijden: [{ avond: { r: 'weg' } }] } }), ctx);
  assert.deepEqual(r.staat.voorraad, { ei: 2 }); assert.deepEqual(r.staat.prijzen, {}); assert.equal(r.staat.plan, null); assert.ok(r.planWeg);
});
