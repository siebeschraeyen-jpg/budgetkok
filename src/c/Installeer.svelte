<script>
  // De pagina achter de installeerlink (…/budgetkok/?installeer).
  import Foto from './Foto.svelte';
  import { LOGO } from '../lib/iconen.js';
  import { app, installeer, verderInBrowser } from '../lib/app.svelte.js';
  import { recepten } from '../lib/staat.svelte.js';
</script>
<div class="full hallo">
  <div class="mozaiek" aria-hidden="true">{#each ['bolognaise', 'griekse-sla', 'bloemkoolcurry', 'shakshuka', 'taco', 'soep-pompoen'] as id}<Foto r={recepten[id]} direct />{/each}</div>
  <div class="welkom"><p class="logo">{@html LOGO}SmartPlate</p>
    {#if app.geinstalleerd}<h1>SmartPlate staat op je gsm</h1><p>Je vindt het icoon tussen je apps. Zie je het nog niet, wacht dan een minuutje.</p><button class="btn" onclick={verderInBrowser}>Open SmartPlate hier</button>
    {:else}<h1>Zet SmartPlate op je gsm</h1>
      {#if app.installeer}<p>Gratis, zonder account, en het werkt ook zonder internet.</p><button class="btn" onclick={installeer}>Installeer SmartPlate</button>
      {:else}<p>Tik in Chrome rechtsboven op de drie puntjes en kies “Toevoegen aan startscherm” of “App installeren”.</p><p class="mut sm">Open je deze pagina vanuit een andere app, zoals WhatsApp of Instagram? Kies dan eerst “Openen in Chrome”. Staat SmartPlate al op je gsm, open het dan vanaf je beginscherm.</p>{/if}
      <button class="btn lijn" onclick={verderInBrowser}>Gebruik in de browser</button>{/if}
  </div>
</div>
