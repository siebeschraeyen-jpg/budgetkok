<script>
  import Grafiek from './Grafiek.svelte';
  import { S, K, producten, eur, open, zeg } from '../lib/staat.svelte.js';
  import { CATS, catVan, csv, gepland, periode, reeks, verdeel } from '../lib/analyse.js';
  import { maandVan } from '../lib/maand.js';
  import { naarDatum, toon, verschil } from '../lib/datum.js';
  import { tel } from '../lib/geld.js';
  import { kort, mv } from '../lib/tekst.js';
  let soort = $state('kwartaal'), van = $state(''), tot = $state(''), cat = $state('');
  let p = $derived(soort === 'eigen' && van && tot && van <= tot ? { van, tot, per: verschil(van, tot) > 120 ? 'maand' : 'week' } : periode(soort === 'eigen' ? 'kwartaal' : soort, K.vandaag));
  let l = $derived(S.tickets.filter((t) => t.datum >= p.van && t.datum <= p.tot && (!cat || catVan(t) === cat))), r = $derived(reeks(l, p)), som = $derived(tel(l, (t) => t.bedrag)), dagen = $derived(verschil(p.van, p.tot) + 1);
  let winkels = $derived(verdeel(l, p, (t) => t.winkel)), cats = $derived(verdeel(l, p, catVan)), g = $derived(gepland(l, p)), weg = $derived(S.verspild.filter((x) => x.dag >= p.van && x.dag <= p.tot)), wegSom = $derived(tel(weg, (x) => x.waarde)), geschat = $derived(l.filter((t) => t.geschat).length);
  // Enkel als elke maand hetzelfde budget heeft, is één stippellijn eerlijk.
  let doel = $derived.by(() => { if (p.per !== 'maand' || cat) return null; const b = r.map((x) => S.maanden[x.k]?.budget).filter(Boolean); return b.length && b.every((x) => x === b[0]) ? { y: b[0], naam: 'Budget' } : null; });
  function exporteer() {
    const t = csv([['Datum', 'Winkel', 'Categorie', 'Bedrag', 'Gepland', 'Geschat', 'Notitie'], ...l.toSorted((a, b) => a.datum.localeCompare(b.datum)).map((x) => [x.datum, x.winkel, CATS[catVan(x)], x.bedrag, x.geraamd ?? '', x.geschat ? 'ja' : 'nee', x.nota ?? ''])]);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = `smartplate-uitgaven-${p.van}-${p.tot}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); zeg('Bestand staat bij je downloads');
  }
</script>
{#snippet balken(data, naam)}<div class="balk">{#each data as x (x.k)}<div><div class="row"><span class="grow">{naam(x.k)}</span><b>{eur(x.bedrag)}</b></div><i style="width:{(x.bedrag / data[0].bedrag) * 100}%"></i></div>{/each}</div>{/snippet}
<div class="scr"><div class="top smal"><h1>Analyse</h1>{#if l.length}<button class="btn s lijn" onclick={exporteer}>Exporteer</button>{/if}</div>
  <div class="hs smal" role="group" aria-label="Periode">{#each [['maand', 'Deze maand'], ['kwartaal', '12 weken'], ['jaar', '12 maanden'], ['eigen', 'Eigen periode']] as [k, n]}<button class="chip" aria-pressed={soort === k} onclick={() => { if (k === 'eigen' && !van) { van = p.van; tot = p.tot; } soort = k; }}>{n}</button>{/each}</div>
  <div class="pad smal">
    {#if soort === 'eigen'}<div class="rij2 mt"><label class="veld">Van<input type="date" bind:value={van} max={tot} /></label><label class="veld">Tot en met<input type="date" bind:value={tot} min={van} /></label></div>{/if}
    <label class="veld mt" style="max-width:260px">Categorie<select bind:value={cat}><option value="">Alles</option>{#each Object.entries(CATS) as [k, n]}<option value={k}>{n}</option>{/each}</select></label>
    {#if !l.length}<div class="leeg mt2"><h2>Nog geen aankopen in deze periode</h2><p class="mut">Geef je kastickets in. De cijfers hier komen enkel van wat je echt betaalde.</p><button class="btn" onclick={() => open('ticket')}>Aankoop ingeven</button></div>
    {:else}
      <p class="cijfer mt2">{eur(som)}<small>betaald van {kort(p.van)} tot {kort(p.tot)}, in {mv(l.length, 'aankoop', 'aankopen')}. Gemiddeld {eur(som / dagen)} per dag{geschat ? `. ${mv(geschat, 'bedrag is', 'bedragen zijn')} geschat, omdat het kasticket ontbreekt` : ''}</small></p>
      <h2 class="tus">{p.per === 'maand' ? 'Per maand' : 'Per week'}</h2>
      <Grafiek data={r.map((x) => (p.per === 'maand' ? { naam: toon(x.k + '-01', { month: 'long', year: 'numeric' }), as: toon(x.k + '-01', { month: 'short' }), y: x.bedrag } : { naam: `Week van ${kort(x.k)}`, as: toon(x.k, { day: 'numeric', month: 'short' }), y: x.bedrag }))} titel="Betaald {p.per === 'maand' ? 'per maand' : 'per week'}" {doel} />
      <h2 class="tus">Per winkel</h2>{@render balken(winkels, (k) => k)}
      {#if cats.length > 1}<h2 class="tus">Per categorie</h2>{@render balken(cats, (k) => CATS[k])}{/if}
      {#if g.aantal}<h2 class="tus">Gepland tegenover betaald</h2><p>Voor {mv(g.aantal, 'aankoop', 'aankopen')} met een boodschappenlijst schatte de app {eur(g.geraamd)}. Je betaalde {eur(g.echt)}, dat is {eur(Math.abs(g.echt - g.geraamd))} {g.echt > g.geraamd ? 'meer' : 'minder'}.</p>{/if}
    {/if}
    <h2 class="tus">Weggegooid</h2>{#if weg.length}<p>Voor ± {eur(wegSom)} aan eten, het vaakst {[...new Set(weg.toSorted((a, b) => b.waarde - a.waarde).map((x) => producten[x.id]?.naam.toLowerCase()).filter(Boolean))].slice(0, 3).join(', ')}.</p>{:else}<p class="mut">Niets genoteerd in deze periode. Gooi je iets weg, noteer het dan bij je voorraad.</p>{/if}
    <div class="ruimte"></div></div></div>
