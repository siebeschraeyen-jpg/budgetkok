<script>
  // Alles wat je met één maaltijd in je menu kan doen.
  import Vel from './Vel.svelte';
  import Teller from './Teller.svelte';
  import { S, K, open, sluit, zetPersonen, eetUit, naarDag, dupliceer, favoriet, zeg } from '../lib/staat.svelte.js';
  import { MAALTIJD } from '../lib/teksten.js';
  import { plusDagen } from '../lib/datum.js';
  import { dagNaam, kort } from '../lib/tekst.js';
  let { d, t } = $props();
  let m = $derived(S.plan.maaltijden[d][t]), r = $derived(m?.r ? K.recepten[m.r] : null), hoe = $state('');
  // svelte-ignore state_referenced_locally
  let n = $state(S.plan.maaltijden[d][t]?.p ?? S.personen);
  $effect(() => { if (m?.r && n !== (m.p ?? S.personen)) zetPersonen(d, t, n); });
  let anders = $derived(S.plan.maaltijden.map((x, i) => ({ i, x })).filter(({ i, x }) => i !== d && i >= K.vanaf && !x[t]?.klaar));
</script>
{#if r}<Vel titel={r.naam}><div class="pad" style="padding-bottom:28px">
  <p class="mut">Het {MAALTIJD[t]} van {dagNaam(plusDagen(S.plan.start, d), K.vandaag)}</p>
  <Teller bind:waarde={n} max={20} een="persoon" meer="personen" />
  <div class="grp mt2">
    <button class="kr laag" onclick={() => open('keuze', { d, t })}><b class="grow">Kies een ander gerecht</b></button>
    <button class="kr laag" onclick={() => open('recept', { id: r.id, plek: { d, t } })}><b class="grow">Bekijk het recept of vervang een ingrediënt</b></button>
    <button class="kr laag" role="switch" aria-checked={!!m.vast} onclick={() => (m.vast = !m.vast)}><span class="grow"><b>Houden</b><br><span class="mut sm">Blijft staan als je andere gerechten vraagt</span></span><span class="sw"><i></i></span></button>
    <button class="kr laag" role="switch" aria-checked={S.fav.includes(r.id)} onclick={() => favoriet(r.id)}><b class="grow">Favoriet</b><span class="sw"><i></i></span></button>
    {#if anders.length}<button class="kr laag" aria-expanded={hoe === 'naar'} onclick={() => (hoe = hoe === 'naar' ? '' : 'naar')}><b class="grow">Verplaats naar een andere dag</b></button><button class="kr laag" aria-expanded={hoe === 'kopie'} onclick={() => (hoe = hoe === 'kopie' ? '' : 'kopie')}><b class="grow">Kopieer naar een andere dag</b></button>{/if}
  </div>
  {#if hoe}<h3 class="tus">{hoe === 'naar' ? 'Verplaats naar' : 'Kopieer naar'}</h3><div class="bs">{#each anders as { i, x } (i)}<button class="chip" onclick={() => { if (hoe === 'naar') naarDag(d, i, t); else dupliceer(d, t, i); sluit(); }}>{kort(plusDagen(S.plan.start, i))}</button>{/each}</div><p class="mut sm mt">{hoe === 'naar' ? 'De twee maaltijden wisselen van plaats.' : 'Wat er die dag stond, wordt vervangen.'}</p>{/if}
  <button class="btn lijn breed mt2" onclick={() => { eetUit(d, t); sluit(); }}>We eten dan niet thuis</button>
</div></Vel>{/if}
