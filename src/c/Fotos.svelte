<script>
  import { bronnen } from '../lib/fotos.js';
</script>
<p class="mut">De foto’s komen van fotografen die hun werk vrij laten gebruiken. Ze zijn bijgesneden, verkleind en soms lichter gemaakt. De bewerkte foto’s vallen onder dezelfde licentie als het origineel.</p>
<ul class="bron">{#each bronnen as f}<li><a href={f.bron} target="_blank" rel="noopener noreferrer">{f.titel || 'Foto'}</a>, {f.maker || 'onbekende maker'}, {#if f.licurl}<a href={f.licurl} target="_blank" rel="noopener noreferrer">{f.licentie}</a>{:else}{f.licentie}{/if}</li>{/each}</ul>
