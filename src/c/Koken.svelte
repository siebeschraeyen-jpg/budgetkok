<script>
  import Poster from './Poster.svelte';
  import { bord, veld } from '../lib/bord.js';
  import { S, K, lijstRecepten, producten, eur, open } from '../lib/staat.svelte.js';
  import { watKanIk, isVeggie } from '../lib/koken.js';
  import { MAAL, TNAAM } from '../lib/teksten.js';
  let type = $state(''), veg = $state(false), tijd = $state(0), goedkoopst = $state(false), toestel = $state(''), meer = $state(false);
  let lijst = $derived(watKanIk(lijstRecepten, { ...K.eisen, voorraad: S.voorraad, producten, prijzen: K.prijzen, goedkoopst })
    .filter(({ recept: r }) => (!type || r.type.includes(type)) && (!veg || isVeggie(r, producten)) && (!tijd || r.minuten <= tijd) && (!toestel || r.toestellen.some((o) => o.includes(toestel)))));
  let nu = $derived(lijst.filter((x) => x.groep === 'nu')), bijna = $derived(lijst.filter((x) => x.groep === 'bijna')), rest = $derived(lijst.filter((x) => x.groep === 'rest'));
  let keuzes = $derived(S.toestellen.filter((t) => !['wok', 'steelpan'].includes(t)));
  // In de swipemodus geen recepten die al in je plan staan of klaarstaan voor het volgende.
  let alGekozen = $derived(new Set([...S.wacht, ...(S.plan?.maaltijden ?? []).slice(K.vanaf).flatMap((d) => Object.values(d).filter((m) => m.vast).map((m) => m.r))]));
  let kaarten = $derived(lijst.filter((x) => !alGekozen.has(x.recept.id)));
  const wisF = () => { type = ''; veg = false; tijd = 0; goedkoopst = false; toestel = ''; };
</script>
{#snippet rij(x)}
  <button class="rc" onclick={() => open('recept', { id: x.recept.id })}><span class="pl" style={veld(x.recept)}>{@html bord(x.recept, producten)}</span>
    <span class="grow"><h3>{x.recept.naam}</h3><span class="mis">Mis nog <b>{x.mist.slice(0, 4).map((m) => producten[m.id].naam.toLowerCase()).join(', ')}</b>{x.mist.length > 4 ? ` en ${x.mist.length - 4} meer` : ''}</span><span class="bs"><span class="badge">{eur(x.kost)}</span><span class="badge">{x.recept.minuten} min</span></span></span></button>
{/snippet}
<div class="scr">
  <div class="top"><h1>Wat kan ik nu maken?</h1><button class="btn cit s" disabled={!kaarten.length} onclick={() => open('swipe', { kaarten })}>Swipe</button></div>
  <div class="hs">
    {#each Object.entries(MAAL) as [k, n]}<button class="chip" aria-pressed={type === k} onclick={() => (type = type === k ? '' : k)}>{n}</button>{/each}
    <button class="chip" aria-pressed={veg} onclick={() => (veg = !veg)}>Veggie</button>
    {#each [10, 20] as m}<button class="chip" aria-pressed={tijd === m} onclick={() => (tijd = tijd === m ? 0 : m)}>Max. {m} min</button>{/each}
    <button class="chip" aria-pressed={goedkoopst} onclick={() => (goedkoopst = !goedkoopst)}>Goedkoopst</button>
    {#each keuzes as t}<button class="chip" aria-pressed={toestel === t} onclick={() => (toestel = toestel === t ? '' : t)}>{TNAAM[t]}</button>{/each}
  </div>
  {#if nu.length}
    <div class="sect"><h2>Kan nu meteen</h2><span class="mut sm">{nu.length} {nu.length > 1 ? 'recepten' : 'recept'}</span></div>
    <div class="hs posters">{#each nu as x (x.recept.id)}<button class="poster" style={veld(x.recept)} onclick={() => open('recept', { id: x.recept.id })}><Poster {x} /></button>{/each}</div>
  {/if}
  {#if bijna.length}<div class="sect"><h2>Mis nog 1 of 2 dingen</h2></div><div class="stack">{#each bijna as x (x.recept.id)}{@render rij(x)}{/each}</div>{/if}
  {#if rest.length}<div class="sect"><h2>Voor na de winkel</h2></div><div class="stack">{#each meer ? rest : rest.slice(0, 12) as x (x.recept.id)}{@render rij(x)}{/each}{#if !meer && rest.length > 12}<button class="btn ghost" onclick={() => (meer = true)}>Toon nog {rest.length - 12} recepten</button>{/if}</div>{/if}
  {#if !lijst.length}<div class="pad leeg"><h2>Geen recept past bij deze filters</h2><p class="mut">Zet een filter uit, of duid meer toestellen of een langere kooktijd aan in Mijn keuken.</p><button class="btn ghost" onclick={wisF}>Filters wissen</button></div>{/if}
  <div class="ruimte"></div>
</div>
