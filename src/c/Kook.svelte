<script>
  import { X } from '../lib/iconen.js';
  import { bord } from '../lib/bord.js';
  import { recepten, producten, sluit, gekookt } from '../lib/staat.svelte.js';
  let { id, plek = null } = $props();
  let r = $derived(recepten[id]), n = $state(0), eind = $state(0), nu = $state(0), rest = $state(null);
  let stap = $derived(r.stappen[n]), loopt = $derived(eind > 0);
  let over = $derived(loopt ? Math.max(0, Math.ceil((eind - nu) / 1000)) : rest);
  const tekst = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  // De timer rekent met de klok, zodat hij juist blijft als je scherm even uit was.
  const timer = () => { nu = Date.now(); if (loopt) { rest = over || null; eind = 0; } else eind = nu + (rest ?? stap.timer * 60) * 1000; };
  const ga = (x) => { n = x; eind = 0; rest = null; };
  $effect(() => { if (!loopt) return; const t = setInterval(() => { nu = Date.now(); if (nu >= eind && nu < eind + 300) navigator.vibrate?.([200, 100, 200]); }, 250); return () => clearInterval(t); });
  $effect(() => {
    let slot; const vraag = async () => { try { if (!document.hidden) slot = await navigator.wakeLock?.request('screen'); } catch { /* niet ondersteund */ } };
    vraag(); document.addEventListener('visibilitychange', vraag);
    return () => { document.removeEventListener('visibilitychange', vraag); slot?.release(); };
  });
  const klaar = (af) => { gekookt(r, plek, af); sluit(); };
</script>
<div class="full cook" role="dialog" aria-modal="true" aria-label="Koken: {r.naam}">
  <div class="row kop"><div class="prog">{#each r.stappen as _, i}<i class:on={i <= n}></i>{/each}</div><button class="ib" onclick={sluit} aria-label="Stop met koken">{@html X}</button></div>
  <div class="pad mid">
    {#if stap}
      <p class="big" aria-live="polite">{stap.tekst}</p>
      {#if stap.timer}<button class="btn cit tm" onclick={timer}>{loopt ? (over ? `${tekst(over)} pauzeer` : 'Tijd is om') : rest ? `${tekst(rest)} ga verder` : `Start timer, ${stap.timer} min`}</button>{/if}
    {:else}
      <div class="klaarb">{@html bord(r, producten)}</div><p class="big">Smakelijk! Ingrediënten van je voorraad aftrekken?</p>
    {/if}
  </div>
  <div class="foot">
    {#if stap}
      {#if n}<button class="btn glas" onclick={() => ga(n - 1)}>Vorige</button>{/if}
      <button class="btn {stap.timer ? 'wit' : 'cit'}" onclick={() => ga(n + 1)}>{n === r.stappen.length - 1 ? 'Klaar' : 'Volgende'}</button>
    {:else}<button class="btn glas" onclick={() => klaar(false)}>Nee</button><button class="btn cit" onclick={() => klaar(true)}>Ja, trek af</button>{/if}
  </div>
</div>
