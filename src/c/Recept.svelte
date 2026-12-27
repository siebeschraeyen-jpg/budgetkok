<script>
  import Vel from './Vel.svelte';
  import Icoon from './Icoon.svelte';
  import Foto from './Foto.svelte';
  import { X, HART, STER } from '../lib/iconen.js';
  import { S, K, info, producten, recepten, eur, hoeveel, open, sluit, inPlan, favoriet, portieKost, voedingVan, wissel, wisRecept, voedingsbron, prijsBron } from '../lib/staat.svelte.js';
  import { gebruiktToestel, isVeggie, ontbreekt } from '../lib/koken.js';
  import { inhoud, vervangers } from '../lib/maaltijd.js';
  import { ALLERGENEN, STOFFEN, allergenenVan, moeilijkheid, seizoen } from '../lib/voeding.js';
  import { TNAAM } from '../lib/teksten.js';
  import { mv, nl } from '../lib/tekst.js';
  let { id, plek = null } = $props();
  let basis = $derived(recepten[id]), r = $derived(K.recepten[id]), toestel = $derived(TNAAM[gebruiktToestel(r, S.toestellen)]);
  let m = $derived(plek ? S.plan?.maaltijden[plek.d]?.[plek.t] : null), klaar = $derived(m?.klaar);
  // svelte-ignore state_referenced_locally
  let los = $state(S.personen), ruil = $state(null);
  let n = $derived(m ? (m.p ?? S.personen) : los), ing = $derived(inhoud(r, m ?? { p: los }, S.personen));
  let mist = $derived(Object.fromEntries(ontbreekt({ ingredienten: ing }, S.voorraad, producten, K.prijzen).map((x) => [x.id, x])));
  let v = $derived(voedingVan(ing, n)), al = $derived(allergenenVan(ing, info)), onbekend = $derived(Object.keys(ing).filter((i) => info[i]?.onbekend)), sz = $derived(seizoen(ing, info, K.maand));
  let labels = $derived([basis.keuken, isVeggie({ ingredienten: ing }, producten) && 'Veggie', moeilijkheid(basis)[0].toUpperCase() + moeilijkheid(basis).slice(1), sz.past && 'In het seizoen', basis.eigen && 'Van jou'].filter(Boolean));
  let gewisseld = $derived(m?.wissel ? Object.entries(m.wissel) : []);
  const wis1 = (naar) => { wissel(plek.d, plek.t, ruil, naar); ruil = null; };
  const noteer = (e) => { const t = e.currentTarget.value.slice(0, 1000); if (t.trim()) S.notities[id] = t; else delete S.notities[id]; };
  const ster = (i) => { if (S.scores[id] === i) delete S.scores[id]; else S.scores[id] = i; };
</script>
{#if basis}<Vel>
  <div class="hero"><Foto {r} direct /><button class="ib sl" onclick={sluit} aria-label="Sluiten">{@html X}</button></div>
  <div class="pad rec">
    <h1>{r.naam}</h1>
    <p class="mut">{r.minuten} minuten, {toestel ? toestel.toLowerCase() : 'zonder toestel'}{r.bewaartDagen ? `, blijft ${mv(r.bewaartDagen, 'dag', 'dagen')} goed` : ''}<br>± {eur(portieKost(r))} per portie, geschat op wat je gebruikt</p>
    <div class="labs">{#each labels as l}<span class="lab">{l}</span>{/each}</div>
    <div class="bs mt"><button class="btn s lijn" aria-pressed={S.fav.includes(id)} onclick={() => favoriet(id)}>{@html HART}{S.fav.includes(id) ? 'Favoriet' : 'Bij favorieten'}</button><button class="btn s lijn" onclick={() => open('editor', { van: id })}>Eigen versie maken</button>{#if basis.eigen}<button class="btn s lijn" onclick={() => open('editor', { id })}>Bewerken</button><button class="btn s lijn" onclick={() => { if (wisRecept(id)) sluit(); }}>Verwijderen</button>{/if}</div>
    <div class="kop2 tus"><h3>Voor {mv(n, 'persoon', 'personen')}</h3>{#if !plek}<span class="row"><button class="btn s lijn" aria-label="Eén persoon minder" disabled={los <= 1} onclick={() => los--}>−</button><button class="btn s lijn" aria-label="Eén persoon meer" disabled={los >= 20} onclick={() => los++}>+</button></span>{:else if !klaar}<button class="lk" onclick={() => open('maaltijd', plek)}>Aanpassen</button>{/if}</div>
    <div class="grp">
      {#each Object.entries(ing) as [i, h] (i)}{@const van = gewisseld.find(([, b]) => b === i)?.[0] ?? i}
        <div class="kr laag"><Icoon n={producten[i].icoon} s="width:34px;height:34px" /><span class="grow"><b>{producten[i].naam}</b><br><span class="mut sm">{hoeveel(i, h)}{#if mist[i]}, te kopen voor {prijsBron(i, K.prijzen[i].winkel).zeker ? '' : '± '}{eur(mist[i].kost)}{:else}, in huis{/if}</span></span>
          {#if plek && !klaar}<button class="lk sm" aria-expanded={ruil === van} aria-label="{producten[i].naam} vervangen" onclick={() => (ruil = ruil === van ? null : van)}>Vervang</button>{/if}</div>
        {#if ruil === van}{@const opt = vervangers(van, producten, K.niet).filter((p) => p.id !== i)}<div class="bs" style="padding:12px 0">{#if van !== i}<button class="chip" onclick={() => wis1(van)}>Terug naar {producten[van].naam.toLowerCase()}</button>{/if}{#each opt.slice(0, 12) as p (p.id)}<button class="chip" onclick={() => wis1(p.id)}>{p.naam}{p.id in S.voorraad ? ', in huis' : ''}</button>{/each}<button class="chip" onclick={() => wis1(null)}>Laat weg</button></div>{/if}
      {/each}
      {#each gewisseld.filter(([, b]) => b === null) as [a] (a)}<div class="kr laag"><span class="grow mut"><s>{producten[a].naam}</s> laat je weg</span><button class="lk sm" onclick={() => wissel(plek.d, plek.t, a, a)}>Toch gebruiken</button></div>{/each}
    </div>
    {#if gewisseld.length}<p class="mut sm mt">Je verving iets. De stappen hieronder noemen nog het gewone ingrediënt.</p>{/if}

    <h3 class="tus">Allergenen</h3>
    {#if al.length}<div class="labs">{#each al as a}<span class="lab" class:let={S.allergie.includes(a)}>{ALLERGENEN[a]}</span>{/each}</div>{:else}<p>Geen van de 14 wettelijke allergenen gevonden in de gewone ingrediënten.</p>{/if}
    <p class="mut sm mt">{onbekend.length ? `Niet bekend voor ${onbekend.map((i) => producten[i].naam.toLowerCase()).join(', ')}. ` : ''}Merken verschillen en sporen staan hier niet bij. Controleer bij een allergie altijd de verpakking.</p>

    <h3 class="tus">Voeding per portie</h3>
    {#if v.dekking > 0.5}<div class="voed">{#each [['kcal', 'kcal'], ['eiwit', 'g eiwit'], ['koolhydraten', 'g koolhydr.'], ['vet', 'g vet']] as [k, t]}<div><b>{Math.round(v[k])}</b><span class="mut sm">{t}</span></div>{/each}</div>
      <details class="meerd"><summary>Alle waarden</summary><table class="tbl"><tbody>{#each STOFFEN as [k, t, e]}<tr><td>{t}</td><td class="r">{v.deels.includes(k) ? 'minstens ' : ''}{nl(v[k])} {e}</td></tr>{/each}</tbody></table></details>{/if}
    <p class="mut sm">{v.mist.length ? `Zonder ${v.mist.map((i) => producten[i].naam.toLowerCase()).join(', ')}, daarvoor zijn geen gegevens. ` : ''}Berekend met rauwe ingrediënten uit <a class="lnk" href={voedingsbron.url} target="_blank" rel="noopener noreferrer">{voedingsbron.naam}</a>{v.vergelijkbaar ? ', deels met een vergelijkbaar product of gemiddeld gewicht' : ''}. Een benadering, geen dieetadvies.</p>

    <h3 class="tus">Zo maak je het</h3>
    <ol class="stappen">{#each r.stappen as s}<li>{s.tekst}</li>{/each}</ol>
    {#if basis.bron}<p class="mt"><a class="lk" href={basis.bron} target="_blank" rel="noopener noreferrer">Bekijk de bron van dit recept</a></p>{/if}

    <h3 class="tus">Jouw score</h3>
    <div class="sterren" role="group" aria-label="Jouw score">{#each [1, 2, 3, 4, 5] as i}<button class:vol={i <= (S.scores[id] ?? 0)} aria-pressed={S.scores[id] === i} aria-label={mv(i, 'ster', 'sterren')} onclick={() => ster(i)}>{@html STER}</button>{/each}</div>
    <label class="veld mt">Notitie<textarea maxlength="1000" placeholder="Bijvoorbeeld: volgende keer minder zout" value={S.notities[id] ?? ''} onchange={noteer}></textarea></label>
  </div>
  {#snippet voet()}
    {#if plek && !klaar}<button class="btn ghost" onclick={() => open('keuze', plek)}>Iets anders</button>{/if}
    {#if !plek}<button class="btn ghost" onclick={() => { inPlan(basis); sluit(); }}>In mijn menu</button>{/if}
    <button class="btn" onclick={() => open('kook', { id, plek })}>{klaar ? 'Opnieuw koken' : 'Nu koken'}</button>
  {/snippet}
</Vel>{/if}
