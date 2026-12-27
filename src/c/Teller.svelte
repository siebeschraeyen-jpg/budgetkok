<script>
  let { waarde = $bindable(), min = 1, max = 9, een, meer } = $props();
</script>
<div class="step"><button aria-label="{een} minder" disabled={waarde <= min} onclick={() => waarde--}>−</button><span class="d" aria-live="polite"><b>{waarde}</b> {waarde > 1 ? meer : een}</span><button aria-label="{een} meer" disabled={waarde >= max} onclick={() => waarde++}>+</button></div>
