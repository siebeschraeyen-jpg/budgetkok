<script>
  import Onboarding from './c/Onboarding.svelte';
  import Koken from './c/Koken.svelte';
  import Plan from './c/Plan.svelte';
  import Lijst from './c/Lijst.svelte';
  import Keuken from './c/Keuken.svelte';
  import Icoon from './c/Icoon.svelte';
  import Vel from './c/Vel.svelte';
  import Recept from './c/Recept.svelte';
  import Kook from './c/Kook.svelte';
  import Swipe from './c/Swipe.svelte';
  import Prijs from './c/Prijs.svelte';
  import Prijzen from './c/Prijzen.svelte';
  import Budget from './c/Budget.svelte';
  import Toestellen from './c/Toestellen.svelte';
  import Voorraad from './c/Voorraad.svelte';
  import Winkels from './c/Winkels.svelte';
  import Voorkeur from './c/Voorkeur.svelte';
  import Backup from './c/Backup.svelte';
  import Promos from './c/Promos.svelte';
  import Promo from './c/Promo.svelte';
  import Maand from './c/Maand.svelte';
  import Ticket from './c/Ticket.svelte';
  import { app, vernieuw } from './lib/app.svelte.js';
  import { S, K, ui, plan, sluit, zeg, budgetVoorstel } from './lib/staat.svelte.js';

  if (!S.thema) S.thema = matchMedia('(prefers-color-scheme: dark)').matches ? 'donker' : 'licht';
  const TABS = [['koken', 'wok', 'Koken', Koken], ['plan', 'kalender', 'Plan', Plan], ['lijst', 'lijst', 'Lijst', Lijst], ['keuken', 'koelkast', 'Mijn keuken', Keuken]];
  const VELLEN = { toestellen: ['Toestellen', Toestellen], voorraad: ['Voorraad', Voorraad], winkels: ['Winkels', Winkels], voorkeur: ['Voorkeuren', Voorkeur], niet: ['Lust ik niet', Voorraad], backup: ['Back-up', Backup], promos: ['Promo’s', Promos] };
  const telt = (k) => k in VELLEN || k === 'promo'; // deze vellen kunnen je plan veranderen
  let Tab = $derived(TABS.find((t) => t[0] === ui.tab)[3]), L = $derived(ui.laag);
  let vorm = $state(null), voor = '';
  const eisen = () => JSON.stringify([S.toestellen, S.voorraad, S.winkels, S.maxWinkels, S.maxtijd, S.vegdagen, S.mealprep, S.niet, S.promos]);
  // Bij openen van het budget: voorstel klaarzetten. Bij sluiten van een instelling: plan bijwerken als er iets veranderde.
  let vorig = null;
  $effect(() => {
    const nu = L?.soort ?? null; if (nu === vorig) return;
    const was = vorig; vorig = nu;
    if (nu === 'budget') {
      const b = L.nieuw || !S.plan ? { ...$state.snapshot(S.budget), start: K.vandaag } : $state.snapshot(S.plan);
      vorm = { bedrag: b.bedrag, modus: b.modus, dagen: b.dagen, start: b.start, eten: [...b.eten] };
      // Koos je een maandbudget, dan stellen we voor wat daarvan over is. Aanpassen kan altijd.
      if ((L.nieuw || !S.plan) && budgetVoorstel(vorm.start, vorm.dagen)) Object.assign(vorm, { modus: 'periode', bedrag: null, volgt: true });
    }
    if (telt(nu) && !telt(was)) voor = eisen();
    if (telt(was) && was !== 'backup' && !nu && S.klaar && S.plan && !K.voorbij && voor !== eisen()) plan().then((ok) => ok && zeg('Je plan is bijgewerkt'));
  });
  async function bevestig() {
    const nieuw = !!L.nieuw || !S.plan;
    if (await plan({ nieuw, vorm: $state.snapshot(vorm) })) { ui.tab = 'plan'; sluit(); zeg(nieuw ? 'Je nieuwe plan staat klaar' : 'Plan herberekend, vaste maaltijden staan er nog'); }
  }
  const toets = (e) => { if (e.key === 'Escape') sluit(); };
  $effect(() => { document.querySelector('meta[name=theme-color]').content = S.thema === 'donker' ? '#0F1430' : '#2B4BF2'; });
</script>
<svelte:window onkeydown={toets} />
<div class="stage"><main class="phone" data-m={S.thema === 'donker' ? 'dark' : 'light'}>
  {#if !S.klaar}<Onboarding />
  {:else}
    <div class="vlak" inert={!!L}><Tab />
      <nav class="bar">{#each TABS as [k, ic, n]}<button aria-current={ui.tab === k ? 'page' : undefined} onclick={() => (ui.tab = k)}><span><Icoon n={ic} /></span>{n}</button>{/each}</nav></div>
    {#if L}
      {#if L.soort === 'recept'}<Recept id={L.id} plek={L.plek} />
      {:else if L.soort === 'kook'}{#key L.id}<Kook id={L.id} plek={L.plek} />{/key}
      {:else if L.soort === 'swipe'}<Swipe kaarten={L.kaarten} />
      {:else if L.soort === 'prijs'}<Prijs id={L.id} />
      {:else if L.soort === 'promo'}<Promo promo={L.promo} product={L.product} />
      {:else if L.soort === 'ticket'}<Ticket ticket={L.ticket} winkel={L.winkel} maand={L.maand} />
      {:else if L.soort === 'maand'}<Vel titel="Maandbudget"><div class="pad vol"><Maand begin={L.maand} /></div>{#snippet voet()}<button class="btn" onclick={sluit}>Klaar</button>{/snippet}</Vel>
      {:else if L.soort === 'prijzen'}<Prijzen />
      {:else if L.soort === 'budget' && vorm}
        <Vel titel="Hoeveel wil je uitgeven?" k="bud"><div class="pad"><Budget bind:vorm metStart={!!L.nieuw} /></div>
          {#snippet voet()}<button class="btn" disabled={!(vorm.bedrag > 0) || !vorm.eten.length || ui.bezig} onclick={bevestig}>{ui.bezig ? 'Even rekenen…' : L?.nieuw ? 'Maak nieuw plan' : 'Herbereken mijn plan'}</button>{/snippet}</Vel>
      {:else if VELLEN[L.soort]}
        {@const [titel, C] = VELLEN[L.soort]}
        <Vel {titel}><div class="pad vol"><C modus={L.soort} /></div>{#snippet voet()}<button class="btn" disabled={L?.soort === 'winkels' && !S.winkels.length} onclick={sluit}>Klaar</button>{/snippet}</Vel>
      {/if}
    {/if}
  {/if}
  {#if app.nieuw && S.klaar && !L}<div class="nieuwv"><span>Er is een nieuwe versie</span><button class="btn cit s" onclick={vernieuw}>Vernieuw</button></div>{/if}
  <div class="toast" class:on={ui.toast || (ui.bezig && !L && S.klaar)} role="status">{ui.toast || (ui.bezig ? 'Je plan wordt herberekend' : '')}</div>
</main></div>
