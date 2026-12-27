# SmartPlate

Weekmenu's die passen bij je budget. Je kiest je winkel, het aantal personen en wat het mag kosten. Je krijgt een menu dat je zelf kan aanpassen, met het boodschappenlijstje erbij. Werkt op je gsm en op de computer, ook zonder internet.

## Hoe je een menu maakt

1. **Winkel:** één of meerdere.
2. **Voor wie:** personen, dagen, maaltijden en startdag.
3. De eerste keer ook: wat je eet, je toestellen en wat je al in huis hebt.
4. **Budget:** schuif of typ een bedrag. De app rekent vooraf uit wat een zuinig en een gevarieerd menu ongeveer kost.

In je menu tik je op **Iets anders** (of op de drie puntjes) om uit andere gerechten te kiezen, het aantal personen te wijzigen, te verplaatsen of te kopiëren. Bij elk gerecht staat hoeveel je hele lijst duurder of goedkoper wordt. **Houden** zet een gerecht vast.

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
2. Ga naar Instellingen en tik op "Zet SmartPlate op je beginscherm". Zie je die knop niet, kies dan in het Chrome-menu "Toevoegen aan startscherm".
3. Open de app één keer met internet. Daarna werkt ze ook zonder.

## Een nieuwe versie online zetten

Elke wijziging op de `main`-tak start vanzelf `.github/workflows/publiceer.yml` op GitHub. Die draait de tests, bouwt de app en zet ze online. Mislukt een test, dan blijft de vorige versie staan. Op je gsm verschijnt daarna "Er is een nieuwe versie". Je gegevens blijven behouden.

Eenmalig in te stellen op GitHub: Settings > Pages > Source: **GitHub Actions**.

De repo en de website zijn openbaar. Je voorraad, budget en plannen staan daar niet in: die blijven op je toestel.

## Back-up

Instellingen > Back-up bewaart alles in één bestand bij je downloads. Zet je het terug, dan vervangt het alles wat in de app staat. Maak een back-up voor je van gsm wisselt of de browsergegevens wist. Zet het bestand niet in de openbare repo.

## Geen promo's, wel richtprijzen

Uit het bronnenonderzoek van december 2026 bleek dat geen enkele winkel duidelijk toelaat dat een app prijzen of promo's automatisch ophaalt en opnieuw publiceert. Sommige verbieden het uitdrukkelijk. Daarom zijn promo's uit de app gehaald en rekent ze met richtprijzen. Verbeter je een prijs, dan gebruikt de app voortaan die van jou.

## Maandbudget en kastickets

Ga naar Budget. Je kiest per maand zelf een bedrag en kan het altijd aanpassen, ook halverwege of al voor de volgende maand.

- **Kasticket:** na het afvinken verschijnt in je lijst "Klaar met winkelen?". Geef daar het echte bedrag in. Het kan ook vanuit Budget.
- **Betaald** telt enkel je kastickets op. **Nog gepland** is wat je volgens je menu deze maand nog uitgeeft, plus wat je afvinkte maar waarvan je nog geen ticket ingaf.
- **Geschat ticket:** begin je een nieuw menu zonder je ticket in te geven, dan bewaart de app de prijs uit je lijst als geschat ticket. Tik erop om het echte bedrag in te vullen.
- **Voorstel bij een nieuw menu:** wat er van je maand over is, gedeeld door de dagen die nog komen, maal het aantal dagen van je menu. Je kan het altijd overschrijven. Zonder maandbudget stelt de app je laatste bedrag voor.
- **Budget per maand in een plan:** dat bedrag wordt ook je maandbudget. Wijzig je later je maandbudget, dan herberekent de app dat menu. Vaste maaltijden blijven staan.
- **Vorige maanden:** budget tegenover uitgegeven, met je gemiddelde over de maanden waarin je tickets ingaf.

## Koken en swipen

- **Kookmodus:** veeg of tik door de stappen. Timers lopen door als je naar een andere stap gaat en geven geluid en een trilling. Dat werkt enkel zolang de app open op je scherm staat. Sluit je de kookmodus, dan ga je binnen de 3 uur verder waar je was.
- **Na het koken:** tik uit wat je niet gebruikte voor je de ingrediënten van je voorraad aftrekt.
- **Swipen:** rechts is in je menu, links is nee, omhoog is nu koken. Met "Vorige kaart" maak je een keuze ongedaan.

## Hoe de app rekent

- **Budget:** per periode, of per maand. Een maandbedrag wordt gedeeld door het aantal dagen van de maand waarin je menu start, en vermenigvuldigd met je aantal dagen.
- **Hele pakken:** je betaalt altijd een volledig pak. Restjes gaan naar de volgende maaltijd.
- **Eén keer per week winkelen:** een menu van meer dan 7 dagen geeft een lijst per week. Verse restjes tellen de week erna niet meer mee.
- **Peper, zout en water** worden niet aangerekend. Olie wel.
- **Pannen:** duid je geen enkele pan aan, dan neemt de app aan dat je er wel een hebt bij je kookplaat. Duid je er minstens één aan, dan houdt ze er streng rekening mee.
- **Afwisseling:** zolang er ruimte is in je budget, telt variatie zwaarder dan een paar euro besparen.
- **Meal-prep uit:** nooit hetzelfde middag- of avondmaal twee dagen na elkaar.

De planner start met een goedkoop plan (greedy) en ruilt daarna duizenden keren één maaltijd (simulated annealing). Dat past hier goed, omdat één pak pasta de prijs van meerdere maaltijden tegelijk beïnvloedt. Je budget is een harde grens. Lukt het niet, dan toont de app het goedkoopste plan dat ze vindt en hoeveel je tekortkomt.

## Voeding en allergenen

De voedingswaarden komen uit USDA FoodData Central (publiek domein) en staan in `data/productinfo.json`. Dat bestand maak je opnieuw met `scripts/productinfo.mjs`. Ontbreekt een waarde, dan zegt de app dat. Allergenen zijn de gewone samenstelling van een product, niet die van elk merk.

Een barcode zoekt de app op bij Open Food Facts, enkel als je daarom vraagt. Alleen de cijfers van de code gaan naar buiten.

## Prijzen aanpassen

**In de app (aanbevolen):** tik in je boodschappenlijst op een prijs, of ga naar Instellingen > Prijzen. Jouw prijs gaat altijd voor.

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
- `ingredienten` gebruikt de `id` uit `basisprijzen.json`, met de hoeveelheid voor 1 persoon. De app vermenigvuldigt zelf met het aantal personen.
- Een foto toevoegen: zet `public/fotos/mijn-soep.webp` klaar en voeg de maker en licentie toe in `data/fotos.json`. Met `gebruik` kan een gerecht de foto van een ander gerecht lenen. Zonder foto toont de app een icoon van het eerste ingrediënt.
- Staat er een dierlijk product in dat de app nog niet kent, vul dan `src/lib/dieet.js` aan.

Draai daarna `npm.cmd test`. Die controleert of alle ingrediënten bestaan.

## Waar staat wat

| Map | Inhoud |
|---|---|
| `data/` | recepten, prijzen, voedingswaarden, allergenen en fotobronnen |
| `public/fotos/` | foto's van gerechten, met vrije licentie (zie `data/fotos.json`) |
| `src/lib/` | rekenwerk: planner, prijzen, budget, opslag |
| `src/c/` | schermen |
| `tests/` | automatische tests |
| `supabase/` | database voor accounts, nog niet verbonden (zie `docs/DATABASE.md`) |
| `docs/` | doorlichting en uitleg over de database |
| `mockup/` | de mock-up van de eerste versie |

Je toestellen, voorraad, plannen en budgetten staan enkel in de browser van het toestel waarop je de app gebruikt.
