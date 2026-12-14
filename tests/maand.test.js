import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overzicht, voorstel, historiek, maakGeschat, zonderTicket, plusMaand, dagenOver, ticketOk, maandOk } from '../src/lib/maand.js';
import { cijfers, leesBedrag, schrijfBedrag } from '../src/lib/budget.js';

const vandaag = '2026-12-15', maanden = { '2026-12': { budget: 120 } };
const t = (datum, bedrag, x = {}) => ({ id: datum + bedrag, datum, winkel: 'Aldi', bedrag, ...x });

test('maanden en resterende dagen', () => {
  assert.equal(plusMaand('2026-12', 1), '2027-01'); assert.equal(plusMaand('2026-01', -1), '2025-12');
  assert.equal(dagenOver('2026-12', vandaag), 17); assert.equal(dagenOver('2026-12', '2026-12-31'), 1);
  assert.equal(dagenOver('2026-11', vandaag), 0); assert.equal(dagenOver('2027-02', vandaag), 28);
});
test('overzicht: enkel tickets van die maand, over en per dag kloppen', () => {
  const o = overzicht({ maand: '2026-12', maanden, tickets: [t('2026-12-01', 20.1), t('2026-12-10', 14.9), t('2026-11-30', 50)], gepland: 30, vandaag });
  assert.deepEqual([o.uitgegeven, o.over, o.vrij, o.perDag, o.tickets.length], [35, 85, 55, 5, 2]); assert.equal(o.tickets[0].datum, '2026-12-10');
});
test('overzicht zonder budget en bij te veel uitgegeven', () => {
  const a = overzicht({ maand: '2026-12', maanden: {}, tickets: [t('2026-12-01', 20)], vandaag }); assert.equal(a.over, null); assert.equal(a.uitgegeven, 20);
  const b = overzicht({ maand: '2026-12', maanden, tickets: [t('2026-12-01', 130)], vandaag }); assert.equal(b.over, -10); assert.equal(b.perDag, 0);
});
test('voorstel: resterend budget naar rato van de dagen', () => {
  const v = (x) => voorstel({ maanden, tickets: [t('2026-12-01', 35)], start: vandaag, vandaag, dagen: 7, ...x });
  assert.deepEqual(v(), { bedrag: 35, rest: 85, maand: '2026-12' }); // 85 / 17 x 7
  assert.equal(v({ dagen: 17 }).bedrag, 85);
  assert.equal(v({ los: [{ kost: 17, dag: vandaag }] }).bedrag, 28); // gekocht zonder ticket telt ook
  assert.equal(v({ maanden: {} }), null);
  assert.equal(v({ tickets: [t('2026-12-01', 130)] }).bedrag, null);
});
test('voorstel over de maandgrens', () => {
  const x = { tickets: [], start: '2026-12-30', vandaag: '2026-12-30', dagen: 4 };
  assert.equal(voorstel({ maanden: { '2026-12': { budget: 10 }, '2027-01': { budget: 62 } }, ...x }).bedrag, 14); // 10 + 2 x 2
  assert.equal(voorstel({ maanden: { '2026-12': { budget: 31 } }, ...x }).bedrag, 33); // 31 + 2 x 1
});
test('historiek: vorige maanden en gemiddelde', () => {
  const h = historiek({ maanden: { ...maanden, '2026-09': { budget: 100 } }, tickets: [t('2026-11-03', 60), t('2026-11-20', 40), t('2026-10-03', 80), t('2026-12-01', 5)], vandaag });
  assert.deepEqual(h.lijst.map((x) => [x.maand, x.budget, x.uitgegeven]), [['2026-11', null, 100], ['2026-10', null, 80], ['2026-09', 100, 0]]);
  assert.equal(h.gemiddeld, 90); assert.equal(h.aantal, 2);
});
test('aankopen zonder ticket worden geschatte tickets per winkel en dag', () => {
  const plan = { gekocht: [{ winkel: 'Aldi', kost: 1.1, dag: '2026-12-14' }, { winkel: 'Aldi', kost: 2.2, dag: '2026-12-14' }, { winkel: 'Lidl', kost: 3 }, { winkel: 'Aldi', kost: 9, dag: '2026-12-14', ticket: 'x' }] };
  let n = 0; const g = maakGeschat(plan, vandaag, () => 'i' + n++);
  assert.deepEqual(g.map((x) => [x.datum, x.winkel, x.bedrag]), [['2026-12-14', 'Aldi', 3.3], [vandaag, 'Lidl', 3]]); assert.ok(g.every(ticketOk));
  assert.equal(zonderTicket(plan, { winkel: 'Aldi', tot: '2026-12-13', vandaag }).length, 0);
  assert.deepEqual(maakGeschat(null, vandaag, () => ''), []);
});
test('controle en invoer', () => {
  assert.ok(!ticketOk(t('2026-13-01', 5))); assert.ok(!ticketOk(t('2026-12-01', -5))); assert.ok(maandOk('2026-12', { budget: 1 })); assert.ok(!maandOk('x', { budget: 1 }));
  assert.equal(cijfers('1a2.345'), '12,34'); assert.equal(leesBedrag('12,3'), 12.3); assert.equal(leesBedrag('0'), null); assert.equal(schrijfBedrag(12.5), '12,50'); assert.equal(schrijfBedrag(30), '30');
});
