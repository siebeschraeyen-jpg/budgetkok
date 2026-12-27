<script>
  // Voor wie, hoe lang en welke maaltijden.
  import Teller from './Teller.svelte';
  import { K, wis } from '../lib/staat.svelte.js';
  import { MAAL } from '../lib/teksten.js';
  import { plusDagen, toon } from '../lib/datum.js';
  let { vorm = $bindable(), metStart = true } = $props();
</script>
<Teller bind:waarde={vorm.personen} max={8} een="persoon" meer="personen" />
<Teller bind:waarde={vorm.dagen} max={31} een="dag" meer="dagen" />
<div class="bs mt">{#each [3, 5, 7, 14, 30] as n}<button class="chip" aria-pressed={vorm.dagen === n} onclick={() => (vorm.dagen = n)}>{n} dagen</button>{/each}</div>
<h3 class="tus">Welke maaltijden?</h3>
<div class="bs">{#each Object.entries(MAAL) as [k, n]}<button class="chip" aria-pressed={vorm.eten.includes(k)} onclick={() => wis(vorm.eten, k)}>{n}</button>{/each}</div>
{#if metStart}
  <h3 class="tus">Vanaf wanneer?</h3>
  <div class="hs uit">{#each Array(14) as _, i}{@const d = plusDagen(K.vandaag, i)}<button class="chip" aria-pressed={vorm.start === d} onclick={() => (vorm.start = d)}>{i === 0 ? 'Vandaag' : i === 1 ? 'Morgen' : toon(d, { weekday: 'short', day: 'numeric', month: 'short' })}</button>{/each}</div>
{/if}
