<script>
  import { bord, veld } from '../lib/bord.js';
  import { S, K, ui, recepten, producten, eur, eurKort, open, plan, wissel, naarDag, zeg } from '../lib/staat.svelte.js';
  import { maaltijdKost } from '../lib/planner.js';
  import { MAAL } from '../lib/teksten.js';
  import { plusDagen, toon } from '../lib/datum.js';
  let p = $derived(S.plan), dag = $derived(p?.maaltijden[ui.dag] ?? {}), over = $derived(K.totaal > K.budget + 0.001);
  let aantal = $derived(p ? p.maaltijden.reduce((s, d) => s + Object.keys(d).length, 0) || 1 : 1);
  let goedkoopst = $derived(p ? Math.max(0, K.totaal - K.budget) : 0);
  const datum = (d, o) => toon(plusDagen(p.start, d), o);
  let wortel = $state(), strook = $state(), sleep = $state(null), bewogen = false;
  const neer = (e, t) => { bewogen = false; e.currentTarget.setPointerCapture(e.pointerId); const r = wortel.getBoundingClientRect(); sleep = { t, van: ui.dag, doel: null, x: e.clientX - r.left, y: e.clientY - r.top }; };
  function beweeg(e) {
    if (!sleep) return; bewogen = true; const r = wortel.getBoundingClientRect(); sleep.x = e.clientX - r.left; sleep.y = e.clientY - r.top;
    if (sleep.x > r.width - 44) strook.scrollLeft += 12; if (sleep.x < 44) strook.scrollLeft -= 12;
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-dag]'); sleep.doel = el ? +el.dataset.dag : null;
  }
  function los() { if (!sleep) return; const s = sleep; sleep = null; if (!bewogen) return; if (s.doel === null) zeg('Sleep naar een dag bovenaan'); else if (s.doel !== s.van && !naarDag(s.van, s.doel, s.t)) zeg('Die dag is al voorbij of gekookt'); }
  const inBeeld = (el, aan) => { const f = (x) => x && el.scrollIntoView({ block: 'nearest', inline: 'center' }); f(aan); return { update: f }; };
</script>
<div class="scr" bind:this={wortel}>
  {#if !p}
    <div class="top"><h1>Mijn plan</h1></div><div class="pad leeg"><h2>Nog geen plan</h2><p class="mut">{S.wacht.length ? `${S.wacht.length} gekozen ${S.wacht.length > 1 ? 'maaltijden komen' : 'maaltijd komt'} er meteen in.` : 'Kies een bedrag en een aantal dagen, de app doet de rest.'}</p><button class="btn" onclick={() => open('budget', { nieuw: true })}>Maak een plan</button></div>
  {:else}
    <div class="ph">
      <button class="bb" onclick={() => open('budget')} aria-label="Budget aanpassen, nu {eur(K.budget)}">
        <span class="bt"><span class="d">{eur(K.totaal)}</span><span>van <b>{eurKort(K.budget)}</b><br><u>Budget aanpassen</u></span></span>
        <span class="meter" class:over><i style="width:{Math.min(100, (K.totaal / (K.budget || 1)) * 100)}%"></i></span>
      </button>
      <p class="sm">{eur(K.totaal / p.dagen)} per dag, {eur(K.totaal / aantal)} per maaltijd</p>
      <p class="sm win">{p.bespaard > 0.005 ? `${eur(p.bespaard)} bespaard met je eigen voorraad` : p.promoWinst > 0.005 ? '' : 'Alles wordt nieuw gekocht'}</p>
      {#if p.promoWinst > 0.005}<p class="sm win">{eur(p.promoWinst)} bespaard met promo’s</p>
      {:else if S.promos.some((x) => x.van <= K.vandaag && x.tot >= K.vandaag)}<p class="sm">Geen promo gebruikt: zonder komt je plan beter uit</p>{/if}
    </div>
    <div class="hs days" bind:this={strook}>
      {#each p.maaltijden as _, i}<button class="day" class:oud={i < K.vanaf} class:doel={sleep?.doel === i} data-dag={i} aria-pressed={ui.dag === i} use:inBeeld={ui.dag === i} onclick={() => (ui.dag = i)}>{datum(i, { weekday: 'short' })}<b>{datum(i, { day: 'numeric' })}</b></button>{/each}
    </div>
    <div class="stack mt">
      {#if K.voorbij}<div class="warn"><h3>Dit plan is voorbij</h3><p class="sm">Maak een nieuw plan met wat je nu nog in huis hebt.</p><button class="btn s" onclick={() => open('budget', { nieuw: true })}>Nieuw plan</button></div>
      {:else if over}<div class="warn"><h3>Je komt {eur(goedkoopst)} tekort</h3><p class="sm">Met deze toestellen, winkels, prijzen en vaste maaltijden kost je plan {eur(K.totaal)}. Dit helpt:</p>
        <div class="bs"><button class="btn s ghost" disabled={ui.bezig} onclick={() => plan()}>Zoek een goedkoper plan</button><button class="btn s ghost" onclick={() => open('budget')}>Minder maaltijden of meer budget</button>{#if !S.mealprep}<button class="btn s ghost" onclick={() => open('voorkeur')}>Meal-prep aanzetten</button>{/if}<button class="btn s ghost" onclick={() => open('winkels')}>Andere winkels</button></div></div>{/if}
      {#each p.eten as t (t)}
        {@const m = dag[t]}
        {#if !m}<div class="warn"><h3>Geen {MAAL[t].toLowerCase()} gevonden</h3><p class="sm">Duid meer toestellen of een langere kooktijd aan in Mijn keuken.</p></div>
        {:else}
          {@const r = recepten[m.r]}{@const vast = ui.dag < K.vanaf || m.klaar}{@const kost = maaltijdKost(r, K.som.eenheidskost)}
          <article class="meal" class:gedaan={vast} class:sleept={sleep?.t === t}>
            <button class="hd" style={veld(r)} onclick={() => open('recept', { id: r.id, plek: { d: ui.dag, t } })}>{@html bord(r, producten)}<span>{MAAL[t]}, {r.minuten} min</span><h3>{r.naam}</h3></button>
            <div class="ft">
              {#if !vast}<button class="greep" aria-label="Sleep {r.naam} naar een andere dag" onpointerdown={(e) => neer(e, t)} onpointermove={beweeg} onpointerup={los} onpointercancel={() => (sleep = null)} onclick={() => !bewogen && open('recept', { id: r.id, plek: { d: ui.dag, t } })}><i></i><i></i><i></i><i></i><i></i><i></i></button>{/if}
              <span class="p">{m.klaar ? 'Gekookt' : vast ? 'Voorbij' : kost > 0.004 ? eur(kost) : 'In huis'}</span>
              {#if !vast}<button class="btn s ghost lock" aria-pressed={!!m.vast} onclick={() => { m.vast = !m.vast; zeg(m.vast ? 'Blijft staan als je herberekent' : 'Mag weer wisselen'); }}>Vast</button>
              <button class="btn s ghost" onclick={() => wissel(ui.dag, t)}>Wissel</button>{/if}
            </div>
          </article>
        {/if}
      {/each}
      {#if !K.voorbij}<button class="btn ghost" onclick={() => open('promos')}>Promo’s ingeven</button><button class="btn ghost" onclick={() => open('budget', { nieuw: true })}>Nieuw plan</button>{/if}
    </div>
    <div class="ruimte"></div>
  {/if}
</div>
{#if sleep}<div class="spook" style="transform:translate({sleep.x - 80}px,{sleep.y - 70}px)">{recepten[dag[sleep.t].r].naam}</div>{/if}
