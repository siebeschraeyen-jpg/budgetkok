<script>
  // vorm = { bedrag, modus, dagen, start, eten } wordt pas bewaard als je bevestigt.
  import { S, K, eur, wis } from '../lib/staat.svelte.js';
  import { budgetVoorPeriode } from '../lib/budget.js';
  import { MAAL } from '../lib/teksten.js';
  import { plusDagen, toon } from '../lib/datum.js';
  let { vorm = $bindable(), metStart = true } = $props();
  let tekst = $state(vorm.bedrag ? String(vorm.bedrag).replace('.', ',') : '');
  const lees = () => { tekst = tekst.replace('.', ',').replace(/[^\d,]/g, '').replace(/(,.*),/g, '$1').replace(/(,\d\d).+/, '$1'); vorm.bedrag = parseFloat(tekst.replace(',', '.')) || null; };
  let uitleg = $derived(!vorm.bedrag ? 'Vul zelf een bedrag in'
    : vorm.modus === 'maand' ? `Dat is ${eur(budgetVoorPeriode(vorm))} voor ${vorm.dagen} ${vorm.dagen > 1 ? 'dagen' : 'dag'}` : `Dat is ${eur(vorm.bedrag / vorm.dagen)} per dag`);
  const snel = (x) => { vorm.bedrag = x.bedrag; vorm.modus = x.modus; tekst = String(x.bedrag).replace('.', ','); };
</script>
<div class="seg">
  {#each [['periode', 'Voor deze periode'], ['maand', 'Per maand']] as [k, n]}<button aria-pressed={vorm.modus === k} onclick={() => (vorm.modus = k)}>{n}</button>{/each}
</div>
<label class="amt" class:lang={tekst.length > 3}><span>€</span><input style="width:{Math.max(1, tekst.length) * 0.6}em" bind:value={tekst} oninput={lees} inputmode="decimal" maxlength="6" placeholder="0" aria-label="Budget in euro" enterkeyhint="done" /></label>
<p class="uitleg">{uitleg}</p>
{#if S.snel.length}
  <div class="snel">{#each S.snel as x}<button class="chip" onclick={() => snel(x)}>€{String(x.bedrag).replace('.', ',')}{x.modus === 'maand' ? ' per maand' : ''}</button>{/each}</div>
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
