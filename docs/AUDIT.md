# Doorlichting van de app (december 2026)

Gemaakt voor de ombouw van BudgetKok naar SmartPlate.

## Wat goed was en blijft
- **Planner:** rekent met hele pakken, restjes en een harde budgetgrens. Uitgebreid, niet herschreven.
- **Opslag op het toestel** (IndexedDB) met back-up. De databasenaam `budgetkok` blijft, anders raken bestaande gebruikers hun gegevens kwijt.
- **Werkt offline** via een service worker.
- **Vite, Svelte 5 en GitHub Pages.** Er was geen reden om van techniek te wisselen.

## Wat ontbrak en nu bestaat
Overzicht, winkelvergelijking, voorraad met vervaldatum en logboek, voedingswaarden, allergenen, eigen recepten en producten, analyse met export, winkelmodus, strategieën, aantal personen per maaltijd, ingrediënten vervangen, uitgavencategorieën met foto, ongedaan maken.

## Overgang voor bestaande gegevens
Er wordt niets gewist. Nieuwe velden krijgen een standaardwaarde als ze ontbreken, het veld `versie` gaat van 1 naar 2, en oude back-ups blijven leesbaar. Enkel het veld `promos` valt weg: die functie bestaat niet meer.

## Wat bewust niet is nagemaakt
| Onderdeel | Waarom | Wat er nodig is |
|---|---|---|
| Accounts, delen, synchroniseren | geen server | een Supabase-project, zie `DATABASE.md` |
| AI-assistent | een sleutel mag nooit in de browser staan | een server en een betaalde API-sleutel |
| Live winkelprijzen en promo's | winkels laten dit niet toe | een overeenkomst met een winkel of dataleverancier |
| Recept inlezen via een link | browsers blokkeren dit | een server. Een ingrediëntenlijst plakken werkt wel |
| Pushmeldingen | vereisen een server | dezelfde server. In de app staat wel wat eerst op moet |
| Engels en Frans | alle teksten en 135 recepten moeten vertaald worden | een aparte vertaalronde |
