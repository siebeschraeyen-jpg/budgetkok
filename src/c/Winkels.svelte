<script>
  import Tegel from './Tegel.svelte';
  import { S, wis, factoren } from '../lib/staat.svelte.js';
  import { WKLEUR } from '../lib/teksten.js';
</script>
<div class="grid">
  {#each Object.keys(factoren) as w}<Tegel naam={w} icoon="winkel" ik="shop" is="--w:{WKLEUR[w]}" aan={S.winkels.includes(w)} onclick={() => wis(S.winkels, w)} />{/each}
</div>
<h3 class="tus">Naar hoeveel winkels wil je gaan?</h3>
<div class="bs">
  {#each [[1, '1'], [2, 'Max. 2'], [3, 'Max. 3'], [9, 'Maakt niet uit']] as [n, t]}<button class="chip" aria-pressed={S.maxWinkels === n} onclick={() => (S.maxWinkels = n)}>{t}</button>{/each}
</div>
