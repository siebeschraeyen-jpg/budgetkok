<script>
  import Icoon from './Icoon.svelte';
  import { DIEET } from '../lib/dieet.js';
  import { ALLERGENEN } from '../lib/voeding.js';
  import { STRATEGIE } from '../lib/strategie.js';
  import { mv } from '../lib/tekst.js';
  import { VER } from '../lib/iconen.js';
  import { app, installeer } from '../lib/app.svelte.js';
  import { S, producten, open, wisAlles } from '../lib/staat.svelte.js';
  let donker = $derived(S.thema === 'donker'), zeker = $state(false);
  const DAG = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  let groepen = $derived([['Koken', [
    ['voorkeur', 'hart', 'Voorkeuren', [DIEET[S.dieet], STRATEGIE[S.strategie][0].toLowerCase(), `max. ${S.maxtijd} min`, S.mealprep && 'meal-prep', S.vegdagen.length && 'veggie op ' + S.vegdagen.map((d) => DAG[d]).join(', ')].filter(Boolean).join(', ')],
    ['allergie', 'ei', 'Allergieën', S.allergie.length ? S.allergie.map((a) => ALLERGENEN[a]).join(', ') : 'Geen aangeduid'],
    ['niet', 'ei', 'Lust ik niet', S.niet.length ? S.niet.map((i) => producten[i]?.naam.toLowerCase()).filter(Boolean).join(', ') : 'Nog niets aangeduid'],
    ['toestellen', 'microgolf', 'Toestellen', S.toestellen.length + ' aangeduid']]],
  ['Winkelen', [['winkels', 'winkel', 'Mijn winkels', S.winkels.join(', ')], ['prijzen', 'lijst', 'Prijzen', Object.keys(S.prijzen).length ? mv(Object.keys(S.prijzen).length, 'product', 'producten') + ' aangepast' : 'Schattingen, pas ze aan waar nodig']]],
  ['Gegevens', [['backup', 'slot', 'Back-up', 'Bewaren of terugzetten'], ['privacy', 'slot', 'Privacy', 'Wat er bewaard wordt en waar'], ['fotos', 'hart', 'Foto’s en bronnen', 'Wie ze maakte']]]]);
</script>
<div class="scr"><div class="top smal"><h1>Instellingen</h1></div><div class="pad smal" style="padding-bottom:32px">
  {#if app.installeer}<button class="btn" onclick={installeer}>Zet SmartPlate op je beginscherm</button>{/if}
  {#each groepen as [t, rijen] (t)}<h2 class="tus">{t}</h2><div class="grp">{#each rijen as [k, ic, n, u] (k)}<button class="kr" onclick={() => open(k)}><Icoon n={ic} /><span class="grow"><h3>{n}</h3><span class="mut sm een">{u}</span></span><span class="mut ver">{@html VER}</span></button>{/each}</div>{/each}
  <h2 class="tus">Weergave</h2><div class="grp"><button class="kr" role="switch" aria-checked={donker} onclick={() => (S.thema = donker ? 'licht' : 'donker')}><span class="grow"><h3>Donker thema</h3><span class="mut sm">Rustiger voor je ogen ’s avonds</span></span><span class="sw"><i></i></span></button></div>
  <h2 class="tus">Opnieuw beginnen</h2>
  {#if zeker}<div class="warn" role="alert"><h3>Alles wissen?</h3><p class="sm">Je menu, voorraad, aankopen, foto’s van kastickets en eigen recepten verdwijnen van dit toestel. Dat kan je niet ongedaan maken.</p><div class="bs"><button class="btn s" onclick={wisAlles}>Ja, wis alles</button><button class="btn s lijn" onclick={() => open('backup')}>Eerst een back-up</button><button class="btn s lijn" onclick={() => (zeker = false)}>Annuleer</button></div></div>{:else}<button class="btn s lijn" onclick={() => (zeker = true)}>Wis al mijn gegevens</button>{/if}
</div></div>
