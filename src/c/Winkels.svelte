<script>
  import { V } from '../lib/iconen.js';
  import { S, wis, factoren } from '../lib/staat.svelte.js';
  import { WKLEUR } from '../lib/teksten.js';
</script>
<div class="wgrid">
  {#each Object.keys(factoren) as w}<button class="wk" aria-pressed={S.winkels.includes(w)} style="--w:{WKLEUR[w]}" onclick={() => wis(S.winkels, w)}><i></i><span>{w}</span><span class="v">{@html V}</span></button>{/each}
</div>
{#if S.winkels.length > 1}
  <h3 class="tus">Naar hoeveel winkels wil je gaan?</h3>
  <div class="bs">
    {#each [[1, 'Eén, de goedkoopste'], [2, 'Hoogstens 2'], [3, 'Hoogstens 3'], [9, 'Maakt niet uit']] as [n, t]}<button class="chip" aria-pressed={S.maxWinkels === n} onclick={() => (S.maxWinkels = n)}>{t}</button>{/each}
  </div>
{/if}
