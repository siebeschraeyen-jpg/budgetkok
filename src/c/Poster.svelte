<script>
  import Foto from './Foto.svelte';
  import { S, producten, eur } from '../lib/staat.svelte.js';
  import { gebruiktToestel, isVeggie } from '../lib/koken.js';
  import { TNAAM } from '../lib/teksten.js';
  let { x } = $props(); // { recept, mist, kost }
  let r = $derived(x.recept);
</script>
<Foto {r} direct />
<div class="pt"><h3>{r.naam}</h3><p class="mut">{r.minuten} min, {(TNAAM[gebruiktToestel(r, S.toestellen)] ?? 'zonder toestel').toLowerCase()}{isVeggie(r, producten) ? ', veggie' : ''}</p><b>{x.mist.length ? `Nog ${eur(x.kost)} te kopen` : 'Alles in huis'}</b></div>
