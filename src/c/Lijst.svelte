<script>
  import Icoon from './Icoon.svelte';
  import { V } from '../lib/iconen.js';
  import { S, K, ui, producten, eur, pakTekst, open, koopItem, losVoor, zeg } from '../lib/staat.svelte.js';
  import { WKLEUR } from '../lib/teksten.js';
  import { promoTekst } from '../lib/promos.js';
  import { plusDagen, toon } from '../lib/datum.js';
  const AFD = ['Groenten en fruit', 'Brood', 'Zuivel en eieren', 'Vlees en vis', 'Vegetarisch', 'Ontbijt', 'Pasta, rijst en granen', 'Conserven', 'Wereldkeuken', 'Kruiden en sauzen', 'Bakken', 'Diepvries'];
  let gekocht = $derived(S.plan?.gekocht ?? []);
  let alle = $derived.by(() => {
    if (!S.plan) return [];
    const open_ = K.som.items.map((i) => ({ ...i, sleutel: `${i.id}-${i.week}-${i.winkel}`, af: false }));
    const af = gekocht.map((i) => ({ ...i, af: true })), bezet = new Set(af.map((i) => i.sleutel));
    for (const i of open_) while (bezet.has(i.sleutel)) i.sleutel += '+';
    return [...open_, ...af].sort((a, b) => producten[a.id].naam.localeCompare(producten[b.id].naam));
  });
  let weken = $derived([...new Set(alle.map((i) => i.week))].sort((a, b) => a - b)), gekozen = $state(null);
  let week = $derived(weken.includes(gekozen) ? gekozen : (weken.find((w) => alle.some((i) => i.week === w && !i.af)) ?? weken[0]));
  let lijst = $derived(alle.filter((i) => i.week === week)), winkels = $derived([...new Set(lijst.map((i) => i.winkel))].sort());
  let som = $derived(lijst.reduce((s, i) => s + i.kost, 0)), klaar = $derived(lijst.filter((i) => i.af).length);
  const afd = (w) => AFD.map((a) => [a, lijst.filter((i) => i.winkel === w && producten[i.id].afdeling === a)]).filter((x) => x[1].length);
  const rest = (i) => { const p = producten[i.id]; if (i.over < 1e-6) return 'gaat helemaal op'; if (p.eenheid !== 'st' && i.over >= 1000) return `${String(Math.round(i.over / 100) / 10).replace('.', ',')} ${p.eenheid === 'g' ? 'kg' : 'l'} over`; const n = Math.round(i.over * 10) / 10; return `${String(n).replace('.', ',')} ${p.eenheid === 'st' ? (n > 1 ? 'stuks' : 'stuk') : p.eenheid} over`; };
  const korteDag = (d) => toon(d, { weekday: 'short', day: 'numeric', month: 'short' });
  let morgen = $derived(plusDagen(K.vandaag, 1)), haast = $derived(lijst.filter((i) => !i.af && i.promo && i.promo.tot <= morgen));
  // Winkels waar je iets afvinkte, maar waarvan je het kasticket nog niet ingaf.
  let los = $derived([...new Set(losVoor(null).map((g) => g.winkel))]), alles = $derived(klaar === lijst.length);
  async function kopieer() {
    const t = winkels.map((w) => `${w}\n` + afd(w).flatMap(([, l]) => l).filter((i) => !i.af).map((i) => `- ${i.n} x ${producten[i.id].naam}${pakTekst(producten[i.id]) ? ` (${pakTekst(producten[i.id])})` : ''}${i.promo ? `, promo ${promoTekst(i.promo)}` : ''}`).join('\n')).join('\n\n');
    try { await navigator.clipboard.writeText(t); }
    catch { // zonder https werkt het klembord niet: oude methode
      const v = document.createElement('textarea'); v.value = t; document.body.append(v); v.select(); const ok = document.execCommand('copy'); v.remove(); if (!ok) return zeg('Kopiëren lukt niet in deze browser');
    }
    zeg('Lijst gekopieerd');
  }
</script>
{#snippet tickets()}<div class="pad mt"><div class="tkk"><h3>Klaar met winkelen?</h3><p class="sm">Geef het echte bedrag van je kasticket in.</p><div class="bs">{#each los as w}<button class="btn s" onclick={() => open('ticket', { winkel: w })}>Kasticket {w}</button>{/each}</div></div></div>{/snippet}
<div class="scr">
  {#if !alle.length}
    <div class="top"><h1>Boodschappen</h1></div>
    <div class="pad leeg">{#if S.plan}<h2>Je hebt alles in huis</h2><p class="mut">Voor dit plan moet je niet naar de winkel.</p><button class="btn" onclick={() => (ui.tab = 'plan')}>Bekijk mijn plan</button>{:else}<h2>Nog geen lijst</h2><p class="mut">Je lijst volgt vanzelf uit je plan.</p><button class="btn" onclick={() => { ui.tab = 'plan'; open('budget', { nieuw: true }); }}>Maak een plan</button>{/if}</div>
  {:else}
    <div class="top kort"><h1>Boodschappen</h1><button class="btn s ghost" onclick={kopieer}>Kopieer lijst</button></div>
    <p class="pad mut">{klaar} van {lijst.length} in je kar, samen {eur(som)}</p>
    {#if weken.length > 1}<div class="hs mt">{#each weken as w}<button class="chip" aria-pressed={w === week} onclick={() => (gekozen = w)}>{w === 0 ? 'Eerste keer' : 'Vanaf ' + toon(plusDagen(S.plan.start, w * 7), { day: 'numeric', month: 'short' })}</button>{/each}</div>{/if}
    {#if haast.length}<div class="pad mt"><div class="warn" role="status"><h3>{haast.length > 1 ? `${haast.length} promo’s lopen` : 'Een promo loopt'} bijna af</h3><p class="sm">{haast.map((i) => `${producten[i.id].naam} bij ${i.winkel} (${i.promo.tot === K.vandaag ? 'vandaag nog' : 'tot en met morgen'})`).join(', ')}.</p></div></div>{/if}
    {#if los.length && alles}{@render tickets()}{/if}
    {#each winkels as w (w)}
      <div class="sect mid"><h2 class="row"><Icoon n="winkel" k="shop" s="width:32px;height:32px;--ik:var(--bg);--ibb:{WKLEUR[w]}" />{w}</h2><b>{eur(lijst.filter((i) => i.winkel === w).reduce((s, i) => s + i.kost, 0))}</b></div>
      <div class="pad">{#each afd(w) as [a, l] (a)}<p class="mut sm afd">{a}</p><div class="grp">
        {#each l as i (i.sleutel)}<div class="itr"><button class="it" role="checkbox" aria-checked={i.af} onclick={() => koopItem(i)}><span class="ck">{@html V}</span><span class="grow x"><span class="nm">{i.n} × {producten[i.id].naam.toLowerCase()}</span><br><span class="sm mut">{pakTekst(producten[i.id])}{pakTekst(producten[i.id]) ? ', ' : ''}{rest(i)}</span>{#if i.promo}<br><span class="sm"><span class="pro">{promoTekst(i.promo)}</span><span class="mut nw">t/m {korteDag(i.promo.tot)}</span></span>{/if}</span></button><button class="pr" class:x={i.af} disabled={i.af} onclick={() => open('prijs', { id: i.id })} aria-label="Prijs van {producten[i.id].naam} aanpassen">{eur(i.kost)}</button></div>{/each}</div>{/each}</div>
    {/each}
    {#if los.length && !alles}{@render tickets()}{/if}
    <div class="pad mt"><button class="btn ghost breed" onclick={() => open('promos')}>Promo’s ingeven</button></div>
    <p class="pad mut sm noot">Afgevinkt gaat meteen naar je voorraad. Klopt een prijs niet? Tik erop.</p>
  {/if}
</div>
