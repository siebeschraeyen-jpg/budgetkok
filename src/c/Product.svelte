<script>
  import Vel from './Vel.svelte';
  import { S, K, info, producten, factoren, eur, pakTekst, open, sluit, zeg, prijs, prijsBron, zetPrijs, voedingsbron, wissel } from '../lib/staat.svelte.js';
  import { eenheidsprijs } from '../lib/winkelvergelijk.js';
  import { vervangers } from '../lib/maaltijd.js';
  import { ALLERGENEN, STOFFEN } from '../lib/voeding.js';
  import { TYPES } from '../lib/planner.js';
  import { komma, leesGetal, nl } from '../lib/tekst.js';
  let { id, lijst = false } = $props();
  // svelte-ignore state_referenced_locally
  const p = producten[id], mijn = S.winkels.length ? [...S.winkels] : Object.keys(factoren);
  let alle = $state(false), winkels = $derived(alle ? [...mijn, ...Object.keys(factoren).filter((w) => !mijn.includes(w))] : mijn);
  let in_ = $state(Object.fromEntries(Object.keys(factoren).map((w) => [w, komma(S.prijzen[id]?.[w])]))), fout = $state('');
  const per = (w) => { const x = prijs(p, w); if (!Number.isFinite(x)) return ''; const e = eenheidsprijs(p, x); return `${eur(e.x)} per ${e.per}`; };
  function bewaar() {
    const nieuw = []; for (const w of Object.keys(factoren)) { const t = in_[w].trim(), oud = komma(S.prijzen[id]?.[w]); if (t === oud) continue; const x = leesGetal(t); if (t && !(x > 0 && x <= 1000)) return (fout = `De prijs bij ${w} klopt niet.`); nieuw.push([w, t ? x : null]); }
    for (const [w, x] of nieuw) if (x) zetPrijs(id, w, x); else { delete S.prijzen[id][w]; if (S.prijsdatum[id]) delete S.prijsdatum[id][w]; if (!Object.keys(S.prijzen[id]).length) delete S.prijzen[id]; }
    sluit(); if (nieuw.length) zeg('Prijs bewaard');
  }
  const niet = (w) => { const l = S.nietbij[id] ?? []; const n = l.includes(w) ? l.filter((x) => x !== w) : [...l, w]; if (n.length) S.nietbij[id] = n; else delete S.nietbij[id]; };
  // Goedkopere vervangers: enkel dezelfde soort en eenheid, vergeleken per kilo, liter of stuk.
  let hier = $derived(eenheidsprijs(p, K.prijzen[id].prijs)), anders = $derived(vervangers(id, producten, K.niet).map((x) => ({ x, e: eenheidsprijs(x, K.prijzen[x.id].prijs) })).filter((y) => y.e.x < hier.x * 0.95).sort((a, b) => a.e.x - b.e.x).slice(0, 5));
  let plekken = $derived(lijst && S.plan ? S.plan.maaltijden.flatMap((dag, d) => (d < K.vanaf ? [] : TYPES.filter((t) => dag[t]?.r && !dag[t].klaar && (id in K.recepten[dag[t].r].ingredienten) && !(dag[t].wissel && id in dag[t].wissel)).map((t) => [d, t]))) : []);
  const ruil = (naar) => { for (const [d, t] of plekken) wissel(d, t, id, naar); sluit(); zeg(`${producten[naar].naam} in plaats van ${p.naam.toLowerCase()}`); };
  let x = $derived(info[id]);
</script>
<Vel titel={p.naam}><div class="pad" style="padding-bottom:20px">
  <p class="mut">{p.afdeling}{pakTekst(p) ? `, per pak van ${pakTekst(p)}` : ', per stuk'}</p>
  <h3 class="tus">Prijs per winkel</h3>
  <div class="grp">{#each winkels as w (w)}{@const b = prijsBron(id, w)}{@const uit = S.nietbij[id]?.includes(w)}<div class="kr laag"><span class="grow"><b>{w}</b><br>{#if uit}<span class="mut sm">Niet te koop</span>{:else}<span class="badge {b.soort === 'vers' ? 'vers' : b.soort === 'oud' ? 'oud' : b.soort === 'eigen' ? 'eigen' : ''}">{b.tekst}</span><br><span class="mut sm">{per(w)}</span>{/if}<br><button class="lk sm" onclick={() => niet(w)}>{uit ? 'Toch te koop' : 'Niet te koop hier'}</button></span>{#if !uit}<label class="pin">€<input bind:value={in_[w]} inputmode="decimal" maxlength="6" placeholder={b.soort === 'geschat' ? komma(prijs(p, w)) : ''} aria-label="Jouw prijs bij {w}" /></label>{/if}</div>{/each}</div>
  {#if !alle && winkels.length < Object.keys(factoren).length}<button class="lk" onclick={() => (alle = true)}>Toon alle winkels</button>{/if}
  <p class="mut sm mt">Grijze bedragen zijn schattingen. Vul in wat je echt betaalde. Maak een veld leeg om terug te gaan naar de schatting.</p>
  {#if anders.length}<h3 class="tus">Goedkoper per {hier.per}</h3><div class="grp">{#each anders as { x: a, e } (a.id)}<div class="kr laag"><span class="grow"><b>{a.naam}</b><br><span class="mut sm">± {eur(e.x)} per {e.per}, in plaats van ± {eur(hier.x)}</span></span>{#if plekken.length}<button class="btn s lijn" onclick={() => ruil(a.id)}>Gebruik dit</button>{/if}</div>{/each}</div><p class="mut sm mt">Een ander product smaakt en kookt anders. Vergeleken op prijs per {hier.per}, niet op kwaliteit.</p>{/if}
  {#if x?.per100}<h3 class="tus">Voeding per 100 g</h3><table class="tbl"><tbody>{#each STOFFEN.filter(([k]) => x.per100[k] !== undefined) as [k, t, e]}<tr><td>{t}</td><td class="r">{nl(x.per100[k])} {e}</td></tr>{/each}</tbody></table>
    <p class="mut sm mt">Bron: {p.eigen ? (p.bron ?? 'zelf ingegeven') : voedingsbron.naam}{x.usda ? `, “${x.usda}”` : ''}{x.vergelijkbaar ? ' (vergelijkbaar product)' : ''}</p>{:else}<h3 class="tus">Voeding</h3><p class="mut">Voor dit product hebben we geen voedingswaarden.</p>{/if}
  <h3 class="tus">Allergenen</h3><p>{x?.allergenen?.length ? x.allergenen.map((a) => ALLERGENEN[a]).join(', ') : x?.onbekend ? 'Niet bekend. Kijk op de verpakking.' : 'Geen bekend. Kijk bij een allergie altijd op de verpakking.'}</p>
  {#if p.eigen}<button class="btn s lijn mt" onclick={() => open('nieuwproduct', { id })}>Product bewerken</button>{/if}
</div>{#snippet voet()}<div class="grow">{#if fout}<p class="fout" role="alert" style="margin-bottom:10px">{fout}</p>{/if}<button class="btn breed" onclick={bewaar}>Bewaar</button></div>{/snippet}</Vel>
