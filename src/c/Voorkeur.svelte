<script>
  import Dieet from './Dieet.svelte';
  import { V } from '../lib/iconen.js';
  import { STRATEGIE } from '../lib/strategie.js';
  import { S, wis } from '../lib/staat.svelte.js';
</script>
<h3 style="margin-bottom:12px">Waar moet je menu op letten?</h3>
<div class="kz" role="group" aria-label="Strategie">{#each Object.entries(STRATEGIE) as [k, [n, u]]}<button class="wk" aria-pressed={S.strategie === k} onclick={() => (S.strategie = k)}><span class="grow">{n}<small>{u}</small></span><span class="v">{@html V}</span></button>{/each}</div>
<h3 class="tus">Wat eet je?</h3>
<Dieet />
<h3 class="tus">Veggiedagen</h3>
<div class="bs">{#each [[1, 'ma'], [2, 'di'], [3, 'wo'], [4, 'do'], [5, 'vr'], [6, 'za'], [0, 'zo']] as [d, n]}<button class="chip" aria-pressed={S.vegdagen.includes(d)} onclick={() => wis(S.vegdagen, d)}>{n}</button>{/each}</div>
<div class="grp mt2"><button class="kr" role="switch" aria-checked={S.mealprep} onclick={() => (S.mealprep = !S.mealprep)}><span class="grow"><h3>Meal-prep</h3><span class="mut sm">Hetzelfde gerecht mag 2 dagen na elkaar als het bewaart</span></span><span class="sw"><i></i></span></button></div>
