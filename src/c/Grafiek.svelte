<script>
  // Kolommen met één reeks. data = [{ naam, as, y }], doel = optionele stippellijn { y, naam }.
  import { eur, eurKort } from '../lib/staat.svelte.js';
  let { data, titel, doel = null, toonWaarde = eur } = $props();
  let breed = $state(640), aan = $state(-1);
  const H = 200, L = 46, O = 24, B = 14;
  let max = $derived(Math.max(...data.map((x) => x.y), doel?.y ?? 0, 1)), stap = $derived.by(() => { const r = max / 3, m = 10 ** Math.floor(Math.log10(r)); return [1, 2, 2.5, 5, 10].map((x) => x * m).find((x) => x >= r); });
  let top = $derived(Math.ceil(max / stap) * stap), y = $derived((v) => B + (H - B - O) * (1 - v / top));
  let vak = $derived((breed - L) / data.length), dik = $derived(Math.min(24, vak - 4)), sla = $derived(Math.max(1, Math.ceil(52 / vak)));
  const kolom = (x, w, y0, y1) => { const r = Math.min(4, (y1 - y0) / 1, w / 2); return `M${x} ${y1}V${y0 + r}Q${x} ${y0} ${x + r} ${y0}H${x + w - r}Q${x + w} ${y0} ${x + w} ${y0 + r}V${y1}Z`; };
</script>
<div class="graf" bind:clientWidth={breed}>
  <svg viewBox="0 0 {breed} {H}" height={H} role="group" aria-label={titel}>
    {#each Array(Math.round(top / stap) + 1) as _, i}<line class="raster" x1={L} x2={breed} y1={y(i * stap)} y2={y(i * stap)} /><text x={L - 8} y={y(i * stap) + 4} text-anchor="end">{eurKort(i * stap)}</text>{/each}
    {#each data as d, i (d.naam)}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <g class="k" role="img" tabindex="0" aria-label="{d.naam}: {toonWaarde(d.y)}" onpointerenter={() => (aan = i)} onpointerleave={() => (aan = -1)} onfocus={() => (aan = i)} onblur={() => (aan = -1)}>
        <rect class="vat" x={L + i * vak} y={B} width={vak} height={H - B - O} fill="transparent" />{#if d.y > 0}<path class="kolom" d={kolom(L + i * vak + (vak - dik) / 2, dik, y(d.y), y(0))} />{/if}
      </g>{#if (data.length - 1 - i) % sla === 0}<text x={L + (i + 0.5) * vak} y={H - 6} text-anchor="middle">{d.as}</text>{/if}{/each}
    {#if doel}<line class="doel" x1={L} x2={breed} y1={y(doel.y)} y2={y(doel.y)} /><text x={breed} y={y(doel.y) - 6} text-anchor="end">{doel.naam} {eurKort(doel.y)}</text>{/if}
  </svg>
  {#if aan >= 0}<div class="tip" style="left:{Math.max(80, Math.min(breed - 80, L + (aan + 0.5) * vak))}px;top:{y(data[aan].y) - 8}px"><b>{toonWaarde(data[aan].y)}</b><br>{data[aan].naam}</div>{/if}
</div>
<details class="meerd"><summary>Toon als tabel</summary><table class="tbl"><thead><tr><th>Periode</th><th class="r">Bedrag</th></tr></thead><tbody>{#each data as d (d.naam)}<tr><td>{d.naam}</td><td class="r">{toonWaarde(d.y)}</td></tr>{/each}</tbody></table></details>
