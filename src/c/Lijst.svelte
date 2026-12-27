<script>
  import { V, WEG } from '../lib/iconen.js';
  import { S, K, producten, eur, pakTekst, open, naar, koopItem, losVoor, zeg, voegToe, vinkExtra, wisExtra, extraPrijs, extraSom, prijsBron } from '../lib/staat.svelte.js';
  import { AFD, regels } from '../lib/lijst.js';
  import { WKLEUR } from '../lib/teksten.js';
  import { tel } from '../lib/geld.js';
  import { plusDagen, toon } from '../lib/datum.js';
  import { kaalTekst, leesGetal, rest } from '../lib/tekst.js';
  let alle = $derived(regels()), weken = $derived([...new Set(alle.map((i) => i.week))].sort((a, b) => a - b)), gekozen = $state(null);
  let week = $derived(weken.includes(gekozen) ? gekozen : (weken.find((w) => alle.some((i) => i.week === w && !i.af)) ?? weken[0]));
  let lijst = $derived(alle.filter((i) => i.week === week)), winkels = $derived([...new Set(lijst.map((i) => i.winkel))].sort());
  let som = $derived(tel([tel(lijst, (i) => i.kost), extraSom(S.extra)])), klaar = $derived(lijst.filter((i) => i.af).length + S.extra.filter((x) => x.af).length), totaal = $derived(lijst.length + S.extra.length);
  const afd = (w) => AFD.map((a) => [a, lijst.filter((i) => i.winkel === w && producten[i.id].afdeling === a)]).filter((x) => x[1].length);
  let los = $derived([...new Set(losVoor(null).map((g) => g.winkel))]), alles = $derived(klaar === totaal);
  let naam = $state(''), aantal = $state('1'), prijs = $state(''), prod = $state(null);
  let ideeen = $derived(naam.trim().length > 1 && !prod ? Object.values(producten).filter((p) => kaalTekst(p.naam).includes(kaalTekst(naam.trim()))).slice(0, 4) : []);
  function erbij(e) { e.preventDefault(); if (!naam.trim()) return; const n = Math.round(leesGetal(aantal) ?? 1); voegToe({ naam, prod, n: Math.max(1, Math.min(99, n)), prijs: leesGetal(prijs) }); zeg(naam.trim() + ' staat op je lijst'); naam = ''; aantal = '1'; prijs = ''; prod = null; }
  async function kopieer() {
    const t = [...winkels.map((w) => `${w}\n` + afd(w).flatMap(([, l]) => l).filter((i) => !i.af).map((i) => `- ${i.n} x ${producten[i.id].naam}${pakTekst(producten[i.id]) ? ` (${pakTekst(producten[i.id])})` : ''}`).join('\n')), S.extra.some((x) => !x.af) ? 'Zelf toegevoegd\n' + S.extra.filter((x) => !x.af).map((x) => `- ${x.n} x ${x.naam}`).join('\n') : ''].filter(Boolean).join('\n\n');
    try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ title: 'Boodschappen', text: t }); await navigator.clipboard.writeText(t); }
    catch (x) { if (x?.name === 'AbortError') return; const v = document.createElement('textarea'); v.value = t; document.body.append(v); v.select(); const ok = document.execCommand('copy'); v.remove(); if (!ok) return zeg('Kopiëren lukt niet in deze browser'); }
    zeg('Lijst gekopieerd');
  }
</script>
{#snippet tickets()}<div class="pad mt smal"><div class="tkk"><h3>Klaar met winkelen?</h3><p class="sm">Geef het echte bedrag van je kasticket in. Pas dan telt het als uitgegeven.</p><div class="bs">{#each los as w}<button class="btn s" onclick={() => open('ticket', { winkel: w })}>Kasticket {w}</button>{/each}</div></div></div>{/snippet}
<div class="scr">
  <div class="top smal"><h1>Boodschappen</h1>{#if totaal}<button class="btn s lijn" onclick={kopieer}>Deel</button>{/if}</div>
  {#if totaal}
    <div class="pad smal"><p class="cijfer">{totaal - klaar}<small>nog te kopen, {klaar} in je kar. Alles samen geschat op {eur(som)}</small></p>
      <div class="tools mt"><button class="btn s" onclick={() => open('winkelen')}>Start winkelmodus</button><button class="btn s lijn" onclick={() => naar('winkels')}>Vergelijk winkels</button></div></div>
    {#if weken.length > 1}<div class="hs mt smal">{#each weken as w}<button class="chip" aria-pressed={w === week} onclick={() => (gekozen = w)}>{w === 0 ? 'Eerste keer' : 'Vanaf ' + toon(plusDagen(S.plan.start, w * 7), { day: 'numeric', month: 'short' })}</button>{/each}</div>{/if}
  {:else}<div class="pad leeg smal">{#if S.plan}<h2>Je hebt alles in huis</h2><p class="mut">Voor dit menu moet je niet naar de winkel.</p><button class="btn" onclick={() => naar('plan')}>Bekijk mijn menu</button>{:else}<h2>Nog geen lijst</h2><p class="mut">Je lijst volgt vanzelf uit je menu. Je kan hieronder ook zelf iets opschrijven.</p><button class="btn" onclick={() => open('start')}>Stel mijn menu samen</button>{/if}</div>{/if}
  {#if los.length && alles}{@render tickets()}{/if}
  {#each winkels as w (w)}
    <div class="sect smal"><h2 class="wn"><i style="background:{WKLEUR[w]}"></i>{w}</h2><b>± {eur(tel(lijst.filter((i) => i.winkel === w), (i) => i.kost))}</b></div>
    <div class="pad smal">{#each afd(w) as [a, l] (a)}<p class="mut sm afd">{a}</p><div class="grp">
      {#each l as i (i.sleutel)}{@const p = producten[i.id]}<div class="itr"><button class="it" role="checkbox" aria-checked={i.af} onclick={() => koopItem(i)}><span class="ck">{@html V}</span><span class="grow x"><span class="nm">{i.n} × {p.naam.toLowerCase()}</span><br><span class="sm mut">{pakTekst(p)}{pakTekst(p) ? ', ' : ''}{rest(p, i.over)}</span></span></button><button class="pr" class:x={i.af} disabled={i.af} onclick={() => open('product', { id: i.id, lijst: true })} aria-label="{p.naam}: prijs en alternatieven, {eur(i.kost)}">{prijsBron(i.id, i.winkel).zeker ? '' : '± '}{eur(i.kost)}</button></div>{/each}</div>{/each}</div>
  {/each}
  <div class="sect smal"><h2>Zelf toegevoegd</h2></div>
  <div class="pad smal">
    {#if S.extra.length}<div class="grp">{#each S.extra as x (x.id)}<div class="itr"><button class="it" role="checkbox" aria-checked={x.af} onclick={() => vinkExtra(x)}><span class="ck">{@html V}</span><span class="grow x"><span class="nm">{x.n} × {x.naam.toLowerCase()}</span>{#if extraPrijs(x) !== null}<br><span class="sm mut">{x.prijs ? '' : '± '}{eur(extraPrijs(x) * x.n)}</span>{/if}</span></button><button class="ib" aria-label="{x.naam} verwijderen" onclick={() => wisExtra(x)}>{@html WEG}</button></div>{/each}</div>
      {#if S.extra.some((x) => x.af)}<button class="lk" onclick={() => (S.extra = S.extra.filter((x) => !x.af))}>Wis wat afgevinkt is</button>{/if}{/if}
    <form class="vorm mt" onsubmit={erbij}><label class="veld">Wat heb je nog nodig?<input bind:value={naam} oninput={() => (prod = null)} maxlength="60" autocomplete="off" placeholder="Bijvoorbeeld koffie" /></label>
      {#if ideeen.length}<div class="bs">{#each ideeen as p (p.id)}<button type="button" class="chip" onclick={() => { naam = p.naam; prod = p.id; }}>{p.naam}</button>{/each}</div>{/if}
      <div class="rij2"><label class="veld">Aantal<input bind:value={aantal} inputmode="numeric" maxlength="2" /></label><label class="veld">Prijs per stuk<input bind:value={prijs} inputmode="decimal" maxlength="6" placeholder="Niet verplicht" /></label></div><button class="btn lijn" disabled={!naam.trim()}>Zet op mijn lijst</button></form></div>
  {#if los.length && !alles}{@render tickets()}{/if}
  <p class="pad mut sm noot smal">Afgevinkt gaat meteen naar je voorraad. Een ± betekent dat de prijs geschat is. Tik op een prijs om hem aan te passen.</p>
</div>
