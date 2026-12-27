<script>
  import { V } from '../lib/iconen.js';
  import { S } from '../lib/staat.svelte.js';
  import { DIEET } from '../lib/dieet.js';
  const UITLEG = { alles: 'Vlees, vis en veggie', pesco: 'Geen vlees, wel vis', veggie: 'Geen vlees en geen vis', vegan: 'Niets dierlijks, ook geen ei, zuivel of honing' };
</script>
<div class="kz" role="group" aria-label="Wat eet je?">{#each Object.entries(DIEET) as [k, n]}<button class="wk" aria-pressed={S.dieet === k} onclick={() => (S.dieet = k)}><span class="grow">{n}<small>{UITLEG[k]}</small></span><span class="v">{@html V}</span></button>{/each}</div>
<h3 class="tus">Hoe lang wil je hoogstens koken?</h3>
<div class="bs">{#each [15, 20, 30, 45] as m}<button class="chip" aria-pressed={S.maxtijd === m} onclick={() => (S.maxtijd = m)}>{m} min</button>{/each}</div>
