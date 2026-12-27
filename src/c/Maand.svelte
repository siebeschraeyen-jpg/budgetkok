<script>
  import { TERUG, VER } from '../lib/iconen.js';
  import { K, S, ui, eur, eurKort, open, maandOverzicht, maandHistoriek, zetMaandbudget } from '../lib/staat.svelte.js';
  import { maandVan, plusMaand } from '../lib/maand.js';
  import { cijfers, leesBedrag, schrijfBedrag } from '../lib/budget.js';
  import { WKLEUR } from '../lib/teksten.js';
  import { CATS } from '../lib/analyse.js';
  import { toon } from '../lib/datum.js';
  let { begin = null } = $props();
  const nu = maandVan(K.vandaag), naam = (m, o = { month: 'long', year: 'numeric' }) => toon(m + '-01', o);
  // svelte-ignore state_referenced_locally
  let m = $state(begin ?? nu), bewerk = $state(false), tekst = $state('');
  let o = $derived(maandOverzicht(m)), h = $derived(maandHistoriek()), kort = $derived(naam(m, { month: 'long' }));
  let vorige = $derived(S.maanden[plusMaand(m, -1)]?.budget), invoer = $derived(bewerk || o.budget === null);
  const deel = (x) => `${Math.max(0, Math.min(100, (x / (o.budget || 1)) * 100))}%`;
  const ga = (x) => { m = x; bewerk = false; tekst = ''; };
  function bewaar() { const b = leesBedrag(tekst); if (!b) return; zetMaandbudget(m, b); bewerk = false; tekst = ''; }
  const richt = (el) => { if (bewerk) el.focus(); };
</script>
<div class="mnav"><button class="ib" aria-label="Vorige maand" onclick={() => ga(plusMaand(m, -1))}>{@html TERUG}</button><h3 aria-live="polite">{naam(m)}</h3><button class="ib" aria-label="Volgende maand" disabled={m >= plusMaand(nu, 2)} onclick={() => ga(plusMaand(m, 1))}>{@html VER}</button></div>
<div class="mk" class:cit={invoer}>
  {#if invoer}
    <p class="uitleg">Hoeveel wil je uitgeven in {kort}?</p>
    <label class="amt lang"><span>€</span><input style="width:{Math.max(1, tekst.length) * 0.6}em" bind:value={tekst} use:richt oninput={() => (tekst = cijfers(tekst))} onkeydown={(e) => e.key === 'Enter' && bewaar()} inputmode="decimal" maxlength="6" placeholder="0" aria-label="Maandbudget in euro" enterkeyhint="done" /></label>
    {#if vorige && !bewerk}<div class="snel"><button class="chip" onclick={() => (tekst = schrijfBedrag(vorige))}>Zoals vorige maand, {eurKort(vorige)}</button></div>{/if}
    <div class="row knoppen">{#if bewerk}<button class="btn glas" onclick={() => (bewerk = false)}>Annuleer</button>{/if}<button class="btn grow" disabled={!leesBedrag(tekst) || ui.bezig} onclick={bewaar}>Bewaar budget</button></div>
  {:else}
    <div class="bt"><span class="d">{eur(Math.abs(o.over))}</span><span>{o.over < 0 ? 'te veel' : 'over'} van <b>{eurKort(o.budget)}</b><br><button class="bew" disabled={ui.bezig} onclick={() => { tekst = schrijfBedrag(o.budget); bewerk = true; }}>Aanpassen</button></span></div>
    <span class="meter" class:over={o.over < 0}><i style="width:{deel(o.uitgegeven)}"></i><i class="g" style="width:{deel(o.gepland)}"></i></span>
    {#if o.dagen}<p class="sm">{o.over > 0 ? `Nog ${o.dagen} ${o.dagen > 1 ? 'dagen' : 'dag'}, dat is ${eur(o.perDag)} per dag` : `Nog ${o.dagen} ${o.dagen > 1 ? 'dagen' : 'dag'} te gaan`}</p>{/if}
  {/if}
</div>
<dl class="tel">
  <div><dt><i class="vl"></i>Betaald</dt><dd>{eur(o.uitgegeven)}</dd></div>
  {#if o.dagen}<div><dt><i class="vl g"></i>Nog gepland, geschat</dt><dd>{eur(o.gepland)}</dd></div>
    {#if o.budget !== null}<div><dt>{o.vrij < 0 ? 'Tekort na je menu' : 'Vrij na je menu'}</dt><dd class:rood={o.vrij < 0}>{eur(Math.abs(o.vrij))}</dd></div>{/if}{/if}
</dl>
<h2 class="tus">Aankopen</h2>
{#if o.tickets.length}<div class="grp">{#each o.tickets as t (t.id)}<button class="kr laag" onclick={() => open('ticket', { ticket: $state.snapshot(t), maand: m })}><i class="stip" style="background:{WKLEUR[t.winkel] ?? 'var(--icb)'}"></i><span class="grow"><b>{t.winkel}</b><br><span class="mut sm">{toon(t.datum, { weekday: 'short', day: 'numeric', month: 'short' })}{t.cat ? `, ${CATS[t.cat].toLowerCase()}` : ''}{t.bon ? ', met foto' : ''}{t.geschat ? ', geschat: tik voor het echte bedrag' : t.geraamd ? `, gepland ${eur(t.geraamd)}` : ''}</span></span><b>{eur(t.bedrag)}</b></button>{/each}</div>
{:else}<p class="mut">{m > nu ? 'Deze maand moet nog beginnen.' : `Nog geen aankopen in ${kort}.`}</p>{/if}
{#if m <= nu}<button class="btn lijn breed mt" onclick={() => open('ticket', { maand: m })}>Aankoop ingeven</button>{/if}
{#if h.lijst.length}
  <h2 class="tus">Vorige maanden</h2>
  {#if h.gemiddeld !== null}<p class="gem">Gemiddeld gaf je <b>{eur(h.gemiddeld)}</b> per maand uit{h.aantal > 1 ? `, over ${h.aantal} maanden` : ''}.</p>{/if}
  <div class="grp">{#each h.lijst as x (x.maand)}<button class="kr laag hist" onclick={(e) => { const v = e.currentTarget.closest('.scr'); ga(x.maand); if (v) v.scrollTop = 0; }}><span class="grow"><b>{naam(x.maand)}</b><br><span class="mut sm">{x.budget === null ? 'geen budget gekozen' : `budget ${eurKort(x.budget)}`}</span></span><span class="rt"><b>{eur(x.uitgegeven)}</b>{#if x.budget !== null}<br><span class="sm" class:rood={x.uitgegeven > x.budget} class:mut={x.uitgegeven <= x.budget}>{eur(Math.abs(x.budget - x.uitgegeven))} {x.uitgegeven > x.budget ? 'te veel' : 'over'}</span>{/if}</span></button>{/each}</div>
{/if}
