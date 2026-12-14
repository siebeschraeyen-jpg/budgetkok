<script>
  // Eén kasticket ingeven of aanpassen. `maand` = teruggaan naar dat maandoverzicht, anders sluiten.
  import Vel from './Vel.svelte';
  import { S, K, factoren, eur, open, sluit, zeg, losVoor, bewaarTicket, wisTicket } from '../lib/staat.svelte.js';
  import { cijfers, leesBedrag, schrijfBedrag } from '../lib/budget.js';
  import { maandVan, laatsteDag } from '../lib/maand.js';
  import { WKLEUR } from '../lib/teksten.js';
  import { plusDagen, toon } from '../lib/datum.js';
  let { ticket = null, winkel: begin = null, maand = null } = $props();
  // svelte-ignore state_referenced_locally
  const oud = ticket, terugNaar = maand, eigen = S.winkels.length ? [...S.winkels] : Object.keys(factoren);
  const winkels = oud && !eigen.includes(oud.winkel) ? [oud.winkel, ...eigen] : eigen;
  // Winkelde je gisteren en vul je nu pas in? Dan staat de dag waarop je afvinkte al klaar.
  const laatst = (w) => losVoor(w).map((g) => g.dag ?? K.vandaag).sort().at(-1);
  const voorbij = terugNaar && terugNaar < maandVan(K.vandaag), eerste = voorbij ? laatsteDag(terugNaar) : K.vandaag;
  // svelte-ignore state_referenced_locally
  let winkel = $state(oud?.winkel ?? begin ?? winkels.find((w) => losVoor(w).length) ?? winkels[0]);
  let tekst = $state(schrijfBedrag(oud?.bedrag)), datum = $state(oud?.datum ?? (voorbij ? eerste : laatst(winkel) ?? eerste)), zelf = false;
  const dagen = Array.from({ length: voorbij ? +eerste.slice(8) : 14 }, (_, i) => plusDagen(eerste, -i));
  for (const d of [datum]) if (!dagen.includes(d)) { dagen.push(d); dagen.sort().reverse(); }
  let geraamd = $derived(oud && oud.winkel === winkel ? (oud.geraamd ?? 0) : losVoor(winkel, datum).reduce((s, g) => s + g.kost, 0));
  let bedrag = $derived(leesBedrag(tekst)), verschil = $derived(bedrag && geraamd ? bedrag - geraamd : 0);
  const naam = (d) => (d === K.vandaag ? 'Vandaag' : d === plusDagen(K.vandaag, -1) ? 'Gisteren' : toon(d, { weekday: 'short', day: 'numeric', month: 'short' }));
  function kies(w) { winkel = w; if (!oud && !zelf && !voorbij) datum = laatst(w) ?? eerste; }
  const terug = () => (terugNaar ? open('maand', { maand: terugNaar }) : sluit());
  function bewaar() { bewaarTicket({ id: oud?.id, datum, winkel, bedrag }); terug(); zeg(oud ? 'Kasticket aangepast' : 'Kasticket bewaard'); }
  const inBeeld = (el, aan) => { const f = (x) => x && el.scrollIntoView({ block: 'nearest', inline: 'center' }); f(aan); return { update: f }; };
</script>
<Vel titel={oud ? 'Kasticket aanpassen' : 'Kasticket ingeven'} k="bud">
  <div class="pad tk">
    <label class="amt lang"><span>€</span><input style="width:{Math.max(1, tekst.length) * 0.6}em" bind:value={tekst} oninput={() => (tekst = cijfers(tekst))} inputmode="decimal" maxlength="6" placeholder="0" aria-label="Bedrag op je kasticket in euro" enterkeyhint="done" /></label>
    <p class="uitleg">{!bedrag ? 'Vul het totaal van je ticket in' : !geraamd ? 'Telt mee in je maandbudget' : Math.abs(verschil) < 0.005 ? 'Precies zoals gepland' : `${eur(Math.abs(verschil))} ${verschil > 0 ? 'meer' : 'minder'} dan gepland`}</p>
    {#if geraamd}<div class="snel"><button class="chip" onclick={() => (tekst = schrijfBedrag(Math.round(geraamd * 100) / 100))}>Zoals in je lijst, {eur(geraamd)}</button></div>{/if}
    <h3>Winkel</h3>
    <div class="hs uit">{#each winkels as w}<button class="chip" aria-pressed={winkel === w} use:inBeeld={winkel === w} onclick={() => kies(w)}><i class="stip" style="background:{WKLEUR[w]}"></i>{w}</button>{/each}</div>
    <h3>Wanneer</h3>
    <div class="hs uit">{#each dagen as d}<button class="chip" aria-pressed={datum === d} use:inBeeld={datum === d} onclick={() => { datum = d; zelf = true; }}>{naam(d)}</button>{/each}</div>
    {#if oud}<button class="btn glas breed" onclick={() => { wisTicket(oud.id); terug(); zeg('Kasticket verwijderd'); }}>Verwijder dit kasticket</button>{/if}
  </div>
  {#snippet voet()}{#if terugNaar}<button class="btn glas" onclick={terug}>Terug</button>{/if}<button class="btn" disabled={!bedrag} onclick={bewaar}>Bewaar kasticket</button>{/snippet}
</Vel>
