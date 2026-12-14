<script>
  import Toestellen from './Toestellen.svelte';
  import Voorraad from './Voorraad.svelte';
  import Budget from './Budget.svelte';
  import Winkels from './Winkels.svelte';
  import { TERUG } from '../lib/iconen.js';
  import { S, K, ui, plan } from '../lib/staat.svelte.js';
  let stap = $state(0);
  let vorm = $state({ ...$state.snapshot(S.budget), start: K.vandaag });
  const T = [['Wat heb je om mee te koken?', 'Tik aan wat er op je kot staat.'], ['Wat heb je in huis?', 'Hou een tegel ingedrukt om aan te geven hoeveel je nog hebt.'], ['Hoeveel wil je uitgeven?', ''], ['Waar winkel je?', 'Kies de winkels waar je vlot geraakt.']];
  let nT = $derived(S.toestellen.length), nV = $derived(Object.keys(S.voorraad).length);
  let kan = $derived([true, true, vorm.bedrag > 0 && vorm.eten.length > 0, S.winkels.length > 0][stap]);
  let knop = $derived([nT ? `Verder met ${nT} ${nT === 1 ? 'toestel' : 'toestellen'}` : 'Ik heb geen toestellen', nV ? `Verder met ${nV} in huis` : 'Ik heb nog niets in huis', 'Dit is mijn budget', ui.bezig ? 'Even rekenen…' : 'Maak mijn plan'][stap]);
  async function verder() { if (stap < 3) { stap++; return; } if (await plan({ nieuw: true, vorm: $state.snapshot(vorm) })) { ui.tab = 'plan'; S.klaar = true; } }
</script>
<div class="ob" class:bud={stap === 2}>
  <div class="obh">
    <div class="row">{#if stap}<button class="ib tr" onclick={() => stap--} aria-label="Vorige stap">{@html TERUG}</button>{/if}
      <div class="prog" role="progressbar" aria-valuenow={stap + 1} aria-valuemin="1" aria-valuemax="4" aria-label="Stap {stap + 1} van 4">{#each T as _, i}<i class:on={i <= stap}></i>{/each}</div></div>
    <h1>{T[stap][0]}</h1>{#if T[stap][1]}<p>{T[stap][1]}</p>{/if}
  </div>
  {#key stap}<div class="scr"><div class="pad obp">
    {#if stap === 0}<Toestellen />{:else if stap === 1}<Voorraad />{:else if stap === 2}<Budget bind:vorm />{:else}<Winkels />{/if}
  </div></div>{/key}
  <div class="foot"><button class="btn" disabled={!kan || ui.bezig} onclick={verder}>{knop}</button></div>
</div>
