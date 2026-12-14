<script>
  import Tegel from './Tegel.svelte';
  import { S, wis } from '../lib/staat.svelte.js';
  import { TOESTELLEN } from '../lib/teksten.js';
</script>
<div class="grid">
  {#each TOESTELLEN as [id, naam]}<Tegel {naam} icoon={id} aan={S.toestellen.includes(id)} onclick={() => wis(S.toestellen, id)} />{/each}
</div>
