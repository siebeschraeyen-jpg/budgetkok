<script>
  import Icoon from './Icoon.svelte';
  import { X, V } from '../lib/iconen.js';
  import Foto from './Foto.svelte';
  import { S, K, producten, hoeveel, sluit, gekookt, kookstand } from '../lib/staat.svelte.js';
  import { inhoud } from '../lib/maaltijd.js';
  import { geluidKlaar, alarm } from '../lib/geluid.js';
  let { id, plek = null } = $props();
  // Was je dit recept de voorbije 3 uur al aan het koken, dan ga je verder waar je was.
  // svelte-ignore state_referenced_locally
  const verder = kookstand.id === id && Date.now() - kookstand.tijd < 108e5;
  let m = $derived(plek ? S.plan?.maaltijden[plek.d]?.[plek.t] : null), r = $derived.by(() => { const b = K.recepten[id]; return m?.r === id ? { ...b, ingredienten: inhoud(b, m, S.personen) } : b; }), n = $state(verder ? kookstand.n : 0), timers = $state(verder ? kookstand.timers : {}), nu = $state(Date.now());
  let niet = $state([]); // ingrediënten die je niet gebruikte
  let stap = $derived(r.stappen[n]), gebruikt = $derived(Object.fromEntries(Object.entries(r.ingredienten).filter(([i]) => S.voorraad[i] && !niet.includes(i))));
  const tekst = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  // Timers rekenen met de klok, zodat ze juist blijven als je scherm even uit was. Ze lopen door als je naar een andere stap gaat.
  const over = (t) => (t.eind ? Math.max(0, Math.ceil((t.eind - nu) / 1000)) : t.rest);
  function timer(i) {
    nu = Date.now(); geluidKlaar(); const t = timers[i];
    if (!t) timers[i] = { eind: nu + r.stappen[i].timer * 60000 };
    else if (!t.eind) timers[i] = { eind: nu + t.rest * 1000 };
    else if (over(t)) timers[i] = { rest: over(t) }; else delete timers[i];
  }
  let elders = $derived(Object.entries(timers).filter(([i]) => +i !== n)), loopt = $derived(Object.values(timers).some((t) => t.eind && !t.gemeld));
  $effect(() => {
    if (!loopt) return;
    const k = setInterval(() => { nu = Date.now(); for (const t of Object.values(timers)) if (t.eind && !t.gemeld && nu >= t.eind) { t.gemeld = true; alarm(); } }, 250);
    return () => clearInterval(k);
  });
  $effect(() => {
    let slot; const vraag = async () => { try { if (!document.hidden) slot = await navigator.wakeLock?.request('screen'); } catch { /* niet ondersteund */ } };
    vraag(); document.addEventListener('visibilitychange', vraag);
    return () => { document.removeEventListener('visibilitychange', vraag); slot?.release(); };
  });
  let af = false;
  $effect(() => { const s = { id, n, timers: $state.snapshot(timers) }; return () => Object.assign(kookstand, af ? { id: null, n: 0, timers: {} } : { ...s, tijd: Date.now() }); });
  const ga = (x) => { if (x >= 0 && x <= r.stappen.length) n = x; };
  const klaar = (ja) => { af = true; gekookt(r, plek, ja ? $state.snapshot(gebruikt) : null); sluit(); };
  let sx = null, sy;
  const neer = (e) => { sx = e.clientX; sy = e.clientY; };
  const los = (e) => { if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) ga(n + (dx < 0 ? 1 : -1)); };
  const toets = (e) => { if (e.key === 'ArrowRight') ga(n + 1); if (e.key === 'ArrowLeft') ga(n - 1); };
  const wisselNiet = (i) => (niet = niet.includes(i) ? niet.filter((x) => x !== i) : [...niet, i]);
</script>
<svelte:window onkeydown={toets} />
<div class="full cook" role="dialog" aria-modal="true" aria-label="Koken: {r.naam}">
  <div class="row kop"><div class="prog">{#each r.stappen as _, i}<i class:on={i <= n}></i>{/each}</div><button class="ib" onclick={sluit} aria-label="Stop met koken">{@html X}</button></div>
  {#if elders.length}<div class="pad bs">{#each elders as [i, t] (i)}<button class="tpil" class:af={t.eind && !over(t)} onclick={() => ga(+i)}>Stap {+i + 1}: {t.eind && !over(t) ? 'tijd is om' : tekst(over(t)) + (t.eind ? '' : ', pauze')}</button>{/each}</div>{/if}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="pad mid" class:einde={!stap} onpointerdown={neer} onpointerup={los} onpointercancel={() => (sx = null)}>
    {#if stap}
      <p class="stapnr">Stap {n + 1} van {r.stappen.length}</p>
      <p class="big" aria-live="polite">{stap.tekst}</p>
      {#if stap.timer}{@const t = timers[n]}<button class="btn cit tm" class:loopt={t} onclick={() => timer(n)}>{!t ? `Start timer, ${stap.timer} min` : !t.eind ? `${tekst(t.rest)} ga verder` : over(t) ? `${tekst(over(t))} pauzeer` : 'Tijd is om'}</button>{/if}
      <details class="ing"><summary>Wat heb je nodig?</summary><ul>{#each Object.entries(r.ingredienten) as [i, h]}<li><span>{producten[i].naam}</span><b>{hoeveel(i, h)}</b></li>{/each}</ul></details>
    {:else}
      <div class="klaarb"><Foto {r} direct /></div><p class="big">Smakelijk! Ingrediënten van je voorraad aftrekken?</p>
      <p class="stapnr">Iets niet gebruikt? Tik het uit.</p>
      <div class="afl">{#each Object.entries(r.ingredienten) as [i, h]}{#if S.voorraad[i]}<button class="kr laag" role="checkbox" aria-checked={!niet.includes(i)} onclick={() => wisselNiet(i)}><Icoon n={producten[i].icoon} s="width:30px;height:30px" /><span class="grow">{producten[i].naam}</span><b>{hoeveel(i, h)}</b><span class="ck">{@html V}</span></button>{/if}{/each}</div>
    {/if}
  </div>
  <div class="foot">
    {#if stap}
      {#if n}<button class="btn glas" onclick={() => ga(n - 1)}>Vorige</button>{/if}
      <button class="btn {stap.timer && !timers[n] ? 'wit' : 'cit'}" onclick={() => ga(n + 1)}>{n === r.stappen.length - 1 ? 'Klaar' : 'Volgende'}</button>
    {:else}<button class="btn glas" onclick={() => klaar(false)}>Nee</button><button class="btn cit" onclick={() => klaar(true)}>Ja, trek af</button>{/if}
  </div>
</div>
