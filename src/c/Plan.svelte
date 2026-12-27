<script>
  import Foto from './Foto.svelte';
  import Kaartje from './Kaartje.svelte';
  import { SLOT, WISSEL, PUNTEN } from '../lib/iconen.js';
  import { S, K, ui, eur, eurKort, open, plan, zeg, naar, naarDag, weerThuis, wisMenu, voedingVan, inhoudVan } from '../lib/staat.svelte.js';
  import { maaltijdKost } from '../lib/planner.js';
  import { plusDagen, toon } from '../lib/datum.js';
  import { dagNaam, kort, mv } from '../lib/tekst.js';
  import { MAAL } from '../lib/teksten.js';
  import { STRATEGIE } from '../lib/strategie.js';
  let p = $derived(S.plan), over = $derived(K.totaal > K.budget + 0.001);
  let dagen = $derived(p ? p.maaltijden.map((dag, d) => ({ d, dag, weg: d < K.vanaf })) : []);
  let straks = $derived(dagen.filter((x) => !x.weg)), voorbij = $derived(dagen.filter((x) => x.weg));
  let plat = $derived(p?.eten.length === 1); // één maaltijd per dag: grote kaarten in plaats van rijen per dag
  const kost = (m) => (m?.r ? maaltijdKost(K.recepten[m.r], K.som.eenheidskost, m, S.personen) : 0);
  const kcal = (dag) => { let s = 0; for (const t of p.eten) { if (!dag[t]?.r) return 0; const v = voedingVan(inhoudVan(dag[t]), dag[t].p ?? S.personen); if (v.mist.length) return 0; s += v.kcal; } return Math.round(s); };
  const anders = async () => { if (await plan()) zeg('Nieuwe gerechten gekozen'); };
  // Slepen op computer: een maaltijd naar een andere dag.
  let sleep = $state(null);
  const laat = (e, d, t) => { e.preventDefault(); if (sleep && sleep.t === t && sleep.d !== d) naarDag(sleep.d, d, t); sleep = null; };
</script>
{#snippet foto(m, d, t, r, weg, direct)}{@const k = kost(m)}<button class="mf" draggable={!weg && !m.klaar} ondragstart={() => (sleep = { d, t })} ondragend={() => (sleep = null)} onclick={() => open('recept', { id: r.id, plek: { d, t } })}><Foto {r} {direct} /><span class="vh">Bekijk {r.naam}</span>{#if !weg && !m.klaar && plat}{#if k > 0.004}<Kaartje x={k} />{:else}<span class="tag huis">In huis</span>{/if}{/if}</button>{/snippet}
{#snippet meta(m, r)}{m.klaar ? 'Gekookt' : `${r.minuten} min`}{m.p ? `, voor ${m.p}` : ''}{m.wissel ? ', aangepast' : ''}{/snippet}
{#snippet uit(d, t)}<div class="leegp"><span><b>{MAAL[t]}</b><br><span class="mut sm">Niet thuis</span></span>{#if d >= K.vanaf}<button class="btn s lijn" disabled={ui.bezig} onclick={() => weerThuis(d, t)}>Toch thuis</button>{/if}</div>{/snippet}
{#snippet geen(d, t)}<div class="leegp"><span><b>{MAAL[t]}</b><br><span class="mut sm">Geen gerecht past bij je voorkeuren</span></span><button class="btn s lijn" onclick={() => open('voorkeur')}>Voorkeuren</button></div>{/snippet}
<div class="scr">
  {#if !p}
    <div class="top"><h1>Weekmenu</h1></div><div class="pad leeg"><p class="lead">Je hebt nog geen menu.{S.wacht.length ? ` ${S.wacht.length} gekozen ${S.wacht.length > 1 ? 'gerechten komen' : 'gerecht komt'} er meteen in.` : ''}</p><button class="btn" onclick={() => open('start')}>Stel mijn menu samen</button></div>
  {:else}
    <header class="mh">
      <div><h1>Weekmenu</h1><p class="mut">{kort(p.start)} tot {kort(plusDagen(p.start, p.dagen - 1))}, {mv(S.personen, 'persoon', 'personen')}<br>{p.winkels.join(' en ')}, {STRATEGIE[S.strategie][0].toLowerCase()}</p></div>
      <button class="bdg" onclick={() => open('budget')}><span class="bt"><span class="cijfer">{eur(K.totaal)}</span><span class="sm">geschat, van {eurKort(K.budget)}<br><u>Aanpassen</u></span></span><span class="meter" class:over><i style="width:{Math.min(100, (K.totaal / (K.budget || 1)) * 100)}%"></i></span>
        <span class="sm mut">{over ? `${eur(K.totaal - K.budget)} te veel` : `${eur(K.budget - K.totaal)} over`}{p.bespaard > 0.005 ? `, ${eur(p.bespaard)} uit je voorraad` : ''}</span></button>
    </header>
    <div class="pad">
      {#if !K.voorbij}<div class="tools" style="margin-bottom:24px"><button class="btn s" onclick={() => naar('lijst')}>Naar mijn boodschappen</button><button class="btn s lijn" onclick={() => open('besparen')}>Goedkoper maken</button><button class="btn s lijn" onclick={() => open('voorkeur')}>Voorkeuren</button><button class="btn s lijn" disabled={ui.bezig} onclick={anders}>{ui.bezig ? 'Even zoeken…' : 'Andere gerechten'}</button></div>{/if}
      {#if K.voorbij}<div class="warn"><h3>Dit menu is voorbij</h3><p class="sm">Maak een nieuw menu met wat je nog in huis hebt.</p><button class="btn s" onclick={() => open('start')}>Nieuw menu</button></div>
      {:else if over}<div class="warn"><h3>Je komt {eur(K.totaal - K.budget)} tekort</h3><p class="sm">Dit menu kost meer dan {eur(K.budget)}. Dit helpt:</p><div class="bs"><button class="btn s" onclick={() => open('besparen')}>Bekijk goedkopere gerechten</button><button class="btn s lijn" disabled={ui.bezig} onclick={() => plan()}>Reken alles opnieuw</button><button class="btn s lijn" onclick={() => open('budget')}>Budget of dagen</button><button class="btn s lijn" onclick={() => open('winkels')}>Andere winkel</button></div></div>{/if}
      {#if plat}{@const t = p.eten[0]}
        <div class="menu">{#each straks as x, i (x.d)}{@const m = x.dag[t]}{@const r = m?.r && K.recepten[m.r]}
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <div class="vakje" ondragover={(e) => sleep && e.preventDefault()} ondrop={(e) => laat(e, x.d, t)}>{#if m?.uit}<p class="dag">{dagNaam(plusDagen(p.start, x.d), K.vandaag)}</p>{@render uit(x.d, t)}{:else if !r}<p class="dag">{dagNaam(plusDagen(p.start, x.d), K.vandaag)}</p>{@render geen(x.d, t)}{:else}
          <article class="mc" class:groot={i === 0 && !m.klaar} class:weg={m.klaar}>{@render foto(m, x.d, t, r, false, i === 0)}
            <div class="mi"><p class="dag">{dagNaam(plusDagen(p.start, x.d), K.vandaag)}</p><h3>{r.naam}</h3><p class="mut sm">{@render meta(m, r)}</p>
              {#if !m.klaar}<div class="act"><button class="btn s lijn" onclick={() => open('keuze', { d: x.d, t })}>{@html WISSEL}Iets anders</button><button class="btn s lijn vast" aria-pressed={!!m.vast} aria-label="{r.naam} vastzetten" onclick={() => { m.vast = !m.vast; zeg(m.vast ? 'Blijft in je menu' : 'Mag weer wisselen'); }}>{@html SLOT}<span>Houden</span></button><button class="btn s lijn" aria-label="Meer keuzes voor {r.naam}" onclick={() => open('maaltijd', { d: x.d, t })}>{@html PUNTEN}</button></div>{/if}</div></article>{/if}</div>{/each}</div>
      {:else}
        <div class="dagen">{#each straks as x (x.d)}{@const c = p.eten.reduce((s, t) => s + (x.dag[t]?.klaar ? 0 : kost(x.dag[t])), 0)}{@const e = kcal(x.dag)}
          <section class="dagr"><header><h2>{dagNaam(plusDagen(p.start, x.d), K.vandaag)}</h2><span class="mut sm">{toon(plusDagen(p.start, x.d), { day: 'numeric', month: 'long' })}</span><span class="mut sm">± {eur(c)}</span>{#if e}<span class="mut sm">{e} kcal</span>{/if}</header>
            <div class="dagm">{#each p.eten as t (t)}{@const m = x.dag[t]}{@const r = m?.r && K.recepten[m.r]}
              <!-- svelte-ignore a11y_no_static_element_interactions -->
              <div ondragover={(ev) => sleep?.t === t && ev.preventDefault()} ondrop={(ev) => laat(ev, x.d, t)}>{#if m?.uit}{@render uit(x.d, t)}{:else if !r}{@render geen(x.d, t)}{:else}<article class="ml" class:weg={m.klaar}>{@render foto(m, x.d, t, r, false, false)}<div><p class="mut sm">{MAAL[t]}{m.vast ? ', blijft staan' : ''}</p><h3>{r.naam}</h3><p class="mut sm">{@render meta(m, r)}</p></div>{#if !m.klaar}<button class="ib" aria-label="Keuzes voor {r.naam}" onclick={() => open('maaltijd', { d: x.d, t })}>{@html PUNTEN}</button>{/if}</article>{/if}</div>{/each}</div></section>{/each}</div>
      {/if}
      {#if !K.voorbij}<p class="mut sm noot">Wat je op Houden zet, blijft staan als je andere gerechten vraagt. Bedragen zijn schattingen: het echte bedrag staat op je kasticket.</p>{/if}
      <div class="tools"><button class="btn s lijn" onclick={() => open('start')}>Nieuw menu</button><button class="btn s lijn" onclick={wisMenu}>Menu wissen</button></div>
      {#if voorbij.length}<details class="meerd mt"><summary>Al voorbij, {mv(voorbij.length, 'dag', 'dagen')}</summary>{#each voorbij as x (x.d)}<p class="sm" style="padding:6px 0"><b>{kort(plusDagen(p.start, x.d))}</b> {p.eten.map((t) => (x.dag[t]?.r ? K.recepten[x.dag[t].r].naam : null)).filter(Boolean).join(', ') || 'Niet thuis'}</p>{/each}</details>{/if}
      <div class="ruimte"></div>
    </div>
  {/if}
</div>
