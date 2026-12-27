<script>
  import Foto from './Foto.svelte';
  import { HART, PLUS, ZOEK } from '../lib/iconen.js';
  import { S, K, ui, info, producten, eur, open, favoriet, portieKost } from '../lib/staat.svelte.js';
  import { watKanIk, isVeggie, past } from '../lib/koken.js';
  import { allergenenVan, seizoen, moeilijkheid } from '../lib/voeding.js';
  import { KEUKENS } from '../lib/eigen.js';
  import { MAAL } from '../lib/teksten.js';
  import { kaalTekst, mv } from '../lib/tekst.js';
  const leeg = { zoek: '', type: '', keuken: '', tijd: 0, veg: false, nu: false, fav: false, eigen: false, seizoen: false, moeilijk: '', alles: false, sorteer: 'naam' };
  let f = $state({ ...leeg, ...(ui.filter ?? {}) }), max = $state(24); ui.filter = null;
  let stand = $derived(new Map(watKanIk(K.lijst, { toestellen: S.toestellen, voorraad: S.voorraad, producten, prijzen: K.prijzen }).map((x) => [x.recept.id, x])));
  const raak = (r) => { const z = kaalTekst(f.zoek.trim()); return !z || kaalTekst(r.naam).includes(z) || Object.keys(r.ingredienten).some((i) => kaalTekst(producten[i].naam).includes(z)); };
  let lijst = $derived(K.lijst.filter((r) => raak(r) && (f.alles || past(r, { toestellen: S.toestellen, niet: K.niet })) && (!f.type || r.type.includes(f.type)) && (!f.keuken || r.keuken === f.keuken) && (!f.tijd || r.minuten <= f.tijd) && (!f.veg || isVeggie(r, producten))
    && (!f.nu || (stand.get(r.id)?.mist.length ?? 99) <= 2) && (!f.fav || S.fav.includes(r.id)) && (!f.eigen || r.eigen) && (!f.seizoen || seizoen(r.ingredienten, info, K.maand).past) && (!f.moeilijk || moeilijkheid(r) === f.moeilijk))
    .sort((a, b) => (f.nu ? (stand.get(a.id)?.mist.length ?? 99) - (stand.get(b.id)?.mist.length ?? 99) : 0) || (f.sorteer === 'prijs' ? portieKost(a) - portieKost(b) : f.sorteer === 'tijd' ? a.minuten - b.minuten : f.sorteer === 'score' ? (S.scores[b.id] ?? 0) - (S.scores[a.id] ?? 0) : 0) || a.naam.localeCompare(b.naam)));
  let verborgen = $derived(f.alles ? 0 : K.lijst.filter((r) => raak(r) && !past(r, { toestellen: S.toestellen, niet: K.niet })).length);
  let bezet = $derived(new Set([...S.wacht, ...(S.plan?.maaltijden ?? []).slice(K.vanaf).flatMap((d) => Object.values(d).filter((m) => m.vast).map((m) => m.r))]));
  let kaarten = $derived(watKanIk(K.lijst, { ...K.eisen, voorraad: S.voorraad, producten, prijzen: K.prijzen }).filter((x) => !bezet.has(x.recept.id)));
  let filters = $derived(Object.keys(leeg).filter((k) => !['zoek', 'sorteer'].includes(k) && f[k] !== leeg[k]).length);
</script>
<div class="scr">
  <div class="top"><h1>Recepten</h1><button class="btn s" onclick={() => open('editor')}>{@html PLUS}Eigen recept</button></div>
  <div class="pad"><label class="search">{@html ZOEK}<input bind:value={f.zoek} placeholder="Zoek op naam of ingrediënt" aria-label="Zoek een recept" autocomplete="off" enterkeyhint="search" /></label></div>
  <div class="hs mt" role="group" aria-label="Filters">
    <button class="chip" aria-pressed={f.nu} onclick={() => (f.nu = !f.nu)}>Met je voorraad</button><button class="chip" aria-pressed={f.fav} onclick={() => (f.fav = !f.fav)}>Favorieten</button>
    {#each Object.entries(MAAL) as [k, n]}<button class="chip" aria-pressed={f.type === k} onclick={() => (f.type = f.type === k ? '' : k)}>{n}</button>{/each}
    <button class="chip" aria-pressed={f.veg} onclick={() => (f.veg = !f.veg)}>Veggie</button>{#each [15, 30] as m}<button class="chip" aria-pressed={f.tijd === m} onclick={() => (f.tijd = f.tijd === m ? 0 : m)}>Max. {m} min</button>{/each}
    <button class="chip" aria-pressed={f.seizoen} onclick={() => (f.seizoen = !f.seizoen)}>In het seizoen</button>{#if S.eigenRecepten.length}<button class="chip" aria-pressed={f.eigen} onclick={() => (f.eigen = !f.eigen)}>Van jou</button>{/if}
  </div>
  <div class="pad"><details class="meerd"><summary>Meer filters en sorteren</summary><div class="vorm"><div class="rij2">
    <label class="veld">Keuken<select bind:value={f.keuken}><option value="">Alle keukens</option>{#each KEUKENS as k}<option>{k}</option>{/each}</select></label>
    <label class="veld">Niveau<select bind:value={f.moeilijk}><option value="">Alles</option><option value="makkelijk">Makkelijk</option><option value="gemiddeld">Gemiddeld</option><option value="uitdagend">Uitdagend</option></select></label>
    <label class="veld">Sorteer op<select bind:value={f.sorteer}><option value="naam">Naam</option><option value="prijs">Prijs per portie</option><option value="tijd">Bereidingstijd</option><option value="score">Jouw score</option></select></label></div>
    <button class="schak" role="switch" aria-checked={f.alles} onclick={() => (f.alles = !f.alles)}><span class="grow"><b>Toon alles</b><br><span class="mut sm">Ook wat niet past bij je dieet, allergieën of toestellen</span></span><span class="sw"><i></i></span></button></div></details></div>
  <div class="sect" style="padding-top:12px"><p class="mut" aria-live="polite">{mv(lijst.length, 'recept', 'recepten')}{verborgen ? `, ${verborgen} verborgen door je voorkeuren` : ''}</p>{#if filters}<button class="lk" onclick={() => (f = { ...leeg, zoek: f.zoek })}>Wis filters</button>{:else}<button class="lk" disabled={!kaarten.length} onclick={() => open('swipe', { kaarten })}>Swipe</button>{/if}</div>
  {#if lijst.length}<div class="rgrid">{#each lijst.slice(0, max) as r (r.id)}{@const x = stand.get(r.id)}<div class="rkaart"><button onclick={() => open('recept', { id: r.id })}><Foto {r} /><h3>{r.naam}</h3><span class="sm mut">{r.minuten} min, ± {eur(portieKost(r))} per portie{#if f.nu && x}<br>{x.mist.length ? `Nog kopen: ${x.mist.map((m) => producten[m.id].naam.toLowerCase()).join(', ')}` : 'Alles in huis'}{/if}</span></button><button class="hartje" aria-pressed={S.fav.includes(r.id)} aria-label="{r.naam} als favoriet" onclick={() => favoriet(r.id)}>{@html HART}</button></div>{/each}</div>
    {#if lijst.length > max}<div class="pad mt2"><button class="btn lijn" onclick={() => (max += 24)}>Toon meer recepten</button></div>{/if}
  {:else}<div class="pad leeg"><h2>Geen recept gevonden</h2><p class="mut">Zet een filter uit, zoek op iets anders of voeg het recept zelf toe.</p><button class="btn lijn" onclick={() => (f = { ...leeg })}>Wis alles</button></div>{/if}
  <div class="ruimte"></div>
</div>
