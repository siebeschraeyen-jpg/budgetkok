-- Wie mag wat? Elke tabel heeft rijbeveiliging. Zonder regel is er geen toegang.

-- Draait met de rechten van de maker, zodat de regels op "leden" zichzelf niet blijven oproepen.
create schema prive;
revoke all on schema prive from public;
grant usage on schema prive to authenticated;
create function prive.mijn(h uuid, schrijven boolean default false) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.leden l where l.huishouden_id = h and l.gebruiker_id = (select auth.uid()) and (not schrijven or l.rol <> 'kijker')) $$;
create function prive.eigenaar(h uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.leden l where l.huishouden_id = h and l.gebruiker_id = (select auth.uid()) and l.rol = 'eigenaar') $$;
create function prive.recept_mijn(r text, schrijven boolean) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.recepten x where x.id = r and case when x.huishouden_id is null then not schrijven else prive.mijn(x.huishouden_id, schrijven) end) $$;
create function prive.product_mijn(p text, schrijven boolean) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.producten x where x.id = p and case when x.huishouden_id is null then not schrijven else prive.mijn(x.huishouden_id, schrijven) end) $$;
create function prive.menu_mijn(m uuid, schrijven boolean) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.menus x where x.id = m and prive.mijn(x.huishouden_id, schrijven)) $$;
revoke all on all functions in schema prive from public;
grant execute on all functions in schema prive to authenticated;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, public', t);
    execute format('revoke all on public.%I from authenticated', t);
  end loop;
  -- Eigen gegevens van één persoon.
  foreach t in array array['voorkeuren', 'recept_oordelen', 'meldingen'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy eigen on public.%I for all to authenticated using (gebruiker_id = (select auth.uid())) with check (gebruiker_id = (select auth.uid()))', t);
  end loop;
  -- Gedeeld binnen het huishouden.
  foreach t in array array['prijzen', 'menus', 'lijstregels', 'voorraad', 'budgetten', 'aankopen'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy lezen on public.%I for select to authenticated using (prive.mijn(huishouden_id))', t);
    execute format('create policy maken on public.%I for insert to authenticated with check (prive.mijn(huishouden_id, true))', t);
    execute format('create policy wijzigen on public.%I for update to authenticated using (prive.mijn(huishouden_id, true)) with check (prive.mijn(huishouden_id, true))', t);
    execute format('create policy wissen on public.%I for delete to authenticated using (prive.mijn(huishouden_id, true))', t);
  end loop;
  -- Catalogus: iedereen die aangemeld is leest de gedeelde rijen, schrijven kan enkel bij je eigen huishouden.
  foreach t in array array['producten', 'recepten'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy lezen on public.%I for select to authenticated using (huishouden_id is null or prive.mijn(huishouden_id))', t);
    execute format('create policy maken on public.%I for insert to authenticated with check (huishouden_id is not null and prive.mijn(huishouden_id, true))', t);
    execute format('create policy wijzigen on public.%I for update to authenticated using (huishouden_id is not null and prive.mijn(huishouden_id, true)) with check (huishouden_id is not null and prive.mijn(huishouden_id, true))', t);
    execute format('create policy wissen on public.%I for delete to authenticated using (huishouden_id is not null and prive.mijn(huishouden_id, true))', t);
  end loop;
end $$;

grant select on public.winkels to authenticated;
create policy lezen on public.winkels for select to authenticated using (true);
grant select, insert, update, delete on public.voedingswaarden, public.recept_ingredienten, public.recept_stappen, public.maaltijden to authenticated;
create policy lezen on public.voedingswaarden for select to authenticated using (prive.product_mijn(product_id, false));
create policy schrijven on public.voedingswaarden for all to authenticated using (prive.product_mijn(product_id, true)) with check (prive.product_mijn(product_id, true));
create policy lezen on public.recept_ingredienten for select to authenticated using (prive.recept_mijn(recept_id, false));
create policy schrijven on public.recept_ingredienten for all to authenticated using (prive.recept_mijn(recept_id, true)) with check (prive.recept_mijn(recept_id, true) and prive.product_mijn(product_id, false));
create policy lezen on public.recept_stappen for select to authenticated using (prive.recept_mijn(recept_id, false));
create policy schrijven on public.recept_stappen for all to authenticated using (prive.recept_mijn(recept_id, true)) with check (prive.recept_mijn(recept_id, true));
create policy lezen on public.maaltijden for select to authenticated using (prive.menu_mijn(menu_id, false));
create policy schrijven on public.maaltijden for all to authenticated using (prive.menu_mijn(menu_id, true)) with check (prive.menu_mijn(menu_id, true) and (recept_id is null or prive.recept_mijn(recept_id, false)));
grant select, insert on public.voorraad_log to authenticated;
create policy lezen on public.voorraad_log for select to authenticated using (prive.mijn(huishouden_id));
create policy maken on public.voorraad_log for insert to authenticated with check (prive.mijn(huishouden_id, true) and door = (select auth.uid()));

grant select, update (naam, taal, thema) on public.profielen to authenticated;
create policy eigen on public.profielen for select to authenticated using (id = (select auth.uid()));
create policy wijzigen on public.profielen for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
grant select, delete, update (naam, personen) on public.huishoudens to authenticated;
create policy lezen on public.huishoudens for select to authenticated using (prive.mijn(id));
create policy wijzigen on public.huishoudens for update to authenticated using (prive.eigenaar(id)) with check (prive.eigenaar(id));
create policy wissen on public.huishoudens for delete to authenticated using (prive.eigenaar(id));
-- Lid worden kan enkel via de functies hieronder. Niemand kan zichzelf toevoegen of een hogere rol geven.
grant select, delete on public.leden to authenticated;
create policy lezen on public.leden for select to authenticated using (prive.mijn(huishouden_id));
create policy wissen on public.leden for delete to authenticated using ((gebruiker_id = (select auth.uid()) and rol <> 'eigenaar') or (prive.eigenaar(huishouden_id) and gebruiker_id <> (select auth.uid())));
-- "uitnodigingen" heeft bewust geen regels: enkel de functies kunnen eraan.

create function public.nieuw_huishouden(naam text) returns uuid language plpgsql security definer set search_path = '' as $$
declare h uuid; begin
  if auth.uid() is null then raise exception 'Niet aangemeld' using errcode = '42501'; end if;
  if (select count(*) from public.leden where gebruiker_id = auth.uid()) >= 10 then raise exception 'Hoogstens 10 huishoudens'; end if;
  insert into public.huishoudens (naam) values (trim(nieuw_huishouden.naam)) returning id into h;
  insert into public.leden values (h, auth.uid(), 'eigenaar'); return h;
end $$;
create function public.nodig_uit(h uuid, als public.rol default 'lid') returns text language plpgsql security definer set search_path = '' as $$
declare c text; begin
  if not prive.eigenaar(h) then raise exception 'Enkel de eigenaar kan uitnodigen' using errcode = '42501'; end if;
  if (select count(*) from public.uitnodigingen where huishouden_id = h and gebruikt_op is null and vervalt_op > now()) >= 10 then raise exception 'Te veel open uitnodigingen'; end if;
  c := replace(gen_random_uuid()::text, '-', ''); insert into public.uitnodigingen (huishouden_id, code_hash, rol) values (h, sha256(convert_to(c, 'UTF8')), als); return c;
end $$;
create function public.aanvaard(code text) returns uuid language plpgsql security definer set search_path = '' as $$
declare u public.uitnodigingen; begin
  if auth.uid() is null then raise exception 'Niet aangemeld' using errcode = '42501'; end if;
  update public.uitnodigingen set gebruikt_op = now() where code_hash = sha256(convert_to(code, 'UTF8')) and gebruikt_op is null and vervalt_op > now() returning * into u;
  if u.id is null then raise exception 'Deze uitnodiging is niet geldig'; end if;
  insert into public.leden values (u.huishouden_id, auth.uid(), u.rol) on conflict do nothing; return u.huishouden_id;
end $$;
-- Recht op wissen: huishoudens waar niemand anders in zit verdwijnen mee. Is er nog een ander lid, dan wordt het langste lid eigenaar.
create function public.wis_mijn_account() returns void language plpgsql security definer set search_path = '' as $$
declare ik uuid := auth.uid(); h uuid; begin
  if ik is null then raise exception 'Niet aangemeld' using errcode = '42501'; end if;
  for h in select huishouden_id from public.leden where gebruiker_id = ik loop
    if not exists (select 1 from public.leden where huishouden_id = h and gebruiker_id <> ik) then delete from public.huishoudens where id = h;
    elsif not exists (select 1 from public.leden where huishouden_id = h and gebruiker_id <> ik and rol = 'eigenaar') then
      update public.leden set rol = 'eigenaar' where huishouden_id = h and gebruiker_id = (select gebruiker_id from public.leden where huishouden_id = h and gebruiker_id <> ik order by (rol = 'kijker'), sinds, gebruiker_id limit 1);
    end if;
  end loop;
  delete from auth.users where id = ik;
end $$;
create function prive.nieuw_profiel() returns trigger language plpgsql security definer set search_path = '' as $$ begin insert into public.profielen (id) values (new.id); insert into public.voorkeuren (gebruiker_id) values (new.id); return new; end $$;
create trigger nieuw_profiel after insert on auth.users for each row execute function prive.nieuw_profiel();
revoke all on function public.nieuw_huishouden(text), public.nodig_uit(uuid, public.rol), public.aanvaard(text), public.wis_mijn_account(), public.raak_aan(), prive.nieuw_profiel() from public, anon, authenticated;
grant execute on function public.nieuw_huishouden(text), public.nodig_uit(uuid, public.rol), public.aanvaard(text), public.wis_mijn_account() to authenticated;
