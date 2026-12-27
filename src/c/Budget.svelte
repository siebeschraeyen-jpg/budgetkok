<script>
  // vorm = { bedrag, modus, dagen, start, eten, personen } wordt pas bewaard als je bevestigt.
  import { untrack } from 'svelte';
  import { S, eur, eurKort, budgetVoorstel, schat } from '../lib/staat.svelte.js';
  import { budgetVoorPeriode, cijfers, leesBedrag, schrijfBedrag } from '../lib/budget.js';
  import { maandVan } from '../lib/maand.js';
  import { toon } from '../lib/datum.js';
  let { vorm = $bindable(), nieuw = true } = $props();
  let tekst = $state(schrijfBedrag(vorm.bedrag)), raming = $state(null), rekent = $state(false);
  const zet = (b) => { vorm.bedrag = b; tekst = schrijfBedrag(b); };
  const zelf = (b) => { vorm.volgt = false; zet(b); };
  const lees = () => { tekst = cijfers(tekst); vorm.bedrag = leesBedrag(tekst); vorm.volgt = false; };
  let v = $derived(nieuw ? budgetVoorstel(vorm.start, vorm.dagen) : null), maand = $derived(toon(vorm.start, { month: 'long' })), maandbedrag = $derived(S.maanden[maandVan(vorm.start)]?.budget);
  let porties = $derived(Math.max(1, vorm.personen * vorm.dagen * vorm.eten.length)), echt = $derived(budgetVoorPeriode(vorm));
  // Zolang je zelf niets kiest, schuift het voorstel uit je maandbudget mee.
  $effect(() => { const b = v?.bedrag ?? null; if (v && vorm.volgt) untrack(() => zet(b)); });
  // Een eerlijke raming: de app rekent echt een zuinig en een ruim menu uit met jouw winkels en voorkeuren.
  let beurt = 0;
  $effect(() => {
    if (!nieuw || !vorm.eten.length) return;
    const vraag = { dagen: vorm.dagen, start: vorm.start, eten: [...vorm.eten], personen: vorm.personen }, nr = ++beurt; raming = null; rekent = true;
    const t = setTimeout(() => untrack(() => schat(vraag)).then((r) => { if (nr === beurt) { raming = r; rekent = false; } }).catch(() => { if (nr === beurt) rekent = false; }), 150);
    return () => clearTimeout(t);
  });
  let top = $derived(Math.max(60, Math.ceil(((raming?.ruim ?? 30) * 1.8) / 10) * 10, Math.ceil((vorm.bedrag ?? 0) / 10) * 10));
  function modus(k) {
    const eigen = !vorm.volgt && vorm.bedrag && vorm.bedrag !== maandbedrag; vorm.modus = k;
    if (eigen || !maandbedrag || !nieuw) return;
    vorm.volgt = k === 'periode'; if (k === 'maand') zet(maandbedrag);
  }
</script>
<div class="seg">{#each [['periode', 'Voor dit menu'], ['maand', 'Per maand']] as [k, n]}<button aria-pressed={vorm.modus === k} onclick={() => modus(k)}>{n}</button>{/each}</div>
<label class="amt"><span>€</span><input style="width:{Math.max(1, tekst.length) * 0.6}em" bind:value={tekst} oninput={lees} inputmode="decimal" maxlength="6" placeholder="0" aria-label="Budget in euro" enterkeyhint="done" /></label>
{#if vorm.modus === 'periode'}<input class="schuif" type="range" min="5" max={top} step="1" value={vorm.bedrag ?? 5} style="--v:{(((vorm.bedrag ?? 5) - 5) / (top - 5)) * 100}%" oninput={(e) => zelf(+e.currentTarget.value)} aria-label="Schuif naar je budget" />{/if}
<p class="uitleg">{!vorm.bedrag ? 'Typ een bedrag of schuif' : vorm.modus === 'maand' ? `${eur(echt)} voor deze ${vorm.dagen} dagen` : `${eur(echt / porties)} per maaltijd per persoon`}</p>
{#if vorm.modus === 'maand' && vorm.bedrag && vorm.bedrag !== maandbedrag}<p class="uitleg sm mut">Dit wordt ook je maandbudget voor {maand}</p>{/if}
{#if v && vorm.modus === 'periode'}<p class="uitleg sm mut">{v.rest > 0 ? `Je hebt in ${maand} nog ${eur(v.rest)} over` : `Je maandbudget voor ${maand} is op`}</p>{/if}
{#if nieuw}
  <div class="raming" aria-live="polite">
    {#if rekent}<p class="mut">We rekenen uit wat dit ongeveer kost…</p>
    {:else if raming?.leeg}<p>Met deze toestellen en voorkeuren vinden we niet voor elke maaltijd een gerecht. Ga een stap terug en duid er meer aan.</p>
    {:else if raming}<p class="mut sm">Geschat voor {vorm.personen} {vorm.personen > 1 ? 'personen' : 'persoon'} en {vorm.dagen} {vorm.dagen > 1 ? 'dagen' : 'dag'}</p>
      <div class="twee"><button class="rk" aria-pressed={vorm.modus === 'periode' && vorm.bedrag === raming.zuinig} onclick={() => { vorm.modus = 'periode'; zelf(raming.zuinig); }}><b>€{raming.zuinig}</b>Zuinig</button><button class="rk" aria-pressed={vorm.modus === 'periode' && vorm.bedrag === raming.ruim} onclick={() => { vorm.modus = 'periode'; zelf(raming.ruim); }}><b>€{raming.ruim}</b>Veel afwisseling</button></div>
      {#if vorm.bedrag && echt < raming.zuinig}<p class="sm rood">Onder €{raming.zuinig} vinden we waarschijnlijk geen volledig menu.</p>{/if}{/if}
  </div>
{/if}
{#if S.snel.length || v}
  <div class="bs mid">{#if v?.rest > 0 && vorm.modus === 'periode'}{#if !vorm.volgt && v.bedrag && vorm.bedrag !== v.bedrag}<button class="chip" onclick={() => (vorm.volgt = true)}>Uit maandbudget {eurKort(v.bedrag)}</button>{/if}<button class="chip" onclick={() => zelf(v.rest)}>Alles wat over is, {eurKort(v.rest)}</button>{/if}{#each S.snel as x}<button class="chip" onclick={() => { vorm.modus = x.modus; zelf(x.bedrag); }}>Vorige keer €{schrijfBedrag(x.bedrag)}{x.modus === 'maand' ? ' per maand' : ''}</button>{/each}</div>
{/if}
