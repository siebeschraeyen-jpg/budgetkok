<script>
  import { S, wis } from '../lib/staat.svelte.js';
</script>
<h3 class="tus">Maximale kooktijd</h3>
<div class="bs">{#each [10, 15, 20, 30, 45] as m}<button class="chip" aria-pressed={S.maxtijd === m} onclick={() => (S.maxtijd = m)}>{m} min</button>{/each}</div>
<h3 class="tus">Veggiedagen</h3>
<div class="bs">{#each [[1, 'ma'], [2, 'di'], [3, 'wo'], [4, 'do'], [5, 'vr'], [6, 'za'], [0, 'zo']] as [d, n]}<button class="chip" aria-pressed={S.vegdagen.includes(d)} onclick={() => wis(S.vegdagen, d)}>{n}</button>{/each}</div>
<div class="grp" style="margin:22px 0"><button class="kr" role="switch" aria-checked={S.mealprep} onclick={() => (S.mealprep = !S.mealprep)}><span class="grow"><h3>Meal-prep</h3><span class="mut sm">Hetzelfde gerecht mag 2 dagen na elkaar als het bewaart</span></span><span class="sw"><i></i></span></button></div>
