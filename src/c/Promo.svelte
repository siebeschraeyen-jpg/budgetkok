<script>
  // Eén promo ingeven of aanpassen. `product` is al ingevuld als je van een prijs in je lijst komt.
  import Vel from './Vel.svelte';
  import Icoon from './Icoon.svelte';
  import Tegel from './Tegel.svelte';
  import { ZOEK } from '../lib/iconen.js';
  import { S, K, producten, prijs, eur, pakTekst, open, zeg } from '../lib/staat.svelte.js';
  import { SOORTEN, pakkenKost, slimAantal, promoOk } from '../lib/promos.js';
  import { WKLEUR } from '../lib/teksten.js';
  import { plusDagen, toon } from '../lib/datum.js';
  let { promo = null, product = null } = $props();
  const vorige = S.promos.at(-1), oud = promo;
  let winkel = $state(oud?.winkel ?? (S.winkels.includes(vorige?.winkel) ? vorige.winkel : S.winkels[0]));
  let gekozen = $state(oud?.product ?? product), soort = $state(oud?.soort ?? null), vanaf = $state(oud?.vanaf ?? 1), zoek = $state('');
  const num = (x) => String(x).replace('.', ',');
  let waarde = $state(oud?.waarde ? (oud.soort === 'prijs' ? oud.waarde.toFixed(2).replace('.', ',') : num(oud.waarde)) : '');
  // Folders lopen per winkel gelijk: stel de einddatum van de vorige promo van die winkel voor.
  const eind = (w) => S.promos.findLast((p) => p.winkel === w && p.tot >= K.vandaag)?.tot ?? null;
  let van = $state(oud?.van ?? K.vandaag), later = $state(!!oud && oud.van > K.vandaag), tot = $state(oud?.tot ?? eind(S.winkels.includes(vorige?.winkel) ? vorige.winkel : S.winkels[0]));
  const winkels = oud && !S.winkels.includes(oud.winkel) ? [oud.winkel, ...S.winkels] : [...S.winkels];
  const opLijst = new Set(K.som?.items.map((i) => i.id) ?? []);
  let treffers = $derived(Object.values(producten).filter((p) => p.naam.toLowerCase().includes(zoek.trim().toLowerCase()))
    .sort((a, b) => opLijst.has(b.id) - opLijst.has(a.id) || !!b.populair - !!a.populair || a.naam.localeCompare(b.naam)).slice(0, zoek.trim() ? 12 : 9));
  let p = $derived(producten[gekozen]), normaalNu = $derived(p && winkel ? prijs(p, winkel) : 0), normaal = $state(''), aangepast = $state(false);
  $effect(() => { if (!aangepast) normaal = normaalNu.toFixed(2).replace('.', ','); });
  const lees = (t) => { const x = parseFloat(String(t).replace(',', '.')); return x > 0 ? Math.round(x * 100) / 100 : 0; };
  let gewoon = $derived(lees(normaal) || normaalNu);
  let nieuw = $derived({ product: gekozen, winkel, soort, van: later ? van : van > K.vandaag ? K.vandaag : van, tot: tot ?? '',
    ...(soort === 'prijs' || soort === 'korting' ? { waarde: lees(waarde) } : {}), ...(soort === 'korting' ? { vanaf } : {}) });
  let goed = $derived(!!p && !!winkel && promoOk({ id: '', ...nieuw }));
  // Eerlijk tonen of de promo ook echt het goedkoopst is.
  let uitleg = $derived.by(() => {
    if (!p || !soort || ((soort === 'prijs' || soort === 'korting') && !lees(waarde))) return null;
    const n = soort === '1+1' || soort === 'tweede' ? 2 : soort === '2+1' ? 3 : soort === 'korting' ? vanaf : 1, m = slimAantal(gewoon, nieuw, n), per = pakkenKost(gewoon, nieuw, m) / m;
    const ander = S.winkels.filter((w) => w !== winkel).map((w) => [w, prijs(p, w)]).sort((a, b) => a[1] - b[1])[0];
    return { tekst: m > 1 ? `${eur(per * m)} voor ${m} pakken, dat is ${eur(per)} per pak` : `${eur(per)} per pak`, let: per >= gewoon - 0.001 ? `Let op: normaal betaal je hier ${eur(gewoon)}` : ander && ander[1] <= per ? `Bij ${ander[0]} kost het normaal ${eur(ander[1])}, dus daar blijft het goedkoper` : '' };
  });
  function kiesWinkel(w) { winkel = w; aangepast = false; if (!oud) tot = eind(w) ?? tot; }
  const cijfers = (t) => t.replace('.', ',').replace(/[^\d,]/g, '').replace(/(,.*),/g, '$1').replace(/(,\d\d).+/, '$1');
  function bewaar() {
    if (aangepast && soort !== 'prijs' && lees(normaal) && lees(normaal) !== normaalNu) (S.prijzen[gekozen] ??= {})[winkel] = lees(normaal);
    const klaar = { id: oud?.id ?? Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...$state.snapshot(nieuw) };
    S.promos = [...S.promos.filter((x) => x.id !== klaar.id && !(x.product === klaar.product && x.winkel === klaar.winkel && x.van <= klaar.tot && klaar.van <= x.tot)), klaar];
    open('promos'); zeg(oud ? 'Promo aangepast' : 'Promo bewaard');
  }
  const dagNaam = (d, i) => (i === 0 ? 'Vandaag' : toon(d, { weekday: 'short', day: 'numeric', month: 'short' }));
  let eersteDag = $derived(later ? van : K.vandaag);
  const inBeeld = (el, aan) => { const f = (x) => x && el.scrollIntoView({ block: 'nearest', inline: 'center' }); f(aan); return { update: f }; };
</script>
<Vel titel={oud ? 'Promo aanpassen' : 'Promo toevoegen'}>
  <div class="pad pf">
    <h3>Winkel</h3>
    <div class="hs uit">{#each winkels as w}<button class="chip" aria-pressed={winkel === w} onclick={() => kiesWinkel(w)}><i class="stip" style="background:{WKLEUR[w]}"></i>{w}</button>{/each}</div>
    <h3>Product</h3>
    {#if p}<div class="grp"><div class="kr laag"><Icoon n={p.icoon} s="width:34px;height:34px" /><span class="grow"><b>{p.naam}</b><br><span class="mut sm">{pakTekst(p) || 'per stuk'}</span></span><button class="lnk" onclick={() => { gekozen = null; zoek = ''; aangepast = false; }}>Wijzig</button></div></div>
    {:else}
      <label class="search">{@html ZOEK}<input bind:value={zoek} placeholder="Zoek een product" aria-label="Zoek een product" autocomplete="off" /></label>
      <div class="grid">{#each treffers as t (t.id)}<Tegel naam={t.naam} icoon={t.icoon} k="ing" aan={false} onclick={() => { gekozen = t.id; aangepast = false; }} />{/each}</div>
      {#if !treffers.length}<p class="mut">Niets gevonden. Probeer een kortere naam.</p>{/if}
    {/if}
    {#if p}
      <h3>Welke promo?</h3>
      <div class="bs">{#each Object.entries(SOORTEN) as [k, n]}<button class="chip" aria-pressed={soort === k} onclick={() => { if (soort !== k) waarde = ''; soort = k; }}>{n}</button>{/each}</div>
      {#if soort === 'prijs'}<label class="kr laag rond"><span class="grow"><b>Prijs per pak</b><br><span class="mut sm">{pakTekst(p)}</span></span><span class="pin">€<input bind:value={waarde} oninput={() => (waarde = cijfers(waarde))} inputmode="decimal" maxlength="6" placeholder="0,00" aria-label="Promoprijs per pak" /></span></label>
      {:else if soort === 'korting'}
        <div class="bs">{#each [10, 20, 25, 30, 50] as x}<button class="chip" aria-pressed={lees(waarde) === x} onclick={() => (waarde = String(x))}>-{x}%</button>{/each}<label class="pin ander"><input bind:value={waarde} oninput={() => (waarde = cijfers(waarde))} inputmode="decimal" maxlength="4" placeholder="Ander" aria-label="Korting in procent" />%</label></div>
        <div class="bs">{#each [[1, 'Vanaf 1 stuk'], [2, '2 stuks'], [3, '3 stuks'], [4, '4 stuks']] as [x, n]}<button class="chip" aria-pressed={vanaf === x} onclick={() => (vanaf = x)}>{n}</button>{/each}</div>{/if}
      {#if soort && soort !== 'prijs'}<label class="kr laag rond"><span class="grow"><b>Normale prijs</b><br><span class="mut sm">Klopt die niet? Pas hem aan.</span></span><span class="pin">€<input bind:value={normaal} oninput={() => { aangepast = true; normaal = cijfers(normaal); }} inputmode="decimal" maxlength="6" aria-label="Normale prijs per pak" /></span></label>{/if}
      <h3>Geldig tot en met</h3>
      <div class="hs uit">{#each Array(21) as _, i}{@const d = plusDagen(eersteDag, i)}<button class="chip" aria-pressed={tot === d} use:inBeeld={tot === d} onclick={() => (tot = d)}>{dagNaam(d, later ? 1 : i)}</button>{/each}</div>
      <button class="kr laag rond" role="switch" aria-checked={later} onclick={() => { later = !later; if (later && van <= K.vandaag) van = plusDagen(K.vandaag, 1); if (later && tot && tot < van) tot = null; }}><span class="grow"><b>Begint later</b><br><span class="mut sm">Voor de folder van volgende week</span></span><span class="sw"><i></i></span></button>
      {#if later}<div class="hs uit">{#each Array(14) as _, i}{@const d = plusDagen(K.vandaag, i + 1)}<button class="chip" aria-pressed={van === d} use:inBeeld={van === d} onclick={() => { van = d; if (tot && tot < d) tot = null; }}>Vanaf {dagNaam(d, 1)}</button>{/each}</div>{/if}
    {/if}
  </div>
  {#snippet voet()}<div class="pv">{#if uitleg}<p><b>{uitleg.tekst}</b>{#if uitleg.let}<br><span class="sm mut">{uitleg.let}</span>{/if}</p>{/if}<div class="row"><button class="btn ghost" onclick={() => open('promos')}>Terug</button><button class="btn grow" disabled={!goed} onclick={bewaar}>Bewaar promo</button></div></div>{/snippet}
</Vel>
