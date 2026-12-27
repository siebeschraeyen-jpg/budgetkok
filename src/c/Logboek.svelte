<script>
  import { S, producten, hoeveel, terugInVoorraad, zeg } from '../lib/staat.svelte.js';
  import { kort } from '../lib/tekst.js';
  let max = $state(40), l = $derived(S.log.filter((x) => producten[x.id]));
</script>
<p class="mut">Elke wijziging aan je voorraad staat hier. Draai je er een terug, dan komt enkel die hoeveelheid terug.</p>
{#if l.length}<div class="grp mt">{#each l.slice(0, max) as x (x.nr)}<div class="kr laag"><span class="grow"><b>{producten[x.id].naam}</b><br><span class="mut sm">{kort(x.dag)}, {x.reden}: van {x.van ? hoeveel(x.id, x.van) : 'niets'} naar {x.naar ? hoeveel(x.id, x.naar) : 'niets'}</span></span>{#if x.terug}<span class="mut sm">Teruggedraaid</span>{:else}<button class="lk sm" onclick={() => { terugInVoorraad(x.nr); zeg('Wijziging teruggedraaid'); }}>Draai terug</button>{/if}</div>{/each}</div>{#if l.length > max}<button class="btn lijn mt" onclick={() => (max += 60)}>Toon meer</button>{/if}{:else}<p class="mt">Nog geen wijzigingen.</p>{/if}
