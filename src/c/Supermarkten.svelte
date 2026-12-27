<script>
  import { S, K, producten, factoren, eur, open, naar, prijs, prijsBron, vergelijkWinkels, vergelijkTwee } from '../lib/staat.svelte.js';
  import { mv, komma, leesGetal } from '../lib/tekst.js';
  // Zonder open lijst vergelijken we een vast mandje met gewone producten.
  const VAST = ['melk', 'ei', 'brood', 'pasta', 'rijst', 'kaas', 'boter', 'tomaat', 'ui', 'patat', 'kip', 'gehakt', 'yoghurt', 'appel', 'banaan'].filter((i) => producten[i]);
  let leeg = $derived(!Object.keys(K.mand).length), mand = $derived(leeg ? Object.fromEntries(VAST.map((i) => [i, 1])) : K.mand), n = $derived(Object.keys(mand).length);
  let w = $derived(vergelijkWinkels(mand)), twee = $derived(vergelijkTwee(mand)), vol = $derived(w.filter((x) => x.volledig)), duur = $derived(vol.at(-1)), zeker = $derived(w[0]?.volledig && vol.every((x) => !x.geschat));
  const eerst = (x) => x.volledig && w[0].volledig && x.totaal === w[0].totaal;
  let kijk = $state(null), rit = $state(komma(S.ritkost)), eigen = $derived(Object.values(S.prijzen).reduce((s, p) => s + Object.keys(p).length, 0));
</script>
<div class="scr"><div class="top smal"><h1>Winkels</h1><button class="btn s lijn" onclick={() => open('winkels')}>Mijn winkels</button></div>
  <div class="pad smal">
    <p class="lead">{leeg ? `Je lijst is leeg. Dit is een vergelijking van ${n} gewone producten.` : `Wat je boodschappenlijst van ${mv(n, 'product', 'producten')} ongeveer kost per winkel.`}</p>
    <div class="warn mt2"><h3>{zeker ? 'Alle prijzen zijn door jou bevestigd' : 'Dit zijn vooral schattingen'}</h3><p class="sm">{zeker ? 'Ze zijn hoogstens 30 dagen oud.' : 'De Belgische winkels geven hun prijzen niet vrij voor apps zoals deze. SmartPlate schat ze met een richtprijs en het prijsniveau van de winkel. Vul zelf prijzen in van je kasticket, dan wordt de vergelijking juister.'}</p></div>
    <table class="tbl"><thead><tr><th>Winkel</th><th>Prijzen</th><th class="r">Totaal</th></tr></thead><tbody>
      {#each w as x (x.winkel)}<tr class:top1={eerst(x)}><td><b>{x.winkel}</b>{#if eerst(x)}<br><span class="sm">{zeker ? 'Voordeligst' : 'Geschat het voordeligst'}</span>{/if}{#if S.winkels.includes(x.winkel)}<br><span class="mut sm">Jouw winkel</span>{/if}</td>
        <td><button class="lk sm" aria-expanded={kijk === x.winkel} onclick={() => (kijk = kijk === x.winkel ? null : x.winkel)}>{x.bevestigd ? `${x.bevestigd} van ${n} bevestigd` : 'Geschat'}</button>{#if x.mist.length}<br><span class="sm rood">{mv(x.mist.length, 'product', 'producten')} niet te koop</span>{/if}</td>
        <td class="r"><b>{x.geschat ? '± ' : ''}{eur(x.totaal)}</b>{#if x.volledig && !eerst(x) && w[0].volledig}<br><span class="mut sm">{eur(x.totaal - w[0].totaal)} meer</span>{/if}</td></tr>
        {#if kijk === x.winkel}<tr><td colspan="3"><div class="grp">{#each Object.entries(mand) as [id, a] (id)}{@const p = prijs(producten[id], x.winkel)}{@const b = prijsBron(id, x.winkel)}<button class="kr laag" onclick={() => open('product', { id })}><span class="grow"><b>{a} × {producten[id].naam.toLowerCase()}</b><br><span class="badge {b.soort === 'vers' ? 'vers' : b.soort === 'oud' ? 'oud' : b.soort === 'eigen' ? 'eigen' : ''}">{b.tekst}</span></span><b>{Number.isFinite(p) ? eur(p * a) : 'Niet te koop'}</b></button>{/each}</div></td></tr>{/if}{/each}</tbody></table>
    {#if duur && vol.length > 1}<p class="mut sm mt">Een winkel waar iets ontbreekt, staat onderaan en telt niet mee als voordeligst. Verschil tussen de duurste en de voordeligste volledige winkel: ± {eur(duur.totaal - vol[0].totaal)}.</p>{/if}
    <h2 class="tus">Loont een tweede winkel?</h2>
    {#if twee?.winst > 0}<p><b>{twee.winkels.join(' en ')}</b> samen kosten ± {eur(twee.totaal)}. Dat is {eur(twee.winst)} minder dan alles bij {twee.een}. {twee.loont ? `Na je extra rit hou je ± ${eur(twee.netto)} over.` : 'Dat is minder dan je extra rit kost, dus één winkel is voordeliger.'}</p>{:else}<p>Nee. Volgens deze prijzen win je niets met een tweede winkel.</p>{/if}
    <label class="veld mt" style="max-width:260px">Wat kost een extra rit je?<input bind:value={rit} inputmode="decimal" maxlength="5" onchange={() => { const x = leesGetal(rit); if (x !== null && x >= 0) S.ritkost = x; rit = komma(S.ritkost); }} /><small>In euro: brandstof, bus of je tijd</small></label>
    <h2 class="tus">Prijzen</h2><p class="mut">{eigen ? `Je gaf zelf ${mv(eigen, 'prijs', 'prijzen')} in. Na 30 dagen vragen we om ze na te kijken.` : 'Je gaf nog geen eigen prijzen in.'}</p>
    <div class="tools mt"><button class="btn s" onclick={() => open('prijzen')}>Prijzen ingeven</button><button class="btn s lijn" onclick={() => naar('lijst')}>Naar mijn lijst</button></div><div class="ruimte"></div>
  </div></div>
