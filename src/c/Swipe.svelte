<script>
  import Poster from './Poster.svelte';
  import { veld } from '../lib/bord.js';
  import { X } from '../lib/iconen.js';
  import { S, K, ui, sluit, open, inPlan } from '../lib/staat.svelte.js';
  let { kaarten } = $props();
  let nr = $state(0), x = $state(0), y = $state(0), sleept = $state(false), weg = $state(''), stapel = $state.raw([]), gekozen = $derived(stapel.filter(Boolean).length);
  let a = $derived(kaarten[nr]), b = $derived(kaarten[nr + 1]), sx, sy, st;
  const richting = () => (y < -90 && Math.abs(x) < 80 ? 'kook' : x > 90 ? 'plan' : x < -90 ? 'nee' : '');
  const WEG = { nee: 'translateX(-130%) rotate(-18deg)', plan: 'translateX(130%) rotate(18deg)', kook: 'translateY(-120%)' };
  const TEKST = { nee: 'Nee', plan: 'In mijn plan', kook: 'Nu koken' };
  let w = $derived(richting() || weg), kracht = $derived(weg ? 1 : Math.min(1, Math.max(Math.abs(x), -y) / 90));
  let hint = $derived(w || (y < -30 && Math.abs(x) < -y ? 'kook' : x > 30 ? 'plan' : x < -30 ? 'nee' : ''));
  let stijl = $derived(weg ? WEG[weg] : `translate(${x}px,${y}px) rotate(${x / 18}deg)`);
  const neer = (e) => { if (weg) return; sleept = true; sx = e.clientX; sy = e.clientY; st = e.timeStamp; e.currentTarget.setPointerCapture(e.pointerId); };
  const beweeg = (e) => { if (sleept) { x = e.clientX - sx; y = Math.min(20, e.clientY - sy); } };
  const los = (e) => { if (!sleept) return; sleept = false; const snel = Math.max(Math.abs(x), -y) / (e.timeStamp - st || 1) > 0.5 && Math.max(Math.abs(x), -y) > 40; const r = richting() || (snel ? hint : ''); if (r && e.type === 'pointerup') doe(r); else x = y = 0; };
  function doe(r) {
    if (weg || !a) return; weg = r; const k = a;
    setTimeout(() => { weg = ''; x = y = 0; nr++; stapel = [...stapel, r === 'plan' ? inPlan(k.recept) : null]; if (r === 'kook') open('kook', { id: k.recept.id }); }, 190);
  }
  // Zet de vorige kaart terug en haal ze weer uit je plan als je ze koos.
  function terug() { if (weg || !nr || ui.bezig) return; stapel.at(-1)?.(); stapel = stapel.slice(0, -1); nr--; ui.toast = ''; }
  const toets = (e) => { const r = { ArrowLeft: 'nee', ArrowRight: 'plan', ArrowUp: 'kook' }[e.key]; if (r) { e.preventDefault(); doe(r); } };
</script>
<svelte:window onkeydown={toets} />
<div class="full swipe" role="dialog" aria-modal="true" aria-label="Swipe door recepten">
  <div class="top mid"><div class="grow"><h2>Zin in?</h2>{#if a}<p class="mut sm">{nr + 1} van {kaarten.length}{gekozen ? `, ${gekozen} gekozen` : ''}</p>{/if}</div>{#if nr}<button class="btn s ghost" disabled={ui.bezig} onclick={terug}>Vorige kaart</button>{/if}<button class="ib x0" onclick={sluit} aria-label="Sluiten">{@html X}</button></div>
  <div class="deck">
    {#if a}
      {#if b}<div class="poster achter" style={veld(b.recept)}><Poster x={b} /></div>{/if}
      {#key a.recept.id}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="poster" class:go={!sleept} style="{veld(a.recept)};transform:{stijl}" onpointerdown={neer} onpointermove={beweeg} onpointerup={los} onpointercancel={los}>
          <Poster x={a} /><span class="stamp {hint}" style="opacity:{hint ? kracht : 0}">{TEKST[hint] ?? ''}</span>
        </div>
      {/key}
    {:else}
      <div class="op"><h1>Dat waren ze allemaal</h1><p class="mut">{!gekozen ? 'Je koos deze keer niets. Met andere filters krijg je andere kaarten.' : S.plan && !K.voorbij ? 'Wat je koos, staat vast in je plan.' : 'Wat je koos, komt in je volgende plan.'}</p><button class="btn" onclick={() => { ui.tab = 'plan'; sluit(); }}>Bekijk mijn plan</button></div>
    {/if}
  </div>
  {#if a}<div class="sb"><button class="btn ghost" onclick={() => doe('nee')}>Nee</button><button class="btn cit" onclick={() => doe('kook')}>Nu koken</button><button class="btn" onclick={() => doe('plan')}>In mijn plan</button></div>{/if}
</div>
