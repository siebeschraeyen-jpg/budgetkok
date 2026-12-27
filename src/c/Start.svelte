<script>
  // De stappen naar een menu: winkel, wie, dieet, toestellen, voorraad, budget. Later enkel winkel, wie en budget.
  import Winkels from './Winkels.svelte';
  import Wie from './Wie.svelte';
  import Dieet from './Dieet.svelte';
  import Toestellen from './Toestellen.svelte';
  import Voorraad from './Voorraad.svelte';
  import Budget from './Budget.svelte';
  import Foto from './Foto.svelte';
  import { LOGO, TERUG, X } from '../lib/iconen.js';
  import { S, K, ui, plan, recepten, sluit, zeg, budgetVoorstel } from '../lib/staat.svelte.js';
  const eerste = !S.klaar, HEEL = ['winkel', 'wie', 'dieet', 'toestellen', 'voorraad', 'budget'], STAPPEN = eerste ? HEEL : ['winkel', 'wie', 'budget'];
  const T = {
    winkel: ['Waar doe je boodschappen?', 'Kies één winkel of meerdere. Je menu en je lijst worden erop afgestemd.', 'kikkersla'],
    wie: ['Voor wie koken we?', 'Per maaltijd kan je het aantal personen later nog aanpassen.', 'bolognaise'],
    dieet: ['Wat eet je graag?', 'Dingen die je niet lust, duid je later aan in Instellingen.', 'griekse-sla'],
    toestellen: ['Waarmee kan je koken?', 'Je krijgt enkel gerechten die in jouw keuken lukken.', 'ovenschotel'],
    voorraad: ['Wat heb je al in huis?', 'Dat hoef je niet meer te kopen. Overslaan mag.', 'shakshuka'],
    budget: ['Wat mag het kosten?', 'Je menu blijft onder dit bedrag.', 'vis-oven'],
  };
  let nr = $state(eerste ? -1 : 0), stap = $derived(STAPPEN[nr]);
  const b = $state.snapshot(S.budget);
  let vorm = $state({ bedrag: b.bedrag, modus: b.modus, dagen: b.dagen, eten: [...b.eten], start: K.vandaag, personen: S.personen });
  if (budgetVoorstel(vorm.start, vorm.dagen)) Object.assign(vorm, { modus: 'periode', bedrag: null, volgt: true });
  let kan = $derived(stap === 'winkel' ? S.winkels.length > 0 : stap === 'wie' ? vorm.eten.length > 0 : stap === 'toestellen' ? S.toestellen.length > 0 : stap === 'budget' ? vorm.bedrag > 0 : true);
  let knop = $derived(stap !== 'budget' ? (stap === 'voorraad' && !Object.keys(S.voorraad).length ? 'Ik heb nog niets' : 'Verder') : ui.bezig ? 'Je menu wordt gemaakt…' : 'Maak mijn menu');
  async function verder() {
    if (nr < STAPPEN.length - 1) { nr++; return; }
    if (await plan({ nieuw: true, vorm: $state.snapshot(vorm) })) { S.tab = 'plan'; S.klaar = true; if (!eerste) sluit(); zeg('Je menu staat klaar'); }
  }
</script>
{#if nr < 0}
  <div class="full hallo">
    <div class="mozaiek" aria-hidden="true">{#each ['bolognaise', 'griekse-sla', 'bloemkoolcurry', 'shakshuka', 'taco', 'soep-pompoen'] as id}<Foto r={recepten[id]} direct />{/each}</div>
    <div class="welkom"><p class="logo">{@html LOGO}SmartPlate</p><h1>Een weekmenu dat past bij je budget</h1><p>Kies je winkel, hoeveel jullie eten en wat het mag kosten. Je krijgt een menu dat je zelf kan aanpassen, met het boodschappenlijstje erbij.</p><button class="btn" onclick={() => (nr = 0)}>Stel mijn menu samen</button></div>
  </div>
{:else}
  <div class="full start">
    <div class="sfoto" aria-hidden="true">{#key stap}<Foto r={recepten[T[stap][2]]} direct />{/key}</div>
    <div class="spaneel">
      <div class="row skop">{#if nr > (eerste ? -1 : 0)}<button class="ib" onclick={() => nr--} aria-label="Vorige stap">{@html TERUG}</button>{/if}<div class="prog" role="progressbar" aria-valuenow={nr + 1} aria-valuemin="1" aria-valuemax={STAPPEN.length} aria-label="Stap {nr + 1} van {STAPPEN.length}">{#each STAPPEN as _, i}<i class:on={i <= nr}></i>{/each}</div>{#if !eerste}<button class="ib" onclick={sluit} aria-label="Sluiten">{@html X}</button>{/if}</div>
      {#key stap}<div class="scr"><div class="pad sin"><h1>{T[stap][0]}</h1><p class="mut lead">{T[stap][1]}</p>
        {#if stap === 'winkel'}<Winkels />{:else if stap === 'wie'}<Wie bind:vorm />{:else if stap === 'dieet'}<Dieet />{:else if stap === 'toestellen'}<Toestellen />{:else if stap === 'voorraad'}<Voorraad />{:else}<Budget bind:vorm />{/if}
      </div></div>{/key}
      <div class="foot"><button class="btn" disabled={!kan || ui.bezig} onclick={verder}>{knop}</button></div>
    </div>
  </div>
{/if}
