<script>
  // vorm = { bedrag, modus, dagen, start, eten } wordt pas bewaard als je bevestigt.
  import { untrack } from 'svelte';
  import { S, K, eur, eurKort, wis, budgetVoorstel } from '../lib/staat.svelte.js';
  import { budgetVoorPeriode, cijfers, leesBedrag, schrijfBedrag } from '../lib/budget.js';
  import { maandVan } from '../lib/maand.js';
  import { MAAL } from '../lib/teksten.js';
  import { plusDagen, toon } from '../lib/datum.js';
  let { vorm = $bindable(), metStart = true } = $props();
  let tekst = $state(schrijfBedrag(vorm.bedrag));
  const zet = (b) => { vorm.bedrag = b; tekst = schrijfBedrag(b); };
  const lees = () => { tekst = cijfers(tekst); vorm.bedrag = leesBedrag(tekst); vorm.volgt = false; };
  let v = $derived(metStart ? budgetVoorstel(vorm.start, vorm.dagen) : null), maand = $derived(toon(vorm.start, { month: 'long' })), maandbedrag = $derived(S.maanden[maandVan(vorm.start)]?.budget);
  // Zolang je zelf niets typt, schuift het voorstel mee met het aantal dagen en de startdatum.
  $effect(() => { const b = v?.bedrag ?? null; if (v && vorm.volgt) untrack(() => zet(b)); });
  function modus(k) {
    const eigen = !vorm.volgt && vorm.bedrag && vorm.bedrag !== maandbedrag; vorm.modus = k;
    if (eigen || !maandbedrag || !metStart) return;
    vorm.volgt = k === 'periode'; if (k === 'maand') zet(maandbedrag);
  }
  let uitleg = $derived(!vorm.bedrag ? 'Vul zelf een bedrag in'
    : vorm.modus === 'maand' ? `Dat is ${eur(budgetVoorPeriode(vorm))} voor ${vorm.dagen} ${vorm.dagen > 1 ? 'dagen' : 'dag'}` : `Dat is ${eur(vorm.bedrag / vorm.dagen)} per dag`);
  const snel = (x) => { vorm.volgt = false; vorm.modus = x.modus; zet(x.bedrag); };
</script>
<div class="seg">
  {#each [['periode', 'Voor deze periode'], ['maand', 'Per maand']] as [k, n]}<button aria-pressed={vorm.modus === k} onclick={() => modus(k)}>{n}</button>{/each}
</div>
<label class="amt" class:lang={tekst.length > 3}><span>€</span><input style="width:{Math.max(1, tekst.length) * 0.6}em" bind:value={tekst} oninput={lees} inputmode="decimal" maxlength="6" placeholder="0" aria-label="Budget in euro" enterkeyhint="done" /></label>
<p class="uitleg">{uitleg}</p>
{#if v && vorm.modus === 'periode'}<p class="uitleg sm">{v.rest > 0 ? `Je hebt in ${maand} nog ${eur(v.rest)} over` : `Je maandbudget voor ${maand} is op`}</p>
{:else if vorm.modus === 'maand' && vorm.bedrag && vorm.bedrag !== maandbedrag}<p class="uitleg sm">Dit wordt ook je maandbudget voor {maand}</p>{/if}
{#if S.snel.length || v}
  <div class="snel">{#if v && vorm.modus === 'periode'}{#if !vorm.volgt && v.bedrag && vorm.bedrag !== v.bedrag}<button class="chip" onclick={() => (vorm.volgt = true)}>Voorstel {eurKort(v.bedrag)}</button>{/if}{#if v.rest > 0 && v.rest !== vorm.bedrag}<button class="chip" onclick={() => { vorm.volgt = false; zet(v.rest); }}>Alles wat over is, {eurKort(v.rest)}</button>{/if}{/if}{#each S.snel as x}<button class="chip" onclick={() => snel(x)}>€{String(x.bedrag).replace('.', ',')}{x.modus === 'maand' ? ' per maand' : ''}</button>{/each}</div>
{/if}
<div class="step">
  <button aria-label="Dag minder" disabled={vorm.dagen <= 1} onclick={() => vorm.dagen--}>−</button>
  <span class="d">{vorm.dagen} {vorm.dagen > 1 ? 'dagen' : 'dag'}</span>
  <button aria-label="Dag meer" disabled={vorm.dagen >= 31} onclick={() => vorm.dagen++}>+</button>
</div>
{#if metStart}
  <div class="hs startd">
    {#each Array(14) as _, i}{@const d = plusDagen(K.vandaag, i)}<button class="chip" aria-pressed={vorm.start === d} onclick={() => (vorm.start = d)}>{i === 0 ? 'Vanaf vandaag' : i === 1 ? 'Morgen' : toon(d, { weekday: 'short', day: 'numeric', month: 'short' })}</button>{/each}
  </div>
{/if}
<div class="grid maal">
  {#each Object.entries(MAAL) as [k, n]}<button class="chip" aria-pressed={vorm.eten.includes(k)} onclick={() => wis(vorm.eten, k)}>{n}</button>{/each}
</div>
