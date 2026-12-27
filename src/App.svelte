<script>
  import Installeer from './c/Installeer.svelte';
  import Start from './c/Start.svelte';
  import Overzicht from './c/Overzicht.svelte';
  import Plan from './c/Plan.svelte';
  import Recepten from './c/Recepten.svelte';
  import Lijst from './c/Lijst.svelte';
  import Supermarkten from './c/Supermarkten.svelte';
  import Voorraadkast from './c/Voorraadkast.svelte';
  import Uitgaven from './c/Uitgaven.svelte';
  import Analyse from './c/Analyse.svelte';
  import Instellingen from './c/Instellingen.svelte';
  import Vel from './c/Vel.svelte';
  import Recept from './c/Recept.svelte';
  import Editor from './c/Editor.svelte';
  import Kook from './c/Kook.svelte';
  import Swipe from './c/Swipe.svelte';
  import Product from './c/Product.svelte';
  import NieuwProduct from './c/NieuwProduct.svelte';
  import Prijzen from './c/Prijzen.svelte';
  import Budget from './c/Budget.svelte';
  import Toestellen from './c/Toestellen.svelte';
  import Voorraad from './c/Voorraad.svelte';
  import Winkels from './c/Winkels.svelte';
  import Voorkeur from './c/Voorkeur.svelte';
  import Allergie from './c/Allergie.svelte';
  import Backup from './c/Backup.svelte';
  import Keuze from './c/Keuze.svelte';
  import Maaltijd from './c/Maaltijd.svelte';
  import Besparen from './c/Besparen.svelte';
  import InHuis from './c/InHuis.svelte';
  import Logboek from './c/Logboek.svelte';
  import Privacy from './c/Privacy.svelte';
  import Wie from './c/Wie.svelte';
  import Fotos from './c/Fotos.svelte';
  import Ticket from './c/Ticket.svelte';
  import Winkelmodus from './c/Winkelmodus.svelte';
  import { LOGO, N } from './lib/iconen.js';
  import { app, vernieuw } from './lib/app.svelte.js';
  import { S, K, ui, plan, sluit, open, zeg, naar } from './lib/staat.svelte.js';

  if (!S.thema) S.thema = matchMedia('(prefers-color-scheme: dark)').matches ? 'donker' : 'licht';
  // [sleutel, naam, scherm, staat onderaan op gsm]
  const TABS = [['overzicht', 'Overzicht', Overzicht, 1], ['plan', 'Weekmenu', Plan, 1], ['recepten', 'Recepten', Recepten, 1], ['lijst', 'Boodschappen', Lijst, 1], ['winkels', 'Winkels', Supermarkten], ['voorraad', 'Voorraad', Voorraadkast], ['budget', 'Budget', Uitgaven], ['analyse', 'Analyse', Analyse], ['instellingen', 'Instellingen', Instellingen]];
  const VELLEN = { toestellen: ['Toestellen', Toestellen], voorraad: ['Wat heb je in huis?', Voorraad], winkels: ['Mijn winkels', Winkels], voorkeur: ['Voorkeuren', Voorkeur], allergie: ['Allergieën', Allergie], niet: ['Lust ik niet', Voorraad], backup: ['Back-up', Backup], fotos: ['Foto’s en bronnen', Fotos], log: ['Logboek van je voorraad', Logboek], privacy: ['Privacy', Privacy] };
  const telt = (k) => ['toestellen', 'voorraad', 'winkels', 'voorkeur', 'allergie', 'niet'].includes(k); // deze vellen kunnen je plan veranderen
  let tab = $derived(TABS.find((t) => t[0] === S.tab) ?? TABS[0]), Tab = $derived(tab[2]), L = $derived(ui.laag);
  let vorm = $state(null), voor = '';
  const eisen = () => JSON.stringify([S.toestellen, S.voorraad, S.winkels, S.maxWinkels, S.maxtijd, S.vegdagen, S.mealprep, S.niet, S.dieet, S.allergie, S.strategie]);
  // Bij openen van het budget: huidige waarden klaarzetten. Bij sluiten van een instelling: plan bijwerken als er iets veranderde.
  let vorig = null;
  $effect(() => {
    const nu = L?.soort ?? null; if (nu === vorig) return;
    const was = vorig; vorig = nu;
    if (nu === 'budget') {
      const b = $state.snapshot(S.plan);
      vorm = { bedrag: b.bedrag, modus: b.modus, dagen: b.dagen, start: b.start, eten: [...b.eten], personen: S.personen };
    }
    if (telt(nu) && !telt(was)) voor = eisen();
    if (telt(was) && !nu && S.klaar && S.plan && !K.voorbij && voor !== eisen()) plan().then((ok) => ok && zeg('Je menu is bijgewerkt'));
  });
  async function bevestig() {
    if (await plan({ vorm: $state.snapshot(vorm) })) { S.tab = 'plan'; sluit(); zeg('Menu aangepast, wat je vastzette staat er nog'); }
  }
  const toets = (e) => { if (e.key === 'Escape') { sluit(); } };
  $effect(() => { document.querySelector('meta[name=theme-color]').content = S.thema === 'donker' ? '#121A17' : '#ffffff'; });
  $effect(() => { document.title = S.klaar ? `${tab[1]} | SmartPlate` : 'SmartPlate'; });
</script>
<svelte:window onkeydown={toets} />
<div class="stage"><main class="phone" data-m={S.thema === 'donker' ? 'dark' : 'light'}>
  {#if app.pagina}<Installeer />
  {:else if !S.klaar}<Start />
  {:else}
    <div class="vlak" inert={!!L}>{#key S.tab}<Tab />{/key}
      <nav class="bar" aria-label="Hoofdmenu"><span class="logo">{@html LOGO}<b>SmartPlate</b></span>
        {#each TABS as [k, n, , gsm]}<button class:op-pc={!gsm} aria-current={tab[0] === k ? 'page' : undefined} onclick={() => naar(k)}>{@html N[k]}<span>{n}</span></button>{/each}
        <button class="op-gsm" aria-current={!tab[3] ? 'page' : undefined} aria-haspopup="dialog" onclick={() => open('meer')}>{@html N.meer}<span>Meer</span></button></nav></div>
    {#if L}
      {#if L.soort === 'meer'}<Vel titel="Meer"><div class="pad meer">{#each TABS.filter((t) => !t[3]) as [k, n]}<button aria-current={tab[0] === k ? 'page' : undefined} onclick={() => { naar(k); sluit(); }}>{@html N[k]}{n}</button>{/each}<div class="ruimte"></div></div></Vel>
      {:else if L.soort === 'recept'}{#key L.id}<Recept id={L.id} plek={L.plek} />{/key}
      {:else if L.soort === 'editor'}<Editor id={L.id} van={L.van} />
      {:else if L.soort === 'maaltijd'}<Maaltijd d={L.d} t={L.t} />
      {:else if L.soort === 'kook'}{#key L.id}<Kook id={L.id} plek={L.plek} />{/key}
      {:else if L.soort === 'swipe'}<Swipe kaarten={L.kaarten} />
      {:else if L.soort === 'winkelen'}<Winkelmodus />
      {:else if L.soort === 'product'}{#key L.id}<Product id={L.id} lijst={L.lijst} />{/key}
      {:else if L.soort === 'nieuwproduct'}<NieuwProduct id={L.id} scan={L.scan} />
      {:else if L.soort === 'inhuis'}<InHuis id={L.id} />
      {:else if L.soort === 'start'}<Start />
      {:else if L.soort === 'keuze'}<Keuze d={L.d} t={L.t} />
      {:else if L.soort === 'besparen'}<Besparen />
      {:else if L.soort === 'ticket'}<Ticket ticket={L.ticket} winkel={L.winkel} maand={L.maand} />
      {:else if L.soort === 'prijzen'}<Prijzen />
      {:else if L.soort === 'budget' && vorm}
        <Vel titel="Pas je menu aan"><div class="pad"><Budget bind:vorm nieuw={false} /><div class="mt2"><Wie bind:vorm metStart={false} /></div><div class="ruimte"></div></div>
          {#snippet voet()}<button class="btn" disabled={!(vorm.bedrag > 0) || !vorm.eten.length || ui.bezig} onclick={bevestig}>{ui.bezig ? 'Even rekenen…' : 'Pas mijn menu aan'}</button>{/snippet}</Vel>
      {:else if VELLEN[L.soort]}
        {@const [titel, C] = VELLEN[L.soort]}
        <Vel {titel}><div class="pad vol"><C modus={L.soort} /></div>{#snippet voet()}<button class="btn" disabled={L?.soort === 'winkels' && !S.winkels.length} onclick={sluit}>Klaar</button>{/snippet}</Vel>
      {/if}
    {/if}
  {/if}
  {#if app.nieuw && !L && !app.pagina}<div class="nieuwv"><span>Er is een nieuwe versie</span><button class="btn cit s" onclick={vernieuw}>Vernieuw</button></div>{/if}
  <div class="toast" class:hoog={!!L} class:on={ui.toast || (ui.bezig && !L && S.klaar)} role="status"><span>{ui.toast || (ui.bezig ? 'Je menu wordt aangepast' : '')}</span>{#if ui.actie}<button onclick={ui.actie.doe}>{ui.actie.tekst}</button>{/if}</div>
</main></div>
