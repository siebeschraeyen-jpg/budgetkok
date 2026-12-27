<script>
  // Schuifvel vanaf de onderkant.
  import { X } from '../lib/iconen.js';
  import { sluit } from '../lib/staat.svelte.js';
  let { titel = '', k = '', children, voet } = $props();
  // Focus blijft in het venster en gaat bij sluiten terug naar de knop waarmee je het opende.
  const richt = (el) => {
    const van = document.activeElement; el.focus({ preventScroll: true });
    const tab = (e) => { if (e.key !== 'Tab') return; const l = [...el.querySelectorAll('button,a[href],input,select,textarea,summary')].filter((x) => !x.disabled && x.offsetParent); if (!l.length) return; const eerste = l[0], laatste = l.at(-1), nu = document.activeElement; if (e.shiftKey && (nu === eerste || nu === el)) { e.preventDefault(); laatste.focus(); } else if (!e.shiftKey && nu === laatste) { e.preventDefault(); eerste.focus(); } };
    el.addEventListener('keydown', tab); return { destroy() { el.removeEventListener('keydown', tab); setTimeout(() => van?.isConnected && van.focus?.({ preventScroll: true })); } };
  };
</script>
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="ov" onclick={(e) => e.target === e.currentTarget && sluit()}>
  <div class="sheet {k}" role="dialog" aria-modal="true" aria-label={titel || 'Recept'} tabindex="-1" use:richt>
    {#if titel}<div class="top mid"><h2>{titel}</h2><button class="ib x0" onclick={sluit} aria-label="Sluiten">{@html X}</button></div>{/if}
    {@render children()}
    {#if voet}<div class="foot plak">{@render voet()}</div>{/if}
  </div>
</div>
