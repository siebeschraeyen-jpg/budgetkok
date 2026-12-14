<script>
  import Vel from './Vel.svelte';
  import { S, producten, prijs, factoren, pakTekst, open, sluit, zeg } from '../lib/staat.svelte.js';
  let { id } = $props();
  const p = producten[id], winkels = S.winkels.length ? [...S.winkels] : Object.keys(factoren);
  const begin = Object.fromEntries(winkels.map((w) => [w, prijs(p, w).toFixed(2).replace('.', ',')]));
  let in_ = $state({ ...begin });
  function bewaar() {
    for (const w of winkels) {
      if (in_[w] === begin[w]) continue;
      const x = parseFloat(in_[w].replace(',', '.'));
      if (x > 0) (S.prijzen[id] ??= {})[w] = Math.round(x * 100) / 100;
    }
    sluit(); zeg('Prijs aangepast');
  }
  const terug = () => { delete S.prijzen[id]; sluit(); zeg('Richtprijs hersteld'); };
</script>
<Vel titel={p.naam}>
  <div class="pad"><p class="mut" style="margin-bottom:14px">Prijs per pak{pakTekst(p) ? ' van ' + pakTekst(p) : ''}</p>
    <div class="grp">{#each winkels as w}<label class="kr laag"><span class="grow"><b>{w}</b>{#if S.prijzen[id]?.[w]}<br><span class="mut sm">Door jou aangepast</span>{/if}</span><span class="pin">€<input bind:value={in_[w]} inputmode="decimal" maxlength="6" aria-label="Prijs bij {w}" /></span></label>{/each}</div>
    <button class="btn ghost breed mt" onclick={() => open('promo', { product: id })}>Is het in promo? Geef hem in</button></div>
  {#snippet voet()}{#if S.prijzen[id]}<button class="btn ghost" onclick={terug}>Richtprijs</button>{/if}<button class="btn" onclick={bewaar}>Bewaar prijs</button>{/snippet}
</Vel>
