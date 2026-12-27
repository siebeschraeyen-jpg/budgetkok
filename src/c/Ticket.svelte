<script>
  // Eén kasticket ingeven of aanpassen. `maand` = de maand die je bekeek.
  import Vel from './Vel.svelte';
  import { ELDERS } from '../lib/backup.js';
  import { CATS } from '../lib/analyse.js';
  import { leesBon, bewaarBon, wisBon } from '../lib/opslag.js';
  import { verklein } from '../lib/foto.js';
  import { CAMERA } from '../lib/iconen.js';
  import { S, K, factoren, eur, sluit, zeg, losVoor, bewaarTicket, wisTicket, ticketId } from '../lib/staat.svelte.js';
  import { cijfers, leesBedrag, schrijfBedrag } from '../lib/budget.js';
  import { maandVan, laatsteDag } from '../lib/maand.js';
  import { WKLEUR } from '../lib/teksten.js';
  import { plusDagen, toon } from '../lib/datum.js';
  let { ticket = null, winkel: begin = null, maand = null } = $props();
  // svelte-ignore state_referenced_locally
  const oud = ticket, terugNaar = maand, eigen = S.winkels.length ? [...S.winkels] : Object.keys(factoren);
  const winkels = [...new Set([...(oud ? [oud.winkel] : []), ...eigen, ELDERS])];
  // Winkelde je gisteren en vul je nu pas in? Dan staat de dag waarop je afvinkte al klaar.
  const laatst = (w) => losVoor(w).map((g) => g.dag ?? K.vandaag).sort().at(-1);
  const voorbij = terugNaar && terugNaar < maandVan(K.vandaag), eerste = voorbij ? laatsteDag(terugNaar) : K.vandaag;
  // svelte-ignore state_referenced_locally
  let winkel = $state(oud?.winkel ?? begin ?? winkels.find((w) => losVoor(w).length) ?? winkels[0]);
  let tekst = $state(schrijfBedrag(oud?.bedrag)), datum = $state(oud?.datum ?? (voorbij ? eerste : laatst(winkel) ?? eerste)), zelf = false;
  const dagen = Array.from({ length: voorbij ? +eerste.slice(8) : 14 }, (_, i) => plusDagen(eerste, -i));
  for (const d of [datum]) if (!dagen.includes(d)) { dagen.push(d); dagen.sort().reverse(); }
  let geraamd = $derived(cat !== 'boodschappen' ? 0 : oud && oud.winkel === winkel ? (oud.geraamd ?? 0) : losVoor(winkel, datum).reduce((s, g) => s + g.kost, 0));
  let bedrag = $derived(leesBedrag(tekst)), verschil = $derived(bedrag && geraamd ? bedrag - geraamd : 0);
  const naam = (d) => (d === K.vandaag ? 'Vandaag' : d === plusDagen(K.vandaag, -1) ? 'Gisteren' : toon(d, { weekday: 'short', day: 'numeric', month: 'short' }));
  function kies(w) { winkel = w; if (!oud && !zelf && !voorbij) datum = laatst(w) ?? eerste; }
  let cat = $state(oud?.cat ?? 'boodschappen'), nota = $state(oud?.nota ?? ''), bon = $state(null), nieuw = $state(false), fout = $state(''), url = $derived(bon ? URL.createObjectURL(bon) : null);
  if (oud?.bon) leesBon(oud.id).then((b) => { if (!nieuw) bon = b ?? null; }).catch(() => {});
  async function foto(e) { const f = e.currentTarget.files[0]; e.currentTarget.value = ''; if (!f) return; fout = ''; try { bon = await verklein(f); nieuw = true; } catch (x) { fout = x.message; } }
  async function bewaar() {
    const id = oud?.id ?? ticketId(); let met = !!bon;
    try { if (nieuw && bon) await bewaarBon(id, bon); else if (oud?.bon && !bon) await wisBon(id); } catch { met = !!oud?.bon; fout = 'De foto kon niet bewaard worden. Misschien is je toestel vol.'; if (nieuw && bon) return; }
    bewaarTicket({ id, datum, winkel, bedrag, cat, bon: met, nota: nota.trim() }); sluit(); zeg(oud ? 'Aankoop aangepast' : 'Aankoop bewaard');
  }
  const inBeeld = (el, aan) => { const f = (x) => x && el.scrollIntoView({ block: 'nearest', inline: 'center' }); f(aan); return { update: f }; };
</script>
<Vel titel={oud ? 'Aankoop aanpassen' : 'Aankoop ingeven'}>
  <div class="pad tk">
    <label class="amt lang"><span>€</span><input style="width:{Math.max(1, tekst.length) * 0.6}em" bind:value={tekst} oninput={() => (tekst = cijfers(tekst))} inputmode="decimal" maxlength="6" placeholder="0" aria-label="Bedrag op je kasticket in euro" enterkeyhint="done" /></label>
    <p class="uitleg">{!bedrag ? 'Vul het totaal van je ticket in' : !geraamd ? 'Telt mee in je maandbudget' : Math.abs(verschil) < 0.005 ? 'Precies zoals gepland' : `${eur(Math.abs(verschil))} ${verschil > 0 ? 'meer' : 'minder'} dan gepland`}</p>
    {#if geraamd}<div class="snel"><button class="chip" onclick={() => (tekst = schrijfBedrag(Math.round(geraamd * 100) / 100))}>Zoals in je lijst, {eur(geraamd)}</button></div>{/if}
    <h3>Winkel</h3>
    <div class="hs uit">{#each winkels as w}<button class="chip" aria-pressed={winkel === w} use:inBeeld={winkel === w} onclick={() => kies(w)}><i class="stip" style="background:{WKLEUR[w] ?? 'var(--icb)'}"></i>{w}</button>{/each}</div>
    <h3>Wanneer</h3>
    <div class="hs uit">{#each dagen as d}<button class="chip" aria-pressed={datum === d} use:inBeeld={datum === d} onclick={() => { datum = d; zelf = true; }}>{naam(d)}</button>{/each}</div>
    <label class="veld">Een andere dag<input type="date" bind:value={datum} max={K.vandaag} onchange={() => (zelf = true)} /></label>
    <h3>Waarvoor</h3>
    <div class="bs">{#each Object.entries(CATS) as [k, n]}<button class="chip" aria-pressed={cat === k} onclick={() => (cat = k)}>{n}</button>{/each}</div>
    <label class="veld">Notitie<input bind:value={nota} maxlength="200" placeholder="Niet verplicht" /></label>
    <h3>Foto van je kasticket</h3>
    {#if url}<img src={url} alt="Je kasticket" style="max-width:100%;max-height:340px;border-radius:8px;justify-self:start" />{/if}
    <div class="bs bk" style="margin:0"><label class="btn s lijn">{@html CAMERA}{bon ? 'Andere foto' : 'Foto toevoegen'}<input type="file" accept="image/*" onchange={foto} /></label>{#if bon}<button class="btn s lijn" onclick={() => { bon = null; nieuw = true; }}>Foto weghalen</button>{/if}</div>
    <p class="mut sm">De foto blijft op dit toestel. Het bedrag vul je zelf in.</p>
    {#if fout}<p class="fout" role="alert">{fout}</p>{/if}
    {#if oud}<button class="btn lijn breed" onclick={() => { wisTicket(oud.id); sluit(); }}>Verwijder deze aankoop</button>{/if}
  </div>
  {#snippet voet()}<button class="btn" disabled={!bedrag || !datum || datum > K.vandaag} onclick={bewaar}>Bewaar aankoop</button>{/snippet}
</Vel>
