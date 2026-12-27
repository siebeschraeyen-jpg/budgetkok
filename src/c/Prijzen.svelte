<script>
  import Vel from './Vel.svelte';
  import Icoon from './Icoon.svelte';
  import { ZOEK } from '../lib/iconen.js';
  import { S, K, producten, eur, pakTekst, open } from '../lib/staat.svelte.js';
  let zoek = $state('');
  let lijst = $derived(Object.values(producten).filter((p) => p.naam.toLowerCase().includes(zoek.trim().toLowerCase())).sort((a, b) => (b.id in S.prijzen) - (a.id in S.prijzen) || a.naam.localeCompare(b.naam)));
</script>
<Vel titel="Prijzen">
  <div class="pad" style="padding-bottom:24px;min-height:70vh">
    <label class="search" style="margin-bottom:12px">{@html ZOEK}<input bind:value={zoek} placeholder="Zoek een product" aria-label="Zoek een product" autocomplete="off" /></label>
    <div class="grp">{#each lijst as p (p.id)}<button class="kr laag" onclick={() => open('product', { id: p.id })}><Icoon n={p.icoon} s="width:34px;height:34px" /><span class="grow"><b>{p.naam}</b><br><span class="mut sm">{pakTekst(p)}{p.id in S.prijzen ? ', aangepast' : ''}</span></span><b>{eur(K.prijzen[p.id].prijs)}</b></button>{/each}</div>
  </div>
</Vel>
