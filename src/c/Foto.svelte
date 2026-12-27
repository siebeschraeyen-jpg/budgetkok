<script>
  // Foto van een gerecht. De licenties en makers staan in data/fotos.json. Zonder foto: een icoon van het hoofdingrediënt.
  import Icoon from './Icoon.svelte';
  import { fotoVan } from '../lib/fotos.js';
  import { producten } from '../lib/staat.svelte.js';
  let { r, direct = false } = $props();
  let src = $derived(fotoVan(r.id)), stuk = $state(''), hoofd = $derived(producten[Object.keys(r.ingredienten)[0]]?.icoon ?? 'pot');
</script>
{#if src && stuk !== src}<span class="foto" style="background-color:{r.kleur}"><img {src} alt="" loading={direct ? 'eager' : 'lazy'} decoding="async" draggable="false" onerror={() => (stuk = src)} /></span>
{:else}<span class="foto zonder"><Icoon n={hoofd} /></span>{/if}
