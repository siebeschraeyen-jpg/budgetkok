-- SmartPlate: basisschema voor accounts, huishoudens en synchronisatie.
-- Nog niet verbonden met de app: daarvoor is een Supabase-project nodig (zie docs/DATABASE.md).
-- Bedragen staan in eurocent (integer), hoeveelheden in numeric. Nooit in float.

create type public.rol as enum ('eigenaar', 'lid', 'kijker');
create type public.eenheid as enum ('g', 'ml', 'st');
create type public.moment as enum ('ontbijt', 'middag', 'snack', 'avond', 'dessert');
create type public.prijsbron as enum ('geschat', 'gebruiker', 'winkel');

create function public.raak_aan() returns trigger language plpgsql set search_path = '' as $$ begin new.gewijzigd_op := now(); return new; end $$;

create table public.profielen (
  id uuid primary key references auth.users (id) on delete cascade,
  naam text not null default '' check (char_length(naam) <= 60),
  taal text not null default 'nl' check (taal in ('nl', 'fr', 'en')),
  thema text not null default 'licht' check (thema in ('licht', 'donker')),
  aangemaakt_op timestamptz not null default now(), gewijzigd_op timestamptz not null default now()
);
create table public.huishoudens (
  id uuid primary key default gen_random_uuid(),
  naam text not null check (char_length(naam) between 1 and 60),
  personen smallint not null default 1 check (personen between 1 and 20),
  aangemaakt_op timestamptz not null default now(), gewijzigd_op timestamptz not null default now()
);
create table public.leden (
  huishouden_id uuid not null references public.huishoudens on delete cascade,
  gebruiker_id uuid not null references auth.users (id) on delete cascade,
  rol public.rol not null default 'lid', sinds timestamptz not null default now(),
  primary key (huishouden_id, gebruiker_id)
);
create index on public.leden (gebruiker_id);
create table public.uitnodigingen (
  id uuid primary key default gen_random_uuid(),
  huishouden_id uuid not null references public.huishoudens on delete cascade,
  -- Enkel de vingerafdruk van de code wordt bewaard, niet de code zelf.
  code_hash bytea not null unique, rol public.rol not null default 'lid' check (rol <> 'eigenaar'),
  vervalt_op timestamptz not null default now() + interval '3 days', gebruikt_op timestamptz
);
create index on public.uitnodigingen (huishouden_id);
-- Allergieën zijn gezondheidsgegevens: enkel zichtbaar voor de persoon zelf.
create table public.voorkeuren (
  gebruiker_id uuid primary key references auth.users (id) on delete cascade,
  dieet text not null default 'alles' check (dieet in ('alles', 'pesco', 'veggie', 'vegan')),
  strategie text not null default 'prijs' check (strategie in ('prijs', 'goedkoop', 'gezond', 'eiwit', 'variatie', 'weinig', 'snel', 'gezin')),
  allergie text[] not null default '{}', niet text[] not null default '{}', toestellen text[] not null default '{}', winkels text[] not null default '{}',
  maxtijd smallint not null default 30 check (maxtijd between 5 and 600), gewijzigd_op timestamptz not null default now(),
  check (cardinality(allergie) <= 14 and cardinality(niet) <= 200 and cardinality(toestellen) <= 30 and cardinality(winkels) <= 20)
);

-- Catalogus: huishouden_id leeg = gedeeld en alleen-lezen, anders eigen van dat huishouden.
create table public.winkels (id text primary key check (id ~ '^[a-z0-9-]{2,40}$'), naam text not null unique, factor numeric(5, 3) not null default 1 check (factor > 0));
create table public.producten (
  id text primary key check (id ~ '^[a-z0-9-]{2,60}$'),
  huishouden_id uuid references public.huishoudens on delete cascade,
  naam text not null check (char_length(naam) between 2 and 60), eenheid public.eenheid not null, pak numeric(10, 3) not null check (pak > 0),
  richtprijs_cent integer not null check (richtprijs_cent > 0), houdbaar_dagen integer not null check (houdbaar_dagen between 1 and 3650),
  plaats text not null check (plaats in ('koelkast', 'diepvries', 'kast', 'kruiden')), afdeling text not null, barcode text check (barcode ~ '^\d{8,14}$'), allergenen text[]
);
create index on public.producten (huishouden_id);
create unique index on public.producten (huishouden_id, barcode) nulls not distinct where barcode is not null;
create table public.voedingswaarden (
  product_id text primary key references public.producten on delete cascade,
  kcal numeric(6, 1) check (kcal between 0 and 950), eiwit numeric(5, 2), koolhydraten numeric(5, 2), suiker numeric(5, 2), vet numeric(5, 2), verzadigd numeric(5, 2), vezel numeric(5, 2), zout numeric(5, 2),
  bron text not null, bron_id text, vergelijkbaar boolean not null default false
);
create table public.prijzen (
  id uuid primary key default gen_random_uuid(),
  huishouden_id uuid not null references public.huishoudens on delete cascade, product_id text not null references public.producten on delete cascade, winkel_id text not null references public.winkels,
  prijs_cent integer not null check (prijs_cent between 1 and 100000), bron public.prijsbron not null default 'gebruiker', gezien_op date not null default current_date, te_koop boolean not null default true
);
create index on public.prijzen (huishouden_id, product_id, winkel_id, gezien_op desc);
create index on public.prijzen (product_id);
create index on public.prijzen (winkel_id);

create table public.recepten (
  id text primary key check (id ~ '^[a-z0-9-]{2,60}$'), huishouden_id uuid references public.huishoudens on delete cascade,
  naam text not null check (char_length(naam) between 2 and 80), keuken text, momenten public.moment[] not null check (cardinality(momenten) > 0),
  minuten smallint not null check (minuten between 1 and 600), bewaart_dagen smallint not null default 0 check (bewaart_dagen between 0 and 30),
  toestellen jsonb not null default '[]' check (jsonb_typeof(toestellen) = 'array'), bron_url text check (bron_url ~ '^https?://' and char_length(bron_url) <= 300), gewijzigd_op timestamptz not null default now()
);
create index on public.recepten (huishouden_id);
create table public.recept_ingredienten (recept_id text not null references public.recepten on delete cascade, product_id text not null references public.producten, hoeveelheid numeric(10, 3) not null check (hoeveelheid > 0), primary key (recept_id, product_id));
create index on public.recept_ingredienten (product_id);
create table public.recept_stappen (recept_id text not null references public.recepten on delete cascade, nr smallint not null check (nr between 1 and 40), tekst text not null check (char_length(tekst) between 1 and 1000), timer_min smallint check (timer_min between 1 and 600), primary key (recept_id, nr));
create table public.recept_oordelen (gebruiker_id uuid not null references auth.users (id) on delete cascade, recept_id text not null references public.recepten on delete cascade, favoriet boolean not null default false, score smallint check (score between 1 and 5), notitie text not null default '' check (char_length(notitie) <= 1000), primary key (gebruiker_id, recept_id));
create index on public.recept_oordelen (recept_id);

create table public.menus (
  id uuid primary key default gen_random_uuid(), huishouden_id uuid not null references public.huishoudens on delete cascade,
  start date not null, dagen smallint not null check (dagen between 1 and 31), budget_cent integer not null check (budget_cent > 0), per_maand boolean not null default false, winkels text[] not null default '{}', gewijzigd_op timestamptz not null default now()
);
create index on public.menus (huishouden_id, start desc);
create table public.maaltijden (
  menu_id uuid not null references public.menus on delete cascade, dag smallint not null check (dag between 0 and 30), moment public.moment not null,
  recept_id text references public.recepten, personen smallint check (personen between 1 and 20), vast boolean not null default false, gekookt boolean not null default false, niet_thuis boolean not null default false,
  wissels jsonb not null default '{}' check (jsonb_typeof(wissels) = 'object'), primary key (menu_id, dag, moment), check (niet_thuis or recept_id is not null)
);
create index on public.maaltijden (recept_id);
create table public.lijstregels (
  id uuid primary key default gen_random_uuid(), huishouden_id uuid not null references public.huishoudens on delete cascade, menu_id uuid references public.menus on delete cascade,
  product_id text references public.producten, naam text not null check (char_length(naam) between 1 and 60), aantal smallint not null default 1 check (aantal between 1 and 99), winkel_id text references public.winkels,
  prijs_cent integer check (prijs_cent > 0), geschat boolean not null default true, afgevinkt_op timestamptz, gewijzigd_op timestamptz not null default now()
);
create index on public.lijstregels (huishouden_id);
create index on public.lijstregels (menu_id);
create index on public.lijstregels (product_id);

create table public.voorraad (
  huishouden_id uuid not null references public.huishoudens on delete cascade, product_id text not null references public.producten on delete cascade, hoeveelheid numeric(10, 3) not null check (hoeveelheid > 0),
  goed_tot date, tot_geschat boolean not null default false, gekocht_op date, plaats text check (plaats in ('koelkast', 'diepvries', 'kast', 'kruiden')), gewijzigd_op timestamptz not null default now(), primary key (huishouden_id, product_id)
);
create index on public.voorraad (product_id);
-- Logboek: enkel toevoegen, nooit aanpassen of wissen.
create table public.voorraad_log (
  id bigint generated always as identity primary key, huishouden_id uuid not null references public.huishoudens on delete cascade, product_id text not null references public.producten on delete cascade,
  van numeric(10, 3) not null check (van >= 0), naar numeric(10, 3) not null check (naar >= 0), reden text not null check (char_length(reden) <= 30), waarde_cent integer check (waarde_cent >= 0), door uuid default auth.uid() references auth.users (id) on delete set null, op timestamptz not null default now()
);
create index on public.voorraad_log (huishouden_id, op desc);
create index on public.voorraad_log (product_id);
create index on public.voorraad_log (door);

create table public.budgetten (huishouden_id uuid not null references public.huishoudens on delete cascade, maand date not null check (extract(day from maand) = 1), bedrag_cent integer not null check (bedrag_cent > 0), overdracht boolean not null default false, primary key (huishouden_id, maand));
create table public.aankopen (
  id uuid primary key default gen_random_uuid(), huishouden_id uuid not null references public.huishoudens on delete cascade, datum date not null, winkel text not null check (char_length(winkel) <= 40),
  bedrag_cent integer not null check (bedrag_cent > 0), gepland_cent integer check (gepland_cent >= 0), geschat boolean not null default false, categorie text not null default 'boodschappen' check (categorie in ('boodschappen', 'buitenshuis', 'huishouden', 'andere')),
  nota text not null default '' check (char_length(nota) <= 200), bon_pad text, door uuid default auth.uid() references auth.users (id) on delete set null, gewijzigd_op timestamptz not null default now()
);
create index on public.aankopen (huishouden_id, datum desc);
create index on public.aankopen (door);
create table public.meldingen (id uuid primary key default gen_random_uuid(), gebruiker_id uuid not null references auth.users (id) on delete cascade, soort text not null, inhoud jsonb not null default '{}', gelezen_op timestamptz, op timestamptz not null default now());
create index on public.meldingen (gebruiker_id, op desc);

do $$ declare t text; begin
  foreach t in array array['profielen', 'huishoudens', 'voorkeuren', 'recepten', 'menus', 'lijstregels', 'voorraad', 'aankopen'] loop
    execute format('create trigger raak_aan before update on public.%I for each row execute function public.raak_aan()', t);
  end loop;
end $$;
