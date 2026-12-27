<script>
  // Concrete manieren om dit menu goedkoper te maken. Elke wissel wordt pas toegepast als je tikt.
  import Vel from './Vel.svelte';
  import Foto from './Foto.svelte';
  import { S, K, eur, open, sluit, besparingen, kies, vergelijkWinkels, vergelijkTwee, naar } from '../lib/staat.svelte.js';
  import { plusDagen } from '../lib/datum.js';
  import { dagNaam } from '../lib/tekst.js';
  let l = $derived(besparingen()), w = $derived(Object.keys(K.mand).length ? vergelijkWinkels() : []), twee = $derived(Object.keys(K.mand).length ? vergelijkTwee() : null);
  let nu = $derived(K.som?.totaal ?? 0), beste = $derived(w[0]?.volledig && w[0].totaal < nu - 0.5 && !(S.plan?.winkels.length === 1 && S.plan.winkels[0] === w[0].winkel) ? w[0] : null);
</script>
<Vel titel="Bespaar op je menu"><div class="pad" style="padding-bottom:28px">
  <p class="mut">Je lijst kost nu ongeveer {eur(nu)}. Het verschil is berekend op je hele winkelmand, met hele verpakkingen. Prijzen zijn schattingen, behalve die je zelf ingaf.</p>
  <h3 class="tus">Een ander gerecht</h3>
  {#if l.length}<div class="grp">{#each l as x (x.d + x.t)}{@const r = K.recepten[x.naar]}<div class="kr"><span style="width:64px;height:64px;flex:none;border-radius:8px;overflow:hidden"><Foto {r} /></span><span class="grow"><b>{r.naam}</b><br><span class="mut sm">In plaats van {K.recepten[x.van].naam.toLowerCase()}, {dagNaam(plusDagen(S.plan.start, x.d), K.vandaag)}</span></span><button class="btn s" onclick={() => kies(x.d, x.t, x.naar)}>± {eur(x.winst)} minder</button></div>{/each}</div>
  {:else}<p>Er is geen wissel gevonden die meer dan 50 cent bespaart. Gerechten die je op Houden zette, blijven buiten beschouwing.</p>{/if}
  <h3 class="tus">Een andere winkel</h3>
  {#if beste}<p>Dezelfde lijst kost bij {beste.winkel} geschat {eur(beste.totaal)}, dat is {eur(nu - beste.totaal)} minder.</p>{:else}<p>Je huidige winkelkeuze is volgens de schattingen al voordelig.</p>{/if}
  {#if twee?.winst > 0}<p class="mt">{twee.winkels.join(' en ')} samen: {eur(twee.winst)} minder dan alles bij {twee.een}. {twee.loont ? `Na ${eur(S.ritkost)} voor de extra rit hou je ${eur(twee.netto)} over.` : `Een extra rit kost je ${eur(S.ritkost)}, dus dat loont niet.`}</p>{/if}
  <button class="btn s lijn mt" onclick={() => { naar('winkels'); sluit(); }}>Vergelijk alle winkels</button>
  <h3 class="tus">Je voorraad</h3><p>{S.plan?.bespaard > 0.5 ? `Je menu gebruikt al voor ± ${eur(S.plan.bespaard)} aan eten dat je in huis had.` : 'Vul in wat je in huis hebt. De planner gebruikt dat eerst.'}</p><button class="btn s lijn mt" onclick={() => open('voorraad')}>Voorraad invullen</button>
</div></Vel>
