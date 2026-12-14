<script>
  import Icoon from './Icoon.svelte';
  import { X, UIT } from '../lib/iconen.js';
  import { S, K, producten, open, zeg } from '../lib/staat.svelte.js';
  import { promoTekst } from '../lib/promos.js';
  import { WKLEUR, FOLDERS } from '../lib/teksten.js';
  import { toon } from '../lib/datum.js';
  const dag = (d) => toon(d, { weekday: 'short', day: 'numeric', month: 'short' });
  let lijst = $derived([...S.promos].filter((p) => p.tot >= K.vandaag).sort((a, b) => a.winkel.localeCompare(b.winkel) || a.tot.localeCompare(b.tot)));
  function weg(p) { S.promos = S.promos.filter((x) => x.id !== p.id); zeg('Promo verwijderd'); }
</script>
<button class="btn cit breed" onclick={() => open('promo')}>Promo toevoegen</button>
<h3 class="tus">Bekijk de folders</h3>
<div class="hs uit">{#each S.winkels as w}<a class="chip" href={FOLDERS[w]} target="_blank" rel="noopener noreferrer"><Icoon n="winkel" k="shop" s="width:24px;height:24px;--ibb:{WKLEUR[w]}" />{w}{@html UIT}</a>{/each}</div>
<h3 class="tus">Jouw promo’s</h3>
{#if lijst.length}
  <div class="grp">{#each lijst as p (p.id)}<div class="itr"><button class="kr laag" onclick={() => open('promo', { promo: $state.snapshot(p) })}><Icoon n={producten[p.product].icoon} s="width:34px;height:34px" /><span class="grow"><b>{producten[p.product].naam}</b><br><span class="sm"><span class="pro">{promoTekst(p)}</span> <span class="mut nw">{p.winkel}, {p.van > K.vandaag ? `${dag(p.van)} tot ` : 't/m '}{dag(p.tot)}</span></span></span></button><button class="ib klein" aria-label="Verwijder promo op {producten[p.product].naam}" onclick={() => weg(p)}>{@html X}</button></div>{/each}</div>
{:else}<p class="mut">Open een folder en geef in wat je echt wilt kopen. Je plan en je lijst rekenen er dan vanzelf mee. Verlopen promo’s verdwijnen vanzelf.</p>{/if}
