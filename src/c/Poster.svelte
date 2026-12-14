<script>
  import { bord } from '../lib/bord.js';
  import { S, producten, eur } from '../lib/staat.svelte.js';
  import { gebruiktToestel, isVeggie } from '../lib/koken.js';
  import { TNAAM } from '../lib/teksten.js';
  let { x } = $props(); // { recept, mist, kost }
  let r = $derived(x.recept);
</script>
{@html bord(r, producten)}
<h3>{r.naam}</h3>
<div class="bs">
  <span class="badge">{r.minuten} min</span><span class="badge">{TNAAM[gebruiktToestel(r, S.toestellen)] ?? 'Zonder toestel'}</span>
  <span class="badge">{x.mist.length ? '+ ' + eur(x.kost) : 'Alles in huis'}</span>{#if isVeggie(r, producten)}<span class="badge">Veggie</span>{/if}
</div>
