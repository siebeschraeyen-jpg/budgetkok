<script>
  import Icoon from './Icoon.svelte';
  import { V } from '../lib/iconen.js';
  import { breek } from '../lib/teksten.js';
  let { naam, icoon, aan, niveau = 0, k = '', ik = '', is = '', ...rest } = $props();
</script>
<button class="tile {k}" aria-pressed={!!aan} {...rest}>
  <Icoon n={icoon} k={ik} s={is} />
  <span class="v">{@html V}</span>
  <span>{breek(naam)}{#if niveau}<span class="lv">{#each [1, 2, 3] as n}<i class:f={niveau >= n}></i>{/each}</span>{/if}</span>
</button>
