<script>
  import Vel from './Vel.svelte';
  import Icoon from './Icoon.svelte';
  import { bord, veld } from '../lib/bord.js';
  import { X } from '../lib/iconen.js';
  import { S, K, ui, recepten, producten, eur, hoeveel, open, sluit, inPlan, naarDag } from '../lib/staat.svelte.js';
  import { gebruiktToestel, isVeggie, ontbreekt } from '../lib/koken.js';
  import { TNAAM } from '../lib/teksten.js';
  import { plusDagen, toon } from '../lib/datum.js';
  let { id, plek = null } = $props();
  let r = $derived(recepten[id]), toestel = $derived(TNAAM[gebruiktToestel(r, S.toestellen)]);
  let mist = $derived(Object.fromEntries(ontbreekt(r, S.voorraad, producten, K.prijzen).map((m) => [m.id, m])));
  let klaar = $derived(plek && S.plan.maaltijden[plek.d][plek.t]?.klaar);
</script>
<Vel>
  <div class="hero" style={veld(r)}>{@html bord(r, producten)}<button class="ib sl" onclick={sluit} aria-label="Sluiten">{@html X}</button></div>
  <div class="pad rec">
    <h1>{r.naam}</h1>
    <p class="mut">{r.minuten} minuten, {toestel ? toestel.toLowerCase() : 'zonder toestel'}{isVeggie(r, producten) ? ', veggie' : ''}{r.bewaartDagen ? `, blijft ${r.bewaartDagen} ${r.bewaartDagen > 1 ? 'dagen' : 'dag'} goed` : ''}</p>
    <div class="grp">
      {#each Object.entries(r.ingredienten) as [i, h]}
        <div class="kr laag"><Icoon n={producten[i].icoon} s="width:34px;height:34px" /><span class="grow"><b>{producten[i].naam}</b><br><span class="mut sm">{hoeveel(i, h)}</span></span>
          {#if mist[i]}<b>{eur(mist[i].kost)}</b>{:else}<span class="mut">In huis</span>{/if}</div>
      {/each}
    </div>
    <h3 class="tus">Zo maak je het</h3>
    <ol class="stappen">{#each r.stappen as s}<li>{s.tekst}</li>{/each}</ol>
    {#if plek && !klaar && S.plan.dagen > 1}
      <h3 class="tus">Verplaats naar</h3>
      <div class="hs uit">{#each S.plan.maaltijden as _, i}{#if i !== plek.d && i >= K.vanaf}<button class="chip" onclick={() => { if (naarDag(plek.d, i, plek.t)) sluit(); }}>{toon(plusDagen(S.plan.start, i), { weekday: 'short', day: 'numeric' })}</button>{/if}{/each}</div>
    {/if}
  </div>
  {#snippet voet()}
    {#if !plek}<button class="btn ghost" onclick={() => { inPlan(r); sluit(); }}>In mijn plan</button>{/if}
    <button class="btn" onclick={() => open('kook', { id, plek })}>{klaar ? 'Opnieuw koken' : 'Nu koken'}</button>
  {/snippet}
</Vel>
