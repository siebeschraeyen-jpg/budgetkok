<script>
  import { S, zetTerug as zet, producten, recepten, factoren, zeg, sluit } from '../lib/staat.svelte.js';
  import { maakBackup, leesBackup } from '../lib/backup.js';
  import { vandaag } from '../lib/datum.js';
  let gelezen = $state(null), fout = $state('');
  async function bewaar() {
    const naam = `smartplate-${vandaag()}.json`, b = new File([maakBackup($state.snapshot(S))], naam, { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = naam; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000); zeg('Back-up staat bij je downloads');
  }
  async function kies(e) {
    const f = e.currentTarget.files[0]; e.currentTarget.value = ''; gelezen = null; fout = ''; if (!f) return;
    try { gelezen = leesBackup(await f.text(), { producten, recepten, winkels: factoren }); } catch (x) { fout = x.message; }
  }
  function zetTerug() { zet(gelezen.staat); sluit(); zeg('Back-up teruggezet'); }
  let datum = $derived(gelezen && !isNaN(new Date(gelezen.gemaakt)) ? new Date(gelezen.gemaakt).toLocaleDateString('nl-BE', { day: 'numeric', month: 'long', year: 'numeric' }) : 'onbekende datum');
</script>
<p class="mut">Je gegevens staan enkel op dit toestel. Maak af en toe een back-up, zeker voor je van gsm wisselt. Foto’s van kastickets zitten er niet in.</p>
<div class="bk">
  <button class="btn" onclick={bewaar}>Bewaar een back-up</button>
  <label class="btn ghost">Zet een back-up terug<input type="file" accept=".json,application/json" onchange={kies} /></label>
</div>
{#if fout}<div class="warn" role="alert"><h3>{fout}</h3><p class="sm">Kies een bestand dat begint met “smartplate-” of “budgetkok-”.</p></div>{/if}
{#if gelezen}
  <div class="warn" role="alert"><h3>Back-up van {datum}</h3>
    <p class="sm">{Object.keys(gelezen.staat.voorraad ?? {}).length} dingen in huis{gelezen.staat.plan ? ` en een menu van ${gelezen.staat.plan.dagen} dagen` : ', zonder menu'}. Dit vervangt alles wat nu in de app staat.{gelezen.planWeg ? ' Het oude menu past niet meer bij deze versie en valt weg.' : ''}</p>
    <div class="bs"><button class="btn s" onclick={zetTerug}>Vervang mijn gegevens</button><button class="btn s ghost" onclick={() => (gelezen = null)}>Annuleer</button></div></div>
{/if}
