<script>
  import { open, voedingsbron } from '../lib/staat.svelte.js';
</script>
<div class="kies" style="display:grid;gap:18px">
  <section><h3>Waar staan je gegevens?</h3><p>Alles wat je invult, ook allergieën en foto’s van kastickets, staat enkel in deze browser op dit toestel. Er is geen account en geen server die het bewaart. Niemand anders kan het zien, ook de makers niet.</p></section>
  <section><h3>Wat gaat er naar buiten?</h3><p>Zoek je een barcode op, dan gaan de cijfers van die barcode naar Open Food Facts. Die site ziet dan ook je IP-adres, zoals elke website die je bezoekt. Dat gebeurt enkel als je op “Zoek op” tikt of een code scant. De app zelf staat bij GitHub Pages, dat bij het laden je IP-adres verwerkt.</p></section>
  <section><h3>Cookies en reclame</h3><p>Er zijn geen cookies, geen reclame en geen bezoekcijfers.</p></section>
  <section><h3>Jouw rechten</h3><p>Je kan al je gegevens meenemen met een back-up en ze wissen bij Instellingen. Wis je de gegevens van je browser, dan is ook SmartPlate leeg.</p><button class="btn s lijn mt" onclick={() => open('backup')}>Naar back-up</button></section>
  <section><h3>Bronnen</h3><p>Voedingswaarden: <a class="lnk" href={voedingsbron.url} target="_blank" rel="noopener noreferrer">{voedingsbron.naam}</a>, publiek domein. Barcodes: <a class="lnk" href="https://world.openfoodfacts.org" target="_blank" rel="noopener noreferrer">Open Food Facts</a>, onder de Open Database License.</p></section>
</div>
