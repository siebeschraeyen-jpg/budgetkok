// Voert de migraties uit in een echte PostgreSQL (PGlite, in het geheugen) en probeert elke deur die dicht moet zijn.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
const map = new URL('../supabase/migrations/', import.meta.url), A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b', C = '00000000-0000-4000-8000-00000000000c';
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant execute on functions to anon, authenticated;
  create table auth.users (id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`);
for (const f of fs.readdirSync(map).sort()) await db.exec(fs.readFileSync(new URL(f, map), 'utf8'));
await db.exec(`insert into auth.users values ('${A}'), ('${B}'), ('${C}'); insert into winkels values ('aldi', 'Aldi', 1); insert into producten values ('kip', null, 'Kip', 'g', 400, 399, 2, 'koelkast', 'Vlees en vis'); insert into recepten (id, naam, momenten, minuten) values ('dal', 'Dal', '{avond}', 25)`);
const als = (wie, sql, p) => db.transaction(async (t) => { await t.query(`select set_config('request.jwt.claim.sub', $1, true)`, [wie ?? '']); await t.exec(`set local role ${wie ? 'authenticated' : 'anon'}`); return (await t.query(sql, p)); });
const mag = async (w, s, p) => (await als(w, s, p)).rows, nee = (w, s, p) => assert.rejects(als(w, s, p), /permission denied|row-level security|Enkel de eigenaar|niet geldig|Niet aangemeld/);
const h = (await mag(A, `select nieuw_huishouden('Thuis') as h`))[0].h, vreemd = (await mag(C, `select nieuw_huishouden('Elders') as h`))[0].h;

test('elke tabel heeft rijbeveiliging en elke verwijzing een index', async () => {
  assert.deepEqual((await db.query(`select relname from pg_class c join pg_namespace n on n.oid = relnamespace where nspname = 'public' and relkind = 'r' and not relrowsecurity`)).rows, []);
  const zonder = (await db.query(`select conrelid::regclass::text t, conname from pg_constraint k where contype = 'f' and connamespace = 'public'::regnamespace and not exists (select 1 from pg_index i where i.indrelid = k.conrelid and (i.indkey::int2[])[0] = k.conkey[1])`)).rows.filter((r) => !/lijstregels_winkel/.test(r.conname)); assert.deepEqual(zonder, []);
});
test('zonder aanmelden zie en kan je niets', async () => { for (const { tablename: t } of (await db.query(`select tablename from pg_tables where schemaname = 'public'`)).rows) await nee(null, `select * from ${t}`); await nee(null, `select nieuw_huishouden('x')`); await nee(null, 'select wis_mijn_account()'); });
test('gegevens van een ander huishouden zijn onzichtbaar en onaantastbaar', async () => {
  await als(A, `insert into aankopen (huishouden_id, datum, winkel, bedrag_cent) values ($1, '2026-12-01', 'Aldi', 1235)`, [h]); await als(A, `insert into voorraad (huishouden_id, product_id, hoeveelheid) values ($1, 'kip', 400)`, [h]);
  assert.equal((await mag(A, 'select * from aankopen')).length, 1); for (const t of ['aankopen', 'voorraad']) assert.equal((await mag(C, `select * from ${t}`)).length, 0);
  assert.equal((await als(C, 'update aankopen set bedrag_cent = 1')).affectedRows, 0); assert.equal((await als(C, 'delete from voorraad')).affectedRows, 0);
  await nee(C, `insert into aankopen (huishouden_id, datum, winkel, bedrag_cent) values ($1, '2026-12-01', 'x', 1)`, [h]); await nee(A, `update aankopen set huishouden_id = $1`, [vreemd]);
});
test('niemand kan zichzelf toevoegen of een hogere rol geven', async () => { await nee(C, `insert into leden values ($1, $2, 'eigenaar')`, [h, C]); await nee(C, `update leden set rol = 'eigenaar'`); await nee(C, `select nodig_uit($1)`, [h]); await nee(A, 'select * from uitnodigingen'); });
test('uitnodigen, meelezen als kijker, en een code werkt maar één keer', async () => {
  const c = (await mag(A, `select nodig_uit($1, 'kijker') as c`, [h]))[0].c; await als(B, 'select aanvaard($1)', [c]); await nee(C, 'select aanvaard($1)', [c]); await nee(C, `select aanvaard('raden')`);
  assert.equal((await mag(B, 'select * from aankopen')).length, 1); await nee(B, `insert into budgetten values ($1, '2026-12-01', 100)`, [h]); assert.equal((await als(B, 'delete from aankopen')).affectedRows, 0); await nee(B, `select nodig_uit($1)`, [h]);
});
test('de gedeelde catalogus is alleen-lezen, eigen recepten blijven van het huishouden', async () => {
  assert.equal((await mag(C, 'select * from recepten')).length, 1); assert.equal((await als(C, `update recepten set naam = 'Gehackt'`)).affectedRows, 0); await nee(C, `insert into producten values ('nep', null, 'Nep', 'g', 1, 1, 1, 'kast', 'x')`); await nee(C, `insert into recept_stappen values ('dal', 1, 'nep')`); await nee(C, `insert into winkels values ('nep', 'Nep')`);
  await als(A, `insert into recepten (id, huishouden_id, naam, momenten, minuten) values ('eigen-a', $1, 'Van A', '{avond}', 5)`, [h]); assert.equal((await mag(C, 'select * from recepten')).length, 1); assert.equal((await mag(B, 'select * from recepten')).length, 2);
});
test('allergieën ziet enkel de persoon zelf, ook niet je huisgenoten', async () => { await als(A, `update voorkeuren set allergie = '{pinda}'`); assert.deepEqual((await mag(A, 'select allergie from voorkeuren')).map((x) => x.allergie), [['pinda']]); assert.deepEqual((await mag(B, 'select allergie from voorkeuren')).map((x) => x.allergie), [[]]); });
test('het logboek kan je niet herschrijven of op een andere naam zetten', async () => { await als(A, `insert into voorraad_log (huishouden_id, product_id, van, naar, reden) values ($1, 'kip', 0, 400, 'gekocht')`, [h]); await nee(A, 'delete from voorraad_log'); await nee(A, `update voorraad_log set naar = 1`); await nee(A, `insert into voorraad_log (huishouden_id, product_id, van, naar, reden, door) values ($1, 'kip', 0, 1, 'x', $2)`, [h, B]); });
test('foute waarden worden geweigerd', async () => { for (const s of [`insert into budgetten values ('${h}', '2026-12-02', 100)`, `insert into budgetten values ('${h}', '2026-12-01', -1)`, `insert into aankopen (huishouden_id, datum, winkel, bedrag_cent) values ('${h}', '2026-12-01', 'x', 0)`, `insert into recepten (id, huishouden_id, naam, momenten, minuten, bron_url) values ('eigen-b', '${h}', 'Fout', '{avond}', 5, 'javascript:alert(1)')`]) await assert.rejects(als(A, s), /check constraint/); });
test('account wissen neemt alles mee, een gedeeld huishouden blijft bestaan', async () => {
  await als(C, 'select wis_mijn_account()'); assert.equal((await db.query('select * from huishoudens where id = $1', [vreemd])).rows.length, 0); assert.equal((await db.query('select * from profielen where id = $1', [C])).rows.length, 0);
  await als(A, 'select wis_mijn_account()'); assert.deepEqual((await db.query('select gebruiker_id, rol from leden where huishouden_id = $1', [h])).rows, [{ gebruiker_id: B, rol: 'eigenaar' }]); assert.equal((await mag(B, 'select door from aankopen'))[0].door, null);
});
