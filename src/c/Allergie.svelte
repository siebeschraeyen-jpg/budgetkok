<script>
  import { S, wis } from '../lib/staat.svelte.js';
  import { ALLERGENEN } from '../lib/voeding.js';
</script>
<p>Duid aan waar je allergisch voor bent. Producten met dat allergeen komen niet in je menu.</p>
<div class="bs mt">{#each Object.entries(ALLERGENEN) as [k, n]}<button class="chip" aria-pressed={S.allergie.includes(k)} onclick={() => wis(S.allergie, k)}>{n}</button>{/each}</div>
<div class="warn mt2"><h3>Reken hier niet alleen op</h3><p class="sm">De app kent de gewone samenstelling van een product, niet die van elk merk. Sporen door kruisbesmetting staan er niet bij. Lees bij een allergie altijd de verpakking.</p></div>
