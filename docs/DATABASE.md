# Database voor accounts en delen

De app gebruikt deze database **nog niet**. Alles staat nu op het toestel zelf. De bestanden in `supabase/migrations/` liggen klaar voor als je accounts wil.

## Wat erin zit
- **Mensen:** `profielen`, `huishoudens`, `leden` (eigenaar, lid, kijker), `uitnodigingen`, `voorkeuren`, `meldingen`
- **Catalogus:** `winkels`, `producten`, `voedingswaarden`, `prijzen`, `recepten`, `recept_ingredienten`, `recept_stappen`, `recept_oordelen`
- **Plannen:** `menus`, `maaltijden`, `lijstregels`, `voorraad`, `voorraad_log`
- **Geld:** `budgetten`, `aankopen`

Bedragen staan in eurocent, zodat er geen afrondingsfouten ontstaan.

## Beveiliging
Elke tabel heeft rijbeveiliging (RLS). Zonder aanmelden zie je niets. Je ziet enkel wat van jouw huishouden is. Allergieën ziet enkel de persoon zelf. Het logboek kan je niet herschrijven. Niemand kan zichzelf aan een huishouden toevoegen.

`tests/database.test.js` voert de migraties uit in een echte PostgreSQL in het geheugen en probeert al die deuren.

## Wat er nog moet gebeuren voor accounts
1. Een Supabase-project maken in de EU, en de migraties uitvoeren.
2. Een scherm om aan te melden, en de gegevens van het toestel eenmalig overzetten.
3. Synchroniseren tussen toestellen, met een regel voor wijzigingen die botsen.
4. Opslag voor foto's van kastickets, met dezelfde toegangsregels.
5. Een volledige privacyverklaring met contactgegevens. Zodra er een server is, verwerk jij gegevens van anderen.

De publieke sleutel van Supabase mag in de app staan. De `service_role`-sleutel nooit.
