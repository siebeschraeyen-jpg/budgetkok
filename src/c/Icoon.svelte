<script>
  import { IC } from '../lib/iconen.js';
  let { n, k = '', s = '' } = $props();
</script>
<svg class="ic {k}" viewBox="0 0 48 48" aria-hidden="true" style={s}>{@html IC[n] ?? IC.pot}</svg>
