# BudgetKok

Persoonlijke maaltijdplanner voor op je gsm. Je tikt aan wat je in huis hebt, vult zelf een budget in en krijgt een plan met ontbijt, middag- en avondeten, plus een boodschappenlijst.

**Status: fase 4, alle geplande fases zijn gebouwd.** De app is installeerbaar op je gsm, werkt zonder internet, rekent met promo's die je zelf ingeeft en houdt je maandbudget en kastickets bij.

## Starten

Je hebt [Node.js](https://nodejs.org) nodig. Open PowerShell en voer deze commando's één voor één uit:

```powershell
cd $HOME\budgetkok
```

```powershell
npm.cmd install
```

```powershell
npm.cmd run dev
```

Open daarna http://localhost:5173 in Chrome. Stoppen doe je met Ctrl+C. (We schrijven `npm.cmd` omdat Windows het kortere `npm` in PowerShell standaard blokkeert.)

**Op je gsm testen:** gebruik `npm.cmd run gsm` in plaats van `npm.cmd run dev`. Zorg dat je gsm op dezelfde wifi zit en open op je gsm het adres achter "Network". Windows vraagt misschien één keer of Node.js op je netwerk mag.

**Tests draaien:** `npm.cmd test`

## Op je gsm installeren

1. Open het adres van de app (`https://<jouw-gebruikersnaam>.github.io/budgetkok/`) in Chrome op je Android.
2. Ga naar Mijn keuken en tik op "Zet BudgetKok op je beginscherm". Zie je die knop niet, kies dan in het Chrome-menu "Toevoegen aan startscherm".
3. Open de app één keer met internet. Daarna werkt ze ook zonder.

## Een nieuwe versie online zetten

Elke wijziging op de `main`-tak start vanzelf `.github/workflows/publiceer.yml` op GitHub. Die draait de tests, bouwt de app en zet ze online. Mislukt een test, dan blijft de vorige versie staan. Op je gsm verschijnt daarna "Er is een nieuwe versie". Je gegevens blijven behouden.

Eenmalig in te stellen op GitHub: Settings > Pages > Source: **GitHub Actions**.

De repo en de website zijn openbaar. Je voorraad, budget en plannen staan daar niet in: die blijven op je toestel.

## Back-up

Mijn keuken > Back-up bewaart alles in één bestand bij je downloads. Zet je het terug, dan vervangt het alles wat in de app staat. Maak een back-up voor je van gsm wisselt of de browsergegevens wist. Zet het bestand niet in de openbare repo.

## Promo's

Ga naar Mijn keuken > Promo's. Open de folder van je winkel, tik op "Promo toevoegen" en geef in wat je echt wilt kopen: winkel, product, soort promo en einddatum.

- **Soorten:** nieuwe prijs, % korting (ook "vanaf 2 stuks"), 1+1 gratis, 2+1 gratis en 2e aan -50%.
- **Echte prijs:** één pak bij "2e aan -50%" kost gewoon de volle prijs. De app rekent met het aantal pakken dat je echt koopt. Een extra pak koop je enkel als je er niet meer voor betaalt.
- **Geldigheid:** een promo telt enkel als hij geldt op de dag dat je winkelt: de startdag van je plan, en daarna elke 7 dagen. Is die dag voorbij, dan telt vandaag. Verlopen promo's verdwijnen vanzelf.
- **Winkelkeuze:** de app vergelijkt plannen met en zonder de promowinkels en houdt het beste. Een promo in een duurdere winkel wordt dus niet altijd gebruikt.

**Waarom niet automatisch?** Uit het bronnenonderzoek van december 2026 bleek dat geen enkele winkel duidelijk toelaat dat een app promo's automatisch ophaalt en opnieuw publiceert. Sommige verbieden het uitdrukkelijk. Er is dus geen scraper: de app opent enkel de officiële folderpagina. Die adressen staan in `src/lib/teksten.js`.

## Maandbudget en kastickets

Ga naar Mijn keuken > Maandbudget. Je kiest per maand zelf een bedrag en kan het altijd aanpassen, ook halverwege of al voor de volgende maand.

- **Kasticket:** na het afvinken verschijnt in je lijst "Klaar met winkelen?". Geef daar het echte bedrag in. Het kan ook vanuit Maandbudget.
- **Echt uitgegeven** telt enkel je kastickets op. **Nog gepland** is wat je volgens je plan deze maand nog uitgeeft, plus wat je afvinkte maar waarvan je nog geen ticket ingaf.
- **Geschat ticket:** begin je een nieuw plan zonder je ticket in te geven, dan bewaart de app de prijs uit je lijst als geschat ticket. Tik erop om het echte bedrag in te vullen.
- **Voorstel bij een nieuw plan:** wat er van je maand over is, gedeeld door de dagen die nog komen, maal het aantal dagen van je plan. Je kan het altijd overschrijven. Zonder maandbudget stelt de app je laatste bedrag voor.
- **Budget per maand in een plan:** dat bedrag wordt ook je maandbudget. Wijzig je later je maandbudget, dan herberekent de app dat plan. Vaste maaltijden blijven staan.
- **Vorige maanden:** budget tegenover uitgegeven, met je gemiddelde over de maanden waarin je tickets ingaf.

## Koken en swipen

- **Kookmodus:** veeg of tik door de stappen. Timers lopen door als je naar een andere stap gaat en geven geluid en een trilling. Dat werkt enkel zolang de app open op je scherm staat. Sluit je de kookmodus, dan ga je binnen de 3 uur verder waar je was.
- **Na het koken:** tik uit wat je niet gebruikte voor je de ingrediënten van je voorraad aftrekt.
- **Swipen:** rechts is in je plan, links is nee, omhoog is nu koken. Met "Vorige kaart" maak je een keuze ongedaan.

## Hoe de app rekent

- **Budget:** per periode, of per maand. Een maandbedrag wordt gedeeld door het aantal dagen van de maand waarin je plan start, en vermenigvuldigd met je aantal dagen.
- **Hele pakken:** je betaalt altijd een volledig pak. Restjes gaan naar de volgende maaltijd.
- **Eén keer per week winkelen:** een plan van meer dan 7 dagen geeft een lijst per week. Verse restjes tellen de week erna niet meer mee.
- **Peper, zout en water** worden niet aangerekend. Olie wel.
- **Pannen:** duid je geen enkele pan aan, dan neemt de app aan dat je er wel een hebt bij je kookplaat. Duid je er minstens één aan, dan houdt ze er streng rekening mee.
- **Meal-prep uit:** nooit hetzelfde middag- of avondmaal twee dagen na elkaar.

De planner start met een goedkoop plan (greedy) en ruilt daarna duizenden keren één maaltijd (simulated annealing). Dat past hier goed, omdat één pak pasta de prijs van meerdere maaltijden tegelijk beïnvloedt. Je budget is een harde grens. Lukt het niet, dan toont de app het goedkoopste plan dat ze vindt en hoeveel je tekortkomt.

## Prijzen aanpassen

**In de app (aanbevolen):** tik in je boodschappenlijst op een prijs, of ga naar Mijn keuken > Prijzen. Jouw prijs gaat altijd voor.

**In het bestand `data/basisprijzen.json`:** elk product heeft een richtprijs. De prijs per winkel is die richtprijs maal de factor van de winkel bovenaan het bestand. Alle prijzen en factoren zijn schattingen, geen officiële prijzen.

| Veld | Betekenis |
|---|---|
| `pak`, `eenheid` | inhoud van één pak in `g`, `ml` of `st` (stuks) |
| `prijs` | richtprijs per pak in euro |
| `winkelprijs` | optioneel, bv. `{"Colruyt": 1.25}` |
| `vers` | aantal dagen houdbaar |
| `groep` | `eiwit`, `groente` of `zetmeel` |
| `vleesvis` | `true` bij vlees of vis, zo weet de app wat veggie is |

## Recepten toevoegen

Voeg een regel toe in `data/recepten.json`:

```json
{"id":"mijn-soep","naam":"Mijn soep","type":["middag"],"minuten":20,"toestellen":[["kookplaat","steelpan"],["microgolf"]],"bewaartDagen":2,"kleur":"#FF9A3C","ingredienten":{"wortel":200,"ui":80},"stappen":[{"tekst":"Kook de groenten gaar.","timer":15},{"tekst":"Mix tot soep."}]}
```

- `toestellen` is een lijst van mogelijkheden. Hier: kookplaat én steelpan, óf een microgolf. Leeg (`[]`) betekent: geen toestel nodig.
- `ingredienten` gebruikt de `id` uit `basisprijzen.json`, met de hoeveelheid voor 1 persoon.
- De tekening van het bord maakt de app zelf op basis van de ingrediënten.

Draai daarna `npm.cmd test`. Die controleert of alle ingrediënten bestaan.

## Waar staat wat

| Map | Inhoud |
|---|---|
| `data/` | recepten en prijzen |
| `src/lib/` | rekenwerk: planner, prijzen, budget, opslag |
| `src/c/` | schermen |
| `tests/` | automatische tests |
| `mockup/` | de goedgekeurde mock-up uit fase 0 |

Je toestellen, voorraad, plannen en budgetten staan enkel in de browser van het toestel waarop je de app gebruikt.
