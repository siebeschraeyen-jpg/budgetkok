<script>
  // Tegels met ingrediënten. modus 'voorraad' = in huis, 'niet' = lust ik niet.
  import Tegel from './Tegel.svelte';
  import { ZOEK } from '../lib/iconen.js';
  import { S, producten, niveau, zetNiveau, wis } from '../lib/staat.svelte.js';
  import { PLAATSEN } from '../lib/teksten.js';
  let { modus = 'voorraad' } = $props();
  const alle = Object.values(producten).sort((a, b) => (b.populair ? 1 : 0) - (a.populair ? 1 : 0));
  let plaats = $state('koelkast'), zoek = $state(''), kies = $state(null);
  const kaal = (t) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  let lijst = $derived(zoek.trim() ? alle.filter((p) => kaal(p.naam).includes(kaal(zoek.trim()))) : alle.filter((p) => p.plaats === plaats));
  let tijd, lang = false, x = 0, y = 0;
  const neer = (e, id) => { lang = false; x = e.clientX; y = e.clientY; clearTimeout(tijd); if (modus === 'voorraad') tijd = setTimeout(() => { lang = true; kies = id; navigator.vibrate?.(12); }, 450); };
  const beweeg = (e) => { if (Math.hypot(e.clientX - x, e.clientY - y) > 9) clearTimeout(tijd); };
  const stop = () => clearTimeout(tijd);
  const tik = (id) => { if (lang) { lang = false; return; } if (modus === 'niet') wis(S.niet, id); else zetNiveau(id, niveau(id) ? 0 : 3); };
  const menu = (e, id) => { e.preventDefault(); stop(); if (modus === 'voorraad') { lang = e.pointerType === 'touch'; kies = id; } };
  const richt = (el) => el.focus();
</script>
<svelte:window onpointermove={beweeg} onpointerup={stop} onpointercancel={stop} />
<label class="search">{@html ZOEK}<input bind:value={zoek} placeholder="Zoek een ingrediënt" aria-label="Zoek een ingrediënt" autocomplete="off" enterkeyhint="search" /></label>
<div class="tabs" role="tablist">
  {#each PLAATSEN as [id, n]}<button role="tab" aria-selected={!zoek && plaats === id} onclick={() => { plaats = id; zoek = ''; }}>{n}</button>{/each}
</div>
{#if lijst.length}
  <div class="grid">
    {#each lijst as p (p.id)}
      <Tegel k="ing" naam={p.naam} icoon={p.icoon} aan={modus === 'niet' ? S.niet.includes(p.id) : niveau(p.id)} niveau={modus === 'niet' ? 0 : niveau(p.id)}
        onpointerdown={(e) => neer(e, p.id)} oncontextmenu={(e) => menu(e, p.id)} onclick={() => tik(p.id)} />
    {/each}
  </div>
{:else}<p class="mut">Niets gevonden. Controleer de spelling of kies een ander woord.</p>{/if}

{#if kies}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="ov vast" onclick={(e) => e.target === e.currentTarget && (kies = null)}>
    <div class="sheet" role="dialog" aria-modal="true" aria-label="Hoeveelheid">
      <div class="top"><h2>Hoeveel heb je nog? {producten[kies].naam}</h2></div>
      <div class="pad grid">
        {#each [[1, 'Bijna op'], [2, 'Half'], [3, 'Vol']] as [n, t]}<button class="btn s {niveau(kies) === n ? 'cit' : 'ghost'}" use:richt onclick={() => { zetNiveau(kies, n); kies = null; }}>{t}</button>{/each}
      </div>
      <div class="foot"><button class="btn ghost" onclick={() => { zetNiveau(kies, 0); kies = null; }}>Niet in huis</button></div>
    </div>
  </div>
{/if}
