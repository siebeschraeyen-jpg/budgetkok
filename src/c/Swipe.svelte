<script>
  import Poster from './Poster.svelte';
  import { veld } from '../lib/bord.js';
  import { X } from '../lib/iconen.js';
  import { ui, sluit, open, inPlan } from '../lib/staat.svelte.js';
  let { kaarten } = $props();
  let nr = $state(0), x = $state(0), y = $state(0), sleept = $state(false), weg = $state('');
  let a = $derived(kaarten[nr]), b = $derived(kaarten[nr + 1]), sx, sy;
  const richting = () => (y < -90 && Math.abs(x) < 80 ? 'kook' : x > 90 ? 'plan' : x < -90 ? 'nee' : '');
  const WEG = { nee: 'translateX(-130%) rotate(-18deg)', plan: 'translateX(130%) rotate(18deg)', kook: 'translateY(-120%)' };
  const TEKST = { nee: 'Nee', plan: 'In mijn plan', kook: 'Nu koken' };
  let w = $derived(richting());
  let stijl = $derived(weg ? WEG[weg] : `translate(${x}px,${y}px) rotate(${x / 18}deg)`);
  const neer = (e) => { if (weg) return; sleept = true; sx = e.clientX; sy = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); };
  const beweeg = (e) => { if (sleept) { x = e.clientX - sx; y = Math.min(20, e.clientY - sy); } };
  const los = (e) => { if (!sleept) return; sleept = false; const r = richting(); if (r && e.type === 'pointerup') doe(r); else x = y = 0; };
  function doe(r) {
    if (weg || !a) return; weg = r; const k = a;
    setTimeout(() => { weg = ''; x = y = 0; nr++; if (r === 'plan') inPlan(k.recept); if (r === 'kook') open('kook', { id: k.recept.id }); }, 190);
  }
  const toets = (e) => { const r = { ArrowLeft: 'nee', ArrowRight: 'plan', ArrowUp: 'kook' }[e.key]; if (r) { e.preventDefault(); doe(r); } };
</script>
<svelte:window onkeydown={toets} />
<div class="full swipe" role="dialog" aria-modal="true" aria-label="Swipe door recepten">
  <div class="top mid"><h2>Zin in?</h2><button class="ib x0" onclick={sluit} aria-label="Sluiten">{@html X}</button></div>
  <div class="deck">
    {#if a}
      {#if b}<div class="poster achter" style={veld(b.recept)}><Poster x={b} /></div>{/if}
      {#key a.recept.id}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="poster" class:go={!sleept} style="{veld(a.recept)};transform:{stijl}" onpointerdown={neer} onpointermove={beweeg} onpointerup={los} onpointercancel={los}>
          <Poster x={a} /><span class="stamp" style="opacity:{w ? 1 : 0}">{TEKST[w] ?? ''}</span>
        </div>
      {/key}
    {:else}
      <div class="op"><h1>Dat waren ze allemaal</h1><p class="mut">Wat je koos, staat vast in je plan.</p><button class="btn" onclick={() => { ui.tab = 'plan'; sluit(); }}>Bekijk mijn plan</button></div>
    {/if}
  </div>
  {#if a}<div class="sb"><button class="btn ghost" onclick={() => doe('nee')}>Nee</button><button class="btn cit" onclick={() => doe('kook')}>Nu koken</button><button class="btn" onclick={() => doe('plan')}>In mijn plan</button></div>{/if}
</div>
