<script>
  // Prijskaartje zoals aan een winkelrek: grote euro's, kleine centen.
  let { x, voor = '' } = $props();
  let t = $derived(Math.abs(x).toFixed(2).split('.'));
</script>
<span class="tag"><span class="vh">{voor}€{t[0]},{t[1]}</span><span aria-hidden="true">{voor}<b>{t[0]}</b><sup>{t[1]}</sup></span></span>
