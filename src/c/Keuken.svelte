<script>
  import Icoon from './Icoon.svelte';
  import { VER } from '../lib/iconen.js';
  import { app, installeer } from '../lib/app.svelte.js';
  import { S, K, producten, eur, open, maandOverzicht } from '../lib/staat.svelte.js';
  let donker = $derived(S.thema === 'donker');
  let promos = $derived(S.promos.filter((p) => p.tot >= K.vandaag).length);
  let md = $derived(maandOverzicht(K.vandaag.slice(0, 7)));
  const DAG = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  let rijen = $derived([
    ['toestellen', 'microgolf', 'Toestellen', S.toestellen.length + ' aangeduid'],
    ['voorraad', 'koelkast', 'Voorraad', Object.keys(S.voorraad).length + ' dingen in huis'],
    ['budget', 'euro', 'Budget van je plan', S.plan ? `€${String(S.plan.bedrag).replace('.', ',')} ${S.plan.modus === 'maand' ? 'per maand' : `voor ${S.plan.dagen} dagen`}` : 'Nog niet ingevuld'],
    ['maand', 'ticket', 'Maandbudget', md.budget === null ? 'Budget, kastickets en vorige maanden' : `${eur(Math.abs(md.over))} ${md.over < 0 ? 'te veel uitgegeven' : `over, nog ${md.dagen} ${md.dagen > 1 ? 'dagen' : 'dag'}`}`],
    ['winkels', 'winkel', 'Winkels', S.winkels.join(', ')],
    ['promos', 'promo', 'Promo’s', promos ? `${promos} ingegeven` : 'Folders bekijken en ingeven'],
    ['prijzen', 'lijst', 'Prijzen', Object.keys(S.prijzen).length ? Object.keys(S.prijzen).length + ' aangepast' : 'Richtprijzen, pas ze aan waar nodig'],
    ['voorkeur', 'hart', 'Voorkeuren', [`max. ${S.maxtijd} min`, S.mealprep && 'meal-prep', S.vegdagen.length && 'veggie op ' + S.vegdagen.map((d) => DAG[d]).join(', ')].filter(Boolean).join(', ')],
    ['niet', 'ei', 'Lust ik niet', S.niet.length ? S.niet.map((i) => producten[i].naam.toLowerCase()).join(', ') : 'Nog niets aangeduid'],
    ['backup', 'slot', 'Back-up', 'Bewaren of terugzetten'],
  ]);
</script>
<div class="scr"><div class="top"><h1>Mijn keuken</h1></div>
  <div class="pad keu">
    {#if app.installeer}<button class="btn cit" onclick={installeer}>Zet BudgetKok op je beginscherm</button>{/if}
    <div class="grp">{#each rijen as [k, ic, n, t]}<button class="kr" onclick={() => open(k, k === 'budget' && !S.plan ? { nieuw: true } : {})}><Icoon n={ic} /><span class="grow"><h3>{n}</h3><span class="mut sm een">{t}</span></span><span class="mut ver">{@html VER}</span></button>{/each}</div>
    <div class="grp"><button class="kr" role="switch" aria-checked={donker} onclick={() => (S.thema = donker ? 'licht' : 'donker')}><span class="grow"><h3>Donker thema</h3><span class="mut sm">Rustiger voor je ogen ’s avonds</span></span><span class="sw"><i></i></span></button></div>
    <p class="mut sm">Prijzen zijn schattingen. Je gegevens blijven op dit toestel.</p>
  </div>
</div>
