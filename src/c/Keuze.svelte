<script>
  // Meerdere gerechten om uit te kiezen voor één plek in je menu.
  import Vel from './Vel.svelte';
  import Foto from './Foto.svelte';
  import { S, K, producten, eur, keuzesVoor, kies, sluit } from '../lib/staat.svelte.js';
  import { isVeggie } from '../lib/koken.js';
  import { MAALTIJD } from '../lib/teksten.js';
  import { plusDagen } from '../lib/datum.js';
  import { dagNaam } from '../lib/tekst.js';
  let { d, t } = $props();
  // svelte-ignore state_referenced_locally
  const alle = keuzesVoor(d, t), inMenu = new Set(S.plan.maaltijden.flatMap((x) => Object.values(x).map((m) => m.r)));
  const FILTERS = { alles: ['Alles', () => true], goedkoper: ['Goedkoper', (x) => x.verschil < -0.004], snel: ['Max. 20 min', (x) => K.recepten[x.r].minuten <= 20], favoriet: ['Favorieten', (x) => S.fav.includes(x.r)], veggie: ['Veggie', (x) => isVeggie(K.recepten[x.r], producten)] };
  let filter = $state('alles'), max = $state(12);
  // Eerst wat binnen je budget past en nog niet in je menu staat.
  let lijst = $derived(alle.filter(FILTERS[filter][1]).sort((a, b) => b.past - a.past || inMenu.has(a.r) - inMenu.has(b.r) || a.verschil - b.verschil));
  const prijs = (x) => (Math.abs(x.verschil) < 0.005 ? 'Zelfde prijs' : `${eur(Math.abs(x.verschil))} ${x.verschil > 0 ? 'meer' : 'minder'}`);
  let titel = $derived(`Kies een ander ${MAALTIJD[t]} voor ${dagNaam(plusDagen(S.plan.start, d), K.vandaag)}`);
</script>
<Vel {titel} k="breedvel">
  <div class="hs">{#each Object.entries(FILTERS) as [k, [n]]}<button class="chip" aria-pressed={filter === k} onclick={() => { filter = k; max = 12; }}>{n}</button>{/each}</div>
  <div class="pad vol"><p class="mut sm keus">Nu: {K.recepten[S.plan.maaltijden[d][t].r]?.naam}. De prijs is het verschil voor je hele boodschappenlijst.</p>
    <div class="kgrid">{#each lijst.slice(0, max) as x (x.r)}{@const r = K.recepten[x.r]}<button class="kk" onclick={() => { kies(d, t, x.r); sluit(); }}><Foto {r} /><b>{r.naam}</b><span class="sm mut">{r.minuten} min{inMenu.has(x.r) ? ', al in je menu' : ''}</span><span class="sm ver" class:groen={x.verschil < -0.004} class:rood={!x.past}>{prijs(x)}{x.past ? '' : ', boven je budget'}</span></button>{/each}</div>
    {#if !lijst.length}<p class="mut">Geen gerecht past bij deze filter.</p>{/if}
    {#if lijst.length > max}<button class="btn lijn breed mt" onclick={() => (max += 12)}>Toon meer gerechten</button>{/if}<div class="ruimte"></div>
  </div>
</Vel>
