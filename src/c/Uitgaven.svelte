<script>
  import Maand from './Maand.svelte';
  import { S, K, open, eur, eurKort, overgedragen } from '../lib/staat.svelte.js';
  import { maandVan } from '../lib/maand.js';
  let o = $derived(overgedragen(maandVan(K.vandaag)));
</script>
<div class="scr"><div class="top smal"><h1>Budget</h1><button class="btn s" onclick={() => open('ticket')}>Aankoop ingeven</button></div>
  <div class="pad smal"><Maand />
    <h2 class="tus">Instellingen</h2>
    <div class="grp"><button class="schak" role="switch" aria-checked={S.overdracht} onclick={() => (S.overdracht = !S.overdracht)}><span class="grow"><b>Verschil meenemen naar volgende maand</b><br><span class="mut sm">{S.overdracht && o ? `${o > 0 ? 'Er kwam' : 'Er ging'} ${eur(Math.abs(o))} ${o > 0 ? 'bij' : 'af'} van vorige maand` : 'Wat overblijft of tekort is, telt dan mee in de volgende maand'}</span></span><span class="sw"><i></i></span></button>
      <button class="kr laag" onclick={() => open(S.plan ? 'budget' : 'start')}><span class="grow"><b>Budget van je menu</b><br><span class="mut sm">{S.plan ? `${eurKort(S.plan.bedrag)} ${S.plan.modus === 'maand' ? 'per maand' : `voor ${S.plan.dagen} dagen`}` : 'Nog geen menu'}</span></span></button></div>
    <p class="mut sm noot">Betaald is wat je zelf ingaf. Gepland is wat je menu volgens de geschatte prijzen nog kost. Die twee tellen we nooit bij elkaar op als uitgegeven.</p></div></div>
