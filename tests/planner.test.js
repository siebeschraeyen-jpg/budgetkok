import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { maakPlan, bereken, koop, alternatieven, verplaats, TYPES } from '../src/lib/planner.js';
import { prijsBij, prijstabel, kiesWinkels } from '../src/lib/prijzen.js';
import { budgetVoorPeriode, onthoudBedrag } from '../src/lib/budget.js';
import { kanMetToestellen, isVeggie } from '../src/lib/koken.js';

const lees = (f) => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url), 'utf8'));
const basis = lees('basisprijzen.json');
const producten = Object.fromEntries(basis.producten.map((p) => [p.id, p]));
const recepten = Object.fromEntries(lees('recepten.json').recepten.map((r) => [r.id, r]));
const prijs = (p, w) => prijsBij(p, w, basis.winkels);
const prijzen = prijstabel(producten, ['Aldi', 'Lidl'], prijs);
const opt = (x = {}) => ({ recepten, producten, prijzen, voorraad: {}, toestellen: ['kookplaat', 'microgolf'], dagen: 7, eten: ['ontbijt', 'middag', 'avond'], budget: 30, start: '2026-12-14', maxtijd: 45, ...x });
const alle = (plan) => plan.maaltijden.flatMap((d) => Object.values(d));

test('budget wordt nooit overschreden (verschillende bedragen, dagen en toevalszaden)', () => {
  for (const budget of [22, 30, 45]) for (const zaad of [1, 2, 3]) {
    const p = maakPlan(opt({ budget, zaad }));
    assert.ok(p.haalbaar, `€${budget} moet lukken, tekort ${p.tekort}`);
    assert.ok(p.totaal <= budget, `${p.totaal} > ${budget}`);
    assert.equal(alle(p).length, 21);
  }
});

test('7 dagen, 3 maaltijden, €22, enkel microgolf en kookplaat, lege keuken', () => {
  const p = maakPlan(opt({ budget: 22 }));
  assert.ok(p.haalbaar && p.totaal <= 22);
  for (const m of alle(p)) assert.ok(kanMetToestellen(recepten[m.r], ['kookplaat', 'microgolf']));
});

test('te laag budget: goedkoopste plan met juist tekort', () => {
  const p = maakPlan(opt({ budget: 3 }));
  assert.equal(p.haalbaar, false);
  assert.equal(p.tekort, Math.round((p.totaal - 3) * 100) / 100);
  assert.ok(p.totaal < 22, `goedkoopste plan kost ${p.totaal}`);
});

test('wat al betaald is, telt mee in het budget', () => {
  const p = maakPlan(opt({ budget: 40, betaald: 15 }));
  assert.ok(p.haalbaar && p.totaal + 15 <= 40);
});

test('budget per periode en per maand wordt juist omgerekend', () => {
  assert.equal(budgetVoorPeriode({ bedrag: 25, modus: 'periode', dagen: 7, start: '2026-12-14' }), 25);
  assert.equal(budgetVoorPeriode({ bedrag: 124, modus: 'maand', dagen: 7, start: '2026-12-14' }), 28);
  assert.equal(budgetVoorPeriode({ bedrag: 140, modus: 'maand', dagen: 14, start: '2027-02-03' }), 70);
  assert.equal(budgetVoorPeriode({ bedrag: 100, modus: 'maand', dagen: 7, start: '2026-12-14' }), 22.58);
  assert.equal(budgetVoorPeriode({ bedrag: null, modus: 'maand', dagen: 7, start: '2026-12-14' }), 0);
});

test('laatste drie bedragen, zonder dubbels', () => {
  let l = []; for (const b of [20, 30, 25, 30]) l = onthoudBedrag(l, b, 'periode');
  assert.deepEqual(l.map((x) => x.bedrag), [30, 25, 20]);
});

test('toestellen worden gerespecteerd', () => {
  for (const toestellen of [['microgolf'], ['airfryer', 'waterkoker'], ['kookplaat', 'steelpan'], []])
    for (const m of alle(maakPlan(opt({ toestellen, budget: 60 })))) assert.ok(kanMetToestellen(recepten[m.r], toestellen), m.r);
});

test('pan of steelpan: alleen verplicht als je er minstens één aanduidt', () => {
  const r = { toestellen: [['kookplaat', 'wok']] };
  assert.ok(kanMetToestellen(r, ['kookplaat']));
  assert.ok(!kanMetToestellen(r, ['kookplaat', 'steelpan']));
  assert.ok(!kanMetToestellen(r, ['wok']));
});

test('voorraad wordt eerst gebruikt en staat niet op de lijst', () => {
  const voorraad = { pasta: 500, tomblok: 1200, linzen: 800, ui: 1000, look: 10, olie: 1000, itkruid: 15 };
  const p = maakPlan(opt({ voorraad, budget: 30 })), b = bereken({ maaltijden: p.maaltijden, recepten, producten, prijzen, voorraad });
  const gebruikt = {}; for (const m of alle(p)) for (const [i, h] of Object.entries(recepten[m.r].ingredienten)) gebruikt[i] = (gebruikt[i] ?? 0) + h;
  for (const it of b.items) assert.ok(gebruikt[it.id] > (voorraad[it.id] ?? 0), `${it.id} staat op de lijst maar is in huis`);
  assert.ok(Object.keys(voorraad).filter((i) => gebruikt[i]).length >= 5, 'voorraad wordt echt gebruikt');
  assert.ok(p.totaal < maakPlan(opt({ budget: 30 })).totaal);
});

test('verpakkingen: één pak over meerdere maaltijden, rest klopt', () => {
  const pasta = { pak: 500, vers: 365 };
  assert.deepEqual(koop(pasta, [{ dag: 0, hoeveel: 100 }, { dag: 3, hoeveel: 100 }]), { pakken: 1, weken: { 0: 1 }, uitVoorraad: 0, over: 300, weg: 0 });
  assert.equal(koop(pasta, Array.from({ length: 6 }, (_, dag) => ({ dag, hoeveel: 100 }))).pakken, 2);
  const k = koop(pasta, [{ dag: 0, hoeveel: 600 }], 150);
  assert.equal(k.pakken, 1); assert.equal(k.uitVoorraad, 150); assert.equal(k.over, 50);
  assert.equal(koop(pasta, [{ dag: 0, hoeveel: 150 }], 150).pakken, 0);
});

test('verpakkingen: verse restjes zijn volgende week niet meer bruikbaar', () => {
  const champ = { pak: 250, vers: 4 };
  const k = koop(champ, [{ dag: 1, hoeveel: 125 }, { dag: 9, hoeveel: 125 }]);
  assert.equal(k.pakken, 2); assert.deepEqual(k.weken, { 0: 1, 1: 1 }); assert.equal(k.weg, 125);
});

test('vastgezette maaltijden blijven bij een nieuw budget', () => {
  const p = maakPlan(opt({ budget: 45 })), huidig = p.maaltijden;
  huidig[2].avond = { r: 'bolognaise', vast: true }; huidig[0].ontbijt.vast = true;
  for (const budget of [36, 60]) {
    const n = maakPlan(opt({ budget, huidig, zaad: 9 }));
    assert.deepEqual(n.maaltijden[2].avond, huidig[2].avond);
    assert.deepEqual(n.maaltijden[0].ontbijt, huidig[0].ontbijt);
    assert.ok(n.totaal <= budget);
  }
});

test('voorbije en gekookte maaltijden blijven staan en kosten niets meer', () => {
  const huidig = maakPlan(opt({ budget: 45 })).maaltijden; huidig[3].middag.klaar = true;
  const n = maakPlan(opt({ budget: 40, huidig, vanaf: 2, zaad: 5 }));
  assert.deepEqual(n.maaltijden.slice(0, 2), huidig.slice(0, 2)); assert.deepEqual(n.maaltijden[3].middag, huidig[3].middag);
});

test('geen zelfde middag- of avondmaal na elkaar zonder meal-prep', () => {
  for (const budget of [22, 60]) {
    const m = maakPlan(opt({ dagen: 14, budget: budget * 2 })).maaltijden;
    for (let d = 1; d < m.length; d++) for (const t of ['middag', 'avond']) for (const x of ['middag', 'avond']) assert.notEqual(m[d][t].r, m[d - 1][x].r);
    for (const d of m) assert.equal(new Set(Object.values(d).map((x) => x.r)).size, 3, 'twee keer hetzelfde op een dag');
  }
});

test('voorkeuren: niet lusten, kooktijd en veggiedagen', () => {
  const p = maakPlan(opt({ budget: 60, niet: ['ei', 'tonijn'], maxtijd: 20, vegdagen: [1, 4] }));
  for (const m of alle(p)) { assert.ok(!('ei' in recepten[m.r].ingredienten)); assert.ok(recepten[m.r].minuten <= 20); }
  for (const d of [0, 3]) for (const m of Object.values(p.maaltijden[d])) assert.ok(isVeggie(recepten[m.r], producten)); // ma en do
});

test('elke dag eiwit, groente en zetmeel bij een normaal budget', () => {
  for (const d of maakPlan(opt({ budget: 35 })).maaltijden) {
    const g = new Set(Object.values(d).flatMap((m) => Object.keys(recepten[m.r].ingredienten).map((i) => producten[i].groep)));
    for (const x of ['eiwit', 'groente', 'zetmeel']) assert.ok(g.has(x), x);
  }
});

test('wisselen: alternatieven van goedkoop naar duur, zonder het huidige recept', () => {
  const huidig = maakPlan(opt()).maaltijden, a = alternatieven(opt({ huidig }), 2, 'avond');
  assert.ok(a.length > 5 && a.every((x) => x.r !== huidig[2].avond.r));
  for (let i = 1; i < a.length; i++) assert.ok(a[i].totaal >= a[i - 1].totaal);
});

test('verplaatsen wisselt twee dagen om', () => {
  const m = [{ avond: { r: 'a' } }, { avond: { r: 'b', vast: true } }];
  assert.deepEqual(verplaats(m, 0, 1, 'avond'), [{ avond: { r: 'b', vast: true } }, { avond: { r: 'a' } }]);
});

test('31 dagen plannen blijft snel genoeg', () => {
  const t = performance.now(), p = maakPlan(opt({ dagen: 31, budget: 130 }));
  assert.ok(p.haalbaar, 'tekort ' + p.tekort); assert.ok(performance.now() - t < 6000);
});

test('winkelkeuze: hoogstens X winkels en het goedkoopste duo; correcties gaan voor', () => {
  const corr = { pasta: { Spar: 0.1 } }, pr = (p, w) => prijsBij(p, w, basis.winkels, corr), W = Object.keys(basis.winkels);
  const set = kiesWinkels({ pasta: 10, rijst: 1 }, producten, W, 2, pr);
  assert.equal(set.length, 2); assert.ok(set.includes('Spar'));
  assert.deepEqual(prijstabel(producten, set, pr).pasta, { prijs: 0.1, winkel: 'Spar' });
});
