<script>
  // Eén product in je voorraad: hoeveel, tot wanneer goed, waar het ligt.
  import Vel from './Vel.svelte';
  import { S, K, producten, hoeveel, pakTekst, open, sluit, zeg, zetVoorraad, gooiWeg } from '../lib/staat.svelte.js';
  import { PLAATSEN } from '../lib/teksten.js';
  import { komma, kort, leesGetal } from '../lib/tekst.js';
  let { id } = $props();
  // svelte-ignore state_referenced_locally
  const p = producten[id], i0 = S.voorraadinfo[id] ?? {};
  let h = $state(komma(S.voorraad[id])), tot = $state(i0.tot ?? ''), gekocht = $state(i0.gekocht ?? ''), plaats = $state(i0.plaats ?? p.plaats), fout = $state(''), weg = $state(false), wegH = $state(komma(S.voorraad[id]));
  const E = { g: 'gram', ml: 'milliliter', st: 'stuks' }[p.eenheid];
  let snel = $derived([['Half pak', p.pak / 2], ['1 pak', p.pak], ['2 pakken', p.pak * 2]].filter(([, x]) => p.eenheid !== 'st' || p.pak > 1 || x >= 1)), log = $derived(S.log.filter((x) => x.id === id).slice(0, 5));
  function bewaar() {
    const x = h.trim() === '' ? 0 : leesGetal(h); if (x === null || x < 0 || x > 1e5) return (fout = 'Vul een hoeveelheid in, of 0 als het op is.');
    zetVoorraad(id, x, 'aangepast'); if (x > 0) { const oud = S.voorraadinfo[id] ?? {}; S.voorraadinfo[id] = { ...(tot ? { tot } : {}), ...(gekocht ? { gekocht } : oud.gekocht ? { gekocht: oud.gekocht } : {}), ...(tot && tot === oud.tot && oud.geschat ? { geschat: true } : {}), ...(!tot && oud.tot && !i0.tot ? { tot: oud.tot, geschat: true } : {}), ...(plaats !== p.plaats ? { plaats } : {}) }; }
    sluit(); zeg(x > 0 ? 'Voorraad bewaard' : `${p.naam} is op`);
  }
</script>
<Vel titel={p.naam}><div class="pad vorm">
  <label class="veld">Hoeveel heb je, in {E}?<input bind:value={h} inputmode="decimal" maxlength="7" /><small>{pakTekst(p) ? `Een pak is ${pakTekst(p)}` : 'Per stuk'}</small></label>
  <div class="bs">{#each snel as [n, x]}<button class="chip" onclick={() => (h = komma(x))}>{n}</button>{/each}</div>
  <div class="rij2"><label class="veld">Goed tot<input type="date" bind:value={tot} />{#if i0.geschat && tot === i0.tot}<small>Geschat. Kijk op de verpakking.</small>{/if}</label><label class="veld">Gekocht op<input type="date" bind:value={gekocht} max={K.vandaag} /></label></div>
  <label class="veld">Ligt in<select bind:value={plaats}>{#each PLAATSEN as [k, n]}<option value={k}>{n}</option>{/each}</select></label>
  {#if S.voorraad[id]}<div>{#if weg}<div class="tkk"><label class="veld">Hoeveel gooi je weg, in {E}?<input bind:value={wegH} inputmode="decimal" maxlength="7" /></label><div class="bs"><button class="btn s" disabled={!(leesGetal(wegH) > 0)} onclick={() => { gooiWeg(id, leesGetal(wegH)); sluit(); }}>Noteer als weggegooid</button><button class="btn s lijn" onclick={() => (weg = false)}>Annuleer</button></div></div>{:else}<button class="btn s lijn" onclick={() => (weg = true)}>Weggooien</button>{/if}</div>{/if}
  <div class="tools"><button class="btn s lijn" onclick={() => open('product', { id })}>Prijs en voeding</button></div>
  {#if log.length}<div><h3>Laatste wijzigingen</h3><div class="grp mt">{#each log as x (x.nr)}<p class="sm" style="padding:10px 0"><span class="mut">{kort(x.dag)}</span> {x.reden}: van {x.van ? hoeveel(id, x.van) : 'niets'} naar {x.naar ? hoeveel(id, x.naar) : 'niets'}</p>{/each}</div></div>{/if}
</div>{#snippet voet()}<div class="grow">{#if fout}<p class="fout" role="alert" style="margin-bottom:10px">{fout}</p>{/if}<button class="btn breed" onclick={bewaar}>Bewaar</button></div>{/snippet}</Vel>
