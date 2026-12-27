<script>
  // Eigen recept maken, bewerken (id) of een kopie van een bestaand recept aanpassen (van).
  import Vel from './Vel.svelte';
  import { WEG } from '../lib/iconen.js';
  import { S, info, producten, recepten, open, zeg, bewaarRecept, nieuwEigenId } from '../lib/staat.svelte.js';
  import { KEUKENS, receptOk } from '../lib/eigen.js';
  import { leesTekst } from '../lib/invoer.js';
  import { MAAL, TOESTELLEN } from '../lib/teksten.js';
  import { komma, leesGetal } from '../lib/tekst.js';
  let { id = null, van = null } = $props();
  // svelte-ignore state_referenced_locally
  const b = recepten[id ?? van], n0 = S.personen;
  let naam = $state(b ? b.naam + (van ? ' (mijn versie)' : '') : ''), type = $state(b ? [...b.type] : ['avond']), minuten = $state(String(b?.minuten ?? 30)), dagen = $state(String(b?.bewaartDagen ?? 2)), keuken = $state(b?.keuken ?? 'Belgisch'), porties = $state(String(n0)), bron = $state(b?.bron ?? '');
  let toestel = $state(b ? [...new Set(b.toestellen[0] ?? [])] : ['kookplaat']), stappen = $state((b?.stappen ?? []).map((s) => s.tekst).join('\n')), plak = $state(''), fout = $state('');
  let ing = $state(b ? Object.entries(b.ingredienten).map(([i, h]) => ({ i, h: komma(h * n0) })) : [{ i: '', h: '' }]);
  const kies = Object.values(producten).sort((x, y) => x.naam.localeCompare(y.naam)), EENH = { g: 'gram', ml: 'ml', st: 'stuks' };
  let gemist = $state([]);
  function lees() {
    const l = leesTekst(plak, producten, info); gemist = l.filter((x) => !x.id).map((x) => x.regel);
    ing = [...ing.filter((x) => x.i), ...l.filter((x) => x.id).map((x) => ({ i: x.id, h: komma(x.h) }))]; if (!ing.length) ing = [{ i: '', h: '' }]; plak = '';
    zeg(`${l.length - gemist.length} van ${l.length} regels herkend. Kijk ze na.`);
  }
  function bewaar() {
    const p = leesGetal(porties), uit = {}; fout = '';
    if (naam.trim().length < 2) return (fout = 'Geef je recept een naam.');
    if (!type.length) return (fout = 'Kies minstens één moment: ontbijt, middag, snack, avond of dessert.');
    if (!(p >= 1 && p <= 50)) return (fout = 'Vul in voor hoeveel personen de hoeveelheden zijn.');
    for (const x of ing.filter((y) => y.i)) { const h = leesGetal(x.h); if (!(h > 0)) return (fout = `Vul de hoeveelheid in van ${producten[x.i].naam.toLowerCase()}.`); uit[x.i] = Math.round(((uit[x.i] ?? 0) + h / p) * 1000) / 1000; }
    if (!Object.keys(uit).length) return (fout = 'Voeg minstens één ingrediënt toe.');
    const st = stappen.split(/\n+/).map((t) => t.trim()).filter(Boolean), oud = b?.stappen ?? []; if (!st.length) return (fout = 'Schrijf minstens één stap.');
    if (bron.trim() && !/^https?:\/\//.test(bron.trim())) return (fout = 'Een link begint met https://');
    const r = receptOk({ id: id ?? nieuwEigenId(), naam, type: [...type], minuten: leesGetal(minuten), bewaartDagen: leesGetal(dagen) ?? 0, keuken, toestellen: toestel.length ? [[...toestel]] : [], ingredienten: uit, stappen: st.map((tekst) => { const s = oud.find((o) => o.tekst === tekst); return s?.timer ? { tekst, timer: s.timer } : { tekst }; }), bron: bron.trim() || undefined }, (i) => !!producten[i]);
    if (!r) return (fout = 'Controleer de bereidingstijd (1 tot 600 minuten), de bewaartijd (0 tot 30 dagen) en de hoeveelheden.');
    bewaarRecept(r); open('recept', { id: r.id }); zeg('Recept bewaard');
  }
  const wis = (l, x) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);
</script>
<Vel titel={id ? 'Recept bewerken' : 'Eigen recept'}><div class="pad vorm">
  <label class="veld">Naam<input bind:value={naam} maxlength="80" /></label>
  <div class="veld" role="group" aria-label="Wanneer eet je dit?">Wanneer eet je dit?<div class="bs">{#each Object.entries(MAAL) as [k, n]}<button class="chip" aria-pressed={type.includes(k)} onclick={() => (type = wis(type, k))}>{n}</button>{/each}</div></div>
  <div class="rij2"><label class="veld">Voor hoeveel personen?<input bind:value={porties} inputmode="numeric" maxlength="2" /></label><label class="veld">Minuten<input bind:value={minuten} inputmode="numeric" maxlength="3" /></label><label class="veld">Dagen houdbaar<input bind:value={dagen} inputmode="numeric" maxlength="2" /></label><label class="veld">Keuken<select bind:value={keuken}>{#each KEUKENS as k}<option>{k}</option>{/each}</select></label></div>
  <div><h3>Ingrediënten</h3>
    {#each ing as x, i}<div class="row" style="margin-top:8px"><span class="veld grow"><select bind:value={x.i} aria-label="Ingrediënt {i + 1}"><option value="">Kies een ingrediënt</option>{#each kies as p (p.id)}<option value={p.id}>{p.naam}</option>{/each}</select></span><span class="veld" style="width:84px"><input bind:value={x.h} inputmode="decimal" maxlength="7" aria-label="Hoeveelheid {i + 1}" /></span><span class="mut sm" style="width:44px">{x.i ? EENH[producten[x.i].eenheid] : ''}</span><button class="ib" aria-label="Verwijder ingrediënt {i + 1}" onclick={() => (ing = ing.filter((_, j) => j !== i))}>{@html WEG}</button></div>{/each}
    <div class="bs mt"><button class="btn s lijn" onclick={() => ing.push({ i: '', h: '' })}>Ingrediënt toevoegen</button><button class="btn s lijn" onclick={() => open('nieuwproduct')}>Staat het er niet bij?</button></div>
    <details class="meerd"><summary>Lijst plakken van een website of boek</summary><label class="veld">Eén ingrediënt per regel<textarea bind:value={plak} placeholder={'200 g spaghetti\n1 ui\n2 el olijfolie'}></textarea></label><button class="btn s mt" disabled={!plak.trim()} onclick={lees}>Herken ingrediënten</button></details>
    {#if gemist.length}<p class="fout mt">Niet herkend: {gemist.join('; ')}</p>{/if}</div>
  <label class="veld">Bereiding, één stap per regel<textarea bind:value={stappen} style="min-height:160px"></textarea><small>Neem je iets over uit een boek of site? Schrijf de stappen in je eigen woorden en zet de link hieronder.</small></label>
  <div class="veld" role="group" aria-label="Wat heb je nodig?">Wat heb je nodig?<div class="bs">{#each TOESTELLEN as [k, n]}<button class="chip" aria-pressed={toestel.includes(k)} onclick={() => (toestel = wis(toestel, k))}>{n}</button>{/each}</div></div>
  <label class="veld">Link naar de bron, als die er is<input bind:value={bron} type="url" maxlength="300" placeholder="https://" /></label>
</div>{#snippet voet()}<div class="grow">{#if fout}<p class="fout" role="alert" style="margin-bottom:10px">{fout}</p>{/if}<button class="btn breed" onclick={bewaar}>Bewaar recept</button></div>{/snippet}</Vel>
