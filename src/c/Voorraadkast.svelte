<script>
  import Icoon from './Icoon.svelte';
  import { PLUS, ZOEK } from '../lib/iconen.js';
  import { S, K, ui, producten, hoeveel, eur, open, naar } from '../lib/staat.svelte.js';
  import { PLAATSEN } from '../lib/teksten.js';
  import { verschil } from '../lib/datum.js';
  import { tel } from '../lib/geld.js';
  import { kaalTekst, mv, vervalt } from '../lib/tekst.js';
  let zoek = $state(''), ids = $derived(Object.keys(S.voorraad).filter((i) => producten[i])), z = $derived(kaalTekst(zoek.trim()));
  const over = (id) => (S.voorraadinfo[id]?.tot ? verschil(K.vandaag, S.voorraadinfo[id].tot) : null), pl = (id) => S.voorraadinfo[id]?.plaats ?? producten[id].plaats;
  let per = $derived(PLAATSEN.map(([k, n]) => [n, ids.filter((i) => pl(i) === k && (!z || kaalTekst(producten[i].naam).includes(z))).sort((a, b) => (over(a) ?? 1e4) - (over(b) ?? 1e4) || producten[a].naam.localeCompare(producten[b].naam))]).filter((x) => x[1].length));
  let bijna = $derived(K.bijnaOp), waarde = $derived(tel(ids, (i) => (S.voorraad[i] / producten[i].pak) * K.prijzen[i].prijs)), nieuw = $derived(z ? Object.values(producten).filter((p) => !S.voorraad[p.id] && kaalTekst(p.naam).includes(z)).slice(0, 8) : []), log = $derived(S.log.length);
</script>
<div class="scr"><div class="top smal"><h1>Voorraad</h1><button class="btn s" onclick={() => open('voorraad')}>{@html PLUS}Snel invullen</button></div>
  <div class="pad smal">
    {#if ids.length}<p class="mut">{mv(ids.length, 'product', 'producten')} in huis, geschat {eur(waarde)} waard</p>{/if}
    <label class="search mt">{@html ZOEK}<input bind:value={zoek} placeholder="Zoek of voeg iets toe" aria-label="Zoek in je voorraad of voeg iets toe" autocomplete="off" /></label>
    {#if z}<div class="bs mt">{#each nieuw as p (p.id)}<button class="chip" onclick={() => open('inhuis', { id: p.id })}>{p.naam} toevoegen</button>{/each}</div>{/if}
    <div class="tools mt"><button class="btn s lijn" onclick={() => open('nieuwproduct', { scan: true })}>Barcode of nieuw product</button>{#if log}<button class="btn s lijn" onclick={() => open('log')}>Logboek</button>{/if}</div>
    {#if bijna.length && !z}<div class="warn mt2"><h3>{bijna.some((x) => x.over < 0) ? 'Kijk dit na en gebruik het eerst' : 'Gebruik dit eerst'}</h3><p class="sm">{bijna.map((x) => `${producten[x.id].naam} (${vervalt(x.over)}${x.geschat ? ', geschat' : ''})`).join(', ')}</p><button class="btn s" onclick={() => { ui.filter = { nu: true }; naar('recepten'); }}>Recepten met je voorraad</button></div>{/if}
    {#each per as [n, l] (n)}<h2 class="tus">{n}</h2><div class="grp">{#each l as id (id)}{@const o = over(id)}<button class="kr laag" onclick={() => open('inhuis', { id })}><Icoon n={producten[id].icoon} s="width:34px;height:34px" /><span class="grow"><b>{producten[id].naam}</b><br><span class="sm" class:rood={o !== null && o < 0} class:let={o !== null && o >= 0 && o <= 3} class:mut={o === null || o > 3}>{o === null ? 'Geen datum ingevuld' : o > 60 ? 'Nog lang goed' : vervalt(o)}{S.voorraadinfo[id]?.geschat && o !== null && o <= 60 ? ', geschat' : ''}</span></span><b>{hoeveel(id, S.voorraad[id])}</b></button>{/each}</div>{:else}{#if !z}<div class="leeg mt2"><h2>Nog niets ingevuld</h2><p class="mut">Duid aan wat je in huis hebt. De planner gebruikt dat eerst en zet het niet op je lijst.</p><button class="btn" onclick={() => open('voorraad')}>Voorraad invullen</button></div>{:else if !nieuw.length}<p class="mut mt">Niets gevonden. Voeg het toe als nieuw product.</p>{/if}{/each}
    <p class="mut sm noot">Wat je koopt en afvinkt komt er vanzelf bij. Koken trekt pas iets af als je dat bevestigt.</p>
  </div></div>
