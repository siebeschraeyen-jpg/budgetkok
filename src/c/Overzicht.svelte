<script>
  import Foto from './Foto.svelte';
  import Kaartje from './Kaartje.svelte';
  import Grafiek from './Grafiek.svelte';
  import { S, K, ui, producten, eur, eurKort, open, naar, maandOverzicht, losVoor, vergelijkWinkels, extraSom, hoeveel, voedingVan, inhoudVan } from '../lib/staat.svelte.js';
  import { maaltijdKost, TYPES } from '../lib/planner.js';
  import { reeks, periode } from '../lib/analyse.js';
  import { tel } from '../lib/geld.js';
  import { maandVan } from '../lib/maand.js';
  import { plusDagen, toon } from '../lib/datum.js';
  import { dagNaam, groet, kort, mv, vervalt } from '../lib/tekst.js';
  import { MAAL } from '../lib/teksten.js';
  const nu = new Date();
  let p = $derived(S.plan && !K.voorbij ? S.plan : null);
  let straks = $derived(p ? p.maaltijden.flatMap((dag, d) => (d < K.vanaf ? [] : TYPES.filter((t) => dag[t]?.r && !dag[t].klaar).map((t) => ({ d, t, m: dag[t], r: K.recepten[dag[t].r] })))) : []);
  let eerst = $derived(straks[0]), kost = $derived(eerst ? maaltijdKost(eerst.r, K.som.eenheidskost, eerst.m, S.personen) : 0);
  let v = $derived(eerst ? voedingVan(inhoudVan(eerst.m), eerst.m.p ?? S.personen) : null);
  // Per dag het hoofdgerecht: avond, anders middag, anders wat er wel is.
  let week = $derived(p ? p.maaltijden.map((dag, d) => { const t = ['avond', 'middag', 'ontbijt', 'snack', 'dessert'].find((x) => dag[x]); return { d, t, m: dag[t] }; }).slice(Math.max(0, Math.min(K.vanaf, p.dagen - 7)), Math.max(7, K.vanaf + 7)) : []);
  let mnd = $derived(maandVan(K.vandaag)), o = $derived(maandOverzicht(mnd));
  let los = $derived(tel(losVoor(null), (g) => g.kost)), nogKopen = $derived(Math.max(0, o.gepland - los));
  let weg = $derived(o.budget ? (x) => `${Math.max(0, Math.min(100, (x / o.budget) * 100))}%` : () => '0');
  let open_ = $derived(K.som?.items ?? []), extra = $derived(S.extra.filter((x) => !x.af)), verg = $derived(Object.keys(K.mand).length ? vergelijkWinkels() : []), beste = $derived(verg[0]), samen = $derived(verg.filter((x) => x.volledig && x.totaal === beste.totaal).map((x) => x.winkel).join(' en '));
  let bijna = $derived(K.bijnaOp), week12 = $derived(reeks(S.tickets, periode('kwartaal', K.vandaag)));
</script>
<div class="scr"><div class="ovz">
  <header class="groet"><p class="mut">{toon(K.vandaag, { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1>{groet(nu.getHours())}! {p ? 'Dit staat er op het menu.' : 'Klaar om je week slim te plannen?'}</h1>
    <div class="acties">{#if p}<button class="btn s" onclick={() => naar('lijst')}>Naar mijn boodschappen</button>{:else}<button class="btn" onclick={() => open('start')}>Stel mijn menu samen</button>{/if}<button class="btn s lijn" onclick={() => open('ticket', { maand: null })}>Aankoop ingeven</button>{#if p}<button class="btn s lijn" onclick={() => open('besparen')}>Bespaar op dit menu</button>{/if}</div></header>

  <div class="nu">
    {#if eerst}
      <button class="mf" onclick={() => open('recept', { id: eerst.r.id, plek: { d: eerst.d, t: eerst.t } })}><Foto r={eerst.r} direct /><span class="vh">Bekijk {eerst.r.naam}</span>{#if kost > 0.004}<Kaartje x={kost} />{/if}</button>
      <div><p class="mut">{MAAL[eerst.t]} {dagNaam(plusDagen(p.start, eerst.d), K.vandaag)}</p><h2>{eerst.r.naam}</h2><p class="mut">{eerst.r.minuten} minuten, voor {mv(eerst.m.p ?? S.personen, 'persoon', 'personen')}{#if v.kcal && !v.mist.length}<br>{Math.round(v.kcal)} kcal en {Math.round(v.eiwit)} g eiwit per portie{/if}</p>
        <div class="bs mt"><button class="btn s" onclick={() => open('kook', { id: eerst.r.id, plek: { d: eerst.d, t: eerst.t } })}>Nu koken</button><button class="btn s lijn" onclick={() => open('keuze', { d: eerst.d, t: eerst.t })}>Iets anders</button></div>
        {#if straks[1]}<p class="sm mut mt2">Daarna: {straks.slice(1, 3).map((x) => x.r.naam).join(', ')}</p>{/if}</div>
    {:else}<div><h2>{S.plan ? 'Je vorige menu is klaar' : 'Nog geen menu'}</h2><p class="mut">Kies je winkel, voor hoeveel mensen je kookt en wat het mag kosten. Je menu en je lijst volgen vanzelf.</p></div>{/if}
  </div>

  {#if week.length > 1}<section><div class="kop2"><h2>Je week</h2><button class="lk" onclick={() => naar('plan')}>Weekmenu openen</button></div>
    <div class="strook">{#each week as x (x.d)}{@const r = x.m?.r && K.recepten[x.m.r]}<button class:nudag={x.d === K.vanaf} class:weg={x.d < K.vanaf} onclick={() => (r ? open('recept', { id: r.id, plek: { d: x.d, t: x.t } }) : naar('plan'))}>{#if r}<Foto {r} />{:else}<span class="foto" style="background:var(--vlak)"></span>{/if}<b>{dagNaam(plusDagen(p.start, x.d), K.vandaag)}</b><span class="sm mut">{r ? r.naam : x.m?.uit ? 'Niet thuis' : 'Nog leeg'}</span></button>{/each}</div></section>{/if}

  <div class="trio">
    <section><div class="kop2"><h2>Budget in {toon(K.vandaag, { month: 'long' })}</h2><button class="lk" onclick={() => naar('budget')}>Bekijk</button></div>
      {#if o.budget === null}<p class="mut">Kies een maandbudget, dan zie je hier wat je nog kan uitgeven.</p><button class="btn s mt" onclick={() => naar('budget')}>Maandbudget kiezen</button>
      {:else}<p class="cijfer" class:rood={o.over < 0}>{eur(Math.abs(o.over))}<small>{o.over < 0 ? 'te veel uitgegeven' : 'over'} van {eurKort(o.budget)}{o.over > 0 ? `, dat is ${eur(o.perDag)} per dag` : ''}</small></p>
        <span class="meter" class:over={o.over < 0}><i style="width:{weg(o.uitgegeven)}"></i><i class="s" style="width:{weg(los)}"></i><i class="g" style="width:{weg(nogKopen)}"></i></span>
        <dl class="boek"><div><dt><i></i>Betaald</dt><dd>{eur(o.uitgegeven)}</dd></div>{#if los}<div><dt><i class="s"></i>In je kar, zonder kasticket</dt><dd>± {eur(los)}</dd></div>{/if}<div><dt><i class="g"></i>Nog gepland, geschat</dt><dd>± {eur(nogKopen)}</dd></div></dl>{/if}</section>

    <section><div class="kop2"><h2>Boodschappen</h2><button class="lk" onclick={() => naar('lijst')}>Bekijk</button></div>
      {#if open_.length || extra.length}<p class="cijfer">{open_.length + extra.length}<small>nog te kopen, geschat op {eur(tel([K.som?.totaal ?? 0, extraSom(extra)]))}</small></p>
        {#if beste?.volledig}<p class="mt">Geschat het voordeligst bij <b>{samen}</b>, ± {eur(beste.totaal)} voor je hele lijst.</p>{/if}<button class="btn s lijn mt" onclick={() => naar('winkels')}>Vergelijk winkels</button>
      {:else}<p class="mut">{S.plan ? 'Alles is in huis.' : 'Je lijst volgt vanzelf uit je menu.'}</p>{/if}</section>

    <section><div class="kop2"><h2>Eerst opeten</h2><button class="lk" onclick={() => naar('voorraad')}>Voorraad</button></div>
      {#if bijna.length}<dl class="boek" style="margin:0">{#each bijna.slice(0, 5) as x (x.id)}<div><dt>{producten[x.id].naam}</dt><dd class:rood={x.over < 0} class:let={x.over >= 0}>{vervalt(x.over)}</dd></div>{/each}</dl><button class="btn s lijn mt" onclick={() => { ui.filter = { nu: true }; naar('recepten'); }}>Recepten met je voorraad</button>
      {:else}<p class="mut">{Object.keys(S.voorraad).length ? 'Niets vervalt in de komende dagen.' : 'Vul je voorraad in, dan zie je hier wat eerst op moet.'}</p>{/if}
      {#if p?.bespaard > 0.5}<p class="mt">Je menu gebruikt voor ± {eur(p.bespaard)} aan eten dat je al had.</p>{/if}</section>
  </div>

  {#if S.tickets.length}<section><div class="kop2"><h2>Betaald per week</h2><button class="lk" onclick={() => naar('analyse')}>Meer cijfers</button></div><Grafiek data={week12.map((x) => ({ naam: `Week van ${kort(x.k)}`, as: toon(x.k, { day: 'numeric', month: 'short' }), y: x.bedrag }))} titel="Betaald per week, laatste 12 weken" /></section>{/if}
</div></div>
